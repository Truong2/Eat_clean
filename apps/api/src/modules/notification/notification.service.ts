import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const [items, unreadCount] = await this.prisma.$transaction([
      this.prisma.adminNotification.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      this.prisma.adminNotification.count({ where: { isRead: false } }),
    ]);
    return { items, unreadCount };
  }

  async markRead(id: string) {
    const notification = await this.prisma.adminNotification.findUnique({ where: { id } });
    if (!notification) throw Errors.orderNotFound();
    return this.prisma.adminNotification.update({ where: { id }, data: { isRead: true, readAt: new Date() } });
  }
}
