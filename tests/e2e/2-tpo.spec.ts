import { test, expect, login } from './fixtures';
import { toLocalIso } from './util';

test.describe('placement team flows', () => {
  test.beforeEach(async ({ problems }) => { void problems; });

  test('student cannot reach placement team pages', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: 'Placement drives' })).toBeVisible();
  });

  test('publish a drive with a custom question', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('link', { name: 'Publish a drive' }).click();
    await page.getByLabel('Company').fill('Zoho');
    await page.getByLabel('Role', { exact: true }).fill('Product Associate');
    await page.getByLabel('Job description').fill('Work with product managers on roadmap and analytics.');
    await page.getByLabel('Apply by').fill(toLocalIso(5 * 864e5));
    await page.getByText('Business Analytics', { exact: true }).click();
    await page.getByLabel('Question 1').fill('Link to a project you are proud of');
    await page.getByRole('button', { name: 'Publish drive' }).click();
    await expect(page.getByRole('heading', { name: 'Product Associate, Zoho' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to drives' }).click();
    await expect(page.getByText('Product Associate')).toBeVisible();
  });

  test('download a sample JD from the drives list', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('row', { name: /Category Manager/ }).getByRole('button', { name: /Download JD/ }).click()]);
    expect(dl.suggestedFilename()).toBe('JD-Flipkart-Category-Manager.pdf');
  });

  test('validation: deadline before opening time is rejected', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.goto('/drives/new');
    await page.getByLabel('Company').fill('Test Co');
    await page.getByLabel('Role', { exact: true }).fill('Tester');
    await page.getByLabel('Job description').fill('x');
    await page.getByLabel('Apply by').fill(toLocalIso(-864e5));
    await page.getByRole('button', { name: 'Publish drive' }).click();
    await expect(page.getByRole('alert')).toContainText('deadline must be after');
  });

  test('applicants: change status and schedule with clash handling', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('row', { name: /Category Manager/ }).getByRole('link', { name: 'Applicants' }).click();
    await expect(page.getByRole('heading', { name: /Category Manager/ })).toBeVisible();
    const demoRow = page.getByRole('row', { name: /Sayak Banerjee/ });
    await expect(demoRow.getByRole('link', { name: 'Open Google link' })).toHaveAttribute('href', /^https:\/\/drive\.google\.com\//);
    await demoRow.getByLabel(/Status for/).selectOption('Selected');
    await expect(page.getByText('Sayak Banerjee moved to Selected.')).toBeVisible();
    await page.getByRole('button', { name: 'Selected (' }).click();
    await expect(page.getByRole('row', { name: /Sayak Banerjee/ })).toBeVisible();
    await page.getByRole('button', { name: 'All' }).click();

    // Book a slot that overlaps the student's existing PI (two days ahead 10:00-10:45 UTC): same-student clash.
    await page.getByRole('row', { name: /Sayak Banerjee/ }).getByRole('button', { name: 'Schedule' }).click();
    const dlg = page.getByRole('dialog');
    const start = await page.evaluate(() => { const d = new Date(); d.setUTCDate(d.getUTCDate() + 2); d.setUTCHours(10, 15, 0, 0); return d.getTime(); });
    const f = (ms: number) => { const d = new Date(ms); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
    await dlg.getByLabel('Starts').fill(f(start));
    await dlg.getByLabel('Ends').fill(f(start + 30 * 6e4));
    await dlg.getByRole('button', { name: 'Book slot' }).click();
    await expect(dlg.getByRole('alert')).toContainText('overlaps another interview');
    await dlg.getByRole('button', { name: 'Book anyway' }).click();
    await expect(page.getByText('Slot booked')).toBeVisible();
  });

  test('bulk shortlist: preview shows problems, commit updates statuses', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('row', { name: /Management Trainee/ }).getByRole('link', { name: 'Upload shortlist' }).click();
    const csv = 'email,status\nstudent@xime.edu.in,Shortlisted\nghost@nowhere.in,Shortlisted\nstudent@xime.edu.in,Flying\n';
    await page.getByLabel('Shortlist file').setInputFiles({ name: 'list.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await page.getByRole('button', { name: 'Preview changes' }).click();
    await expect(page.getByText('No application found for this student.')).toBeVisible();
    await expect(page.getByText('Unknown status "Flying".')).toBeVisible();
    await page.getByRole('button', { name: /Update 1 students/ }).click();
    await expect(page.getByRole('status')).toContainText('1 statuses updated');
  });

  test('analytics charts and campus table render', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('link', { name: 'Analytics' }).first().click();
    await expect(page.getByRole('heading', { name: 'Conversion funnel' })).toBeVisible();
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page.getByRole('row', { name: /Kochi/ })).toBeVisible();
  });

  test('mark a drive completed moves it to Completed', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    page.once('dialog', (d) => d.accept());
    await page.getByRole('row', { name: /Product Associate/ }).getByRole('button', { name: 'Mark completed' }).click();
    await expect(page.getByText('Drive marked as completed.')).toBeVisible();
    await page.getByRole('tab', { name: 'Completed' }).click();
    await expect(page.getByText('Product Associate')).toBeVisible();
  });

  test('student sees status changes as notifications', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('button', { name: /Notifications/ }).click();
    await expect(page.getByText(/Management Trainee\): your status is now Shortlisted/)).toBeVisible();
  });
});
