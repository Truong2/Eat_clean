import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import type { Response } from "express";
import { AppError } from "../errors";

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof AppError) {
      return res
        .status(exception.httpStatus)
        .json({ error: { code: exception.code, message: exception.message, details: exception.details } });
    }
    if (exception instanceof HttpException) {
      return res.status(exception.getStatus()).json({ error: { code: "SYS_001", message: exception.message } });
    }
    this.logger.error(exception as Error);
    return res.status(500).json({ error: { code: "SYS_001", message: "Internal server error" } });
  }
}
