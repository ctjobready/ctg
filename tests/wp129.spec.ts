import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { faqs } from '../src/data/faqs';
import { DIST_DIR } from './support/env';
import { listPages } from './support/pages';

/**
 * WP129 (Opus High run 4, kit 96, and the owner answers of 2026-10-31). Written test-first: run `npm run build`, then
 * `PORT=<port> npx playwright test tests/wp129.spec.ts --project=chromium`. The tests read the built files; none opens a browser.
 *   1  The 100 training hours include certification exam preparation (owner answer): YouthWIDE, JobReady@Campus, Universities and TalentLEAP say "including"; no page says "then exam preparation"
 *   2  The two Korail learner-story headlines end with a period inside the quotation marks (Stories page, UNDP YES case study)
 *   3  Impact, evidence table, Learner Stories row: "one story is an outlier, and its card says so." (one story card carries the label)
 *   4  Recognition: the H1 lead opens with the HolonIQ listing
 *   5  Employers and JobReady@Work: "A discovery session is a conversation, not a commitment."; the hiring track's first step is "Discovery Session"
 *   6  "Last updated" (and JSON-LD dateModified) move to 2026-10-31 on every dated page whose visible text changed (owner rule: any visible text change, copy edits included)
 *   7  YouthWIDE trial chart caption: "(November–December 2021)"
 *   8  SuperKids: no "K-12"; the H2 is "A School STEAM Program for Young Learners" (owner answer: SuperKids is for young learners)
 *   9  Home, "Choose Where to Start", Option 1: one sentence
 */

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const html = (rel: string) => readFileSync(join(DIST_DIR, rel), 'utf8');
/** Visible text on one line: scripts and styles dropped, every tag a space, entities decoded, space before punctuation closed. */
const visible = (raw: string) =>
  decode(raw.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:])/g, '$1')
    .trim();
