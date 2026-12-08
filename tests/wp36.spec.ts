import { expect, test, type Page } from '@playwright/test';
import { titleCase } from '../src/lib/titleCase.mjs';
import { DESKTOP, MOBILE, open } from './support/browser';

/**
 * WP36 behaviors (cycle-13 whole-site reviews, GPT-6.1 Sol, GLM 5.3 and Kimi K3): each figure is stated once on a page (Home's income and reach slides, Development Partners' Kosovo result,
 * Governments' 30,000+), the Investors evidence band is three sentences and three links with no case-study cards and no sector taxonomy, the audience pages state their pains as outcomes, the cost
 * and safeguarding answers are one line with a link on the route pages, and the smaller wording fixes (Contact, TalentLEAP, YouthWIDE, SuperKids, the option bands, the contract-scope tag, the dating line).
 * Retrospective coverage (the owner exempted this project from test-first work); each test states one observable behavior of the built site (run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp36.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const hrefs = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const sentences = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z“])/).filter(Boolean);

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

/** The answer text of one FAQ item on the page. */
const answerOf = async (page: Page, question: string) => compact(await page.locator('#faq details, #faqs details', { has: page.locator('summary', { hasText: question }) }).first().locator('.faq__a').textContent());

test.describe('Home: each figure once', () => {
  // WP42 (cycle-19 review): the government slide is second, so the survey, program-result, speed and reach slides are the third to the sixth
  test('slide 3 shows the income result only; the 78.3% is the hero’s survey card', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const slide = page.locator('[data-hs-slide]').nth(1);
    await expect(slide.locator('h3')).toHaveText('Surveyed Completers Report Higher Income');
    await expect(slide.locator('.hs__stat')).toHaveCount(1);
    expect(await slide.locator('.hs__stat').getAttribute('data-fact')).toBe('OC-03');
    expect(compact(await slide.textContent())).not.toContain('78.2');
    await expect(page.locator('.hh__card[data-fact="OC-01"]')).toContainText('78.3%');
    expect(count(await mainText(page), '78.3%'), 'the 78.3% is stated once on Home').toBe(1);
  });

  // WP38 (cycle-15 review) and WP45 (cycle-21 review) had a reach slide ("Programs in 15 Countries and Territories", SC-03's detail line, no tile). WP53 (owner decision 2026-10-16): that slide is gone. The 130,000+ and the 16 countries and territories
  // are the hero's reach card alone (SC-16), stated once.
  test('the reach slide is gone; the 130,000+ and the 16 countries and territories are the hero’s reach card, stated once', async ({ page }) => {
    await open(page, '');
    expect(compact(await page.locator('#results').textContent())).not.toMatch(/Programs in 1[567] Countries and Territories/);
    await expect(page.locator('.hh__card[data-fact="SC-16"]')).toContainText('130,000+');
    await expect(page.locator('.hh__card[data-fact="SC-16"]')).toContainText('16 countries and territories');
    expect(count(await mainText(page), '130,000+'), 'the 130,000+ is stated once on Home').toBe(1);
    expect(count(await mainText(page), 'countries and territories'), 'the 16 countries and territories are stated once on Home').toBe(1);
  });

  // WP38 (cycle-15 review), WP41 (cycle-18 reviews), WP43 (cycle-20 review), WP45 to WP48 (cycles 21 to 23) and WP51 (cycle-26 review) shaped the speed slide ("Most Surveyed New Earners Were Earning by Six Months After the Course": the finding, no percentage, the
  // 58.8% in a tile). WP53 (owner decision 2026-10-16): that slide is gone and its finding is the survey slide's ONE body line, tied to OC-05 (tests/wp53.spec.ts). WP54 (cycle-28 review): the line leads with its base, "Of the 172 surveyed completers who
  // first earned during or after training, 58.7% ...", and no longer uses the register's term "surveyed new earners" (tests/wp54.spec.ts).
  test('the survey slide’s body line states the 55.9% with its base ("the 222 surveyed completers who first earned during or after training"), tied to OC-05; no slide carries the former speed heading', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const slide = page.locator('[data-hs-slide]').nth(1);
    await expect(slide.locator('h3')).toHaveText('Surveyed Completers Report Higher Income');
    expect(await slide.locator('h3').getAttribute('data-fact')).toBe('OC-03');
    await expect(slide.locator('.hs__lead')).toHaveCount(1);
    expect(await slide.locator('.hs__lead').getAttribute('data-fact')).toBe('OC-05');
    expect(compact(await slide.locator('.hs__lead').textContent())).toContain('55.9%');
    expect(compact(await slide.locator('.hs__lead').textContent())).toContain('the 222 surveyed completers who first earned during or after training');
    expect(compact(await page.locator('#results').textContent())).not.toContain('Most Surveyed New Earners Were Earning');
  });

  test('slide 4 names the base of every result and no line calls the Korail result "in work"', async ({ page }) => {
    await open(page, '');
    // WP166-A (marketing review R1-11): the slides run evidence, survey outcomes, program results, government (old slide 2 is now 4, 3 is 2, 4 is 3)
    const lines = await page.locator('[data-hs-slide]').nth(2).locator('.hs__lines li').evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
    // WP50 (cycle-25 review, item 10): WSDFM is the second of four programs, with its base and the qualifier "program records, not trial data" (tests/wp50.spec.ts); WP60 (cycle-32 review, Claude S4): "program records; trial studied 833"
    expect(lines).toEqual([
      'Women in Online Work, Kosovo (2016–2017): 68% in work (102 of 150).',
      'WSDFM: 711 of 1,000 enrolled in work (71%).',
      'UNDP YES, Korail (2017): 67% of the 350 enrolled found a first job within three months.',
      'Her Power: 372 of 800 tracked in work (47%); 2,400 trained directly.',
    ]);
    expect(lines[2]).not.toMatch(/in work/);
  });

  // WP38 (cycle-15 review): Home's band was three short cards with Title Case headings. WP166-A (marketing review R1-17): the band, and with it this test, is gone; its first card's sentence is the
  // Mechanism's "What We Deliver" text (tests/wp38.spec.ts), and the title-case gate checks every heading still on Home.

  test('the carousel keeps its layout: slides share one height box at 1280 and 390 and no slide leaves more than 48 px unused', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, '');
      const gaps = await page.evaluate(async () => {
        const slides = Array.from(document.querySelectorAll('[data-hs-slide]'));
        const out: number[] = [];
        for (let i = 0; i < slides.length; i++) {
          (document.querySelectorAll('[data-hs-dot]')[i] as HTMLElement).click();
          await new Promise((r) => setTimeout(r, 450));
          const active = document.querySelector('[data-hs-slide].is-active')!;
          const controls = document.querySelector('[data-hs-bar]')!;
          const parts = Array.from(active.querySelectorAll('.hs__copy, .hs__visual')).filter((el) => el.getBoundingClientRect().height > 0);
          out.push(Math.round(controls.getBoundingClientRect().top - Math.max(...parts.map((el) => el.getBoundingClientRect().bottom))));
        }
        return out;
      });
      for (const [i, g] of gaps.entries()) expect(g, `${vp.width}px, slide ${i + 1}: unused space under the content`).toBeLessThanOrEqual(48);
    }
  });
});

