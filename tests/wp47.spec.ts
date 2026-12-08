import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { fact } from '../src/data/facts';
import { EMPLOYER_HIRING_STEPS, PROGRAM_SIZES_NOTE } from '../src/data/copy';
import { DESKTOP, MOBILE, open } from './support/browser';
import { listPages } from './support/pages';

/**
 * WP47 behaviors (owner decision 2026-10-15: shorter Home and audience pages; cycle-22 reviews, items 30-40): the audience pages carry their own proof and go straight to their offer, so the Cost of Waiting and Imagine bands
 * (and any Compare band) are Home's alone; Home routes readers to their audience page right after the Results and Programs carousel and cuts the padding in its Cost of Waiting and Track Record bands; the Impact evidence
 * table links each rung by its name; the program-sizes note, the contract-scope sentence, the Her Power base, Foundations' live-platform list, the Governments and Universities degree card, About's enrollment split and founding
 * line, the Investors record heading and the JobReady@Work hiring route read as the reviews asked. Retrospective coverage (the owner exempted this project from test-first work); run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp47.spec.ts --project=chromium`.
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const slide = (page: Page, n: number) => page.locator('[data-hs-slide]').nth([0, 3, 1, 2][n - 1]); // WP166-A (R1-11): n is the slide's position before the reorder (1 trial, 2 government, 3 survey, 4 program results); the carousel now runs trial, survey, program results, government
const builtPages = () => listPages().map((p) => ({ route: p.route, html: readFileSync(p.file, 'utf8') }));
/** The ids of the page's top-level sections, in order. */
const sectionIds = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));

/** The seven audience pages (src/pages/partner-with-us/<slug>/). */
const AUDIENCE = ['development-partners', 'governments', 'foundations', 'universities', 'employers', 'local-partners', 'investors'] as const;
/** The six that had a Cost of Waiting band and an Imagine band (Investors has its own thesis and vision bands, which are not Home's). */
const WITH_REMOVED_BANDS = AUDIENCE.filter((s) => s !== 'investors');

/** The headings of the twelve bands WP47 removed from the audience pages. */
const REMOVED_HEADINGS = [
  'Without Tracking, Agencies Cannot See What Training Delivers',
  'What Your Next Budget Cycle Could Show',
  'Build Work Entry into the Training Budget',
  'What Your Monthly Report Could Show',
  'Every Year of Delay Leaves a Cohort Without a Route to Work',
  'What a Funded Cohort Could Show',
  'No Placement Evidence Weakens Your Employment Story',
  'What Your Students Leave With',
  'AI Is Changing the Skills Your Teams Need',
  'What Changes for Your Team',
  'Cohorts That Train Without Placement Cost Community Trust',
  'Imagine a Cohort in Your Community',
];

