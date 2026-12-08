import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { titleCase } from '../src/lib/titleCase.mjs';
import { fact } from '../src/data/facts';
import { DESKTOP, MOBILE, open } from './support/browser';
import { listPages } from './support/pages';

/**
 * WP45 behaviors (cycle-21 whole-site review, Claude Sonnet 5.5 items 9-29): the Bangladesh initiative is an aim, not an existing national program (Programs menu and panel, Home slide 7, YouthWIDE); Home's trial slide leads with the
 * income result, its government slide states the contract scope in GV-12's note, its speed slide says "Most", its reach slide states the 15 in the heading (WP53: the speed and reach slides, and Home's programs slide, are gone), and its closing band has no grant-funding block; the partner hub has no
 * reporting band and two FAQs; the Programs card links Foundations; the Investors scale answer says "designed to run"; the Our Model menu names both marketplaces; the Recognition H1 is the HolonIQ listing; the Her Power post carries a
 * delivery note; the hub and Our Model state the same cost inclusions; the survey's +$82 tile says whose change it is; the Samina alt text; no bare "pp" or "MENA"; the SDG award has the register's name. Retrospective coverage (the owner
 * exempted this project from test-first work); run `npm run build` first, then `PORT=<port> npx playwright test tests/wp45.spec.ts --project=chromium`.
 */

const compact = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
const mainText = async (page: Page) => compact(await page.locator('main').textContent());
const texts = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
const hrefs = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''));
const sitePath = (href: string) => href.replace(/^\/ctg(?=\/)/, '');
const slide = (page: Page, n: number) => page.locator('[data-hs-slide]').nth([0, 3, 1, 2][n - 1]); // WP166-A (R1-11): n is the slide's position before the reorder (1 trial, 2 government, 3 survey, 4 program results); the carousel now runs trial, survey, program results, government
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
/** The visible text of a built page's HTML (scripts, styles and the head dropped), for scans across every page. */
const visible = (html: string) =>
  html
    .replace(/<head[\s\S]*?<\/head>/i, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');
const builtPages = () => listPages().map((p) => ({ route: p.route, html: readFileSync(p.file, 'utf8') }));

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

test.describe('The Bangladesh initiative is an aim, not an existing national program (item 9)', () => {
  // The three regions are named on the YouthWIDE page, the Programs hub card and the funding-route table; the one-line menu description says "three regions" (it was kept short for Home's former programs slide, which is gone: WP53)
  // WP54 (cycle-28 review, Claude S7): the menu line no longer carries the Bangladesh aim ("..., with a Bangladesh initiative that aims to train 2 million vulnerable youth by 2030."); the aim stays on the YouthWIDE page, the Programs hub and Impact (tests/wp54.spec.ts)
  const LINE = 'For governments and funders: co-funded country cohorts designed for three regions.'; // WP166-A (marketing review R7-12): the menu line names the audience first

  test('the Programs menu and its featured panel say the cohorts are designed for three regions (IN-02) and no longer state the Bangladesh initiative’s aim (IN-01); WP53: Home’s carousel does not repeat it on a programs slide', async ({ page }) => {
    await open(page, '');
    expect(fact('IN-01').stat?.value, 'the register’s aim is 1 million (owner 2026-10-23)').toBe('1 million');
    expect(compact(await page.locator('#mega-programs a.mega__link[href$="programs/youthwide/"] .mega__desc').textContent())).toBe(LINE);
    expect(compact(await page.locator('#mega-programs .mega__feature-text').textContent())).toBe('From training to paid digital work, country by country.'); // WP166-A (R7-08): the panel carries the YouthWIDE H1
    await expect(page.locator('#results .hs__program')).toHaveCount(0);
    const factIds = await page.locator('#mega-programs a.mega__link[href$="programs/youthwide/"]').evaluate((el) => `${el.getAttribute('data-fact') ?? ''} ${el.querySelector('[data-fact]')?.getAttribute('data-fact') ?? ''}`);
    expect(factIds).toContain('IN-02');
    expect(factIds).not.toContain('IN-01');
  });

  // WP53 (owner follow-up, 2026-10-16): "Reference" was the jargon WP52 removed from the glance row and IN-02, so the band was headed "Bangladesh: Delivery Base and 2030 Aim"; WP99 (owner answer 2026-10-28, Q1): it is "Delivery Base in Bangladesh and the 2030 Aim" because the aim now reaches beyond Bangladesh
  test('YouthWIDE: the Bangladesh band is headed "Delivery Base in Bangladesh and the 2030 Aim" (Title Case), the glance row says "aims", the meta description says "a 2030 aim"', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const heading = page.locator('section#governments').getByRole('heading', { level: 2 });
    // WP166-B (marketing review R2): the band is headed with its benefit (it was "Delivery Base in Bangladesh and the 2030 Aim"); its 2030 aim tile still says the aim is not a delivered figure
    await expect(heading).toHaveText('Designed for the Digital Labs and Colleges Governments Already Have');
    expect('Designed for the Digital Labs and Colleges Governments Already Have').toBe(titleCase('Designed for the Digital Labs and Colleges Governments Already Have'));
    expect(compact(await page.locator('section#governments').textContent())).toContain('An ambition, depending on government and donor commitments; not a delivered figure.');
    expect(compact(await page.locator('#program-glance .pg__row').first().textContent())).toContain('Bangladesh is where most delivery has been. YouthWIDE aims to train 1 million educated youth (Higher Secondary Certificate or above) for digital employment by 2030, in Bangladesh and similar countries in South Asia and the Middle East and North Africa, depending on government and donor commitments.');
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toContain('co-funded cohorts designed for three regions, with a 2030 aim.'); // WP107: the description no longer narrows the aim to Bangladesh (WP104 had dropped "with a" to stay within 155; the sentence is 147 characters now)
    expect(description!.length).toBeLessThanOrEqual(155);
  });

  test('no built page calls the Bangladesh initiative "a national initiative"', async () => {
    const hits = builtPages().filter((p) => /national initiative/i.test(visible(p.html)) || /national initiative/i.test(p.html.match(/<meta[^>]+name="description"[^>]*>/i)?.[0] ?? ''));
    expect(hits.map((p) => p.route)).toEqual([]);
  });
});