test.describe('Development Partners and Governments: each figure once', () => {
  test('Development Partners: the Kosovo result (102 of 150) is stated once, on its Proof in Practice card; the glance’s program-record tile is UNDP YES, Korail', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    expect(count(await mainText(page), '102 of 150')).toBe(1);
    await expect(page.locator('#cases article', { hasText: '102 of 150' })).toHaveCount(1);
    // WP49 (cycle-24 review): the ">4×" tile (RC-06a) was the glance's fourth tile (it stood under a "More Results" heading alone); WP52 (cycle-27 review, Kimi M2): it is the +10.3 tile's note now, so the glance is three tiles; tests/wp49.spec.ts, tests/wp52.spec.ts
    expect(await page.locator('#glance .pg__lead a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]))).toEqual(['RC-02', 'OC-01', 'PR-03']);
    const tile = page.locator('#glance .pg__lead a[data-fact="PR-03"]');
    await expect(tile.locator('[data-evidence="Program Record"]')).toHaveCount(1);
    await expect(tile).toContainText('67%');
    // WP48 (cycle-23 review): "three months", not "3 months", in prose labels (tests/wp48.spec.ts)
    await expect(tile).toContainText('of the 350 enrolled in UNDP YES, Korail (2017), found their first job within three months');
    expect(await tile.getAttribute('href')).toMatch(/\/impact\/case-studies\/undp-yes-korail\/$/);
  });

  // WP53 (owner follow-up, 2026-10-16): "local, remote and global work" is said once, in the card's title; the text is "Placement support and outcome tracking for 12 months after each course." (tests/wp53.spec.ts)
  test('Development Partners: the mechanism card says "Placement support ..." with its 12 months of outcome tracking, not "Placement into local ..."', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    const card = page.locator('#mechanism').getByText('Placement support, then outcome tracking for 12 months after each course.');
    await expect(card).toHaveCount(1);
    expect(await mainText(page)).not.toMatch(/Placement into local/);
  });

  test('Governments: the 30,000+ is stated once, in Results at a Glance; the Track Record band has no stat tile, the NU statement and the contracts table stay', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    expect(count(await mainText(page), '30,000+')).toBe(1);
    await expect(page.locator('#glance li', { hasText: '30,000+' })).toHaveCount(1);
    await expect(page.locator('#guide .fs, #guide [data-fact="SC-06"], #guide .stat')).toHaveCount(0);
    await expect(page.locator('#guide')).toContainText('National University’s official training partner');
    await expect(page.locator('#contracts tbody tr')).toHaveCount(5);
  });

  test('Governments: the glance tile reads "people in the training and curriculum scopes of five government contracts"; "What Your Agency Gets" speaks of outcomes and the agreed scorecard', async ({ page }) => {
    await open(page, 'partner-with-us/governments/');
    await expect(page.locator('#glance li', { hasText: '30,000+' }).locator('.pg__desc')).toHaveText('people in the training and curriculum scopes of five government contracts');
    // WP39 (cycle-16 review): the features band is three short cards; the second one keeps "Spending Measured Against Outcomes" and the budget "assessed against the agreed scorecard"
    const card = page.locator('#features li.card', { has: page.locator('h3', { hasText: 'Spending Measured Against Outcomes' }) });
    await expect(card).toHaveCount(1);
    expect(compact(await card.locator('.card__text').textContent())).toContain('Spending is reported against the agreed scorecard.'); // WP161-A (A-29): it read "Your budget is assessed against the agreed scorecard."
    expect(await mainText(page)).not.toMatch(/judged against verified outcomes|Spending tied to verified outcomes/);
  });
});

