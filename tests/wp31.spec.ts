import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, MOBILE, open } from './support/browser';
import { TRIAL_LEAD } from '../src/data/copy';

/**
 * WP31 behaviors (cycle-8 whole-site reviews): the freelancing label, a Governments page that speaks to any ministry, the corporate offer pages without
 * the youth programs' trial block, credibility before the vision on the audience pages, one plain closing sentence in the positioning statements,
 * survey figures said as what completers report, and the smaller wording fixes. Each test states one observable behavior of the built site (run
 * `npm run build` first, then `PORT=<port> npx playwright test tests/wp31.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const ids = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));

const AUDIENCE = ['development-partners', 'governments', 'foundations', 'universities', 'employers', 'local-partners'];

test.describe('figures say what they measure', () => {
  // WP172 (owner decision 2026-11-27): the published study's figures (2.7×; it was the 2022 report's 2.8×)
  test('the 2.7× figure never reads as employment: Foundations no longer shows its tile (WP35), and the Independent Evaluation page words it as freelancing', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    expect(await mainText(page)).not.toMatch(/2\.[78]×|\(employment, women who attended\)/);
    await open(page, 'impact/independent-evaluation/');
    expect(await mainText(page)).toContain('freelancing 2.7× the control group');
    expect(await mainText(page)).not.toContain('2.8×');
  });

  test('the Impact survey tiles state shares, not growth multiples: 14.2% freelance (up from 5.4%), no "2.5×" beside the median', async ({ page }) => {
    await open(page, 'impact/');
    const glance = compact(await page.locator('#glance').textContent());
    expect(glance).toContain('14.2%');
    expect(glance).toContain('of surveyed completers freelance, up from 5.4% before training');
    // WP46 (cycle-22 review): the note keeps the business-ownership sentence only; the foreign-client income share (OC-07) is stated on the survey page, not stacked on this tile
    expect(glance).toContain('Business ownership rose from 3.0% to 9.6%.');
    expect(glance).not.toMatch(/Nearly one in eight|foreign clients or jobs abroad/);
    expect(glance).not.toMatch(/growth in freelancing|2\.3×|3\.4×|2\.5× the median/);
    await open(page, 'impact/outcomes-2026/');
    const survey = await mainText(page);
    expect(survey).not.toMatch(/growth in freelancing|2\.5× the median/);
  });

  // WP42 (cycle-19 review): the government slide is second, so the survey-income slide is the third. WP53 (owner decision 2026-10-16): it also carries the former speed slide's finding as one body line (OC-05), which does not repeat the heading
  test('Home slide 3 reads as what surveyed completers report; its one body line is the timing of first earnings (OC-05), not a repeat of the heading', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const slide = page.locator('[data-hs-slide]').nth(1);
    await expect(slide.locator('h3')).toHaveText('Surveyed Completers Report Higher Income');
    await expect(slide.locator('.hs__lead')).toHaveCount(1);
    expect(await slide.locator('.hs__lead').getAttribute('data-fact')).toBe('OC-05');
    expect(compact(await slide.locator('.hs__lead').textContent())).not.toMatch(/income/i);
  });

  // WP45 (cycle-21 review): the slide states the offered-place women's income result (the employment result is the hero card's, the bar's and the >4× tile's), with CodersTrust’s WSDFM program named
  // WP50 (cycle-25 review, item 10): the fourth slide lists WSDFM again, as program records and not trial data, so a reader does not take its 71% for a second result of the trial (tests/wp50.spec.ts)
  test('Home slide 1 states the offered-place income result only; the program-results slide and the case card say the WSDFM 71% is program records, not trial results (WP42: it is the fourth slide)', async ({ page }) => {
    await open(page, '');
    const lead = compact(await page.locator('[data-hs-slide]').nth(0).locator('.hs__lead').textContent());
    expect(lead).toBe('In CodersTrust’s WSDFM program, women offered a place had an estimated 38% higher monthly income than the control group, about $25 more a month on a control-group mean of about $68.' /* WP172 (owner decision 2026-11-27): the published study's figures (it was 41%, $27 and $66). WP167 (owner approval of 2026-11-23, R1-13): the lead gives the base */); // WP63 (cycle-35 review, GLM L4)
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    await expect(page.locator('[data-hs-slide]').nth(2)).toContainText('WSDFM: 711 of 1,000 enrolled in work (71%).');
    // WP51 (cycle-26 review): the Home card shows delivery context in place of the figure and its caption ("WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work"), which the pages that keep the figure still print (below; tests/wp51.spec.ts)
    expect(compact(await page.locator('#cases article').first().textContent())).not.toContain('WSDFM program records');
  });

  // WP37 (cycle-14 review): Home's Her Power card says what was delivered instead of stating the figure (the program-results slide of the carousel states it; tests/wp37.spec.ts), so only the pages that show it carry the shared caption.
  // WP51 (cycle-26 review): Home's WSDFM card shows delivery context too (the fourth slide states its figure), so only the pages that show the figures carry the shared captions
  test('every WSDFM and Her Power case card reads the same wherever it shows its figure (Development Partners shows the shared Her Power caption; Home’s cards show delivery context)', async ({ page }) => {
    for (const route of ['', 'partner-with-us/development-partners/', 'partner-with-us/foundations/']) {
      await open(page, route);
      const cards = (await texts(page, '#cases article')).join(' | ');
      if (route === '') expect(cards, 'home').not.toContain('WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work');
      else expect(cards, route).toContain('WSDFM program records (not trial results; the trial’s 425 women offered a place were among these 1,000): 71% of enrolled women in work');
      if (cards.includes('Her Power')) {
        if (route === '') {
          expect(cards, 'home').toContain('Curriculum, trainer training and direct delivery for women’s digital skills.');
          expect(cards, 'home').not.toContain('372 of 800');
        } else {
          expect(cards, route).toContain('372 of 800 tracked women in work (47%), among the 2,400 women CodersTrust trained directly');
        }
        expect(cards, route || 'home').not.toContain('tracked women, from the 2,400 trained directly by CodersTrust, in work: 47%');
      }
    }
  });

  // WP38 (cycle-15 review): the Home Track Record band no longer shows the 30,000+ and 1.5M+ tiles (the government slide of the carousel, slide 2 since WP42, states both); the slide says what kind of figure the 30,000+ is in words
  // WP45 (cycle-21 review): the slide said it in GV-12's own note (the Impact and Governments wording), with Her Power's 25,125 women trained; WP48 (cycle-23 review): the slide keeps the note's first clause only (tests/wp48.spec.ts)
  test('the Home Track Record band has no tile for the six government contracts; slide 2 says the 30,000+ is contract scope, not a count of completers', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('#guide .guide__tile, #guide [data-evidence="Contract Scope"]')).toHaveCount(0);
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    expect(compact(await page.locator('[data-hs-slide]').nth(3).locator('.hs__lead').textContent())).toContain('30,000+ people, not a count of completers. Her Power, one of the six, trained 25,125 women nationally, its full target; CodersTrust trained 2,400 directly.');
  });

  test('the National University relationship is worded one way: official training partner for digital career skills and credentials', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const lead = compact(await page.locator('[data-hs-slide]').nth(3).locator('.hs__lead').textContent());
    // WP46 (cycle-22 review): the sentence names its subject ("CodersTrust is the official training partner of ..."), where it was a fragment
    // WP61 (cycle-33 review, GPT-6.1 Sol G1): "As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust."
    expect(lead).toContain('As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust.');
    expect(await mainText(page)).not.toContain('official skills partner');
  });

  // WP177 (owner, 9 Dec 2026, facts register v1.36 GV-04): the 1,000+ scope is not yet signed, so the cell leads with the signed first batch
  // and says the wider scope is unsigned; it no longer reads "Contract scope: 1,000+ trainees" (WP31's scope-first order assumed it was signed).
  test('the NHRDF contract cell reads the signed first batch, then says the wider 1,000+ scope is not yet signed', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    const row = page.locator('#contracts tbody tr', { hasText: 'NHRDF' });
    await expect(row).toContainText('Contract scope: 200 trainees in the first batch; a wider 1,000+ scope is not yet signed');
    expect(compact(await row.textContent())).not.toContain('1,000+ trainees');
    expect(await mainText(page)).not.toContain('200 trainees initially');
  });

  test('the Impact hub’s trial group is the one employment tile for women offered a place (WP35: the +38% and +50% income results and the >4× comparison are on the Independent Evaluation page)', async ({ page }) => {
    await open(page, 'impact/');
    const group = page.locator('#glance .glance__group', { has: page.getByRole('heading', { level: 3, name: 'Trial Results, CodersTrust’s WSDFM Program' }) });
    const facts = await group.locator('li a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]));
    expect(facts).toEqual(['RC-02']);
    await expect(group.locator('li').first()).toContainText('+10 percentage points'); // WP172 (owner decision 2026-11-27): the published study's figures (it was +10.3)
  });

  test('the Impact "On This Page" labels are the headings they jump to (a short form only where the heading is long), and every heading has one', async ({ page }) => {
    await open(page, 'impact/');
    const links = await page.locator('nav[aria-label="On this page"] a').evaluateAll((els) => els.map((a) => ({ label: (a.textContent ?? '').trim(), id: (a.getAttribute('href') ?? '').replace('#', '') })));
    const h2Of = async (id: string) => compact(await page.locator(`#${id} h2`).first().textContent());
    for (const l of links.filter((x) => x.id !== 'summary')) {
      const h2 = await h2Of(l.id);
      expect(h2.startsWith(l.label), `"${l.label}" is the start of "${h2}"`).toBe(true);
    }
    const jumped = new Set(links.map((l) => l.id));
    const headed = await page.evaluate(() => Array.from(document.querySelectorAll('main > section[id]')).filter((s) => s.querySelector(':scope > .container > header h2, :scope > .container > h2, :scope > .container > .sh h2') && !['on-this-page', 'cta', 'learner-voice'].includes(s.id)).map((s) => s.id));
    for (const id of headed) expect(jumped.has(id), `#${id} has a jump label`).toBe(true);
    expect(links.map((l) => l.label)).toContain('Where We Are Heading');
  });

  // WP41 (cycle-18 review): the hub states the trial as ONE line (the employment result, CodersTrust’s WSDFM program named) and keeps the 78.2% tile; the plain-language paragraph (WP31 kept it), the +10.3 pp tile and the chart
  // (WP31 kept them too) are gone, with the income paragraph and the 5.9% line before them (tests/wp41.spec.ts covers the band in full)
  test('the Programs hub states the trial as one line and keeps the 78.3% tile; the plain-language paragraph, the chart, the income paragraph and the 5.7% line are gone', async ({ page }) => {
    await open(page, 'programs/');
    const band = page.locator('#proof-band');
    const text = compact(await band.textContent());
    expect(text).toContain('Women offered a place in CodersTrust’s WSDFM program were 10 percentage points more likely to be employed than the control group.'); // WP172 (owner decision 2026-11-27): the published study's figures (it was 10.3)
    expect(text).toContain('78.3%');
    expect(text).not.toMatch(/For every 100 women|38% higher|50% higher|41% higher|54% higher|5\.7%|View Chart Data as a Table/);
    await expect(band.locator('svg[role="img"]')).toHaveCount(0);
    await expect(band.locator('.ba__data')).toHaveCount(0);
  });

  test('Our Model ends its evidence paragraph after the employment result and carries no survey sentence', async ({ page }) => {
    await open(page, 'our-model/');
    const evidence = compact(await page.locator('#evidence .om__text').textContent());
    expect(evidence).toMatch(/ 10 percentage points more likely to be employed\.$/); // WP172 (owner decision 2026-11-27): the published study's figure (it was 10.3)
    expect(evidence).not.toMatch(/38%|50%|41%|54%|78\.3%|surveyed completers/i);
    await expect(page.locator('#evidence a[href$="impact/independent-evaluation/"]')).toHaveCount(1);
  });

  test('the announcement bar states the trial result once and keeps its one link (WP167: Impact Survey 2026)', async ({ page }) => {
    await open(page, '');
    const bar = page.locator('[data-promo]');
    const text = compact(await bar.locator('.promo-bar__long').textContent());
    expect(text).toBe('women offered a place were 10 percentage points more likely to be employed.'); // WP172 (owner decision 2026-11-27): the published study's figures (it was 10.3)
    expect(compact(await bar.textContent())).not.toMatch(/Surveyed completers|78\.3%|49\.2%/);
    expect(await texts(page, '[data-promo] a')).toEqual(['Impact Survey 2026']); // WP167 (owner answer of 2026-11-23)
  });
});

