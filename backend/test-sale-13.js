const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const sale = await prisma.sale.findUnique({
    where: { id: 13 },
    include: { items: { include: { cementType: { include: { brand: true } } } } }
  });
  console.log("Sale 13:", JSON.stringify(sale, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
