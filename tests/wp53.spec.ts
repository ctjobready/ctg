import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { titleCase } from '../src/lib/titleCase.mjs';
import { fact } from '../src/data/facts';
import { DESKTOP, MOBILE, open } from './support/browser';
import { listPages } from './support/pages';

/**
 * WP53 behaviors (the owner decisions of 16 October 2026 and the WP52 follow-ups): Home's carousel is four slides (the reach and programs slides are gone, the two survey slides are one); JobReady is
 * "CodersTrust's digital learning and earning platform" wherever the site defines it; the legal status of the two entities is a registered fact (ID-12) and the Governance checklist is built from it; the four
 * policies are not named as existing documents (the checklist and the cards speak of arrangements agreed in co-design); the YouthWIDE Bangladesh band no longer says "Reference"; the YouthWIDE and
 * JobReady@Campus option bands have the eyebrow "Options"; the Local Partners facilitators card scopes its promise; the Development Partners "Where They Work" card says "local, remote and global work" once.
 * Retrospective coverage (the owner exempted this project from test-first work); each test states one observable behavior of the built site (run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp53.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const sitePages = () => listPages().map((p) => ({ route: p.route, html: readFileSync(p.file, 'utf8') }));
/** The routes of the built pages (the head included: meta descriptions and JSON-LD) that contain any of these patterns. */
const pagesMatching = (...needles: RegExp[]) => sitePages().filter((p) => needles.some((n) => n.test(p.html))).map((p) => p.route);
const slide = (page: Page, n: number) => page.locator('[data-hs-slide]').nth(n - 1); // WP166-A (R1-11): direct positions; TITLES below is in the new carousel order

const HOME = '';
const GOVERNANCE = 'about/governance/';
const HUB = 'partner-with-us/';
const INVEST = 'partner-with-us/investors/';
const PLATFORM = 'our-model/jobready-platform/';
const MODEL = 'our-model/';
const YOUTHWIDE = 'programs/youthwide/';
const CAMPUS = 'programs/jobready-campus/';
const LOCAL = 'partner-with-us/local-partners/';
const DP = 'partner-with-us/development-partners/';

// WP166-A (marketing review R1-11, owner approval of 21 November 2026): the outcomes first, strongest first; the government contracts close the carousel
const TITLES = [
  'Women Offered a Place Earned an Estimated 38% More per Month',
  'Surveyed Completers Report Higher Income',
  'Results by Program',
  'Five Government Contracts and a National University Partnership',
];
// WP54 (cycle-28 reviews, Claude S23 and GLM L1): the line leads with its base, in the words of OC-05's own text (it was "58.8% of the 170 surveyed new earners (completers who first earned during or after training) had started earning ...")
const TIMING = 'Of the 222 surveyed completers who first earned during or after training, 55.9% had started earning by six months after finishing the course.';

