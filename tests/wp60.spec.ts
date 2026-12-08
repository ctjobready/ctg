import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fact } from '../src/data/facts';
import { locations } from '../src/data/countries';
import { AIM_DEPENDENCY, CONTRACT_FIGURES, NU_NOT_TRAINED, POSITIONING, SOURCE_NOTE, TRIAL_WOMEN } from '../src/data/copy';
import { DESKTOP, MOBILE, open } from './support/browser';
import { listPages } from './support/pages';
import { withoutRepostBody } from './support/repost';

/**
 * WP60 behaviors (cycle-32 whole-site reviews: Grok R1, R2, R4, R5 and R6; Claude S3, S4 (owner answer 2026-10-20) and S6; GPT-6.1 Sol G1, G2, G3 and G5). Retrospective coverage (the owner exempted this project from test-first work);
 * each test states one observable behavior of the built site (run `npm run build` first, then `PORT=<port> npx playwright test tests/wp60.spec.ts --project=chromium`):
 *   - R1: Global Reach's note says "Rows that are a partnership or the launch say so in their note; the other rows are training programs." and the table's rows bear it out (Bangladesh's and Somaliland's notes describe training);
 *   - R2: Maria Dewan "first came across Her Power, where CodersTrust was a training partner" on Success Stories and Universities (WP61, GPT-6.1 Sol G6: the Her Power case study’s card says "joined Her Power" in two plain sentences); no page says CodersTrust implemented the project;
 *   - R4: the JobReady Platform "In the Pipeline" tile reads "... in the onboarding pipeline, not learners trained by CodersTrust" (SC-04's own label plus the clause Home's slide 2 uses); the register's label and the other pages that show it are unchanged;
 *   - R5: YouthWIDE's country answer ends "CodersTrust has worked in 16 countries and territories; most delivery has been in Bangladesh.";
 *   - R6: Independent Evaluation's classes band is "Freelancing Share by Classes Attended" and says "In this study, freelancing was higher among women who attended more classes.";
 *   - S3: the 2 million 2030 aim carries "depending on government and donor commitments" on Programs, Impact, About and YouthWIDE, from one constant;
 *   - S4: wherever WSDFM's program records show beside the trial, the trial's 833 women (RC-07) are named: Home slide 4 (one row at 1280), the audience-page cards, Impact's tile and the WSDFM case study's note;
 *   - S6: the Governments delivery card is "Trainers and Curriculum"; "Capacity Designed to Stay in Your System" stays the benefit card;
 *   - G1: Home slide 2 says the same facts in four plain sentences, within the carousel's height budget;
 *   - G2: YouthWIDE's national-scale answer says "Larger programs are designed to run in phases, up to 10 cohorts in parallel, with CodersTrust-trained facilitators; we have not yet delivered a 100,000+ program." (WP148; WP147 had "certified facilitators");
 *   - G3: Employers' first pain card says "AI skills are the hardest to find (ManpowerGroup, 2026).", from PX-05's source note;
 *   - G5: Local Partners' first "What Your Community Gets" card no longer repeats the funding-end answer;
 *   - K1: the Case Studies hub hero is the Kosovo training room (a case-study program's photograph), not the Bhutan inauguration, with Kosovo in its alt text;
 *   - K2: the hub H1 was "Five Programs, from Kosovo to Bangladesh" (WP63, cycle-35 review, Kimi K5: "Five Programs Across Kosovo, Albania and Bangladesh"; grid H2 "Results First, Program by Program"), and the Albania card's figure is labelled "Reported Enrollment";
 *   - K3: Her Power's 18.6% names its base, "18.6% of those 800 were in work during the course" (PR-05, owner answer 2026-10-20);
 *   - L4: Home's "How Do You Prove Outcomes?" opens "A scorecard is agreed for every cohort before delivery.";
 *   - L7: the JobReady Platform rollout table's first row (the course storefront) is "Live", not "Operating";
 *   - GM1: the Programs hub's evidence band is "Evidence from Youth-Employment Programs", with the scope line "These results are from youth-employment programs, not evidence for every program listed above.";
 *   - GM4: Foundations' "What Happens Next" opens "For platform grants, the first conversation covers JobReady's infrastructure and staged rollout. For cohort grants, the steps are below.";
 *   - GM5: Governments' "Capacity Designed to Stay in Your System" opens "Where included:";
 *   - GM6: Development Partners' first challenge card is "Connect training to a first job, freelance client or business.";
 *   - GM7: Home's "Our Approach" is one sentence that keeps the audience, declared whole for Home in scripts/check-facts.mjs;
 *   - GM8 and GM9: the Governments and Foundations learner cards show the outcome line once (no narrative sentence repeating it).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const slide = (page: Page, n: number) => page.locator('[data-hs-slide]').nth([0, 3, 1, 2][n - 1]); // WP166-A (R1-11): n is the slide's position before the reorder (1 trial, 2 government, 3 survey, 4 program results); the carousel now runs trial, survey, program results, government

/** Built pages that are not archived news posts (those keep their original wording), with their HTML. */
// WP165: the essay element of a /blog/<post>/ page is Aziz Ahmad's Substack text, republished without edits; the sweeps read the rest of the page (tests/support/repost.ts)
const sitePages = () => listPages().filter((p) => !p.route.startsWith('/news/')).map((p) => ({ route: p.route, html: withoutRepostBody(p.route, readFileSync(p.file, 'utf8')) }));
/** The visible text of a built page (no scripts, styles or screen-reader-only parts), entities decoded. */
const visible = (html: string) =>
  compact(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<span class="sr-only"[^>]*>[\s\S]*?<\/span>/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;|&#x27;/g, '’')
      .replace(/&quot;/g, '"'),
  );

/** Every FAQPage question and answer text in the page's JSON-LD. */
async function faqJsonLd(page: Page) {
  const blobs = await page.locator('script[type="application/ld+json"]').allTextContents();
  const out: { name: string; text: string }[] = [];
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) n.forEach(walk);
    else if (n && typeof n === 'object') {
      const o = n as Record<string, unknown>;
      if (o['@type'] === 'FAQPage') for (const q of (o.mainEntity as { name: string; acceptedAnswer?: { text: string } }[]) ?? []) out.push({ name: q.name, text: q.acceptedAnswer?.text ?? '' });
      Object.values(o).forEach(walk);
    }
  };
  blobs.forEach((b) => walk(JSON.parse(b)));
  return out;
}