test.describe('Audience pages: no Cost of Waiting, Imagine or Compare band (items 1, 2 and 4)', () => {
  test('no audience page has a #cost, #future or #compare band, or the eyebrows they carried', async ({ page }) => {
    for (const slug of AUDIENCE) {
      await open(page, `partner-with-us/${slug}/`);
      for (const id of ['cost', 'future', 'compare']) await expect(page.locator(`#${id}`), `${slug} #${id}`).toHaveCount(0);
      const text = await mainText(page);
      expect(text, slug).not.toContain('The Cost of Waiting');
      expect(text, slug).not.toContain('What Success Looks Like');
      expect(text, slug).not.toContain('Illustrative, not case studies');
    }
  });

  test('the twelve removed headings are on no built page', () => {
    for (const p of builtPages()) {
      for (const heading of REMOVED_HEADINGS) expect(p.html.includes(`>${heading}<`), `${p.route}: "${heading}"`).toBe(false);
    }
  });

  test('every other band stays, in the same order: the problem band is followed by the guide and the guide by the mechanism band', async ({ page }) => {
    for (const slug of WITH_REMOVED_BANDS) {
      await open(page, `partner-with-us/${slug}/`);
      const ids = await sectionIds(page);
      expect(ids.indexOf('problem'), `${slug}: problem band`).toBeGreaterThanOrEqual(0);
      expect(ids.indexOf('guide'), `${slug}: guide band follows the problem band`).toBe(ids.indexOf('problem') + 1);
      expect(ids.indexOf('mechanism'), `${slug}: mechanism band follows the guide band`).toBe(ids.indexOf('guide') + 1);
      for (const id of ['definition', 'features', 'faq', 'cta', 'next-steps']) expect(ids, `${slug}: #${id} stays`).toContain(id);
    }
  });

  test('Investors keeps its own thesis and vision bands: they are the investor problem band and the company ambition (IN-05), not the Cost of Waiting or Imagine bands of Home', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const ids = await sectionIds(page);
    for (const id of ['thesis', 'guide', 'vision', 'mechanism', 'features', 'faq', 'offer', 'cta']) expect(ids, `#${id}`).toContain(id);
    await expect(page.locator('#vision [data-fact="IN-05"]')).toHaveCount(1);
  });

  test('no two dark bands (Klein or Deep Ink) follow each other on Home or any audience page', async ({ page }) => {
    for (const route of ['', ...AUDIENCE.map((s) => `partner-with-us/${s}/`)]) {
      await open(page, route);
      const adjacent = await page.evaluate(() => {
        const bands = Array.from(document.querySelectorAll('main section.band')).filter((b) => !b.parentElement?.closest('section.band'));
        const dark = bands.map((b) => /\bband--(klein|deep-ink)\b/.test(b.className));
        return dark.flatMap((d, i) => (d && i > 0 && dark[i - 1] ? [`#${bands[i - 1].id} then #${bands[i].id}`] : []));
      });
      expect(adjacent, route || 'home').toEqual([]);
    }
  });

  test('no link on any page points at a removed anchor of an audience page', () => {
    const stale = builtPages().flatMap((p) => (p.html.match(/href="[^"]*partner-with-us\/(?:development-partners|governments|foundations|universities|employers|local-partners)\/#(?:cost|future|compare)"/g) ?? []).map((h) => `${p.route}: ${h}`));
    expect(stale).toEqual([]);
  });

  for (const vp of [DESKTOP, MOBILE]) {
    test(`at ${vp.width}px the six pages have no sideways scroll after the removals`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const slug of WITH_REMOVED_BANDS) {
        await open(page, `partner-with-us/${slug}/`);
        expect(await noOverflow(page), `${slug} at ${vp.width}px`).toBe(true);
      }
    });
  }
});

