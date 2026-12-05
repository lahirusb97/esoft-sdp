import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DataSourceOptions } from 'typeorm';
import { entities } from './entities.js';
import { SnakeNamingStrategy } from './snake-naming.strategy.js';

// Glob patterns need forward slashes, including on Windows.
const migrations = join(
  dirname(fileURLToPath(import.meta.url)),
  'migrations',
  '*.js',
).replaceAll('\\', '/');

export function databaseOptions(
  env: (key: string) => string | undefined,
): DataSourceOptions {
  return {
    type: 'postgres',
    host: env('DB_HOST') ?? 'localhost',
    port: Number(env('DB_PORT') ?? 5432),
    username: env('DB_USERNAME') ?? 'postgres',
    password: env('DB_PASSWORD') ?? 'postgres',
    database: env('DB_NAME') ?? 'esoft',
    entities,
    migrations: [migrations],
    namingStrategy: new SnakeNamingStrategy(),
    uuidExtension: 'pgcrypto',
    synchronize: false,
  };
}