const text = (rel: string) => visible(html(rel));
const metaContent = (raw: string, key: 'description' | 'og:description' | 'twitter:description') => {
  for (const tag of raw.match(/<meta\b[^>]*>/g) ?? []) {
    if (new RegExp(`(?:name|property)="${key}"`).test(tag)) return decode(/content="([^"]*)"/.exec(tag)?.[1] ?? '');
  }
  return '';
};
function jsonStrings(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((n) => jsonStrings(n, out));
  else if (node && typeof node === 'object') Object.values(node).forEach((n) => jsonStrings(n, out));
  return out;
}
/** Every string of every JSON-LD block of one built page. */
function jsonLdStrings(raw: string): string[] {
  const out: string[] = [];
  for (const m of raw.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      out.push(...jsonStrings(JSON.parse(m[1])));
    } catch {
      out.push(m[1]);
    }
  }
  return out;
}
/** The "dateModified" values of one built page's JSON-LD. */
const dateModified = (raw: string) => [...raw.matchAll(/"dateModified":"(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]);
const LLMS = join(DIST_DIR, 'llms.txt');
const llms = () => (existsSync(LLMS) ? decode(readFileSync(LLMS, 'utf8')) : '');
const read = (p: { file: string }) => readFileSync(p.file, 'utf8');
/** Everything a built page says: its visible text, meta descriptions and every JSON-LD string. */
const everything = (raw: string) => [visible(raw), ...(['description', 'og:description', 'twitter:description'] as const).map((k) => metaContent(raw, k)), ...jsonLdStrings(raw)];
/** The sentences of a text (a period, then a space and a capital, ends one; a semicolon does not). */
const sentences = (t: string) => t.split(/(?<=\.)\s+(?=[A-Z“"])/);

// ---------------------------------------------------------------------------------------------------------------------------------
// 1. The 100 training hours include certification exam preparation
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 1: the 100 training hours per certification include exam preparation', () => {
  // WP163 (owner answers of 3 November 2026): one exam fee per trainee is included, any further attempts set per program; exam eligibility stays set per program where the card names it.
  const YOUTHWIDE =
    '100 training hours per certification, including certification exam preparation and one exam fee per trainee (any further attempts set per program), then three months of milestone-based mentoring.';
  const CAMPUS =
    '100 training hours per certification, including certification exam preparation and one exam fee per trainee, then three months of milestone-based mentoring; exam eligibility and any further attempts are set per program.';
  // WP146: the Universities card names exam fees (it read "…; eligibility, attempts and terms are set per program."). WP163: one exam fee per trainee.
  const UNIVERSITIES = '100 training hours per certification, including exam preparation and one exam fee per trainee; exam eligibility and any further attempts are set per program.';
  // WP146: Q14 is one sentence (the first sentence, "supported CodersTrust cohorts add mentoring, …", is gone; "Every" became "every"). WP163: a second sentence states the delivery model (DELIVERY_MODEL).
  const Q14 =
    'Compared with a self-paced course alone, every supported TalentLEAP cohort pairs 100 training hours per certification, including certification exam preparation, with three months of milestone-based mentoring, placement support and outcome tracking for 12 months after each course. Training follows an AI-supported flipped classroom: all lectures are pre-recorded and an AI Tutor supports every learner, so mentors’ time goes to Q&A and to handholding beyond what the AI Tutor can provide.';

  test('YouthWIDE at a Glance, "Training and Mentoring"', () => {
    expect(text('programs/youthwide/index.html')).toContain(YOUTHWIDE);
  });
  test('JobReady@Campus at a Glance, "Training and Certification"', () => {
    expect(text('programs/jobready-campus/index.html')).toContain(CAMPUS);
  });
  test('Universities, "Industry Certification Tracks"', () => {
    expect(text('partner-with-us/universities/index.html')).toContain(UNIVERSITIES);
  });
  test('TalentLEAP: the course-platform FAQ answer (register Q14), on the page and in its FAQ JSON-LD', () => {
    expect(faqs.find((f) => f.id === 'Q14')?.a).toBe(Q14);
    const raw = html('our-model/talentleap/index.html');
    expect(visible(raw)).toContain(Q14);
    expect(jsonLdStrings(raw)).toContain(Q14);
  });
  test('Our Model keeps the pipeline that places "Prepare for Certification" inside the Learn stage of a track that includes the 100 hours (guard; passes before the change)', () => {
    const t = text('our-model/index.html');
    expect(t).toContain('Each certification track has 100 training hours, including exam preparation, over 3–6 months.'); // WP151: the sentence says "including exam preparation" itself
    expect(t).toContain('AI-Supported Training and Certification Preparation'); // WP163: the card was "Blended Training and Certification Preparation"
    expect(t).toContain('Prepare for Certification');
  });
  test('no built page, meta description, JSON-LD string or llms.txt says "then exam preparation" or "then certification exam preparation"', () => {
    const offenders: string[] = [];
    for (const p of listPages()) {
      for (const s of everything(read(p))) {
        if (/\bthen (?:certification )?exam preparation/i.test(s)) offenders.push(p.route);
      }
    }
    if (/\bthen (?:certification )?exam preparation/i.test(llms())) offenders.push('llms.txt');
    expect([...new Set(offenders)]).toEqual([]);
  });
  test('every sentence that gives the 100 hours and mentions exam preparation says "including" (every page, its meta and JSON-LD, and llms.txt)', () => {
    const offenders: string[] = [];
    let seen = 0;
    const check = (where: string, t: string) => {
      for (const s of sentences(t)) {
        if (/\b100 training hours\b|\b100 hours\b/.test(s) && /exam preparation/i.test(s)) {
          seen += 1;
          if (!/including (?:certification )?exam preparation/i.test(s)) offenders.push(`${where}: ${s.slice(0, 160)}`);
        }
      }
    };
    for (const p of listPages()) for (const s of everything(read(p))) check(p.route, s);
    check('llms.txt', llms());
    expect(seen).toBeGreaterThanOrEqual(4);
    expect(offenders).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 2. The Korail story headlines end with a period
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 2: the Korail learner-story headlines end with a period inside the quotation marks', () => {
  /** The headline paragraphs of the story cards (`ls__outcome` in LearnerStory, `sc__outcome` in StoryGallery). */
  const headlines = (raw: string) => [...raw.matchAll(/<p class="[^"]*\b(?:ls__outcome|sc__outcome)\b[^"]*"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => visible(m[1]));
  const AKLIMA = '“Earned $600 in 3 months.”';
  const SHAMIM_CARD = '“Earned $32K in 3 years.” (about $32,000)';
  const SHAMIM_STORY = '“Earned $32K in 3 years.”';

  test('Stories page: both cards', () => {
    const h = headlines(html('impact/stories/index.html'));
    expect(h).toContain(AKLIMA);
    expect(h).toContain(SHAMIM_CARD);
  });
  test('UNDP YES Korail case study: both learner cards', () => {
    const h = headlines(html('impact/case-studies/undp-yes-korail/index.html'));
    expect(h).toContain(AKLIMA);
    expect(h).toContain(SHAMIM_STORY);
  });
  test('extends WP128 item 8: on every built page a quotation headline ends with a period, "!", "?" or an ellipsis inside the closing quotation mark (a parenthetical may follow)', () => {
    const bad: string[] = [];
    let quotations = 0;
    for (const p of listPages()) {
      if (p.route === '/styleguide/') continue;
      for (const h of headlines(read(p))) {
        if (!/^[“"]/.test(h)) continue;
        quotations += 1;
        if (!/[.!?…][”"](?: \([^)]*\))?$/.test(h)) bad.push(`${p.route}: ${h}`);
      }
    }
    expect(quotations).toBeGreaterThan(10);
    expect(bad).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 3. Impact evidence table: one outlier story
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 3: Impact says one story is an outlier', () => {
  test('the Learner Stories row reads "one story is an outlier, and its card says so."; no built page says "some stories are outliers"', () => {
    expect(text('impact/index.html')).toContain('A typical or promised outcome; one story is an outlier, and its card says so.');
    const offenders = listPages().filter((p) => visible(read(p)).includes('some stories are outliers')).map((p) => p.route);
    expect(offenders).toEqual([]);
  });
  test('exactly one story card carries an outlier label (Shamim Ahmed), on the Stories page and on the Korail case study (guard; passes before the change)', () => {
    const label = /Individual story; an outlier, not typical\./g;
    for (const route of ['impact/stories/index.html', 'impact/case-studies/undp-yes-korail/index.html']) {
      expect(visible(html(route)).match(label)?.length, route).toBe(1);
    }
    const others = listPages().filter((p) => !p.route.startsWith('/impact/stories/') && !p.route.startsWith('/impact/case-studies/undp-yes-korail/') && label.test(visible(read(p)))).map((p) => p.route);
    expect(others).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 4. Recognition lead
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 4: the Recognition H1 lead opens with the listing', () => {
  test('lead text', () => {
    const t = text('about/recognition/index.html');
    // WP166-A (marketing review R1-39, owner approval item 5): the listing band is gone and its register sentence (PA-08, with the STEAM category) opens the lead verbatim; the second sentence names the page's other sections
    expect(t).toContain(
      'CodersTrust was listed in the HolonIQ South Asia EdTech 100 in 2023 (STEAM category) and 2024. Also on this page: founder honors, World Bank pages that name CodersTrust, press coverage from 2014 to 2016 and a press kit.',
    );
    expect(t).not.toContain('has received appointments and honors, and its work has been covered');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 5. Discovery session wording on the Employers and JobReady@Work pages
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 5: the first step is a "discovery session" on both routes', () => {
  test('Employers closing band: "A discovery session is a conversation, not a commitment."; no page says "Your first step is a conversation, not a commitment."', () => {
    const raw = html('partner-with-us/employers/index.html');
    expect(visible(raw)).toContain('A discovery session is a conversation, not a commitment.');
    const offenders = listPages().filter((p) => visible(read(p)).includes('Your first step is a conversation, not a commitment.')).map((p) => p.route);
    expect(offenders).toEqual([]);
  });
  for (const route of ['partner-with-us/employers/index.html', 'programs/jobready-work/index.html']) {
    test(`${route}: the hiring track's first step is "Step 1: Discovery Session" (both tracks name it so)`, () => {
      const t = text(route);
      expect(t.match(/Step 1: Discovery Session/g)?.length, route).toBe(2);
      expect(t).not.toMatch(/Step 1: Discovery(?! Session)/);
      expect(t).toContain('Step 1: Discovery Session A conversation about the roles you want to fill, to scope your talent request.');
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 6. "Last updated" and dateModified
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 6: every dated page whose visible text changed carries 2026-10-31', () => {
  // Owner rule (2026-10-31): a page's "Last updated" date, and its JSON-LD dateModified, change whenever visible text on the page changes, copy edits included.
  // Pages that print "Last updated": the program pages, the NU Post Graduate Diploma pages, the evidence pages and the legal pages.
  const STAMPED: [string, string][] = [
    ['about/governance/index.html', 'gov-updated'],
    ['accessibility/index.html', 'lf-updated'],
    // WP166-B (marketing review R2-06): TalentLEAP and the JobReady Platform print "Last updated" at the foot of the page (tl__updated, jr__updated; it was lf-updated in the header).
    ['our-model/talentleap/index.html', 'tl__updated'],
    ['our-model/jobready-platform/index.html', 'jr__updated'],
    ['privacy-policy/index.html', 'lf-updated'],
    ['programs/youthwide/index.html', 'updated'],
    ['programs/jobready-campus/index.html', 'updated'],
    ['programs/jobready-work/index.html', 'updated'],
    ['programs/superkids/index.html', 'updated'],
    ['programs/nu-postgraduate-diploma/index.html', 'updated'],
    ['programs/nu-postgraduate-diploma/cyber-security/index.html', 'updated'],
    ['programs/nu-postgraduate-diploma/data-analytics/index.html', 'updated'],
    ['programs/nu-postgraduate-diploma/digital-marketing/index.html', 'updated'],
    ['programs/nu-postgraduate-diploma/ict/index.html', 'updated'],
  ];
  // WP141 (owner answer 2026-11-01): these pages changed again on 1 November (the program-scope qualifier is stated once per page; the Governance, TalentLEAP and JobReady Platform "On This Page" lists gain their closing heading) and moved on to 2026-11-01.
  const MOVED_1101 = new Set([
    'programs/superkids/index.html', // WP143
    'privacy-policy/index.html', // WP148: "Post Graduate Diploma" is capitalised
    'accessibility/index.html', // WP149: the Known Limitations line names the "National University Post Graduate Diploma"
    'programs/nu-postgraduate-diploma/index.html', // WP148
    'programs/nu-postgraduate-diploma/cyber-security/index.html', // WP148
    'programs/nu-postgraduate-diploma/data-analytics/index.html', // WP148
    'programs/nu-postgraduate-diploma/digital-marketing/index.html', // WP148
    'programs/nu-postgraduate-diploma/ict/index.html', // WP148
    'impact/index.html', // WP147: the 30,000+ tile reads as the register's label
    'about/governance/index.html',
    'our-model/talentleap/index.html',
    'our-model/jobready-platform/index.html',
    'programs/youthwide/index.html',
    'programs/jobready-campus/index.html',
    'programs/jobready-work/index.html',
    'about/index.html',
    'about/recognition/index.html',
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'partner-with-us/investors/index.html',
    'programs/index.html',
    'impact/case-studies/undp-yes-korail/index.html', // WP144: the learner band heading changed ("Two Learners in Their Own Words")
  ]);
  // WP151 (owner date rule, 2026-11-02): JobReady@Campus, YouthWIDE and the NU overview (own "Last updated"), and Governments, Foundations and Investors (their own dateModified) moved on to 2026-11-02.
  const MOVED_1102 = new Set([
    'programs/youthwide/index.html',
    'programs/jobready-campus/index.html',
    'programs/nu-postgraduate-diploma/index.html',
    // WP152 (2026-11-02): the four NU course pages and About moved on as well.
    'programs/nu-postgraduate-diploma/cyber-security/index.html',
    'programs/nu-postgraduate-diploma/data-analytics/index.html',
    'programs/nu-postgraduate-diploma/digital-marketing/index.html',
    'programs/nu-postgraduate-diploma/ict/index.html',
    'programs/index.html', // WP161 (2026-11-02): the learner line, the SuperKids card and "cybersecurity" in the NU card
    'about/index.html',
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'partner-with-us/investors/index.html',
    'our-model/talentleap/index.html', // WP154 (2026-11-02): the example lead and the Prosper step's planned-levels sentence are gone
    'about/governance/index.html', // WP155 (2026-11-02): the hero lead and the "How Outcome Records Are Used" card changed
    'impact/outcomes-2026/index.html', // WP157 (2026-11-02)
    'impact/independent-evaluation/index.html', // WP157 (2026-11-02)
    'impact/index.html', // WP157 (2026-11-02)
    'impact/global-reach/index.html', // WP157 (2026-11-02)
    'impact/in-the-field/index.html', // WP157 (2026-11-02)
    'impact/case-studies/kosovo-women-in-online-work/index.html', // WP157 (2026-11-02)
    'programs/jobready-work/index.html', // WP157 (2026-11-02)
    'programs/superkids/index.html', // WP157 (2026-11-02)
    'our-model/jobready-platform/index.html', // WP157 (2026-11-02)
    'about/recognition/index.html', // WP161-B (2026-11-02): the Morten Lund note and the World Bank pages heading
  ]);
  // WP161-A (2026-11-03): Privacy, Accessibility, Foundations and Governments moved on; WP161-B (2026-11-03): Ferdinand Kjærulff's profile.
  // WP162 (2026-11-03): About (the Albania tile), Impact (the Albania case card), Global Reach (the Albania row) and the Digital Jobs Albania case study (years, Results band, meta description) moved on.
  // WP163 (2026-11-03, owner answers of that day: one exam fee per trainee, the AI-supported flipped classroom, no live or planned labels): TalentLEAP, JobReady Platform, YouthWIDE, JobReady@Campus, JobReady@Work and Investors.
  const MOVED_1103 = new Set([
    'privacy-policy/index.html',
    'accessibility/index.html',
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'about/team/ferdinand-kjaerulff/index.html',
    'about/index.html',
    'impact/index.html',
    'impact/global-reach/index.html',
    'impact/case-studies/digital-jobs-albania/index.html',
    'our-model/talentleap/index.html',
    'our-model/jobready-platform/index.html',
    'programs/youthwide/index.html',
    'programs/jobready-campus/index.html',
    'programs/jobready-work/index.html',
    'partner-with-us/investors/index.html',
  ]);
  // WP166-A, WP166-B and WP166-C (marketing review, owner approval of 21 November 2026): the pages whose visible text changed moved on to 2026-11-21 (their own "Last updated" line, or their own JSON-LD dateModified).
  // WP167 (owner approval of 2026-11-23): About (the identity paragraph), Governance (the lead) and Recognition and Media (the two honors) moved on to 2026-11-23.
  const MOVED_1123 = new Set(['about/index.html', 'about/governance/index.html', 'about/recognition/index.html']);
  // WP168-B (owner decisions of 2026-11-24): the NU overview and course pages (campus, next intake, installments), JobReady@Work (the Akij Group line), the Impact hub (the 58.7% tile) and the UNDP YES case study (the 97.5% tile) moved on to 2026-11-24.
  // WP170 (owner answers of 2026-11-26): the five NU pages (the Application Deadline key fact) moved on to 2026-11-26.
  // WP172 (owner decision 2026-11-27: the trial figures are the published study's, Arman et al. 2026): the pages whose visible text changed moved on to 2026-11-27.
  // WP175 (owner decision Q5 of 2026-11-28: the crafted C6 statement) moved it to 2026-11-28: the ten pages whose statement changed
  // WP176 (owner statement of November 30, 2026: NU-10 says some classes are held online, in the Delivery row of all five NU pages, and the overview answers nine FAQ questions) moved the five NU pages to 2026-11-30
  const MOVED_1130 = new Set([
    'programs/nu-postgraduate-diploma/index.html',
    'programs/nu-postgraduate-diploma/cyber-security/index.html',
    'programs/nu-postgraduate-diploma/data-analytics/index.html',
    'programs/nu-postgraduate-diploma/digital-marketing/index.html',
    'programs/nu-postgraduate-diploma/ict/index.html',
  ]);
  // Team roster of 4 December 2026 (owner; register IV-D50, IV-D51): the group eyebrow and the colleague cards changed on these profiles (tests/team-261204.spec.ts).
  const MOVED_1204 = new Set(['about/team/fahim-sheikh/index.html', 'about/team/ferdinand-kjaerulff/index.html']);
  const MOVED_1128 = new Set([
    'partner-with-us/governments/index.html', 'partner-with-us/development-partners/index.html', 'partner-with-us/foundations/index.html', 'partner-with-us/universities/index.html',
    'partner-with-us/employers/index.html', 'partner-with-us/local-partners/index.html', 'programs/youthwide/index.html', 'programs/jobready-campus/index.html', 'programs/jobready-work/index.html',
    'programs/superkids/index.html',
    'partner-with-us/investors/index.html', // WP175 (owner decisions of 2026-11-28: CMF v3 on Investors, its statement, empathy and transition lines and the restored bands) moved it to 2026-11-28
    'programs/nu-postgraduate-diploma/index.html', // WP175 (owner decisions of 2026-11-28, package C: the NU overview's CMF v3 order and coverage; its course pages stay at 2026-11-26)
  ]);
  const MOVED_1127 = new Set([
    'about/index.html',
    'about/governance/index.html',
    'impact/index.html',
    'impact/independent-evaluation/index.html',
    'impact/case-studies/index.html',
    'impact/case-studies/wsdfm-women-freelancers/index.html',
    'our-model/talentleap/index.html',
    'partner-with-us/development-partners/index.html',
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'partner-with-us/investors/index.html',
    'partner-with-us/local-partners/index.html',
    'programs/index.html',
    'programs/youthwide/index.html',
  ]);
  const MOVED_1126 = new Set([
    'programs/nu-postgraduate-diploma/index.html',
    'programs/nu-postgraduate-diploma/cyber-security/index.html',
    'programs/nu-postgraduate-diploma/data-analytics/index.html',
    'programs/nu-postgraduate-diploma/digital-marketing/index.html',
    'programs/nu-postgraduate-diploma/ict/index.html',
  ]);
  const MOVED_1124 = new Set([
    'programs/nu-postgraduate-diploma/index.html',
    'programs/nu-postgraduate-diploma/cyber-security/index.html',
    'programs/nu-postgraduate-diploma/data-analytics/index.html',
    'programs/nu-postgraduate-diploma/digital-marketing/index.html',
    'programs/nu-postgraduate-diploma/ict/index.html',
    'programs/jobready-work/index.html',
    'impact/index.html',
    'impact/case-studies/undp-yes-korail/index.html',
  ]);
  const MOVED_1121 = new Set([
    'our-model/talentleap/index.html',
    'our-model/jobready-platform/index.html',
    'programs/youthwide/index.html',
    'programs/jobready-campus/index.html',
    'programs/jobready-work/index.html',
    'programs/superkids/index.html',
    'programs/nu-postgraduate-diploma/index.html',
    'programs/nu-postgraduate-diploma/cyber-security/index.html',
    'programs/nu-postgraduate-diploma/data-analytics/index.html',
    'programs/nu-postgraduate-diploma/digital-marketing/index.html',
    'programs/nu-postgraduate-diploma/ict/index.html',
    'programs/index.html',
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'partner-with-us/investors/index.html',
    'about/governance/index.html',
    'about/index.html',
    'about/recognition/index.html',
    'about/team/ferdinand-kjaerulff/index.html',
    'impact/index.html',
    'impact/stories/index.html',
    'impact/global-reach/index.html',
    'impact/in-the-field/index.html',
    'impact/case-studies/kosovo-women-in-online-work/index.html',
    'impact/case-studies/undp-yes-korail/index.html',
    'impact/case-studies/digital-jobs-albania/index.html',
    'impact/case-studies/wsdfm-women-freelancers/index.html',
  ]);
  for (const [route, cls] of STAMPED) {
    const [day, long] = MOVED_1130.has(route) ? ['2026-11-30', 'November 30, 2026'] : MOVED_1128.has(route) ? ['2026-11-28', 'November 28, 2026'] : MOVED_1127.has(route) ? ['2026-11-27', 'November 27, 2026'] : MOVED_1126.has(route) ? ['2026-11-26', 'November 26, 2026'] : MOVED_1124.has(route) ? ['2026-11-24', 'November 24, 2026'] : MOVED_1123.has(route) ? ['2026-11-23', 'November 23, 2026'] : MOVED_1121.has(route) ? ['2026-11-21', 'November 21, 2026'] : MOVED_1103.has(route) ? ['2026-11-03', 'November 3, 2026'] : MOVED_1102.has(route) ? ['2026-11-02', 'November 2, 2026'] : MOVED_1101.has(route) ? ['2026-11-01', 'November 1, 2026'] : ['2026-10-31', 'October 31, 2026'];
    test(`${route} reads "Last updated ${long}" and its JSON-LD dateModified is ${day}`, () => {
      const raw = html(route);
      const m = new RegExp(`<p class="${cls}[^"]*"[^>]*>([\\s\\S]*?)</p>`).exec(raw);
      expect(visible(m?.[1] ?? '')).toBe(`Last updated ${long}`);
      expect(raw).toMatch(new RegExp(`<time datetime="${day}"`));
      expect(dateModified(raw)).toContain(day);
      expect(dateModified(raw).filter((d) => d < day)).toEqual([]);
    });
  }

  // Pages that print no date but pin their own JSON-LD dateModified (the others use the build date and need nothing).
  const JSONLD_ONLY = [
    'about/index.html',
    'about/recognition/index.html',
    'about/team/fahim-sheikh/index.html',
    'about/team/ferdinand-kjaerulff/index.html',
    'impact/index.html',
    'impact/stories/index.html',
    'impact/global-reach/index.html',
    'impact/in-the-field/index.html',
    'impact/case-studies/kosovo-women-in-online-work/index.html',
    'impact/case-studies/undp-yes-korail/index.html',
    'impact/case-studies/digital-jobs-albania/index.html', // WP162: its text changed on 2026-11-03, so it left KEEP below
    'impact/case-studies/wsdfm-women-freelancers/index.html', // WP166-C: its text changed on 2026-11-21, so it left KEEP below
    'partner-with-us/foundations/index.html',
    'partner-with-us/governments/index.html',
    'partner-with-us/investors/index.html',
    'programs/index.html',
  ];
  for (const route of JSONLD_ONLY) {
    const day = route === 'impact/case-studies/undp-yes-korail/index.html' ? '2026-11-25' /* WP169: the 97.5% tile lost its base note */ : MOVED_1204.has(route) ? '2026-12-04' : MOVED_1128.has(route) ? '2026-11-28' : MOVED_1127.has(route) ? '2026-11-27' : MOVED_1124.has(route) ? '2026-11-24' : MOVED_1123.has(route) ? '2026-11-23' : MOVED_1121.has(route) ? '2026-11-21' : MOVED_1103.has(route) ? '2026-11-03' : MOVED_1102.has(route) ? '2026-11-02' : MOVED_1101.has(route) ? '2026-11-01' : '2026-10-31'; // WP166-B: MOVED_1121 first
    test(`${route} pins its own JSON-LD dateModified to ${day}`, () => {
      expect(dateModified(html(route))).toContain(day);
    });
  }

  // Dated pages whose visible text did not change since their date keep it (guard tests; they pass before the change).
  // WP161-B: the Abdul Karim and Faruque Hossain profiles left this list; their text changed on 2026-11-02 (Faruque Hossain's role, "former Executive Chairman", which Abdul Karim's colleague cards show), and tests/wp161-b.spec.ts holds their dates.
  const KEEP: [string, string][] = [
    // WP161-A (adversarial review A-01): both declare the day of their last visible change instead of the shared 2026-10-10 fallback.
    // WP166-C: WSDFM left this list (it kept 2026-10-28 until its text changed on 2026-11-21); JSONLD_ONLY above holds its new date.
    // WP162: Digital Jobs Albania left this list (it kept 2026-10-21 until its text changed on 2026-11-03); JSONLD_ONLY above holds its new date.
  ];
  for (const [route, day] of KEEP) {
    test(`${route} keeps ${day} (its text did not change; guard)`, () => {
      expect(dateModified(html(route))).toContain(day);
      expect(dateModified(html(route))).not.toContain('2026-10-31');
    });
  }

  test('every visible "Last updated" date equals the page’s own JSON-LD date (no page shows one date and declares another)', () => {
    const bad: string[] = [];
    for (const p of listPages()) {
      const raw = read(p);
      const m = /<time datetime="(\d{4}-\d{2}-\d{2})"[^>]*>[^<]*<\/time>/.exec(/Last updated[\s\S]{0,200}/.exec(raw)?.[0] ?? '');
      if (m && !dateModified(raw).includes(m[1])) bad.push(`${p.route}: ${m[1]} against ${dateModified(raw).join(', ')}`);
    }
    expect(bad).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 7. YouthWIDE trial chart caption
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 7: the trial chart caption spells the months out', () => {
  // WP172 (owner decision 2026-11-27): YouthWIDE's trial comparison chart is gone (the published study gives the control group's employment, not the rate for women offered a place), so its caption is too; the range rule still holds everywhere
  // WP173 (owner answer of 2026-11-27): the chart is back (WP172 had removed it), 54% beside a worked-out 64%, and its note says the 64% is worked out
  test('YouthWIDE: "Employment at Follow-Up (November–December 2021), Randomized Trial", with the worked-out note; no built page abbreviates the range', () => {
    expect(text('programs/youthwide/index.html')).toContain('Employment at Follow-Up (November–December 2021), Randomized Trial');
    expect(text('programs/youthwide/index.html')).toContain('Chart data: employment at follow-up. The published study gives the control group’s rate (54%); the rate for women offered a place (64%) is worked out as that rate plus the 10-point effect.');
    expect(text('programs/youthwide/index.html')).not.toMatch(/63\.1%|52\.8%/);
    const offenders: string[] = [];
    for (const p of listPages()) for (const s of everything(read(p))) if (/Nov(?:\.|ember)?\s?[–-]\s?Dec\.? 2021/.test(s) && !/November–December 2021/.test(s)) offenders.push(p.route);
    expect([...new Set(offenders)]).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 8. SuperKids is for young learners
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 8: SuperKids says "young learners", not K-12', () => {
  test('the H2 reads "A School STEAM Program for Young Learners"', () => {
    const raw = html('programs/superkids/index.html');
    const h2 = [...raw.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => visible(m[1]));
    expect(h2).toContain('A School STEAM Program for Young Learners');
    expect(h2).not.toContain('A K-12 STEAM Program Offered Through Schools');
  });
  test('no "K-12" in SuperKids copy, meta descriptions or JSON-LD', () => {
    const raw = html('programs/superkids/index.html');
    expect(everything(raw).filter((s) => /K-12|K–12/.test(s))).toEqual([]);
    expect(raw.replace(/<script[\s\S]*?<\/script>/g, '')).not.toMatch(/K-12|K–12/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// 9. Home, "Choose Where to Start", Option 1
// ---------------------------------------------------------------------------------------------------------------------------------
test.describe('WP129 item 9: Home’s Option 1 is one sentence', () => {
  test('"Prove the model in one country or region." and nothing after it; the second sentence is on no built page', () => {
    const t = text('index.html');
    expect(t).toMatch(/Option 1 Multi-Cohort Pilot Program 1,000–2,500 trainees .{0,200}Prove the model in one country or region\. Option 2/);
    const offenders = listPages().filter((p) => visible(read(p)).includes('Scope the number of cohorts and trainees')).map((p) => p.route);
    expect(offenders).toEqual([]);
  });
});
