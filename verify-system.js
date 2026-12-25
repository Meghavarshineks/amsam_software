/**
 * Amsam Agency ERP - System Diagnostics Script
 * Run this script on the customer's laptop to check environment, database, and configurations.
 * 
 * Usage:
 *   node verify-system.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log("====================================================");
console.log("   AMSAM ERP SYSTEM DIAGNOSTICS & TROUBLESHOOTING   ");
console.log("====================================================\n");

let issuesFound = 0;

// 1. Check Node.js Version
console.log("[1/6] Checking Node.js Version...");
try {
  const nodeVersion = process.version;
  const majorVersion = parseInt(nodeVersion.substring(1).split('.')[0]);
  console.log(`   - Node.js Version: ${nodeVersion}`);
  if (majorVersion < 16) {
    console.log(`   ❌ WARNING: Node.js version is too old (${nodeVersion}). Minimum required is v16. Please install v20 or v22 LTS.`);
    issuesFound++;
  } else {
    console.log(`   ✅ Node.js version is compatible.`);
  }
} catch (e) {
  console.log("   ❌ Failed to check Node version:", e.message);
  issuesFound++;
}

console.log("");

// 2. Check Configuration File (.env)
console.log("[2/6] Checking Configuration (.env)...");
const envPath = path.join(__dirname, 'backend', '.env');
let databaseUrl = "";
if (!fs.existsSync(envPath)) {
  console.log("   ❌ ERROR: backend/.env file not found. Ensure backend/.env exists with DATABASE_URL.");
  issuesFound++;
} else {
  console.log("   ✅ backend/.env file exists.");
  try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const dbUrlMatch = envContent.match(/^DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?/m);
    const portMatch = envContent.match(/^PORT\s*=\s*["']?([^"'\r\n]+)["']?/m);
    
    if (dbUrlMatch && dbUrlMatch[1]) {
      databaseUrl = dbUrlMatch[1];
      // Hide password for privacy
      const hiddenUrl = databaseUrl.replace(/:([^:@]+)@/, ':******@');
      console.log(`   - DATABASE_URL found: ${hiddenUrl}`);
    } else {
      console.log("   ❌ ERROR: DATABASE_URL not defined in backend/.env.");
      issuesFound++;
    }
    
    if (portMatch && portMatch[1]) {
      console.log(`   - Backend PORT configuration: ${portMatch[1]}`);
    } else {
      console.log("   - Backend PORT configuration: 3001 (default)");
    }
  } catch (e) {
    console.log("   ❌ ERROR: Failed to read .env file:", e.message);
    issuesFound++;
  }
}

console.log("");

// 3. Check node_modules in backend and frontend
console.log("[3/6] Checking node_modules dependencies...");
const backendModules = path.join(__dirname, 'backend', 'node_modules');
const frontendModules = path.join(__dirname, 'frontend', 'node_modules');
const rootModules = path.join(__dirname, 'node_modules');

let depsOk = true;
if (!fs.existsSync(backendModules)) {
  console.log("   ❌ ERROR: backend/node_modules is missing! Run 'npm run install:all' or 'npm install' in backend.");
  depsOk = false;
}
if (!fs.existsSync(frontendModules)) {
  console.log("   ❌ ERROR: frontend/node_modules is missing! Run 'npm run install:all' or 'npm install' in frontend.");
  depsOk = false;
}
if (depsOk) {
  console.log("   ✅ Node dependencies folder exists.");
} else {
  issuesFound++;
}

console.log("");

// 4. Check PostgreSQL Connection & Database
console.log("[4/6] Checking Database Connection...");
if (!databaseUrl) {
  console.log("   ❌ Skipping database connection check because DATABASE_URL is missing.");
  issuesFound++;
} else {
  try {
    // Import prisma client from backend node_modules
    const backendPrismaPath = path.join(__dirname, 'backend', 'node_modules', '@prisma', 'client');
    if (!fs.existsSync(backendPrismaPath)) {
      throw new Error("Prisma client dependency is not installed/generated in backend. Run 'npx prisma generate' inside backend.");
    }
    
    const { PrismaClient } = require(backendPrismaPath);
    // Initialize prisma using DATABASE_URL from .env
    const prisma = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl
        }
      }
    });

    console.log("   Connecting to database...");
    
    // We execute the connection check inside an async wrapper below
    testPrismaConnection(prisma);
  } catch (e) {
    console.log("   ❌ ERROR: Prisma Client initialization failed.");
    console.log("     Details:", e.message);
    console.log("     👉 Make sure you ran 'npm run install:all' and 'npx prisma generate' inside the backend folder.");
    issuesFound++;
    finalizeReport();
  }
}

async function testPrismaConnection(prisma) {
  try {
    // Query a basic count or schema
    const customerCount = await prisma.customer.count();
    console.log(`   ✅ Connection SUCCESSFUL!`);
    console.log(`   - Connected to database.`);
    console.log(`   - Existing Customers in DB: ${customerCount}`);
    
    // 5. Test writing a record
    console.log("\n[5/6] Testing Database Write Capability...");
    const testCode = "JVCTEST";
    try {
      // Cleanup previous test if any
      await prisma.customer.deleteMany({ where: { code: testCode } });
      
      const newCust = await prisma.customer.create({
        data: {
          code: testCode,
          name: "Diagnostics Test Customer",
          phone: "9999999999",
          address: "Test Address",
          creditLimit: 0,
          openingBalance: 0,
          balance: 0
        }
      });
      console.log(`   ✅ Write SUCCESSFUL! Created test customer with code ${newCust.code}.`);
      
      await prisma.customer.delete({ where: { id: newCust.id } });
      console.log(`   ✅ Cleanup SUCCESSFUL! Deleted test customer.`);
    } catch (writeErr) {
      console.log(`   ❌ WRITE FAILED: Could not insert test customer.`);
      console.log("     Details:", writeErr.message);
      console.log("     👉 This could mean the tables are not fully pushed or permission is denied.");
      issuesFound++;
    }

    // 6. Check Tables pushing status
    console.log("\n[6/6] Checking DB Tables structure...");
    try {
      const schemas = [
        { name: 'User', count: await prisma.user.count() },
        { name: 'Customer', count: await prisma.customer.count() },
        { name: 'Seller (Supplier)', count: await prisma.seller.count() },
        { name: 'SalesPerson', count: await prisma.salesPerson.count() },
        { name: 'Brand', count: await prisma.brand.count() },
        { name: 'CementType (Product)', count: await prisma.cementType.count() },
        { name: 'Sale (Invoice)', count: await prisma.sale.count() },
        { name: 'Purchase', count: await prisma.purchase.count() },
        { name: 'Transaction', count: await prisma.transaction.count() },
        { name: 'BankAccount', count: await prisma.bankAccount.count() },
        { name: 'DespatchLocation', count: await prisma.despatchLocation.count() }
      ];
      console.log("   ✅ Database tables structure check passed.");
      console.log("   Current record counts:");
      schemas.forEach(s => {
        console.log(`     - ${s.name}: ${s.count} rows`);
      });
    } catch (schemaErr) {
      console.log("   ❌ SCHEMA MISMATCH / MISSING TABLES ERROR!");
      console.log("     Details:", schemaErr.message);
      console.log("     👉 If tables are missing, you must run: ");
      console.log("        cd backend");
      console.log("        npx prisma db push");
      issuesFound++;
    }

  } catch (e) {
    console.log("   ❌ DATABASE CONNECTION FAILED!");
    console.log("     Error details:", e.message);
    console.log("\n     👉 Troubleshooting suggestions for Database Failure:");
    console.log("        1. Check if PostgreSQL service is running on the computer.");
    console.log("           - Press Win+R, type 'services.msc', scroll down to 'postgresql', and click Start/Restart.");
    console.log("        2. Double check the password in backend/.env DATABASE_URL.");
    console.log("        3. Ensure pgAdmin is open and a database named 'amsam_db' exists.");
    console.log("        4. Check that port 5432 is open and not blocked by antivirus/firewall.");
    issuesFound++;
  } finally {
    await prisma.$disconnect();
    finalizeReport();
  }
}

function finalizeReport() {
  console.log("\n====================================================");
  console.log("                  DIAGNOSTICS SUMMARY               ");
  console.log("====================================================");
  if (issuesFound === 0) {
    console.log("   🎉 System looks PERFECT! Everything is configured and connected.");
    console.log("   If you still face adding issues, check if the app is already");
    console.log("   running on another instance, or if the form input violates a constraint.");
  } else {
    console.log(`   ⚠️  Found ${issuesFound} issue(s) that require attention.`);
    console.log("   Follow the suggestions above to resolve them.");
  }
  console.log("====================================================\n");
}