test.describe('Home: the trial slide leads with income and keeps its scope (item 11)', () => {
  // WP48 (cycle-23 review): the heading itself named the predecessor program ("Women Offered a Place in a Predecessor Program Earned an Estimated 41% More")
  // WP50 (cycle-25 review): the heading is "Women Offered a Place Earned an Estimated 41% More" and the slide's eyebrow is "Randomized Trial of CodersTrust’s WSDFM Program"; the >4× tile's caption says the multiple in words (tests/wp50.spec.ts)
  test('slide 1 is "Women Offered a Place Earned an Estimated 38% More per Month": RC-01 and RC-04, CodersTrust’s WSDFM program named in the eyebrow and the lead, the >4× tile kept', async ({ page }) => {
    await open(page, '');
    const first = slide(page, 1);
    await expect(first.locator('h3')).toHaveText('Women Offered a Place Earned an Estimated 38% More per Month');
    expect(await first.locator('h3').getAttribute('data-fact')).toBe('RC-01');
    expect(compact(await first.locator('.hs__lead').textContent())).toBe('In CodersTrust’s WSDFM program, women offered a place had an estimated 38% higher monthly income than the control group, about $25 more a month on a control-group mean of about $68.' /* WP167 (owner approval of 2026-11-23, R1-13): the lead gives the base */); // WP63 (cycle-35 review, GLM L4)
    expect(await first.locator('.hs__lead').getAttribute('data-fact')).toBe('RC-01 RC-04');
    expect(fact('RC-01').stat?.value).toBe('+38%');
    expect(fact('RC-04').stat?.value).toBe('+$25');
    await expect(first.locator('.hs__eyebrow')).toHaveText('Randomized Trial of CodersTrust’s WSDFM Program');
    // WP54 (cycle-28 review, Grok R2): the callout named the comparison and its average (tests/wp54.spec.ts); WP59 (cycle-31 review, Kimi K3): and stated the +10.3 it compares
    // WP166-A (marketing review R1-02, R1-06): the benchmark is the second sentence of the hero's trial card, right under the +10.3; the slide's callout is the peer-reviewed publication (RC-15)
    expect(compact(await first.locator('.hs__proof').textContent())).not.toContain('>4×');
    expect(compact(await first.locator('.hs__proof').textContent())).toContain('Published in a peer-reviewed journal: Economic Development and Cultural Change (October 2026).');
    await expect(page.locator('.hh__card[data-fact="RC-02"] [data-fact="RC-06a"]')).toHaveText('That is more than four times the 2.3-point average across nine vocational-training trials.');
  });

  test('the employment result is no longer retold in the slide’s heading or lead (the hero card, the bar and the >4× tile state it)', async ({ page }) => {
    await open(page, '');
    const first = slide(page, 1);
    expect(compact(await first.locator('h3').textContent())).not.toMatch(/Women in Work|10\.3|percentage points/);
    expect(compact(await first.locator('.hs__lead').textContent())).not.toMatch(/more likely to be employed|10\.3/);
  });

  // WP166-A (marketing review R1-03, R1-17): the Includes band and its "Progress You Can Check" card are gone; the hero lead makes the monthly-reports promise, and the page's one scope sentence closes the Mechanism band
  // WP175 (owner decision of 2026-11-28, Q1 (a)): the Includes band is back with its "Progress You Can Check" card, its one line unscoped as this item left it (the scope sentence closes the Mechanism band)
  test('"Progress You Can Check" is back with the Includes band (WP175), in one line; the hero lead promises the monthly reports and the scope sentence stays', async ({ page }) => {
    await open(page, '');
    const card = page.locator('#features li.card', { has: page.locator('h3', { hasText: 'Progress You Can Check' }) });
    await expect(card.locator('.card__text')).toHaveText('Monthly reports show progress toward paid work.');
    expect((await mainText(page)).split('Monthly reports show progress toward paid work.').length - 1).toBe(1);
    await expect(page.locator('main .hh__lead')).toContainText('with monthly reports on their progress');
    await expect(page.locator('#mechanism .mech__scope')).toHaveText('Inclusions and reporting on this page are agreed in the program scope.');
  });
});

