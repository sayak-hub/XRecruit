import { test, expect, login } from './fixtures';

test.describe('coordinator flows', () => {
  test.beforeEach(async ({ problems }) => { void problems; });

  test('sees only their campus and cannot change statuses', async ({ page }) => {
    await login(page, 'coordinator.kochi@xime.edu.in');
    await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible();
    await expect(page.getByText('Kochi', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('row', { name: /Bengaluru/ })).toHaveCount(0);
    await page.getByRole('link', { name: 'Drives' }).first().click();
    await expect(page.getByRole('link', { name: 'Publish a drive' })).toHaveCount(0);
    await page.getByRole('row', { name: /Category Manager/ }).getByRole('link', { name: 'Applicants' }).click();
    await expect(page.getByLabel(/Status for/)).toHaveCount(0);
    for (const row of await page.getByRole('row').all()) {
      const t = await row.innerText();
      expect(t).not.toMatch(/Bengaluru|Chennai/);
    }
  });
});
