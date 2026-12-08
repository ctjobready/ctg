import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { fact } from '../src/data/facts';
import { BIGD_FULL, CONTRACT_FIGURES, EMPATHY, LOCAL_PARTNER_PAINS, NU_NOT_TRAINED, POSITIONING } from '../src/data/copy';
import { DESKTOP, MOBILE, open } from './support/browser';
import { listPages } from './support/pages';

/**
 * WP61 behaviors (cycle-33 whole-site reviews: GPT-6.1 Sol G1 to G6 and P1; Kimi K1, K2 and P1; GLM L4, L5, L6 and P1). Retrospective coverage (the owner exempted this project from test-first work);
 * each test states one observable behavior of the built site (run `npm run build` first, then `PORT=<port> npx playwright test tests/wp61.spec.ts --project=chromium`):
 *   - G1: Home slide 2 is three sentences (the contract scope; "Her Power, one of the five, trained 25,125 women nationally; CodersTrust trained 2,500 directly."; one National University sentence that ends with the qualifier), within the carousel’s height budget;
 *   - G2 (= Kimi K1): Employers and JobReady@Work have no empathy line ("You have roles to fill and teams that need AI skills for their daily work."); the bands open with the origin line / the credentials list;
 *   - G3: JobReady@Work’s "Our Approach" is one sentence, declared whole in scripts/check-facts.mjs, above the four cards;
 *   - G4: Local Partners’ first pain is "Curriculum and Certification Take Time to Build" (the C8 map to its card is intact);
 *   - G5: Independent Evaluation’s lead opens with the result, then says which program the trial evaluated;
 *   - G6: the Her Power case study’s learner card tells Maria Dewan’s story in two plain sentences (the story file is unchanged);
 *   - P1 (GPT-6.1 Sol): the WSDFM case study’s learner card shows Samina’s outcome line alone;
 *   - K2: the About page title is "About | CodersTrust";
 *   - P1 (Kimi): the badge on the 16-countries tiles of Programs and Investors says "Where We Have Worked";
 *   - L4: Outcomes 2026 "How to Read This Survey" names the respondents’ gender as well as their education;
 *   - L5: Governments’ glance runs trial, Her Power, Kosovo, then the contract scope;
 *   - L6: Contact has no partner logo band;
 *   - P1 (GLM): YouthWIDE’s "Where They Work" card is "Local, Remote and Global Work".
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const slide = (page: Page, n: number) => page.locator('[data-hs-slide]').nth([0, 3, 1, 2][n - 1]); // WP166-A (R1-11): n is the slide's position before the reorder (1 trial, 2 government, 3 survey, 4 program results); the carousel now runs trial, survey, program results, government

/** Built pages that are not archived news posts (those keep their original wording), with their HTML. */
const sitePages = () => listPages().filter((p) => !p.route.startsWith('/news/')).map((p) => ({ route: p.route, html: readFileSync(p.file, 'utf8') }));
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
/** The routes of the built site pages whose visible text contains any of these strings. */
const pagesWith = (...needles: string[]) => sitePages().filter((p) => needles.some((n) => visible(p.html).includes(n))).map((p) => p.route);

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
const EMPLOYERS = 'partner-with-us/employers/';
const WORK = 'programs/jobready-work/';
const LOCAL = 'partner-with-us/local-partners/';
const EVALUATION = 'impact/independent-evaluation/';
const GOVERNMENTS = 'partner-with-us/governments/';
const PROGRAMS = 'programs/';
const INVESTORS = 'partner-with-us/investors/';
const YOUTHWIDE = 'programs/youthwide/';
const CONTACT = 'contact/';

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G1 (GPT-6.1 Sol): Home slide 2 is three sentences with the same facts', () => {
  const LEAD =
    'Five government contracts with training and curriculum work scoped for 30,000+ people, not a count of completers. Her Power, one of the five, trained 25,125 women nationally, its full target; CodersTrust trained 2,400 directly. As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust.';

  test('the lead reads as above: the owner words "work scoped for" (WP47) and "onboarding 1.5M+ learners" (GV-12) stay, and the lead rests on GV-12, GV-01, GV-11 and SC-04', async ({ page }) => {
    await open(page, HOME);
    const lead = slide(page, 2).locator('.hs__lead');
    const text = compact(await lead.textContent());
    expect(text).toBe(LEAD);
    expect(text.split(/(?<=\.)\s+/)).toHaveLength(3);
    expect(text).not.toMatch(/[()—]/);
    expect(text).toContain('work scoped for 30,000+ people, not a count of completers.');
    expect(text).toContain('onboarding 1.5M+ of the university’s own learners');
    expect(text.endsWith('who are not learners trained by CodersTrust.')).toBe(true);
    expect(await lead.getAttribute('data-fact')).toBe('GV-12 GV-01 GV-11 SC-04');
    await expect(slide(page, 2).locator('h3')).toHaveText('Five Government Contracts and a National University Partnership');
  });

  test('the two Her Power counts are the register’s (GV-01 and GV-11 with GV-13) and each is on the slide once; the register’s GV-12 text is unchanged', async ({ page }) => {
    expect(CONTRACT_FIGURES).toEqual({ national: '25,125', direct: '2,400' });
    expect(fact('GV-12').text).toBe('Five government contracts with training and curriculum work scoped for 30,000+ people; official training partner of Bangladesh’s National University for digital career skills and credentials, onboarding 1.5M+ learners');
    await open(page, HOME);
    const text = compact(await slide(page, 2).textContent());
    expect((text.match(/25,125/g) ?? []).length).toBe(1);
    expect((text.match(/2,400/g) ?? []).length).toBe(1);
    expect((text.match(/1\.5M\+/g) ?? []).length).toBe(1);
  });

  test('the four sentences it replaced are on no built page, and no page says "curriculum scopes for 30,000+" (the wording the owner replaced in WP47)', () => {
    expect(pagesWith('This includes Her Power’s national program:', 'CodersTrust is also the official training partner of Bangladesh’s National University', 'They are National University’s own learners')).toEqual([]);
    expect(sitePages().filter((p) => /curriculum scopes (?:for|covering) 30,000\+/.test(p.html)).map((p) => p.route)).toEqual([]);
  });

  test('the shorter slide keeps the carousel’s height budget: no slide leaves more than 48 px unused at 1280 and 390, and nothing scrolls sideways', async ({ page }) => {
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
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G2 (GPT-6.1 Sol; Kimi K1): the Employers and JobReady@Work track-record bands have no empathy line', () => {
  const LINE = 'You have roles to fill and teams that need AI skills for their daily work.';

  test('the line is on no built page and is not the Employers or JobReady@Work empathy line (WP175: each has a fresh line)', () => {
    // WP175 (owner decision Q2 (a) of 2026-11-28): every C5 opens with an empathy line again, each page its own fresh line (EMPATHY has a key for every conversion page); the retired line is not one of them
    expect(Object.keys(EMPATHY)).toContain('employers');
    expect([EMPATHY.employers, EMPATHY.work]).not.toContain(LINE);
    for (const line of Object.values(EMPATHY)) expect(line).not.toContain('teams that need AI skills for their daily work');
    expect(pagesWith(LINE, 'teams that need AI skills for their daily work')).toEqual([]);
  });

  // WP166-B (marketing review R3-06, R3-29): the band is headed "Employers and Partners We Work With", so the origin line keeps "Since 2014" (it read "From a Copenhagen launch ..." under "We’ve Built This Path
  // Since 2014"), and the TalentLEAP method line closes How It Works instead of following the origin line ("Our TalentLEAP method organizes skills into career paths. How TalentLEAP Works").
  // WP175 (owner decision Q2 (a) of 2026-11-28: every C5 runs empathy → ORIGIN → authority → method): the band opens with its own fresh empathy line (not the line WP61 retired) and ends with JobReady@Work's method line
  // (needs assessment, IN-10); How It Works no longer prints the TalentLEAP line (the method is said once, and JobReady@Work is not the TalentLEAP path, WP161 A-37)
  test('Employers: the band opens with its WP175 empathy line and the origin line, and ends with the JobReady@Work method line; the delivered figure and the logo strip stay', async ({ page }) => {
    await open(page, EMPLOYERS);
    await expect(page.locator('#guide p.lead')).toHaveCount(1);
    expect(await page.locator('#guide .pg__copy').evaluate((el) => Array.from(el.children).map((c) => (c.textContent ?? '').replace(/\s+/g, ' ').trim()))).toEqual([
      EMPATHY.employers,
      'From a Copenhagen launch to work in 16 countries and territories.', // WP166-B (marketing review R3-06): Employers' band is headed "Employers and Partners We Work With"; its signed-agreement sentence carries "since 2014" (WP66), so the origin line is the year-less one it printed before ("since 2014" once in the band, WP64)
    ]);
    expect(EMPATHY.employers).not.toBe('You have roles to fill and teams that need AI skills for their daily work.');
    expect(compact(await page.locator('#guide .pg__method--last').textContent())).toBe('JobReady@Work builds each program around a needs assessment.');
    await expect(page.locator('#mechanism .emp__method')).toHaveCount(0);
    expect(compact(await page.locator('#mechanism').textContent())).not.toContain('Our TalentLEAP method');
    await expect(page.locator('#guide .factstat[data-fact="SC-15"]')).toHaveCount(1);
    await expect(page.locator('#guide section.partners')).toHaveCount(1);
  });

  // WP175 (owner decision Q2 (a) of 2026-11-28: every C5 opens with an empathy line, then the one-line origin, then the authority, and ends with the method line): the band opens with a fresh empathy line
  // (EMPATHY.work; the line WP61 removed is not restored, tests/wp52.spec.ts) and the origin line before the credentials list, and the method line is the band's last line, under the logo strip.
  test('JobReady@Work: the band opens with the empathy and origin lines, then the credentials list (AWS, the ministry contract; WP104: AIvolve is an offering in the glance, not a list item); the method line closes it; the figure and the logo strip stay', async ({ page }) => {
    await open(page, WORK);
    await expect(page.locator('#guide p.lead')).toHaveText('You want your team’s training time to pay off in the work it does every day.'); // WP175 (it had none)
    await expect(page.locator('#guide p.lead')).not.toHaveText('You have roles to fill and teams that need AI skills for their daily work.');
    const kids = await page.locator('#guide .guide__copy').evaluate((el) => Array.from(el.children).map((c) => c.className));
    expect(kids).toEqual(['lead', 'guide__origin', 'guide__auth']); // WP175 (it was guide__auth, guide__method)
    expect(await page.locator('#guide > .container').evaluate((el) => (el.lastElementChild as HTMLElement).className)).toMatch(/\bguide__method\b/);
    // WP168-B (owner decision 2026-11-24: Akij Group may be named as a client): the Akij Group line (PA-12) leads the credentials, with its link to the 2023 post
    expect(await texts(page, '#guide .guide-list li')).toEqual([
      'Corporate training for Akij Group, a conglomerate based in Bangladesh (2021–2024: workplace productivity, advanced Excel, corporate communications). Read About the 2023 Training',
      'AWS Authorized Training Partner.',
      'Contract scope: ICT, networking and cybersecurity for 120+ professionals, for the Ministry of Power, Energy and Mineral Resources (via Bangladesh Petroleum Institute).',
    ]);
    await expect(page.locator('#guide .factstat[data-fact="SC-15"]')).toHaveCount(1);
    await expect(page.locator('#guide section.partners')).toHaveCount(1);
  });

  test('both bands fit at 1280 and 390', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      for (const route of [EMPLOYERS, WORK]) {
        await open(page, route);
        expect(await noOverflow(page), `${route} at ${vp.width}px`).toBe(true);
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G3 (GPT-6.1 Sol): JobReady@Work’s "Our Approach" is one sentence above the four cards', () => {
  // WP175 (owner decision Q5 of 2026-11-28): re-pinned to the crafted statement (POSITIONING; scripts/check-facts.mjs POSITION_WHOLE_STATEMENT); still one sentence (WP61)
  const STATEMENT = 'If your teams need AI and digital skills for their own roles, JobReady@Work builds the training around them, from needs assessment to workshops and progress evaluation, rather than offering a standard course.';

  test('the statement is the one sentence, in the source and on the page; the gate declares it whole for this page, independently of the source, and no longer lists an employer closing for it', async ({ page }) => {
    expect(POSITIONING.work.text).toBe(STATEMENT);
    expect(POSITIONING.work.facts).toEqual(['IN-10']);
    const gate = readFileSync(new URL('../scripts/check-facts.mjs', import.meta.url), 'utf8');
    const whole = /const POSITION_WHOLE_STATEMENT = \{([\s\S]*?)\n\};/.exec(gate)?.[1] ?? '';
    expect(whole).toContain(`'/programs/jobready-work/': '${STATEMENT}'`);
    // WP175: every statement is declared whole, Employers' too, so the gate keeps no employer closing (POSITION_EMPLOYER_CLOSING is gone)
    expect(gate).not.toContain('const POSITION_EMPLOYER_CLOSING');
    expect(whole).toContain(`'/partner-with-us/employers/': '${POSITIONING.employers.text}'`);
    await open(page, WORK);
    await expect(page.locator('#mechanism .pos__label')).toHaveText('Our Approach');
    const text = compact(await page.locator('#mechanism .pos__text').textContent());
    expect(text).toBe(STATEMENT);
    expect(text.split(/(?<=\.)\s+/)).toHaveLength(1);
    expect(await page.locator('#mechanism .pos').getAttribute('data-fact')).toBe('IN-10');
  });

  test('the four cards under it stay, in order, and the statement sits above them', async ({ page }) => {
    await open(page, WORK);
    expect(await texts(page, '#mechanism .model__label')).toEqual(['Scope', 'Deliver', 'Measure', 'Support']);
    expect(await texts(page, '#mechanism .model__title')).toEqual([
      'Needs Assessment, Then a Customized Solution',
      'Custom Curriculum and Interactive Workshops',
      'Progress Evaluation',
      'Post-Training Support and Measurable Outcomes',
    ]);
    const [pos, cards] = await Promise.all([page.locator('#mechanism .pos').boundingBox(), page.locator('#mechanism .model__list').boundingBox()]);
    expect(pos!.y + pos!.height, 'the statement is above the cards').toBeLessThanOrEqual(cards!.y);
  });

  test('the earlier two-sentence statement is on no built page (Employers keeps its own statement)', async ({ page }) => {
    expect(pagesWith('Each program starts with a needs assessment of your roles', 'CodersTrust offers JobReady@Work, training custom-developed for each organization')).toEqual([]);
    await open(page, EMPLOYERS);
    expect(compact(await page.locator('#mechanism .pos__text').textContent())).toBe(POSITIONING.employers.text);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G4 (GPT-6.1 Sol): Local Partners’ first pain says what CodersTrust adds, not a deficit', () => {
  const HEADING = 'Curriculum and Certification Preparation Take Time to Build'; // WP151 (it read "Curriculum and Certification Take Time to Build"; a bare "Certification" label)
  const BODY = 'A ready curriculum, trained facilitators and a route to industry certification take time and specialist support to build.';

  test('the pain is written once in sentence case in the source and set in Title Case on the page; P2 and P3 are unchanged', async ({ page }) => {
    expect(LOCAL_PARTNER_PAINS[0]).toEqual({ id: 'P1', name: 'Curriculum and certification preparation take time to build', text: BODY });
    await open(page, LOCAL);
    const pains = page.locator('#problem .gp__pains li');
    await expect(pains).toHaveCount(3);
    expect(await texts(page, '#problem .gp__q')).toEqual([HEADING, 'Missing Work-Entry Connections', 'Reporting and Accountability Demands']);
    expect(await texts(page, '#problem .gp__a')).toEqual([
      BODY,
      'Training that stops at the classroom door leaves completers without links to employers, clients and platforms.',
      'Funders ask who is earning, but training is often measured by enrollment, not earnings.',
    ]);
    expect(await pains.evaluateAll((els) => els.map((e) => e.getAttribute('data-pain')))).toEqual(['P1', 'P2', 'P3']);
  });

  test('"What Your Community Gets" still has one card for each pain, in order, and the first card keeps its facts', async ({ page }) => {
    await open(page, LOCAL);
    expect(await page.locator('#features li[data-relieves]').evaluateAll((els) => els.map((e) => e.getAttribute('data-relieves')))).toEqual(['P1', 'P2', 'P3']);
    // WP163 (owner answers of 3 November 2026): the card also states the delivery model, the page's one statement of it, so it adds PD-01 and IN-04 (the AI Tutor) to its facts.
    // WP166-B (marketing review R3-24, R3-05): the delivery-model sentence moved to How It Works and the card names the track menu (PD-10), so IN-04 gives way to PD-10 (it was "PD-06 PD-02 PD-01 IN-04").
    expect(await page.locator('#features li[data-relieves="P1"]').getAttribute('data-fact')).toBe('PD-06 PD-02 PD-01 PD-10');
    expect(compact(await page.locator('#features li[data-relieves="P1"] .card__title').textContent())).toBe('Facilitator Training and a Local Curriculum');
  });

  test('the earlier heading and body are on no built page', () => {
    expect(pagesWith('Missing Curriculum, Trainers and Certification', 'a ready curriculum, trained facilitators and a route to industry certification')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G5 (GPT-6.1 Sol): Independent Evaluation’s lead opens with the result', () => {
  // WP166-C (R4-03, owner approval of 21 November 2026, item 5): the result still leads, now with why it matters (the nine-trial benchmark, RC-06a); the scope caveat (200 hours, today's 100) moved to
  // "How to Read This Trial" (it was "… than the control group. The trial evaluated CodersTrust’s 200-hour WSDFM program for women in Bangladesh, not today’s 100-hour tracks.")
  const LEAD =
    'In a randomized trial of CodersTrust’s WSDFM program by the BRAC Institute of Governance and Development (BIGD), women offered a place were 10 percentage points more likely to be employed than the control group: over four times the 2.3-point average across nine randomized trials of vocational training.';

  test('the lead reads as above (47 words, inside the 40 to 60 of the direct answer; WP99 had 45), names the evaluator in full once, and the register still backs its figures', async ({ page }) => {
    expect(BIGD_FULL).toBe('the BRAC Institute of Governance and Development (BIGD)');
    expect(fact('RC-01').text).toContain(' 10 percentage points');
    expect(fact('RC-07').text).toContain('200 hours');
    expect(fact('PD-01').stat?.value).toBe('100');
    await open(page, EVALUATION);
    const lead = compact(await page.locator('main .lf-head .lead').textContent());
    expect(lead).toBe(LEAD);
    expect(lead.split(/\s+/)).toHaveLength(47);
    expect(compact(await page.locator('#summary details').textContent())).toContain('CodersTrust’s 200-hour WSDFM program; today’s tracks are 100 hours.'); // WP166-C: the scope caveat, on the page
    expect(lead.split(/(?<=\.)\s+/)).toHaveLength(1); // WP166-C: one sentence (the benchmark joins it after a colon)
    expect(compact(await page.locator('main').textContent()).split('BRAC Institute of Governance and Development').length - 1).toBe(1);
    await expect(page.locator('[data-fact~="RC-01"]').first()).toBeAttached();
    await expect(page.locator('[data-fact~="RC-07"]').first()).toBeAttached();
  });

  test('the earlier lead is on no built page', () => {
    expect(pagesWith('a 200-hour program for women in Dhaka, were 10.3', 'women in Dhaka, were 10 percentage points', 'It is evidence about that predecessor program, not a measurement of today’s 100-hour tracks')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('G6 (GPT-6.1 Sol): the Her Power case study tells Maria Dewan’s story in two plain sentences', () => {
  const EXCERPT =
    'Maria Dewan joined Her Power as a third-year Biology student. She studied Graphic Design, won logo-design work on Freelancer.com and built a portfolio with more clients and higher-paying projects.';

  test('the card’s narrative is the two sentences under its unchanged outcome line, with her name and program', async ({ page }) => {
    await open(page, 'impact/case-studies/her-power/');
    const card = page.locator('article.ls');
    await expect(card).toHaveCount(1);
    expect(compact(await card.locator('.ls__excerpt').textContent())).toBe(EXCERPT);
    expect(compact(await card.locator('.ls__outcome').textContent())).toBe('Won a company logo design on Freelancer.com, then built a freelance portfolio.');
    expect(await texts(page, 'article.ls .ls__name b, article.ls .ls__name span')).toEqual(['Maria Dewan', 'Her Power']);
    expect(await card.getAttribute('data-fact')).toBe('ST-06');
  });

  test('every clause rests on the story file, which is unchanged (Success Stories still builds its steps from it); the earlier narrative is on no built page', async ({ page }) => {
    const story = readFileSync(new URL('../src/content/stories/maria-dewan.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    for (const phrase of [
      'Maria Dewan was a third-year Biology student when she first came across Her Power',
      'She enrolled in the Graphic Design course',
      'winning a company logo design on Freelancer.com',
      'with a growing portfolio, gradually winning more clients and higher-paying projects',
      'through her dedication and continuous enthusiasm for learning, was quickly initiated into the freelance marketplace',
    ]) {
      expect(story, phrase).toContain(phrase);
    }
    expect(pagesWith('continuous enthusiasm for learning', 'quickly initiated into the freelance marketplace', 'thus began her journey of earning')).toEqual([]);
    await open(page, 'impact/stories/');
    expect(compact(await page.locator('#steps').innerText())).toContain('She enrolled in the Graphic Design course and showed her skills by winning a company logo design on Freelancer.com.');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('P1 (GPT-6.1 Sol): the WSDFM case study’s learner card shows Samina’s outcome line alone', () => {
  test('the card is her outcome line, her name and program, and the individual-story caveat; the sentence that repeated the outcome is gone from the page', async ({ page }) => {
    await open(page, 'impact/case-studies/wsdfm-women-freelancers/');
    const card = page.locator('article.ls');
    await expect(card).toHaveCount(1);
    expect(compact(await card.locator('.ls__outcome').textContent())).toBe('Completed 90+ projects as a freelance graphic designer on Fiverr.');
    await expect(card.locator('.ls__excerpt')).toHaveCount(0);
    expect(await texts(page, 'article.ls .ls__name b, article.ls .ls__name span')).toEqual(['Samina Tasneem Chowdhury', 'WSDFM, first batch']);
    expect(compact(await card.locator('.ls__caveat').textContent())).toBe('Individual story; not typical or promised.');
    expect(await card.getAttribute('data-fact')).toBe('ST-03');
    expect(compact(await page.locator('main').textContent())).not.toContain('She has completed 90+ projects on Fiverr so far.');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// WP166-A (marketing review R7-04): the title carries the page's H1 clause, "About: A Global Workforce Organization | CodersTrust", still in the "{Page} | CodersTrust" pattern
const ABOUT_TITLE = 'About: A Global Workforce Organization | CodersTrust';
test.describe('K2 (Kimi): the About page title is "About | CodersTrust" (since WP166-A "About: A Global Workforce Organization | CodersTrust")', () => {
  test('the page, social and structured titles agree, no other page has the title, and every page title still ends " | CodersTrust" within 60 characters', async ({ page }) => {
    await open(page, 'about/');
    expect(await page.title()).toBe(ABOUT_TITLE);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', ABOUT_TITLE);
    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', ABOUT_TITLE);
    // the hero keeps its eyebrow
    expect(compact(await page.locator('main').first().textContent())).toContain('About Us');
    const titles = listPages().map((p) => ({ route: p.route, title: /<title>([^<]*)<\/title>/.exec(readFileSync(p.file, 'utf8'))?.[1] ?? '' }));
    expect(titles.filter((t) => t.title === ABOUT_TITLE).map((t) => t.route)).toEqual(['/about/']);
    expect(titles.filter((t) => t.title === 'About Us | CodersTrust')).toEqual([]);
    const odd = titles.filter((t) => t.route !== '/' && (!t.title.endsWith(' | CodersTrust') || t.title.length > 60));
    expect(odd).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('P1 (Kimi): the badge on the 16-countries tiles says "Where We Have Worked"', () => {
  test('Programs: the 130,000+ keeps "Delivered", the 16 carries the badge, level with it, with no status', async ({ page }) => {
    await open(page, PROGRAMS);
    const tiles = page.locator('#reach .hub__reach > div');
    await expect(tiles).toHaveCount(2);
    await expect(tiles.nth(0).locator('.status-tag')).toHaveText('Delivered');
    await expect(tiles.nth(1).locator('.badge')).toHaveText('Where We Have Worked');
    await expect(tiles.nth(1).locator('[data-status]')).toHaveCount(0);
    const tops = await page.locator('#reach .stat__value').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(tops[0], 'the 130,000+ and the 16 start on the same line').toBe(tops[1]);
  });

  test('Investors: the learners and the enrollments keep "Delivered", the 16 carries the badge and no status; the three figures start on one line', async ({ page }) => {
    await open(page, INVESTORS);
    expect(await texts(page, '#guide .ig__tile .status-tag')).toEqual(['Delivered', 'Delivered']);
    const sc03 = page.locator('#guide .ig__tile[data-fact="SC-03"]');
    await expect(sc03.locator('.badge')).toHaveText('Where We Have Worked');
    await expect(sc03.locator('[data-status]')).toHaveCount(0);
    const tops = await page.locator('#guide .ig__tile .stat__value').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
  });

  test('no built page carries a "Since 2014" badge; the badge fits its tile and the page at 1280, 768 and 390; Impact’s reach tile keeps its "Delivered" tag (it has no period badge)', async ({ page }) => {
    expect(sitePages().filter((p) => /class="badge[^"]*"[^>]*>\s*Since 2014\s*</.test(p.html)).map((p) => p.route)).toEqual([]);
    for (const vp of [DESKTOP, { width: 768, height: 900 }, MOBILE]) {
      await page.setViewportSize(vp);
      for (const route of [PROGRAMS, INVESTORS]) {
        await open(page, route);
        const fits = await page.locator('.badge', { hasText: 'Where We Have Worked' }).evaluate((el) => {
          const tile = el.closest('.hub__reach > div, .ig__tile')!.getBoundingClientRect();
          const b = el.getBoundingClientRect();
          return b.right <= tile.right + 0.5 && b.left >= tile.left - 0.5 && Math.round(b.height) === 24;
        });
        expect(fits, `${route} at ${vp.width}px`).toBe(true);
        expect(await noOverflow(page), `${route} at ${vp.width}px`).toBe(true);
      }
    }
    await open(page, 'impact/');
    const tile = page.locator('#glance a[data-fact~="SC-16"]');
    await expect(tile.locator('.status-tag')).toHaveText('Delivered');
    await expect(tile.locator('.badge')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('L4 (GLM): Outcomes 2026 "How to Read This Survey" names the respondents’ gender as well as their education', () => {
  // WP166-C (R4-20, owner approval of 21 November 2026, item 5): the "Who the respondents are" item is cut; the respondent profile (OC-09: education, 19.6% women) is stated once, in "Who Responded", directly above this disclosure
  test('the respondents’ education and gender are stated once, in OC-09’s profile directly above the disclosure', async ({ page }) => {
    expect(fact('OC-09').stat?.value).toBe('85.7%');
    expect(fact('OC-09').text).toContain('19.3% women');
    await open(page, 'impact/outcomes-2026/');
    await expect(page.locator('#methodology li', { hasText: 'Who the respondents are.' })).toHaveCount(0);
    const profile = page.locator('#respondents [data-fact="OC-09"]').first();
    expect(compact(await profile.textContent())).toContain('85.7% hold a bachelor’s degree or higher; 66.5% aged 15–35; 19.3% women;');
    expect(await page.evaluate(() => (document.getElementById('respondents')?.nextElementSibling?.id ?? ''))).toBe('methodology');
    expect(pagesWith('so results describe a mostly graduate group')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
// WP166-B (marketing review R3-04, R3-15): Governments' glance is headed "Proof at a Glance" (it was "Results and Contract Scope at a Glance") and runs the contract scope (which carries Her Power's national
// program in its note), Her Power, the trial (with its benchmark note) and Kosovo (it ran the trial, Her Power, Kosovo, then the contract scope); each tile's text is unchanged.
test.describe('L5 (GLM): Governments’ glance runs trial, Her Power, Kosovo, then the contract scope', () => {
  const ORDER = ['GV-12', 'PR-05', 'RC-02', 'PR-02'];

  test('the four tiles are in that order, each tagged for what it is, with the contract scope first (WP166-B) and no "More Results" heading', async ({ page }) => {
    await open(page, GOVERNMENTS);
    expect(await page.locator('#glance .pg__lead a').evaluateAll((els) => els.map((e) => (e.getAttribute('data-fact') ?? '').split(' ')[0]))).toEqual(ORDER);
    expect(await page.locator('#glance .pg__lead a [data-evidence]').evaluateAll((els) => els.map((e) => e.getAttribute('data-evidence')))).toEqual(['Contract Scope', 'Program Record', 'Randomized Trial', 'Program Record']);
    expect(await texts(page, '#glance .pg__value')).toEqual(['30,000+', '372 of 800', '+10 percentage points', '102 of 150']);
    await expect(page.locator('#glance h3')).toHaveCount(0);
    await expect(page.locator('#glance h2')).toHaveText('Proof at a Glance');
    // the contract-scope tile keeps its label, note and facts
    const tile = page.locator('#glance a[data-fact~="GV-12"]');
    await expect(tile.locator('.pg__desc')).toHaveText('people in the training and curriculum scopes of five government contracts');
    expect(compact(await tile.locator('.pg__note').textContent())).toBe('The total is contract scope, not a count of completers; it includes Her Power’s national program, which trained 25,125 women (CodersTrust trained 2,400 directly).');
    expect((await tile.getAttribute('data-fact'))!.split(' ')).toEqual(expect.arrayContaining(['GV-12', 'SC-06', 'GV-01', 'GV-11']));
  });

  test('the visual order follows: one row left to right at 1280, two by two at 900, one column at 390', async ({ page }) => {
    const boxes = () => page.locator('#glance .pg__lead > li').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top) }; }));
    await open(page, GOVERNMENTS);
    await page.setViewportSize(DESKTOP);
    let b = await boxes();
    expect(new Set(b.map((t) => t.y)).size, 'one row at 1280').toBe(1);
    expect(b.map((t) => t.x)).toEqual([...b.map((t) => t.x)].sort((p, q) => p - q));
    await page.setViewportSize({ width: 900, height: 900 });
    b = await boxes();
    expect(b[0].y).toBe(b[1].y);
    expect(b[2].y).toBe(b[3].y);
    expect(b[2].y).toBeGreaterThan(b[0].y);
    expect(b[0].x).toBeLessThan(b[1].x);
    await page.setViewportSize(MOBILE);
    b = await boxes();
    expect(b.map((t) => t.y)).toEqual([...b.map((t) => t.y)].sort((p, q) => p - q));
    expect(new Set(b.map((t) => t.y)).size, 'four rows at 390').toBe(4);
    expect(await noOverflow(page)).toBe(true);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('L6 (GLM, with Kimi): Contact no longer closes on a partner logo wall', () => {
  // WP166-A (marketing review R7-06): "What Happens After Your Inquiry" answers the page's main objection, so it follows the route cards directly and the offices close the page
  test('the page has no logo band; "What Happens After Your Inquiry", its steps and its first-cohort lines follow the routes, and the offices close it (WP166-A)', async ({ page }) => {
    await open(page, CONTACT);
    await expect(page.locator('section.partners')).toHaveCount(0);
    expect(compact(await page.locator('main').textContent())).not.toContain('Organizations we have worked with');
    expect(await page.locator('main section.band').evaluateAll((els) => els.map((e) => e.id))).toEqual(['routes', 'next', 'offices']);
    await expect(page.locator('#next h2')).toHaveText('What Happens After Your Inquiry');
    await expect(page.locator('#next .steps__item')).toHaveCount(3);
    await expect(page.locator('#next .ct-c14 li')).toHaveCount(2);
    expect(pagesWith('Organizations we have worked with')).not.toContain('/contact/');
  });

  test('the last band has no extra bottom margin from the removed strip, and the page fits at 1280 and 390', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, CONTACT);
      expect(await page.locator('#next .ct-next').evaluate((el) => getComputedStyle(el).marginBottom), `${vp.width}px`).toBe('0px');
      expect(await noOverflow(page), `${vp.width}px`).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
test.describe('P1 (GLM): YouthWIDE’s "Where They Work" card is "Local, Remote and Global Work"', () => {
  // WP62 (cycle-34 review, Gemini): the card’s text says how long outcomes are tracked, "... outcome tracking for 12 months after each course." (tests/wp62.spec.ts)
  test('the card has the title Home, Development Partners and the shared mechanism band use; its text says "for 12 months" (WP62); the earlier title is on no built page', async ({ page }) => {
    await open(page, YOUTHWIDE);
    const card = page.locator('#mechanism li', { has: page.locator('.model__label', { hasText: 'Where They Work' }) });
    await expect(card).toHaveCount(1);
    await expect(card.locator('.model__title')).toHaveText('Local, Remote and Global Work');
    expect(compact(await card.locator('.model__text').textContent())).toBe('Placement support, then outcome tracking for 12 months after each course.');
    expect(pagesWith('Local, Remote, Overseas and Freelance Work')).toEqual([]);
  });
});
