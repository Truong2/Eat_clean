import { Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";
import { NotificationService } from "./notification.service";
import { SessionAuthGuard } from "../../common/guards/session-auth.guard";

@UseGuards(SessionAuthGuard)
@Controller("admin/notifications")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  list() {
    return this.notificationService.list();
  }

  @Patch(":id/read")
  markRead(@Param("id") id: string) {
    return this.notificationService.markRead(id);
  }
}
