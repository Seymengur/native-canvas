import { test } from '@playwright/test';

// README ekran görüntülerini üretir: DOCS=1 npx playwright test e2e/docs.spec.ts
test.skip(!process.env.DOCS, 'Yalnızca DOCS=1 ile çalışır');

test('README ekran görüntüleri', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('username-input').fill('demo');
  await page.getByTestId('login-submit').click();
  await page.getByTestId('empty-hint').waitFor();
  await page.screenshot({ path: 'docs/screenshots/empty-canvas.png' });

  await page.goto('/?test_fixture=four_widgets&fixed_now=2026-12-20T12:00:00Z');
  await page.locator('.react-grid-item').nth(3).waitFor();
  await page.screenshot({ path: 'docs/screenshots/filled-canvas.png' });
});
