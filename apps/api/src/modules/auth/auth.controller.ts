import { Body, Controller, Get, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import type { AdminUser } from "@prisma/client";
import { AuthService } from "./auth.service";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { adminLoginSchema, type AdminLoginInput } from "@eat-clean/shared-types";
import { SESSION_COOKIE_NAME, SessionAuthGuard } from "../../common/guards/session-auth.guard";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator";

@Controller("admin/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  async login(
    @Body(new ZodValidationPipe(adminLoginSchema)) body: AdminLoginInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, expiresAt, admin } = await this.authService.login(body.loginName, body.password);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      domain: process.env.COOKIE_DOMAIN,
      expires: expiresAt,
    });
    return { admin: { id: admin.id, loginName: admin.loginName } };
  }

  @Post("logout")
  @UseGuards(SessionAuthGuard)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (token) await this.authService.logout(token);
    res.clearCookie(SESSION_COOKIE_NAME);
    return { success: true };
  }

  @Get("me")
  @UseGuards(SessionAuthGuard)
  me(@CurrentAdmin() admin: AdminUser) {
    return { admin: { id: admin.id, loginName: admin.loginName } };
  }
}