test.describe('Governments speaks to any ministry', () => {
  test('the Challenge heading no longer names a country, and (WP34, cycle-11 review) neither does its tile: a global figure (WP166-B: the 19M+, PX-02) stands where the Bangladesh 13.5% (PX-03) was', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    await expect(page.locator('#problem h2')).toHaveText('Training Budgets Need Employment Results');
    // WP166-B (marketing review R3-40): the band's one context figure is PX-02, the 19M+ university-educated people unemployed across three regions (it was PX-01, the 62 million).
    const tile = page.locator('#problem [data-fact="PX-02"]');
    await expect(tile).toContainText('19M+');
    await expect(page.locator('#problem [data-fact="PX-01"]')).toHaveCount(0);
    await expect(page.locator('#problem [data-fact="PX-03"]')).toHaveCount(0);
    expect(compact(await page.locator('#problem').textContent())).not.toMatch(/13\.5%|Bangladesh/);
    await expect(page.locator('main h1')).toHaveText('Build a National Digital Workforce Through Graduates and Digital Labs');
  });

  test('the labs card speaks of existing labs and colleges, not 9,000+ labs in Bangladesh', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    const card = page.locator('#mechanism .model__block', { hasText: 'Government Digital Labs' });
    expect(compact(await card.textContent())).toContain('Blended learning in government labs you already run, led by facilitators trained by CodersTrust; lab access and seats are confirmed per program.'); // WP152: the card names who teaches. WP153: no parenthetical (the "Trainers and Curriculum" card beside it names Training of Trainers)
    expect(await mainText(page)).not.toContain('9,000+');
  });

  // WP175 (owner decision of 2026-11-28: CMF v3, GEO directly after C1): the route link between the hero and "What Is CodersTrust?" is gone; the delivery band's "See How YouthWIDE Works" is the page's onward link
  test('the onward link reads "See How YouthWIDE Works" and opens the top of the YouthWIDE page; no route link sits between the hero and GEO (WP175)', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    await expect(page.locator('#route-link')).toHaveCount(0);
    await expect(page.locator('main a', { hasText: 'YouthWIDE Works' })).toHaveCount(1);
    const mech = page.locator('#mechanism a', { hasText: 'See How YouthWIDE Works' });
    await expect(mech).toHaveCount(1);
    expect(await mech.getAttribute('href')).toMatch(/\/programs\/youthwide\/$/);
    expect(await mainText(page)).not.toContain('See YouthWIDE in Bangladesh');
  });
});