test.describe('Partner with Us hub', () => {
  // WP51 (cycle-26 review): the hero button, which read "Choose Your Route", reads "See Partnership Routes" (same anchor); "Choose Your Route" is on no page now (tests/wp51.spec.ts)
  test('"See Partnership Routes" is the hero button only; the route cards’ label is "Partnership Routes" and the H2 is unchanged', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('#hero .btn')).toHaveText('See Partnership Routes');
    await expect(page.locator('#audiences .eyebrow').first()).toHaveText('Partnership Routes');
    await expect(page.locator('#audiences h2')).toHaveText('Which Route Is Yours?');
    expect(count(await mainText(page), 'See Partnership Routes')).toBe(1);
    expect(count(await mainText(page), 'Choose Your Route')).toBe(0);
  });
});

test.describe('Investors', () => {
  const EVIDENCE =
    'A randomized trial of CodersTrust’s WSDFM program found women offered a place were 10 percentage points more likely to be employed. Among surveyed completers, employment was 78.3% at the December 2026 survey, up from 49.2% before training. Youth-program outcomes are not platform outcomes.';

  test('Independent Evidence is three sentences tied to RC-02 and OC-01, then three links; no chart, tile, table or case-study card', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const band = page.locator('#proof-band');
    await expect(band).toHaveCount(1);
    await expect(band.locator('h2')).toHaveText('Evidence from the Youth Programs');
    // WP175 (owner decision Q3 (a) of 2026-11-28: every C7 opens with the one-line trial lead): the first sentence is the band's lead line (TRIAL_LEAD, RC-01 and RC-02), the survey sentence and the qualifier its next line
    // (OC-01); the three sentences are unchanged
    const body = band.locator('p.lead');
    await expect(body).toHaveCount(1);
    const [lead, ...rest] = sentences(EVIDENCE);
    expect(compact(await body.textContent())).toBe(lead);
    expect(await body.getAttribute('data-fact')).toBe('RC-01 RC-02');
    expect(compact(await band.locator('p.ie__more').textContent())).toBe(rest.join(' '));
    expect(await band.locator('p.ie__more').getAttribute('data-fact')).toBe('OC-01');
    expect(sentences(EVIDENCE)).toHaveLength(3);
    expect(await texts(page, '#proof-band a')).toEqual(['Impact Survey 2026', 'The Randomized Trial', 'Case Studies']);
    expect((await hrefs(page, '#proof-band a')).map((h) => h.replace(/^.*\/ctg\//, ''))).toEqual(['impact/outcomes-2026/', 'impact/independent-evaluation/', 'impact/case-studies/']);
    await expect(band.locator('svg:not(.icon), .stat, .ba, .ba__data, table, [data-plain-line], article')).toHaveCount(0);
    await expect(page.locator('#cases')).toHaveCount(0);
    expect(await band.getAttribute('class')).toMatch(/band--klein/);
  });

  test('the youth-program line is said once on the page, and the trial, the 78.3% and the 49.2% are stated once', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const text = await mainText(page);
    expect(count(text, 'Youth-program outcomes are not platform outcomes.')).toBe(1);
    expect(count(text, '10 percentage points')).toBe(1); // WP172 (owner decision 2026-11-27): the published study's figures (it was 10.3)
    expect(count(text, '78.3%')).toBe(1);
    expect(count(text, '49.2%')).toBe(1);
    expect(text).not.toMatch(/BIGD|For every 100 women|Chart data|Control Group/);
  });

  test('"The Sectors Involved" is gone from the mechanism band; the band keeps its model blocks and its link', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    expect(await mainText(page)).not.toMatch(/Sectors Involved|four sectors|freelance marketplaces and job sites/);
    // WP39 (cycle-16 review): the band carried no "Our Approach" statement (tests/wp39.spec.ts). WP175 (owner decision Q5 of 2026-11-28): it opens with the crafted statement for impact investors again, once
    await expect(page.locator('#mechanism .pos__text')).toHaveCount(1);
    expect(compact(await page.locator('#mechanism .pos__text').textContent())).toMatch(/^Impact investors look for platforms/);
    await expect(page.locator('#mechanism').getByRole('link', { name: 'How Our Model Works' })).toHaveCount(1);
    expect(await texts(page, '#mechanism h3'), 'the four model blocks are the band’s only sub-headings').toEqual(['Courses, Supported Cohorts and University Programs', 'Jobs, Freelance Work and Gigs', 'Career Paths and Continuing Development', 'A Digital Delivery Platform']);
  });

  // WP175 (owner decision Q3 (a) of 2026-11-28: the trial leads C7): the evidence band opens C7 and "Contracts and Recognition" (#reach) follows it, directly before the features band
  test('no two dark bands meet, and the evidence band leads C7, before the reach band, which the features band follows', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main .band[id]')).map((b) => ({ id: b.id, dark: /band--(klein|deep-ink)/.test(b.className) })));
    for (let i = 1; i < order.length; i++) expect(order[i].dark && order[i - 1].dark, `${order[i - 1].id} then ${order[i].id}`).toBe(false);
    const ids = order.map((o) => o.id);
    expect(ids.indexOf('reach')).toBe(ids.indexOf('proof-band') + 1);
    expect(ids.indexOf('features')).toBe(ids.indexOf('reach') + 1);
  });
});