test.describe('Home: the carousel is four slides (item 1)', () => {
  test.use({ viewport: DESKTOP });

  // WP166-A (marketing review R1-11): the band is headed "Results You Can Check" (it was the one-word label "Results"), since each slide links its evidence
  test('four slides in the owner’s order, labelled "n of 4", with four dots; the band is headed "Results You Can Check" and has no framing sentence', async ({ page }) => {
    await open(page, HOME);
    await expect(page.locator('#results-h')).toHaveText('Results You Can Check');
    expect('Results You Can Check').toBe(titleCase('Results You Can Check'));
    await expect(page.locator('#results')).toHaveAttribute('aria-labelledby', 'results-h');
    await expect(page.locator('.hs__intro')).toHaveCount(0);
    await expect(page.locator('[data-hs-slide]')).toHaveCount(4);
    expect(await texts(page, '#results [data-hs-slide] h3')).toEqual(TITLES);
    for (const [i, t] of TITLES.entries()) {
      await expect(slide(page, i + 1)).toHaveAttribute('aria-label', `${i + 1} of 4: ${t}`);
      await expect(page.locator('[data-hs-dot]').nth(i)).toHaveAttribute('aria-label', `Show slide ${i + 1} of 4: ${t}`);
    }
    await expect(page.locator('[data-hs-dot]')).toHaveCount(4);
    expect(await texts(page, '[data-hs-slide] .hs__eyebrow')).toEqual(['Randomized Trial of CodersTrust’s WSDFM Program', 'Impact Survey 2026', 'Program Records', 'Government and University Partners']);
  });

  test('the next control wraps from slide 4 to slide 1 (and the previous control from 1 to 4)', async ({ page }) => {
    await open(page, HOME);
    const active = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-hs-slide]')).findIndex((s) => s.classList.contains('is-active')));
    await page.locator('[data-hs-dot]').nth(3).click();
    await expect.poll(active).toBe(3);
    await page.locator('[data-hs-next]').click();
    await expect.poll(active).toBe(0);
    await page.locator('[data-hs-prev]').click();
    await expect.poll(active).toBe(3);
  });

  test('the reach slide and the programs slide are gone, and so is the programs grid; the Programs menu still links every program', async ({ page }) => {
    await open(page, HOME);
    const region = compact(await page.locator('#results').evaluate((el) => el.textContent ?? ''));
    for (const gone of ['Programs in 15 Countries and Territories', 'Programs in 16 Countries and Territories', 'Programs in 17 Countries and Territories', 'Reach at Scale', 'Explore Global Reach', 'Find Your Program', 'Our Programs', 'Explore Programs', 'Most Surveyed New Earners Were Earning', 'See When Completers First Earn']) {
      expect(region, gone).not.toContain(gone);
    }
    await expect(page.locator('.hs__programs, .hs__program')).toHaveCount(0);
    await expect(page.locator('#results a[href$="programs/youthwide/"]')).toHaveCount(0);
    const menu = await page.locator('#mega-programs a.mega__link').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
    for (const p of ['programs/youthwide/', 'programs/jobready-campus/', 'programs/jobready-work/', 'programs/superkids/', 'programs/nu-postgraduate-diploma/']) {
      expect(menu.some((h) => h.endsWith(p)), p).toBe(true);
    }
  });

  test('the reach figure stays in the hero’s "Proof at a Glance" strip, stated once (SC-16: 130,000+ learners, 16 countries and territories)', async ({ page }) => {
    await open(page, HOME);
    const card = page.locator('.hh__card[data-fact="SC-16"]');
    await expect(card).toContainText('130,000+');
    await expect(card).toContainText('16 countries and territories');
    expect(count(compact(await page.locator('main').textContent()), '130,000+'), 'the 130,000+ is stated once on Home').toBe(1);
    // WP55 (owner decisions 2026-10-17/18): SC-03 is on Home once, as the "CodersTrust Around the World" strip's Bangladesh tile ("Most delivery has been in Bangladesh"); the carousel never carries it
    // WP175 (owner decision Q2 (a) of 2026-11-28): the track record's one-line origin is back; it names SC-03's regions, not its count, so the count is still the hero card's alone
    await expect(page.locator('#results [data-fact~="SC-03"]')).toHaveCount(0);
    await expect(page.locator('main [data-fact~="SC-03"]')).toHaveCount(2);
    await expect(page.locator('#guide p.guide__from[data-fact="ID-02 SC-03"]')).not.toContainText('16');
    expect(count(compact(await page.locator('main').textContent()), '16 countries and territories'), 'the count is stated once on Home').toBe(1);
    await expect(page.locator('main [data-world-strip] [data-tile="bangladesh"][data-fact~="SC-03"]')).toHaveCount(1);
  });

  test('the survey slide: the income heading, the eyebrow, the $245 tile and the evidence link are unchanged; the timing is ONE body line from OC-05 leading with its base, stated once', async ({ page }) => {
    await open(page, HOME);
    const s = slide(page, 2); // WP166-A: the survey slide is the second
    await expect(s.locator('.hs__eyebrow')).toHaveText('Impact Survey 2026');
    await expect(s.locator('h3')).toHaveText('Surveyed Completers Report Higher Income');
    expect(await s.locator('h3').getAttribute('data-fact')).toBe('OC-03');
    // the line is the owner’s sentence, built from the register (WP54: the count and base from OC-05's text, the value from its stat, the closing clause from its label)
    await expect(s.locator('.hs__lead')).toHaveCount(1);
    expect(compact(await s.locator('.hs__lead').textContent())).toBe(TIMING);
    const oc05 = fact('OC-05');
    const stat = oc05.stat!;
    expect(oc05.text.startsWith('Among the 222 surveyed completers who first earned during or after training: ')).toBe(true);
    expect(TIMING).toBe(`Of the 222 surveyed completers who first earned during or after training, ${stat.value} ${stat.label.replace(/^of the 222 surveyed new earners /, '').replace(/ \(December 2026 survey\)$/, '')}.`);
    expect(await s.locator('.hs__lead').getAttribute('data-fact')).toBe('OC-05');
    // one tile: the income result, with its before-training comparison
    await expect(s.locator('.hs__stat')).toHaveCount(1);
    expect(await s.locator('.hs__stat').getAttribute('data-fact')).toBe('OC-03');
    const tile = compact(await s.locator('.hs__stat').textContent());
    expect(tile).toContain('$245');
    expect(tile).toContain('median monthly income among surveyed completers; the median before training was $82.'); // 261206C: $82 (it was $98)
    // the evidence link
    const link = s.locator('.hs__actions a');
    await expect(link).toHaveCount(1);
    expect(compact(await link.textContent())).toBe('Read the Impact Survey 2026');
    expect(await link.getAttribute('href')).toMatch(/\/impact\/outcomes-2026\/$/);
    // the figure is stated once in the carousel, and the 78.2% stays the hero’s
    expect(count(compact(await page.locator('#results').evaluate((el) => el.textContent ?? '')), '55.9%'), 'the 55.9% is stated once in the carousel').toBe(1);
    expect(compact(await s.textContent())).not.toContain('78.2');
  });

  for (const vp of [DESKTOP, MOBILE]) {
    test(`at ${vp.width}px every slide fits the carousel’s height, leaves at most 48 px unused below its content, and nothing scrolls sideways`, async ({ page }) => {
      await page.setViewportSize(vp);
      await open(page, HOME);
      const track = await page.locator('[data-hs-track]').evaluate((e) => Math.round((e as HTMLElement).clientHeight));
      const heights = await page.locator('[data-hs-slide]').evaluateAll((els) => els.map((e) => Math.round((e as HTMLElement).scrollHeight)));
      expect(heights).toHaveLength(4);
      for (const [i, h] of heights.entries()) expect(h, `slide ${i + 1} fits its track`).toBeLessThanOrEqual(track + 1);
      const gaps = await page.evaluate(async () => {
        const out: number[] = [];
        const dots = Array.from(document.querySelectorAll('[data-hs-dot]')) as HTMLElement[];
        for (const dot of dots) {
          dot.click();
          await new Promise((r) => setTimeout(r, 450));
          const active = document.querySelector('[data-hs-slide].is-active')!;
          const controls = document.querySelector('[data-hs-bar]')!;
          const parts = Array.from(active.querySelectorAll('.hs__copy, .hs__visual')).filter((el) => el.getBoundingClientRect().height > 0);
          out.push(Math.round(controls.getBoundingClientRect().top - Math.max(...parts.map((el) => el.getBoundingClientRect().bottom))));
        }
        return out;
      });
      expect(gaps).toHaveLength(4);
      for (const [i, g] of gaps.entries()) expect(g, `slide ${i + 1}: unused space under the content`).toBeLessThanOrEqual(48);
      expect(await noOverflow(page)).toBe(true);
    });
  }
});

