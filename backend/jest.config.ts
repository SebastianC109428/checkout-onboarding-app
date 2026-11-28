import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile(
  './tsconfig.json',
  ts.sys.readFile,
);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    // Arranque y cableado de Nest: se validan con el e2e, no con unit tests.
    '!src/main.ts',
    '!src/lambda.ts',
    '!src/app.setup.ts',
    '!src/**/*.module.ts',
    // Solo declaraciones (decoradores de TypeORM / interfaces).
    '!src/**/*.orm-entity.ts',
    '!src/domain/ports/**',
    '!src/test-utils/**',
  ],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
  coverageDirectory: './coverage',
  testEnvironment: 'node',
};

export default config;
