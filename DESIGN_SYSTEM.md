# TEDS Mandarin Design System · 三一神学院中文部设计语言手册

> Living design language reference for `https://tedsmandarin.ca` (ZH / HK / EN), grounded in Ethan Marcotte's *Responsive Web Design* and Alla Kholmatova's *Design Systems*.

---

## 1. Shared Purpose · 核心使命
Serve prospective students, pastors, scholars, and partner churches worldwide by making TEDS Mandarin Theology Program's academic degrees, faculty, admissions, and newsletters effortlessly readable, trustworthy, and accessible across all devices and three languages.

## 2. Four Actionable Design Principles · 四项可执行设计原则
Applied in strict priority order:

1. **Clarity Over Ornament (清晰优先于装饰 — No Needless Parts)**
   Every visual element must serve a concrete reader need. Remove decorative arcs, floating clutter, and redundant buttons that compete with reading.
2. **Timeless & Scholarly, Not Trendy (庄重学术，不追潮流)**
   Follow Oxford / Harvard Press editorial proportions: architectural corners (`4px / 6px / 10px`), warm ivory paper, deep navy authority, restrained heritage gold accents, and steady non-bouncy transitions.
3. **One Primary Focus Per View (每屏仅一主焦点)**
   Use the Visual Loudness Scale so primary actions never fight each other. Only one Boss CTA (`.btn-gold`) leads a viewport or hero block.
4. **Proportional Across Devices, Modes & Three Editions (跨设备、深浅色与三语如一)**
   All typography uses `rem` (`target ÷ 16px`) for seamless scaling under `html.fs-1` (`112.5%`), `html.fs-2` (`125%`), and OS zoom. Never hardcode light hex colors on surfaces—always use semantic CSS tokens so Light Mode, Dark Mode, and Print Mode remain equally legible.

---

## 3. Signature Perceptual Patterns · 标志性感知语言

