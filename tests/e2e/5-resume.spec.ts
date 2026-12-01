import { test, expect, login } from './fixtures';

const RESUME = `Education: PGDM, XIME Bengaluru. B.Tech Electronics.
Experience: 3 years as Project Engineer. Led a team of 6 to deliver an analytics dashboard in Power BI and Excel, cutting reporting time by 40%. Worked with stakeholders across operations and supply chain to track vendor performance and inventory.
Projects: Built a sales forecasting model in Python and SQL that improved forecast accuracy by 15%. Presented insights to senior management using PowerPoint.
Skills: Excel, SQL, Python, Power BI, communication, project management, risk and compliance.`;

test.describe('resume, role summary and resume match', () => {
  test('role summary works without a resume', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: /Business Analyst/ }).click();
    await page.getByRole('button', { name: 'Summarise this role' }).click();
    await expect(page.getByRole('heading', { name: 'What you will do' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Skills they look for' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How to prepare' })).toBeVisible();
    // no resume yet: the match card points to Profile
    await expect(page.getByRole('link', { name: 'Add your resume' })).toBeVisible();
    await page.getByRole('link', { name: 'Add your resume' }).click();
    await expect(page).toHaveURL(/\/profile/);
  });

  test('upload a resume, check the match, then remove it', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await page.getByLabel('Resume file').setInputFiles({ name: 'my-resume.txt', mimeType: 'text/plain', buffer: Buffer.from(RESUME) });
    await expect(page.getByText('Resume saved')).toBeVisible();
    await expect(page.getByText('my-resume.txt')).toBeVisible();

    await page.getByRole('link', { name: 'Drives' }).click();
    await page.getByRole('link', { name: /Business Analyst/ }).click();
    await page.getByRole('button', { name: 'Check my resume match' }).click();
    await expect(page.getByRole('img', { name: /Match score \d+ out of 100/ })).toBeVisible();
    await expect(page.getByText(/Strong match|Partial match|Low match/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How to improve your resume' })).toBeVisible();
    await expect(page.getByText('Skills coverage')).toBeVisible();

    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await page.getByRole('button', { name: 'Remove resume' }).click();
    await page.getByRole('button', { name: 'Yes, remove' }).click();
    await expect(page.getByText('Resume removed')).toBeVisible();
    await expect(page.getByLabel('Resume text')).toHaveValue('');
  });

  test('pasted resume that is too short is rejected, unsupported files too', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Profile', exact: true }).click();
    await page.getByLabel('Resume text').fill('Too short to be a resume.');
    await page.getByRole('button', { name: 'Save resume' }).click();
    await expect(page.getByRole('alert')).toContainText('too short');
    await page.getByLabel('Resume file').setInputFiles({ name: 'photo.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('x') });
    await expect(page.getByRole('alert')).toContainText('PDF, Word');
  });

  test('placement team cannot reach resume endpoints', async ({ page, request }) => {
    await login(page, 'tpo@xime.edu.in');
    const token = await page.evaluate(() => localStorage.getItem('xr_token'));
    const r = await request.get('/api/resume', { headers: { Authorization: `Bearer ${token}` } });
    expect(r.status()).toBe(403);
  });
});