test.describe('Home: the router is the band after the carousel; Cost of Waiting, Imagine and Compare stay, with less padding (items 5-8)', () => {
  test('the role router sits directly after "Results and Programs", before the problem band; one router; the hero keeps its audience links; the offer and the risk band come directly before the closing call to action (WP175)', async ({ page }) => {
    await open(page, '');
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('[data-cmf]')).map((el) => el.getAttribute('data-cmf')));
    expect(order.filter((c) => c === 'ROUTER'), 'one router').toHaveLength(1);
    await expect(page.locator('#router')).toHaveCount(1);
    expect(order.indexOf('ROUTER'), `router after the carousel (order: ${order.join(' > ')})`).toBe(order.indexOf('RESULTS') + 1);
    // WP175 (owner decision of 2026-11-28: CMF v3, C2 to C4 declared compressed into the problem band on Home): the problem band is tagged "C2-C4 (compressed)"
    expect(order[order.indexOf('ROUTER') + 1], 'problem band after the router').toBe('C2-C4 (compressed)');
    // WP48 (cycle-23 review): the risk band (C12) is gone from Home; its one line leads the closing band (tests/wp48.spec.ts), so the offer (C11) is directly before the call to action
    // WP166-A (marketing review R1-08, owner approval of 21 November 2026): the FAQ (C9) follows the offer it defends, so the page ends offer, FAQ, closing call to action, next steps
    // WP175 (Q1 (a): the 2026-11-28 rules supersede both): the risk band is back, directly before the call to action, and the FAQ is before the offer again, so the page ends offer, risk reversal, call to action, next steps
    expect(order.slice(order.indexOf('C11')), 'offer, risk reversal, closing call to action, next steps').toEqual(['C11', 'C12', 'C13', 'C14']);
    // WP49 (cycle-24 review): the investor card is "Investors", as in the menu, the footer and the hub (it was "Impact Investors")
    expect(await texts(page, '#router .cat__title')).toEqual(['Development Partners and NGOs', 'Governments', 'Foundations and CSR', 'Investors']);
    expect(await texts(page, 'nav[aria-label="Choose your audience"] a')).toEqual(['Development Partners', 'Governments', 'Foundations', 'Investors']);
    await expect(page.locator('#router h2')).toHaveText('What Brings You Here?');
  });

  test('the router is the first band after the carousel in the page itself, so a reader reaches it before the problem band', async ({ page }) => {
    await open(page, '');
    const y = await page.evaluate(() => ({ results: document.getElementById('results')!.getBoundingClientRect().bottom, router: document.getElementById('router')!.getBoundingClientRect().top, problem: document.getElementById('problem')!.getBoundingClientRect().top }));
    expect(y.router).toBeGreaterThanOrEqual(y.results - 1);
    expect(y.problem).toBeGreaterThan(y.router);
  });

  // WP166-A (marketing review R1-07, R1-14, R1-15, R1-17; owner approval of 21 November 2026, item 1: "Home restructure: YES"): Cost of Waiting, Imagine, Compare and "What a Supported Youth Cohort Includes" are gone from Home
  // (the two research findings close pains 2 and 3 of the problem band; the training sentence is the mechanism band's "What We Deliver" card), which reverses this test's WP47 decision; the FAQ still does not ask the cost question
  // WP175 (owner decision of 2026-11-28: CMF v3, Q1 (a)): "What a Supported Youth Cohort Includes" is back as C8; Cost of Waiting and Imagine stay gone (C2–C4 is declared compressed into the problem band) and so does
  // the Compare table (C10 is the short #difference band)
  test('Cost of Waiting (C3), Imagine (C4) and Compare (the C10 table) stay gone; "What a Supported Youth Cohort Includes" is back (WP175); the FAQ still does not ask what a supported cohort includes (Q8)', async ({ page }) => {
    await open(page, '');
    const ids = await sectionIds(page);
    for (const id of ['cost', 'future', 'compare']) expect(ids, `#${id}`).not.toContain(id);
    expect(ids).toContain('features');
    expect(ids).toContain('difference');
    await expect(page.locator('#features h2')).toHaveText('What a Supported Youth Cohort Includes');
    expect(await texts(page, '#faq summary')).toEqual(['Will This Work in Our Country?', 'Does the Trial Apply to Your Program?', 'How Do You Prove Outcomes?']);
    expect(await texts(page, '#faq summary')).not.toContain('What Does It Cost?');
  });

  test('the Cost of Waiting band is gone (WP166-A); its "A first cohort can show who is earning" line stays gone', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('#cost')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('A first cohort can show who is earning');
  });

  // WP175 (owner decision Q2 (a) of 2026-11-28: every C5 opens with an empathy line): the band opens with its eyebrow and heading, then a fresh empathy line (EMPATHY.home) and the one-line origin; the doc 04 line this
  // item removed ("You need more than enrollment numbers ...", YouthWIDE's) stays off Home, and the TalentLEAP line closes the band (it is no longer in the mechanism band)
  test('the Track Record band opens with its eyebrow and its heading, then its empathy line (WP175); the "You need more than enrollment numbers" line stays gone, and its content stays', async ({ page }) => {
    await open(page, '');
    expect(await page.locator('#guide .guide__copy > *').evaluateAll((els) => els.slice(0, 4).map((e) => `${e.tagName} ${(e.textContent ?? '').trim()}`))).toEqual([
      'P Our Track Record',
      'H2 We’ve Built This Path Since 2014',
      'P You want the training you fund to end in paid work, with evidence you can stand behind.',
      'P From a Copenhagen launch to work across Asia, Africa, Europe and the Americas.',
    ]);
    expect(await mainText(page)).not.toContain('You need more than enrollment numbers');
    const guide = compact(await page.locator('#guide').textContent());
    // WP166-A (marketing review R1-05, R1-18): the band opens with the signed-agreement sentence (SC-11; the launch story is About's) and the TalentLEAP line is in the mechanism band
    expect(guide).toContain('CodersTrust has signed MOUs, agreements or contracts with 70+ organizations');
    expect(guide).not.toContain('CodersTrust launched in 2014 in Copenhagen');
    expect(compact(await page.locator('#mechanism').textContent())).not.toContain('How TalentLEAP Works');
    expect(guide).toContain('How TalentLEAP Works');
    expect(guide).toContain('Meet the Leadership Team');
    await expect(page.locator('#guide .guide__origin')).toHaveCount(1);
    // the heading, now directly under the eyebrow, is set in the same section-heading color as the other Home bands' titles
    const color = (selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).color);
    expect(await color('#guide h2')).toBe(await color('#problem h2'));
  });

  test('item 33: the Challenge lead is two sentences, one claim each', async ({ page }) => {
    await open(page, '');
    const lead = compact(await page.locator('#problem .sh__lead').textContent());
    // WP50 (cycle-25 review): the second sentence speaks to the reader's own budget (it was "Training budgets rarely show who starts earning."; tests/wp50.spec.ts)
    expect(lead).toBe('Millions of educated young people are out of work and out of training. Your training budget needs to show who starts earning.');
    expect(lead.split('. ')).toHaveLength(2);
  });

  for (const vp of [DESKTOP, MOBILE]) {
    // WP166-A: the Cost of Waiting band is gone, so the padding check moves to the problem band that now carries its findings
    test(`at ${vp.width}px Home has no sideways scroll, and the problem band keeps room under its cards`, async ({ page }) => {
      await page.setViewportSize(vp);
      await open(page, '');
      expect(await noOverflow(page)).toBe(true);
      expect(await page.locator('#problem').evaluate((el) => parseFloat(getComputedStyle(el).paddingBottom))).toBeGreaterThanOrEqual(40);
    });
  }
});