test.describe('Foundations', () => {
  // WP62 (cycle-34 review, Grok, GPT-6.1 Sol and Gemini): the fourth tile is a program record, the WSDFM one (PR-01), in place of the +$27 tile (RC-04: "estimated monthly income gain for women offered a place in CodersTrust’s WSDFM program, compared with the control group"),
  // which the trial's +10.3 already shared the glance with; tests/wp62.spec.ts. WP65 (cycle-37 review): it is the UNDP YES, Korail record (PR-03) now, because "711 of 1,000" is on the Proof in Practice card below (tests/wp65.spec.ts)
  test('the fourth tile is a program record, the UNDP YES, Korail one: "67%", "... in UNDP YES, Korail (2017), found their first job within three months", tagged Program Record', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const tile = page.locator('#glance .pg__lead a[data-fact~="PR-03"]');
    await expect(tile).toHaveCount(1);
    await expect(tile.locator('.pg__value')).toHaveText('67%');
    await expect(tile.locator('.pg__desc')).toHaveText('of the 350 enrolled in UNDP YES, Korail (2017), found their first job within three months');
    await expect(tile.locator('[data-evidence="Program Record"]')).toHaveCount(1);
    await expect(page.locator('#glance a[data-fact~="PR-01"]')).toHaveCount(0);
    await expect(page.locator('#glance a[data-fact~="RC-04"]')).toHaveCount(0);
  });
});

test.describe('Contact', () => {
  // WP38 (cycle-15 review): the shared sentence says "a program scope, designed with you" (a "first cohort" was one kind of scope; the sentence is for four routes)
  // WP54 (cycle-28 review, GPT-6.1 Sol G7): the recap is four short lines ("Program partners: ...", tests/wp54.spec.ts); the program-scope sentence and the two grants stay.
  test('step 3 names foundations’ two grants; the program partners share the program-scope sentence', async ({ page }) => {
    await open(page, 'contact/');
    expect(compact(await page.locator('#next .steps__item').nth(2).textContent())).toContain(
      'Program partners: a program scope, designed with you. Foundations: a cohort grant designed with you, or a platform-grant discussion. Employers: a needs assessment, or a talent request scoped against the candidate pool.',
    );
    const third = compact(await page.locator('#next .steps__item').nth(2).textContent());
    expect(third).toContain('Impact investors: the deck and data room, under NDA.');
    expect(third).not.toMatch(/governments, foundations, universities/);
  });

  // WP42 (cycle-19 review): the group is "Educate, Hire or Train" (it also holds the universities and the schools)
  test('"Educate, Hire or Train" has a Schools and Education Partners route that reuses SuperKids’ inquiry (same address, same prefilled subject)', async ({ page }) => {
    await open(page, 'contact/');
    const group = page.locator('.ct-group', { has: page.getByRole('heading', { level: 3, name: 'Educate, Hire or Train' }) });
    expect(await group.locator('h4').evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()))).toEqual([
      'Universities and Colleges',
      'Employers: Train Your Team',
      'Employers: Hire Talent',
      'Schools and Education Partners',
    ]);
    const card = group.locator('.ct-route', { has: page.getByRole('heading', { level: 4, name: 'Schools and Education Partners' }) });
    await expect(card).toContainText('Explore coding, robotics and digital art for your learners.');
    const href = (await card.locator('a.btn').first().getAttribute('href')) ?? '';
    expect(href).toMatch(/^mailto:contact@coderstrust\.global\?/);
    expect(decodeURIComponent(href)).toContain('SuperKids discovery session request');
    await open(page, 'programs/superkids/');
    expect(await page.locator('#hero a.btn').first().getAttribute('href')).toBe(href);
  });
});

