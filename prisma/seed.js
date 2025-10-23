import { PrismaClient } from '@prisma/client';
import { USERS, PRODUCTS } from './mock.js';

const Prisma = new PrismaClient();

async function main() {
  //기존 데이터 삭제
  await Prisma.user.deleteMany();
  await Prisma.product.deleteMany();
  //목(mock) 새로운 데이터 삽입
  await Prisma.user.createMany({
    data: USERS,
    skipDuplicates: true,
  });
  await Prisma.product.createMany({
    data: PRODUCTS,
    skipDuplicates: true,
  });
}

main()
  .then(async () => {
    await Prisma.$disconnect();
  })
  .catch(async (err) => {
    console.log(err);
    await Prisma.$disconnect();
    process.exit(1);
  });