test.describe('Impact: each evidence-ladder rung name is the link (item 30)', () => {
  // WP48 (cycle-23 review, item 34): the first rung's name carries the abbreviation (it was "Independent Evaluation by the BRAC Institute of Governance and Development (BIGD)"); WP49 (cycle-24 review, item 14): it is "Independent Evaluation (BIGD)", since the tag says "Randomized Trial"
  const NAMES = ['Independent Evaluation (BIGD)', 'Impact Survey 2026', 'Program Results', 'Learner Stories'];
  const TAGS = ['Randomized Trial', 'Surveyed Completers', 'Program Record', 'Individual Story'];
  const PATHS = ['/impact/independent-evaluation/', '/impact/outcomes-2026/', '/impact/case-studies/', '/impact/stories/'];

  test('every row header holds the number, ONE link that is the name, and the evidence tag; no second link repeats the name', async ({ page }) => {
    await open(page, 'impact/');
    const rows = page.locator('#evidence-ladder tbody tr');
    await expect(rows).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const th = rows.nth(i).locator('th');
      await expect(th.locator('a'), `row ${i + 1}: links`).toHaveCount(1);
      expect(compact(await th.locator('a').textContent()), `row ${i + 1}: link text`).toBe(NAMES[i]);
      expect((await th.locator('a').getAttribute('href')) ?? '', `row ${i + 1}: href`).toMatch(new RegExp(`${PATHS[i]}$`));
      await expect(th.locator('[data-evidence]'), `row ${i + 1}: tag`).toHaveCount(1);
      expect(await th.locator('[data-evidence]').getAttribute('data-evidence')).toBe(TAGS[i]);
      // the name is read once in the row header (it used to be the name, the tag and a link repeating the name)
      expect(count(compact(await th.textContent()), NAMES[i]), `row ${i + 1}: the name once`).toBe(1);
    }
    const header = compact(await page.locator('#evidence-ladder tbody').textContent());
    for (const old of ['The Randomized Trial', 'Case Studies', 'Success Stories']) expect(header, old).not.toContain(old);
  });

  test('each rung link can take keyboard focus at 1280 and 390 (the table stacks to cards at 390), with no sideways scroll', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, 'impact/');
      const first: Locator = page.locator('#evidence-ladder tbody tr').first().locator('th a');
      await first.focus();
      await expect(first).toBeFocused();
      expect(await noOverflow(page), `${vp.width}px`).toBe(true);
    }
  });
});

