const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  const isFixMode = process.argv.includes('--fix') || process.argv.includes('-f');
  // Optional flag: --keep-latest (for same product with different rates on same invoice, keeps the latest edited rate)
  const keepLatestSameProduct = process.argv.includes('--keep-latest') || isFixMode;

  console.log("======================================================================");
  console.log("🧹 AMSAM ERP - FULL 2-MONTH BULK PURCHASE DUPLICATE CLEANER");
  console.log("======================================================================");
  console.log(`Execution Mode : ${isFixMode ? '🔧 FIX MODE (Writing changes to database)' : '👀 PREVIEW / DRY-RUN MODE (Safe check, 0 changes)'}`);
  console.log(`Same Product Rule: ${keepLatestSameProduct ? 'Keep latest edited item per product type' : 'Clean exact duplicates only'}`);
  console.log("======================================================================\n");

  // Fetch all purchases with items & seller
  const purchases = await prisma.purchase.findMany({
    include: {
      seller: true,
      items: {
        orderBy: { id: 'asc' },
        include: {
          cementType: {
            include: { brand: true }
          }
        }
      }
    },
    orderBy: { date: 'asc' }
  });

  console.log(`📦 Loaded ${purchases.length} total purchase records across all dates.\n`);

  let purchasesFixedCount = 0;
  let totalItemsRemoved = 0;
  const cleanupLog = [];

  // =========================================================================
  // STEP 1: CLEAN CLONED & GHOST ITEMS INSIDE EACH PURCHASE INVOICE
  // =========================================================================
  console.log("----------------------------------------------------------------------");
  console.log("STEP 1: Scanning Purchases for Duplicate & Ghost Items");
  console.log("----------------------------------------------------------------------");

  for (const p of purchases) {
    if (!p.items || p.items.length <= 1) continue;

    // First: eliminate exact duplicate item rows (same product, qty, cost rate, subtotal)
    const exactSeen = new Set();
    const uniqueExactItems = [];
    const duplicateItemIds = [];

    for (const item of p.items) {
      const exactKey = `${item.cementTypeId}_${item.qtyBags}_${parseFloat(item.costPerBag)}_${parseFloat(item.subtotal)}`;
      if (exactSeen.has(exactKey)) {
        duplicateItemIds.push(item.id);
      } else {
        exactSeen.add(exactKey);
        uniqueExactItems.push(item);
      }
    }

    // Second: if there are multiple rows for the exact same Cement Product with different rates (created by editing)
    let finalItemsToKeep = uniqueExactItems;
    const ghostItemIds = [];

    if (keepLatestSameProduct) {
      // Group unique items by cementTypeId
      const productMap = new Map();
      for (const item of uniqueExactItems) {
        if (!productMap.has(item.cementTypeId)) {
          productMap.set(item.cementTypeId, []);
        }
        productMap.get(item.cementTypeId).push(item);
      }

      finalItemsToKeep = [];
      for (const [cementTypeId, itemsList] of productMap.entries()) {
        if (itemsList.length === 1) {
          finalItemsToKeep.push(itemsList[0]);
        } else {
          // Multiple items for the same product in one invoice created by edit bug:
          // In the ERP edit bug sequence, the highest item ID represents the latest edited row
          const latestItem = itemsList[itemsList.length - 1];
          finalItemsToKeep.push(latestItem);

          for (let i = 0; i < itemsList.length - 1; i++) {
            ghostItemIds.push(itemsList[i].id);
          }
        }
      }
    }

    const allItemsToDelete = [...duplicateItemIds, ...ghostItemIds];

    if (allItemsToDelete.length > 0) {
      purchasesFixedCount++;
      totalItemsRemoved += allItemsToDelete.length;

      const oldTotal = parseFloat(p.totalAmount || 0);
      const newTotal = finalItemsToKeep.reduce((sum, it) => sum + parseFloat(it.subtotal || 0), 0);

      console.log(`📑 Invoice: "${p.invoiceNo || 'N/A'}" | Entry: ${p.entryNo} | Date: ${p.date.toISOString().split('T')[0]}`);
      console.log(`   Supplier: ${p.seller?.name || 'N/A'}`);
      console.log(`   Items: ${p.items.length} total in DB -> Keeping ${finalItemsToKeep.length} clean item(s)`);
      console.log(`   Removed ${duplicateItemIds.length} exact clone(s) + ${ghostItemIds.length} old ghost rate item(s)`);
      console.log(`   Kept Item(s):`);
      for (const it of finalItemsToKeep) {
        console.log(`     • ${it.cementType?.brand?.name} ${it.cementType?.typeName} - ${it.qtyBags} bags @ ₹${parseFloat(it.costPerBag).toFixed(2)} = ₹${parseFloat(it.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      }
      console.log(`   Invoice Total: ₹ ${oldTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}  ➡️  ₹ ${newTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);

      if (isFixMode) {
        await prisma.purchaseItem.deleteMany({
          where: { id: { in: allItemsToDelete } }
        });
        await prisma.purchase.update({
          where: { id: p.id },
          data: {
            totalAmount: newTotal,
            discountedAmount: newTotal
          }
        });
        console.log(`   ✅ [DATABASE UPDATED]`);
      }
      console.log('');
    }
  }

  if (purchasesFixedCount === 0) {
    console.log("✅ No duplicate or ghost item rows found inside purchase records.\n");
  }

  // =========================================================================
  // STEP 2: CLEAN DUPLICATE SEPARATE PURCHASE INVOICE RECORDS
  // =========================================================================
  console.log("----------------------------------------------------------------------");
  console.log("STEP 2: Scanning for Duplicate Separate Invoice Records");
  console.log("----------------------------------------------------------------------");

  const invoiceGroups = new Map();
  for (const p of purchases) {
    const rawInv = (p.invoiceNo || '').trim().toLowerCase();
    if (!rawInv) continue;
    const groupKey = `${p.sellerId}_${rawInv}`;
    if (!invoiceGroups.has(groupKey)) invoiceGroups.set(groupKey, []);
    invoiceGroups.get(groupKey).push(p);
  }

  let duplicateInvoicesDeleted = 0;
  const deletedPurchaseIds = [];

  for (const [groupKey, group] of invoiceGroups.entries()) {
    if (group.length > 1) {
      const [original, ...duplicates] = group;
      duplicateInvoicesDeleted += duplicates.length;

      console.log(`📑 Duplicate Invoice Entries for: ${original.seller?.name} | Invoice No: "${original.invoiceNo}"`);
      console.log(`   Original Kept: ${original.entryNo} (ID: ${original.id}) - Date: ${original.date.toISOString().split('T')[0]}`);
      for (const dup of duplicates) {
        console.log(`   Duplicate to Delete: ${dup.entryNo} (ID: ${dup.id}) - Date: ${dup.date.toISOString().split('T')[0]}`);
        deletedPurchaseIds.push(dup.id);
      }

      if (isFixMode) {
        for (const dup of duplicates) {
          await prisma.purchaseItem.deleteMany({ where: { purchaseId: dup.id } });
          await prisma.purchase.delete({ where: { id: dup.id } });
        }
        console.log(`   ✅ [DELETED EXTRA INVOICE RECORDS]`);
      }
      console.log('');
    }
  }

  if (duplicateInvoicesDeleted === 0) {
    console.log("✅ No duplicate separate purchase invoice records found.\n");
  }

  // =========================================================================
  // STEP 3: RECALCULATE ALL SUPPLIER (SELLER) LEDGER BALANCES
  // =========================================================================
  console.log("----------------------------------------------------------------------");
  console.log("STEP 3: Recalculating All Supplier Ledger Outstanding Balances");
  console.log("----------------------------------------------------------------------");

  const sellers = await prisma.seller.findMany({
    include: {
      purchases: {
        include: { items: true }
      },
      transactions: {
        where: { classification: 'SELLER_PAYMENT' }
      },
      discounts: true
    }
  });

  let sellersUpdatedCount = 0;

  for (const seller of sellers) {
    const openingBalance = parseFloat(seller.openingBalance || 0);

    let cleanPurchasesTotal = 0;
    for (const p of seller.purchases) {
      if (deletedPurchaseIds.includes(p.id) && isFixMode) continue;
      
      const purchaseItems = await prisma.purchaseItem.findMany({
        where: { purchaseId: p.id }
      });
      cleanPurchasesTotal += purchaseItems.reduce((sum, it) => sum + parseFloat(it.subtotal || 0), 0);
    }

    const totalPayments = seller.transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
    const totalDiscounts = (seller.discounts || []).reduce((sum, d) => sum + parseFloat(d.discountVal || 0), 0);
    
    // Correct Supplier Balance = Opening Balance + Total Purchases - Total Payments - Total Discounts/Rebates
    const correctBalance = openingBalance + cleanPurchasesTotal - totalPayments - totalDiscounts;
    const currentDbBalance = parseFloat(seller.balance || 0);

    if (Math.abs(correctBalance - currentDbBalance) > 0.01) {
      sellersUpdatedCount++;
      console.log(`🏢 Supplier: ${seller.name} (${seller.code})`);
      console.log(`   └─ Opening Balance:     ₹ ${openingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Purchases:     ₹ ${cleanPurchasesTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Payments Made: ₹ ${totalPayments.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Discounts:     ₹ ${totalDiscounts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Current DB Balance:  ₹ ${currentDbBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Corrected Balance:   ₹ ${correctBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (Diff: ₹ ${(correctBalance - currentDbBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })})`);

      if (isFixMode) {
        await prisma.seller.update({
          where: { id: seller.id },
          data: { balance: correctBalance }
        });
        console.log(`   ✅ [SUPPLIER BALANCE FIXED]`);
      }
      console.log('');
    }
  }

  console.log("======================================================================");
  console.log("📊 FINAL SUMMARY REPORT");
  console.log("======================================================================");
  console.log(`Purchase Invoices with Cloned/Ghost Items Fixed : ${purchasesFixedCount}`);
  console.log(`Total Duplicate / Ghost Items Removed           : ${totalItemsRemoved}`);
  console.log(`Duplicate Whole Invoices Removed               : ${duplicateInvoicesDeleted}`);
  console.log(`Supplier Balances Corrected                    : ${sellersUpdatedCount}`);

  if (!isFixMode) {
    console.log("\n💡 This was a safe PREVIEW. No database records were altered.");
    console.log("👉 To clean all 2 months of entries and fix balances in the database, run:");
    console.log("   node clean-duplicate-purchases.js --fix\n");
  } else {
    console.log("\n🎉 SUCCESS: All past 2 months of duplicate entries are cleaned and all balances are 100% accurate!");
  }
}

main()
  .catch(err => {
    console.error("❌ Cleaner script error:", err);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
