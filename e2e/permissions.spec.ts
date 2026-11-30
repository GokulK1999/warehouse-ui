import { expect, test } from '@playwright/test';
import { API, apiToken, authHeader, freeLocations, loadViaApi, login, uniqueId, unloadIfPresent } from './helpers';

test('auditor can inspect pallets but has no stock controls', async ({ page, request }) => {
  const tech = await apiToken(request, 'technician');
  const [occupiedCode, freeCode] = await freeLocations(request, tech, 2);
  const pallet = uniqueId('E2E');
  await loadViaApi(request, tech, pallet, occupiedCode);

  try {
    await login(page, 'auditor');
    await expect(page.getByTestId('cell-A1')).toContainText('Transfer');
    await expect(page.getByRole('button', { name: 'Load pallet', exact: true })).toHaveCount(0);

    await page.getByTestId(`cell-${occupiedCode}`).click();
    const details = page.getByRole('dialog', { name: `Location ${occupiedCode}` });
    await expect(details).toContainText(pallet);
    await expect(details.getByRole('button', { name: 'Unload', exact: true })).toHaveCount(0);
    await details.getByRole('button', { name: 'Close' }).click();

    await page.getByTestId(`cell-${freeCode}`).click();
    const free = page.getByRole('dialog', { name: `Location ${freeCode}` });
    await expect(free).toContainText('This location is free.');
    await expect(free.getByRole('button', { name: 'Load a pallet here' })).toHaveCount(0);
  } finally {
    await unloadIfPresent(request, tech, pallet);
  }
});

test('technician cannot open the dashboard or user admin by typing the URL', async ({ page }) => {
  await login(page, 'technician');
  for (const path of ['dashboard', 'users']) {
    await page.goto(`/#/${path}`);
    await expect(page.getByTestId('no-access')).toBeVisible();
  }
});

test('the API enforces roles on its own, without the UI', async ({ request }) => {
  const auditor = await apiToken(request, 'auditor');
  const tech = await apiToken(request, 'technician');
  const [free] = await freeLocations(request, tech);

  const load = await request.post(`${API}/api/pallets/load/`, {
    headers: authHeader(auditor),
    data: { pallet_number: uniqueId('E2E'), barcode: 'X', item_name: 'X', quantity: 1, location: free },
  });
  expect(load.status(), 'auditor cannot load').toBe(403);
  expect((await request.get(`${API}/api/dashboard/`, { headers: authHeader(tech) })).status(), 'technician cannot see dashboard').toBe(403);
  expect((await request.get(`${API}/api/users/`, { headers: authHeader(auditor) })).status(), 'auditor cannot manage users').toBe(403);
  expect((await request.get(`${API}/api/locations/`)).status(), 'no token, no data').toBe(401);
});