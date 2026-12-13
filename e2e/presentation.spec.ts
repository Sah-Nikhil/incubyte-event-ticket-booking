import { test, expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

async function capture(page: Page, screen: string, device: string) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth)).toBe(true)
  if (process.env.CAPTURE_SCREENSHOTS === 'true') {
    await page.waitForTimeout(950)
    await page.screenshot({ path: 'docs/screenshots/' + screen + '-' + device + '.png' })
  }
}

test('the public pass is interactive and registration opens the catalogue', async ({page}, info) => {
  await page.goto('/')
  const ticket = page.getByRole('button', {name:/Flip ticket/})
  await expect(ticket).toBeVisible()
  await capture(page, 'landing', info.project.name)
  await ticket.click()
  await expect(ticket).toHaveAttribute('aria-pressed','true')
  await page.getByRole('link', {name:'Explore events'}).click()
  await page.getByLabel('Email',{exact:true}).fill(randomUUID() + '@example.test')
  await page.getByLabel('Password',{exact:true}).fill('Windmill@483')
  await page.getByRole('button',{name:'Create account'}).click()
  const card = page.getByRole('article').filter({hasText:'Midnight Frequencies'})
  await expect(card).toBeVisible()
  await capture(page, 'events', info.project.name)
  await card.getByRole('button',{name:'Book',exact:true}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button',{name:'Confirm booking'}).click()
  await expect(page.getByText('Booking confirmed',{exact:true})).toBeVisible()
  await capture(page,'pass',info.project.name)
})
