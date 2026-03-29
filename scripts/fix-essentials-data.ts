import { prisma } from '../lib/db/prisma';

async function main() {
  console.log('Checking for invalid EssentialPayment records...');
  
  const invalidPayments = await prisma.essentialPayment.findMany({
    where: {
      dayOfMonth: {
        gt: 31
      }
    }
  });

  console.log(`Found ${invalidPayments.length} invalid records.`);

  for (const payment of invalidPayments) {
    console.log(`Fixing payment: ${payment.name} (day: ${payment.dayOfMonth} -> 1)`);
    await prisma.essentialPayment.update({
      where: { id: payment.id },
      data: { dayOfMonth: 1 }
    });
  }

  console.log('Database fix complete.');
}

main()
  .catch(console.error)
  .finally(() => process.exit(0));
