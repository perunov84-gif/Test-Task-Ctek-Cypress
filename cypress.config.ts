import { defineConfig } from 'cypress';

export default defineConfig({
  env: {
    username: process.env.CTEK_USERNAME,
    password: process.env.CTEK_PASSWORD,
  },
  e2e: {
    baseUrl: 'https://demo.app.stack-it.ru/fl/',
    viewportWidth: 1920,
    viewportHeight: 1080,
    defaultCommandTimeout: 30000,
    requestTimeout: 30000,
    responseTimeout: 30000,
    pageLoadTimeout: 60000,
    video: false,
    screenshotOnRunFailure: false,
    specPattern: 'cypress/e2e/**/*.cy.{js,ts}',
    supportFile: 'cypress/support/e2e.ts',
  },
});
