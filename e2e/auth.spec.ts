import { expect, test } from '@playwright/test';
import { creds, login, signIn } from './helpers';

test('a wrong password is rejected with a visible message', async ({ page }) => {
  await signIn(page, creds('technician').username, 'definitely-not-the-password');
  await expect(page.getByRole('alert')).toContainText('Invalid username or password');
  await expect(page.getByTestId('current-user')).toHaveCount(0);
});

const NAV = {
  technician: ['map', 'shuttle'],
  auditor: ['map', 'shuttle', 'dashboard'],
  admin: ['map', 'shuttle', 'dashboard', 'users'],
} as const;

for (const role of ['technician', 'auditor', 'admin'] as const) {
  test(`${role} sees exactly the pages for their role`, async ({ page }) => {
    await login(page, role);
    const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
    await expect(links).toHaveCount(NAV[role].length);
    for (const key of NAV[role]) await expect(page.getByTestId(`nav-${key}`)).toBeVisible();
  });
}

test('signing out ends the session, also after a reload', async ({ page }) => {
  await login(page, 'technician');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByLabel('Username')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Username')).toBeVisible();
});