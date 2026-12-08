import { expect, test, type Page } from '@playwright/test';
import { titleCase } from '../src/lib/titleCase.mjs';
import { DESKTOP, MOBILE, open } from './support/browser';

/**
 * WP35 behaviors (cycle-12 whole-site review): the Impact overview is lighter, the survey is stated as what completers report (no multiplier, no "+30.2 percentage points", no "Difference" row on the audience pages),
 * the trial and survey are shown once per page (Home's evidence band and the proof bands of Development Partners, Governments and Foundations no longer restate them), the WSDFM tile leaves Home's third
 * slide and the audience pages' Results at a Glance, the Partner with Us hub chooses a route instead of opening an email, the evaluator (BIGD) is spelled out where a page first names it, and the smaller
 * wording fixes. Retrospective coverage (the owner exempted this project from test-first work); each test states one observable behavior of the built site (run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp35.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const hrefs = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
/** The ids of main's bands in page order (nested sections, such as the funding-route comparison inside Foundations' mechanism band, are not bands). */
const bandIds = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('main .band[id]')).map((s) => s.id));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const THREE = ['development-partners', 'governments', 'foundations'];
const SPELLED = 'BRAC Institute of Governance and Development (BIGD)';

test.describe('Impact overview: Results at a Glance and the jump list', () => {
  test('the trial group is one tile, the employment result for women offered a place (RC-02), linked to the Independent Evaluation page', async ({ page }) => {
    await open(page, 'impact/');
    const group = page.locator('#glance .glance__group', { has: page.getByRole('heading', { level: 3, name: 'Trial Results, CodersTrust’s WSDFM Program' }) });
    await expect(group.locator('li')).toHaveCount(1);
    const tile = group.locator('li a');
    expect(await tile.getAttribute('data-fact')).toBe('RC-02 RC-06a'); // WP166-C (R4-04): the tile's note is RC-06a's benchmark ("More than four times the 2.3-point average …"), as on Development Partners
    await expect(tile).toContainText('+10 percentage points'); // WP172 (owner decision 2026-11-27): the published study's figures (it was +10.3)
    await expect(tile).toContainText('more employment for women offered a place (randomized trial of CodersTrust’s WSDFM program)');
    await expect(tile.locator('[data-evidence="Randomized Trial"]')).toHaveCount(1);
    expect(await tile.getAttribute('href')).toMatch(/\/impact\/independent-evaluation\/$/);
    expect(compact(await page.locator('#glance').textContent())).not.toMatch(/\+38%|\+50%|\+41%|\+54%|>4×|in percentage points/);
  });

  // WP172 (owner decision 2026-11-27): the published study's figures (+38% and +50%; it was the 2022 report's +41% and +54%)
  test('the income results (+38%, +50%) and the comparison with nine trials (>4×) are on the Independent Evaluation page the tile links', async ({ page }) => {
    await open(page, 'impact/independent-evaluation/');
    const text = await mainText(page);
    expect(text).toContain('estimated 38% higher');
    expect(text).toContain('income was 50% higher');
    expect(text).toContain('Over Four Times the Average of Nine Training Trials');
  });

  test('the "Go Deeper" band is gone (it repeated On This Page and the menu); the jump list names the bands that remain; the seven goals keep the owner’s wording', async ({ page }) => {
    await open(page, 'impact/');
    await expect(page.locator('#explore')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('Go Deeper');
    // WP42 (cycle-19 review): the goals entry is the full heading ("Seven Global Goals, Three at the Core"), which says which goals are the focus
    // WP57 (cycle-29 review, Kimi K3, item K1): the closing band is the last entry (tests/wp57.spec.ts)
    expect(await texts(page, 'nav[aria-label="On this page"] a')).toEqual(['Results at a Glance', 'Five Programs Across Kosovo, Albania and Bangladesh', 'Four Kinds of Evidence, Strongest First', 'Where We Are Heading', 'Seven Global Goals, Three at the Core', 'Talk to Us About a First Cohort']); // WP166-C (R4-13): the closing heading of the other Impact pages
    expect(compact(await page.locator('#sdg').textContent())).toContain('CodersTrust’s training-to-employment model aligns with seven SDGs. At its core are SDG 4 (Quality Education), SDG 5 (Gender Equality) and SDG 8 (Decent Work and Economic Growth)');
    // the band order keeps its rhythm: no two dark bands in a row
    const dark = await page.evaluate(() => Array.from(document.querySelectorAll('main .band')).map((b) => /band--(klein|deep-ink)/.test(b.className)));
    for (let i = 1; i < dark.length; i++) expect(dark[i] && dark[i - 1], `band ${i}`).toBe(false);
  });

  test('the survey group is headed for surveyed completers (country scope pending the owner)', async ({ page }) => {
    await open(page, 'impact/');
    await expect(page.getByRole('heading', { level: 3, name: 'Survey Results, Among Surveyed Completers' })).toHaveCount(1);
  });

  test('Home’s survey proof card caption is OC-01’s label, and the three proof figures start level at tablet widths too', async ({ page }) => {
    await open(page, '');
    const card = page.locator('.hh__card[data-fact="OC-01"]');
    await expect(card.locator('.hh__eyebrow')).toHaveText('Impact Survey 2026');
    await expect(card.locator('.stat__label')).toHaveText('employed, up from 49.2% before training, among surveyed completers at the December 2026 survey');
    for (const width of [390, 768, 820, 900, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const tops = await page.locator('.hh__card').evaluateAll((cards) => cards.map((c) => Math.round((c.querySelector('.hh__figvalue, .stat__value') as HTMLElement).getBoundingClientRect().top - c.getBoundingClientRect().top)));
      expect(new Set(tops).size, `the three figures sit at the same height in their cards at ${width}px: ${tops.join(', ')}`).toBe(1);
    }
  });

  // WP51 (cycle-26 review, Kimi m2): Governments' tile keeps the register note's first sentence and points to its contracts table, which states Her Power's two figures; Impact keeps the whole note (tests/wp51.spec.ts)
  test('the 30,000+ note says the total is contract scope, not a count of completers; Impact prints the register note with Her Power’s 25,125 women, Governments says the total includes Her Power’s national program', async ({ page }) => {
    // WP46 (cycle-22 review): "... national program, which trained 25,125 women; CodersTrust trained 2,500 women directly." (the 25,125 is not CodersTrust's own count); WP48 (cycle-23 review): two plain sentences, as below
    // WP57 (cycle-29 review, Grok R2 with Gemini GM1): the Governments tile prints the note's WP35 wording, which names Her Power's national program (25,125 women trained; CodersTrust trained 2,500 directly)
    const GOV_NOTE = 'The total is contract scope, not a count of completers; it includes Her Power’s national program, which trained 25,125 women (CodersTrust trained 2,400 directly).';
    await open(page, 'impact/');
    // WP166-C (R4-17, owner approval of 21 November 2026, item 5): Impact prints the note's first sentence, as Governments does; the overlap sentence stays on Governments' contracts band and Investors
    await expect(page.locator('#glance a[data-fact~="GV-12"] .glance__note')).toHaveText(GOV_NOTE);
    await open(page, 'partner-with-us/governments/');
    await expect(page.locator('#glance li', { hasText: '30,000+' }).locator('.pg__note')).toHaveText(GOV_NOTE);
    expect(await mainText(page)).not.toMatch(/delivered-training total|Includes Her Power’s 25,125 women/);
  });
});

test.describe('survey figures say what completers report, not an effect', () => {
  const PAGES = ['impact/', 'partner-with-us/', 'partner-with-us/development-partners/', 'partner-with-us/governments/', 'partner-with-us/foundations/', 'partner-with-us/universities/', 'partner-with-us/local-partners/', 'our-model/talentleap/'];
  for (const route of PAGES) {
    test(`${route}: no "+29.1 percentage points", no "2.5×" and no "Difference" row on a survey chart`, async ({ page }) => {
      await open(page, route);
      expect(await mainText(page)).not.toMatch(/\+30\.2|2\.5×|percentage-point change/);
      await expect(page.locator('.ba__data th', { hasText: 'Difference' })).toHaveCount(0);
      await expect(page.locator('.ba-delta')).toHaveCount(0);
    });
  }

  test('the survey employment tile reads "Up from 49.2% before training." on Impact and on the hub', async ({ page }) => {
    await open(page, 'impact/');
    await expect(page.locator('#glance a[data-fact~="OC-01"] .glance__note')).toHaveText('Up from 49.2% before training.');
    await open(page, 'partner-with-us/');
    await expect(page.locator('#why-partner li[data-fact="OC-01"] .wp__note')).toHaveText('Up from 49.2% before training.');
  });

  // WP38 (cycle-15 review): Universities' evidence band was two lines; the median income and the chart left it, and the survey line kept the two-readings form ("was 77.9% ... up from 47.4% before training").
  // WP43 (cycle-20 review): that strip is gone (the first band's linked strip points to the Impact Survey 2026 page), so Universities states no survey reading; it still has no "rose", no multiplier, no chart and no median income
  // WP175 (owner decision Q3 (a) of 2026-11-28: every C7 opens with the trial lead): the compact trial band (#proof-band) states the survey in its one sentence ("... was 78.2% at the October 2026 survey, against 48.0%
  // before training"), once; still no "rose", no multiplier, no chart and no median income
  test('Universities states the survey in one sentence (the compact trial band), and has no "rose", no multiplier, no chart and no median income', async ({ page }) => {
    await open(page, 'partner-with-us/universities/');
    await expect(page.locator('#proof-band')).toHaveCount(1);
    expect((await mainText(page)).split('employment was 78.3% at the December 2026 survey, against 49.2% before training').length - 1).toBe(1);
    expect(await mainText(page)).not.toMatch(/rose from|2\.5×|median monthly income/);
    await expect(page.locator('main .ba__data, main .ev')).toHaveCount(0);
  });

  test('the Impact Survey 2026 page keeps its own descriptive "Change" chip: it is the survey’s data page and says the survey does not show cause', async ({ page }) => {
    await open(page, 'impact/outcomes-2026/');
    await expect(page.locator('.ba__data th', { hasText: 'Change' })).toHaveCount(1);
    const text = await mainText(page);
    expect(text).toContain('+29.1 percentage points');
    expect(text).toContain('does not show that training caused the change');
    expect(text).not.toMatch(/LimeSurvey|112268/);
  });
});

test.describe('the trial and the survey are shown once per page', () => {
  // WP48 (cycle-23 review): the evidence band (the paid-work pathways and the 72.3% tile) is gone from Home; the trial-results and survey links close the "Proof in Practice" link row (tests/wp48.spec.ts)
  test('Home: the trial is shown once (no plain-language sentence, no trial block outside the hero card and the first slide); a text link to the trial results and one to the survey close the Proof in Practice row', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('#proof-band')).toHaveCount(0);
    await expect(page.locator('[data-plain-line]')).toHaveCount(0);
    expect(await texts(page, '#cases .csc__more a')).toEqual(['See All Case Studies', 'Read the Trial Results', 'Impact Survey 2026']);
    expect((await hrefs(page, '#cases .csc__more a')).map((h) => h.replace(/^.*\/ctg\//, ''))).toEqual(['impact/case-studies/', 'impact/independent-evaluation/', 'impact/outcomes-2026/']);
  });

  // WP45 (cycle-21 review): the first slide states the trial's income result for the offered-place women (the employment result is this card's, the bar's and the slide's >4× tile)
  // WP48 (cycle-23 review): the hero's proof strip is headed "Proof at a Glance" (it was "The Strongest Proof"; screen-reader heading), and the first slide's heading names CodersTrust’s WSDFM program
  test('Home: the hero’s Randomized Trial card carries the plain-language reading of the trial (the check:facts anchor moved here), and the first slide still states the offered-place results', async ({ page }) => {
    await open(page, '');
    const card = page.locator('.hh__card[data-fact="RC-02"]');
    // WP166-A (marketing review R1-02): "Independent Randomized Trial", and the caption's second sentence states the nine-trial benchmark (it was on the first slide's callout)
    await expect(card.locator('.hh__eyebrow')).toHaveText('Independent Randomized Trial');
    await expect(card.locator('.hh__num')).toHaveText('+10'); // WP172 (owner decision 2026-11-27): the published study's figures (it was +10.3)
    await expect(card.locator('.hh__unit')).toHaveText('percentage points');
    // WP50 (cycle-25 review, item 28): "10.3 more", RC-02's own figure (it read "about 10 more"); tests/wp50.spec.ts
    await expect(card.locator('.hh__figlabel')).toHaveText('For every 100 women offered a place in CodersTrust’s 200-hour WSDFM program, about 10 more were in work than among 100 comparable women in the control group. That is more than four times the 2.3-point average across nine vocational-training trials.');
    const first = page.locator('[data-hs-slide]').nth(0);
    expect(compact(await first.locator('.hs__lead').textContent())).toContain('women offered a place had an estimated 38% higher monthly income than the control group'); // WP172 (owner decision 2026-11-27): the published study's figures (it was 41%). WP63 (cycle-35 review, GLM L4)
    // WP50 (cycle-25 review, item 18): the slide's >4× tile said the multiple in words and no longer repeated the +10.3 percentage points, which this card states
    // WP54 (cycle-28 review, Grok R2): "Employment effect: more than four times the 2.3-point average across nine vocational-training trials." (tests/wp54.spec.ts)
    // WP59 (cycle-31 review, Kimi K3, reversing WP50 on this point): the tile reads apart from its base, so the caption states it: "Employment effect, not income: +10.3 percentage points, more than four times the 2.3-point average ..."
    // WP166-A (R1-02, R1-06): the callout moved to the hero card above; the slide's callout is the peer-reviewed publication (RC-15)
    await expect(first.locator('.hs__proof .stat__value')).toHaveText('Peer-Reviewed');
    expect(compact(await first.locator('.hs__proof').textContent())).toContain('Published in a peer-reviewed journal: Economic Development and Cultural Change (October 2026).');
    expect(compact(await first.locator('.hs__proof').textContent())).not.toContain('Employment effect');
  });

  // WP166-B (marketing review R3-23): the "See the Evidence Behind the Results" band (#proof-band) is gone from the three pages; its sentence and its strip of two links are the note under the
  // Results at a Glance tiles (#glance .pg__after). The checks below hold the same strip, with no chart, figure or second trial or survey block, in its new place.
  for (const slug of THREE) {
    test(`${slug}: the evidence strip is two links under the glance tiles (WP166-B: it was #proof-band, "See the Evidence Behind the Results"); no chart, no figure and no second trial or survey block`, async ({ page }) => {
      await open(page, `partner-with-us/${slug}/`);
      await expect(page.locator('#proof-band')).toHaveCount(0);
      const strip = page.locator('#glance .pg__after');
      await expect(strip).toHaveCount(1);
      expect(await texts(page, '#glance .pg__after a')).toEqual(['Read the Trial Results', 'Impact Survey 2026']);
      expect((await hrefs(page, '#glance .pg__after a')).map((h) => h.replace(/^.*\/ctg\//, ''))).toEqual(['impact/independent-evaluation/', 'impact/outcomes-2026/']);
      await expect(strip.locator('svg:not(.icon), .stat, .ba, [data-fact]')).toHaveCount(0);
      await expect(page.locator('[data-plain-line], main .ba, main .proofband')).toHaveCount(0);
      const text = await mainText(page);
      expect(text).not.toMatch(/An Independent Randomized Trial|What Surveyed Completers Report|Employment Among Surveyed Completers|View Chart Data as a Table|found that women offered a place/);
      // Results at a Glance still carries the trial figure
      await expect(page.locator('#glance [data-evidence="Randomized Trial"]').first()).toBeVisible();
    });

    test(`${slug}: the band after the mechanism band is on a light ground (so no two dark bands meet; WP166-B: it was the strip, now gone), and the page keeps one primary button on its closing call to action`, async ({ page }) => {
      await open(page, `partner-with-us/${slug}/`);
      const order = await bandIds(page);
      expect(order).not.toContain('proof-band');
      const next = order[order.indexOf('mechanism') + 1];
      expect(next, 'a band follows the mechanism band').toBeTruthy();
      expect(await page.locator(`main .band#${next}`).getAttribute('class')).toMatch(/band--(airy|ice|white)/);
      await expect(page.locator('#cta .btn--primary')).toHaveCount(1);
    });
  }
});

// WP50 (cycle-25 review): the WSDFM 71% is back in Home's program-results slide (as the second of four programs, "program records, not trial data"); it stays off the glance tiles of Development Partners and Governments (WP62: Foundations' fourth tile was the WSDFM program record again; WP65: it is the UNDP YES, Korail record, so no audience page's glance has a WSDFM tile)
test.describe('the WSDFM 71% is off the glance tiles of Development Partners and Governments (the case cards and the case study keep it; WP50: the Home program-results slide lists it again)', () => {
  // WP42 (cycle-19 review): the government slide is second, so the program-results slide is the fourth
  test('Home slide 4 lists four programs: Women in Online Work, WSDFM, UNDP YES and Her Power', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const slide = page.locator('[data-hs-slide]').nth(2);
    await expect(slide.locator('h3')).toHaveText('Results by Program');
    await expect(slide.locator('.hs__lead')).toHaveText('Results from the records of four programs.');
    // WP36 (cycle-13 review): each result names its base (Kosovo "(102 of 150)", WSDFM "(711 of 1,000 ...)", UNDP YES "of the 350 enrolled"; Her Power already said "of 800 tracked women")
    await expect(slide.locator('.hs__lines li')).toHaveText([
      'Women in Online Work, Kosovo (2016–2017): 68% in work (102 of 150).',
      'WSDFM: 711 of 1,000 enrolled in work (71%).',
      'UNDP YES, Korail (2017): 67% of the 350 enrolled found a first job within three months.',
      'Her Power: 372 of 800 tracked in work (47%); 2,400 trained directly.',
    ]);
  });

  // WP62 (cycle-34 review, Grok, GPT-6.1 Sol and Gemini): Foundations’ fourth tile was the WSDFM program-record tile again (PR-01, "711 of 1,000", tagged Program Record), in place of the +$27 tile, because the trial filled two of the four tiles (tests/wp62.spec.ts);
  // WP65 (cycle-37 review): it is the UNDP YES, Korail program-record tile (PR-03); no audience page's glance carries a WSDFM tile now
  test('Results at a Glance on Development Partners and Governments carries no WSDFM tile; Kosovo takes its place where it led (WP36: not on Development Partners, whose Kosovo case card states it); Foundations’ fourth tile is a program record, the UNDP YES one (WP65)', async ({ page }) => {
    for (const slug of THREE.filter((s) => s !== 'foundations')) {
      await open(page, `partner-with-us/${slug}/`);
      await expect(page.locator('#glance [data-fact~="PR-01"]'), slug).toHaveCount(0);
      expect(compact(await page.locator('#glance').textContent()), slug).not.toMatch(/711 of 1,000|71% of enrolled women|WSDFM program records/);
    }
    // WP49 (cycle-24 review): each page's one secondary tile (RC-06a, RC-02, PR-02) is the glance's fourth tile, in the main group, with no "More Results" heading (tests/wp49.spec.ts)
    await open(page, 'partner-with-us/development-partners/');
    // WP52 (cycle-27 review, Kimi M2): Development Partners' ">4×" tile (RC-06a) is gone from the glance; its comparison is the +10.3 tile's note (tests/wp52.spec.ts)
    expect(await page.locator('#glance .pg__lead a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]))).toEqual(['RC-02', 'OC-01', 'PR-03']);
    await open(page, 'partner-with-us/foundations/');
    // WP65 (cycle-37 review, GPT-6.1 Sol, Gemini): Foundations’ fourth tile is the UNDP YES, Korail record (PR-03) now; the WSDFM program records stay on its Proof in Practice card (tests/wp65.spec.ts)
    expect(await page.locator('#glance .pg__lead a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]))).toEqual(['RC-02', 'OC-03', 'PR-02', 'PR-03']);
    await open(page, 'partner-with-us/governments/');
    // WP61 (cycle-33 review, GLM L5): the results lead and the contract scope is the fourth tile (it led the glance): the trial, Her Power, Kosovo, then the contract scope (tests/wp61.spec.ts)
    // WP166-B (marketing review R3-04): the contract scope leads again, then Her Power, the trial and Kosovo (it was RC-02, PR-05, PR-02, GV-12).
    expect(await page.locator('#glance .pg__lead a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]))).toEqual(['GV-12', 'PR-05', 'RC-02', 'PR-02']);
  });

  // WP51 (cycle-26 review): Home's card shows delivery context in place of the figure (the fourth carousel slide states it); the pages that keep the figure still print the caption
  test('the Proof in Practice cards and the case study still state the WSDFM program records, apart from the trial', async ({ page }) => {
    for (const route of ['partner-with-us/development-partners/', 'partner-with-us/foundations/']) {
      await open(page, route);
      // WP46 (cycle-22 review): "WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work"
      expect((await texts(page, '#cases article')).join(' | '), route).toContain('WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work');
    }
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    await expect(page.locator('[data-hs-slide]').nth(2)).toContainText('WSDFM: 711 of 1,000 enrolled in work (71%).');
    await open(page, 'impact/case-studies/wsdfm-women-freelancers/');
    expect(await mainText(page)).toContain('711 of 1,000');
  });
});

test.describe('the evaluator is spelled out where a page first names it', () => {
  test('Home names BIGD nowhere: the Impact menu line no longer introduces the acronym', async ({ page }) => {
    await open(page, '');
    expect(await page.content()).not.toContain('BIGD');
    // WP166-A (marketing review R7-13): the item is labelled "Randomized Trial Results", so its line says what kind of trial it was, still without the acronym
    await expect(page.locator('#mega-impact a.mega__link[href$="independent-evaluation/"] .mega__desc')).toHaveText('An independent evaluation of CodersTrust’s WSDFM program.');
  });

  test('Foundations: the track-record band spells it out once; the benefits cards no longer name the evaluator (WP44: the second card is the scorecard)', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const text = await mainText(page);
    expect(text.indexOf('BIGD')).toBe(text.indexOf(SPELLED) + SPELLED.length - 'BIGD)'.length);
    expect(compact(await page.locator('#guide').textContent())).toContain(`The ${SPELLED} evaluated CodersTrust’s WSDFM program, commissioned by Porticus, in a randomized trial.`);
    expect(count(text, SPELLED)).toBe(1);
    expect(compact(await page.locator('#features').textContent())).not.toContain('BIGD');
  });

  test('Development Partners and Governments no longer name the evaluator at all (their proof band is a strip of links)', async ({ page }) => {
    for (const slug of ['development-partners', 'governments']) {
      await open(page, `partner-with-us/${slug}/`);
      expect(await mainText(page), slug).not.toContain('BIGD');
    }
  });

  // WP48 (cycle-23 review, item 34): the rung's name carries the abbreviation (it was "Independent Evaluation by the BRAC Institute of Governance and Development (BIGD)"), so the institute is spelled out, once,
  // in the same row's "What It Shows" cell; the page says "BIGD" once (the rung name) and the full name once (tests/wp48.spec.ts). WP49 (cycle-24 review, item 14): the name is "Independent Evaluation (BIGD)"; the evidence tag says "Randomized Trial" (tests/wp49.spec.ts)
  test('Impact: the evidence-ladder row is the first mention; its "What It Shows" cell spells the evaluator out once; the "Go Deeper" card that repeated it is gone', async ({ page }) => {
    await open(page, 'impact/');
    const first = page.locator('#evidence-ladder tbody tr').first();
    const row = compact(await first.locator('th').textContent());
    expect(row).toContain('Independent Evaluation (BIGD)');
    expect(compact(await first.locator('td[data-label="What It Shows"]').textContent())).toContain('BRAC Institute of Governance and Development');
    const text = await mainText(page);
    expect(count(text, 'BIGD')).toBe(1);
    expect(count(text, 'BRAC Institute of Governance and Development')).toBe(1);
  });

  // WP38 (cycle-15 review): Universities' evidence band is two lines ("A randomized trial of CodersTrust’s WSDFM program found ..."), so, like Development Partners and Governments, it no longer names the evaluator
  // WP42 (cycle-19 review): Local Partners' evidence band is the same two-line strip, so it names no evaluator either (the trial page it links spells it out)
  // WP43 (cycle-20 review): Universities' two-line strip is gone; the linked strip that ends its first band ("Broader Evidence from Our Youth Programs", #offer-evidence) links the trial page and names no evaluator
  // WP175 (owner decision Q3 (a) of 2026-11-28): Universities' C7 opens with the compact trial band, whose lead is the one-line trial lead (it names no evaluator either), so the page has one proof-band header
  test('Local Partners and Universities name no evaluator: the evidence is a strip that links the trial page (Universities: after its one-line trial band)', async ({ page }) => {
    for (const [route, strip, heads] of [['partner-with-us/local-partners/', '#proof', 0], ['partner-with-us/universities/', '#offer-evidence', 1]] as const) {
      await open(page, route);
      expect(await mainText(page), route).not.toContain('BIGD');
      expect(await mainText(page), route).not.toContain(SPELLED);
      await expect(page.locator('.proofband__head'), route).toHaveCount(heads);
      await expect(page.locator(strip).getByRole('link', { name: 'The Randomized Trial' }), route).toHaveAttribute('href', /\/impact\/independent-evaluation\/$/);
    }
  });
});

test.describe('Partner with Us hub', () => {
  test('the hero has one button, "See Partnership Routes", that jumps to the route cards, and no email button comes before the closing call to action', async ({ page }) => {
    await open(page, 'partner-with-us/');
    const hero = page.locator('#hero');
    await expect(hero.locator('.btn')).toHaveCount(1);
    await expect(hero.locator('.btn')).toHaveText('See Partnership Routes');
    expect(await hero.locator('.btn').getAttribute('href')).toBe('#audiences');
    await expect(hero.locator('.routelinks, a.link')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('Not Sure? Email Us Your Goals');
    // the due-diligence item keeps its text link "Ask About Due Diligence"; no email BUTTON sits outside the closing call to action
    const outside = await page.locator('main a.btn[href^="mailto:"]').evaluateAll((els) => els.filter((a) => !a.closest('#cta')).length);
    expect(outside, 'mailto buttons outside the closing call to action').toBe(0);
    // the closing call to action (a dark band, so its button is the inverse one) holds the page's one email button
    await expect(page.locator('#cta a.btn')).toHaveCount(1);
    await expect(page.locator('#cta a.btn')).toHaveText(/Request a Discovery Session/);
  });

  test('the jump lands on the route cards', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await open(page, 'partner-with-us/');
    await page.locator('#hero .btn').click();
    await expect(page).toHaveURL(/#audiences$/);
    await expect(page.locator('#audiences h2')).toBeInViewport();
  });

  test('the route-card helper keeps one line, "Already know the program you need? See Programs", with no email button and no second route chooser', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('.hub__helper')).toHaveCount(0);
    const line = page.locator('#audiences .hub__programs');
    expect(compact(await line.textContent())).toBe('Already know the program you need? See Programs');
    expect(await line.locator('a').getAttribute('href')).toMatch(/\/programs\/$/);
    await expect(page.locator('#audiences a.btn')).toHaveCount(0);
  });

  test('the foundations route card, the audience router and the Partner with Us menu say "fund outcomes you can track"', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('#audiences .grid-cards')).toContainText('For foundations and CSR teams: fund outcomes you can track.');
    await expect(page.locator('#mega-partner a.mega__link[href$="foundations/"] .mega__desc')).toHaveText('Fund outcomes you can track.');
    await open(page, '');
    await expect(page.locator('#router')).toContainText('Fund outcomes you can track');
    for (const route of ['', 'partner-with-us/', '404.html']) {
      await open(page, route);
      expect(await page.content(), route || 'home').not.toContain('outcomes you can verify');
    }
  });

  // WP39 (cycle-16 review): the hub serves every route, so the line was scoped to supported cohorts (tests/wp39.spec.ts). WP45 (cycle-21 review): the hub's reporting band (#review-cycle) is gone, since the due-diligence view and the route
  // pages state the reporting (tests/wp45.spec.ts); the due-diligence card that linked to the band links to Governance instead
  test('the hub has no reporting band; the due-diligence view states the monthly reports and follow-up surveys once and links to Governance', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('#review-cycle')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('Monthly Reports and Quarterly Reviews');
    const card = page.locator('#due-diligence .ddv__item', { hasText: 'Monthly Reports and Follow-Up Surveys' });
    await expect(card).toHaveCount(1);
    expect(await card.getAttribute('data-fact')).toBe('PD-08 PD-09');
    expect((await hrefs(page, '#due-diligence a')).some((h) => h.endsWith('/about/governance/#faq'))).toBe(true);
  });
});

test.describe('plain words and plain claims', () => {
  // WP39 (cycle-16 review): the features band is three short cards; Development Partners says delivery is "chosen" and safeguarding "agreed" (no claim to reach), Governments keeps "designed to stay" in its card heading
  test('Development Partners: "Accessible Local Delivery" claims no reach; Governments: "Capacity Designed to Stay in Your System" (designed, not achieved)', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    const dp = (await texts(page, '#features li.card')).join(' ');
    expect(dp).toContain('Accessible Local Delivery');
    expect(dp).not.toMatch(/Training that reaches|Training designed to reach hard-to-reach groups/);
    await open(page, 'partner-with-us/governments/');
    const gov = await texts(page, '#features li.card h3');
    expect(gov).toContain('Capacity Designed to Stay in Your System');
    expect(gov.join(' ')).not.toContain('curricula that stay');
  });

  // WP175 (owner decision of 2026-11-28: CMF C8 relieves each C2 pain 1:1, in rank order): the second card relieves P2, "Independent Evidence Is Hard to Find", with doc 04 4.3's feature (the trial of CodersTrust's WSDFM
  // program, and independent evaluation welcome on new programs), as before WP44; it names no evaluator and no "predecessor program". The pilot scorecard WP44 put here is stated by the first card ("measured against the
  // agreed scorecard") and the risk-reversal band (C12, "Scorecard Thresholds").
  test('Foundations: the second features card relieves "Independent Evidence Is Hard to Find" (WP175; WP44 had made it the pilot scorecard)', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    // WP39 (cycle-16 review) headed this card "Independent Evidence on the Predecessor Program"; WP44 (cycle-21 review) describes the scorecard instead, since the card lists a deliverable (tests/wp44.spec.ts)
    const card = page.locator('#features li.card').nth(1);
    await expect(card).toHaveAttribute('data-relieves', 'P2');
    await expect(card.locator('h3')).toHaveText('A Model with Independent Evidence');
    await expect(card.locator('.card__text')).toHaveText('A randomized trial of CodersTrust’s WSDFM program, and independent evaluation welcome on new programs.');
    const text = await mainText(page);
    expect(text).not.toMatch(/Independent evidence on a CodersTrust program|fund a model with independent evidence|Predecessor Program/);
    await expect(page.locator('#features li.card', { has: page.locator('h3', { hasText: 'A Pilot Scorecard Agreed with You' }) })).toHaveCount(0);
    expect(compact(await page.locator('#risk').textContent())).toContain('Scorecard Thresholds');
  });

  // WP46 (cycle-22 review): "What a Ministry Sees" is gone; the delivery model's "Placement and Monthly Reports" card names the follow-up surveys at 3, 6 and 12 months after each course
  test('Governments: the delivery card names the follow-up surveys at 3, 6 and 12 months; the contracts table and the services line use plain words', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    await expect(page.locator('#ministry-sees')).toHaveCount(0);
    await expect(page.locator('#mechanism .model__block', { hasText: 'Local, Remote and Global Work' })).toContainText('Placement support, then follow-up surveys at 3, 6 and 12 months after each course.'); // WP155 (Polish 5): was "... with monthly reports to the agency and follow-up surveys at 3, 6 and 12 months after each course."
    const contracts = await texts(page, '#contracts tbody td:nth-child(2)');
    expect(contracts).toContain('Training in digital technologies');
    expect(contracts).toContain('Training for staff on the learning platform and lab operations');
    const text = await mainText(page);
    // WP166-B (marketing review R3-25): the services line names its contract (it ended "... and lab operations.").
    expect(text).toContain('Training for staff on the learning platform and lab operations, as contracted for the Digital Lab Establishment Project (Phase II).');
    expect(text).not.toMatch(/4IR|LMS and operation/);
  });

  // WP45 (cycle-21 review): the hub keeps the cost answer only (the safeguarding answer is in the due-diligence view and on Governance); the cost inclusions name "outreach and selection" (tests/wp45.spec.ts)
  test('FAQ: the hub’s cost answer is three sentences; the Governance page says funders receive data with personal details protected', async ({ page }) => {
    await open(page, 'partner-with-us/');
    const answer = async (q: string) => {
      const item = page.locator('#faqs details', { has: page.locator('summary', { hasText: q }) });
      return compact(await item.locator('.faq__a').textContent());
    };
    // WP145: the hub's program-scope sentence closes this answer; the answer proper is checked here.
    const cost = (await answer('What Does It Cost?')).replace(' Inclusions, exam terms and reporting on this page are agreed in the program scope.', '');
    expect(cost).toBe(
      // WP41 (cycle-18 review): "For supported youth cohorts, standard inclusions are …"; WP43 (cycle-20 review): "Supported youth cohorts include training, certification exam preparation and the exam fee, …"
      'Pricing is set per program; we share an indicative budget in the discovery session. Supported youth cohorts include outreach and selection, training, certification exam preparation and one exam fee per trainee (any further attempts set per program), three months of mentoring, placement support and 12 months of outcome tracking after each course. Devices, stipends, connectivity and independent evaluation are budgeted separately where needed.',
    );
    expect(cost.split(/(?<=[.!?])\s+(?=[A-Z“])/).length).toBeLessThanOrEqual(3);
    await expect(page.locator('#faqs details', { has: page.locator('summary', { hasText: 'What About Safeguarding and Data Protection?' }) })).toHaveCount(0);
    await open(page, 'about/governance/');
    const text = await mainText(page);
    expect(text).toContain('outcome data shared with funders has personal details protected'); // WP155 (Polish 6): was "Funders receive monthly reports and outcome data with personal details protected"; the monthly reports are promised once, in the Independent Evaluation band
    expect(text).not.toContain('privacy-appropriate');
  });

  test('the ranked pains ("What Gets in the Way") are Title Case card titles on every page that renders them', async ({ page }) => {
    for (const route of ['', 'partner-with-us/governments/', 'partner-with-us/foundations/', 'partner-with-us/development-partners/', 'partner-with-us/universities/', 'partner-with-us/local-partners/', 'programs/youthwide/']) {
      await open(page, route);
      const qs = await texts(page, '.gp__q');
      // WP46 (cycle-22 review): Universities states two pains (the employers' pain is the 72% tile directly below them)
      // WP166-B (marketing review R3-40): Universities states one (it was two) and Governments two (it was three): the "Degree holders struggle to find work" and "Graduates struggle to find work" cards are the
      // 19M+ tile (PX-02) now.
      const min = route === 'partner-with-us/universities/' ? 1 : route === 'partner-with-us/governments/' ? 2 : 3;
      expect(qs.length, route || 'home').toBeGreaterThanOrEqual(min);
      for (const q of qs) expect(q, `${route || 'home'}: "${q}"`).toBe(titleCase(q));
    }
    await open(page, 'partner-with-us/governments/');
    // WP36 (cycle-13 review): the audience pages state their pains as outcomes, as Home and YouthWIDE do ("Graduates Struggle to Find Work", not "Why Do Graduates Struggle to Find Work?")
    // WP166-B (marketing review R3-40): "Graduates Struggle to Find Work" is gone from Governments, so the check is on its first remaining pain, stated as an outcome too.
    expect(await texts(page, '.gp__q')).toContain('Training Budgets Do Not Show Up as Earnings');
  });

  test('About: National University sits with the 2023–2025 partnerships (official training partner since 2023), not with 2025–2026', async ({ page }) => {
    await open(page, 'about/');
    const items = page.locator('#story li, #story article');
    const timeline = compact(await page.locator('#story').textContent());
    expect(timeline).toContain('Government Contracts and University Partnerships');
    expect(timeline).toContain('partnerships with National University (official training partner since 2023) and the University for Peace (UPEACE)');
    // WP166-A (marketing review R1-25): the last entry is "JobReady and the Impact Survey" (the YouthWIDE aim closes the band under "Where We Are Going")
    expect(timeline).toContain('JobReady and the Impact Survey');
    expect(await items.count()).toBeGreaterThanOrEqual(5);
    const later = compact(await page.locator('#story', { has: page.getByText('JobReady and the Impact Survey') }).textContent());
    const afterHeading = later.slice(later.indexOf('JobReady and the Impact Survey'));
    expect(afterHeading).not.toContain('National University');
  });

  test('the Foundations meta description is one complete sentence within the SEO limit', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    // WP57 (cycle-29 review, Kimi K3, item K2): "earned an estimated $27 more a month" (it said "had an estimated $27 higher monthly income")
    expect(description).toBe('Fund paths to earnings. In a randomized trial of CodersTrust’s WSDFM program, women offered a place were 10 percentage points more likely to be employed.'); // WP172 (owner decision 2026-11-27): the published study's figures (it was 10.3)
    expect(description!.length).toBeLessThanOrEqual(155);
  });
});

test.describe('layout', () => {
  const ROUTES = ['', 'impact/', 'partner-with-us/', 'partner-with-us/development-partners/', 'partner-with-us/governments/', 'partner-with-us/foundations/', 'partner-with-us/universities/', 'about/', 'impact/outcomes-2026/'];
  for (const vp of [DESKTOP, MOBILE]) {
    test(`the changed pages do not scroll sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ROUTES) {
        await open(page, route);
        expect(await noOverflow(page), route || 'home').toBe(true);
      }
    });
  }
});