test.describe('TalentLEAP and YouthWIDE', () => {
  test('TalentLEAP’s opening no longer implies several levels are taught: Competent is the published first level, Proficient and Expert are planned', async ({ page }) => {
    await open(page, 'our-model/talentleap/');
    const lead = compact(await page.locator('.lf-head .lead').textContent());
    expect(lead).toBe(
      // WP163 (owner answers of 3 November 2026): no level is labelled planned (it said "The first published TalentLEAP level is Competent; Proficient and Expert levels are planned.")
      // WP166-B (marketing review R2-34): the opening leads with the difference (it said "TalentLEAP organizes learning around assessed skill units and career paths. Its levels run from Competent to Proficient and Expert.
      // Learners move through three stages, Learn, Earn and Prosper, with three months of milestone-based mentoring after the course.").
      'TalentLEAP organizes learning around skill units that are assessed, not around hours attended alone. Levels run from Competent to Proficient and Expert, and three months of milestone-based mentoring follow the course.', // WP64 (cycle-36 review, Claude): it said "Competent is the published first level; Proficient and Expert are planned."
    );
    expect(lead).not.toMatch(/graduated|taught/);
    expect(compact(await page.locator('meta[name="description"]').getAttribute('content'))).not.toMatch(/graduated levels/);
  });

  test('YouthWIDE: the Bangladesh band says "Designed for delivery through existing government digital labs and colleges", and the glance replaces "hub-and-spoke"', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    await expect(page.locator('#governments .sh__lead')).toHaveText('Designed for delivery through existing government digital labs and colleges.'); // WP150: the tile caption alone says "lab access and seats are confirmed per program"
    const row = page.locator('main').getByText('a central team coordinating local labs for larger programs');
    await expect(row).toHaveCount(1);
    expect(await mainText(page)).not.toMatch(/hub-and-spoke|the country already has/i);
  });

  test('YouthWIDE: "Our Approach" is the two shared sentences with the program as subject, and opens the band', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    await expect(page.locator('#mechanism .pos__label')).toHaveText('Our Approach');
    await expect(page.locator('#mechanism .pos__text')).toHaveText('Funders and agencies want a program they can start in one country and grow on its results. YouthWIDE combines training, mentoring and placement support in one delivery model, with monthly reports to partners and an independent randomized trial of an earlier CodersTrust program behind it.'); // WP155 (Polish 1): was "... placement support in existing labs and colleges. ..."; the band's "How We Reach Them" card says where and who teaches
    expect(await page.locator('#mechanism .pos').getAttribute('data-fact')).toBe('IN-02 PD-01 PD-08 RC-01'); // WP175 (owner decision Q5 of 2026-11-28): re-pinned to the crafted statement (POSITIONING; scripts/check-facts.mjs POSITION_WHOLE_STATEMENT): a country program (IN-02), the trial of an earlier program (RC-01)
    // WP44 (cycle-21 review): Foundations is declared whole too, with its own two sentences (tests/wp44.spec.ts), not the audience sentence it had here
    await open(page, 'partner-with-us/foundations/');
    expect(compact(await page.locator('#mechanism .pos__text').textContent())).toBe('Foundations and CSR teams want each grant to change what young people earn, with evidence that it did. A YouthWIDE cohort grant funds training, mentoring and placement support against a pilot scorecard agreed in advance; a JobReady platform grant funds CodersTrust’s digital learning and earning platform.');
  });
});

test.describe('the ranked pains are statements, not questions', () => {
  const PAGES: [string, string[]][] = [
    // WP166-B (marketing review R3-40): "Graduates Struggle to Find Work" is gone from Governments (the 19M+ tile, PX-02, states the graduates' pain), so two pains are left (it was three).
    // WP175 (owner decision Q4 (a) of 2026-11-28): it is P1 again, so the page states three ranked pains (CMF C2b, matched 1:1 by C8)
    ['partner-with-us/governments/', ['Graduates Struggle to Find Work', 'Training Budgets Do Not Show Up as Earnings', 'Trainer and Curriculum Capacity Takes Time to Build']],
    // WP49 (cycle-24 review): the first two Development Partners pains were broad sector conclusions; they say what the partner needs (tests/wp49.spec.ts)
    ['partner-with-us/development-partners/', ['Training Must Connect to Paid Work', 'Barriers Can Interrupt Training', 'Outcomes Are Hard to Audit']],
    // WP50 (cycle-25 review): the first Foundations pain is "Earnings Must Be Tracked, Not Only Training Hours" (it was "Grants Buy Training Hours, but Rarely Earnings"; tests/wp50.spec.ts)
    ['partner-with-us/foundations/', ['Earnings Must Be Tracked, Not Only Training Hours', 'Independent Evidence Is Hard to Find', 'Accountability Must Keep Pace with Scale']],
    // WP46 (cycle-22 review): Universities states two pains; the employers' pain is the 72% tile directly below them
    // WP166-B (marketing review R3-40): "Degree Holders Struggle to Find Work" is gone (the 19M+ tile, PX-02, states it), so one pain is left (it was two).
    ['partner-with-us/universities/', ['Placement Results Are Hard to Publish']],
    // WP166-B (marketing review R3-30): the third Employers pain is "AI Skills Carry a Wage Premium" (PX-08; it was "Your Teams Need Upskilling for AI Workflows", which restated the second).
    ['partner-with-us/employers/', ['You Struggle to Find the Digital Talent You Need', 'Hiring Alone Does Not Close the Gap', 'AI Skills Carry a Wage Premium']],
  ];
  for (const [route, titles] of PAGES) {
    test(`${route}: ${['one', 'two', 'three'][titles.length - 1]} Title Case statement${titles.length === 1 ? '' : 's'}, none a question, and no answer line that repeats its title`, async ({ page }) => {
      await open(page, route);
      expect(await texts(page, '.gp__q')).toEqual(titles);
      for (const t of titles) expect(t, t).toBe(titleCase(t));
      const items = await page.locator('.gp__pains li').evaluateAll((lis) => lis.map((li) => ({ q: li.querySelector('.gp__q')?.textContent?.trim() ?? '', a: li.querySelector('.gp__a')?.textContent?.trim() ?? null })));
      for (const { q, a } of items) {
        expect(q, q).not.toMatch(/\?$|^(Why|Where|How|Who|What|When)\b/);
        if (a !== null) expect(a.toLowerCase().replace(/\.$/, ''), `${q}: the line under it adds something`).not.toBe(q.toLowerCase());
      }
    });
  }

  test('Home, YouthWIDE and Local Partners keep their outcome statements', async ({ page }) => {
    for (const route of ['', 'programs/youthwide/', 'partner-with-us/local-partners/']) {
      await open(page, route);
      const qs = await texts(page, '.gp__q');
      expect(qs.length, route || 'home').toBe(3);
      for (const q of qs) expect(q).not.toMatch(/\?$/);
    }
  });
});