test.describe('Home: the government slide states the contract scope in GV-12’s note (item 10)', () => {
  test('slide 2 says the total is contract scope and includes Her Power’s national program, which trained 25,125 women (the Impact tile prints the same note) and keeps the National University sentence', async ({ page }) => {
    await open(page, '');
    const lead = slide(page, 2).locator('.hs__lead');
    // WP46 (cycle-22 review): the note said who trained whom ("which trained 25,125 women; CodersTrust trained 2,500 women directly", GV-01 and GV-11) and the last sentence names its subject ("CodersTrust is the official training partner of ...")
    // WP48 (cycle-23 review): the slide kept only the note's first clause ("contract scope, not a count of completers"). WP57 (cycle-29 review, Grok R2 with Gemini GM1): it says again that the total includes Her Power's national program (25,125 women trained; CodersTrust trained 2,500 directly),
    // in the note's WP35 wording, so the lead rests on GV-12 and GV-01 (tests/wp57.spec.ts)
    expect(compact(await lead.textContent())).toBe(
      'Five government contracts with training and curriculum work scoped for 30,000+ people, not a count of completers. Her Power, one of the five, trained 25,125 women nationally, its full target; CodersTrust trained 2,400 directly. As the official training partner of Bangladesh’s National University for digital career skills and credentials, CodersTrust is onboarding 1.5M+ of the university’s own learners, who are not learners trained by CodersTrust.',
    );
    expect(await lead.getAttribute('data-fact')).toBe('GV-12 GV-01 GV-11 SC-04');
    expect(compact(await lead.textContent())).not.toContain('not people trained');
    expect(fact('GV-12').stat?.glance?.note).toBe('The figure is contract scope, not a count of completers. It includes Her Power’s national program, which trained 25,125 women and met its target; CodersTrust trained 2,400 women directly.');
  });
});

