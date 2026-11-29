import { expect, type APIRequestContext, type Page } from '@playwright/test'

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

const rawApi = process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || process.env.REACT_APP_API_BASE_URL || 'http://127.0.0.1:8000'
/** Same rule as the app: accept the API root or the /api prefix. */
export const API = (() => { const b = rawApi.trim().replace(/\/+$/, ''); return b.endsWith('/api') ? b : `${b}/api` })()

/** Credentials come only from EVAL_* environment variables, never from the repo. */
export function credentials(role: Role) {
  const username = process.env[`EVAL_${role}_USERNAME`]
  const password = process.env[`EVAL_${role}_PASSWORD`]
  if (!username || !password) throw new Error(`Set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD`)
  return { username, password }
}

export async function login(page: Page, role: Role) {
  const { username, password } = credentials(role)
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
}

// One API login per role per run: the API rate-limits logins.
const tokens = new Map<Role, string>()

export async function token(request: APIRequestContext, role: Role): Promise<string> {
  const cached = tokens.get(role)
  if (cached) return cached
  const response = await request.post(`${API}/auth/login/`, { data: credentials(role) })
  expect(response.ok(), `login as ${role} failed with ${response.status()}`).toBeTruthy()
  const access = (await response.json()).access as string
  tokens.set(role, access)
  return access
}

export const auth = (access: string) => ({ Authorization: `Bearer ${access}` })

export interface Cell { code: string; status: 'free' | 'occupied' | 'transfer'; pallet: { id: number; pallet_number: string } | null }

export async function cells(request: APIRequestContext, access: string): Promise<Cell[]> {
  const response = await request.get(`${API}/warehouse/map/`, { headers: auth(access) })
  return (await response.json()).cells
}

export const uniqueId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase()

/** Unload every pallet this run created (number starts with E2E-), so tests leave the warehouse as found. */
export async function cleanup(request: APIRequestContext) {
  const access = await token(request, 'TECHNICIAN')
  for (const cell of await cells(request, access)) {
    if (cell.pallet?.pallet_number.startsWith('E2E-')) {
      await request.post(`${API}/pallets/unload/`, { headers: auth(access), data: { location_code: cell.code, pallet_id: cell.pallet.id } })
    }
  }
}
/** 16-digit barcode, unique per call (barcodes must be 8–18 digits). */
let barcodeSeq = 0
export const uniqueBarcode = () => `${Date.now()}${String(barcodeSeq++ % 1000).padStart(3, '0')}`
