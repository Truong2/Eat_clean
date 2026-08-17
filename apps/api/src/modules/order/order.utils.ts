import * as crypto from "node:crypto";
import type { Prisma } from "@prisma/client";

export function generatePublicAccessToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** tx: Prisma.TransactionClient truyền vào từ prisma.$transaction(async (tx) => ...) */
export async function generateOrderCode(tx: Prisma.TransactionClient): Promise<string> {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const countToday = await tx.order.count({
    where: { orderCode: { startsWith: `EC-${datePart}-` } },
  });
  const seq = String(countToday + 1).padStart(4, "0");
  return `EC-${datePart}-${seq}`;
}