test.describe('Home: the speed and reach slides (items 16 and 28; WP53: they are gone)', () => {
  // WP46 (cycle-22 review, owner answer 2026-10-15): the six months are counted from the end of the course (tests/wp46.spec.ts)
  // WP48 (cycle-23 review, item 32): OC-05 is cumulative and includes the 23.3% who first earned DURING the course, so "within six months of the course ending" contradicted itself (tests/wp48.spec.ts)
  // WP53 (owner decision 2026-10-16): the speed slide ("Most Surveyed New Earners Were Earning by Six Months After the Course") is gone; its finding is the survey slide's one body line, tied to OC-05, with the base the register defines
  // WP54 (cycle-28 reviews, Claude S23 and GLM L1): the line leads with its base, "Of the 172 surveyed completers who first earned during or after training, 58.7% ...", and no longer uses the register's term (tests/wp54.spec.ts)
  test('the survey slide (slide 3) carries the 55.9% in one body line tied to OC-05, with its base, "the 222 surveyed completers who first earned during or after training"', async ({ page }) => {
    await open(page, '');
    const s = slide(page, 3);
    await expect(s.locator('h3')).toHaveText('Surveyed Completers Report Higher Income');
    await expect(s.locator('.hs__lead')).toHaveCount(1);
    expect(await s.locator('.hs__lead').getAttribute('data-fact')).toBe('OC-05');
    expect(compact(await s.locator('.hs__lead').textContent())).toContain('55.9%');
    expect(compact(await s.locator('.hs__lead').textContent())).toContain('the 222 surveyed completers who first earned during or after training');
    expect(compact(await page.locator('#results').textContent())).not.toContain('Most Surveyed New Earners Were Earning');
  });

  // WP53 (owner decision 2026-10-16): the reach slide ("Programs in 15 Countries and Territories" then, SC-03's detail line) is gone; SC-03 stays the register's value and the hero's reach card (SC-16) says the countries and territories.
  // WP55 (owner decision 2026-10-18): the count was 17 (Egypt and Benin added). WP56 (owner decision 2026-10-18, Somalia merged into Somaliland): it is 16, so the guards below name 16 and 15 other, and still refuse the earlier counts.
  test('the reach slide is gone: SC-03 is still "16" in the register, and no slide says "Programs in 16 Countries and Territories" (or the earlier 17) or links "Explore Global Reach"', async ({ page }) => {
    expect(fact('SC-03').stat?.value).toBe('16');
    await open(page, '');
    const region = compact(await page.locator('#results').textContent());
    expect(region).not.toContain('Programs in 16 Countries and Territories');
    expect(region).not.toContain('Programs in 17 Countries and Territories');
    expect(region).not.toContain('Bangladesh plus 15 other countries and territories');
    expect(region).not.toContain('Bangladesh plus 16 other countries and territories');
    await expect(page.locator('#results a', { hasText: 'Explore Global Reach' })).toHaveCount(0);
  });

  test('the carousel keeps four slides, one height, and no horizontal overflow at 1280 and 390', async ({ page }) => {
    for (const vp of [DESKTOP, MOBILE]) {
      await page.setViewportSize(vp);
      await open(page, '');
      await expect(page.locator('[data-hs-slide]')).toHaveCount(4);
      const heights = await page.locator('[data-hs-slide]').evaluateAll((els) => els.map((e) => Math.round((e as HTMLElement).scrollHeight)));
      const track = await page.locator('[data-hs-track]').evaluate((e) => Math.round((e as HTMLElement).clientHeight));
      for (const h of heights) expect(h, `${vp.width}px`).toBeLessThanOrEqual(track + 1);
      expect(await noOverflow(page), `${vp.width}px`).toBe(true);
    }
  });
});

// WP48 (cycle-23 review, consistent with the owner decision of 2026-10-15): YouthWIDE's cost band, headed "Training Without Work Entry Leaves Budgets Without Results" here, is gone (Home carries the shared band; tests/wp48.spec.ts)
test.describe('YouthWIDE: the cost heading (item 28; WP48: the band is gone)', () => {
  test('"Training Without Work Entry Leaves Budgets Without Results" is on no page; it stays in Title Case', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    await expect(page.locator('#cost')).toHaveCount(0);
    expect(builtPages().filter((p) => p.html.includes('Training Without Work Entry Leaves Budgets Without Results')).map((p) => p.route)).toEqual([]);
    expect('Training Without Work Entry Leaves Budgets Without Results').toBe(titleCase('Training Without Work Entry Leaves Budgets Without Results'));
  });
});

test.describe('Home: the closing band has no grant-funding block (item 26)', () => {
  test('the call to action is its heading, the button, the text links and the micro-commitment; "Planning a Grant-Funded Cohort?" is gone', async ({ page }) => {
    await open(page, '');
    const cta = page.locator('#cta');
    await expect(cta.getByRole('heading', { level: 2 })).toHaveText('Let’s Design Your First Cohort');
    await expect(cta.locator('h3')).toHaveCount(0);
    expect(compact(await cta.textContent())).not.toMatch(/Planning a Grant-Funded Cohort|Work backward from your intended training start date/);
    await expect(cta.locator('.btn')).toHaveCount(1);
    expect(compact(await cta.textContent())).toContain('A discovery session is a conversation, not a commitment.');
    expect(await page.content()).not.toContain('cta-band__plan');
  });
});

