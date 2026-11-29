import { expect, test } from '@playwright/test'
import { API, auth, cells, cleanup, login, token, uniqueBarcode, uniqueId } from './helpers'

test.afterEach(async ({ request }) => cleanup(request))

test('technician loads then unloads a pallet', async ({ page, request }) => {
  const access = await token(request, 'TECHNICIAN')
  const free = (await cells(request, access)).find((c) => c.status === 'free')
  test.skip(!free, 'warehouse is full')
  const number = uniqueId('E2E')
  const barcode = uniqueBarcode()

  await login(page, 'TECHNICIAN')
  await page.getByRole('button', { name: '+ Load pallet' }).click()
  const drawer = page.getByRole('dialog', { name: 'Load pallet' })
  await drawer.getByLabel('Location').selectOption(free!.code)
  await drawer.getByLabel('Pallet number').fill(number)
  await drawer.getByLabel('Barcode').fill(barcode)
  await drawer.getByLabel('Item name').fill('Playwright test item')
  await drawer.getByLabel('Quantity').fill('3')
  await drawer.getByRole('button', { name: 'Load pallet' }).click()
  await expect(page.getByText(`Pallet ${number} loaded into ${free!.code}.`)).toBeVisible()

  const cell = page.getByRole('button', { name: new RegExp(`^${free!.code}, Occupied, pallet ${number}$`) })
  await expect(cell).toBeVisible()
  await cell.click()
  await page.getByRole('button', { name: 'Unload pallet' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Unload pallet' }).click()
  await expect(page.getByText(`Pallet ${number} unloaded from ${free!.code}.`)).toBeVisible()
  await expect(page.getByRole('button', { name: `${free!.code}, Free` })).toBeVisible()
})

test('occupied destination and duplicate barcode are rejected', async ({ page, request }) => {
  const access = await token(request, 'TECHNICIAN')
  const free = (await cells(request, access)).filter((c) => c.status === 'free')
  test.skip(free.length < 2, 'needs two free locations')
  const number = uniqueId('E2E')
  const barcode = uniqueBarcode()
  const first = await request.post(`${API}/pallets/load/`, {
    headers: auth(access),
    data: { pallet_number: number, barcode, item_name: 'First', quantity: 1, location_code: free[0].code },
  })
  expect(first.status()).toBe(201)

  // Occupied destination: the API refuses it (the UI only offers free cells).
  const occupied = await request.post(`${API}/pallets/load/`, {
    headers: auth(access),
    data: { pallet_number: uniqueId('E2E'), barcode: uniqueBarcode(), item_name: 'x', quantity: 1, location_code: free[0].code },
  })
  expect(occupied.status()).toBe(409)

  // Duplicate barcode through the UI shows the server's message.
  await login(page, 'TECHNICIAN')
  await page.getByRole('button', { name: '+ Load pallet' }).click()
  const drawer = page.getByRole('dialog', { name: 'Load pallet' })
  await drawer.getByLabel('Location').selectOption(free[1].code)
  await drawer.getByLabel('Pallet number').fill(uniqueId('E2E'))
  await drawer.getByLabel('Barcode').fill(barcode)
  await drawer.getByLabel('Item name').fill('Duplicate')
  await drawer.getByLabel('Quantity').fill('1')
  await drawer.getByRole('button', { name: 'Load pallet' }).click()
  await expect(drawer.getByRole('alert')).toContainText('already uses this barcode')
})
