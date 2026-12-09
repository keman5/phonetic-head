import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from './server.mjs';
import {launchBrowser} from './browser-test-utils.mjs';

test('Duolingo skill path, Layer-0 3D mouth stage, 5-step quest modal, inline 3D starter drawer and profile work end-to-end', {timeout: 150000}, async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'phonetic-starter-ui-'));
  const app = createApp({dataDir, key: ''});
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  const browser = await launchBrowser();
  t.after(async () => {
    await browser.close();
    await new Promise(resolve => app.close(resolve));
    await rm(dataDir, {recursive: true, force: true});
  });

  const base = 'http://127.0.0.1:' + app.address().port;
  const page = await browser.newPage({locale: 'zh-CN', viewport: {width: 1440, height: 920}});
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));

  // 1. Home page: Layer-0 Live 3D Mouth Stage + Compact 2-Column Unit Blocks (16 Nodes)
  await page.goto(base + '/');
  await page.locator('.duo-node-btn').first().waitFor();
  assert.equal(await page.locator('#age-pills button').count(), 5);
  assert.equal(await page.locator('.duo-unit').count(), 4);
  assert.equal(await page.locator('.duo-node-btn').count(), 16);
  const desktopUnits = await page.locator('.duo-unit').evaluateAll(els => els.map(el => {
    const r = el.getBoundingClientRect();
    return {x: Math.round(r.x), y: Math.round(r.y), h: Math.round(r.height)};
  }));
  assert.equal(desktopUnits[0].y, desktopUnits[1].y, 'desktop renders 2 unit blocks per row');
  assert(desktopUnits[1].x > desktopUnits[0].x, 'second unit block sits to the right of first');
  const brandBox = await page.locator('.school-header .brand').boundingBox();
  assert(brandBox.x <= 40, `expected top-left brand logo anchored near left edge, got x=${brandBox.x}`);
  assert.equal(await page.locator('.school-header .brand-logo svg').count(), 1);
  assert.equal(await page.locator('.duo-node-row').count(), 16);
  await page.waitForFunction(() => document.querySelector('#home-3d-frame')?.contentWindow?.teachingPlayer?.ready, null, {timeout: 60000});

  // Switch age track and verify path adapts
  await page.locator('#age-pills button', {hasText: '2–3 岁'}).click();
  assert.match(await page.locator('#roadmap-daily-meta').innerText(), /不教音标/);
  await page.locator('#age-pills button', {hasText: '8–9 岁'}).click();

  // Complete a full 5-step Duolingo Quest right on the home screen!
  await page.locator('.duo-node-btn.is-current').click();
  await page.locator('#quest-modal:not([hidden])').waitFor();
  // Step 1: 3D Mouth Observation
  assert.equal(await page.locator('#quest-3d-slot').isVisible(), true);
  await page.locator('#quest-action').click();
  // Step 2: Listen & Pick
  await page.locator('.quest-option-card').first().click();
  await page.locator('#quest-action').click();
  await page.locator('#quest-action').click();
  // Step 3: Word Blocks
  const tileCount = await page.locator('.quest-tile-bank .quest-tile').count();
  for (let i = 0; i < Math.min(3, tileCount); i++) {
    await page.locator('.quest-tile-bank .quest-tile:not(:disabled)').first().click();
  }
  await page.locator('#quest-action').click();
  await page.locator('#quest-action').click();
  // Step 4: 2-Column Pair Match (match all 4 pairs by matching data-left & data-right IDs)
  const leftIds = await page.locator('[data-left]').evaluateAll(els => els.map(e => e.dataset.left));
  for (const id of leftIds) {
    await page.locator(`[data-left="${id}"]`).click();
    await page.locator(`[data-right="${id}"]`).click();
  }
  await page.locator('#quest-action').click();
  // Step 5: IPA Radar
  await page.locator('.quest-option-card').first().click();
  await page.locator('#quest-action').click();
  await page.locator('#quest-action').click();
  // Celebration screen -> Claim XP & return to path
  await page.locator('.quest-celebration').waitFor();
  await page.locator('#quest-action').click();
  assert.equal(await page.locator('#quest-modal').isVisible(), false);
  assert.equal(await page.locator('.duo-node-btn.is-done').count(), 1);
  assert.match(await page.locator('.hud-xp').innerText(), /[1-9]\d* XP/);

  // 2. Starter hub via global route transition + Instant Inline 3D Mouth Drawer
  await page.locator('.site-navigation a[data-destination="starter"]').click();
  await page.locator('#global-route-loader').waitFor({state: 'attached'});
  await page.waitForFunction(() => document.documentElement.dataset.routeReady === 'true');
  await page.locator('#panel-letters .starter-card').first().waitFor();
  assert.equal(await page.locator('#panel-letters .starter-card').count(), 26);

  // Open Inline 3D Drawer in 1 click without leaving starter.html
  await page.locator('#panel-letters [data-open-3d]').first().click();
  await page.locator('#starter-3d-drawer:not([hidden])').waitFor();
  assert.equal(await page.frameLocator('#starter-3d-frame').locator('#global-route-loader').count(), 0);
  const initialBox = await page.locator('#starter-3d-drawer').boundingBox();
  assert(initialBox.width >= 700 && initialBox.height >= 540, `expected 2x enlarged default 3D drawer, got ${initialBox.width}x${initialBox.height}`);
  // Drag top-left (nw) corner: 3D iframe stays frozen during drag and resizes only on pointerup
  const frameBefore = await page.locator('#starter-3d-frame').boundingBox();
  const nw = await page.locator('#starter-3d-drawer .drawer-resize-handle.is-nw').boundingBox();
  await page.mouse.move(nw.x + nw.width / 2, nw.y + nw.height / 2);
  await page.mouse.down();
  await page.mouse.move(nw.x - 60, nw.y - 40, {steps: 5});
  const frameMidDrag = await page.locator('#starter-3d-frame').boundingBox();
  assert(Math.abs(frameMidDrag.width - frameBefore.width) <= 2 && Math.abs(frameMidDrag.height - frameBefore.height) <= 2,
    `expected 3D iframe to stay frozen mid-drag, before=${frameBefore.width}x${frameBefore.height}, mid=${frameMidDrag.width}x${frameMidDrag.height}`);
  await page.mouse.up();
  const resizedBox = await page.locator('#starter-3d-drawer').boundingBox();
  const frameAfter = await page.locator('#starter-3d-frame').boundingBox();
  assert(resizedBox.width >= initialBox.width + 40 && resizedBox.height >= initialBox.height + 25,
    `expected NW resize to grow drawer, before=${initialBox.width}x${initialBox.height}, after=${resizedBox.width}x${resizedBox.height}`);
  assert(frameAfter.width >= frameBefore.width + 40 && frameAfter.height >= frameBefore.height + 25,
    `expected 3D iframe to resize after pointerup, before=${frameBefore.width}x${frameBefore.height}, after=${frameAfter.width}x${frameAfter.height}`);
  await page.locator('#drawer-3d-close').click();
  assert.equal(await page.locator('#starter-3d-drawer').isVisible(), false);

  await page.locator('[data-tab="phonemes"]').click();
  assert.equal(await page.locator('#panel-phonemes .starter-card').count(), 44);
  await page.locator('[data-pfilter="short7"]').click();
  assert.equal(await page.locator('#panel-phonemes .starter-card').count(), 7);

  await page.locator('[data-tab="phonics"]').click();
  assert.equal(await page.locator('.phonics-group').count(), 5);

  await page.locator('[data-tab="words"]').click();
  assert.equal(await page.locator('#panel-words .starter-card').count(), 326);
  await page.locator('[data-tier="core60"]').click();
  assert.equal(await page.locator('#panel-words .starter-card').count(), 60);

  await page.locator('[data-tab="songs"]').click();
  assert.equal(await page.locator('.song-list button').count(), 7);

  await page.locator('[data-tab="games"]').click();
  assert.equal(await page.locator('.game-selector button').count(), 6);

  // 3. Profile / Parents page & responsive 320px/1440px check
  await page.goto(base + '/parents.html');
  assert.equal(await page.locator('#route-table-body tr').count(), 5);
  assert.equal(await page.locator('#parent-badges .kpi-card').count(), 5);

  for (const route of ['/', '/starter.html', '/parents.html', '/lab.html']) {
    await page.goto(base + route);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({width, height: 900});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route}: fits ${width}px`);
      if (route === '/') {
        const ys = await page.locator('.duo-unit').evaluateAll(els => els.slice(0, 2).map(el => Math.round(el.getBoundingClientRect().y)));
        if (width >= 768) assert.equal(ys[0], ys[1], `unit blocks are 2-per-row at ${width}px`);
        else assert(ys[1] > ys[0], `unit blocks stack 1-per-row at ${width}px`);
      }
    }
  }

  // 4. English locale check (zero untranslated Chinese across all new screens & quest modal)
  const enContext = await browser.newContext({locale: 'en-GB'});
  const enPage = await enContext.newPage();
  enPage.on('pageerror', err => errors.push(err.message));
  for (const route of ['/', '/starter.html', '/starter.html?tab=phonemes', '/starter.html?tab=phonics', '/starter.html?tab=words', '/starter.html?tab=songs', '/starter.html?tab=games', '/parents.html']) {
    await enPage.goto(base + route);
    await enPage.locator('#language-select').waitFor();
    if (route === '/') {
      await enPage.locator('.duo-node-btn.is-current').click();
      await enPage.locator('#quest-modal:not([hidden])').waitFor();
    }
    const han = await enPage.evaluate(() => {
      const found = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!n.parentElement.closest('script,style,textarea,input,#language-select') && /\p{Script=Han}/u.test(n.textContent)) found.push(n.textContent.trim());
      }
      return found;
    });
    assert.deepEqual(han, [], `${route} has untranslated Chinese`);
  }
  await enContext.close();
  assert.deepEqual(errors, []);
});
