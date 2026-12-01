#!/usr/bin/env node
/* LIORAH accessibility audit: axe-core (WCAG 2.0/2.1 A and AA rules) on every page,
   desktop and mobile. Requires: npm install --no-save playwright@1.63.0 axe-core@4.10.3 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const SITE = path.resolve(__dirname, '../../website');
const PAGES = fs.readdirSync(SITE).filter(f => f.endsWith('.html')).sort();
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 375, height: 812 } };

(async () => {
  const browser = await chromium.launch();
  let failures = 0, checks = 0;
  for (const [name, vp] of Object.entries(VIEWPORTS)) {
    const page = await browser.newPage({ viewport: vp, reducedMotion: 'reduce' });
    for (const p of PAGES) {
      await page.goto('file://' + path.join(SITE, p));
      await page.addScriptTag({ content: axeSource });
      const r = await page.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }));
      checks++;
      const v = r.violations;
      if (v.length) {
        failures++;
        console.log(`FAIL  ${name} ${p}`);
        v.forEach(x => console.log(`      [${x.impact}] ${x.id}: ${x.help} (${x.nodes.length}) e.g. ${x.nodes[0].target.join(' ')}`));
      } else {
        console.log(`PASS  ${name} ${p}  (${r.passes.length} rules passed)`);
      }
    }
    await page.close();
  }
  await browser.close();
  console.log(`\n${checks - failures}/${checks} page audits clean. RESULT: ${failures ? 'FAIL' : 'PASS'}`);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
