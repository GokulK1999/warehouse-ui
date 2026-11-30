import { expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';

export type Role = 'admin' | 'auditor' | 'technician';

/** Where the API runs. The evaluator sets API_BASE_URL; the fallback matches local development. */
export const API = (
  process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

/** Demo credentials always come from the environment, never from the repository. */
export function creds(role: Role) {
  const prefix = `EVAL_${role.toUpperCase()}`;
  const username = process.env[`${prefix}_USERNAME`];
  const password = process.env[`${prefix}_PASSWORD`];
  if (!username || !password) {
    throw new Error(`Set ${prefix}_USERNAME and ${prefix}_PASSWORD before running the tests.`);
  }
  return { username, password };
}

/** A value no earlier run has used, so the suite can repeat on the same database. */
export function uniqueId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
}

export async function signIn(page: Page, username: string, password: string) {
  await page.goto('/');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

export async function login(page: Page, role: Role) {
  const { username, password } = creds(role);
  await signIn(page, username, password);
  await expect(page.getByTestId('current-user')).toHaveText(username);
}

export async function fillLoadForm(dialog: Locator, pallet: string, location: string, barcode = `BC-${pallet}`) {
  await dialog.getByLabel('Pallet number').fill(pallet);
  await dialog.getByLabel('Barcode').fill(barcode);
  await dialog.getByLabel('Item / product name').fill('E2E test item');
  await dialog.getByLabel('Quantity').fill('5');
  await dialog.getByLabel('Destination location').selectOption(location);
}

// ---- Direct API calls: setup, clean-up and backend permission checks ----

export async function apiToken(request: APIRequestContext, role: Role) {
  const res = await request.post(`${API}/api/auth/login/`, { data: creds(role) });
  expect(res.status(), `API login as ${role}`).toBe(200);
  return ((await res.json()) as { token: string }).token;
}

export const authHeader = (token: string) => ({ Authorization: `Token ${token}` });

interface CellJson { code: string; state: string; pallet: { pallet_number: string } | null }

export async function cells(request: APIRequestContext, token: string) {
  const res = await request.get(`${API}/api/locations/`, { headers: authHeader(token) });
  expect(res.status()).toBe(200);
  return (await res.json()) as CellJson[];
}

/** Free storage locations right now, so tests never depend on a fixed layout. */
export async function freeLocations(request: APIRequestContext, token: string, needed = 1) {
  const free = (await cells(request, token)).filter((c) => c.state === 'free').map((c) => c.code);
  if (free.length < needed) throw new Error(`Need ${needed} free location(s), found ${free.length}.`);
  return free;
}

export async function loadViaApi(request: APIRequestContext, token: string, pallet: string, location: string) {
  const res = await request.post(`${API}/api/pallets/load/`, {
    headers: authHeader(token),
    data: { pallet_number: pallet, barcode: `BC-${pallet}`, item_name: 'E2E test item', quantity: 3, location },
  });
  expect(res.status(), await res.text()).toBe(201);
}

/** Clean-up: unload the pallet if a test left it in stock. */
export async function unloadIfPresent(request: APIRequestContext, token: string, pallet: string) {
  const cell = (await cells(request, token)).find((c) => c.pallet?.pallet_number === pallet);
  if (cell) await request.post(`${API}/api/locations/${cell.code}/unload/`, { headers: authHeader(token) });
}