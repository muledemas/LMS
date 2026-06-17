import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/src/test-env.ts'],
  roots: ['<rootDir>/src'],
  moduleNameMapper: {
    '^@domain/(.*)$':         '<rootDir>/src/domain/$1',
    '^@application/(.*)$':    '<rootDir>/src/application/$1',
    '^@infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@presentation/(.*)$':   '<rootDir>/src/presentation/$1',
  },
  collectCoverageFrom: ['src/**/*.ts', '!src/**/__tests__/**'],
};

export default config;
