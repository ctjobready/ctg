import { expect, test, type Page } from '@playwright/test';
import { DESKTOP, MOBILE, open } from './support/browser';

/**
 * WP25s behaviors (review round 5, cycle 5): Impact, Programs, About, Partner with Us, Our Model and Investors.
 * Each test states one observable behavior of the built site (run `npm run build` first, then
 * `PORT=<port> npx playwright test tests/wp25s.spec.ts --project=chromium`).
 */

const main = (page: Page) => page.locator('main').innerText();
/** Everything in main, including answers inside closed FAQ accordions (innerText leaves those out). */
const everything = (page: Page) => page.locator('main').evaluate((el) => el.textContent ?? '');
const heroLead = (page: Page) => page.locator('main .hero .hero__lead').first().innerText();
const compact = (t: string) => t.replace(/\s+/g, ' ').trim();

test.describe('direct answers under the H1', () => {
  // WP166-C (R4-01): the In Short answer is the lead itself (the box and the inventory sentence are gone), still labeling each kind of evidence
  test('/impact/ answers first in the lead under the H1, naming the trial and the survey as what they are', async ({ page }) => {
    await open(page, 'impact/');
    const lead = compact(await heroLead(page));
    expect(lead).toContain('A randomized trial of CodersTrust’s WSDFM program found that women offered a place');
    expect(lead).toContain('Among surveyed completers, employment was');
    expect(lead.endsWith('Each figure names its kind of evidence.')).toBe(true);
    await expect(page.locator('#summary')).toHaveCount(0);
  });

  for (const [route, needle] of [
    // WP63 rework RW1: the lead names the group as ID-01 does ("educated, unemployed and underemployed youth")
    ['programs/youthwide/', 'YouthWIDE helps governments and funders prepare educated, unemployed and underemployed youth for paid digital work through training, mentoring and placement support.'],
    // WP41 (cycle-18 review): the lead speaks to the institution ("Run mentored, certification-focused training in your campus labs alongside academic studies.")
    ['programs/jobready-campus/', 'Run mentored, certification-focused training in your campus labs alongside academic studies.'],
    ['programs/jobready-work/', 'JobReady@Work builds custom AI-ready training for your team'],
    ['programs/superkids/', 'SuperKids@School brings block coding, robotics and graphic design for kids into schools.'], // WP161 (WP160-B): the lead names SuperKids@School and the family courses
    // WP166-B (marketing review R2-31): the lead no longer restates the H1 ("One integrated path: assessment, certification-focused training ..."); it opens with the path's steps.
    ['our-model/', 'Assessment, certification-focused training, three months of milestone-based mentoring and placement support'],
  ] as const) {
    test(`${route} opens with a direct answer under the H1`, async ({ page }) => {
      await open(page, route);
      expect(compact(await heroLead(page))).toContain(needle);
    });
  }

  test('Our Model scopes the path to every supported cohort', async ({ page }) => {
    await open(page, 'our-model/');
    // WP166-B (marketing review R2-31): the lead ends "..., with monthly reports on progress toward paid work for every supported cohort." (it ended "..., agreed for each supported cohort.").
    expect(compact(await heroLead(page))).toContain('with monthly reports on progress toward paid work for every supported cohort.');
  });
});