test.describe('Single-source wording (items 31, 32, 34, 35, 36)', () => {
  test('item 31: the program-sizes note is a full sentence on every page that carries it', async ({ page }) => {
    // WP166-B (marketing review R2 and R3): the note puts the reader's choice first (it read "These are program sizes, not commitments: in the discovery session you choose a starting scope for your goals, country and delivery capacity.")
    const NOTE = 'You choose the starting scope in the discovery session, for your goals, country and delivery capacity. The sizes below are program sizes, not commitments.';
    expect(PROGRAM_SIZES_NOTE).toBe(NOTE);
    expect(builtPages().filter((p) => p.html.includes('These are program sizes, not commitments:')).map((p) => p.route), 'the old wording').toEqual([]);
    // WP49 (cycle-24 reviews, items 12 and 33): the Governments page, whose action is a briefing, carries the same sentence with "in the briefing" (PROGRAM_SIZES_NOTE_BRIEFING; tests/wp49.spec.ts)
    // WP57 (cycle-29 review, Grok R5): Universities' band has no size cards, so the page does not carry the note (it must not carry the old wording either: the builtPages check below)
    for (const route of ['', 'partner-with-us/development-partners/', 'partner-with-us/foundations/', 'programs/jobready-campus/']) {
      await open(page, route);
      const text = await mainText(page);
      expect(text, route || 'home').toContain(NOTE);
      expect(text, route || 'home').not.toContain('Program sizes, not a commitment');
    }
    await open(page, 'partner-with-us/governments/');
    const governments = await mainText(page);
    expect(governments).toContain(NOTE.replace('in the discovery session', 'in the briefing'));
    expect(governments).not.toContain('Program sizes, not a commitment');
    expect(builtPages().filter((p) => p.html.includes('Program sizes, not a commitment')).map((p) => p.route)).toEqual([]);
  });

  test('item 32: the contract-scope sentence says "work scoped for", in the register and on Home slide 2; no page says "scopes for 30,000+" or "scopes covering"', async ({ page }) => {
    const GV12 = 'Five government contracts with training and curriculum work scoped for 30,000+ people; official training partner of Bangladesh’s National University for digital career skills and credentials, onboarding 1.5M+ learners';
    expect(fact('GV-12').text).toBe(GV12);
    await open(page, '');
    const lead = compact(await slide(page, 2).locator('.hs__lead').textContent());
    // WP48 (cycle-23 review): the slide kept "work scoped for 30,000+ people" and the clause "contract scope, not a count of completers"; WP57 (cycle-29 review, Grok R2): the clause is the note's WP35 wording, "The total is contract scope, not a count of completers; it includes Her Power’s national program (25,125 women trained; CodersTrust trained 2,500 directly)."
    expect(lead).toBe(
      'Five government contracts with training and curriculum work scoped for 30,000+ people, not a count of completers. Her Power, one of the five, trained 25,125 women nationally, its full target; CodersTrust trained 2,400 directly. As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust.',
    );
    expect(await slide(page, 2).locator('.hs__lead').getAttribute('data-fact')).toBe('GV-12 GV-01 GV-11 SC-04');
    const stale = builtPages().filter((p) => /curriculum scopes (?:for|covering) 30,000\+/.test(p.html)).map((p) => p.route);
    expect(stale, 'pages with the old sentence').toEqual([]);
  });

  // WP63 (cycle-35 review, Gemini M6): the Governments tile states the tracked base itself ("Her Power: 47% of the 800 tracked women in work, from the 2,500 women CodersTrust trained directly"); the case cards keep the caption below
  test('item 34: the Her Power base reads "among the 2,400 women CodersTrust trained directly" on every case card that shows the figure; the Governments tile states the tracked base (WP63)', async ({ page }) => {
    const LABEL = 'tracked women in work (47%), among the 2,400 women CodersTrust trained directly';
    const TILE = 'Her Power: tracked women in work (47%), among the 2,400 women CodersTrust trained directly';
    await open(page, 'partner-with-us/governments/');
    const tile = page.locator('#glance a[data-fact^="PR-05"]');
    expect(compact(await tile.locator('.pg__value').textContent())).toBe('372 of 800');
    // WP52 (cycle-27 review): the tile names the program ("Her Power: ..."); the case cards below sit under the program's name and keep the bare caption
    expect(compact(await tile.locator('.pg__desc').textContent())).toBe(TILE);
    for (const route of ['partner-with-us/development-partners/', 'partner-with-us/foundations/', 'partner-with-us/local-partners/']) {
      await open(page, route);
      const cards = (await texts(page, '#cases article')).join(' | ');
      expect(cards, route).toContain(`372 of 800 ${LABEL}`);
    }
    const stale = builtPages().filter((p) => /tracked women in work \(47%\), from the 2,400 trained directly by CodersTrust/.test(p.html)).map((p) => p.route);
    expect(stale, 'the old caption').toEqual([]);
    // the register's own wording (PR-05) is unchanged: the caption is derived from it
    expect(fact('PR-05').stat?.label).toBe('tracked women, from the 2,400 trained directly by CodersTrust, in work: 47%');
  });

  // WP48 (cycle-23 review, item 5): the Employers FAQ no longer lists the full tooling; it says "Partner portals and AI chat are live; the employer marketplace and the gig-work (Earn) marketplace are in pre-launch. Hiring currently runs through CodersTrust’s placement team." (tests/wp48.spec.ts)
  // WP163 (owner answers of 3 November 2026): Funding Route 2 names a subset of IN-04's capabilities with no live or pre-launch label (it said "... Live today: partner portals and AI chat. In pre-launch: ...").
  test('item 35: Foundations’ Funding Route 2 names a subset of the platform’s capabilities; JobReady Platform keeps the full list', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const cell = page.locator('#funding-routes tbody tr').nth(1).locator('td[data-label="What It Supports"]');
    expect(compact(await cell.textContent())).toBe('A grant toward platform infrastructure, not toward cohorts: JobReady’s AI Tutor, adaptive learning paths, AI career coach, partner portals and work marketplaces.');
    const text = await mainText(page);
    expect(text).not.toMatch(/marketing automation|customer relationship management/i);
    expect(await page.locator('#funding-routes tbody tr').nth(1).getAttribute('data-fact')).toBe('IN-04');
    await open(page, 'our-model/jobready-platform/');
    // WP49 (cycle-24 review): the "What Is Live Today" callout is gone; the status table's "Across the Platform" row keeps the full list (tests/wp49.spec.ts)
    const platform = await mainText(page);
    expect(platform).toContain('Marketing automation, customer relationship management and AI chat');
    expect(platform).toContain('Partner portals');
    await open(page, 'partner-with-us/employers/');
    // WP166-B (marketing review R3-33): Employers' platform question, whose answer listed the capabilities, is gone ("See the Platform Capabilities" links the platform page); the assertion on its list is gone with it.
    await expect(page.locator('#features').getByRole('link', { name: 'See the Platform Capabilities' })).toHaveCount(1);
    expect(await mainText(page)).not.toMatch(/marketing automation|customer relationship management/i);
  });

  // WP166-B (marketing review R3-40): the degree-holders pain cards on Governments and Universities are gone (the 19M+ tile, PX-02, states the problem); the assertions on their wording are gone with them.
  // WP175 (owner decision Q4 (a) of 2026-11-28): Governments' pain "Graduates Struggle to Find Work" is back as P1, from its earlier text ("A degree alone does not guarantee a job offer.", fec0dce2^), with the
  // 19M+ tile beside it; Universities keeps none (Q4 (b): its PX-02 and PX-05 tiles count as its pains P1 and P2). Item 36's wording rule still holds on both: the line is the single-source sentence, and the
  // "not producing job offers" wording stays off.
  test('item 36: the degree-holders pain ("A degree alone does not guarantee a job offer.") is Governments’ P1 again (WP175) and stays off Universities (its 19M+ tile states it)', async ({ page }) => {
    for (const [route, title, n] of [
      ['partner-with-us/governments/', 'Graduates Struggle to Find Work', 1],
      ['partner-with-us/universities/', 'Degree Holders Struggle to Find Work', 0],
    ] as const) {
      await open(page, route);
      const item = page.locator('#problem .gp__pains li', { has: page.locator('.gp__q', { hasText: title }) });
      await expect(item, route).toHaveCount(n); // WP166-B: 0 on both; WP175: Governments' P1 again
      await expect(page.locator('#problem [data-fact="PX-02"]'), route).toContainText('19M+');
      expect(await mainText(page), route).not.toContain('not producing job offers');
    }
    const gov = page.locator('#problem .gp__pains li', { has: page.locator('.gp__q', { hasText: 'Graduates Struggle to Find Work' }) });
    await open(page, 'partner-with-us/governments/');
    expect(await gov.getAttribute('data-pain')).toBe('P1');
    expect(compact(await gov.locator('.gp__a').textContent())).toBe('A degree alone does not guarantee a job offer.');
    expect((await mainText(page)).split('A degree alone does not guarantee a job offer.').length - 1, 'said once on the page').toBe(1);
    await open(page, 'partner-with-us/universities/');
    expect(await mainText(page)).not.toContain('A degree alone does not guarantee a job offer.');
  });
});

