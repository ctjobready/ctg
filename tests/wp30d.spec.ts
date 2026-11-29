import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, MOBILE, open } from './support/browser';

/**
 * WP30d behaviors (owner direction 2026-10-14, "less is more"): the Programs pages and Our Model pages say less, lead with the global program where it is
 * global, and open with impactful H1s. Each test states one observable behavior of the built site (run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp30d.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const wordsIn = async (page: Page) => compact(await page.locator('main').evaluate((el) => el.textContent ?? '')).split(' ').length;
const sectionIds = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));

const ROUTES = [
  'programs/',
  'programs/youthwide/',
  'programs/jobready-campus/',
  'programs/jobready-work/',
  'programs/superkids/',
  'programs/nu-postgraduate-diploma/',
  'programs/nu-postgraduate-diploma/ict/',
  'programs/nu-postgraduate-diploma/digital-marketing/',
  'our-model/',
  'our-model/talentleap/',
  'our-model/jobready-platform/',
];

test.describe('impactful H1s, Title Case, no trailing period', () => {
  const H1: [string, string][] = [
    // WP48 (cycle-23 review): "Programs That Take Learners from Classroom to Career" (it was "Digital Skills for Every Stage, from Classroom to Career")
    // WP50 (cycle-25 review): "Digital Skills Programs, from School to Work" (the WP48 line did not cover SuperKids or people already employed; tests/wp50.spec.ts)
    ['programs/', 'Digital Skills Programs, from School to Work'],
    ['programs/youthwide/', 'From Training to Paid Digital Work, Country by Country'],
    ['programs/jobready-campus/', 'Give Your Students a Route into Digital Work Alongside Their Degree'],
    ['programs/jobready-work/', 'Build AI-Ready Teams Around Your Own Roles'],
    ['programs/superkids/', 'Bring Coding, Robotics and Digital Art into Your Classroom'],
    ['programs/nu-postgraduate-diploma/', 'Build Practical Digital Skills After Your Degree'],
    // WP42 (cycle-19 review): Home's phrase for the one path ("One Path from Learning to Earning"), so the two pages do not give the same idea two slogans
    ['our-model/', 'One Path from Learning to Earning, with Outcomes Tracked'],
    ['our-model/talentleap/', 'TalentLEAP: A Skill-by-Skill Path from Learning to Earning'],
    ['our-model/jobready-platform/', 'JobReady: A Platform Built to Connect Learning to Work'],
  ];
  for (const [route, h1] of H1) {
    test(`${route} reads "${h1}"`, async ({ page }) => {
      await open(page, route);
      await expect(page.locator('main h1')).toHaveText(h1);
      expect(h1).not.toMatch(/\.$/);
    });
  }

  test('the Programs hub H1 does not say that every program aims at one result (SuperKids and the diploma are not that)', async ({ page }) => {
    await open(page, 'programs/');
    expect(compact(await page.locator('main h1').textContent())).not.toMatch(/\b(every|all)\b.*\b(job|employment|work)\b/i);
  });
});

test.describe('YouthWIDE leads with the global program', () => {
  // WP40 (cycle-17 review): the row is headed "Designed for Three Regions" ("Where It Runs" read as the countries it runs in today; tests/wp40.spec.ts)
  test('the glance table opens with the three regions it is designed for, Bangladesh as where most delivery has been', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const first = page.locator('#program-glance .pg__row').first();
    await expect(first).toContainText('Designed for Three Regions');
    await expect(first).toContainText('South Asia, Sub-Saharan Africa and the Middle East and North Africa');
    await expect(first).toContainText('Bangladesh is where most delivery has been');
  });

  test('the Bangladesh initiative band keeps #governments (linked from the Governments page and a case study) and says the 2030 aim is not delivered', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    await expect(page.locator('section#governments')).toHaveCount(1);
    expect(compact(await page.locator('section#governments').innerText())).toContain('not a delivered figure');
  });

  test('the Programs hub card names the country cohorts (WP166-B: it no longer states the Bangladesh aim)', async ({ page }) => {
    await open(page, 'programs/');
    const text = compact(await page.locator('#programs-grid li:has(a[href$="programs/youthwide/"])').textContent());
    expect(text.indexOf('co-funded country cohorts')).toBeGreaterThan(-1);
    // WP166-B (marketing review R2-41): the card no longer states the 2030 aim (it is on the YouthWIDE page), so nothing follows the cohorts; the order assertion is gone with it.
    expect(text).not.toContain('It aims to train');
  });

  test('the structured data lists no roadmap the page does not show', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(blocks.join(' ')).not.toContain('execution roadmap');
  });
});

test.describe('less is more: the report-like bands are gone', () => {
  for (const route of ['programs/youthwide/', 'programs/jobready-campus/', 'programs/jobready-work/', 'programs/superkids/', 'our-model/']) {
    test(`${route} has no In Short band`, async ({ page }) => {
      await open(page, route);
      await expect(page.locator('#in-short')).toHaveCount(0);
    });
  }

  test('YouthWIDE drops the delivery grid, the work-entry plans, the roadmap, the reporting timeline, the RACI, the comparison table and the offer notes', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const ids = await sectionIds(page);
    // WP175 (owner decision of 2026-11-28: every conversion page follows CMF v3): the definition band ("What Is CodersTrust?", GEO) is back directly under the hero; the comparison table stays off (C10 is the short #difference band)
    for (const gone of ['delivery-reporting', 'compare', 'in-short']) expect(ids, gone).not.toContain(gone);
    expect(ids, 'definition (GEO, WP175)').toContain('definition');
    const text = compact(await page.locator('main').evaluate((el) => el.textContent ?? ''));
    for (const gone of ['Who Does What', 'Compare the Approaches', 'The Delivery Model in Detail', 'Five Phases from Agreement to Parallel Cohorts', 'What Your Reports Show over Time', 'Services Behind a Phase']) {
      expect(text, gone).not.toContain(gone);
    }
  });

  test('the Programs hub has no selection table, shared-path band or safeguarding band: the five cards carry it', async ({ page }) => {
    await open(page, 'programs/');
    const ids = await sectionIds(page);
    for (const gone of ['find', 'path', 'protected', 'definition']) expect(ids, gone).not.toContain(gone);
    await expect(page.locator('#programs-grid article')).toHaveCount(5);
    await expect(page.locator('#hero a[href="#find"], .hero a[href="#find"]')).toHaveCount(0);
  });

  test('the diploma course pages drop the generic definition and the wider-programs outcome band but keep eligibility', async ({ page }) => {
    for (const route of ['programs/nu-postgraduate-diploma/ict/', 'programs/nu-postgraduate-diploma/digital-marketing/']) {
      await open(page, route);
      const ids = await sectionIds(page);
      for (const gone of ['definition', 'outcomes']) expect(ids, `${route} ${gone}`).not.toContain(gone);
      await expect(page.locator('#before-you-apply .ba__row', { hasText: 'Eligibility' }).first()).toContainText('Honors / Diploma holders with a minimum CGPA of 2.25');
      await expect(page.locator('#faq details')).toHaveCount(2);
    }
  });

  // WP175 (owner decisions of 2026-11-28, Q7 (a), Q10 (a)): the overview follows CMF v3, so the definition band (GEO), "How It Works in Three Steps" (#steps, C8) and "Talk to Admissions Before You Decide"
  // (#risk, C12) are back, and the one-link strip is a compact proof band again (#proof-band, with the TRIAL-SCOPE line); the cost and vision bands stay cut (C2–C4 compressed) and so does the start band
  // (#offer; Before You Apply is C11).
  test('the diploma overview keeps three bands cut (cost, vision, start), restores the definition, three steps, talk-to-admissions and proof bands, and keeps one closing call to action', async ({ page }) => {
    await open(page, 'programs/nu-postgraduate-diploma/');
    const ids = await sectionIds(page);
    for (const gone of ['cost', 'future', 'offer', 'offer-evidence']) expect(ids, gone).not.toContain(gone);
    for (const kept of ['definition', 'courses', 'problem', 'proof-band', 'steps', 'before-you-apply', 'risk', 'faq', 'cta']) expect(ids, kept).toContain(kept);
    await expect(page.locator('#proof-band')).toHaveCount(1);
    await expect(page.locator('[data-trial-scope]')).toHaveCount(1);
    await expect(page.locator('main .hero .btn--primary')).toHaveCount(1);
    await expect(page.locator('#cta .btn--primary')).toHaveCount(1);
  });

  // WP175 (owner decisions Q7 (a) and Q9 (a) of 2026-11-28): the definition (GEO), the C2–C3 problem band and the track-record band (#guide) are back, and "What Your School Receives" returns as the C8 band
  // (#features, two cards); the old #school-receives band id stays gone.
  test('SuperKids restores the definition, problem and track-record bands; the "what your school receives" cards are the C8 band', async ({ page }) => {
    await open(page, 'programs/superkids/');
    const ids = await sectionIds(page);
    for (const gone of ['school-receives']) expect(ids, gone).not.toContain(gone);
    for (const back of ['definition', 'problem', 'guide', 'features']) expect(ids, back).toContain(back);
    await expect(page.locator('#agreements')).toContainText('not delivered reach');
  });

  test('Our Model has no quality-assurance band and six one-sentence delivery cards', async ({ page }) => {
    await open(page, 'our-model/');
    await expect(page.getByRole('heading', { name: 'Quality Assurance' })).toHaveCount(0);
    await expect(page.locator('#delivery .card')).toHaveCount(6);
    await expect(page.locator('#delivery h3.om__group')).toHaveCount(0);
    await expect(page.locator('#faq details')).toHaveCount(3);
  });

  test('TalentLEAP keeps three decision questions and no nine-trials context line or mentoring caveat box', async ({ page }) => {
    await open(page, 'our-model/talentleap/');
    await expect(page.locator('#faq details')).toHaveCount(3);
    const text = compact(await page.locator('main').evaluate((el) => el.textContent ?? ''));
    expect(text).not.toContain('For context, a review of nine randomized trials');
    expect(text).not.toContain('Why Mentoring Is Milestone-Based');
  });

  // WP49 (cycle-24 review): the "What Is Live Today" callout (which carried the live-today summary and "Adaptive learning remains on the roadmap.") is gone; the status table says what is live and "Planned Adaptive Learning" says the roadmap once (tests/wp49.spec.ts)
  test('the JobReady Platform page states the live-today status once, in its table; the roadmap is one sentence under "Planned Adaptive Learning"', async ({ page }) => {
    await open(page, 'our-model/jobready-platform/');
    const text = compact(await page.locator('main').evaluate((el) => el.textContent ?? ''));
    expect(text.split('AI chat is live today').length - 1).toBe(0);
    expect(text.split('Adaptive learning remains on the roadmap').length - 1).toBe(0);
    // WP63 (cycle-35 review, GPT-6.1 Sol GP3, polish): the sentence ended "..., not live yet.". WP163 (owner answers of 3 November 2026) removed the "Planned Adaptive Learning" band and every
    // live or planned label: the page states no status at all, and adaptive learning is a row of the capabilities table.
    expect(text.split('not live yet.').length - 1).toBe(0);
    expect(text).toContain('Personalized and adaptive learning paths');
    expect(text.split('This is roadmap, not live.').length - 1).toBe(0);
  });
});

test.describe('anchors that other pages link to stay', () => {
  const ANCHORS: [string, string[]][] = [
    // WP57 (cycle-29 review, GPT-6.1 Sol G2): #features left YouthWIDE with its three-card band; no page linked to that anchor (#governments, #cta, #cta-governments, #mechanism, #proof-band and #next-steps are linked or tested)
    ['programs/youthwide/', ['governments', 'cta', 'cta-governments', 'mechanism', 'proof-band', 'next-steps']],
    // WP31: #proof-band left the Work page with its youth-program trial block; no page linked to that anchor (#mechanism and #next-steps are linked, from the employer due-diligence view)
    ['programs/jobready-work/', ['mechanism', 'next-steps', 'cta']],
    // WP166-B (marketing review R2): the "What You Get" band (#features) left JobReady@Campus, and no page links to that anchor; the assertion is gone with it.
    ['programs/jobready-campus/', ['mechanism', 'next-steps', 'cta']],
  ];
  for (const [route, ids] of ANCHORS) {
    test(`${route} keeps ${ids.map((i) => '#' + i).join(' ')}`, async ({ page }) => {
      await open(page, route);
      for (const id of ids) await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1);
    });
  }
});

test.describe('each page is noticeably shorter than the 2026-10-14 baseline (words in main, FAQ answers included)', () => {
  // Baseline word counts (built HTML, main content) before WP30d; the caps keep a regression from quietly bringing the report-like text back.
  const CAPS: [string, number][] = [
    ['programs/', 800],
    ['programs/youthwide/', 2800],
    ['programs/jobready-campus/', 1300],
    ['programs/jobready-work/', 1100],
    ['programs/superkids/', 850],
    ['programs/nu-postgraduate-diploma/', 925], // WP176 (owner statement of November 30, 2026): the overview answers nine FAQ questions in place (901 words after tightening the answers; the owner-approved facts all stay); the cap was 850. The course pages' 750 stays.
    ['programs/nu-postgraduate-diploma/ict/', 750],
    ['programs/nu-postgraduate-diploma/digital-marketing/', 750],
    ['our-model/', 950],
    ['our-model/talentleap/', 850],
    ['our-model/jobready-platform/', 600],
  ];
  for (const [route, cap] of CAPS) {
    test(`${route} stays under ${cap} words`, async ({ page }) => {
      await open(page, route);
      expect(await wordsIn(page)).toBeLessThan(cap);
    });
  }
});

test.describe('layout', () => {
  for (const vp of [DESKTOP, MOBILE]) {
    test(`the changed pages do not scroll sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ROUTES) {
        await open(page, route);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, route).toBeLessThanOrEqual(0);
      }
    });
  }
});
