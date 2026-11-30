import { expect, test } from '@playwright/test';
import { API, apiToken, authHeader, login } from './helpers';

test('dashboard figures match the API and the chart covers 7 days', async ({ page, request }) => {
  const token = await apiToken(request, 'auditor');
  const res = await request.get(`${API}/api/dashboard/`, { headers: authHeader(token) });
  expect(res.status()).toBe(200);
  const data = await res.json();

  expect(data.total_storage).toBe(24); // A1 is not storage
  expect(data.occupied + data.free).toBe(24);
  expect(data.history).toHaveLength(7);
  expect(data.history.at(-1).occupied).toBe(data.occupied); // today's bar is "as of now"

  await login(page, 'auditor');
  await page.getByTestId('nav-dashboard').click();
  await expect(page.getByTestId('stat-total')).toHaveText('24');
  await expect(page.getByTestId('stat-occupied')).toHaveText(String(data.occupied));
  await expect(page.getByTestId('stat-free')).toHaveText(String(data.free));
  await expect(page.getByTestId('occupancy-chart').locator('[data-testid^="bar-"]')).toHaveCount(7);
  await expect(page.getByTestId('in-stock-table').locator('tbody tr')).toHaveCount(data.in_stock_pallets.length);
});

test('the shuttle page shows the values stored in the database', async ({ page, request }) => {
  const token = await apiToken(request, 'technician');
  const shuttle = await (await request.get(`${API}/api/shuttle/`, { headers: authHeader(token) })).json();

  await login(page, 'technician');
  await page.getByTestId('nav-shuttle').click();
  await expect(page.getByTestId('shuttle-id')).toHaveText(shuttle.identifier);
  await expect(page.getByTestId('shuttle-status')).toHaveText(shuttle.status);
  await expect(page.getByTestId('shuttle-battery')).toHaveText(`${shuttle.battery_percent}%`);
});