test.describe('About and Investors (items 37, 38, 39)', () => {
  // WP50 (cycle-25 review, item 21) made the detail line a sentence ("Including 111,268 direct enrollments and 40,043 through courseware."; the figures are SC-02's);
  // WP65 (cycle-37 review, Sonnet, Grok): the line is gone from About's tile (tests/wp65.spec.ts); SC-02's register detail is unchanged
  test('item 37: About’s enrollment tile no longer splits "direct enrollments" from the courseware enrollments (WP65); the register still carries the split', async ({ page }) => {
    await open(page, 'about/');
    const tile = page.locator('#glance .about-stats__tile[data-fact="SC-02"]');
    await expect(tile.locator('.stat__note')).toHaveCount(0);
    expect(compact(await tile.textContent())).not.toMatch(/direct enrollments|courseware/);
    expect(fact('SC-02').stat?.detail).toBe('Of 150,000+ enrollments, 112,926 were direct. Another 40,152 came through CodersTrust curriculum and courseware: 25,125 in Her Power’s national program, which used CodersTrust’s curriculum, and 15,027 enrollments in six CodersTrust-designed courses on UNDP’s FutureNation platform. Her Power’s 2,400 directly trained women are in both the 112,926 and the 25,125. Counted once, the total is 150,678 enrollments.');
  });

  test('item 38: the founding line reads "Founded in 2014 and launched in Copenhagen, Denmark, …" on the About timeline and in the register (the Recognition page prints the register line)', async ({ page }) => {
    const LINE = 'Founded in 2014 and launched in Copenhagen, Denmark, in the presence of Sir Richard Branson and early Skype investor Morten Lund.';
    expect(fact('ID-02').text).toBe(LINE);
    await open(page, 'about/');
    expect(await texts(page, '.timeline__text')).toContain(LINE);
    await open(page, 'about/recognition/');
    expect(await mainText(page)).toContain(LINE);
    expect(builtPages().filter((p) => p.html.includes('Founded 2014;')).map((p) => p.route)).toEqual([]);
  });

  test('item 39: the Investors record band is headed "A Record Built Since 2014"; the institutions follow directly below it', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    await expect(page.locator('#guide h2')).toHaveText('A Record Built Since 2014');
    expect(await texts(page, '#guide h2, #guide h3')).toEqual(['A Record Built Since 2014', 'Scale and Partners']);
    expect(await mainText(page)).not.toContain('with Institutions That Reach Youth');
    const guide = compact(await page.locator('#guide').textContent());
    expect(guide.indexOf('Government partners include')).toBeGreaterThan(guide.indexOf('A Record Built Since 2014'));
    expect(guide).toContain('Private-sector partners include');
  });
});

