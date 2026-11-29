import { expect, test } from '@playwright/test'
import { API, auth, cells, cleanup, login, token, uniqueBarcode, uniqueId } from './helpers'

test.afterEach(async ({ request }) => cleanup(request))

test('auditor sees no load/unload controls and the API refuses the call', async ({ page, request }) => {
  const tech = await token(request, 'TECHNICIAN')
  const free = (await cells(request, tech)).find((c) => c.status === 'free')
  test.skip(!free, 'warehouse is full')
  const number = uniqueId('E2E')
  const barcode = uniqueBarcode()
  await request.post(`${API}/pallets/load/`, {
    headers: auth(tech), data: { pallet_number: number, barcode, item_name: 'Audit', quantity: 1, location_code: free!.code },
  })

  await login(page, 'AUDITOR')
  await expect(page.getByRole('button', { name: '+ Load pallet' })).toHaveCount(0)
  await page.getByRole('button', { name: new RegExp(`^${free!.code}, Occupied`) }).click()
  await expect(page.getByRole('dialog', { name: `Location ${free!.code}` }).getByText(number).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Unload pallet' })).toHaveCount(0)

  const auditor = await token(request, 'AUDITOR')
  const load = await request.post(`${API}/pallets/load/`, {
    headers: auth(auditor), data: { pallet_number: uniqueId('E2E'), barcode: uniqueBarcode(), item_name: 'x', quantity: 1, location_code: 'E5' },
  })
  expect(load.status()).toBe(403)
  const pallet = (await cells(request, tech)).find((c) => c.code === free!.code)!.pallet!
  const unload = await request.post(`${API}/pallets/unload/`, { headers: auth(auditor), data: { location_code: free!.code, pallet_id: pallet.id } })
  expect(unload.status()).toBe(403)
})

test('technician is refused the dashboard', async ({ page, request }) => {
  await login(page, 'TECHNICIAN')
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
  await page.goto('/dashboard')
  await expect(page.getByText('Access denied')).toBeVisible()
  const response = await request.get(`${API}/dashboard/`, { headers: auth(await token(request, 'TECHNICIAN')) })
  expect(response.status()).toBe(403)
})

test('a second session sees a change within 5 seconds', async ({ browser, request }) => {
  const tech = await token(request, 'TECHNICIAN')
  const free = (await cells(request, tech)).find((c) => c.status === 'free')
  test.skip(!free, 'warehouse is full')
  const watcher = await (await browser.newContext()).newPage()
  await login(watcher, 'AUDITOR')
  await expect(watcher.getByRole('button', { name: `${free!.code}, Free` })).toBeVisible()

  const number = uniqueId('E2E')
  const barcode = uniqueBarcode()
  await request.post(`${API}/pallets/load/`, {
    headers: auth(tech), data: { pallet_number: number, barcode, item_name: 'Live', quantity: 1, location_code: free!.code },
  })
  await expect(watcher.getByRole('button', { name: new RegExp(`^${free!.code}, Occupied`) })).toBeVisible({ timeout: 5000 })
})