// WP175 (owner decision Q3 (a) of 2026-11-28: every C7 opens with the one-line trial lead): the two corporate offer pages show the C7 trial band again (WP31 had made it two links), in doc 04 4.6's form:
// the trial in one line, the TRIAL-SCOPE line directly under it (the trial evaluated WSDFM, not JobReady@Work), then the survey sentence labelled as the youth programs' own result. What WP31 removed stays
// removed: no pathways block, no 10.3 figure, no "(Not Corporate Training)" labels and no second trial block; the two evidence links are the band's own links now.
test.describe('corporate offer pages carry the C7 trial band in its scoped form, and no youth-program pathway block', () => {
  for (const route of ['partner-with-us/employers/', 'programs/jobready-work/']) {
    test(`${route}: one trial band led by the trial lead with the TRIAL-SCOPE line under it and the survey labelled as the youth programs'; no pathway figures, no "(Not Corporate Training)" labels; the two evidence links close the band`, async ({ page }) => {
      await open(page, route);
      await expect(page.locator('#proof-band')).toHaveCount(1);
      await expect(page.locator('.pwp')).toHaveCount(0);
      await expect(page.locator('[data-trial-scope]')).toHaveCount(1);
      expect(await texts(page, '#proof-band .proofband__head p')).toEqual([
        'The Evidence',
        TRIAL_LEAD.text,
        'This trial evaluated WSDFM training for women in Bangladesh, not JobReady@Work.',
      ]);
      expect(await page.locator('#proof-band .proofband__headline').getAttribute('data-fact')).toBe('RC-01 RC-02');
      await expect(page.locator('#proof-band .proofband__chartlead strong')).toHaveText('From CodersTrust’s youth programs:');
      const text = await mainText(page);
      expect(text).not.toMatch(/10\.3|Not Corporate Training/);
      expect(text.split('This trial evaluated WSDFM').length - 1, 'one TRIAL-SCOPE line').toBe(1);
      // the survey figures are stated once, in the band, under the youth-programs label
      expect(text.split('78.3%').length - 1).toBe(1);
      expect(compact(await page.locator('#proof-band').textContent())).toContain('From CodersTrust’s youth programs: Among surveyed completers, employment was 78.3% at the December 2026 survey, against 49.2% before training.');
      await expect(page.locator('nav[aria-label="Broader Evidence from Our Youth Programs"]')).toHaveCount(0);
      expect(await texts(page, '#proof-band .proofband__links a')).toEqual(['The Randomized Trial', 'Impact Survey 2026']);
      const hrefs = await page.locator('#proof-band .proofband__links a').evaluateAll((els) => els.map((a) => a.getAttribute('href') ?? ''));
      expect(hrefs.map((h) => h.replace(/^.*\/ctg\//, ''))).toEqual(['impact/independent-evaluation/', 'impact/outcomes-2026/']);
    });
  }

  // WP48 (cycle-23 review, item 13): Home's "Evidence You Can Check" band, which held the paid-work pathways block, is gone; the table stays on Impact Survey 2026 (tests/wp48.spec.ts)
  test('Home no longer carries the paid-work pathways block (it is on Impact Survey 2026)', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('.pwp')).toHaveCount(0);
    await expect(page.locator('#proof-band')).toHaveCount(0);
  });
});

// WP47 (owner decision 2026-10-15): the audience pages have no "What Success Looks Like" band (#future) any more, so credibility ("Our Track Record") comes after the problem band and is followed by the mechanism band (tests/wp47.spec.ts)
test.describe('credibility comes before the model on the audience pages', () => {
  for (const slug of AUDIENCE) {
    test(`${slug}: "Our Track Record" (#guide) sits directly after the problem band and directly before the mechanism band, and is a light band; there is no #future band`, async ({ page }) => {
      await open(page, `partner-with-us/${slug}/`);
      const order = await ids(page);
      expect(order.indexOf('guide'), 'guide band').toBe(order.indexOf('problem') + 1);
      expect(order.indexOf('future'), 'future band').toBe(-1);
      expect(order.indexOf('mechanism'), 'mechanism band').toBe(order.indexOf('guide') + 1);
      const grounds = await page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => ({ id: s.id, dark: /band--(klein|deep-ink)/.test(s.className) })));
      expect(grounds.find((g) => g.id === 'guide')!.dark, 'the guide is a light band').toBe(false);
    });
  }
});

