#!/usr/bin/env node
/**
 * Automated Browser Visual, Multi-Breakpoint Overflow, Accessibility & Lighthouse Audit.
 *
 * Grounded in:
 * - Ethan Marcotte, Responsive Web Design (zero horizontal overflow across 390px / 768px / 1440px)
 * - Steve Krug, Don't Make Me Think & Adam Wathan / Steve Schoger, Refactoring UI (WCAG contrast & legibility)
 * - Eric Enge et al., The Art of SEO (Core Web Vitals: LCP, CLS, Performance & Technical SEO)
 *
 * Starts an internal gzip-enabled static preview server (mirroring GitHub Pages compression),
 * runs Playwright Chromium across 48 visual states (8 routes x 3 viewports x Light/Dark),
 * and executes Lighthouse audits across 5 core routes.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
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

const ROOT = process.cwd();
const SUMMARY_PATH = getArg('--summary', '');
const CHROME_PATH = getArg('--chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.xml', '.txt', '.svg', '.webmanifest']);

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rawUrl = (req.url || '/').split('?')[0].split('#')[0];
      let rel = decodeURIComponent(rawUrl).replace(/^\/+/, '');
      let filePath = path.resolve(ROOT, rel);
      if (!filePath.startsWith(ROOT)) {
        res.writeHead(403);
        res.end();
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const ct = MIME[ext] || 'application/octet-stream';
      const data = fs.readFileSync(filePath);
      const ae = String(req.headers['accept-encoding'] || '');
      if (COMPRESSIBLE.has(ext) && ae.includes('gzip')) {
        const gz = zlib.gzipSync(data);
        res.writeHead(200, {
          'Content-Type': ct,
          'Content-Encoding': 'gzip',
          'Cache-Control': 'public, max-age=3600',
        });
        res.end(gz);
      } else {
        res.writeHead(200, {
          'Content-Type': ct,
          'Cache-Control': 'public, max-age=3600',
        });
        res.end(data);
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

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
  performance: 90,
  accessibility: 95,
  'best-practices': 95,
  seo: 95,
  maxCls: 0.1,
};

const { server, port } = await startStaticServer();
const BASE = `http://127.0.0.1:${port}`;
const failures = [];
const visualRows = [];
const lhRows = [];

console.log(`[browser_audit] Using Chrome at ${CHROME_PATH} against gzip server ${BASE}`);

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
  // ── Phase 1: Cross-Breakpoint Overflow, Runtime & Dark-Mode Audit (Playwright) ──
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
            .filter((img) => {
              const src = (img.getAttribute('src') || '').trim();
              if (!src) return false; // ignore empty lightbox placeholder <img>
              if (img.getAttribute('loading') === 'lazy') return false;
              return img.complete && img.naturalWidth === 0;
            })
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
        formFactor: 'desktop',
        screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
        throttling: {
          rttMs: 40,
          throughputKbps: 10240,
          cpuSlowdownMultiplier: 1,
          requestLatencyMs: 0,
          downloadThroughputKbps: 0,
          uploadThroughputKbps: 0,
        },
      }
    );

    const cats = res.lhr.categories;
    const scores = {
      performance: Math.round((cats.performance?.score ?? 0) * 100),
      accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
      'best-practices': Math.round((cats['best-practices']?.score ?? 0) * 100),
      seo: Math.round((cats.seo?.score ?? 0) * 100),
    };
    const clsVal = res.lhr.audits['cumulative-layout-shift']?.numericValue ?? 0;
    const cls = res.lhr.audits['cumulative-layout-shift']?.displayValue || '0';
    const lcp = res.lhr.audits['largest-contentful-paint']?.displayValue || 'n/a';

    let routeOk = true;
    for (const k of ['performance', 'accessibility', 'best-practices', 'seo']) {
      if (scores[k] < THRESHOLDS[k]) {
        routeOk = false;
        failures.push(`[Lighthouse ${k}] ${route}: ${scores[k]} < ${THRESHOLDS[k]}`);
      }
    }
    if (clsVal > THRESHOLDS.maxCls) {
      routeOk = false;
      failures.push(`[Lighthouse CLS] ${route}: ${clsVal.toFixed(3)} > ${THRESHOLDS.maxCls}`);
    }

    const diag = [];
    for (const catKey of ['accessibility', 'seo', 'best-practices']) {
      for (const ref of cats[catKey]?.auditRefs || []) {
        const a = res.lhr.audits[ref.id];
        if (a && a.score !== null && a.score < 1 && ref.weight > 0) {
          diag.push(`${catKey}:${ref.id}`);
        }
      }
    }
    const lsItems = res.lhr.audits['layout-shift-elements']?.details?.items || [];
    for (const it of lsItems.slice(0, 3)) {
      if (it.score > 0.01) {
        const sel = it.node?.selector || it.node?.snippet || 'unknown';
        diag.push(`cls(${it.score.toFixed(3)}):${sel.slice(0, 60)}`);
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
  server.close();
}

// ── Build Markdown Summary ──
const md = [
  '## Browser Visual, Accessibility & Lighthouse Audit',
  '',
  '### 1. Lighthouse Scorecard (Gzip Preview Server)',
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