test.describe('cost and safeguarding: full on the hub, one line and a link on the route pages', () => {
  const COST = 'Pricing is set per program; we share an indicative budget in the discovery session. See what a partnership includes.';
  // WP49 (cycle-24 review): Governments' action is a ministry briefing, so its one-line answer says "in the briefing" (Q8-government; tests/wp49.spec.ts)
  const COST_GOVERNMENTS = 'Pricing is set per program; we share an indicative budget in the briefing. See what a partnership includes.';
  // WP166-B (marketing review R3-22): Development Partners' cost answer carries the page's accountability commitment (ACCOUNTABILITY, PD-11), which was an orphan callout after the options; the one pricing line and the link stay.
  const COST_DEV = 'Pricing is set per program; we share an indicative budget in the discovery session. Every pilot is judged against its scorecard, including cost per completer and per verified outcome, with thresholds agreed with you before the first cohort starts. See what a partnership includes.';
  const SAFE = 'Safeguarding and data protection are specified for each program and agreed before enrollment. See how we handle them.';

  for (const route of ['partner-with-us/development-partners/', 'partner-with-us/governments/', 'partner-with-us/foundations/', 'partner-with-us/universities/']) {
    test(`${route}: "What Does It Cost?" is one line and links to the hub FAQ; the FAQ JSON-LD says the same words`, async ({ page }) => {
      await open(page, route);
      const answer = await answerOf(page, 'What Does It Cost?');
      const COST_HERE = route === 'partner-with-us/governments/' ? COST_GOVERNMENTS : route === 'partner-with-us/development-partners/' ? COST_DEV : COST;
      expect(answer).toBe(COST_HERE);
      const link = page.locator('#faq details', { has: page.locator('summary', { hasText: 'What Does It Cost?' }) }).locator('.faq__a a');
      await expect(link).toHaveText('See what a partnership includes.');
      expect(await link.getAttribute('href')).toMatch(/\/partner-with-us\/#faqs$/);
      const ld = (await faqJsonLd(page)).find((q) => q.name === 'What Does It Cost?');
      expect(ld?.text).toBe(COST_HERE);
      expect(await mainText(page)).not.toMatch(/standard inclusions are outreach and selection|Supported youth cohorts include (outreach and selection, )?training/i);
    });
  }

  for (const route of ['partner-with-us/foundations/', 'partner-with-us/local-partners/', 'programs/superkids/']) {
    test(`${route}: the safeguarding answer is one line and links to the governance page; the FAQ JSON-LD says the same words`, async ({ page }) => {
      await open(page, route);
      const answer = await answerOf(page, 'What About Safeguarding and Data Protection?');
      expect(answer).toBe(SAFE);
      const link = page.locator('#faq details, details.faq__item', { has: page.locator('summary', { hasText: 'What About Safeguarding' }) }).locator('.faq__a a');
      await expect(link).toHaveText('See how we handle them.');
      expect(await link.getAttribute('href')).toMatch(/\/about\/governance\/#safeguarding$/); // WP161-A (A-30): it lands on the safeguarding section
      const ld = (await faqJsonLd(page)).find((q) => q.name === 'What About Safeguarding and Data Protection?');
      expect(ld?.text).toBe(SAFE);
      expect(await mainText(page)).not.toContain('Guardian consent and supervision apply');
    });
  }

  // WP45 (cycle-21 review): the hub's FAQ block is two questions (the country and the cost); the full safeguarding answer is gone from it (the due-diligence view and Governance state it; tests/wp45.spec.ts)
  test('the Partner with Us hub keeps the full cost answer (three sentences) and no longer prints the full safeguarding answer', async ({ page }) => {
    await open(page, 'partner-with-us/');
    // WP145: the hub's program-scope sentence closes this answer on the page; the answer proper (and its FAQ JSON-LD) is checked here.
    const cost = (await answerOf(page, 'What Does It Cost?')).replace(' Inclusions, exam terms and reporting on this page are agreed in the program scope.', '');
    // WP41 (cycle-18 review): the list is scoped to supported youth cohorts; WP43 (cycle-20 review): "Supported youth cohorts include training, certification exam preparation and the exam fee, …"; WP45: "… include outreach and selection, training, …"
    expect(cost).toContain('Supported youth cohorts include outreach and selection, training, certification exam preparation and one exam fee per trainee (any further attempts set per program)');
    expect(sentences(cost).length).toBeLessThanOrEqual(3);
    expect(await mainText(page)).not.toContain('Guardian consent and supervision apply to anyone under 18');
    const ld = await faqJsonLd(page);
    expect(ld.find((q) => q.name === 'What Does It Cost?')?.text).toBe(cost);
    expect(ld.find((q) => q.name === 'What About Safeguarding and Data Protection?')).toBeUndefined();
  });

  test('the other cost and "Will This Work in Our Country?" answers are untouched', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    expect(await answerOf(page, 'What Does It Cost?')).toContain('confirm it after the needs assessment');
    await open(page, 'partner-with-us/governments/');
    expect(await answerOf(page, 'Will This Work in Our Country?')).toContain('We test local employer demand, lab access and facilitator supply first and choose each country’s tracks with local partners.'); // WP63 (cycle-35 review, GPT-6.1 Sol G2)
  });

  // WP37 (cycle-14 review): Development Partners no longer restates the three program figures (its Proof in Practice band, directly above, shows them): a page variant of Q6 (tests/wp37.spec.ts)
  test('Development Partners: "Can You Reach Women and Other Priority Groups?" is three plain sentences', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    const answer = await answerOf(page, 'Can You Reach Women and Other Priority Groups?');
    expect(answer).toBe(
      // WP48 (cycle-23 review): "we have early delivery experience and" is gone (tests/wp48.spec.ts)
      'Our women-focused programs report work outcomes; see Proof in Practice above. For other priority groups, we measure outcomes in each pilot. The randomized trial studied women in Bangladesh with at least a Secondary School Certificate (SSC), most of them aged 18–35, so it does not speak to other groups.',
    );
    expect(sentences(answer)).toHaveLength(3);
    expect((await faqJsonLd(page)).find((q) => q.name === 'Can You Reach Women and Other Priority Groups?')?.text).toBe(answer);
  });
});

