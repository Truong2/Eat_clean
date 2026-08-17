import { NestFactory } from "@nestjs/core";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { AppExceptionFilter } from "./common/filters/app-exception.filter";
import { TransformDecimalInterceptor } from "./common/interceptors/transform-decimal.interceptor";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());
  app.enableCors({
    origin: process.env.WEB_ORIGIN,
    credentials: true,
  });
  app.use(cookieParser());
  app.useGlobalFilters(new AppExceptionFilter());
  app.useGlobalInterceptors(new TransformDecimalInterceptor());
  app.setGlobalPrefix("api/v1");

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`Eat Clean API listening on port ${port}`);
}
bootstrap();
