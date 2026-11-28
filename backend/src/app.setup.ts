import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { originVerifyMiddleware } from './interfaces/http/origin-verify.middleware';

/** Configuración HTTP compartida por el servidor local (main.ts) y AWS Lambda (lambda.ts). */
export function setupApp(app: INestApplication): void {
  const config = app.get(ConfigService);

  // Detrás de CloudFront: la IP real del cliente viene en X-Forwarded-For.
  app.getHttpAdapter().getInstance().set('trust proxy', true);
  // En AWS solo se aceptan peticiones que llegan a través de CloudFront.
  app.use(originVerifyMiddleware(config.get<string>('ORIGIN_VERIFY_SECRET')));

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: config
      .get<string>('CORS_ORIGIN', 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim()),
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Checkout API')
      .setDescription('Productos, transacciones, clientes y entregas')
      .setVersion('1.0')
      .build(),
  );
  SwaggerModule.setup('api/docs', app, document);
}
