import { test, expect, login } from './fixtures';

test.describe('trainings and aptitude', () => {
  test.beforeEach(async ({ problems }) => { void problems; });

  test('student sees aptitude scores and can register for a session', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Trainings' }).first().click();
    await expect(page.getByRole('heading', { name: 'Trainings', exact: true })).toBeVisible();
    await expect(page.getByText('Latest score')).toBeVisible();
    await expect(page.getByText('Placement Readiness Test').first()).toBeVisible();
    await expect(page.getByText('Recommended for you').first()).toBeVisible();
    const card = page.getByRole('listitem').filter({ hasText: 'Verbal Ability Bootcamp' });
    await card.getByRole('button', { name: 'Register' }).click();
    await expect(page.getByRole('status')).toContainText('You are registered');
    await expect(card.getByRole('button', { name: /Registered/ })).toBeVisible();
  });

  test('student cannot see other campuses\u2019 sessions', async ({ page }) => {
    await login(page, 'student@xime.edu.in');
    await page.getByRole('link', { name: 'Trainings' }).first().click();
    await expect(page.getByText('Logical Reasoning Workshop')).toHaveCount(0);
    await expect(page.getByText('Quant Speed Maths')).toBeVisible();
  });

  test('placement team sees cohort insight, publishes a session and uploads scores', async ({ page }) => {
    await login(page, 'tpo@xime.edu.in');
    await page.getByRole('link', { name: 'Trainings' }).first().click();
    await expect(page.getByRole('heading', { name: 'Trainings and aptitude' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Students who may need support' })).toBeVisible();
    await page.getByRole('button', { name: 'New session' }).click();
    await page.getByLabel('Title').fill('Case Interview Basics');
    await page.getByRole('button', { name: 'Publish session' }).click();
    await expect(page.getByRole('status')).toContainText('Session published');
    await expect(page.getByText('Case Interview Basics')).toBeVisible();

    await page.getByRole('link', { name: 'Upload scores' }).click();
    await page.getByLabel('Aptitude scores file').setInputFiles({ name: 's.csv', mimeType: 'text/csv', buffer: Buffer.from('email,test,date,quant,verbal,logical\nstudent@xime.edu.in,Mock 4,2026-11-10,80,70,75\nnobody@x.in,Mock 4,2026-11-10,80,70,75\n') });
    await page.getByRole('button', { name: 'Preview scores' }).click();
    await expect(page.getByText('No student found')).toBeVisible();
    await page.getByRole('button', { name: 'Save 1 scores' }).click();
    await expect(page.getByRole('status')).toContainText('1 scores saved');
  });

  test('coordinator sees only their campus and cannot publish sessions', async ({ page }) => {
    await login(page, 'coordinator.kochi@xime.edu.in');
    await page.getByRole('link', { name: 'Trainings' }).first().click();
    await expect(page.getByRole('heading', { name: 'Trainings and aptitude' })).toBeVisible();
    await expect(page.getByRole('row', { name: /Bengaluru/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'New session' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Upload scores' })).toHaveCount(0);
  });
});
