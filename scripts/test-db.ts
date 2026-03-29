import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Testing SinkingFund creation...");
  try {
    const fund = await prisma.sinkingFund.create({
      data: {
        name: "Test Fund " + Date.now(),
        allocationType: "FIXED",
        allocationValue: 1000,
      },
    });
    console.log("Success:", fund);
  } catch (err) {
    console.error("Error:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