test.describe('Partner with Us hub: no reporting band, two FAQs, no dead link (item 12)', () => {
  test('the band "Monthly Reports and Quarterly Reviews" (#review-cycle) is gone; the due-diligence view states reporting and safeguarding once', async ({ page }) => {
    await open(page, 'partner-with-us/');
    await expect(page.locator('#review-cycle')).toHaveCount(0);
    expect(await mainText(page)).not.toContain('Monthly Reports and Quarterly Reviews');
    expect(await mainText(page)).not.toContain('See What YouthWIDE Reports');
    expect(await texts(page, '#due-diligence .ddv__title')).toEqual(['Contracting Entities', 'Monthly Reports and Follow-Up Surveys', 'Safeguarding Agreed per Program', 'Independent Evaluation Welcome']);
  });

  test('the FAQ block is two questions (the country and the cost) with the new lead-in; the FAQ JSON-LD lists the same two', async ({ page }) => {
    await open(page, 'partner-with-us/');
    expect(await texts(page, '#faqs details > summary')).toEqual(['Will This Work in Our Country?', 'What Does It Cost?']);
    // WP63 (cycle-35 review, Kimi K8, polish): "Two questions partners ask first." (it said "Two questions every partner asks.")
    await expect(page.locator('#faqs .sh__lead')).toHaveText('Two questions partners ask first. Each route page answers the rest.');
    expect((await faqJsonLd(page)).map((q) => q.name)).toEqual(['Will This Work in Our Country?', 'What Does It Cost?']);
    const text = await mainText(page);
    expect(text).not.toContain('How Do You Prove Outcomes?');
    expect(text).not.toContain('What About Safeguarding and Data Protection?');
  });

  test('the "Monthly Reports and Follow-Up Surveys" card links to where Governance answers it, and no page links to the removed band', async ({ page }) => {
    await open(page, 'partner-with-us/');
    const link = page.locator('#due-diligence .ddv__item', { hasText: 'Monthly Reports and Follow-Up Surveys' }).locator('a.ddv__link');
    await expect(link).toHaveText('How We Track Outcomes');
    expect(sitePath((await link.getAttribute('href')) ?? '')).toBe('/about/governance/#faq');
    await open(page, 'about/governance/');
    await expect(page.locator('#faq')).toHaveCount(1);
    const dead = builtPages().filter((p) => p.html.includes('#review-cycle'));
    expect(dead.map((p) => p.route)).toEqual([]);
  });

  // WP48 (cycle-23 review): Foundations' callout is gone (its "Progress You Can See Every Month" card says the same; tests/wp48.spec.ts); Development Partners keeps its callout
  for (const route of ['partner-with-us/development-partners/']) {
    test(`${route}: the "Reporting and Review" callout keeps its sentence and has no link to the removed band`, async ({ page }) => {
      await open(page, route);
      const callout = page.locator('.callout', { has: page.locator('.eyebrow', { hasText: 'Reporting and Review' }) });
      await expect(callout).toHaveCount(1);
      expect(compact(await callout.locator('.callout__body p').first().textContent())).toBe('For supported cohorts, monthly reports track progress; quarterly reviews guide corrective action and any expansion.');
      await expect(callout.locator('a')).toHaveCount(0);
      expect(compact(await callout.textContent())).not.toContain('See Reporting and Review');
      expect((await hrefs(page, 'main a')).some((h) => h.includes('#review-cycle'))).toBe(false);
    });
  }
});

test.describe('Programs: the YouthWIDE card links every audience it names (item 13)', () => {
  test('"Governments, Development Partners and Foundations" (WP67, cycle-38 review: it said "... and Funders") has For Governments, For Development Partners and For Foundations links', async ({ page }) => {
    await open(page, 'programs/');
    const card = page.locator('#programs-grid li:has(a[href$="programs/youthwide/"])');
    // WP166-B (marketing review R2-41): the card's first link is its own page, "Explore YouthWIDE", before the three audience links
    expect(await texts(page, '#programs-grid li:has(a[href$="programs/youthwide/"]) .hub__partner a')).toEqual(['Explore YouthWIDE', 'For Governments', 'For Development Partners', 'For Foundations']);
    expect((await hrefs(page, '#programs-grid li:has(a[href$="programs/youthwide/"]) .hub__partner a')).map(sitePath)).toEqual(['/programs/youthwide/', '/partner-with-us/governments/', '/partner-with-us/development-partners/', '/partner-with-us/foundations/']);
    // WP106 (Polish, accepted): the card is sibling length; the full aim statement and the three regions stay on the YouthWIDE page (tests/wp106.spec.ts item 7)
    // WP166-B (marketing review R2-41): the card says what the program does (it said "The youth digital-employment program, designed as co-funded country cohorts. It aims to train 1 million educated youth by 2030, depending on government and donor commitments."); the aim is on the YouthWIDE page only
    expect(compact(await card.textContent())).toContain('Prepares educated, unemployed and underemployed youth for paid digital work through training, mentoring and placement support, in co-funded country cohorts.');
    expect(compact(await card.textContent())).not.toContain('It aims to train');
  });
});