test.describe('JobReady is "CodersTrust’s digital learning and earning platform" wherever the site defines it (item 2)', () => {
  const DEFINITION = 'CodersTrust’s digital learning and earning platform';

  // WP163 (owner answers of 3 November 2026): IN-04 keeps the definition and lists its capabilities with no rollout status (it said "..., being built as an AI-native platform ... Modules are rolling out in stages. Live today: ... In pre-launch: ...").
  test('IN-04 opens with the definition and lists the capabilities; no built page, meta description or JSON-LD says "education and employment platform"', async () => {
    expect(fact('IN-04').text.startsWith(`JobReady is ${DEFINITION}, an AI-native platform designed to`)).toBe(true);
    expect(fact('IN-04').text).toContain('Its capabilities include an AI Tutor,');
    expect(fact('IN-04').text).not.toMatch(/rolling out in stages|Live today|In pre-launch/);
    expect(pagesMatching(/education and employment platform/i)).toEqual([]);
  });

  test('Home’s role router reads "Back JobReady, CodersTrust’s digital learning and earning platform" (WP166-A; WP109 had the fragment "Back JobReady’s staged rollout"); the partner hub carries the definition on the investor card', async ({ page }) => {
    await open(page, HOME);
    expect(compact(await page.locator('#router a.cat[href$="partner-with-us/investors/"] .cat__text').textContent())).toBe('Back JobReady, CodersTrust’s digital learning and earning platform'); // WP166-A (marketing review R1-04): Home defines JobReady where it first names it (it was "Back JobReady’s staged rollout")
    await open(page, HUB);
    // WP166-B (marketing review R3-19): the card names the asset, "Invest in the JobReady Platform", over "For impact investors: back the staged rollout of CodersTrust’s digital learning and earning platform."
    // (it was "Back JobReady’s Staged Rollout" over "For impact investors: JobReady, CodersTrust’s digital learning and earning platform."); the definition is still on the card.
    expect(compact(await page.locator('main a.cat[href$="partner-with-us/investors/"] .cat__text').first().textContent())).toBe(`For impact investors: back the staged rollout of ${DEFINITION}.`);
    await expect(page.locator('main a.cat[href$="partner-with-us/investors/"] .cat__title').first()).toHaveText('Invest in the JobReady Platform');
  });

  // WP163 (owner answers of 3 November 2026): the definition band says "JobReady is CodersTrust’s digital learning and earning platform for emerging markets." (no "is building"), and the hero's second sentence
  // says what JobReady offers (no live / pre-launch status).
  // WP166-B (marketing review R3-09, owner approval of 21 November 2026): the hero opens with the definition, "JobReady is CodersTrust’s digital learning and earning platform for emerging markets. Back its staged rollout."
  // (it was "Back JobReady’s staged rollout, ..." with "JobReady offers an AI Tutor, ..." after it), so the definition band is ID-01 alone and the sentence is said once on the page. The hero's feature list is gone ("What JobReady
  // Does" below lists the capabilities), and the assertion on it with it.
  test('Investors: the hero says it, once on the page, and keeps the staged rollout', async ({ page }) => {
    await open(page, INVEST);
    const DEF = 'JobReady is CodersTrust’s digital learning and earning platform for emerging markets.';
    const hero = compact(await page.locator('#hero').textContent());
    expect(hero).toContain(`${DEF} Back its staged rollout.`);
    expect(await texts(page, '#definition .def__text')).not.toContain(DEF);
    expect(compact(await page.locator('main').textContent()).split(DEF).length - 1).toBe(1);
    expect(hero).not.toContain('JobReady offers an AI Tutor');
  });

  test('the JobReady Platform page: the lead and the meta description say it; the Our Model card says it', async ({ page }) => {
    await open(page, PLATFORM);
    // WP163 (owner answers of 3 November 2026): the lead, the meta description and the Our Model card name what the platform offers instead of a rollout status.
    expect(compact(await page.locator('main').textContent())).toContain('JobReady is CodersTrust’s digital learning and earning platform, from an AI Tutor to work marketplaces.');
    const description = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    expect(description).toBe('JobReady is CodersTrust’s digital learning and earning platform: an AI Tutor, adaptive learning paths, an AI career coach and work marketplaces.');
    expect(description.length).toBeLessThanOrEqual(155);
    await open(page, MODEL);
    expect(compact(await page.locator('main').textContent())).toContain('The digital learning and earning platform, from the AI Tutor to the work marketplaces.');
  });
});

