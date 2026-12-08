import { expect, test, type Page } from '@playwright/test';

/**
 * WP24a: the Partner with Us hub and the six audience pages. Each test states one behavior; structure is read from the DOM.
 */

/** Trimmed text of every match, read from the DOM. */
async function texts(page: Page, selector: string): Promise<string[]> {
  return page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
}
const idOrder = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('main [id]')).map((e) => e.id));

const AUDIENCE_PAGES = ['development-partners', 'governments', 'foundations', 'universities', 'employers', 'local-partners'];

test.describe('Partner with Us hub', () => {
  const URL = 'partner-with-us/';

  test('route cards follow the menu order (WP27: Investors is the seventh peer route); the university card says "Prepare Students and Graduates for Work"', async ({ page }) => {
    await page.goto(URL);
    const hrefs = await page.locator('#audiences .grid-cards a').evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).getAttribute('href') ?? ''));
    expect(hrefs.map((h) => h.replace(/^.*partner-with-us\//, ''))).toEqual(['development-partners/', 'governments/', 'foundations/', 'universities/', 'employers/', 'local-partners/', 'investors/']);
    await expect(page.locator('#audiences .grid-cards')).toContainText('Prepare Students and Graduates for Work');
  });

  test('a reverse routing line points program seekers to Programs', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#audiences').getByText('Already know the program you need?')).toHaveCount(1);
    expect(await page.locator('#audiences a[href$="/programs/"]').count()).toBeGreaterThanOrEqual(1);
  });

  test('WP30c: the hub states safeguarding once, in Due Diligence in One View (no separate "Protected by Design" band)', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('#protected-by-design')).toHaveCount(0);
    const dd = page.locator('#due-diligence');
    await expect(dd.locator('h2')).toHaveText('Due Diligence in One View');
    await expect(dd).toContainText('Consent, protected records and grievance handling are specified for each program.');
  });

  // WP172 (owner decision 2026-11-27): the published study's figures (+10; it was +10.3)
  test('the trial tile spells the unit out once: "+10" with "percentage points" under it (WP45: no bare "pp")', async ({ page }) => {
    await page.goto(URL);
    const tile = (await texts(page, '#why-partner li'))[0];
    expect(tile).toContain('+10 percentage points');
    expect(tile.match(/percentage points/g) ?? []).toHaveLength(1);
    expect(tile).not.toMatch(/\bpp\b|in percentage points/);
  });

  test('WP30c: the hub has no RACI roles table (an internal-report view); the route cards, the first-cohort steps and two FAQs remain (WP45; WP62: the steps band is headed "From First Conversation to First Cohort")', async ({ page }) => {
    await page.goto(URL);
    await expect(page.locator('.raci')).toHaveCount(0);
    await expect(page.locator('#who-does-what')).toHaveCount(0);
    await expect(page.locator('#how-partnering-works ol > li')).toHaveCount(4);
    await expect(page.locator('#faqs details')).toHaveCount(2);
  });
});

