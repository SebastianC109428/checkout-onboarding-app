import serverlessExpress from '@codegenie/serverless-express';
import { NestFactory } from '@nestjs/core';
import type { Context } from 'aws-lambda';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import { loadSecretsIntoEnv } from './infrastructure/config/load-secrets';

type AsyncHandler = (event: unknown, context: Context) => Promise<unknown>;

/**
 * Punto de entrada en AWS Lambda. Nest se inicia una sola vez por contenedor
 * (en el "cold start") y se reutiliza en las siguientes invocaciones.
 * serverless-express v5 solo admite handlers async (sin callback).
 */
let server: AsyncHandler | undefined;

async function bootstrap(): Promise<AsyncHandler> {
  await loadSecretsIntoEnv();
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  await app.init();
  return serverlessExpress({ app: app.getHttpAdapter().getInstance() }) as unknown as AsyncHandler;
}

export const handler = async (event: unknown, context: Context): Promise<unknown> => {
  server ??= await bootstrap();
  return server(event, context);
};