/** The measure of tests/hero-slider.spec.ts (its budget is 48 px at 1280 and 390): unused space between the showing slide's content and the controls bar. */
const unusedBelow = (page: Page) =>
  page.evaluate(() => {
    const active = document.querySelector('[data-hs-slide].is-active');
    const controls = document.querySelector('[data-hs-bar]');
    if (!active || !controls) return Number.NaN;
    const parts = Array.from(active.querySelectorAll('.hs__copy, .hs__visual')).filter((el) => el.getBoundingClientRect().height > 0);
    const contentBottom = Math.max(...parts.map((el) => el.getBoundingClientRect().bottom));
    return Math.round(controls.getBoundingClientRect().top - contentBottom);
  });
async function showSlide(page: Page, n: number) {
  await page.locator('[data-hs-dot]').nth([0, 3, 1, 2][n - 1]).click(); // WP166-A: the same old-to-new map as slide()
  await expect.poll(() => page.evaluate(() => Array.from(document.querySelectorAll('[data-hs-slide]')).findIndex((s) => s.classList.contains('is-active')))).toBe([0, 3, 1, 2][n - 1]);
  await page.waitForTimeout(450);
}

const HOME = '';
const GLOBAL_REACH = 'impact/global-reach/';
const YOUTHWIDE = 'programs/youthwide/';
const GOVERNMENTS = 'partner-with-us/governments/';
const LOCAL = 'partner-with-us/local-partners/';
const EMPLOYERS = 'partner-with-us/employers/';
const EVALUATION = 'impact/independent-evaluation/';

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('R1 (Grok): Global Reach says which rows are partnerships, an announced cooperation or the launch, and the table bears it out', () => {
  test('the note says it in the new words, and the old sentence is gone', async ({ page }) => {
    await open(page, GLOBAL_REACH);
    const note = compact(await page.locator('#map .callout p[data-fact="SC-03"]').textContent());
    expect(note).toContain('Rows that are a partnership or the launch say so in their note; the other rows are training programs, except Kenya, a feasibility study.');
    expect(note).toContain('New York is the headquarters, not one of the 16 locations.');
    expect(note).not.toContain('distinguishes training, partnerships and launch activity');
    expect(sitePages().filter((p) => visible(p.html).includes('distinguishes training, partnerships and launch activity')).map((p) => p.route)).toEqual([]);
  });

  test('every row is one of three kinds the note names or a training program: seven rows name a partner, a cooperation or the launch (Albania and Kosovo are training programs with a World Bank program label); Bangladesh’s and Somaliland’s notes describe training; the rest have no note', async ({ page }) => {
    await open(page, GLOBAL_REACH);
    const rows = page.locator('.wmap__table tbody tr');
    await expect(rows).toHaveCount(locations.length);
    const found: { name: string; note: string }[] = [];
    for (let i = 0; i < locations.length; i++) {
      const row = rows.nth(i);
      const name = compact(await row.locator('th[scope="row"]').evaluate((el) => el.firstChild?.textContent ?? ''));
      found.push({ name, note: compact(await row.locator('td[data-label="Partner / Note"]').textContent()) });
    }
    // WP103: Kenya is the feasibility study (its note says so), the one training-like row the note's "except Kenya" names
    const kind = (note: string) => (/^Partners?:/.test(note) ? 'partnership' : /^Cooperation with .* announced/.test(note) ? 'cooperation' : /^Launch location/.test(note) ? 'launch' : /^Feasibility study/.test(note) ? 'feasibility' : 'training');
    const byKind = (k: string) => found.filter((r) => kind(r.note) === k).map((r) => r.name).sort();
    expect(byKind('partnership')).toEqual(['Benin', 'Egypt', 'Uganda']);
    expect(byKind('cooperation'), 'WP125 (owner 2026-10-29: training delivered): Iraq is now a training row whose note also dates the announcement, so no row is a bare announced cooperation').toEqual([]);
    expect(byKind('launch')).toEqual(['Denmark']);
    expect(byKind('feasibility')).toEqual(['Kenya']);
    // the other ten are "training programs": no note (a dash), or a note that says it is training or a program
    const training = found.filter((r) => kind(r.note) === 'training');
    expect(training.map((r) => r.name).sort()).toEqual(['Albania', 'Bangladesh', 'Bhutan', 'Honduras', 'India', 'Iraq', 'Jordan', 'Kosovo', 'Malaysia', 'Poland', 'Somaliland']);
    for (const r of training) {
      if (r.note === '—' || r.note === '') continue;
      expect(r.note, `${r.name}'s note describes training or a program`).toMatch(/training|program/i);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('R2 (Grok): Maria Dewan first came across Her Power, where CodersTrust was a training partner', () => {
  const SENTENCE = 'Maria Dewan was a third-year Biology student when she first came across Her Power, where CodersTrust was a training partner.';

  test('the Universities page and Success Stories say it, the Her Power case study joins her to Her Power without giving CodersTrust the project; no page says CodersTrust implemented the project', async ({ page }) => {
    // WP61 (cycle-33 review, GPT-6.1 Sol G6): the case study’s card replaced the story’s second and third paragraphs with two plain sentences (tests/wp61.spec.ts); the case study’s own context says CodersTrust’s role
    await open(page, 'impact/case-studies/her-power/');
    const herPower = compact(await page.locator('main').textContent());
    expect(herPower).toContain('Maria Dewan joined Her Power as a third-year Biology student.');
    expect(herPower).toContain('Within the national program, CodersTrust provided the curriculum, training manuals, mentorship guidelines and trainer training, and trained 2,400 women directly.');
    await open(page, 'partner-with-us/universities/');
    expect(compact(await page.locator('main').textContent())).toContain(SENTENCE);
    await open(page, 'impact/stories/');
    expect(compact(await page.locator('#steps').innerText())).toContain('A third-year Biology student when she first came across Her Power, where CodersTrust was a training partner.');
    expect(sitePages().filter((p) => /Her Power project implemented by CodersTrust/.test(visible(p.html))).map((p) => p.route)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('R4 (Grok): the JobReady Platform pipeline tile says the 1.5M+ are not learners trained by CodersTrust', () => {
  // WP102: SC-04's label is "being onboarded"; the tile still appends NU_NOT_TRAINED, as WP60 set it.
  const BASE = 'National University learners being onboarded';

  test('the tile reads SC-04’s label under "Being Onboarded"; the clause Home’s slide 2 uses stays on Home', async ({ page }) => {
    expect(NU_NOT_TRAINED).toBe('not learners trained by CodersTrust');
    expect(fact('SC-04').stat?.label).toBe(BASE);
    await open(page, 'our-model/jobready-platform/');
    const tile = page.locator('#why .jr__whystat', { has: page.getByRole('heading', { level: 3, name: 'Being Onboarded' }) });
    await expect(tile).toHaveCount(1);
    await expect(tile.locator('.stat__label')).toHaveText(`${BASE}, ${NU_NOT_TRAINED}`);
    await expect(tile).toContainText('1.5M+');
    await expect(tile.locator('.factstat')).toHaveAttribute('data-fact', 'SC-04');
    await open(page, HOME);
    // WP61 (cycle-33 review, GPT-6.1 Sol G1): the clause closes the National University sentence ("..., the university’s own learners, not learners trained by CodersTrust."); it was a sentence of its own ("They are National University’s own learners, ...")
    expect(compact(await slide(page, 2).locator('.hs__lead').textContent()).endsWith('who are not learners trained by CodersTrust.')).toBe(true);
  });

  test('the pages that show SC-04’s figure with the register’s label keep it, and their own separation (a band lead, or "not counted in the delivered reach")', async ({ page }) => {
    await open(page, 'programs/jobready-campus/');
    const campus = compact(await page.locator('main').textContent());
    expect(campus).toContain(BASE);
    expect(campus).not.toContain(`${BASE}, ${NU_NOT_TRAINED}`);
    expect(campus).toContain('they are not learners trained by CodersTrust');
    await open(page, 'partner-with-us/investors/');
    // WP155 (Polish 2): was "Separately, and not counted in the delivered reach: ...". WP166-B (marketing review R3-16): the separation is the band's eyebrow and the group's own subheading (the paragraph opened "Not counted in the delivered reach: ")
    expect(compact(await page.locator('#reach p[data-fact="SC-04"]').textContent())).toContain('1.5M+ National University learners being onboarded (the university’s own learners, not learners trained by CodersTrust)');
    await expect(page.locator('#reach .eyebrow')).toHaveText('Beyond Delivered Reach');
    await expect(page.locator('#reach h3').first()).toHaveText('The National University Partnership');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// WP63 (cycle-35 review, GPT-6.1 Sol G2): YouthWIDE prints the bank's two-sentence answer (tests/wp62.spec.ts, Item 6), so the 16-countries sentence WP60 added to it is gone; "has worked since 2014 in" is still on no built page
test.describe('R5 (Grok): YouthWIDE’s country answer does not read as all 16 since 2014', () => {
  const SENTENCE = 'CodersTrust has worked in 16 countries and territories; most delivery has been in Bangladesh.';

  test('the answer no longer carries the 16-countries sentence, in the page and in its structured data; "has worked since 2014 in" is on no built page', async ({ page }) => {
    await open(page, YOUTHWIDE);
    const item = page.locator('#faq details, #faqs details', { has: page.locator('summary', { hasText: 'Will This Work in Our Country?' }) }).first();
    const answer = compact(await item.locator('.faq__a').textContent());
    expect(answer).toBe('We test local employer demand first and choose each country’s tracks with local partners. Our outcome evidence comes mainly from Bangladesh, with program results from Kosovo and delivery experience in Albania.');
    expect(answer).not.toContain(SENTENCE);
    expect((await faqJsonLd(page)).find((q) => q.name === 'Will This Work in Our Country?')?.text).not.toContain(SENTENCE);
    expect(sitePages().filter((p) => visible(p.html).includes('has worked since 2014 in')).map((p) => p.route)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('R6 (Grok): Independent Evaluation does not read the classes result as a dose effect', () => {
  // WP166-C (R4-10, owner approval of 21 November 2026, item 5): the classes-attended band (RC-08) this item worded is cut; the page's freelancing exhibit is the randomized comparison (RC-09), so no dose effect can be read into it
  // WP172 (owner decision 2026-11-27): RC-08 and RC-09 are not in the published study and are withdrawn. The exhibit is the study's own employment effect by classes attended (RC-17, Table A6: treatment-on-the-treated estimates
  // for women who attended at least one class, at least 10 classes and all classes), and it says that how many classes a woman attended was not randomly assigned
  test('the RC-08 classes band and the RC-09 freelancing band are gone; the classes exhibit is the study’s RC-17 and says attendance was not randomly assigned', async ({ page }) => {
    await open(page, EVALUATION);
    await expect(page.locator('#freelancing')).toHaveCount(0);
    await expect(page.locator('[data-fact="RC-08"], [data-fact="RC-09"]')).toHaveCount(0);
    await expect(page.locator('#classes h2')).toHaveText('Employment Effect by Classes Attended');
    await expect(page.locator('a[href="#classes"]')).toHaveCount(1);
    await expect(page.locator('#classes p[data-fact="RC-17"]')).toContainText('how many classes a woman attended was not randomly assigned');
    const html = readFileSync(listPages().find((p) => p.route === '/impact/independent-evaluation/')!.file, 'utf8');
    expect(visible(html)).not.toMatch(/More Classes, More Freelancing|more likely to be freelancing at follow-up/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('S3 (Claude): the 1 million 2030 aim carries its dependency on every page that states it (WP99: the aim is IN-01’s text, which ends with the clause)', () => {
  test('the constant is the clause the Programs hub card had', () => {
    expect(AIM_DEPENDENCY).toBe('depending on government and donor commitments');
  });

  test('Impact, About and YouthWIDE (the regions row and the 2030 aim tile) say it; Programs no longer states the aim (WP166-B)', async ({ page }) => {
    await open(page, 'programs/');
    // WP106 (Polish, accepted): the Programs card is the short form of the aim; the full statement stays on About and YouthWIDE
    // WP166-B (marketing review R2-41): the Programs card no longer states the aim (it says what YouthWIDE does); the assertion is gone with it, and the hub states no 1 million aim
    expect(compact(await page.locator('main').textContent())).not.toContain('It aims to train 1 million educated youth');
    await open(page, 'impact/');
    const tile = page.locator('#heading a[data-fact~="IN-01"]');
    await expect(tile).toHaveCount(1);
    expect(compact(await tile.locator('.glance__note').textContent())).toBe(`YouthWIDE in Bangladesh and similar countries in South Asia and the Middle East and North Africa, ${AIM_DEPENDENCY}. An ambition, not a result.`);
    await open(page, 'about/');
    // WP166-A (marketing review R1-25): the aim closes the story band under "Where We Are Going" (it was the middle sentence of the last timeline entry), with its dependency
    expect(compact(await page.locator('#story .about-going p').textContent())).toBe(
      `YouthWIDE aims to train 1 million educated youth (Higher Secondary Certificate or above) for digital employment by 2030, in Bangladesh and similar countries in South Asia and the Middle East and North Africa, ${AIM_DEPENDENCY}.`,
    );
    await open(page, YOUTHWIDE);
    expect(compact(await page.locator('#program-glance .pg__row').first().textContent())).toContain(`YouthWIDE aims to train 1 million educated youth (Higher Secondary Certificate or above) for digital employment by 2030, in Bangladesh and similar countries in South Asia and the Middle East and North Africa, ${AIM_DEPENDENCY}.`);
    expect(compact(await page.locator('section#governments .mech-target__note').textContent())).toBe(`An ambition, ${AIM_DEPENDENCY}; not a delivered figure.`); // WP105: "An ambition, ..." (the tile no longer repeats "for 2030", which its label says)
  });

  test('no built page states the 1 million aim without the clause within 330 characters, and only those four pages state it', () => {
    const pages = sitePages()
      .map((p) => ({ route: p.route, text: visible(p.html) }))
      .map((p) => ({ route: p.route, windows: [...p.text.matchAll(/(?<![\d,.])1 million.{0,330}/g)].map((m) => m[0]).filter((w) => /educated youth/.test(w) && /2030/.test(w)) }))
      .filter((p) => p.windows.length > 0);
    expect(pages.map((p) => p.route).sort()).toEqual(['/about/', '/impact/', '/programs/youthwide/']); // WP166-B (marketing review R2-41): the Programs hub card no longer states the aim (it was the third of four pages)
    for (const p of pages) for (const w of p.windows) expect(w, p.route).toContain(AIM_DEPENDENCY);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('S4 (Claude; owner answer 2026-10-20: "711 of 1000 is correct. The BIGD study only studied 833."): WSDFM’s program records name the trial’s count beside them', () => {
  const LINE = 'WSDFM: 711 of 1,000 enrolled in work (71%).'; // WP63 (cycle-35 review, Kimi K2): WP81 (owner item 2026-10-23): "separate trial: 833 women" is replaced by "from program records", which keeps the line one row at 1280 (this block's budget test)
  const CAPTION = 'WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work';
  const CARD_PAGES = ['partner-with-us/development-partners/', 'partner-with-us/foundations/', LOCAL, YOUTHWIDE];

  test('the count is RC-07’s (833 women at baseline: 425 treatment, 408 control), read from the register; PR-01 still says 711 of 1,000', () => {
    expect(TRIAL_WOMEN).toBe('833');
    expect(fact('RC-07').text).toContain('833 women at baseline (425 treatment, 408 control)');
    expect(fact('PR-01').stat?.value).toBe('711 of 1,000');
  });

  test('Home slide 4: the WSDFM line is one row at 1280 (as long as the Kosovo line), names PR-01 and RC-07, and every slide keeps the 48 px budget at 1280 and 390', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, HOME);
    const lines = slide(page, 4).locator('.hs__lines li');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    expect((await texts(page, '[data-hs-slide]:nth-child(3) .hs__lines li'))[1]).toBe(LINE);
    expect(await lines.nth(1).getAttribute('data-fact')).toBe('PR-01');
    const heights = await lines.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(heights[1], 'the WSDFM line wraps').toBe(heights[0]);
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, HOME);
      for (const n of [1, 2, 3, 4]) {
        await showSlide(page, n);
        expect(await unusedBelow(page), `slide ${n} at ${vp.width}px`).toBeLessThanOrEqual(48);
      }
      expect(await noOverflow(page), `${vp.width}px`).toBe(true);
    }
  });

  for (const route of CARD_PAGES) {
    test(`${route}: the WSDFM card’s caption names the trial’s count, and the band names RC-07`, async ({ page }) => {
      await open(page, route);
      const card = page.locator('#cases article', { hasText: 'Women’s Skill Development for Freelancing Marketplace (WSDFM)' });
      await expect(card.locator('.case__value')).toHaveText('711 of 1,000');
      expect(compact(await card.locator('.case__label').textContent())).toBe(CAPTION);
      // WP175-Z (owner decision Q3 (a) of 2026-11-28): the band's lead is the one-line trial lead, marked RC-01 RC-02 (CaseStudyCarousel `trialLead`), so the band's wrapper is the first marker after it
      if (['partner-with-us/development-partners/', 'partner-with-us/foundations/'].includes(route)) expect(await page.locator('#cases .sh__lead').getAttribute('data-fact')).toBe('RC-01 RC-02');
      else await expect(page.locator('#cases .sh__lead[data-fact]')).toHaveCount(0);
      expect(((await page.locator('#cases [data-fact]:not(.sh__lead)').first().getAttribute('data-fact')) ?? '').split(' ')).toContain('RC-07');
    });
  }

  test('Home’s WSDFM card shows its program records (WP63; it showed delivery context), not the caption, and the band does not name RC-07 (the slide names it beside the figure)', async ({ page }) => {
    await open(page, HOME);
    expect(compact(await page.locator('#cases').textContent())).not.toContain('the trial studied 833 women');
    expect(((await page.locator('#cases [data-fact]').first().getAttribute('data-fact')) ?? '').split(' ')).not.toContain('RC-07');
  });

  test('Impact: the WSDFM tile’s note says the trial studied 833 women, and names RC-07', async ({ page }) => {
    await open(page, 'impact/');
    const tile = page.locator('#glance a[data-fact~="PR-01"]');
    await expect(tile).toHaveCount(1);
    expect(compact(await tile.locator('.glance__note').textContent())).toBe('Program records, not trial results; the 425 women offered a place in the randomized trial were among these 1,000.');
    expect(((await tile.getAttribute('data-fact')) ?? '').split(' ')).toEqual(expect.arrayContaining(['PR-01', 'PR-06', 'RC-07']));
  });

  // WP166-C (R4-05): the note follows the tiles, directly under the "711 of 1,000" tile (now the last), and says "BIGD" (the first tile spells it out, WP54 G8)
  test('the WSDFM case study: the note under the tiles says the 425 women offered a place were among the 1,000 (WP82), beside the "711 of 1,000" tile', async ({ page }) => {
    await open(page, 'impact/case-studies/wsdfm-women-freelancers/');
    const note = page.locator('[data-hero-note]');
    await expect(note).toHaveText('Program records, not trial results; the 425 women offered a place in the randomized trial by BIGD were among the 1,000 women enrolled.');
    await expect(note).toHaveAttribute('data-fact', 'RC-07');
    await expect(page.locator('.cs__stat').last()).toContainText('711 of 1,000');
  });

  test('no page says the 833 are "of" the 1,000 (the trial’s sample includes 408 women who were not offered a place)', () => {
    expect(sitePages().filter((p) => /833 of (?:them|the 1,000|those)/.test(visible(p.html))).map((p) => p.route)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('S6 (Claude): the Governments delivery card is "Trainers and Curriculum"', () => {
  test('the card keeps its text; the benefit card "Capacity Designed to Stay in Your System" stays; no card is headed just "Capacity Designed to Stay"', async ({ page }) => {
    await open(page, GOVERNMENTS);
    const card = page.locator('#mechanism li', { hasText: 'Trainers and Curriculum' });
    await expect(card).toHaveCount(1);
    expect(compact(await card.textContent())).toContain('Training of Trainers, curriculum and manuals, then preparation for industry certification.');
    // WP76: the first card is the settled target-group wording ("Vulnerable and Unemployed Youth" before); tests/wp76.spec.ts holds the card
    expect(await texts(page, '#mechanism .model__title')).toEqual(['Educated, Unemployed and Underemployed Youth', 'Government Digital Labs', 'Trainers and Curriculum', 'Local, Remote and Global Work']);
    const titles = await texts(page, 'h3, .card__title, .model__title');
    expect(titles.filter((t) => t === 'Capacity Designed to Stay')).toEqual([]);
    expect(titles.filter((t) => t === 'Capacity Designed to Stay in Your System')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// WP61 (cycle-33 review, GPT-6.1 Sol G1) shortened the slide to three sentences, with one semicolon (in the Her Power sentence) and no bracket; tests/wp61.spec.ts holds the new wording's other behaviors.
test.describe('G1 (GPT-6.1 Sol): Home slide 2 says the same facts in plain sentences (four until WP61, three since)', () => {
  const LEAD =
    'Five government contracts with training and curriculum work scoped for 30,000+ people, not a count of completers. Her Power, one of the five, trained 25,125 women nationally, its full target; CodersTrust trained 2,400 directly. As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust.';

  test('the lead reads as above, with no bracket and one semicolon, the owner words "onboarding 1.5M+ learners", and the facts GV-12, GV-01, GV-11 and SC-04', async ({ page }) => {
    await open(page, HOME);
    const lead = slide(page, 2).locator('.hs__lead');
    const text = compact(await lead.textContent());
    expect(text).toBe(LEAD);
    expect(text).not.toMatch(/[()]/);
    expect((text.match(/;/g) ?? []).length, 'the one semicolon is the Her Power sentence’s').toBe(1);
    expect(text.split(/(?<=\.)\s+/)).toHaveLength(3);
    expect(text).toContain('onboarding 1.5M+ of the university’s own learners');
    expect(await lead.getAttribute('data-fact')).toBe('GV-12 GV-01 GV-11 SC-04');
  });

  test('the two Her Power counts are the register’s (GV-01 and GV-11 with GV-13), and the Governments tile keeps the longer note', async ({ page }) => {
    expect(CONTRACT_FIGURES).toEqual({ national: '25,125', direct: '2,400' });
    expect(fact('GV-01').stat?.value).toBe(CONTRACT_FIGURES.national);
    expect(fact('GV-13').stat?.value).toBe(CONTRACT_FIGURES.direct);
    await open(page, GOVERNMENTS);
    const tile = page.locator('#glance li', { hasText: '30,000+' });
    expect(compact(await tile.locator('.pg__note').textContent())).toBe('The total is contract scope, not a count of completers; it includes Her Power’s national program, which trained 25,125 women (CodersTrust trained 2,400 directly).');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G2 (GPT-6.1 Sol): YouthWIDE’s national-scale answer says larger programs are designed to run in phases', () => {
  test('the sentence is in the page and in its structured data, and "We scale in phases, up to 10 cohorts" is gone', async ({ page }) => {
    await open(page, YOUTHWIDE);
    const item = page.locator('#faq details, #faqs details', { has: page.locator('summary', { hasText: 'Can You Deliver at National Scale?' }) }).first();
    const answer = compact(await item.locator('.faq__a').textContent());
    expect(answer).toContain('Larger programs are designed to run in phases, up to 10 cohorts in parallel, with CodersTrust-trained facilitators; we have not yet delivered a 100,000+ program.'); // WP148: it read "..., with certified facilitators. A 100,000+ program is a design option we plan phase by phase; we have not yet delivered a program at that size." (WP146: "A 100,000+ phase is a design option; …")
    expect(answer).not.toContain('We scale in phases, up to 10 cohorts');
    expect((await faqJsonLd(page)).find((q) => q.name === 'Can You Deliver at National Scale?')?.text).toContain('Larger programs are designed to run in phases, up to 10 cohorts in parallel, with CodersTrust-trained facilitators;');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G3 (GPT-6.1 Sol): Employers’ "AI skills are the hardest to find" names its source', () => {
  test('the first pain card reads the sentence with PX-05’s source note inside it, from SOURCE_NOTE', async ({ page }) => {
    expect(SOURCE_NOTE['PX-05']).toBe('(ManpowerGroup, 2026)');
    await open(page, EMPLOYERS);
    const first = page.locator('#problem .gp__pains li').first();
    expect(compact(await first.locator('.gp__q').textContent())).toBe('You Struggle to Find the Digital Talent You Need');
    expect(compact(await first.locator('.gp__a').textContent())).toBe(`AI skills are the hardest to find ${SOURCE_NOTE['PX-05']}.`);
    await expect(page.locator('#problem [data-fact="PX-05"]')).toContainText('72%');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G5 (GPT-6.1 Sol): Local Partners’ first "What Your Community Gets" card no longer repeats the funding-end answer', () => {
  // WP163 (owner answers of 3 November 2026): a third sentence states the delivery model, the page's one statement of it; the card still does not repeat the funding-end answer.
  test('the card is two sentences and the delivery model; the funding-end answer (Q10) is still on the page, with its scope words', async ({ page }) => {
    await open(page, LOCAL);
    const card = page.locator('#features li', { has: page.locator('.card__title', { hasText: 'Facilitator Training and a Local Curriculum' }) });
    await expect(card).toHaveCount(1);
    const text = compact(await card.locator('.card__text').textContent());
    // WP166-B (marketing review R3-24, R3-05): the third sentence is the track menu (PD-10); the delivery model is in How It Works (it was "Training follows an AI-supported flipped classroom: ...", tied to IN-04)
    expect(text).toBe('Training of Trainers, a localized curriculum and preparation for industry certification. You do not have to build the curriculum or certification route yourself. Tracks are set per country from employer demand, from a menu that includes digital marketing, graphic design, video editing, web design and development, digital accounting, Python programming and data analysis.');
    expect(text).not.toContain('funding ends');
    expect(await card.getAttribute('data-fact')).toBe('PD-06 PD-02 PD-01 PD-10');
    expect(compact(await page.locator('main').textContent())).toContain('Where included, what the program builds stays in place');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('K1 and K2 (Kimi): the Case Studies hub is "Five Programs Across Kosovo, Albania and Bangladesh" (WP63; it was "..., from Kosovo to Bangladesh"), with a photograph from a case-study program and an honest label on Albania’s figure', () => {
  const HUB = 'impact/case-studies/';

  test('the H1, the lead and the grid’s H2 read as below, and the old H1 and H2 are gone', async ({ page }) => {
    await open(page, HUB);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Five Programs Across Kosovo, Albania and Bangladesh');
    await expect(page.locator('main .hero__lead').first()).toHaveText('With the World Bank, UNDP, Porticus and the Government of Bangladesh. Each program shows its figure and its base.'); // WP164 (every card has a figure again; WP162 had "Five programs, with the figures and bases where they exist."); WP166-C (R4-07): the lead names the partners
    await expect(page.getByRole('heading', { level: 2, name: 'Results First, Program by Program' })).toHaveCount(1);
    expect(sitePages().filter((p) => /Learners Reaching Paid Work, from Kosovo|Five Programs, Results First|Five Programs, from Kosovo to Bangladesh/.test(visible(p.html))).map((p) => p.route)).toEqual([]);
  });

  test('the hero photograph is the Kosovo training room (a case-study program), described as Kosovo; the Bhutan inauguration is on Global Reach and not on the hub', async ({ page }) => {
    await open(page, HUB);
    const hero = page.locator('img[fetchpriority="high"]').first();
    await expect(hero).toHaveAttribute('data-asset', 'legacy-general-kosovo-woman-training');
    expect(await hero.getAttribute('alt')).toBe('A woman learner seated at a computer among other learners in a Women in Online Work training room in Kosovo');
    // no photograph twice on the page: the Kosovo card keeps the wider Kosovo photograph
    const assets = await page.locator('img[data-asset]').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('data-asset')));
    expect(new Set(assets).size, 'each photograph once').toBe(assets.length);
    expect(assets).not.toContain('legacy-global-bhutan-batch-inauguration');
    await open(page, GLOBAL_REACH);
    expect(await page.locator('img[data-asset="legacy-global-bhutan-batch-inauguration"]').count()).toBeGreaterThan(0);
  });

  // WP162 (owner decision 2026-11-03) left the Albania card with no figure (it showed the World Bank's enrollment count as "Reported Enrollment").
  // WP164 (owner decision 2026-11-03): it shows PR-09, the implementing partner's result, as "Result" like the other four; its label says "partner-reported", so the label stays honest.
  test('every card, Albania’s included (WP164; WP162 had none on it, and before that "Reported Enrollment"), labels its figure "Result"; Albania’s says it is partner-reported', async ({ page }) => {
    await open(page, HUB);
    const names = await page.locator('article.case .card__title').evaluateAll((els) => els.map((e) => (e.textContent ?? '').trim()));
    const labels = await page.locator('article.case .case__result dt').evaluateAll((els) => els.map((e) => (e.textContent ?? '').trim()));
    expect(names).toHaveLength(5);
    expect(labels).toEqual(names.map(() => 'Result'));
    const albania = page.locator('article.case', { hasText: 'Digital Jobs Albania' });
    await expect(albania.locator('.case__label')).toContainText('partner-reported');
    await expect(page.locator('main')).not.toContainText('Reported Enrollment');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('K3 (Kimi; owner answer 2026-10-20: "Of the same 800 tracked"): Her Power’s 18.6% names its base', () => {
  test('PR-05 says "18.6% of those 800 were in work during the course", and every page that prints the 18.6% says it that way', async ({ page }) => {
    expect(fact('PR-05').text).toBe(
      'Her Power (ICT Division / DoICT): 372 of 800 tracked women, from the 2,400 trained directly by CodersTrust, were in work (47%); 18.6% of those 800 were in work during the course',
    );
    expect(fact('PR-05').stat?.value).toBe('372 of 800');
    const printing = sitePages().filter((p) => visible(p.html).includes('18.6%'));
    expect(printing.map((p) => p.route)).toEqual(['/impact/case-studies/her-power/']);
    for (const p of printing) expect(visible(p.html), p.route).toContain('were in work (47%); 18.6% of those 800 were in work during the course');
    await open(page, 'impact/case-studies/her-power/');
    expect(compact(await page.locator('p[data-fact="PR-05"]').textContent())).toContain('18.6% of those 800 were in work during the course');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('L4 (GLM): Home’s "How Do You Prove Outcomes?" says a scorecard is agreed for every cohort', () => {
  const OPENING = 'A pilot scorecard is agreed before the first cohort.'; // WP139: one pilot scorecard (PD-11)

  test('the answer opens with the sentence, in the page and in its FAQ structured data; "Every cohort agrees a scorecard" is on no built page', async ({ page }) => {
    await open(page, HOME);
    const item = page.locator('#faq details', { has: page.locator('summary', { hasText: 'How Do You Prove Outcomes?' }) }).first();
    const answer = compact(await item.locator('.faq__a').textContent());
    expect(answer).toBe(`${OPENING} Partners receive monthly reports and follow-up survey results at 3, 6 and 12 months. Independent evaluation is welcome.`);
    expect((await faqJsonLd(page)).find((q) => q.name === 'How Do You Prove Outcomes?')?.text).toBe(answer);
    expect(sitePages().filter((p) => visible(p.html).includes('Every cohort agrees a scorecard')).map((p) => p.route)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// WP163 (owner answers of 3 November 2026): the table this pinned (a Status column: Live, Pre-Launch, Pre-Launch, Live, Live) was replaced by "Platform Capabilities" with no Status column; the storefront row
// and its note stay, and no status badge is printed.
test.describe('L7 (GLM): the JobReady Platform capabilities table keeps the course storefront row', () => {
  test('there is no Status column; the storefront’s note still says it operates at jobready.global; no badge says "Operating" or any status', async ({ page }) => {
    await open(page, 'our-model/jobready-platform/');
    const rows = page.locator('#status tbody tr');
    await expect(rows).toHaveCount(9);
    await expect(page.locator('#status tbody td[data-label="Status"]')).toHaveCount(0);
    const first = rows.first();
    expect(compact(await first.locator('th').textContent())).toBe('Train');
    expect(compact(await first.locator('td[data-label="Capability"]').textContent())).toBe('Course storefront at jobready.global');
    expect(compact(await first.locator('td[data-label="What It Does"]').textContent())).toBe('CodersTrust’s course storefront operates at jobready.global.'); // WP166-B (marketing review R2): the column is "What It Does" (it was "Note")
    expect(await texts(page, '#status .badge')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM1 (Gemini): the Programs hub’s evidence band is scoped to youth-employment programs', () => {
  test('the band is "Evidence from Youth-Employment Programs", opens with the scope line, and keeps the trial line (CodersTrust’s WSDFM program named), the survey tile and the two links', async ({ page }) => {
    await open(page, 'programs/');
    const band = page.locator('#proof-band');
    await expect(band.locator('h2')).toHaveText('Evidence from Youth-Employment Programs');
    await expect(band.locator('.eb__head .lead').first()).toHaveText('These results are from youth-employment programs, not evidence for every program listed above.');
    expect(await texts(page, '#proof-band h3')).toEqual(['An Independent Randomized Trial', 'From the December 2026 Survey']);
    expect(compact(await band.locator('.eb__headline').textContent())).toContain('CodersTrust’s WSDFM program');
    expect(compact(await band.locator('.eb__stat').first().textContent())).toContain('78.3%');
    expect(await texts(page, '#proof-band .eb__links a')).toEqual(['See the Evidence', 'The Randomized Trial']);
    expect(sitePages().filter((p) => p.route === '/programs/' && visible(p.html).includes('Trial and Survey Evidence'))).toEqual([]);
  });

  test('YouthWIDE, which is a youth-employment program, keeps an unscoped trial heading (WP166-B: "More Employment for Women Offered a Place, in a Randomized Trial"; it was "Trial and Survey Evidence")', async ({ page }) => {
    await open(page, YOUTHWIDE);
    await expect(page.locator('#proof-band h2')).toHaveText('More Employment for Women Offered a Place, in a Randomized Trial'); // WP166-B (marketing review R2): the heading states the result (it was "Trial and Survey Evidence"); it is still not scoped as the hub's band is
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM4 (Gemini): Foundations’ "What Happens Next" says what the first conversation covers for a platform grant', () => {
  // WP144: the platform-grant first conversation is said in the funding-route table cell and the closing agenda, once each; the lead no longer repeats it
  test('the lead names only the cohort sequence (the platform-grant first conversation is in the table cell and the closing agenda, once each), and the four cohort steps stay', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const band = page.locator('#next-steps');
    await expect(band.locator('h2')).toHaveText('What Happens Next');
    expect(compact(await band.locator('.lead').textContent())).toBe('For cohort grants, the steps below show target timing for grant-funded pilots.');
    expect(compact(await band.locator('.lead').textContent())).not.toMatch(/platform grant|infrastructure|staged rollout/);
    const mainTxt = compact(await page.locator('main').textContent());
    expect(mainTxt.split('A platform grant supports JobReady’s infrastructure and staged rollout, not cohorts.').length - 1, 'the table cell, once').toBe(1);
    expect(compact(await page.locator('#cta [data-session-agenda]').textContent()).split('For a platform grant, we discuss JobReady’s staged rollout.').length - 1, 'the closing agenda, once').toBe(1);
    expect(await band.locator('[data-fact="PD-04"]').count()).toBe(1);
    expect(compact(await band.locator('[data-fact="PD-04"]').textContent())).toMatch(/Discovery.*Co-Design.*Agreement/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM5 (Gemini): Governments’ "Capacity Designed to Stay in Your System" opens with its scope', () => {
  test('the card text is "Where included: ..." and keeps its list and facts; the other two "What Your Agency Gets" cards are unchanged', async ({ page }) => {
    await open(page, GOVERNMENTS);
    const cards = page.locator('main section:has(h2:text-is("What Your Agency Gets")) li');
    // WP175 (owner decision of 2026-11-28: CMF C8 names the gain creators after the relievers): the gain creator "Access to Work Beyond the Local Market" (doc 04 4.2) follows the three cards
    expect(await cards.locator('.card__title').allTextContents()).toEqual(['Certification Preparation and Placement Support', 'Spending Measured Against Outcomes', 'Capacity Designed to Stay in Your System', 'Access to Work Beyond the Local Market']);
    const card = cards.nth(2);
    expect(compact(await card.locator('.card__text').textContent())).toBe(
      'Where included: curriculum and manuals; CodersTrust-trained facilitators; and blended learning in existing labs that works with limited connectivity, so rural labs can take part.',
    );
    expect(await card.getAttribute('data-fact')).toBe('GV-11 PD-06 PD-07');
    expect(compact(await cards.nth(1).locator('.card__text').textContent())).toBe('A pilot scorecard with cost per completer and per verified outcome, and monthly reports. Spending is reported against the agreed scorecard.'); // WP161-A (A-29)
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM6 (Gemini): Development Partners’ first challenge card no longer repeats the band’s lead', () => {
  test('the card body is "Training often ends before a first job, freelance client or business." (WP114); the other two are unchanged', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    expect(await texts(page, '#problem .gp__a')).toEqual([
      'Training often ends before a first job, freelance client or business.',
      'Computer skills, devices, connectivity and social barriers can keep learners from joining or staying.',
      'Without a baseline and documentary evidence, evaluators have little to check.',
    ]);
    expect(compact(await page.locator('#problem .sh__bluf, #problem .bluf, #problem').first().textContent())).toContain('You can count who enrolled.');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM7 (Gemini): Home’s "Our Approach" is one sentence that keeps the audience', () => {
  // WP63 (cycle-35 review, Grok R1): the audience is "educated, unemployed and underemployed youth" (it was "educated, unemployed youth"), the group ID-01 and the hero name
  const STATEMENT = 'CodersTrust connects training, mentoring and placement support for educated, unemployed and underemployed youth, with monthly reports on progress toward paid work.';

  // WP166-A (marketing review R1-03): Home no longer prints the statement ("Our Approach" repeated the hero lead and the definition), so the gate no longer declares it for Home; the source keeps the one sentence
  test('the statement is the crafted one in the source and the gate (WP175); Home prints it, not the WP166-A-era sentence', async ({ page }) => {
    // WP175 (owner decision Q5 of 2026-11-28: Home carries a crafted statement again; package A renders it, and scripts/check-facts.mjs holds Home pending until then): the crafted statement replaces the one-sentence form (two sentences, each under 50 words), on PD-01 and RC-01
    expect(POSITIONING.home.text).toBe('Funders and governments want young people in paid work, not only trained. CodersTrust takes each learner the whole way, from training and mentoring to placement support, with outcome evidence that includes an independent randomized trial of its own training.');
    expect(POSITIONING.home.facts).toEqual(['PD-01', 'RC-01']);
    expect(POSITIONING.home.text.split(/(?<=\.)\s+/).length).toBeLessThanOrEqual(2);
    expect(POSITIONING.home.text).not.toContain(STATEMENT);
    const gate = readFileSync(new URL('../scripts/check-facts.mjs', import.meta.url), 'utf8');
    const whole = /const POSITION_WHOLE_STATEMENT = \{([\s\S]*?)\n\};/.exec(gate)?.[1] ?? '';
    expect(whole).not.toContain(`'/': '${STATEMENT}'`);
    expect(whole).toContain(`'/': '${POSITIONING.home.text}'`);
    // WP175-Z: Home and Investors are required [POSITION] pages now (pending, POSITION_PENDING_PAGES, until packages A and B rendered their statements); the pending list is gone from the gate
    const required = /const POSITION_PAGES = \[([\s\S]*?)\];/.exec(gate)?.[1] ?? '';
    expect(required).toMatch(/^\s*'\/',$/m);
    expect(required).toContain("'/partner-with-us/investors/',");
    expect(gate).not.toContain('const POSITION_PENDING_PAGES');
    expect(/const POSITION_EMPLOYER_CLOSING = \{([\s\S]*?)\n\};/.exec(gate)?.[1] ?? '').not.toMatch(/^\s*'\/':/m);
    await open(page, HOME);
    // WP175 (package A): Home prints the crafted statement, once, first in C6; the earlier audience sentence and the WP60 sentence stay off the page
    await expect(page.locator('#mechanism .pos__text')).toHaveText(POSITIONING.home.text);
    expect(compact(await page.locator('main').textContent())).not.toContain('For funders who need educated, unemployed youth in paid digital work');
    expect(compact(await page.locator('main').textContent())).not.toContain(STATEMENT);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('GM8 and GM9 (Gemini): the Governments and Foundations learner cards say it once', () => {
  test('Governments: Maria Dewan’s card is the one line "Won logo-design work on Freelancer.com, then gained more clients.", with her name and program and no narrative sentence under it', async ({ page }) => {
    await open(page, GOVERNMENTS);
    const card = page.locator('#learner-voice article.ls');
    await expect(card).toHaveCount(1);
    expect(compact(await card.locator('.ls__outcome').textContent())).toBe('Won logo-design work on Freelancer.com, then gained more clients.');
    await expect(card.locator('.ls__excerpt')).toHaveCount(0);
    expect(await texts(page, '#learner-voice .ls__name b, #learner-voice .ls__name span')).toEqual(['Maria Dewan', 'Her Power']);
    expect(compact(await card.locator('.ls__caveat').textContent())).toBe('Individual story; not typical or promised.');
    expect(compact(await page.locator('main').textContent())).not.toMatch(/She showed her skills by winning a company logo design|began her journey of earning/);
  });

  test('Foundations: Samina’s card is her outcome line alone; "She has completed 90+ projects on Fiverr so far." is gone from the page', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const card = page.locator('#learner-voice article.ls');
    await expect(card).toHaveCount(1);
    expect(compact(await card.locator('.ls__outcome').textContent())).toBe('Completed 90+ projects as a freelance graphic designer on Fiverr.');
    await expect(card.locator('.ls__excerpt')).toHaveCount(0);
    expect(await texts(page, '#learner-voice .ls__name b, #learner-voice .ls__name span')).toEqual(['Samina Tasneem Chowdhury', 'WSDFM']);
    expect(compact(await page.locator('main').textContent())).not.toContain('She has completed 90+ projects on Fiverr so far.');
  });

  test('the other learner cards keep their passage (Local Partners’ Samina sentence, Universities’ Maria sentence, Employers’ quotation)', async ({ page }) => {
    for (const [route, text] of [
      [LOCAL, 'During the training period, she began offering her services as a graphic designer on the freelance marketplace Fiverr.'],
      ['partner-with-us/universities/', 'Maria Dewan was a third-year Biology student when she first came across Her Power, where CodersTrust was a training partner.'],
      [EMPLOYERS, 'A paying job after only two months of Digital Accounting training is a huge accomplishment for me'],
    ] as const) {
      await open(page, route);
      expect(compact(await page.locator('#learner-voice .ls__excerpt').textContent()), route).toContain(text);
    }
  });
});