test.describe('Impact', () => {
  // WP166-C (R4-29): "Name: What, for Whom", as the other four case-study H1s (it was "CodersTrust’s WSDFM Program Evaluated by a Randomized Trial")
  test('the WSDFM case study names the WSDFM program, its learners and its trial in its H1', async ({ page }) => {
    await open(page, 'impact/case-studies/wsdfm-women-freelancers/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('WSDFM: Freelancing Skills for Women, Evaluated by a Randomized Trial');
  });

  // WP55 (owner decision 2026-10-18): Digital Jobs Albania is the fifth case study; the two World Bank programs lead, then the three Bangladesh programs in their earlier order
  test('"Five Programs Across Kosovo, Albania and Bangladesh" (WP63; it was "..., from Kosovo to Bangladesh") is five link cards, Kosovo first, and repeats no figure', async ({ page }) => {
    await open(page, 'impact/');
    const band = page.locator('#cases');
    await expect(band.getByRole('heading', { level: 2, name: 'Five Programs Across Kosovo, Albania and Bangladesh' })).toBeVisible();
    await expect(band.locator('article.card')).toHaveCount(5);
    const hrefs = await band.locator('a.card__link').evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
    expect(hrefs.map((h) => h.split('/').filter(Boolean).pop())).toEqual(['kosovo-women-in-online-work', 'digital-jobs-albania', 'wsdfm-women-freelancers', 'undp-yes-korail', 'her-power']);
    // Results at a Glance carries the figures; the band restates none of them.
    expect(await band.innerText()).not.toMatch(/\d+%|\d[\d,]* of [\d,]+|\d+ pp/);
    await expect(band.locator('[data-fact]')).toHaveCount(0);
  });

  test('the evidence ladder’s survey row links the Impact Survey 2026, which shows who responded (WP35: the "Go Deeper" cards are gone)', async ({ page }) => {
    await open(page, 'impact/');
    const link = page.locator('#evidence-ladder').getByRole('link', { name: 'Impact Survey 2026' });
    await expect(link).toHaveCount(1);
    await link.click();
    await expect(page).toHaveURL(/impact\/outcomes-2026\/$/);
    await expect(page.locator('#respondents')).toBeVisible();
    await expect(page.locator('#respondents h2')).toHaveText('Who Responded');
  });

  test('the case studies page labels its link to the evidence ladder in words', async ({ page }) => {
    await open(page, 'impact/case-studies/');
    expect(await main(page)).not.toContain('How the Evidence Fits Together');
    await expect(page.getByRole('link', { name: /See Where These Results Sit on the Evidence Ladder/ })).toHaveCount(1);
  });

  // WP166-C (R4-11): the "Keep Reading" band is gone; its two links sit in the closing band, which says what to send
  test('every case study closes with one band that carries the links, not a bare "All Case Studies" heading', async ({ page }) => {
    for (const slug of ['wsdfm-women-freelancers', 'kosovo-women-in-online-work', 'digital-jobs-albania', 'undp-yes-korail', 'her-power']) {
      await open(page, `impact/case-studies/${slug}/`);
      await expect(page.locator('section[aria-labelledby="related-h"]')).toHaveCount(0);
      const band = page.locator('#cta');
      await expect(band.getByRole('heading', { level: 2 })).toHaveText('Talk to Us About a First Cohort');
      await expect(band.getByRole('link', { name: /Compare the Five Case Studies/ })).toHaveCount(1);
      await expect(band.getByRole('link', { name: /See How YouthWIDE Deploys the Model/ })).toHaveCount(1);
      expect(await page.locator('main').innerText(), slug).not.toContain('All Case Studies');
    }
  });

  test('the survey reads as two readings, not as a rise', async ({ page }) => {
    await open(page, 'impact/');
    const text = await main(page);
    expect(text).toContain('employment was 49.2% before training and 78.3% at the December 2026 survey');
    expect(text).not.toMatch(/employment rose from 49\.2%/);
  });
});

test.describe('Programs', () => {
  test('the hub shows the learner route under the one primary button', async ({ page }) => {
    await open(page, 'programs/');
    const hero = page.locator('main .hero');
    await expect(hero.locator('.btn--primary')).toHaveCount(1);
    const nu = hero.locator('.hub__nu').first(); // WP95 A2 adds a second .hub__nu line (the JobReady.global course link) after it
    await expect(nu).toContainText('Applying for the NU Post Graduate Diploma?');
    await expect(nu.getByRole('link', { name: 'See the diploma.' })).toHaveAttribute('href', /programs\/nu-postgraduate-diploma\/$/);
  });

  test('the YouthWIDE hub card reads "from training to paid work"', async ({ page }) => {
    await open(page, 'programs/');
    const text = compact(await main(page));
    expect(text).toContain('Ministries can follow phased delivery from training to paid work, and funders get monthly reports on progress toward paid work, not only enrollment.');
  });

  test('YouthWIDE: the 2030 aim keeps its own "Target" tag and its not-delivered note in the Bangladesh band, beside two delivered-scale figures', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    await expect(page.locator('#governments .mech-target .status-tag')).toHaveText('Target');
    await expect(page.locator('#governments .mech-target')).toContainText('not a delivered figure');
    await expect(page.locator('#governments .mech-stat')).toHaveCount(2);
  });

  // WP175 (owner decision Q1 (a) of 2026-11-28: the CMF order C4 → C5): the vision (C4) comes before the Track Record (C5) again; WP25s (review cycle 5) had put the Track Record first
  test('Campus says its problem lead once, and puts the vision before the Track Record (CMF C4 before C5)', async ({ page }) => {
    await open(page, 'programs/jobready-campus/');
    const text = compact(await main(page));
    // WP52 (cycle-27 review): the line is "Help students prepare for paid digital work and build placement evidence from your campus cohorts." (it read "You see capable students finish their degrees and still struggle to find work, ...")
    expect(text.split('A degree alone does not show employers what students can do, and without follow-up data an institution cannot show where its students start earning.').length - 1).toBe(1);
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));
    expect(order.indexOf('guide'), 'guide band').toBeGreaterThan(-1);
    const titles = await page.locator('main h2').allInnerTexts();
    // WP166-B (marketing review R2-16): the Track Record heading is "Working with National University, UPEACE and CCNY" (it was "Universities Partner with CodersTrust"); both headings must be found, so the order is a real check.
    const guideAt = titles.findIndex((t) => /Working with National University, UPEACE and CCNY/.test(t));
    expect(guideAt, 'the Track Record heading').toBeGreaterThan(-1);
    const futureAt = titles.findIndex((t) => /What a Campus Cohort Can Produce/.test(t));
    expect(futureAt, 'the vision heading').toBeGreaterThan(-1);
    expect(futureAt).toBeLessThan(guideAt); // WP175 (it was guideAt < futureAt)
    // WP39 (cycle-16 review): the features band was three short cards; the second said tracks are "built around the skills employers say they cannot find". WP166-B (marketing review R2-14): that band ("Built Around What Institutions
    // Ask For") is gone, and the assertion on its card with it; its one new idea is in How It Works' "What" card, "on tracks set from employer demand". WP175: the band is back with the campus cards
    // (CAMPUS_INCLUDES, the Universities cards), whose second card is the track menu; the earlier "training matches what employers say" wording stays off the page.
    expect(text).toContain('Preparation for industry-recognized certifications on tracks set from employer demand');
    expect(text).not.toContain('training matches what employers say');
  });

  test('the YouthWIDE fit answer names who it does not suit in one plain sentence', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const text = compact(await everything(page));
    expect(text).toContain('YouthWIDE is not the right fit if you need a 100,000+ rollout delivered by one provider in a single phase; national delivery is designed in phases.'); // WP148: it read "...; we plan national delivery phase by phase."
    expect(text).not.toContain('single-vendor');
  });

  test('Work: the measure block and the support block do not say the same thing', async ({ page }) => {
    await open(page, 'programs/jobready-work/');
    const blocks = compact((await page.locator('#mechanism .model__block').allInnerTexts()).join(' '));
    expect((blocks.match(/checked against/gi) ?? []).length, 'measure and support blocks').toBe(1);
    expect(blocks).toContain('toward team capability in the digital and AI tasks defined in the needs assessment.');
  });

  // WP175 (owner decisions Q1 (a) and Q3 (a) of 2026-11-28): Work's C7 is a compact proof band again: the one-line trial lead, the relevance line ("not JobReady@Work"), the survey line labelled as the youth
  // programs' ("From CodersTrust’s youth programs:", doc 04 4.6 C7), then the two links (it was the two-link strip of WP31, with no figure). The survey figure is stated once, with that label.
  test('Work states the youth programs’ survey figure once, labelled as theirs, under the trial and its relevance line; the two evidence links follow', async ({ page }) => {
    await open(page, 'programs/jobready-work/');
    const text = compact(await main(page));
    expect(text.split('78.3%').length - 1).toBe(1);
    expect(text).toContain('From CodersTrust’s youth programs: Among surveyed completers, employment was 78.3%');
    await expect(page.locator('#proof-band [data-trial-scope]')).toHaveText('This trial evaluated WSDFM training for women in Bangladesh, not JobReady@Work.');
    await expect(page.locator('#offer-evidence')).toHaveCount(0);
    await expect(page.locator('#proof-band .proofband__links a')).toHaveText(['The Randomized Trial', 'Impact Survey 2026']);
  });

  // WP39 (cycle-16 review): the answer names the practical work in plain words (tests/wp39.spec.ts holds both answers); each subject is a module of the course, which the build checks
  test('the NU course answer names concrete work', async ({ page }) => {
    await open(page, 'programs/nu-postgraduate-diploma/digital-marketing/');
    const dm = compact(await everything(page));
    expect(dm).toContain('Build practical work in WordPress design, content marketing, SEO and analytics, followed by the final internship, project work and seminar module.');
    expect(dm).not.toContain('You can explain the digital skills');
    await open(page, 'programs/nu-postgraduate-diploma/ict/');
    expect(compact(await everything(page))).toContain('Build practical work in programming, databases, networks and mobile applications, followed by the final project or internship module.'); // WP161 (A-33): NU's ICT syllabus ends with "Project/ Intern"
  });

  // WP39 (cycle-16 review): YouthWIDE's features band was three short cards; its third said the curriculum is "designed to keep pace as AI changes entry-level tasks" (the designed-to scope stayed).
  // WP57 (cycle-29 review, GPT-6.1 Sol G2): that band is gone, so YouthWIDE no longer states the sentence (tests/wp31.spec.ts keeps the absolute "tracks have to follow" wording off the page).
  // WP40 (cycle-17 review): Investors' three cards no longer carry the AI-ready curriculum row; its AI answer (Q5) says tracks are chosen from current employer demand, with each track's AI content and work-entry plan agreed before enrollment
  // WP175 (owner decision Q1 (a) of 2026-11-28): YouthWIDE's C8 band is back, and its third card (P3, "Tracks That Follow Employer Demand") carries the sentence again, once, inside that band.
  test('YouthWIDE states the "designed to keep pace" sentence once, in its restored C8 card; Investors’ AI answer says tracks are chosen from current employer demand', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const yw = compact(await main(page));
    expect(yw.split('designed to keep pace as AI changes entry-level tasks').length - 1).toBe(1); // WP175 (it was absent)
    expect(compact((await page.locator('#features').textContent()) ?? '')).toContain('designed to keep pace as AI changes entry-level tasks');
    expect(yw).not.toMatch(/[Tt]racks have to follow/);
    await open(page, 'partner-with-us/investors/');
    expect(compact(await everything(page))).toContain('we choose tracks from current employer demand, set per country, and agree each track’s AI content and work-entry plan with the program partner before enrollment');
  });
});

