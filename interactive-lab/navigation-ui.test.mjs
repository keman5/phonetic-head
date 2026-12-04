import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {launchBrowser} from './browser-test-utils.mjs';

const origin = process.env.TEST_APP_URL || 'http://127.0.0.1:4173';
const labels = ['闯关', '词库', '3D口型', '跟读', '档案'];

test('all pages share five App-Shell navigation tabs (desktop rail & mobile bottom bar) with route-aware selection', {timeout: 120000}, async t => {
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/coach/status', route => route.fulfill({json: {configured: false}}));
  const navigation = page.getByRole('navigation', {name: '学习导航', exact: true});

  async function selection(name) {
    await page.waitForFunction(name => document.querySelector('.site-navigation [aria-current=page]')?.textContent.trim() === name, name);
    assert.equal(await navigation.locator('[aria-current=page]').count(), 1);
    assert.deepEqual((await navigation.getByRole('link').allTextContents()).map(s => s.trim()), labels);
  }

  await mkdir('qa', {recursive: true});
  for (const [route, selected] of [
    ['/', '闯关'],
    ['/learn.html?course=dog', '闯关'],
    ['/starter.html', '词库'],
    ['/lab.html?lesson=dog-sound', '3D口型'],
    ['/practice.html?course=cat', '跟读'],
    ['/parents.html', '档案'],
  ]) {
    await page.goto(origin + route, {waitUntil: 'domcontentloaded'});
    await selection(selected);
    if (route.startsWith('/learn')) await page.waitForFunction(() => document.querySelector('#lesson-name')?.textContent.trim(), null, {timeout: 60000});
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({width, height: 900});
      const bounds = await navigation.getByRole('link').evaluateAll(links => links.map(link => {
        const r = link.getBoundingClientRect();
        return {left: r.left, right: r.right, width: r.width, height: r.height, viewport: innerWidth};
      }));
      assert(bounds.every(r => r.left >= 0 && r.right <= r.viewport && r.width >= 44 && r.height >= 44), `${route}: all five touch targets visible at ${width}px`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}: no overflow at ${width}px`);
    }
  }

  await page.setViewportSize({width: 1440, height: 900});
  await page.goto(origin + '/');
  await selection('闯关');
  await navigation.getByRole('link', {name: '词库', exact: true}).click();
  await selection('词库');
  await page.goBack();
  await selection('闯关');
  await navigation.getByRole('link', {name: '跟读', exact: true}).click();
  await selection('跟读');

  await page.goto(origin + '/lab.html?embed=1&lesson=dog-sound');
  assert.equal(await navigation.isVisible(), false, 'embedded model keeps the parent navigation only');
  assert.deepEqual(errors, []);
});
