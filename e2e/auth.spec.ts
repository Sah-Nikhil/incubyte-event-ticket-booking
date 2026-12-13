import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('an account can sign in again after ending its first session', async ({page}) => {
  const email = randomUUID() + '@example.test'
  const password = 'Windmill@483'
  await page.goto('/register')
  await page.getByLabel('Email', {exact:true}).fill(email)
  await page.getByLabel('Password', {exact:true}).fill(password)
  await page.getByRole('button', {name:'Create account'}).click()
  await expect(page).toHaveURL(/\/events$/)
  await page.reload()
  await page.getByRole('button', {name:'Log out'}).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button',{name:'Log in'})).toBeVisible()
  await page.getByLabel('Email', {exact:true}).fill(email)
  await page.getByLabel('Password', {exact:true}).fill(password)
  await page.getByRole('button', {name:'Log in'}).click()
  await expect(page.getByRole('heading', {name:'Upcoming events'})).toBeVisible()
})
