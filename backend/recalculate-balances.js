const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log("=================================================");
  console.log("🔄 AMSAM ERP - COMPLETE BALANCE RECALCULATION");
  console.log("=================================================\n");

  // =========================================================================
  // 1. RECALCULATE CUSTOMER OUTSTANDING BALANCES
  // =========================================================================
  console.log("👤 Step 1: Recalculating Customer Outstanding Balances...");
  console.log("-------------------------------------------------");
  const customers = await prisma.customer.findMany({
    include: {
      sales: {
        include: { items: true }
      },
      transactions: true
    }
  });

  let custUpdated = 0;

  for (const customer of customers) {
    if (customer.id === 1) continue; // Skip Cash customer

    const openingBalance = parseFloat(customer.openingBalance || 0);
    
    // Total sales with Freight & Unloading
    let totalSalesWithFU = 0;
    for (const sale of customer.sales) {
      const cementAmt = parseFloat(sale.totalAmount || 0);
      const totalBags = sale.items.reduce((sum, item) => sum + (item.qtyBags || 0), 0);
      const freightRate = parseFloat(sale.freightRate || 0);
      const unloadingRate = parseFloat(sale.unloadingRate || 0);
      const totalFU = totalBags * (freightRate + unloadingRate);
      totalSalesWithFU += (cementAmt + totalFU);
    }

    // Total receipts
    const totalReceipts = customer.transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);

    // Formula: OpeningBalance + Sales(with F&U) - Receipts
    const newBalance = openingBalance + totalSalesWithFU - totalReceipts;
    const oldBalance = parseFloat(customer.balance || 0);

    if (Math.abs(newBalance - oldBalance) > 0.01) {
      console.log(`👤 Customer: ${customer.name} (${customer.code})`);
      console.log(`   └─ Old Database Balance:  ₹ ${oldBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ New Calculated Balance: ₹ ${newBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Difference:            ₹ ${(newBalance - oldBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      
      await prisma.customer.update({
        where: { id: customer.id },
        data: { balance: newBalance }
      });
      console.log(`   ✅ [CUSTOMER BALANCE UPDATED]\n`);
      custUpdated++;
    }
  }

  // =========================================================================
  // 2. RECALCULATE SUPPLIER (SELLER) BALANCES (INCLUDING DISCOUNTS)
  // =========================================================================
  console.log("-------------------------------------------------");
  console.log("🏢 Step 2: Recalculating Supplier (Seller) Balances (with Discounts)...");
  console.log("-------------------------------------------------");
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

  let sellerUpdated = 0;

  for (const seller of sellers) {
    const openingBalance = parseFloat(seller.openingBalance || 0);

    // Total purchases
    let totalPurchases = 0;
    for (const p of seller.purchases) {
      totalPurchases += parseFloat(p.totalAmount || 0);
    }

    // Total supplier payments made
    const totalPayments = seller.transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);

    // Total discounts / rebates from supplier
    const totalDiscounts = (seller.discounts || []).reduce((sum, d) => sum + parseFloat(d.discountVal || 0), 0);

    // Correct Supplier Balance = Opening Balance + Total Purchases - Supplier Payments - Discounts
    const newBalance = openingBalance + totalPurchases - totalPayments - totalDiscounts;
    const oldBalance = parseFloat(seller.balance || 0);

    if (Math.abs(newBalance - oldBalance) > 0.01) {
      console.log(`🏢 Supplier: ${seller.name} (${seller.code})`);
      console.log(`   └─ Opening Balance:     ₹ ${openingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Purchases:     ₹ ${totalPurchases.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Payments Made: ₹ ${totalPayments.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Total Discounts:     ₹ ${totalDiscounts.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Old Database Balance:  ₹ ${oldBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ New Calculated Balance: ₹ ${newBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
      console.log(`   └─ Difference:            ₹ ${(newBalance - oldBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);

      await prisma.seller.update({
        where: { id: seller.id },
        data: { balance: newBalance }
      });
      console.log(`   ✅ [SUPPLIER BALANCE UPDATED]\n`);
      sellerUpdated++;
    }
  }

  console.log("=================================================");
  console.log("📊 SUMMARY");
  console.log("=================================================");
  console.log(`Customers Balances Updated: ${custUpdated}`);
  console.log(`Supplier Balances Updated:  ${sellerUpdated}`);
  console.log("🎉 All Customer and Supplier balances are now 100% synchronized with all transactions and discounts!");
}

main()
  .catch(err => {
    console.error("❌ Error during recalculation:", err);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
