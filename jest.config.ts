import type { Config } from "jest";

const transform = {
  "^.+\\.tsx?$": ["ts-jest", { tsconfig: "tsconfig.test.json" }],
};

const config: Config = {
  projects: [
    {
      displayName: "unit",
      testEnvironment: "node",
      transform,
      testMatch: [
        "<rootDir>/src/__tests__/setup.test.ts",
        "<rootDir>/src/__tests__/services/**/*.test.ts",
      ],
    },
    {
      displayName: "integration",
      testEnvironment: "node",
      transform,
      testMatch: ["<rootDir>/src/__tests__/repositories/**/*.test.ts"],
      globalSetup: "<rootDir>/jest.globalSetup.integration.ts",
      setupFiles: ["<rootDir>/jest.envSetup.integration.ts"],
    },
    {
      displayName: "e2e",
      testEnvironment: "node",
      transform,
      testMatch: ["<rootDir>/src/__tests__/e2e/**/*.test.ts"],
      globalSetup: "<rootDir>/jest.globalSetup.integration.ts",
      setupFiles: ["<rootDir>/jest.envSetup.integration.ts"],
    },
  ],
};

export default config;