test.describe('SuperKids: two separate 20M+ targets, each labeled', () => {
  test('the DoICT and NCTB targets are labeled apart, and the page says they are agreement targets, not delivered reach', async ({ page }) => {
    await open(page, 'programs/superkids/');
    // WP166-B (marketing review R2-29): each agreement is one line, its scope (GV-08's words, from the two agreement cards, now gone) and its target (they read "DoICT agreement target: 20M+ students through
    // 9,000+ digital labs in Bangladesh." and "NCTB agreement target: 20M+ students.").
    expect(await texts(page, '.agree__fact p')).toEqual([
      'DoICT agreement, primary-school STEM and robotics: target of 20M+ students through 9,000+ digital labs in Bangladesh.', // WP64 (cycle-36 review, Kimi): the labs figure says where the labs are
      'NCTB agreement, competency-based experiential learning: target of 20M+ students.',
      'These are agreement targets, not delivered reach.',
    ]);
    expect(await page.locator('.agree__fact').getAttribute('data-fact')).toBe('GV-08');
    expect(count(await mainText(page), '20M+')).toBe(2);
  });
});

test.describe('option bands: program sizes are not a commitment', () => {
  // WP47 (cycle-22 review): a full sentence with its subject (it was "Program sizes, not a commitment: use the discovery session to choose ...")
  // WP166-B (marketing review R2-03): the reader's choice comes first, the disclaimer second (it was "These are program sizes, not commitments: in the discovery session you choose a starting scope for your goals,
  // country and delivery capacity.").
  const NOTE = 'You choose the starting scope in the discovery session, for your goals, country and delivery capacity. The sizes below are program sizes, not commitments.';

  // WP57 (cycle-29 review, Grok R5): Universities' "Choose Where to Start" has no size cards, so it carries no program-sizes note either (its lead is one line; tests/wp57.spec.ts)
  for (const route of ['', 'programs/jobready-campus/']) {
    test(`${route || 'Home'}: the option band opens with Home’s line`, async ({ page }) => {
      await open(page, route);
      expect(compact(await page.locator('#offer .sh__lead').textContent())).toContain(NOTE);
    });
  }

  // WP49 (cycle-24 review, item 28): a page that also carries the "What Does It Cost?" answer does not repeat its pricing sentence in the "Choose Where to Start" lead; Universities' lead is the note alone (tests/wp49.spec.ts)
  // WP51 (cycle-26 review): "Program options are shown without prices." described the website itself and is gone from JobReady@Campus' lead; the pricing statement under the options stays (tests/wp51.spec.ts)
  test('Universities’ lead is its one line, not the note (its cost answer is in the FAQ); JobReady@Campus’ lead is the note alone, and its pricing statement stays beside the options', async ({ page }) => {
    await open(page, 'partner-with-us/universities/');
    // WP135 (Opus High run 10, Polish 3) had folded the one-line band into the pilot band. WP175 (owner decision of 2026-11-28: CMF v3, every page keeps C11): "Start with One Campus" (#offer) is back, its lead the one
    // line (no program-sizes note), and the pilot band's first point is its dee46ac1^ line // WP132: tracks and labs are agreed in co-design (was "set in the discovery session")
    expect(compact(await page.locator('#offer .sh__lead').textContent())).toBe('Cohort size, tracks and labs are agreed in co-design.');
    expect(compact(await page.locator('#offer').textContent())).not.toContain(NOTE);
    expect(compact(await page.locator('.risk__item', { hasText: 'A Pilot Comes First' }).textContent())).toContain('Start with a first campus program and see its results.');
    await open(page, 'programs/jobready-campus/');
    expect(compact(await page.locator('#offer .sh__lead').textContent())).toBe(NOTE);
    await expect(page.locator('#offer [data-fact="PD-02"]')).toHaveCount(1);
  });
});

