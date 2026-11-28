import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const buildTypeOrmOptions = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: Number(config.get<string>('DB_PORT', '5432')),
  username: config.get<string>('DB_USER', 'app'),
  password: config.get<string>('DB_PASSWORD', 'app'),
  database: config.get<string>('DB_NAME', 'checkout'),
  autoLoadEntities: true,
  // Crea/ajusta las tablas desde las entidades. Útil para la prueba; en un
  // proyecto real se usarían migraciones.
  synchronize: config.get<string>('DB_SYNC', 'true') === 'true',
  ssl: config.get<string>('DB_SSL', 'false') === 'true' ? { rejectUnauthorized: false } : false,
  // En Lambda cada contenedor atiende una petición a la vez: pocas conexiones bastan.
  extra: { max: Number(config.get<string>('DB_POOL_MAX', '10')) },
});