test.describe('audience pages', () => {
  for (const slug of AUDIENCE_PAGES) {
    // WP34 (cycle-11 review): the four cards repeated what the page's own bands state, so the five pages other than Employers show one short item (tests/wp34.spec.ts pins its wording);
    // Employers keeps the compact view of its own offer (tests/wp25s.spec.ts); WP57 (cycle-29 review, GPT-6.1 Sol G7): three rows, its "Independent Evaluation Welcome" row is gone (tests/wp57.spec.ts)
    // WP166-B (marketing review R3-32 and R3): Employers' block is its Contracting Entities card alone (its "Needs Assessment First" and "Progress Evaluation" rows are gone; it was three rows); the five brief bands
    // are headed as the hub's ("Due Diligence in One View"; they were "Confirm Contracting, Safeguarding and Reporting") and link the due-diligence inquiry beside the Governance link (one link before).
    test(`${slug}: the due-diligence block is ${slug === 'employers' ? 'the compact one-card "Due Diligence in One View"' : 'one short item'}`, async ({ page }) => {
      await page.goto(`partner-with-us/${slug}/`);
      const block = page.locator('#due-diligence');
      await expect(block).toHaveCount(1);
      await expect(block.locator('h2')).toHaveText('Due Diligence in One View');
      if (slug === 'employers') {
        expect(await block.locator('li').count()).toBe(1); // WP166-B: it was 3
        await expect(block.locator('li h3')).toHaveText('Contracting Entities');
        await expect(block.getByRole('link', { name: 'Ask About Due Diligence' })).toHaveCount(1);
      } else {
        expect(await block.locator('li').count()).toBe(0);
        await expect(block.locator('a')).toHaveCount(2); // WP166-B: it was 1
        await expect(block.getByRole('link', { name: 'Governance and Accountability' })).toHaveCount(1);
        await expect(block.getByRole('link', { name: 'Ask About Due Diligence' })).toHaveCount(1);
      }
    });

    // WP175 (owner decisions of 2026-11-28: every conversion page follows CMF v3, C1 to C14): the learner story is proof, so packages A and B moved it from above the problem band into C7, after the
    // page's evidence and before C8 (#features); it is still one card, and it is no longer between the hero and the problem band.
    test(`${slug}: one learner story card, in C7 (after the problem band and the evidence, before C8)`, async ({ page }) => {
      await page.goto(`partner-with-us/${slug}/`);
      const ids = await idOrder(page);
      const story = ids.indexOf('learner-voice');
      expect(story, 'learner story exists').toBeGreaterThan(-1);
      expect(ids.filter((id) => id === 'learner-voice'), 'one learner story card').toHaveLength(1);
      expect(story, 'after the problem band').toBeGreaterThan(ids.indexOf('problem'));
      expect(story, 'before the C8 band').toBeLessThan(ids.indexOf('features'));
      expect(await page.locator('#learner-voice').evaluate((el) => el.closest('[data-cmf]')?.getAttribute('data-cmf')), 'inside the C7 wrapper').toBe('C7');
    });
  }

  // WP52 (cycle-27 review, Kimi M2): Development Partners' glance is the three lead tiles (its ">4×" tile became the +10.3 tile's note); Governments and Foundations keep four (tests/wp49.spec.ts, tests/wp52.spec.ts)
  for (const [slug, tiles] of [['development-partners', 3], ['governments', 4], ['foundations', 4]] as const) {
    // WP49 (cycle-24 review): the one secondary tile joins the main group (a "More Results" heading over a single tile is gone), so the glance is one group, each tile tagged with its evidence type (tests/wp49.spec.ts)
    test(`${slug}: Results at a Glance is ${tiles} tiles in one group, each tagged with its evidence type`, async ({ page }) => {
      await page.goto(`partner-with-us/${slug}/`);
      await expect(page.locator('#glance .pg__lead > li')).toHaveCount(tiles);
      const tags = await texts(page, '#glance .evidence-tag');
      // WP35: the WSDFM tile left the glance (its 71% is program records, read beside the trial's 63.1%); every tile carries a tag
      expect(tags.length).toBe(tiles);
      for (const t of tags) expect(['Randomized Trial', 'Surveyed Completers', 'Program Record', 'Contract Scope']).toContain(t);
      await expect(page.locator('#glance .pg__more')).toHaveCount(0);
    });
  }

  test('governments: the 30,000+ tile says "people in the training and curriculum scopes of five government contracts" (WP36), that the total is contract scope and not a count of completers, and where each scope is shown (WP51)', async ({ page }) => {
    await page.goto('partner-with-us/governments/');
    const tile = page.locator('#glance li', { hasText: '30,000+' });
    await expect(tile).toContainText('people in the training and curriculum scopes of five government contracts');
    // WP46 (cycle-22 review): the note said who trained whom, so the 25,125 was not read as CodersTrust's own count; WP48 (cycle-23 review): "The figure is contract scope, not a count of completers. In Her Power, the national program trained 25,125 women; ..."
    // WP51 (cycle-26 review, Kimi m2): the tile kept the first sentence and pointed to the table. WP57 (cycle-29 review, Grok R2 with Gemini GM1): the total visibly includes Her Power's national program, in the note's WP35 wording (tests/wp57.spec.ts)
    await expect(tile).toContainText('The total is contract scope, not a count of completers; it includes Her Power’s national program, which trained 25,125 women (CodersTrust trained 2,400 directly).');
    await expect(tile).not.toContainText('The contracts table below shows each scope.');
    await expect(page.locator('#contracts')).toContainText('The national program trained 25,125 women across 130 sub-districts (upazilas), meeting its target.');
  });

  // WP46 (cycle-22 review): "What a Ministry Sees" (WP24a, WP29) is gone: it restated the reporting cadence the page already gives. Its one detail that stood nowhere else, the follow-up surveys counted from the end of each course, is in the delivery model's card.
  test('governments: the ministry timeline strip is gone; the "Local, Remote and Global Work" card names the follow-up surveys at 3, 6 and 12 months after each course', async ({ page }) => {
    await page.goto('partner-with-us/governments/');
    await expect(page.locator('#ministry-sees')).toHaveCount(0);
    const card = page.locator('#mechanism .model__block', { hasText: 'Local, Remote and Global Work' });
    await expect(card).toHaveCount(1);
    // WP52 (cycle-27 review): the card scopes its reports and surveys ("....")
    await expect(card).toContainText('Placement support, then follow-up surveys at 3, 6 and 12 months after each course.'); // WP155 (Polish 5): was "Placement support into local, remote and global work, with monthly reports to the agency and follow-up surveys ..."; the statement has the reports
  });

  test('governments: the contracts table becomes stacked rows on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('partner-with-us/governments/');
    const sw = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    expect(sw.s).toBeLessThanOrEqual(sw.c);
    const display = await page.locator('#contracts tbody tr').first().evaluate((el) => getComputedStyle(el).display);
    expect(display, 'rows are stacked blocks, not table rows').not.toBe('table-row');
  });

  test('titles, breadcrumbs and eyebrows use "and", not "&"', async ({ page }) => {
    for (const slug of ['development-partners', 'foundations', 'employers']) {
      await page.goto(`partner-with-us/${slug}/`);
      const title = await page.title();
      const heroEyebrow = await page.locator('main .eyebrow').first().innerText();
      const crumbs = await page.locator('.crumbs').innerText();
      expect(`${title} ${heroEyebrow} ${crumbs}`, slug).not.toContain('&');
    }
  });

  test('employers: the closing CTA has one primary button, labelled "Plan Your First Team Program"', async ({ page }) => {
    await page.goto('partner-with-us/employers/');
    await expect(page.locator('#cta a.btn--primary')).toHaveCount(1);
    await expect(page.locator('#cta a.btn--primary')).toContainText('Plan Your First Team Program');
  });

  test('WP30c: the audience pages carry no In Short summary and no comparison table (WP34: the table is on Home only)', async ({ page }) => {
    for (const slug of AUDIENCE_PAGES) {
      await page.goto(`partner-with-us/${slug}/`);
      await expect(page.locator('#in-short'), `${slug}: In Short`).toHaveCount(0);
      await expect(page.locator('#compare'), `${slug}: comparison`).toHaveCount(0);
      await expect(page.locator('#for-not-for'), `${slug}: fit check`).toHaveCount(0);
    }
  });

  test('foundations: one funding name, "YouthWIDE Cohort Grants"', async ({ page }) => {
    await page.goto('partner-with-us/foundations/');
    const text = await page.locator('main').innerText();
    expect(text).toContain('YouthWIDE Cohort Grants');
    expect(text).not.toMatch(/Fund YouthWIDE Cohorts|Choose a Cohort Starting Point/);
  });

  // WP175 (owner decision of 2026-11-28: CMF v3 in order; Q3 (a): the trial leads C7): the National University band is C7, directly after the trial band; it no longer comes before the challenge (WP24a)
  test('universities: the National University scale band follows the trial band in C7, after the challenge', async ({ page }) => {
    await page.goto('partner-with-us/universities/');
    const ids = await idOrder(page);
    expect(ids.indexOf('offer-evidence'), 'NU band').toBeGreaterThan(-1);
    expect(ids.indexOf('offer-evidence')).toBeGreaterThan(ids.indexOf('problem'));
    expect(ids.indexOf('offer-evidence')).toBeGreaterThan(ids.indexOf('proof-band'));
    // WP38 (cycle-15 review): the heading names the partnership; the sentence under it still says the figures are National University's, not learners trained by CodersTrust
    // WP166-B (marketing review R3-13): the heading states the claim (it was "The National University Partnership"); the sentence is the note under the two cards (it was the lead, .sh__lead).
    await expect(page.locator('#offer-evidence h2')).toHaveText('Official Training Partner of the World’s Second-Largest University by Enrollment');
    await expect(page.locator('#offer-evidence .pe__note')).toContainText('These cards describe the learners being onboarded and National University’s size, not learners trained by CodersTrust.'); // WP136: the band has two cards now, so the lead says "These cards" (WP132 had "The first two cards") (was "...; they are not learners trained by CodersTrust")
  });
});
