import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { AuthService } from "../../modules/auth/auth.service";
import { Errors } from "../errors";

export const SESSION_COOKIE_NAME = "eat_clean_admin_session";

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) throw Errors.sessionExpired();
    req.adminUser = await this.authService.validateSession(token);
    return true;
  }
}
