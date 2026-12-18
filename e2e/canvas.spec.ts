import { test, expect } from '@playwright/test';

const FIXTURE_URL = '/?test_fixture=four_widgets&fixed_now=2026-12-20T12:00:00Z';

test.describe('AI-Native Tuval', () => {
  test('normal girişte tuval boş açılır (Z1/Z2)', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.getByTestId('username-input').fill('ayse');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('active-user')).toHaveText('ayse');
    await expect(page.getByPlaceholder('Tuvaline ne eklemek istersin?')).toBeVisible();
    await expect(page.locator('.react-grid-item')).toHaveCount(0);

    // Farklı kullanıcı → ayrı tuval, yine boş
    await page.getByRole('button', { name: 'Çıkış Yap' }).click();
    await page.getByTestId('username-input').fill('mehmet');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('active-user')).toHaveText('mehmet');
    await expect(page.locator('.react-grid-item')).toHaveCount(0);
  });

  test('sabit 4 kutulu tuval ekran görüntüsü (görsel regresyon)', async ({ page }) => {
    await page.goto(FIXTURE_URL);
    await expect(page.locator('.react-grid-item')).toHaveCount(4);
    await expect(page.getByTestId('widget-countdown')).toBeVisible();
    await expect(page).toHaveScreenshot('four-widgets.png');
  });
});