test.describe('the positioning statements share one plain closing', () => {
  const CLOSING = 'We combine training, mentoring and placement support in existing labs and colleges. Partners receive monthly reports on progress toward paid work.';
  const PAGES = [
    'partner-with-us/development-partners/',
    'partner-with-us/governments/',
    'partner-with-us/foundations/',
    'partner-with-us/universities/',
    'partner-with-us/local-partners/',
    'programs/youthwide/',
    'programs/jobready-campus/',
  ];
  // WP39 (cycle-16 review): Investors carries no statement (it restated the hero and returned to cohort language; scripts/check-facts.mjs exempts that one page, tests/wp39.spec.ts holds the absence)
  // WP36 (cycle-13 review): YouthWIDE's hero and glance already say who the program is for and where it runs, so its statement is the two shared sentences alone, with the program as the subject
  // (scripts/check-facts.mjs declares it whole for that page); WP40 (cycle-17 review): Local Partners' statement is the two sentences that divide the work (declared whole as well); WP42 (cycle-19 reviews): Development
  // Partners and Governments state the two shared sentences with the reader named in the second (declared whole too); WP43 (cycle-20 review): JobReady@Campus' statement is two sentences with the program as the subject and the
  // reporting scoped ("as agreed in the program scope"; declared whole as well); every other page keeps its audience sentence and the shared closing
  const WHOLE: Record<string, string> = {
    // WP175 (owner decision Q5 of 2026-11-28): re-pinned to the crafted statement (POSITIONING; scripts/check-facts.mjs POSITION_WHOLE_STATEMENT)
    'programs/youthwide/': 'Funders and agencies want a program they can start in one country and grow on its results. YouthWIDE combines training, mentoring and placement support in one delivery model, with monthly reports to partners and an independent randomized trial of an earlier CodersTrust program behind it.',
    'partner-with-us/local-partners/': 'Your organization wants the young people it serves to reach paid work. Delivery is shared: you lead locally, and we bring the curriculum, facilitator training, mentoring, placement support and monthly reports.',
    'partner-with-us/development-partners/': 'Development partners want youth programs whose results hold up with their evaluators. CodersTrust carries each cohort from training through mentoring and placement support into paid work, in one program, with monthly reports on placements and first earnings.',
    'partner-with-us/governments/': 'Your agency wants training budgets that end in jobs and earnings for young people. CodersTrust runs training, mentoring and placement support as one program, phase by phase, with monthly reports to your agency on progress toward paid work.',
    'programs/jobready-campus/': 'Colleges and universities want their students to graduate with skills that employers recognize. JobReady@Campus runs certification exam preparation, mentoring and placement support in campus labs alongside academic studies, with monthly reports on progress toward paid work.',
    // WP44 (cycle-21 review): Foundations and Universities are declared whole too (tests/wp44.spec.ts)
    'partner-with-us/foundations/': 'Foundations and CSR teams want each grant to change what young people earn, with evidence that it did. A YouthWIDE cohort grant funds training, mentoring and placement support against a pilot scorecard agreed in advance; a JobReady platform grant funds CodersTrust’s digital learning and earning platform.',
    'partner-with-us/universities/': 'Universities and colleges want degree holders who move into paid work, and placement results they can stand behind. JobReady@Campus runs in their own campus labs and adds certification exam preparation, mentoring and placement support to the degree, with monthly reports on each cohort.',
  };
  for (const route of PAGES) {
    test(`${route}: ${WHOLE[route] ? 'the statement is the two sentences declared for this page' : 'the audience sentence stays, the comparison sentence is gone'}`, async ({ page }) => {
      await open(page, route);
      const statement = compact(await page.locator('#mechanism .pos__text').textContent());
      if (WHOLE[route]) {
        expect(statement).toBe(WHOLE[route]);
      } else {
        expect(statement.endsWith(` ${CLOSING}`), 'ends with the shared closing').toBe(true);
        expect(statement.startsWith('For '), 'opens with its own audience sentence').toBe(true);
      }
      expect(statement).not.toMatch(/Unlike approaches|randomized trial by BIGD|provision varies/);
    });
  }
});

