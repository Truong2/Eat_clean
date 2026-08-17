import { PrismaClient } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await argon2.hash(process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!");

  await prisma.adminUser.upsert({
    where: { loginName: "admin" },
    update: {},
    create: { loginName: "admin", passwordHash, status: "ACTIVE" },
  });

  await prisma.storefrontSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      storeLocation: "Song Liễu, Bắc Ninh",
      freeDeliveryRadiusKm: 5,
    },
  });

  // eslint-disable-next-line no-console
  console.log("Seed completed. Admin login: admin / mật khẩu = SEED_ADMIN_PASSWORD trong .env");
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