test.describe('JobReady@Work: "For Hiring" is the Employers page’s two steps (item 40)', () => {
  test('both pages carry the same two steps, in the same step component, tied to IN-04, with the wording of the shared constant', async ({ page }) => {
    expect(EMPLOYER_HIRING_STEPS.map((s) => s.title)).toEqual(['Discovery Session', 'Introductions']);
    const read = async (route: string) => {
      await open(page, route);
      const hiring = page.locator('#next-steps .route', { has: page.locator('h3', { hasText: 'For Hiring' }) });
      await expect(hiring, route).toHaveCount(1);
      expect(await hiring.locator('[data-fact]').first().getAttribute('data-fact'), route).toBe('IN-04');
      await expect(hiring.locator('p.lead'), route).toHaveCount(0);
      return {
        titles: (await hiring.locator('ol h4').allTextContents()).map((t) => compact(t).replace(/^Step \d+: /, '')),
        texts: (await hiring.locator('.steps__text').allTextContents()).map(compact),
      };
    };
    const employers = await read('partner-with-us/employers/');
    const work = await read('programs/jobready-work/');
    expect(work).toEqual(employers);
    expect(work.titles).toEqual(EMPLOYER_HIRING_STEPS.map((s) => s.title));
    expect(work.texts).toEqual(EMPLOYER_HIRING_STEPS.map((s) => s.text));
  });

  test('the training route keeps its five steps and its first action; the hiring route follows it with H3 over two H4 steps', async ({ page }) => {
    await open(page, 'programs/jobready-work/');
    const band = page.locator('#next-steps');
    const training = band.locator('.route').first();
    expect((await training.locator('ol h4').allTextContents()).map((t) => compact(t).replace(/^Step \d+: /, ''))).toEqual(['Discovery Session', 'Needs Assessment', 'Agreement', 'First Workshop or Cohort', 'Progress Evaluation']);
    expect(await band.locator('h2, h3, h4').evaluateAll((els) => els.map((e) => e.tagName))).toEqual(['H2', 'H3', 'H4', 'H4', 'H4', 'H4', 'H4', 'H3', 'H4', 'H4']);
  });
});
