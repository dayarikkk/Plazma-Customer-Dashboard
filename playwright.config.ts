import { defineConfig } from '@playwright/test'

// Локально тесты идут по production-сборке. Чтобы проверить опубликованный сайт:
// BASE_URL=https://адрес.vercel.app npm run test:e2e
const deployedUrl = process.env.BASE_URL
const baseURL = deployedUrl ?? 'http://localhost:4173'

export default defineConfig({
  testDir: './src/tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL,
    // PW_CHANNEL=chrome использует установленный Chrome вместо Chromium из Playwright
    channel: process.env.PW_CHANNEL,
  },
  webServer: deployedUrl
    ? undefined
    : { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: baseURL },
})