test.describe('The legal status of the two entities is a registered fact and the Governance checklist is built from it (items 3 and 4)', () => {
  test('ID-12 is a verified identity fact in the owner’s words', async () => {
    const f = fact('ID-12');
    expect(f.group).toBe('identity');
    expect(f.status).toBe('V');
    expect(f.text).toBe('CT USA, Inc. is a for-profit company incorporated in New York. CodersTrust Bangladesh Ltd. is incorporated in Bangladesh.'); // WP157 (owner decision 2026-11-02): "a for-profit company"
    expect(f.sourceIds).toEqual(['OWNERHQ']);
  });

  test('"What We Confirm with You in Co-Design": the lead and three lines; the first is "Legal status:" plus ID-12, once on the page', async ({ page }) => {
    await open(page, GOVERNANCE);
    await expect(page.locator('#check-h')).toHaveText('What We Confirm with You in Co-Design');
    expect(compact(await page.locator('#checklist .gov-check > p').first().textContent())).toBe('Tell us which documents you need and by when.');
    expect(await texts(page, '#checklist .gov-check__list li')).toEqual([
      'Legal status: CT USA, Inc. is a for-profit company incorporated in New York. CodersTrust Bangladesh Ltd. is incorporated in Bangladesh.',
      'Audited accounts, on request.',
      'Safeguarding, anti-fraud, data-protection and sanctions-screening arrangements, agreed for each program in co-design.',
    ]);
    await expect(page.locator('#checklist .gov-check__list li').first().locator('[data-fact="ID-12"]')).toHaveCount(1);
    await expect(page.locator('main [data-fact="ID-12"]')).toHaveCount(1);
    expect(compact(await page.locator('main').textContent())).toContain(fact('ID-12').text);
  });

  test('no page names the four policies as policies; the Governance hero, the contracting panel and the meta description speak of arrangements', async ({ page }) => {
    expect(pagesMatching(/(?:safeguarding|anti-fraud|data-protection|sanctions-screening)[ -]polic(?:y|ies)/i)).toEqual([]);
    expect(fact('PD-13').text).not.toMatch(/polic(?:y|ies)/i);
    await open(page, GOVERNANCE);
    const hero = compact(await page.locator('#hero').textContent());
    expect(hero).toContain('Two contracting entities, named leadership, safeguarding agreed before enrollment, an independent randomized trial and audited accounts on request. What is specific to your program is confirmed with you in co-design.'); // WP155 (Polish 6): was "... Legal status and due-diligence arrangements for a specific program are confirmed ..."
    expect(hero).not.toMatch(/polic(?:y|ies)|due-diligence documents/i);
    const card = page.locator('#contracting .cp__item', { has: page.locator('.cp__title', { hasText: 'Due-Diligence Checklist' }) });
    expect(compact(await card.locator('.cp__text').textContent())).toBe('The items we confirm with you in co-design, from legal status to sanctions-screening arrangements.');
    const description = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    expect(description).toContain('arrangements');
    expect(description).not.toMatch(/polic(?:y|ies)/i);
    expect(compact(await page.locator('#contracting').textContent())).not.toMatch(/polic(?:y|ies)/i);
  });

  test('the hub’s Due Diligence in One View makes no claim that policy documents exist', async ({ page }) => {
    await open(page, HUB);
    const view = compact(await page.locator('#due-diligence').textContent());
    expect(view).not.toMatch(/polic(?:y|ies)/i);
    expect(view).toContain('Safeguarding Agreed per Program');
  });

  for (const vp of [DESKTOP, MOBILE]) {
    test(`at ${vp.width}px the checklist items are readable boxes and the page does not scroll sideways`, async ({ page }) => {
      await page.setViewportSize(vp);
      await open(page, GOVERNANCE);
      const boxes = await page.locator('#checklist .gov-check__list li').evaluateAll((els) =>
        els.map((e) => {
          const li = e.getBoundingClientRect();
          const text = e.querySelector('span')!.getBoundingClientRect();
          return { top: Math.round(text.top - li.top), bottom: Math.round(li.bottom - text.bottom), inside: text.right <= li.right + 0.5 };
        }),
      );
      expect(boxes).toHaveLength(3);
      for (const b of boxes) {
        expect(b.inside).toBe(true);
        expect(b.top, 'space above the text').toBeGreaterThanOrEqual(8);
        expect(b.bottom, 'space below the text').toBeGreaterThanOrEqual(8);
      }
      expect(await noOverflow(page)).toBe(true);
    });
  }
});

