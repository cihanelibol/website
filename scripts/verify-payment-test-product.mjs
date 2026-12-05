import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
try {
 for (const width of [1440, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  await page.goto('https://griakvaryum.com/urunler/9007199254740991', { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert.match(await page.locator('h1').innerText(), /Ödeme Test Ürünü/);
  await page.getByRole('button', { name: 'Sepete Ekle', exact: true }).click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('ga_cart') || '[]').length === 1);
  await page.goto('https://griakvaryum.com/sepet', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByText('Ücretsiz', { exact: true }).first().waitFor();
  const text = await page.locator('main').innerText();
  assert.match(text, /Ücretsiz/);
  assert.match(text, /₺1/);
  assert.doesNotMatch(text, /₺201/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.getByRole('button', { name: 'Teslimat bilgilerine geç' }).click();
  assert.equal(await page.getByRole('heading', { name: 'Teslimat Bilgileri' }).count(), 1);
  console.log(JSON.stringify({ width, product: 'ok', cartTotal: '1 TRY', shipping: 'free', guestForm: 'ok' }));
  await context.close();
 }
} finally { await browser.close(); }