test.describe('Investors: the scale answer says larger programs are designed to run 10 cohorts in parallel (item 14)', () => {
  test('the FAQ answer and its JSON-LD carry "are designed to run"', async ({ page }) => {
    await open(page, 'partner-with-us/investors/');
    const item = page.locator('#faq details', { has: page.locator('summary', { hasText: 'Can You Deliver at National Scale?' }) });
    const answer = compact(await item.locator('.faq__a').textContent());
    expect(answer).toContain('larger programs are designed to run up to 10 cohorts in parallel through facilitators trained by CodersTrust (Training of Trainers) in existing labs and colleges.');
    expect(answer).not.toContain('larger programs run up to 10 cohorts');
    expect((await faqJsonLd(page)).find((q) => q.name === 'Can You Deliver at National Scale?')?.text).toContain('larger programs are designed to run up to 10 cohorts in parallel');
  });
});

// WP163 (owner answers of 3 November 2026): the menu line says what the platform offers, with no live or pre-launch label; it names the marketplaces together as "work marketplaces", never "employer and gig-work".
test.describe('Our Model menu names the platform’s capabilities (item 15)', () => {
  const LINE = 'An AI Tutor, adaptive learning paths, an AI career coach, partner portals and work marketplaces.';

  test('the menu line and the featured panel say it as IN-04 does, never "employer and gig-work"', async ({ page }) => {
    await open(page, '');
    expect(compact(await page.locator('#mega-model a.mega__link[href$="our-model/jobready-platform/"] .mega__desc').textContent())).toBe(LINE);
    // WP166-A (marketing review R7-08): the featured panel no longer repeats the menu line beside it; it says what the platform is for (the JobReady Platform page's own words)
    expect(compact(await page.locator('#mega-model .mega__feature-text').textContent())).toBe('Built to connect learning to work.');
    expect(fact('IN-04').text).toContain('the employer marketplace and the gig-work marketplace.');
    expect(compact(await page.locator('header').first().textContent())).not.toMatch(/employer and gig-work|pre-launch|are live/i);
  });
});

test.describe('Recognition: the H1 is the listing the register supports (item 17)', () => {
  test('"Twice Listed in the HolonIQ South Asia EdTech 100" (PA-08: listed in 2023 and 2024); the lead does not repeat it and the Industry Recognition band keeps the years', async ({ page }) => {
    await open(page, 'about/recognition/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Twice Listed in the HolonIQ South Asia EdTech 100');
    expect('Twice Listed in the HolonIQ South Asia EdTech 100').toBe(titleCase('Twice Listed in the HolonIQ South Asia EdTech 100'));
    expect(fact('PA-08').text).toMatch(/2023 .*and 2024/);
    expect(await mainText(page)).not.toContain('Recognized, Honored and Covered Worldwide');
    // WP129 (owner run 4): the lead now opens with the listing the H1 states, so it has a subject (WP45 had dropped it)
    // WP166-A (marketing review R1-39): the listing band, which repeated the H1, is gone; its sentence (PA-08, with the STEAM category) opens the lead verbatim, and the lead's second sentence names the page's other sections
    expect(compact(await page.locator('main .hero').textContent())).toContain('CodersTrust was listed in the HolonIQ South Asia EdTech 100 in 2023 (STEAM category) and 2024. Also on this page: founder honors, World Bank pages that name CodersTrust, press coverage from 2014 to 2016 and a press kit.');
    expect(compact(await page.locator('main .hero').textContent())).not.toContain('has received appointments and honors');
    await expect(page.locator('#listing')).toHaveCount(0);
  });
});

test.describe('News: the Her Power post carries a delivery note (item 20)', () => {
  const HER_POWER = 'news/25000-trainees-her-power-empowerment-of-women-through-ict-frontier-initiative/';

  // WP166-C (R5-08): the note is a line of its own directly under the H1 (it was the banner's last line); the banner keeps the dates and the short note
  test('the post carries "Delivered: the national program trained 25,125 women, its full target." under its H1 (WP83 had "Target: Her Power is a national program to train 25,125 women."; WP85, owner update 2026-10-24), tied to GV-01; the headline is unchanged', async ({ page }) => {
    await open(page, HER_POWER);
    const banner = page.locator('.archive-banner');
    const note = page.locator('.art__head .art__note');
    await expect(banner.locator('.art__note, .archive-banner__note')).toHaveCount(0);
    // WP46 (cycle-22 review): the note closes with a text link to the Her Power case study (the sentence itself is unchanged)
    await expect(note).toHaveText('Delivered: the national program trained 25,125 women, its full target. See the Her Power case study.');
    await expect(note.locator('a')).toHaveText('See the Her Power case study.');
    expect(await note.locator('a').getAttribute('href')).toMatch(/\/impact\/case-studies\/her-power\/$/);
    expect(await note.getAttribute('data-fact')).toBe('GV-01');
    expect(fact('GV-01').text).toContain('a national program that trained 25,125 women');
    expect(compact(await banner.textContent())).toContain('Lightly edited. Titles, offices and figures are as of publication;'); // WP166-C: the shorter note (it opened "Archived post, lightly edited.")
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Her Power Contract Aims to Train 25,125 Women: Empowerment of Women Through ICT Frontier Initiative');
  });

  test('another archived post has the standard banner and no note', async ({ page }) => {
    await open(page, 'news/coderstrust-chairman-mr-aziz-ahmad-receives-sdg-life-achievement-award-from-the-unsgii/');
    await expect(page.locator('.archive-banner')).toHaveCount(1);
    await expect(page.locator('.archive-banner__note, .art__note')).toHaveCount(0);
  });
});