test.describe('About', () => {
  test('Mentors: no category is a band of one card', async ({ page }) => {
    await open(page, 'about/mentors/');
    const groups = page.locator('.mn-group');
    const n = await groups.count();
    expect(n).toBeGreaterThan(1);
    for (let i = 0; i < n; i++) {
      const name = await groups.nth(i).getByRole('heading', { level: 2 }).innerText();
      expect(await groups.nth(i).locator('.card').count(), name).toBeGreaterThan(1);
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Digital Marketing, Content and Language' })).toBeVisible();
    await expect(page.locator('.mn-group', { has: page.getByRole('heading', { level: 2, name: 'Digital Marketing, Content and Language' }) }).getByRole('heading', { level: 3, name: 'Papiya Nabi' })).toHaveCount(1);
  });

  test('Careers: the two application routes are explained in one line, and the H1 says what the work is', async ({ page }) => {
    await open(page, 'careers/');
    // WP166-A (marketing review R7-26): the button is repeated right after the steps, so the line under it is the other route in one sentence: "Or email your resume to career@coderstrustbd.com."
    await expect(page.locator('#apply .cr-apply .btn')).toContainText('Send Your Resume');
    // WP41 (cycle-18 review): American English, "resume" (tests/wp41.spec.ts)
    await expect(page.locator('#apply .cr-mail')).toHaveText('Or email your resume to career@coderstrustbd.com.');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Help Put Young People into Paid Digital Work');
  });

  test('Recognition: the World Bank item says which CodersTrust program it covers', async ({ page }) => {
    await open(page, 'about/recognition/');
    const item = page.locator('.rec-press__item', { hasText: 'Kosovo’s Women Go WOW' });
    await expect(item).toContainText('Women in Online Work program in Kosovo, with the World Bank Group');
    await expect(item.getByRole('link', { name: /Read the Case Study/ })).toHaveAttribute('href', /case-studies\/kosovo-women-in-online-work\/$/);
  });

  test('Impact: the SDG line keeps the registered "aligns with" wording (WP30e: it lives on Impact only, not on About)', async ({ page }) => {
    await open(page, 'impact/');
    const text = compact(await page.locator('#sdg').innerText());
    expect(text).toContain('aligns with seven SDGs');
    expect(text).not.toContain('contributes to seven SDGs');
    await open(page, 'about/');
    await expect(page.locator('#sdgs')).toHaveCount(0);
  });

  test('About: "Inclusion by Design" says who can join, in one plain sentence', async ({ page }) => {
    await open(page, 'about/');
    const text = compact(await page.locator('#how-we-work').innerText());
    // WP46 (cycle-22 review): scoped to the supported youth cohorts ("Programs" also covered the corporate, school and diploma programs)
    expect(text).toContain('Supported youth cohorts are built so that people with fewer computer or English skills can still join, with women a priority in every program.');
    expect(text).not.toContain('interview guide selection and placement');
  });
});

test.describe('Partner with Us', () => {
  test('Employers: Due Diligence in One View speaks of the employer offer, not of funders and cohorts', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    const dd = page.locator('#due-diligence');
    const text = compact(await dd.innerText());
    // WP166-B (marketing review R3-32): the "Needs Assessment First" and "Progress Evaluation" rows are gone (they repeated How It Works), and the assertions on them with them; the block is the
    // Contracting Entities row and the "Ask About Due Diligence" link, and it still speaks of no funder or cohort.
    expect(text).toContain('Contracting Entities');
    expect(text).toContain('Ask About Due Diligence');
    expect(text).not.toMatch(/tracers|funder|Safeguarding Agreed per Program|enrollment/i);
    // WP57 (cycle-29 review, GPT-6.1 Sol G7): the "Independent Evaluation Welcome" row is gone (tests/wp57.spec.ts). WP166-B: one row (it was three).
    await expect(dd.locator('.ddv__item')).toHaveCount(1);
  });

  test('Universities and Local Partners do not speak of a funder in their due-diligence item (WP34: one sentence for every audience page, no funder or contracting-party wording)', async ({ page }) => {
    for (const route of ['partner-with-us/universities/', 'partner-with-us/local-partners/']) {
      await open(page, route);
      const text = compact(await page.locator('#due-diligence').innerText());
      // WP166-B (marketing review R3-21): the brief band's line names the contracting entities, then safeguarding and reporting (it was "The contracting entity, safeguarding arrangements and reporting plan are confirmed for your program.").
      expect(text, route).toContain('CodersTrust contracts through CT USA, Inc. in the United States or CodersTrust Bangladesh Ltd. in Bangladesh, depending on the program’s country and your requirements. Safeguarding and reporting are specified for each program.');
      expect(text, route).not.toMatch(/funder|contracting party/i);
    }
  });

  test('the hub keeps the funder set, with a shorter safeguarding card and the independent-evaluation item (WP35: the reporting band is two sentences and a link, so the decision panel is gone)', async ({ page }) => {
    await open(page, 'partner-with-us/');
    const dd = compact(await page.locator('#due-diligence').innerText());
    expect(dd).toContain('Monthly Reports and Follow-Up Surveys');
    expect(dd).toContain('Consent, protected records and grievance handling are specified for each program.');
    expect(dd).toContain('We support third-party evaluation of outcomes, and the randomized trial of CodersTrust’s WSDFM program is public.');
  });

  test('Employers: one pricing sentence, and the scoped-candidate sentence is not repeated', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    // WP50 (cycle-25 review): the pricing sentence is said once, in the "What Does It Cost?" answer (a closed accordion item, so it is read from the markup's own text, not from innerText); the options band has no lead (tests/wp50.spec.ts)
    const text = compact(await everything(page));
    const pricing = 'Pricing is set per program; we share an indicative budget in the discovery session and confirm it after the needs assessment.';
    expect(text.split(pricing).length - 1).toBe(1);
    expect(text).not.toContain('Pricing is set per program and shared after the needs assessment');
    expect(text.split('scoped against the experience and credentials available').length - 1).toBeLessThanOrEqual(3);
  });

  // WP175 (owner decision Q3 (a) of 2026-11-28; doc 04 4.6 C7: [RCT] with the [TRIAL-SCOPE] line): the proof is the trial band again (#proof-band, it was the two-link strip #offer-evidence), still between the mechanism
  // band and the features
  test('Employers: proof comes before the features table, as on every other audience page (WP175: the trial band with its relevance line)', async ({ page }) => {
    await open(page, 'partner-with-us/employers/');
    const order = await page.evaluate(() => Array.from(document.querySelectorAll('main section[id]')).map((s) => s.id));
    expect(order.indexOf('proof-band'), 'trial band').toBeGreaterThan(-1);
    expect(order.indexOf('offer-evidence'), 'the two-link strip it replaced').toBe(-1);
    expect(order.indexOf('features'), 'features').toBeGreaterThan(-1);
    expect(order.indexOf('proof-band')).toBeLessThan(order.indexOf('features'));
    expect(order.indexOf('mechanism')).toBeLessThan(order.indexOf('proof-band'));
  });

  test('Foundations: one chooser, one naming scheme, measured against first paid work', async ({ page }) => {
    await open(page, 'partner-with-us/foundations/');
    const text = compact(await main(page));
    await expect(page.locator('#route-chooser')).toHaveCount(0);
    expect(text).not.toMatch(/Funding Vehicle|Track 1|Track 2|Choose Your Route/);
    // (innerText applies the uppercase styling of the table's and the offer bands' labels, so the names are read from the markup's own text; WP40: the numbered jump links are gone, the table rows and the two offer bands carry them)
    const named = compact(await everything(page));
    expect(named).toContain('Funding Route 1');
    expect(named).toContain('Funding Route 2');
    // WP39 (cycle-16 review): the features band is three short cards; the first says how results are measured. WP49 (cycle-24 review): against the agreed scorecard (which also covers completion, certification and sustained work), "including first paid work, not attendance alone"
    expect(text).toContain('Results are measured against the agreed scorecard, including first paid work, not attendance alone.');
    expect(text).not.toContain('followed through to first paid work');
    // WP30c: the "Reporting and Recognition" paragraph is gone (the features rows state reporting once); the monitoring row stays scope-aware
    expect(text).not.toContain('Funders receive job and income outcomes');
    // WP49 (cycle-24 review): the third card no longer lists the contracting entity and due-diligence documents; the Due Diligence band states them (tests/wp49.spec.ts)
    // WP166-B (marketing review R3-21): the Due Diligence line names the contracting entities (it was "The contracting entity, safeguarding arrangements and reporting plan are confirmed for your program.").
    expect(text).toContain('CodersTrust contracts through CT USA, Inc. in the United States or CodersTrust Bangladesh Ltd. in Bangladesh, depending on the program’s country and your requirements. Safeguarding and reporting are specified for each program.');
    // WP40 (cycle-17 review): the two links under the comparison are one for each route, named for what they open (tests/wp40.spec.ts)
    await expect(page.locator('#mechanism').getByRole('link', { name: 'Explore YouthWIDE Delivery' })).toHaveAttribute('href', /\/programs\/youthwide\/$/);
    await expect(page.locator('#mechanism').getByRole('link', { name: 'Explore JobReady’s Capabilities' })).toHaveAttribute('href', /\/our-model\/jobready-platform\/$/);
  });
});