test.describe('Foundations keeps the two grant routes apart', () => {
  test('the benefits table, the FAQ and the closing explanation speak of the cohort grant, then of the platform grant', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    await expect(page.locator('#features h2')).toHaveText('What Your Cohort Grant Gets');
    await expect(page.locator('#faq h2')).toHaveText('Questions About Cohort Grants');
    // WP32 (cycle-9 review): the four cohort-only steps were gone; WP34 (cycle-11 review): what is discussed for each route is said once, in the call-to-action band; WP46 (cycle-22 review): the Next Steps band
    // has the four steps again, scoped "For cohort grants." (tests/wp32.spec.ts and tests/wp34.spec.ts pin the two)
    expect(compact(await page.locator('#cta [data-session-agenda]').textContent())).toBe(
      'For a cohort grant, we discuss your country, priority groups, tracks, budget and scorecard. For a platform grant, we discuss JobReady’s staged rollout.',
    );
    expect(compact(await page.locator('#next-steps .lead').textContent())).toBe('For cohort grants, the steps below show target timing for grant-funded pilots.'); // WP144: the lead names cohort grants only; the platform-grant first conversation is in the funding-route table cell and the closing agenda (above)
    expect(compact(await page.locator('#next-steps').textContent())).not.toContain('introductory call');
  });
});