// WP46 (cycle-22 review): Our Model no longer prints the hub's inclusion answer word for word; its "What Does It Cost?" is the one-line route answer with a link to the hub's FAQ (tests/wp46.spec.ts)
test.describe('The cost inclusions are one sentence in the hub (item 21); Our Model links to it (WP46)', () => {
  const SENTENCE = 'Supported youth cohorts include outreach and selection, training, certification exam preparation and one exam fee per trainee (any further attempts set per program), three months of mentoring, placement support and 12 months of outcome tracking after each course.';
  const COST = `Pricing is set per program; we share an indicative budget in the discovery session. ${SENTENCE} Devices, stipends, connectivity and independent evaluation are budgeted separately where needed.`;

  for (const route of ['partner-with-us/']) {
    test(`${route}: "What Does It Cost?" is the three-sentence answer, tied to PD-02, and the FAQ JSON-LD says the same words`, async ({ page }) => {
      await open(page, route);
      const item = page.locator('details', { has: page.locator('summary', { hasText: 'What Does It Cost?' }) });
      await expect(item).toHaveCount(1);
      // WP145: the hub's program-scope sentence closes the answer on the page (not in the FAQ JSON-LD).
      expect(compact(await item.locator('.faq__a').textContent())).toBe(`${COST} Inclusions, exam terms and reporting on this page are agreed in the program scope.`);
      // (the hub’s FAQ block also writes its FAQPage JSON-LD; the Our Model page prints the answers without structured data)
      if (route === 'partner-with-us/') expect((await faqJsonLd(page)).find((q) => q.name === 'What Does It Cost?')?.text).toBe(COST);
      const tagged = await item.evaluate((el) => [el, ...Array.from(el.querySelectorAll('[data-fact]'))].map((e) => e.getAttribute('data-fact') ?? '').join(' '));
      expect(tagged).toContain('PD-02');
    });
  }

  test('our-model/: "What Does It Cost?" is the one-line route answer and a link to the hub FAQ, tied to PD-02; the inclusion sentence is not printed a second time', async ({ page }) => {
    await open(page, 'our-model/');
    const item = page.locator('details', { has: page.locator('summary', { hasText: 'What Does It Cost?' }) });
    await expect(item).toHaveCount(1);
    expect(compact(await item.locator('.faq__a').textContent())).toBe('Pricing is set per program; we share an indicative budget in the discovery session. See what a supported cohort includes.');
    expect(await item.locator('.faq__a a').getAttribute('href')).toMatch(/\/partner-with-us\/#faqs$/);
    expect(compact(await page.locator('main').textContent())).not.toContain(SENTENCE);
    const tagged = await item.evaluate((el) => [el, ...Array.from(el.querySelectorAll('[data-fact]'))].map((e) => e.getAttribute('data-fact') ?? '').join(' '));
    expect(tagged).toContain('PD-02');
  });

  test('every inclusion in the sentence is one of PD-02’s standard inclusions', async () => {
    const pd02 = fact('PD-02').text.toLowerCase();
    for (const phrase of ['outreach and selection', 'certification exam preparation and one exam fee per trainee (any further attempts set per program)', 'three months of mentoring', 'placement support', 'outcome tracking for 12 months after each course']) expect(pd02, phrase).toContain(phrase);
  });
});

// Impact Report 261206C (register v1.32, 2026-12-08): OC-03c (the +$82 median change per person) is withdrawn, because the report does not print it.
test.describe('Outcomes 2026: no median-change tile; the before-training median stays on the $245 tile (item 22)', () => {
  test('the OC-03c tile is gone; the $245 tile says "the median before training was $82" (WP67, cycle-38 review: it said "up from $98 before training")', async ({ page }) => {
    await open(page, 'impact/outcomes-2026/');
    await expect(page.locator('[data-fact="OC-03c"]')).toHaveCount(0);
    expect(compact(await page.locator('main').textContent())).not.toContain('Median Change per Person');
    expect(compact(await page.locator('#summary [data-fact="OC-03"] .stat').textContent())).toContain('the median before training was $82');
  });
});

test.describe('Stories: the Samina portrait’s alt text (item 24)', () => {
  test('"Portrait of Samina Tasneem Chowdhury", like the other portraits; no mention of a Fiverr profile', async ({ page }) => {
    await open(page, 'impact/case-studies/wsdfm-women-freelancers/');
    expect(await page.locator('img[alt="Portrait of Samina Tasneem Chowdhury"]').count()).toBeGreaterThan(0);
    expect(await page.content()).not.toContain('from her Fiverr profile');
  });
});

test.describe('No bare "pp" and no "MENA" (item 25)', () => {
  test('no built page shows "pp" as a unit or the abbreviation MENA (text, attributes and structured data)', async () => {
    const bare = builtPages().filter((p) => /\bpp\b/.test(visible(p.html)) || /\b[0-9] pp\b/.test(p.html));
    expect(bare.map((p) => p.route)).toEqual([]);
    const mena = builtPages().filter((p) => /\bMENA\b/.test(p.html));
    expect(mena.map((p) => p.route)).toEqual([]);
  });

  // WP172 (owner decision 2026-11-27): the published study's figures (+10; it was +10.3)
  test('the trial tile reads "+10" with "percentage points" under it: Impact, Governments, Foundations, the partner hub and YouthWIDE', async ({ page }) => {
    const cases: [string, string][] = [
      ['impact/', '#glance a[data-fact~="RC-02"] .glance__value'],
      ['partner-with-us/governments/', '#glance a[data-fact~="RC-02"] .pg__value'],
      ['partner-with-us/foundations/', '#glance a[data-fact~="RC-02"] .pg__value'],
      ['partner-with-us/', '#why-partner li[data-fact="RC-02"] .wp__value'],
      ['programs/youthwide/', '#proof-band .stat__value'],
    ];
    for (const [route, selector] of cases) {
      await open(page, route);
      const value = page.locator(selector).first();
      expect(compact(await value.textContent()), route).toBe('+10 percentage points');
      await expect(value.locator('.fig-unit'), route).toHaveText('percentage points');
      expect(await value.locator('.fig-unit').evaluate((el) => getComputedStyle(el).display), route).toBe('block');
    }
  });

  test('the tile’s label does not say the unit twice', async ({ page }) => {
    await open(page, 'programs/youthwide/');
    const tile = page.locator('#proof-band .stat', { has: page.locator('.fig-unit') }).first();
    expect(compact(await tile.locator('.stat__label').textContent())).toBe('more employment for women offered a place (randomized trial of CodersTrust’s WSDFM program)');
  });

  test('the unit line fits at 390 px: no horizontal overflow on the pages that show the tile', async ({ page }) => {
    await page.setViewportSize(MOBILE);
    for (const route of ['impact/', 'partner-with-us/', 'partner-with-us/governments/', 'partner-with-us/foundations/', 'programs/youthwide/', 'our-model/talentleap/']) {
      await open(page, route);
      expect(await noOverflow(page), route).toBe(true);
    }
  });
});

test.describe('The SDG award has the register’s name everywhere (item 27)', () => {
  test('PA-11 says "SDG Life Achievement Award"; the Recognition page and the news post say it too; no page says "Lifetime Achievement"', async ({ page }) => {
    expect(fact('PA-11').text).toContain('SDG Life Achievement Award, UNGSII Foundation (2025)'); // WP167 (owner approval of 2026-11-23): the issuer is named
    await open(page, 'about/recognition/');
    expect(await mainText(page)).toContain('SDG Life Achievement Award');
    await open(page, 'news/coderstrust-chairman-mr-aziz-ahmad-receives-sdg-life-achievement-award-from-the-unsgii/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aziz Ahmad Receives SDG Life Achievement Award from the UNGSII Foundation'); // WP166-C (R5-18): person-led headlines start with the name
    expect(await mainText(page)).toContain('the SDG Life Achievement Award from the UNGSII Foundation');
    const lifetime = builtPages().filter((p) => /Lifetime Achievement/i.test(p.html));
    expect(lifetime.map((p) => p.route)).toEqual([]);
  });
});