### Semantic Color Roles (`assets/style.css` & `assets/style.hk.css`)
| Role | Token | Light Mode | Dark Mode | Usage Rule (Do / Don't) |
| :--- | :--- | :---: | :---: | :--- |
| **Page Canvas** | `--paper` | `#f7f5f0` | `#0c1322` | Primary warm ivory reading background. |
| **Secondary Surface** | `--paper-2` | `#efebe2` | `#121c30` | Subtle hover fills, breadcrumbs, alternating bands. |
| **Elevated Card** | `--card` | `#ffffff` | `#162238` | Cards, panels, tables, accordions, inputs. **Never hardcode `#fff`.** |
| **Table / Group Subheader** | `--surface-subtle` / `--surface-alt` | `#efebe3` / `#f6f3ec` | `#1c2b47` / `#142138` | Checklist sections (`.ck-s`), alternative-track bands (`.ck-at`). |
| **Deep Navy Surface** | `--surface-navy` | `#122444` | `#0e1c36` | Hero, footer, table headers (`thead th`, `.ck-h`), date badges, stats. Always pair with `#fff` / `#f2e5c4` ink. **Never use `--navy` for dark backgrounds.** |
| **Heading Ink** | `--navy` | `#13264a` | `#e8eef8` | Headings (`h1`–`h4`) and primary structural ink on light/card surfaces only. |
| **Body Ink / Muted** | `--ink` / `--muted` | `#1b2230` / `#556072` | `#ecf1f8` / `#a1afc4` | Body prose and secondary metadata (WCAG AA/AAA). |
| **Heritage Gold Accent** | `--gold` / `--gold-d` / `--gold-m` | `#c9993a` / `#8a651a` / `#d7ab54` | `#d7ab54` / `#e3bc68` | Used sparingly for primary Boss CTA, focus outlines, eyebrow accents, active indicators. |

### Architectural Shape Grammar (4 Tokens)
- **`--r-tag: 4px`** — Status tags, category badges, labels (`.tag`, `.kind`, `.pin`, `.mode`, `.badge-latest`).
- **`--r-btn: 6px`** — All interactive controls, buttons, inputs, tabs, copy/calendar/map actions (`.btn`, `.copy-btn`, `.ev-tools a`, `.jump a`, `.backbtn`, `.menu-btn`, `.lang-dd summary`).
- **`--r: 10px`** — All cards, containers, tables, accordions, modals (`.card`, `.notice`, `.feature`, `details.cl`, `.ck-g`, `.ftable`, `.pub`, `.chat-box`).
- **`--r-pill: 999px`** — Reserved strictly for progress bars (`.bar`, `.big-bar`) and circular/capsule floating chrome (`.top`, `.chat-fab`, `.toast`).

### Motion Timing Scale (Sarah Drasner Scale)
- **`--t-fast: 140ms`** — Hover, active press, focus rings, button color shifts.
- **`--t-base: 220ms`** — Card elevations, border accents, accordion open/close state.
- **`--t-slow: 360ms`** — Drawer/panel transitions.
- **`--ease: cubic-bezier(.22, 1, .36, 1)`** — Crisp, scholarly ease-out (zero bouncy overshoot).

### Unified `rem` Typographic Scale (Desktop Baseline `16px`)
- **Hero University Eyebrow** (`.hero h1 small`): `1.0625rem` (`17px` ZH / `15.5px` EN)
- **Hero Display H1** (`.hero h1`): `3.35rem`–`3.4rem` (`53.6px–54.4px`)
- **Hero Motto** (`.hero .slogan`): `1.5rem` (`24px`, weight 500)
- **Inner-Page H1** (`.sec-head h1`): `2.65rem` (`42.4px`)
- **Section H2** (`.sec-head h2`): `2.1rem` (`33.6px`)
- **Subsection H2** (`.pg h2`, `.faq-cat`): `1.85rem` (`29.6px`)
- **Featured Card H3** (`.feature h3`, pinned `.notice h3`): `1.85rem`–`1.875rem` (`29.6px–30px`)
- **Section / Card H3** (`.pg h3`, `.faq h3`, `.notice h3`): `1.21875rem`–`1.375rem` (`19.5px–22px`)
- **Subheading H4** (`.pg h4`, `.fp h4`): `1.15625rem`–`1.3125rem` (`18.5px–21px`)
- **Long-Form Prose** (`.prose`, `.letter`): `1.15625rem` (`18.5px`, `line-height: 1.92`)
- **Body Baseline** (`body`): `1.09375rem` (`17.5px` CJK) / `1.03125rem` (`16.5px` EN)
- **Card / Table Floor** (`.notice p`, `.faq p`, `.ftable`): `1rem` (`16px`)
- **Footer** (`footer`): `0.96875rem` (`15.5px` headings) / `0.9375rem` (`15px` links) / `0.875rem` (`14px` legal)

---

## 4. Visual Loudness Scale for Actions · 行动按钮视觉音量阶梯
1. **Level 1 — Boss CTA (`.btn.btn-gold`)**: Single most important action in the hero or top bar (e.g., *Read Latest Issue*, *Give*).
2. **Level 2 — Authoritative CTA (`.btn.btn-navy`)**: Primary action on light surfaces (e.g., *Apply Now*, form submit `.cf-go`).
3. **Level 3 — Supporting CTA (`.btn.btn-line` / `.btn.btn-ghost`)**: Secondary alternative beside a primary CTA.
4. **Level 4 — Utility Action (`.copy-btn`, `.ev-tools a`, `.jump a`, `.backbtn`)**: Clean `6px` outlined controls for copying fund names, downloading `.ics`, navigating back, or jumping to anchors.
5. **Level 5 — Inline Pathway (`.notice-link`, `.hero-links a`, prose `<a>`)**: Text links with explicit arrow (`→`) or underline affordance so clickable links are never confused with static headings.

---

## 5. Core Functional Patterns Glossary · 核心功能组件词汇表
- **Editorial Hero (`.hero.slim#home`)**: Two-column above-the-fold spread pairing institutional identity + 3 core bullets + CTAs with the calligraphy artwork.
- **Quick Paths (`.paths > .path`)**: 2-column high-scannability orientation cards bridging homepage visitors directly to Programs, Faculty, About, and FAQ.
- **Notice Grid (`#notices .notice-grid`)**: Pinned full-width spotlight card (`.notice:has(.pin)`) over a 3-column announcement grid.
- **Featured Newsletter (`.feature`)**: Asymmetric editorial preview pairing cover photography with issue highlights.
- **Degree Comparison & Checklist (`.ftable` + `details.cl > .ck-g`)**: Responsive comparison table + expandable curriculum checklist with tactile open state and zero dark-mode leaks.
- **Left Outline TOC (`.pg-toc`)**: Desktop-only (`>=1024px`) navigation rail for long-form pages (`.issue-bar`, FAQ, or `>=5` H2s), with an in-panel collapse button (`.pg-toc-close`) so it never overlaps breadcrumbs or `.backbtn`.
- **Trunk Test Navigation & Breadcrumbs (`.nav`, `.crumbs`)**: Multi-cue "You Are Here" highlight (bold + subtle tinted pill + `3px` gold bottom accent) applied to both the active page and its parent category (`li.has-sub.on-parent > a`, including newsletter issues highlighting `archive/`), touch-safe first-tap dropdown reveal (`.sub-open`), and boldfaced non-link current breadcrumb item.
- **Instant Site-Wide Search (`.nav-search-btn`, `.smodal`)**: Zero-dependency static search modal lazy-loading `assets/search-{zh,hk,en}.json` on first click or `/` / `⌘K`, with highlighted snippets, popular quick-searches, and full keyboard navigation (`↑`/`↓`/`Enter`/`Esc`).
- **Physical Folder Tabs (`.tabs`)**: Connected folder-style tabs whose active tab fuses physically into the panel surface with a `3px` gold top bar, eliminating needless "click to switch" instructions.
- **Tactile Light-Source Depth & Overlapping Layers (`.btn-gold`, `.btn-navy`, `.cform input`, `.paths`)**: Raised buttons use a hand-picked top highlight + two-part elevation shadow that flattens on `:active`; recessed inputs/progress bars use top inset shadows; desktop `.paths` cards bridge the Hero-to-parchment transition (`margin-top: -42px`) with a `3px` gold accent top bar.
- **Two-Column Contact Split (`.contact-grid`)**: Pairs the elevated white inquiry form card with a sticky direct-email sidebar (`>=881px`), collapsing cleanly to one column on tablets/mobile, with `6px` intra-group vs `22px` inter-group spacing.
- **Image Inner Hairline & Finishing Touches**: Subtle `1px` inner rings prevent white-edge bleed on book covers and portraits; `header.nav` carries a `3px` institutional gold top bar; shadowed white cards use hairline borders; homepage `.feature ul` uses custom gold checkmark badges; dark navy bands layer an ultra-subtle `24px` architectural dot texture over the brand gradient.
- **Program Finder & Tuition Estimator (`.pf-box`, `assets/finder.js`)**: Product-Led SEO interactive utility on `/programs/` (ZH/HK/EN) computing official credits, duration, and CAD tuition & fees (`tabular-nums`) with direct curriculum/downloads/advisor CTAs—pure DOM API, W3C Trusted Types compliant.
- **Point-to-Point Next-Step Strip (`.next-strip`)**: Funnel-matched 3-card editorial cross-navigation bar at the end of `<main>` across all 57 inner pages (ZH/HK/EN), eliminating dead-end/orphan pages (enforced by SEO Gate 11).
- **Progressive Reveal (`.reveal`)**: Visible by default without JavaScript; animates smoothly only when `html.has-reveal` is activated by `assets/site*.js`.

---

## 6. Maintenance Checklist · 维护规范
1. Keep `assets/style.css` and `assets/style.hk.css` byte-for-byte identical (`diff -q assets/style.css assets/style.hk.css`).
2. Always use semantic tokens (`--card`, `--paper-2`, `--surface-navy`, `--line`, `--gold-dd`) instead of raw hex colors, and `rem` instead of `px` for all font sizes.
3. Update all three editions (`/`, `/hk/`, `/en/`) together, rebuild `assets/search-{zh,hk,en}.json` when adding new pages or newsletter issues, and bump `?v=YYYYMMDDx` + `sw.js` `V` whenever CSS/JS changes.
4. Run `python3 scripts/update_sri.py && python3 scripts/security_audit.py && python3 scripts/seo_audit.py` after any HTML, CSS, or JS edit to refresh all SHA-384 SRI hashes and pass all 13 security gates + 11 technical SEO gates (enforced on every PR/push via `.github/workflows/security-check.yml`; see `SECURITY.md`). Keep all JS external in `'use strict'` mode with zero `innerHTML`/`outerHTML`/`insertAdjacentHTML` sinks—the site enforces strict CSP `script-src 'self'` with W3C Trusted Types (`require-trusted-types-for 'script'; trusted-types teds-sw`).
5. Test both Light & Dark modes across Marcotte's breakpoints (`320px`, `480px`, `768px`, `1024px`, `1440px`) and Krug's Trunk Test before merging to `main`.