test.describe('one figure, one label: the 30,000+ is tagged "Contract Scope" everywhere', () => {
  // WP38 (cycle-15 review): Home's Track Record band has no tile for it any more; slide 2 (since WP42) states it and says "contract scope, not people trained" (tests/wp31.spec.ts)
  // WP166-B (marketing review R2-39): the JobReady Platform's "Contracted Scope" tile (#why .jr__whystat with SC-06) and its caveat are gone (the Governments page keeps them); the row for that tile is gone
  // with it, and the page is checked below for no 30,000+ and no Agreement status tag.
  const TILES: [string, string][] = [
    ['partner-with-us/governments/', '#glance li'],
    ['impact/', '#glance li'],
    ['partner-with-us/investors/', '#reach .ir__tile'],
  ];
  for (const [route, selector] of TILES) {
    test(`${route || 'Home'}: the tile that shows 30,000+ carries the Contract Scope evidence tag and no Agreement status tag`, async ({ page }) => {
      await open(page, route);
      const tile = page.locator(selector, { hasText: /(?<![\d,])30,000\+/ }); // not the 130,000+ learners (the total is a substring of that figure)
      await expect(tile).toHaveCount(1);
      await expect(tile.locator('[data-evidence="Contract Scope"]')).toHaveCount(1);
      await expect(tile.locator('[data-status]')).toHaveCount(0);
      await expect(page.locator('main [data-status="Agreement"]')).toHaveCount(0);
    });
  }

  test('our-model/jobready-platform/: no tile shows the 30,000+ (WP166-B, R2-39: the contract-scope tile is gone) and no Agreement status tag', async ({ page }) => {
    await open(page, 'our-model/jobready-platform/');
    await expect(page.locator('#why .jr__whystat', { hasText: /(?<![\d,])30,000\+/ })).toHaveCount(0);
    await expect(page.locator('main [data-status="Agreement"]')).toHaveCount(0);
  });
});

test.describe('dating lines', () => {
  // WP41 (cycle-18 review): the survey page's heading changed on October 15 (the survey's name moved to the eyebrow); its "Last updated" moved to October 20, 2026 with the refresh of its data (Impact Report 261014B); the source snapshot stays October 2026
  test('Impact Survey 2026 reads "Source snapshot: December 2026 · Last updated December 8, 2026"; no page says "Page last reviewed"', async ({ page }) => {
    await open(page, 'impact/outcomes-2026/');
    expect(compact(await page.locator('.lf-updated').textContent())).toBe('Source snapshot: December 2026 · Last updated December 8, 2026'); // Impact Report 261206C (2026-12-08); WP104; WP135: October 31; WP147: November 1 (the closing line and "On This Page" changed); WP161-A: November 3 (the rounding sentence); WP166-C: November 21
    for (const route of ['impact/independent-evaluation/', 'our-model/talentleap/', 'programs/youthwide/', 'programs/superkids/']) {
      await open(page, route);
      // WP166-B (marketing review R2-06): TalentLEAP's line is at the foot of the page (.tl__updated; it was .lf-updated in the header).
      expect(compact(await page.locator('.lf-updated, .updated, .tl__updated').first().textContent()), route).toMatch(/^Last updated [A-Z][a-z]+ \d{1,2}, 2026$/);
      expect(await mainText(page), route).not.toContain('Page last reviewed');
    }
  });

  test('TalentLEAP and SuperKids carry today’s date, the day their wording changed', async ({ page }) => {
    await open(page, 'our-model/talentleap/');
    // WP166-B (marketing review R2-06, R2-34): November 21 (it was November 3), and the line is at the foot of the page (.tl__updated; it was .lf-updated in the header).
    expect(compact(await page.locator('.tl__updated').textContent())).toBe('Last updated November 27, 2026'); // WP172 (2026-11-27): the trial tile and the FAQ's trial answer. WP112: TalentLEAP's wording last changed on 29 October (was 28 October, WP104); WP141 changed it on 1 November; WP154 on 2 November; WP163 on 3 November; WP166-B on 21 November
    await open(page, 'programs/superkids/');
    expect(compact(await page.locator('.updated').textContent())).toBe('Last updated November 28, 2026'); // WP175 (owner decision Q5 of 2026-11-28: the crafted C6 statement) moved it to 2026-11-28. WP166-B (marketing review R2, 21 November; it was November 2). WP143 moved it; WP104: SuperKids gained its consent line on 29 October
  });
});

test.describe('Employers', () => {
  test('the closing reassurance reads "A discovery session is a conversation, not a commitment." (WP129: it said "Your first step is a conversation, not a commitment."), as on the other pages', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    const cta = compact(await page.locator('#cta').textContent());
    expect(cta).toContain('A discovery session is a conversation, not a commitment.');
    expect(cta).not.toContain('Your first step is a conversation, not a commitment.');
    for (const route of ['partner-with-us/development-partners/', 'programs/jobready-work/']) {
      await open(page, route);
      expect(compact(await page.locator('#cta').textContent()), route).toContain('A discovery session is a conversation, not a commitment.');
    }
  });
});

test.describe('layout of the changed pages', () => {
  const ROUTES = [
    '',
    'partner-with-us/',
    'partner-with-us/development-partners/',
    'partner-with-us/governments/',
    'partner-with-us/foundations/',
    'partner-with-us/investors/',
    'partner-with-us/universities/',
    'partner-with-us/employers/',
    'partner-with-us/local-partners/',
    'contact/',
    'our-model/talentleap/',
    'programs/youthwide/',
    'programs/superkids/',
    'programs/jobready-campus/',
    'impact/',
  ];
  for (const vp of [DESKTOP, MOBILE]) {
    test(`no page this package changed scrolls sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ROUTES) {
        await open(page, route);
        expect(await noOverflow(page), `${route || 'home'} at ${vp.width}px`).toBe(true);
      }
    });
  }
});
