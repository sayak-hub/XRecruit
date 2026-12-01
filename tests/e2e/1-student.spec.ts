import { test, expect, login } from './fixtures';

test.describe('student flows', () => {
  test.beforeEach(async ({ problems }) => { void problems; });

  test('rejects a wrong password with a clear message', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('student@xime.edu.in');
    await page.getByLabel('Password').fill('nope');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toContainText('Email or password is incorrect');
  });

  test('signed-out visitors are sent to the sign in page', async ({ page }) => {
    await page.goto('/applications');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('discover, filter, drive sections and eligibility', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await expect(page.getByRole('heading', { name: 'Placement drives' })).toBeVisible();
    await expect(page.getByText('Management Trainee')).toBeVisible();
    await expect(page.getByText('Not eligible').first()).toBeVisible();

    await page.getByLabel('Stream').selectOption('Finance');
    await expect(page.getByText('Relationship Manager')).toBeVisible();
    await expect(page.getByText('Management Trainee')).toHaveCount(0);
    await page.getByRole('button', { name: 'Clear filters' }).click();

    await page.getByLabel('Role').fill('operations');
    await expect(page.getByText('Operations Manager')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).click();

    await page.getByRole('tab', { name: 'Upcoming' }).click();
    await expect(page.getByText('Sales Manager')).toBeVisible();
    await page.getByRole('tab', { name: 'Completed' }).click();
    await expect(page.getByText('Sales & Marketing Trainee')).toBeVisible();
  });

  test('ineligible drive explains why and hides the form', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: /Operations Manager/ }).click();
    await expect(page.getByText('You are not eligible')).toBeVisible();
    await expect(page.getByText(/Open to Operations students/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit application' })).toHaveCount(0);
  });

  test('apply, then track the application', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: /Management Trainee/ }).click();
    await page.getByRole('button', { name: 'Submit application' }).click(); // required answer is empty
    await expect(page).toHaveURL(/\/drives\/1$/);
    await page.getByLabel('Why do you want this role?').fill('The rotation across brand and sales fits my background.');
    await page.getByRole('button', { name: 'Submit application' }).click(); // Google link is empty
    await expect(page).toHaveURL(/\/drives\/1$/);
    await page.getByLabel('Google link').fill('https://example.com/resume');
    await page.getByRole('button', { name: 'Submit application' }).click();
    await expect(page.getByRole('alert')).toContainText('valid Google link');
    await page.getByLabel('Google link').fill('https://drive.google.com/file/d/abc123/view');
    await page.getByRole('button', { name: 'Submit application' }).click();
    await expect(page.getByText('You have applied')).toBeVisible();
    await page.getByRole('link', { name: 'See progress' }).click();
    await expect(page.getByRole('heading', { name: 'My applications' })).toBeVisible();
    const card = page.getByRole('listitem').filter({ hasText: 'Management Trainee' });
    await expect(card.getByText('Wait for the shortlist')).toBeVisible();
    await expect(card.getByLabel('Progress: Applied')).toBeVisible();
    await expect(card.getByRole('link', { name: 'https://drive.google.com/file/d/abc123/view' })).toBeVisible();
  });

  test('drive page offers a sample JD as a PDF download', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: /Management Trainee/ }).click();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download JD (PDF)' }).click()]);
    expect(dl.suggestedFilename()).toBe('JD-Hindustan-Unilever-Management-Trainee.pdf');
    const path = await dl.path();
    expect((await import('node:fs')).readFileSync(path!).subarray(0, 5).toString()).toBe('%PDF-');
  });

  test('interview details and next step show for a drive in progress', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'My applications' }).first().click();
    const card = page.getByRole('listitem').filter({ hasText: 'Category Manager' }).first();
    await expect(card.getByText(/^Personal interview:/)).toBeVisible();
    await expect(card.getByText(/Panel: R. Kulkarni/)).toBeVisible();
    await expect(card.getByRole('link', { name: 'Open assessment link' })).toBeVisible();
  });

  test('schedule flags clashes and exports a calendar file', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Schedule' }).first().click();
    await expect(page.getByRole('alert').first()).toContainText('Clashes with');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Add to calendar' }).click()]);
    expect(dl.suggestedFilename()).toBe('xrecruit-schedule.ics');
  });

  test('deadline reminder arrives in the notification bell', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('button', { name: /Notifications/ }).click();
    await expect(page.getByText(/Hindustan Unilever.*closes in less than 24 hours/)).toBeVisible();
  });

  test('profile changes update eligibility', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Profile' }).first().click();
    await page.getByLabel('Stream').selectOption('Operations');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByText('Profile saved')).toBeVisible();
    await page.getByRole('link', { name: 'Drives' }).first().click();
    await page.getByRole('link', { name: /Operations Manager/ }).click();
    await expect(page.getByText('You meet all requirements.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Submit application' })).toBeVisible();
  });
});
