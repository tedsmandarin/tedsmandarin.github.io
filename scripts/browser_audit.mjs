#!/usr/bin/env node
/**
 * Automated Browser Visual, Multi-Breakpoint Overflow, Accessibility & Lighthouse Audit.
 *
 * Grounded in:
 * - Ethan Marcotte, Responsive Web Design (zero horizontal overflow across 390px / 768px / 1440px)
 * - Steve Krug, Don't Make Me Think & Adam Wathan / Steve Schoger, Refactoring UI (WCAG contrast & legibility)
 * - Eric Enge et al., The Art of SEO (Core Web Vitals: LCP, CLS, Performance & Technical SEO)
 *
 * Expects `playwright-core` and `lighthouse` resolvable via NODE_PATH (installed in CI outside repo).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

const TOOLS_DIR = getArg('--tools-dir', process.env.AUDIT_TOOLS_DIR || '/tmp/audit-tools');
const toolsReq = createRequire(path.join(TOOLS_DIR, 'node_modules', '_anchor.js'));
const { chromium } = toolsReq('playwright-core');
const lhEntry = path.join(TOOLS_DIR, 'node_modules', 'lighthouse', 'core', 'index.js');
const lighthouseModule = await import(pathToFileURL(lhEntry).href);
const lighthouse = lighthouseModule.default || lighthouseModule;

const PORT = Number(getArg('--port', '8799'));
const BASE = `http://127.0.0.1:${PORT}`;
const SUMMARY_PATH = getArg('--summary', '');
const CHROME_PATH = getArg('--chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');

const VISUAL_ROUTES = [
  '/',
  '/hk/',
  '/en/',
  '/programs/',
  '/programs/degree/',
  '/faculty/',
  '/contact/',
  '/2026-11/',
];

const VIEWPORTS = [
  { name: 'Desktop 1440', width: 1440, height: 900 },
  { name: 'Tablet 768', width: 768, height: 1024 },
  { name: 'Mobile 390', width: 390, height: 844 },
];

const LIGHTHOUSE_ROUTES = [
  '/',
  '/hk/',
  '/en/',
  '/programs/',
  '/programs/degree/',
];

const THRESHOLDS = {
  performance: 85,
  accessibility: 90,
  'best-practices': 90,
  seo: 95,
};

const failures = [];
const visualRows = [];
const lhRows = [];

console.log(`[browser_audit] Using Chrome at ${CHROME_PATH} against ${BASE}`);

// ── Phase 1: Cross-Breakpoint Overflow, Runtime & Dark-Mode Audit (Playwright) ──
const browser = await chromium.launch({
  executablePath: CHROME_PATH,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=9222',
  ],
});

try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const route of VISUAL_ROUTES) {
      const pageErrors = [];
      const securityErrors = [];
      const onPageErr = (err) => pageErrors.push(String(err));
      const onConsole = (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          if (/Content Security Policy|TrustedScript|TrustedHTML|integrity|Refused to/i.test(text)) {
            securityErrors.push(text);
          }
        }
      };
      page.on('pageerror', onPageErr);
      page.on('console', onConsole);

      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 });

      // Check both Light Mode and Dark Mode
      for (const mode of ['light', 'dark']) {
        await page.evaluate((m) => {
          document.documentElement.classList.toggle('dark', m === 'dark');
        }, mode);
        await page.waitForTimeout(60);

        const metrics = await page.evaluate(() => {
          const sw = document.documentElement.scrollWidth;
          const iw = window.innerWidth;
          const h1 = document.querySelector('h1');
          const h1Rect = h1 ? h1.getBoundingClientRect() : null;
          const brokenImgs = Array.from(document.querySelectorAll('img'))
            .filter((img) => img.complete && img.naturalWidth === 0 && img.getAttribute('loading') !== 'lazy')
            .map((img) => img.getAttribute('src'));
          return {
            scrollWidth: sw,
            innerWidth: iw,
            overflow: Math.max(0, sw - iw),
            h1Ok: Boolean(h1Rect && h1Rect.width > 0 && h1Rect.height > 0 && h1Rect.right <= iw + 2),
            brokenImgs,
          };
        });

        const ok =
          metrics.overflow <= 1 &&
          metrics.h1Ok &&
          metrics.brokenImgs.length === 0 &&
          pageErrors.length === 0 &&
          securityErrors.length === 0;

        if (!ok) {
          const reasons = [];
          if (metrics.overflow > 1) reasons.push(`overflow=${metrics.overflow}px (${metrics.scrollWidth}>${metrics.innerWidth})`);
          if (!metrics.h1Ok) reasons.push('h1 clipped/hidden');
          if (metrics.brokenImgs.length) reasons.push(`brokenImgs=${metrics.brokenImgs.join(',')}`);
          if (pageErrors.length) reasons.push(`pageErrors=${pageErrors.join('; ')}`);
          if (securityErrors.length) reasons.push(`securityErrors=${securityErrors.join('; ')}`);
          failures.push(`[Visual ${vp.name} ${mode}] ${route}: ${reasons.join(' | ')}`);
        }

        if (mode === 'light') {
          visualRows.push({
            route,
            vp: vp.name,
            overflow: `${metrics.overflow}px`,
            h1: metrics.h1Ok ? 'OK' : 'FAIL',
            errors: pageErrors.length + securityErrors.length,
            status: ok ? 'PASS' : 'FAIL',
          });
        }
      }

      page.off('pageerror', onPageErr);
      page.off('console', onConsole);
    }

    await context.close();
  }

  // ── Phase 2: Lighthouse Performance, Accessibility, Best Practices & SEO ──
  for (const route of LIGHTHOUSE_ROUTES) {
    const res = await lighthouse(
      BASE + route,
      {
        port: 9222,
        output: 'json',
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        formFactor: 'mobile',
        screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false },
      }
    );

    const cats = res.lhr.categories;
    const scores = {
      performance: Math.round((cats.performance?.score ?? 0) * 100),
      accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
      'best-practices': Math.round((cats['best-practices']?.score ?? 0) * 100),
      seo: Math.round((cats.seo?.score ?? 0) * 100),
    };
    const cls = res.lhr.audits['cumulative-layout-shift']?.displayValue || '0';
    const lcp = res.lhr.audits['largest-contentful-paint']?.displayValue || 'n/a';

    let routeOk = true;
    for (const [k, minVal] of Object.entries(THRESHOLDS)) {
      if (scores[k] < minVal) {
        routeOk = false;
        failures.push(`[Lighthouse ${k}] ${route}: ${scores[k]} < ${minVal}`);
      }
    }

    // Collect failing accessibility/SEO audit titles for quick diagnostics
    const diag = [];
    for (const catKey of ['accessibility', 'seo', 'best-practices']) {
      for (const ref of cats[catKey]?.auditRefs || []) {
        const a = res.lhr.audits[ref.id];
        if (a && a.score !== null && a.score < 1 && ref.weight > 0) {
          diag.push(`${catKey}:${ref.id}`);
        }
      }
    }

    lhRows.push({
      route,
      perf: scores.performance,
      a11y: scores.accessibility,
      bp: scores['best-practices'],
      seo: scores.seo,
      lcp,
      cls,
      status: routeOk ? 'PASS' : 'FAIL',
      diag: diag.slice(0, 5).join(', '),
    });
  }
} finally {
  await browser.close();
}

// ── Build Markdown Summary ──
const md = [
  '## Browser Visual, Accessibility & Lighthouse Audit',
  '',
  '### 1. Lighthouse Mobile Scorecard (390×844)',
  '| Route | Performance | Accessibility | Best Practices | SEO | LCP | CLS | Status |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |',
  ...lhRows.map(
    (r) => `| \`${r.route}\` | ${r.perf} | ${r.a11y} | ${r.bp} | ${r.seo} | ${r.lcp} | ${r.cls} | ${r.status} |`
  ),
  '',
  ...lhRows.filter((r) => r.diag).map((r) => `- Diagnostics (\`${r.route}\`): ${r.diag}`),
  '',
  '### 2. Cross-Breakpoint Overflow & Runtime Check (Light & Dark Mode)',
  `- Checked **${VISUAL_ROUTES.length} routes × ${VIEWPORTS.length} viewports × 2 themes = ${VISUAL_ROUTES.length * VIEWPORTS.length * 2} visual states**`,
  `- Hard failures: **${failures.length}**`,
  '',
  '| Route | Viewport | Overflow | H1 | Errors | Status |',
  '| --- | --- | ---: | :---: | ---: | :---: |',
  ...visualRows.map(
    (r) => `| \`${r.route}\` | ${r.vp} | ${r.overflow} | ${r.h1} | ${r.errors} | ${r.status} |`
  ),
  '',
];

if (failures.length) {
  md.push('### Failures');
  for (const f of failures) md.push(`- ${f}`);
  md.push('');
}

const report = md.join('\n');
console.log(report);
if (SUMMARY_PATH) {
  fs.writeFileSync(SUMMARY_PATH, report, 'utf8');
}

if (failures.length > 0) {
  process.exit(1);
}