test.describe('smaller wording fixes', () => {
  test('JobReady@Campus prints the pilot as delivery plus tracking, like every other page, never "tracking to month 23"', async ({ page }) => {
    await open(page, 'programs/jobready-campus/');
    const first = page.locator('#offer .offer__duration').first();
    await expect(first).toHaveText('Pilot delivery runs 8–14 months. Outcome tracking continues for 12 months after each course.');
    expect(await mainText(page)).not.toContain('tracking to month 23');
  });

  test('Development Partners: priority groups are agreed in co-design, with women a priority in every program', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    const block = page.locator('#mechanism .model__block', { hasText: 'Priority Groups' });
    expect(compact(await block.textContent())).toContain('Priority groups are agreed with you in co-design; women are a priority in every program.');
    expect(await mainText(page)).not.toMatch(/madrasah youth and third-gender people/);
  });

  // WP39 (cycle-16 review): the features band is three short cards
  test('Local Partners: mentoring comes "with placement support alongside", not "then placement support"', async ({ page }) => {
    await open(page, 'partner-with-us/local-partners/');
    const cards = (await texts(page, '#features .card__text')).join(' ');
    expect(cards).toContain('Three months of milestone-based mentoring, with placement support alongside');
    expect(cards.toLowerCase()).not.toContain('then placement support');
  });

  test('YouthWIDE: no vignette is attributed to a funder ("Know Whether the Budget Produced Earnings"), and the page says the cohorts are designed for three regions', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    // WP41 (cycle-18 review): the "What Success Looks Like" band is about young people earning, so the "See Who Started Earning" vignette is gone (tests/wp41.spec.ts)
    expect(await texts(page, '#future h3')).not.toContain('See Who Started Earning');
    expect(await mainText(page)).not.toContain('Know Whether the Budget Produced Earnings');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('designed for three regions');
    expect(description).not.toContain('in three regions');
    expect(description!.length).toBeLessThanOrEqual(155);
  });

  test('the YouthWIDE menu lines, the Programs card and the funding-route table say "designed for", and "builds on results from earlier programs"', async ({ page }) => {
    await open(page, 'programs/');
    const card = compact(await page.locator('#programs-grid li', { hasText: 'YouthWIDE' }).first().textContent());
    // WP106 (Polish, accepted): the card is sibling length; the three regions and "builds on results from earlier programs" stay on the YouthWIDE page and in the menu lines (tests/wp106.spec.ts item 7)
    // WP166-B (marketing review R2-41): the card says what the program does, "..., in co-funded country cohorts." (it said "The youth digital-employment program, designed as co-funded country cohorts. ...").
    expect(card).toContain('Prepares educated, unemployed and underemployed youth for paid digital work through training, mentoring and placement support, in co-funded country cohorts.');
    expect(card).not.toContain('outcome evidence so far');
    await open(page, '');
    const desc = compact(await page.locator('#mega-programs a.mega__link[href$="programs/youthwide/"] .mega__desc').textContent());
    // WP54 (cycle-28 review, Claude S7): the line no longer carries the Bangladesh aim (tests/wp54.spec.ts)
    expect(desc).toBe('For governments and funders: co-funded country cohorts designed for three regions.'); // WP166-A (marketing review R7-12): the menu line names the audience first
    expect(await page.evaluate(() => document.body.innerText.includes('across three regions'))).toBe(false);
  });

  // WP48 (cycle-23 review, item 23): Home's "Low Risk" band (the risk-reversal cards) is gone, so only the audience pages that keep the band carry the sentence; Home has none
  test('"Review early progress at three months" (no work outcome can exist at month three)', async ({ page }) => {
    for (const route of ['partner-with-us/local-partners/']) {
      await open(page, route);
      const text = await mainText(page);
      expect(text, route).toContain('Review early progress at three months');
      expect(text, route).not.toContain('Review early results at three months');
    }
    await open(page, '');
    expect(await mainText(page), 'home').not.toContain('Review early results at three months');
  });

  test('jargon: "Training has to follow current employer demand" and "follow-up surveys" instead of "tracks have to follow" and "tracer surveys"', async ({ page }) => {
    for (const route of ['', 'programs/youthwide/', 'partner-with-us/development-partners/', 'partner-with-us/governments/', 'partner-with-us/local-partners/']) {
      await open(page, route);
      const text = await mainText(page);
      expect(text, route || 'home').not.toMatch(/[Tt]racks have to follow|Tracks and Evidence Fall Behind|[Tt]racer [Ss]urveys?|Tracers\b/);
    }
    await open(page, '');
    // WP166-A (marketing review R1-07, R1-17): Home's cost band ("Training and Evidence Fall Behind While You Wait") is folded into the pains it proves, and the Includes band, whose reporting card read "Monthly reports show progress toward paid work.", is gone
    // WP175 (owner decision of 2026-11-28, Q1 (a)): the Includes band is back (C8), with the same reporting card; its steps say "follow-up surveys", and no tracer wording comes back (checked above)
    await expect(page.locator('#cost')).toHaveCount(0);
    expect(compact(await page.locator('#features').textContent())).toContain('Monthly reports show progress toward paid work.');
    expect(compact(await page.locator('#how-it-works').textContent())).toContain('follow-up surveys at 3, 6 and 12 months');
    expect(compact(await page.locator('#faq').textContent())).toContain('follow-up survey results at 3, 6 and 12 months'); // WP147: it read "follow-up surveys"
    await open(page, 'programs/youthwide/');
    // WP39 (cycle-16 review): YouthWIDE's features band was three short cards; the second said "follow-up surveys". WP57 (cycle-29 review, GPT-6.1 Sol G2): the band is gone, and the glance's Reporting row says them
    // WP175 (owner decision Q1 (a) of 2026-11-28): the band is back; its second card says "follow-up surveys" again (never "tracer surveys"), and the glance's Reporting row still says them
    await expect(page.locator('#features')).toHaveCount(1);
    expect(compact(await page.locator('#features').textContent())).toContain('A baseline, monthly reports and follow-up surveys.');
    const reporting = page.locator('.pg__row', { has: page.locator('dt', { hasText: 'Reporting' }) });
    expect(compact(await reporting.locator('dd').textContent())).toContain('Monthly reports and follow-up surveys');
  });

  // WP53 (owner decision 2026-10-16): the carousel's programs slide ("Find Your Program") is gone, so its last slide was the program results
  // WP166-A (marketing review R1-11, R1-14): the results lead the carousel and the government slide is last, so "Results by Program" is the third slide; the Imagine band ("A young woman in your cohort invoices ...") is gone
  test('Home: no "outside Dhaka", no Latest News band after the final call to action, the carousel’s third slide is "Results by Program" (WP166-A: it was the last)', async ({ page }) => {
    await open(page, '');
    expect(await mainText(page)).not.toContain('outside Dhaka');
    await expect(page.locator('#future')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('A young woman in your cohort invoices her first foreign client from her own laptop.');
    await expect(page.locator('#news, #news-teaser')).toHaveCount(0);
    const order = await ids(page);
    expect(order[order.length - 1], 'the page ends on its next steps').toBe('next-steps');
    await expect(page.locator('[data-hs-slide]')).toHaveCount(4);
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    await expect(page.locator('[data-hs-slide]').nth(2).locator('h3')).toHaveText('Results by Program');
  });

  // WP48 (cycle-23 review): the evidence band (it had no scope line and no trial sub-heading) is gone from Home (tests/wp48.spec.ts)
  // WP166-A (marketing review R1-15): the comparison ("What It Includes" / "CodersTrust Supported Cohort" / "Self-Paced Course Platforms") is gone too, so no freelance-marketplace column can come back
  test('Home: the evidence band is gone; the comparison, which had dropped the freelance-marketplace column, is gone (WP166-A)', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('#proof-band')).toHaveCount(0);
    await expect(page.locator('#compare')).toHaveCount(0);
    expect(await mainText(page)).not.toMatch(/Self-Paced Course Platforms|[Ff]reelance [Mm]arketplaces?\b.*Varies/);
  });

  test('Partner with Us hub: the hero asks for the choice of partnership (WP32) with one "See Partnership Routes" button and no email before the closing call to action (WP35), three evidence tiles (trial, survey, reach), the investor card says "we are building"', async ({ page }) => {
    await open(page, 'partner-with-us/');
    // WP166-B (marketing review R3-18): the lead opens with the record (SC-01) and asks the reader to pick a route (it said "Choose a partnership for youth employment, campus skills, team training, hiring or JobReady’s staged rollout.").
    await expect(page.locator('.hero__lead').first()).toHaveText('130,000+ learners trained since 2014. Pick the route built for your organization: each has its own evidence, offer and next step.');
    await expect(page.locator('#hero .btn')).toHaveText('See Partnership Routes');
    await expect(page.locator('#hero a[href^="mailto:"], #audiences a[href^="mailto:"]')).toHaveCount(0);
    await expect(page.locator('#why-partner li')).toHaveCount(3);
    expect(await mainText(page)).not.toContain('The platform connecting emerging-market youth to work');
    // WP166-B (marketing review R3-19): the investor card reads "For impact investors: back the staged rollout of CodersTrust’s digital learning and earning platform." (it said "... JobReady, CodersTrust’s digital learning and earning platform.").
    await expect(page.locator('#audiences .grid-cards')).toContainText('For impact investors: back the staged rollout of CodersTrust’s digital learning and earning platform.');
  });

  // WP54 (cycle-28 review, GPT-6.1 Sol G7): the step's recap is shorter ("Employers: a needs assessment, or a talent request scoped against the candidate pool."); the Employers page keeps the full scope wording
  test('Contact: the third step names employers hiring talent, scoped against the candidate pool, as the Employers page scopes it', async ({ page }) => {
    await open(page, 'contact/');
    const third = compact(await page.locator('#next .steps__item').nth(2).textContent());
    expect(third).toContain('Employers: a needs assessment, or a talent request scoped against the candidate pool.');
    await open(page, 'partner-with-us/employers/');
    expect(await mainText(page)).toContain('Talent requests are scoped against the experience and credentials available in the candidate pool.');
  });

  test('Development Partners and Governments show the trial and survey once, as tiles, with a strip of links in the proof band (WP35: no second full evidence band)', async ({ page }) => {
    for (const slug of ['development-partners', 'governments']) {
      await open(page, `partner-with-us/${slug}/`);
      const text = await mainText(page);
      expect((text.match(/randomized trial by/gi) ?? []).length, `${slug}: no BIGD trial sentence`).toBe(0);
      // WP166-B (marketing review R3-23): the proof band ("See the Evidence Behind the Results", #proof-band) is gone; its sentence and its strip of two links are the note under the glance tiles
      // (it was one #proof-band with no chart).
      await expect(page.locator('#proof-band')).toHaveCount(0);
      await expect(page.locator('#glance .pg__after a')).toHaveText(['Read the Trial Results', 'Impact Survey 2026']);
      await expect(page.locator('#glance .proofband')).toHaveCount(0);
      await expect(page.locator('#mechanism .pos__text')).not.toContainText('randomized trial');
    }
  });
});

test.describe('layout', () => {
  for (const vp of [DESKTOP, MOBILE]) {
    test(`the changed pages do not scroll sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ['', 'partner-with-us/', 'partner-with-us/governments/', 'partner-with-us/employers/', 'partner-with-us/foundations/', 'programs/', 'programs/youthwide/', 'programs/jobready-work/', 'programs/jobready-campus/', 'impact/', 'our-model/', 'contact/']) {
        await open(page, route);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, route || 'home').toBeLessThanOrEqual(0);
      }
    });
  }

  // WP38 (cycle-15 review): the two Track Record tiles are gone from Home, so there is no pair of figures to start level; the copy column is what the band holds, and it fits at both widths
  test('the Home Track Record band holds its copy and its logos and no figure tile, with no sideways scroll at 1280 or 390', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, '');
      await expect(page.locator('#guide .stat')).toHaveCount(0);
      await expect(page.locator('#guide .guide__copy')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${vp.width}px`).toBe(true);
    }
  });
});
