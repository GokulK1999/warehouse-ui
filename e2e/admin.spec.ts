import { expect, test } from '@playwright/test';
import { login, signIn } from './helpers';

test('admin creates a user, who can sign in until the admin deactivates them', async ({ page, browser }) => {
  const username = `e2e_${Date.now().toString(36)}`;
  const password = `E2e-${Math.random().toString(36).slice(2, 10)}-Pw9`;

  await login(page, 'admin');
  await page.getByTestId('nav-users').click();
  await page.getByRole('button', { name: 'Create user', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Create user' });
  await dialog.getByLabel('Username').fill(username);
  await dialog.getByLabel('Password', { exact: true }).fill(password);
  await dialog.getByLabel('Role').selectOption('auditor');
  await dialog.getByRole('button', { name: 'Create user', exact: true }).click();

  await expect(page.getByTestId('status-message')).toContainText(`User ${username} created as auditor.`);
  const row = page.getByTestId(`user-row-${username}`);
  await expect(row).toContainText('Active');

  // The new account works in a separate browser session, with auditor pages.
  const other = await browser.newContext();
  const userPage = await other.newPage();
  await signIn(userPage, username, password);
  await expect(userPage.getByTestId('nav-dashboard')).toBeVisible();

  // Deactivating removes access: the open session ends and a new sign-in fails.
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await expect(row).toContainText('Deactivated');
  await userPage.reload();
  await expect(userPage.getByLabel('Username')).toBeVisible();
  await signIn(userPage, username, password);
  await expect(userPage.getByRole('alert')).toContainText('Invalid username or password');
  await other.close();
});