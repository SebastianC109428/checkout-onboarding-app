import { ConfigService } from '@nestjs/config';
import { buildTypeOrmOptions } from './typeorm.config';

const configWith = (values: Record<string, string>) =>
  ({
    get: <T>(key: string, fallback?: T) => (values[key] ?? fallback) as T,
  }) as unknown as ConfigService;

describe('buildTypeOrmOptions', () => {
  it('uses defaults when no env vars are set', () => {
    expect(buildTypeOrmOptions(configWith({}))).toMatchObject({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      synchronize: true,
      ssl: false,
    });
  });

  it('reads values from the environment', () => {
    const options = buildTypeOrmOptions(
      configWith({ DB_HOST: 'db', DB_PORT: '5433', DB_SYNC: 'false', DB_SSL: 'true' }),
    );
    expect(options).toMatchObject({
      host: 'db',
      port: 5433,
      synchronize: false,
      ssl: { rejectUnauthorized: false },
    });
  });
});
