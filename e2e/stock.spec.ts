import { expect, test } from '@playwright/test';
import {
  API, apiToken, authHeader, fillLoadForm, freeLocations, loadViaApi, login, uniqueId, unloadIfPresent,
} from './helpers';

test('technician loads a pallet, a duplicate is rejected, and a confirmed unload frees the cell', async ({ page, request }) => {
  const token = await apiToken(request, 'technician');
  const [target, other] = await freeLocations(request, token, 2);
  const pallet = uniqueId('E2E');

  try {
    await login(page, 'technician');
    const openLoad = () => page.locator('.map-head').getByRole('button', { name: 'Load pallet', exact: true }).click();

    // Load through the dialog.
    await openLoad();
    let dialog = page.getByRole('dialog', { name: 'Load pallet' });
    await fillLoadForm(dialog, pallet, target);
    await dialog.getByRole('button', { name: 'Load pallet', exact: true }).click();

    await expect(page.getByTestId('status-message')).toContainText(`Pallet ${pallet} loaded to ${target}.`);
    const cell = page.getByTestId(`cell-${target}`);
    await expect(cell).toHaveAttribute('data-state', 'occupied');
    await expect(cell).toContainText('Occupied'); // state is written as text, not colour only
    await expect(cell).toContainText(pallet);

    // Selecting the occupied location shows the pallet details.
    await cell.click();
    const details = page.getByRole('dialog', { name: `Location ${target}` });
    await expect(details).toContainText(pallet);
    await expect(details).toContainText('E2E test item');
    await details.getByRole('button', { name: 'Close' }).click();

    // The same pallet number cannot be in stock twice.
    await openLoad();
    dialog = page.getByRole('dialog', { name: 'Load pallet' });
    await fillLoadForm(dialog, pallet, other, `BC2-${pallet}`);
    await dialog.getByRole('button', { name: 'Load pallet', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText(`Pallet number ${pallet} is already in the warehouse.`);
    await expect(dialog.getByLabel('Pallet number')).toHaveAttribute('aria-invalid', 'true');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByTestId(`cell-${other}`)).toHaveAttribute('data-state', 'free');

    // Unload asks for confirmation first.
    await cell.click();
    await details.getByRole('button', { name: 'Unload', exact: true }).click();
    await expect(details).toContainText(`Unload pallet ${pallet}?`);
    await details.getByRole('button', { name: 'Confirm unload' }).click();
    await expect(page.getByTestId('status-message')).toContainText(`unloaded from ${target}`);
    await expect(cell).toHaveAttribute('data-state', 'free');
  } finally {
    await unloadIfPresent(request, token, pallet);
  }
});

test('an invalid quantity is caught in the dialog and nothing is loaded', async ({ page, request }) => {
  const token = await apiToken(request, 'technician');
  const [target] = await freeLocations(request, token);

  await login(page, 'technician');
  await page.locator('.map-head').getByRole('button', { name: 'Load pallet', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });
  await fillLoadForm(dialog, uniqueId('E2E'), target);
  await dialog.getByLabel('Quantity').fill('0');
  await dialog.getByRole('button', { name: 'Load pallet', exact: true }).click();

  await expect(dialog).toContainText('Quantity must be a whole number of at least 1.');
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId(`cell-${target}`)).toHaveAttribute('data-state', 'free');
});

test('a change made in another session appears on the map within 5 seconds', async ({ page, request }) => {
  const token = await apiToken(request, 'technician');
  const [code] = await freeLocations(request, token);
  const pallet = uniqueId('E2E');

  try {
    await login(page, 'auditor'); // the watching session
    const cell = page.getByTestId(`cell-${code}`);
    await expect(cell).toHaveAttribute('data-state', 'free');

    await loadViaApi(request, token, pallet, code); // the other session
    await expect(cell).toHaveAttribute('data-state', 'occupied', { timeout: 5_000 });
    await expect(cell).toContainText(pallet);

    const res = await request.post(`${API}/api/locations/${code}/unload/`, { headers: authHeader(token) });
    expect(res.status()).toBe(200);
    await expect(cell).toHaveAttribute('data-state', 'free', { timeout: 5_000 });
  } finally {
    await unloadIfPresent(request, token, pallet);
  }
});