test.describe('Our Model and Investors', () => {
  test('the platform names two marketplaces, and the National University onboarding figure sits in its own group', async ({ page }) => {
    await open(page, 'our-model/jobready-platform/');
    const text = compact(await main(page));
    // WP49 (cycle-24 review): the "What Is Live Today" callout is gone; the table names the two marketplaces as two rows (never "the employer and gig-work marketplaces").
    // WP163 (owner answers of 3 November 2026): the rows carry no Pre-Launch status any more (the table has no Status column).
    const rows = page.locator('#status tbody tr');
    await expect(rows.filter({ hasText: 'Gig-work (Earn) marketplace' })).toHaveCount(1);
    await expect(rows.filter({ hasText: 'Employer marketplace' })).toHaveCount(1);
    await expect(page.locator('#status')).not.toContainText('Pre-Launch');
    expect(text).not.toMatch(/employer and gig-work marketplaces/i);
    const why = page.locator('#why');
    const tile = (title: string) => why.locator('.jr__whystat', { has: page.getByRole('heading', { level: 3, name: title }) });
    await expect(tile('Being Onboarded')).toContainText('1.5M+');
    await expect(tile('Being Onboarded').locator('.status-tag')).toHaveCount(0);
    await expect(tile('Delivered Since 2014').locator('.status-tag')).toHaveText('Delivered');
    await expect(tile('Delivered Since 2014')).not.toContainText('1.5M+');
  });

  test('Our Model spells out BIGD once, where its evidence band first names it; Investors (no In Short since WP30c; WP36: its evidence band is three sentences and names no evaluator) does not name it', async ({ page }) => {
    await open(page, 'our-model/');
    const text = compact(await main(page));
    expect((text.match(/BRAC Institute of Governance and Development/g) ?? []).length).toBe(1);
    expect(text).toContain('A randomized trial by the BRAC Institute of Governance and Development (BIGD) found');
    await open(page, 'partner-with-us/investors/');
    await expect(page.locator('#in-short')).toHaveCount(0);
    expect(compact(await page.locator('#proof-band').innerText())).toContain('A randomized trial of CodersTrust’s WSDFM program found women offered a place were 10 percentage points more likely to be employed.'); // WP172 (owner decision 2026-11-27): the published study's figures (it was 10.3)
    expect(compact(await main(page))).not.toMatch(/BIGD|BRAC Institute of Governance and Development/);
  });

  test('TalentLEAP: supported cohorts, further levels, typical timing, BIGD spelled out once', async ({ page }) => {
    await open(page, 'our-model/talentleap/');
    const text = compact(await everything(page));
    expect(text).toContain('every supported TalentLEAP cohort pairs'); // WP146: Q14 reads "Compared with a self-paced course alone, every supported …"; WP118: the sentence opened "As agreed in the program scope, every supported …"; WP141: the qualifier is stated once per page
    // WP48 (cycle-23 review): "... progressive levels as further levels are published." (it ended ", so completers can keep advancing as further levels are published"; tests/wp48.spec.ts).
    // WP49 (cycle-24 review): the shared "What Happens When Funding Ends?" answer no longer carries that TalentLEAP clause (tests/wp49.spec.ts); the page's own worked example states the levels
    expect(text).not.toContain('TalentLEAP is designed to organize skills into career paths with progressive levels as further levels are published');
    expect(text).not.toContain('TalentLEAP organizes skills into career paths with progressive levels. In this example, Level 1 is Competent; Proficient and Expert are the planned next levels.'); // WP154: the example band has no lead; the opening says the planned levels once
    expect(text).toContain('Levels run from Competent to Proficient and Expert, and three months of milestone-based mentoring follow the course.'); // WP166-B (marketing review R2-34): the opening's level sentence (it was "Its levels run from Competent to Proficient and Expert."). WP163: no level is labelled planned (it said "The first published TalentLEAP level is Competent; Proficient and Expert levels are planned.")
    // WP80 (item 1): the FAQ answer now opens "Yes, for CodersTrust’s WSDFM program." and names the evaluator in its second sentence.
    expect(text).toContain('The BRAC Institute of Governance and Development (BIGD) at BRAC University ran a randomized controlled trial');
  });

  // WP37 (cycle-14 review): Our Model has its own two-sentence variant of the timeline answer ("allow about three weeks ... then 6–8 weeks ..."), hedged by "allow about"; WP40 (cycle-17 review): YouthWIDE, whose "What Happens Next"
  // shows the sequence, uses it too; the Governments variant kept "typically". WP50 (cycle-25 review, item 23): the Governments variant is the procurement sentence alone, with no grant-pilot timing to hedge (tests/wp50.spec.ts)
  test('the timeline answers: YouthWIDE and Our Model state the 6–8 weeks after signing; Governments states no timing beyond the agency’s own procurement timeline', async ({ page }) => {
    for (const route of ['programs/youthwide/', 'our-model/']) {
      await open(page, route);
      const text = compact(await everything(page));
      expect(text, route).toContain('Target timing for grant-funded pilots: training starts 6–8 weeks after signing. Public procurement follows the agency’s own timeline.');
    }
    await open(page, 'partner-with-us/governments/');
    const gov = compact(await everything(page));
    // WP166-B (marketing review R3-26): the answer opens with the labs the agency already runs, then the procurement timeline (it was "Public procurement follows the agency’s own timeline, so the first step is a briefing for your ministry.").
    expect(gov).toContain('Delivery uses government digital labs you already run. Timing follows your agency’s own procurement timeline, so the first step is a briefing for your ministry.');
    expect(gov).not.toMatch(/agreement typically takes about three weeks|typically in training 6–8 weeks after signing/);
  });

  test('Investors: program results appear once, the national-scale answer leads with CodersTrust’s role', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const text = compact(await main(page));
    // WP30c: the reach band no longer carries the pointer sentence; the program tiles still appear only in Proof in Practice (see tests/wp24a-pages.spec.ts)
    expect(text).not.toContain('The outcomes behind these figures appear once');
    const item = page.locator('#faq details', { hasText: 'Can You Deliver at National Scale?' });
    await expect(item).toHaveCount(1);
    const answer = compact((await item.textContent()) ?? '');
    expect(answer.indexOf('CodersTrust provided the curriculum')).toBeGreaterThan(-1);
    // WP155 (Polish 3): the answer no longer restates the 25,125 (the page states it in the contract-scope tile and the reach reconciliation); it leads with CodersTrust’s role and points to the figures above.
    expect(answer.indexOf('CodersTrust provided the curriculum')).toBeLessThan(answer.indexOf('the national program met its target (figures above)'));
    expect(answer).not.toContain('25,125');
  });

  test('the employer and gig-work marketplaces are named as two, wherever the page speaks of them', async ({ page }) => {
    for (const route of ['our-model/jobready-platform/', 'programs/jobready-work/', 'partner-with-us/employers/', 'partner-with-us/investors/', 'partner-with-us/foundations/']) {
      await open(page, route);
      expect(compact(await everything(page)), route).not.toMatch(/employer and gig-work/i);
    }
  });
});

test.describe('layout', () => {
  for (const vp of [DESKTOP, MOBILE]) {
    test(`changed pages do not scroll sideways at ${vp.width}px`, async ({ page }) => {
      await page.setViewportSize(vp);
      for (const route of ['impact/', 'programs/', 'programs/youthwide/', 'about/mentors/', 'partner-with-us/', 'partner-with-us/employers/', 'partner-with-us/foundations/', 'our-model/', 'our-model/jobready-platform/', 'partner-with-us/investors/']) {
        await open(page, route);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, route).toBeLessThanOrEqual(0);
      }
    });
  }
});
