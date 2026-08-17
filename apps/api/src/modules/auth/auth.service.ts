import { Injectable } from "@nestjs/common";
import * as crypto from "node:crypto";
import * as argon2 from "argon2";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8h

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(loginName: string, password: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { loginName } });
    if (!admin || admin.status !== "ACTIVE") throw Errors.invalidCredentials();

    const valid = await argon2.verify(admin.passwordHash, password);
    if (!valid) throw Errors.invalidCredentials();

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await this.prisma.$transaction([
      this.prisma.adminSession.create({ data: { adminUserId: admin.id, tokenHash, expiresAt } }),
      this.prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } }),
    ]);

    return { token, expiresAt, admin };
  }

  async validateSession(token: string) {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash },
      include: { adminUser: true },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw Errors.sessionExpired();
    }
    return session.adminUser;
  }

  async logout(token: string) {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await this.prisma.adminSession.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
  }
}
