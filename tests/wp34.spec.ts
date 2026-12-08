import { expect, test, type Locator, type Page } from '@playwright/test';
import { DESKTOP, MOBILE, open } from './support/browser';

/**
 * WP34 behaviors (cycle-11 whole-site review): Employers and JobReady@Work close on two labeled routes (team training, hiring), Investors says how JobReady builds on
 * delivery instead of comparing youth cohorts, the five audience pages confirm contracting, safeguarding and reporting in one item instead of four cards, the Governments,
 * Universities and JobReady@Campus problem bands no longer open with the Bangladesh tile, Foundations says what is discussed for each funding route once, the NU diploma overview
 * links to the wider programs' evidence instead of showing it, and the smaller wording fixes. Retrospective coverage (the owner exempted this project from test-first work);
 * each test states one observable behavior of the built site (run `npm run build` first, then `PORT=<port> npx playwright test tests/wp34.spec.ts --project=chromium`).
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const HIRING = 'A conversation about the roles you want to fill, to scope your talent request.';
const INTRODUCTIONS = 'Job-ready candidates are introduced through CodersTrust’s placement team.';

test.describe('Employers and JobReady@Work: the closing steps name their routes', () => {
  // WP46 (cycle-22 review): Employers' hiring route is two steps in the training route's step component ("Discovery": the scoping sentence; "Introductions": the placement-team sentence); WP47: JobReady@Work's is the same two steps
  const PAGES = [
    // WP49 (cycle-24 review): the heading is "What Happens Next" on every page that had "What Happens After You Say Yes" (tests/wp49.spec.ts)
    { route: 'partner-with-us/employers/', title: 'What Happens Next', steps: ['Discovery Session', 'Needs Assessment', 'Agreement', 'First Workshop or Cohort'], hiringSteps: ['Discovery Session', 'Introductions'] },
    { route: 'programs/jobready-work/', title: 'What Happens Next', steps: ['Discovery Session', 'Needs Assessment', 'Agreement', 'First Workshop or Cohort', 'Progress Evaluation'], hiringSteps: ['Discovery Session', 'Introductions'] },
  ];

  for (const p of PAGES) {
    test(`${p.route}: the existing steps are labeled "For Team Training", and "For Hiring" is a parallel route with its own two steps`, async ({ page }) => {
      await open(page, p.route);
      const band = page.locator('#next-steps');
      await expect(band.locator('h2')).toHaveText(p.title);
      expect(await texts(page, '#next-steps h3')).toEqual(['For Team Training', 'For Hiring']);
      // the steps are the training route's, one heading level under its label
      const routes = band.locator('.route');
      const routeSteps = async (route: Locator) => (await route.locator('ol h4').allTextContents()).map((t) => compact(t).replace(/^Step \d+: /, ''));
      expect(await routeSteps(routes.nth(0))).toEqual(p.steps);
      await expect(band.locator('ol h3')).toHaveCount(0);
      // the hiring route is tied to IN-04 like the other hiring statements, and sits after the training steps
      const hiring = band.locator('.route', { has: page.locator('h3', { hasText: 'For Hiring' }) });
      expect(await routeSteps(hiring)).toEqual(p.hiringSteps);
      expect((await hiring.locator('.steps__text').allTextContents()).map(compact)).toEqual([HIRING, INTRODUCTIONS]);
      expect(await hiring.locator('[data-fact]').first().getAttribute('data-fact')).toBe('IN-04');
      await expect(hiring.locator('p.lead')).toHaveCount(0);
      await expect(routes).toHaveCount(2);
      const order = await band.evaluate((el) => {
        const steps = el.querySelector('ol')!.getBoundingClientRect();
        const hire = Array.from(el.querySelectorAll('h3')).find((h) => h.textContent?.trim() === 'For Hiring')!.getBoundingClientRect();
        return { stepsBottom: steps.bottom, hireTop: hire.top };
      });
      expect(order.hireTop).toBeGreaterThan(order.stepsBottom);
    });

    test(`${p.route}: the "Hire JobReady Talent" inquiry link stays in the call-to-action band`, async ({ page }) => {
      await open(page, p.route);
      const link = page.locator('#cta a', { hasText: 'Hire JobReady Talent' });
      await expect(link).toHaveCount(1);
      expect(await link.getAttribute('href')).toMatch(/^mailto:.*Talent%20request/);
    });

    test(`${p.route}: the route labels are sub-section headings (28px, 600) and the heading order stays H2, H3, H4`, async ({ page }) => {
      await page.setViewportSize(DESKTOP);
      await open(page, p.route);
      const labels = await page.locator('#next-steps h3').evaluateAll((els) => els.map((e) => ({ w: Number(getComputedStyle(e).fontWeight), s: parseFloat(getComputedStyle(e).fontSize) })));
      expect(labels).toHaveLength(2);
      for (const l of labels) {
        expect(l.w).toBe(600);
        expect(l.s).toBeGreaterThanOrEqual(27.5);
      }
      const levels = await page.locator('#next-steps h2, #next-steps h3, #next-steps h4').evaluateAll((els) => els.map((e) => e.tagName));
      // the band's H2, the training label (H3) over its steps (H4), then the hiring label (H3) over its steps (H4) (WP46: Employers; WP47: JobReady@Work)
      expect(levels).toEqual(['H2', 'H3', ...p.steps.map(() => 'H4'), 'H3', ...p.hiringSteps.map(() => 'H4')]);
    });
  }

  // WP54 (cycle-28 review, Kimi K5): the line follows both routes and the first step is a discovery session on both (the hiring route's first step is "Discovery"), so it says "for team training or hiring" (tests/wp54.spec.ts)
  test('Employers: the "first step: a discovery session" line names both routes, team training and hiring (it follows both routes)', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    expect(compact(await page.locator('#reinforce .rf__first').textContent())).toBe('Your first step, for team training or hiring: a discovery session. In your inquiry, include two suitable times.');
  });

  // WP134 (Opus High run 9): the line covers both routes, so it follows them, in the Employers wording
  test('JobReady@Work: one first-action line, after both routes', async ({ page }) => {
    await open(page, 'programs/jobready-work/');
    const training = page.locator('#next-steps .route').first();
    await expect(training.locator('h3')).toHaveText('For Team Training');
    await expect(page.locator('#next-steps .route .next__first')).toHaveCount(0);
    expect(compact(await page.locator('#next-steps > .container > .next__first, #next-steps .next__first').last().textContent())).toBe('Your first step, for team training or hiring: a discovery session. In your inquiry, include two suitable times.');
  });

  test('the other pages that close on steps keep the plain band (no route labels): Universities, Governments, Development Partners, JobReady@Campus', async ({ page }) => {
    for (const route of ['partner-with-us/universities/', 'partner-with-us/governments/', 'partner-with-us/development-partners/', 'programs/jobready-campus/']) {
      await open(page, route);
      await expect(page.locator('#next-steps .route'), route).toHaveCount(0);
      expect((await texts(page, '#next-steps ol h3')).length, route).toBeGreaterThanOrEqual(4);
    }
  });
});

test.describe('Investors: no cohort comparison, and (WP43) no one-sentence platform band in its place', () => {
  // WP166-A (marketing review R1-15, owner approval of 21 November 2026): the comparison is gone from Home too
  test('the approaches comparison is gone from Investors (and, since WP166-A, from Home)', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    await expect(page.locator('#compare')).toHaveCount(0);
    const text = await mainText(page);
    expect(text).not.toMatch(/How the Approaches Compare|Self-Paced Course Platforms|Freelance Marketplaces Alone/);
    await open(page, '');
    await expect(page.locator('#compare')).toHaveCount(0);
  });

  // WP43 (cycle-20 review): the one-sentence band WP34 added after the FAQ ("The Platform": "How JobReady Builds on Delivery", tied to IN-04) is gone: the evidence block ends "Youth-program outcomes are not platform
  // outcomes." (WP36) and "What JobReady Does" states what is live and in pre-launch. The page goes from the questions to the offer.
  test('no platform band follows the FAQ: the offer follows it, and "Youth-program outcomes are not platform outcomes." is said once, closing the evidence block', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    await expect(page.locator('#platform')).toHaveCount(0);
    const text = compact(await page.locator('main').textContent());
    expect(text).not.toMatch(/How JobReady Builds on Delivery|JobReady adds live partner portals and pre-launch work marketplaces/);
    await expect(page.locator('main .eyebrow', { hasText: 'The Platform' })).toHaveCount(0);
    expect(text.split('Youth-program outcomes are not platform outcomes.').length - 1, 'said once').toBe(1);
    expect(compact(await page.locator('#proof-band').textContent())).toContain('Youth-program outcomes are not platform outcomes.');
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));
    // WP175 (owner decision of 2026-11-28: CMF v3, C9 → C10 → C11): the short "What Makes CodersTrust Different" band (#difference, no comparison) sits between the questions and the offer; still no platform band
    expect(order.indexOf('difference')).toBe(order.indexOf('faq') + 1);
    expect(order.indexOf('offer')).toBe(order.indexOf('difference') + 1);
  });

  test('the meta description names the staged rollout and stays within the SEO limit', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBe('For impact investors: back JobReady’s staged rollout. Request an introduction call; the deck follows under NDA.');
    expect(description!.length).toBeLessThanOrEqual(155);
    expect(description).not.toContain('moving emerging-market youth into paid work');
  });
});

test.describe('the due-diligence item on the five audience pages', () => {
  const FIVE = ['development-partners', 'governments', 'foundations', 'universities', 'local-partners'];

  for (const slug of FIVE) {
    // WP166-B (marketing review R3-21, owner approval of 21 November 2026): the brief band is headed as the hub's full view is, "Due Diligence in One View" (it was "Confirm Contracting, Safeguarding and Reporting"); its line names the
    // contracting entities, then safeguarding and reporting, in two sentences (it was "The contracting entity, safeguarding arrangements and reporting plan are confirmed for your program."); and the governance link is followed by the
    // "Ask About Due Diligence" inquiry link (it was the one link). Still no cards: no list items and no card headings.
    test(`${slug}: one heading, the contracting-entities line and two links, in place of the four cards`, async ({ page }) => {
      await open(page, `partner-with-us/${slug}/`);
      const block = page.locator('#due-diligence');
      await expect(block).toHaveCount(1);
      await expect(block.locator('.eyebrow')).toHaveText('Due Diligence');
      await expect(block.locator('h2')).toHaveText('Due Diligence in One View');
      const sentence = block.locator('p.lead');
      expect(compact(await sentence.textContent())).toBe('CodersTrust contracts through CT USA, Inc. in the United States or CodersTrust Bangladesh Ltd. in Bangladesh, depending on the program’s country and your requirements. Safeguarding and reporting are specified for each program.');
      expect(await sentence.getAttribute('data-fact')).toBe('ID-07 PD-13 PD-12 PD-08');
      await expect(block.locator('li, h3')).toHaveCount(0);
      const link = block.locator('a');
      await expect(link).toHaveCount(2);
      expect(compact(await link.nth(0).textContent())).toBe('Governance and Accountability');
      expect(await link.nth(0).getAttribute('href')).toMatch(/\/about\/governance\/$/);
      expect(compact(await link.nth(1).textContent())).toBe('Ask About Due Diligence');
      expect(await link.nth(1).getAttribute('href')).toMatch(/^mailto:[^?]+\?subject=Due-diligence%20inquiry/);
      const main = await mainText(page);
      // WP166-B: "Due Diligence in One View" is this band's own heading now, so only the full view's card headings are checked for (it also ruled out the heading).
      expect(main).not.toMatch(/Contracting Entities|Independent Evaluation Welcome\s+We support third-party evaluation of outcomes, and the randomized trial/);
    });
  }

  // WP57 (cycle-29 review, GPT-6.1 Sol G7): Employers' compact view is three rows now (its "Independent Evaluation Welcome" row is gone; tests/wp57.spec.ts); the hub keeps all four
  // WP166-B (marketing review R3-32): Employers' compact view is the Contracting Entities row alone, with the "Ask About Due Diligence" link (its "Needs Assessment First" and "Progress Evaluation" rows repeated How It Works and are gone; it was three rows).
  test('the hub keeps the full "Due Diligence in One View" (the same component, not changed), and Employers keeps its compact view, now one row', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('#due-diligence h2')).toHaveText('Due Diligence in One View');
    await expect(page.locator('#due-diligence .ddv__item')).toHaveCount(4);
    await open(page, 'partner-with-us/employers/');
    await expect(page.locator('#due-diligence h2')).toHaveText('Due Diligence in One View');
    await expect(page.locator('#due-diligence .ddv__item')).toHaveCount(1);
    await expect(page.locator('#due-diligence .ddv__item')).toContainText('Contracting Entities');
    await expect(page.locator('#due-diligence a.link', { hasText: 'Ask About Due Diligence' })).toHaveCount(1);
  });

  // WP48 (cycle-23 review): Foundations' callout is gone (its "Progress You Can See Every Month" card says the same; tests/wp48.spec.ts); Development Partners keeps its callout, the one place the page names the quarterly reviews
  test('Development Partners keeps the "Reporting and Review" callout (the item does not replace it); Foundations no longer has one', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    await expect(page.locator('main').getByText('Reporting and Review', { exact: true }), 'development-partners').toHaveCount(1);
    await open(page, 'partner-with-us/foundations/');
    await expect(page.locator('main').getByText('Reporting and Review', { exact: true }), 'foundations').toHaveCount(0);
  });
});

test.describe('Development Partners: the barriers answer names the barriers', () => {
  // WP49 (cycle-24 review): the card is headed "Barriers Can Interrupt Training" (it was "The Hardest-to-Reach Groups Drop Out"); its body is unchanged
  test('"Barriers can interrupt training" (WP36: a statement, no longer a question) is explained with the barriers, not by repeating the title', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    const pain = page.locator('#problem .gp__pains li', { hasText: 'Barriers Can Interrupt Training' });
    await expect(pain).toHaveCount(1);
    expect(compact(await pain.locator('.gp__a').textContent())).toBe('Computer skills, devices, connectivity and social barriers can keep learners from joining or staying.');
    expect(await mainText(page)).not.toContain('They drop out, or are never reached in the first place.');
  });
});

test.describe('the Bangladesh graduate-unemployment tile (PX-03) leaves the global pages', () => {
  // WP166-B (marketing review R3-40, owner approval of 21 November 2026): the band's one context figure is the global 19M+ (PX-02, as on Home and YouthWIDE), in place of the 62 million (PX-01); still a global figure, worded as on Home.
  test('Governments opens its problem band with the global 19M+ (PX-02), worded as on Home', async ({ page }) => {
    await open(page, '');
    const home = compact(await page.locator('#problem [data-fact="PX-02"]').textContent());
    expect(home).toContain('19M+');
    await open(page, 'partner-with-us/governments/');
    const tile = page.locator('#problem [data-fact="PX-02"]');
    await expect(tile).toHaveCount(1);
    expect(compact(await tile.textContent())).toBe(home);
    await expect(page.locator('#problem [data-fact="PX-01"]')).toHaveCount(0);
    await expect(page.locator('#problem [data-fact="PX-03"]')).toHaveCount(0);
    expect(compact(await page.locator('#problem').textContent())).not.toMatch(/13\.5%|SSC/);
  });

  test('Universities and JobReady@Campus carry no Bangladesh tile and keep the rest of their problem copy', async ({ page }) => {
    await open(page, 'partner-with-us/universities/');
    await expect(page.locator('#problem [data-fact="PX-03"]')).toHaveCount(0);
    await expect(page.locator('#problem [data-fact="PX-05"]')).toContainText('72%');
    expect(compact(await page.locator('#problem').textContent())).not.toMatch(/13\.5%|SSC|graduate unemployment in Bangladesh/);
    // WP35 (cycle-12 review): the pain titles are card titles, so they are set in Title Case; WP36 (cycle-13 review): they are statements, not questions
    // WP46 (cycle-22 review): the employers' pain card is gone (the 72% tile directly below states it), so two pains are left
    // WP166-B (marketing review R3-40): the students' pain is the global 19M+ tile (PX-02) in place of the "Degree Holders Struggle to Find Work" card, so one pain card is left (it was two).
    expect(await texts(page, '#problem .gp__pains .gp__q')).toEqual(['Placement Results Are Hard to Publish']);
    await expect(page.locator('#problem [data-fact="PX-02"]')).toContainText('19M+');

    await open(page, 'programs/jobready-campus/');
    const problem = page.locator('#problem');
    await expect(problem.locator('[data-fact="PX-03"]')).toHaveCount(0);
    expect(compact(await problem.textContent())).not.toMatch(/13\.5%|SSC|graduate unemployment in Bangladesh/);
    // WP166-B (marketing review R2-15): the two cards ("Skills Employers Cannot See", "Placement Evidence Is Missing") repeated the lead and are gone; the band shows the two global tiles, PX-02 and PX-05.
    await expect(page.locator('#problem .card__title')).toHaveCount(0);
    expect(await problem.locator('[data-fact]').evaluateAll((els) => els.map((e) => e.getAttribute('data-fact')))).toEqual(['PX-02', 'PX-05']);
  });

  test('the Bangladesh pages keep it: Local Partners and the NU Post Graduate Diploma', async ({ page }) => {
    for (const route of ['partner-with-us/local-partners/', 'programs/nu-postgraduate-diploma/']) {
      await open(page, route);
      const tile = page.locator('#problem [data-fact="PX-03"]');
      await expect(tile, route).toContainText('13.5%');
      await expect(tile, route).toContainText('graduate unemployment in Bangladesh');
    }
  });
});

test.describe('JobReady@Campus FAQ: who the program is for', () => {
  // WP166-B (marketing review R2-17, owner approval of 21 November 2026): the fit question, which the glance's "Who It Is For" row already answers, asks what a dean asks, "Has CodersTrust Worked with Degree Holders Before?"
  // (it was "Who Is JobReady@Campus For?", answered "Students and degree holders at universities and colleges. Among alumni ..."); the answer keeps the survey profile as a wider-programs figure (OC-09).
  test('the question is about the program’s learners, and the answer keeps the survey profile as a wider-programs figure', async ({ page }) => {
    await open(page, 'programs/jobready-campus/');
    const Q = 'Has CodersTrust Worked with Degree Holders Before?';
    const item = page.locator('#faq details', { hasText: Q });
    await expect(item).toHaveCount(1);
    expect(compact(await item.locator('summary').textContent())).toBe(Q);
    const answer = item.locator('p');
    expect(compact(await answer.textContent())).toBe('Yes. Among alumni of CodersTrust’s programs who answered the December 2026 survey, 85.7% hold a bachelor’s degree or higher.');
    expect(await answer.getAttribute('data-fact')).toBe('OC-09');
    expect(await mainText(page)).not.toMatch(/Typical Learners|Mostly university graduates from across Bangladesh/);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(' ');
    expect(ld).toContain(Q);
    expect(ld).toContain('Yes. Among alumni of CodersTrust’s programs who answered the December 2026 survey, 85.7% hold a bachelor’s degree or higher.');
    expect(ld).not.toContain('Who Is JobReady@Campus For?');
    expect(ld).not.toContain('Typical Learners');
  });
});

test.describe('Foundations: what is discussed for each funding route is said once', () => {
  const COHORT = 'we discuss your country, priority groups, tracks, budget and scorecard.';
  const PLATFORM = 'we discuss JobReady’s staged rollout.';

  test('the call-to-action band says it in the one agenda paragraph, with the route as the bold lead-in, tied to PD-02', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const agenda = page.locator('#cta [data-session-agenda]');
    await expect(agenda).toHaveCount(1);
    expect(await agenda.evaluate((el) => el.tagName)).toBe('P');
    expect(compact(await agenda.textContent())).toBe(`For a cohort grant, ${COHORT} For a platform grant, ${PLATFORM}`);
    expect(await texts(page, '#cta [data-session-agenda] .agenda__lead')).toEqual(['For a cohort grant,', 'For a platform grant,']);
    expect(await agenda.getAttribute('data-fact')).toBe('PD-02');
    expect(compact(await page.locator('#cta').textContent())).not.toContain('What the discovery session covers');
  });

  // WP46 (cycle-22 review): the Next Steps band is no longer a heading and one line: it has the four grant-funded steps, scoped "For cohort grants." (tests/wp32.spec.ts); it still has no route cards and does not repeat the agenda
  test('the Next Steps band no longer repeats it: the four steps scoped "For cohort grants.", with no route cards and no agenda sentence', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const band = page.locator('#next-steps');
    await expect(band.locator('h2')).toHaveText('What Happens Next');
    expect(compact(await band.locator('.lead').textContent())).toBe('For cohort grants, the steps below show target timing for grant-funded pilots.'); // WP144: the lead names cohort grants only (the platform route is in the table cell and the agenda)
    await expect(band.locator('ol h3')).toHaveCount(4);
    await expect(band.locator('.next__routes')).toHaveCount(0);
    expect(compact(await band.textContent())).not.toMatch(/we discuss your country|we discuss JobReady/);
    const main = await mainText(page);
    expect(count(main, COHORT), 'the cohort sentence').toBe(1);
    expect(count(main, PLATFORM), 'the platform sentence').toBe(1);
    expect(count(main, 'introductory call'), 'no introductory-call line').toBe(0);
  });

  test('the discovery-session agenda stays on the pages that sell cohorts (Development Partners)', async ({ page }) => {
    await open(page, 'partner-with-us/development-partners/');
    expect(compact(await page.locator('#cta [data-session-agenda]').textContent())).toBe(
      'What the discovery session covers: your country, priority groups and locations; employer demand and certification tracks; an indicative budget, the pilot scorecard and the follow-up survey schedule.',
    );
  });
});

// WP175 (owner decisions Q3 (a) of 2026-11-28 and the C7 TRIAL-SCOPE rule): the one-link strip is a compact proof band again (#proof-band): the one-line trial lead, the relevance line for this diploma directly
// under it, the survey line and the one link to the Impact page. It still shows no tile and no "(Not This Diploma)" label, and none of the earlier figures (+41%, 10.3, +38%).
test.describe('NU Post Graduate Diploma: the wider programs’ evidence, with the relevance line for this diploma', () => {
  test('the overview shows a compact proof band from the wider programs: the trial lead, "not the NU Post Graduate Diploma", the survey line and one link to Impact', async ({ page }) => {
    await open(page, 'programs/nu-postgraduate-diploma/');
    await expect(page.locator('#offer-evidence')).toHaveCount(0);
    const band = page.locator('#proof-band');
    await expect(band).toHaveCount(1);
    await expect(band.locator('.eyebrow').first()).toHaveText('From CodersTrust’s Wider Programs');
    await expect(band.locator('[data-trial-scope]')).toHaveText('This trial evaluated WSDFM training for women in Bangladesh, not the NU Post Graduate Diploma.');
    await expect(band.locator('.factstat, .stat')).toHaveCount(0);
    const links = band.locator('.proofband__links a');
    await expect(links).toHaveCount(1);
    expect(compact(await links.first().textContent())).toBe('See CodersTrust’s Impact');
    expect(await links.first().getAttribute('href')).toMatch(/\/impact\/$/);
    const text = await mainText(page);
    expect(text).toContain('A randomized trial of CodersTrust’s WSDFM program found women offered a place were 10 percentage points more likely to be employed.');
    expect(text.split('78.3%').length - 1).toBe(1);
    expect(text).not.toMatch(/10\.3|\+41%|\+38%|Not This Diploma|not from the National University Post Graduate Diploma/);
  });

  test('the proof band follows the courses (C6) and comes before the three steps (C8); the closing call to action keeps its one primary button', async ({ page }) => {
    await open(page, 'programs/nu-postgraduate-diploma/');
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));
    expect(order.indexOf('courses')).toBeGreaterThan(order.indexOf('guide')); // WP175: the track record ("An Affiliated College of National University") comes before the courses
    expect(order.indexOf('proof-band')).toBe(order.indexOf('courses') + 1);
    expect(order.indexOf('steps')).toBe(order.indexOf('proof-band') + 1);
    await expect(page.locator('#cta .btn--primary')).toHaveCount(1);
  });

  test('the page shows today as its last-updated date', async ({ page }) => {
    await open(page, 'programs/nu-postgraduate-diploma/');
    // WP76 (2026-10-22): the page's wording changed that day (four courses), so PAGE_UPDATED.nu moved from 2026-10-15
    await expect(page.locator('.updated time')).toHaveAttribute('datetime', '2026-11-30'); // WP176 (owner statement of November 30, 2026: NU-10 says some classes are held online, in the Delivery row of all five NU pages, and the overview answers nine FAQ questions) moved it to 2026-11-30 (it read 2026-11-28). Earlier: WP175 (owner decisions of 2026-11-28: the CMF v3 order and coverage; it read 2026-11-26, WP170). Earlier: WP168-B (owner statement of 24 November 2026: campus, next intake, installments). Earlier: WP166-B (marketing review R2: the hero lead, the short-form line, the skills card and the eligibility FAQ; it read 2026-11-02). WP151 (the FAQ "How Do I Apply?" is gone); WP148: "Post Graduate Diploma" capitalised (it read 2026-10-31); WP104: the page's wording last changed on 29 October (WP102; the Context heading, WP104)
  });
});

test.describe('Our Model: two delivery cards say what they mean', () => {
  test('"Each certification track has 100 training hours, including exam preparation, over 3–6 months." and the scale card is "Local Labs, Coordinated Delivery"', async ({ page }) => {
    await open(page, 'our-model/');
    const training = page.locator('#delivery .card', { hasText: 'AI-Supported Training and Certification Preparation' }); // WP163: the card was "Blended Training and Certification Preparation"; it now opens with the delivery model
    expect(compact(await training.textContent())).toContain('Each certification track has 100 training hours, including exam preparation, over 3–6 months.'); // WP152: "has" (WP151: "includes 100 training hours, including exam preparation"; before that "hours over 3–6 months.")
    const scale = page.locator('#delivery .card', { hasText: 'Local Labs, Coordinated Delivery' });
    await expect(scale).toHaveCount(1);
    // WP46 (cycle-22 review): "are designed to run" (as Q2 and Investors say it), not "can run"
    // WP65 (cycle-37 review): month 5 is a month of a program (PD-06); WP67 (cycle-38 review, Grok): "After about five months of delivery, programs are designed to run up to 10 certification cohorts in parallel, ..." (it said "From about month 5 of a program, delivery is designed to run ...")
    expect(compact(await scale.textContent())).toContain('After about five months of delivery, programs are designed to run up to 10 certification cohorts in parallel, using existing labs and facilitators trained by CodersTrust (Training of Trainers).');
    expect(await scale.locator('[data-fact]').getAttribute('data-fact')).toBe('PD-06');
    const text = await mainText(page);
    expect(text).not.toMatch(/Hub-and-Spoke Delivery at Scale|Each certification takes|Larger programs use hub-and-spoke/);
    await expect(page.locator('#delivery .card')).toHaveCount(6);
  });
});

test.describe('layout', () => {
  const ROUTES = [
    'partner-with-us/employers/',
    'programs/jobready-work/',
    'partner-with-us/investors/',
    'partner-with-us/development-partners/',
    'partner-with-us/governments/',
    'partner-with-us/foundations/',
    'partner-with-us/universities/',
    'partner-with-us/local-partners/',
    'programs/jobready-campus/',
    'programs/nu-postgraduate-diploma/',
    'our-model/',
  ];
  for (const vp of [DESKTOP, MOBILE]) {
    test(`the changed pages do not scroll sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ROUTES) {
        await open(page, route);
        expect(await noOverflow(page), route).toBe(true);
      }
    });
  }

  test('at 390px the two routes stack: the hiring route starts below the training steps and its label stays inside the viewport', async ({ page }) => {
    await page.setViewportSize(MOBILE);
    for (const route of ['partner-with-us/employers/', 'programs/jobready-work/']) {
      await open(page, route);
      const box = await page.locator('#next-steps .route').nth(1).locator('h3').boundingBox();
      // (the first list is the training route's steps; WP46: Employers' hiring route has a list of its own after it)
      const steps = await page.locator('#next-steps ol').first().boundingBox();
      expect(box!.y, route).toBeGreaterThan(steps!.y + steps!.height);
      expect(box!.x + box!.width, route).toBeLessThanOrEqual(MOBILE.width);
    }
  });
});
