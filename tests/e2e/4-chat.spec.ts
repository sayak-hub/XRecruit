import { test, expect, login } from './fixtures';

test.describe('Ask XRecruit chat', () => {
  test('student gets answers from their own data', async ({ page, problems }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('button', { name: 'Ask XRecruit' }).click();
    await expect(page.getByRole('region', { name: 'Ask XRecruit chat' })).toBeVisible();

    await page.getByRole('button', { name: 'Which drives can I apply to?' }).click();
    await expect(page.getByText('You can apply to:')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Ask XRecruit chat' }).getByText(/ at .*, apply by /)).toBeVisible();

    await page.getByLabel('Your question').fill('What is my application status?');
    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Your applications:')).toBeVisible();

    await page.getByRole('button', { name: 'Close chat' }).click();
    await expect(page.getByRole('region', { name: 'Ask XRecruit chat' })).toHaveCount(0);
  });

  test('placement team can open the chat and ask about closing drives', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('button', { name: 'Ask XRecruit' }).click();
    await page.getByRole('button', { name: 'Which drives are closing soon?' }).click();
    await expect(page.getByText(/Closing soon:/)).toBeVisible();
  });

  test('chat requires sign in', async ({ request }) => {
    const r = await request.post('/api/chat', { data: { messages: [{ role: 'user', content: 'hi' }] } });
    expect(r.status()).toBe(401);
  });
});
