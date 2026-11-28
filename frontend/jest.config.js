/** @type {import('jest').Config} */
export default {
  testEnvironment: 'jsdom',
  clearMocks: true,
  roots: ['<rootDir>/src'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.ts'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
    '\\.(svg|png|jpe?g|webp)$': '<rootDir>/src/test/fileMock.ts',
    // appConfig.ts usa import.meta.env (solo existe en Vite); en tests se usa un mock.
    '^(\\.{1,2}/)+appConfig$': '<rootDir>/src/test/appConfig.mock.ts',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/main.tsx',
    '!src/appConfig.ts',
    '!src/test/**',
    '!src/**/*.d.ts',
  ],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
};