test.describe('The WP52 follow-ups (items 6 to 9)', () => {
  // WP166-B (marketing review R2-11, owner approval of 21 November 2026): the band is headed with its benefit, "Designed for the Digital Labs and Colleges Governments Already Have" (it was "Delivery Base in Bangladesh and the 2030 Aim").
  test('YouthWIDE: the governments band is headed "Designed for the Digital Labs and Colleges Governments Already Have" (Title Case; WP166-B; WP99 had "Delivery Base in Bangladesh and the 2030 Aim"); "Reference Country" is on no built page', async ({ page }) => {
    await open(page, YOUTHWIDE);
    const heading = page.locator('section#governments').getByRole('heading', { level: 2 });
    const H = 'Designed for the Digital Labs and Colleges Governments Already Have';
    await expect(heading).toHaveText(H);
    expect(H).toBe(titleCase(H));
    expect(pagesMatching(/Reference Country/i)).toEqual([]);
  });

  test('YouthWIDE and JobReady@Campus: the options band has the eyebrow "Options" over a heading that says "Start"; no section header has the eyebrow "Start" above a heading that says "Start"', async ({ page }) => {
    for (const [route, title] of [
      [YOUTHWIDE, 'Three Ways to Start, Sized to Your Goals'],
      [CAMPUS, 'Two Ways to Start a Campus Program'],
    ] as const) {
      await open(page, route);
      expect(compact(await page.locator('#offer .sh .eyebrow').textContent()), route).toBe('Options');
      await expect(page.locator('#offer h2'), route).toHaveText(title);
    }
    for (const route of [YOUTHWIDE, CAMPUS, 'programs/superkids/', 'programs/jobready-work/']) {
      await open(page, route);
      const echoes = await page.locator('.sh').evaluateAll((els) =>
        els.filter((e) => (e.querySelector('.eyebrow')?.textContent ?? '').trim() === 'Start' && /\bStart\b/.test(e.querySelector('h2')?.textContent ?? '')).map((e) => e.querySelector('h2')?.textContent ?? ''),
      );
      expect(echoes, route).toEqual([]);
    }
  });

  test('Local Partners: "Put Your Trainers Through Our Training" scopes its promise to the program scope', async ({ page }) => {
    await open(page, LOCAL);
    const card = page.locator('#offer .card, #offer article, #offer li', { has: page.locator('text=Put Your Trainers Through Our Training') }).first();
    expect(compact(await card.textContent())).toContain('Your trainers join CodersTrust’s Training of Trainers, so delivery capacity can stay in your community where the program includes it.'); // WP148: the card was "Supply Certified Facilitators" ("Put trainers through certified facilitator training so ...")
    expect(compact(await page.locator('main').textContent())).not.toContain('so delivery capacity stays in your community');
  });

  test('Development Partners: the "Where They Work" card says "local, remote and global work" once, in its title', async ({ page }) => {
    await open(page, DP);
    const card = page.locator('#mechanism li', { has: page.locator('.model__title', { hasText: 'Local, Remote and Global Work' }) });
    await expect(card.locator('.model__title')).toHaveText('Local, Remote and Global Work');
    expect(compact(await card.locator('.model__text').textContent())).toBe('Placement support, then outcome tracking for 12 months after each course.');
    expect(count(compact(await card.textContent()).toLowerCase(), 'local, remote and global work')).toBe(1);
  });
});
