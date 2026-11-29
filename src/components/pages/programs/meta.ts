import { ORG_ID, pageUrl, ref, type JsonLdNode } from '../../../lib/schema';
import { fact } from '../../../data/facts';
import { C14 } from '../../../data/copy';
import { cta } from '../../../lib/mailto';

/** C14 first action (N1): the lead of the shared C14 line, "Your first step: a discovery session." (WP123: the programs' closing line opens with it, in bold, in place of a "First action." label). */
export const C14_LEAD = C14.firstAction.match(/^Your first step: a discovery session\./)![0];
/** The rest of the shared C14 line (WP126: "In your inquiry, include two suitable times."); the three program pages print it after C14_LEAD. */
export const C14_FIRST = C14.firstAction.slice(C14_LEAD.length + 1);
/** WP126, WP128: YouthWIDE's role-labelled "Funders." line keeps the closing clause, "for a discovery session" (WP128: the term is "discovery session" everywhere; the role label is not the session, so the phrase names it once, not twice). */
export const C14_FIRST_FUNDERS = `${C14_FIRST.replace(/\.$/, '')} for a discovery session.`;

/**
 * "Last updated" date of a program page (doc 09 §3): the day its content last changed, shown on the page and used as JSON-LD dateModified.
 * LAST_UPDATED is the date of the first publication of the program pages.
 * A page that changes gets its own entry in PAGE_UPDATED (2026-10-09: the programs index, YouthWIDE, JobReady@Campus, JobReady@Work, and the former NationWIDE page, now merged into YouthWIDE;
 * 2026-10-10: those five again, SuperKids and the NU Post Graduate Diploma index, after the round-16 wording changes, and the NU course pages
 * and the program pages once more after the round-17 heading changes; the program pages and the NU pages again after the round-18 wording changes, same date).
 * 2026-10-22 (WP76, owner answer: the diploma has four courses): the NU Post Graduate Diploma index and the NU course pages (two new course pages, and "Also Consider" naming the other three courses on each).
 * 2026-10-29 (WP104, from a build of the site before and after each commit): the NU index and course pages (WP102: NU learners "being onboarded", the affiliated-college wording; WP104: the Context heading) and JobReady@Campus (WP102: the same NU learners line);
 * JobReady@Work (WP104: AIvolve as an offering in the Training row, off the partners list). Pages whose text last changed on 28 October (TalentLEAP) are dated then.
 * 2026-10-31 (WP129, owner rule: any change to visible text moves the date, copy edits included): JobReady@Campus, JobReady@Work, the NU index and the NU course pages, whose copy changed on 30 October (WP126 to WP128; the NU payment line's semicolons) and 31 October (WP129).
 * 2026-11-01 (WP141, owner answer: the program-scope qualifier is stated once per page): JobReady@Campus and JobReady@Work (the programs index and YouthWIDE carry their own LAST_UPDATED).
 * 2026-11-01 (WP148, "Post Graduate Diploma" capitalised in the leads and meta descriptions): the NU index and the NU course pages.
 * 2026-11-02 (WP151, owner date rule): JobReady@Campus (the How It Works delivery card names the facilitators; the glance label is "Training and Certification Preparation") and the NU index (the FAQ "How Do I Apply?" is gone, the band below it gives the instruction).
 * 2026-11-30 (WP176, owner statement of November 30, 2026): the NU index (nine FAQ answers; NU-10's Delivery row) and the NU course pages (NU-10's Delivery row).
 * 2026-11-02 (WP161, fixes of the 2 November adversarial review and the owner answers of that day, dated with that review): the NU index and course pages (the Before You Apply lead, the short form, the notices' Gazipur-intake qualifier, NU's module titles, "cybersecurity"),
 * JobReady@Work (the method line is its own needs assessment) and JobReady@Campus (the university band's eyebrow).
 */
export const LAST_UPDATED = '2026-10-08';
export const PAGE_UPDATED = {
  programs: '2026-10-10',
  youthwide: '2026-10-11',
  campus: '2026-11-28', // WP175 (owner decisions of 2026-11-28): CMF v3 order and coverage (the definition band, the transition line, the vision before the track record, the empathy and origin lines, the C7, C8 and short C10 bands); Q5: the C6 positioning statement is the crafted statement for this audience (POSITIONING in src/data/copy.ts). Earlier: WP166-B (marketing review R2, owner approval of 21 November 2026: the problem band's two statistics, the university band names its three partners and carries the NU figures, the "What You Get" and NU context bands are gone, the FAQ and the program-sizes note). Earlier: WP163 (owner answers of 3 November 2026: one exam fee per trainee; the AI-supported flipped classroom). Earlier: WP161 (A-39: the university band's eyebrow is "Our University Partnerships"). Earlier: WP154 (the "When: In Parallel with Studies" card stops repeating the statement). Earlier: WP153 (the track-record line and the last step stop repeating "in parallel with academic studies"). Earlier: WP151 (the How It Works card names the facilitators; the glance label says Certification Preparation). Earlier: WP141 (owner answer 2026-11-01): the program-scope qualifier is stated once per page
  work: '2026-11-28', // WP175-Z (2026-11-28): step 2 of "How It Works in Three Steps" says certification preparation "can be added where a track offers one" (WP145's words, EMPLOYER_STEPS). WP175 (owner decisions of 2026-11-28): CMF v3 order and coverage (the definition band with the bridge sentence, the problem band with the Employers pains and the transition line, the empathy and origin lines, the C7, C8 and short C10 bands, the options band and the closing band apart again); Q5: the C6 positioning statement is the crafted statement for this audience (POSITIONING in src/data/copy.ts). Earlier: WP168-B (owner decision of 24 November 2026: Akij Group named as a client, the first credential of "Employers and Partners We Work With", with a link to the 2023 news post). Earlier: WP166-B (marketing review R2: the ManpowerGroup tile in the glance, the delivery-model sentence in the Deliver card, the two route cards with their actions, the platform question and the evaluation card cut). Earlier: WP163 (as campus; the platform question no longer asks whether JobReady is live). Earlier: WP161 (A-37: the method line is JobReady@Work's own needs assessment, IN-10, with no TalentLEAP link). Earlier: WP157 (the meta description no longer carries the ManpowerGroup statistic). Earlier: WP141: as campus
  superkids: '2026-10-10',
  nu: '2026-11-30', // WP176 (owner statement of November 30, 2026, OWNERNU30): the overview's FAQ answers nine questions in place (what the diploma is, the courses, who awards it, the steps to apply, the fee and installments, payment methods, when classes start, where they are held) and the Delivery row says some classes are held online (NU-10). Earlier: WP175 (owner decisions of 2026-11-28): CMF v3 order and coverage (the definition band, the transition line, the empathy and origin lines, the courses after the track record, the compact trial band with the TRIAL-SCOPE line, How It Works in Three Steps, Before You Apply after the FAQ, the talk-to-admissions band). Earlier: WP170 (owner answer of 2026-11-26: December 10 is the application deadline; the key fact is "Application Deadline"). Earlier: WP168-B (owner statement of 24 November 2026: classes at CodersTrust Mirpur Campus, the next intake by December 10, 2026 and the fee payable in installments, in the hero, Before You Apply and three FAQs; the hero's admissions link). Earlier: WP166-B (marketing review R2: the hero lead names the diploma, its year on campus and the four fields; the short-form line under the button; the skills card and the eligibility FAQ are gone). Earlier: WP161 (A-32 to A-36 and the owner answer of 2026-11-02 on the notices). Earlier: WP154 (the "Ready to Apply?" step names its subject: "The Apply Now button opens the standalone application form."). Earlier: WP153 (the "Ready to Apply?" band has no lead, because step 1 is the instruction). Earlier: WP152 (the "Ready to Apply?" lead is "Submit the application form."). Earlier: WP151 (the FAQ "How Do I Apply?" is gone). Earlier: WP148 (Opus XHigh run 2 Polish): "Post Graduate Diploma" is capitalised in the lead and the meta description
  nuCourse: '2026-11-30', // WP176 (as nu: the Delivery row says some classes are held online, NU-10, on each course page). Earlier: WP170 (as nu: the Application Deadline key fact). Earlier: WP168-B (as nu: campus, next intake and installments in the hero and Before You Apply; the hero's admissions link). Earlier: WP166-B (marketing review R2: the course pages put what you study before Before You Apply, state fit and the outcome caveat once and carry the short-form line under the hero button). Earlier: WP161 (as nu; Data Analytics' final module follows NU's title). Earlier: WP154 (as nu). Earlier: WP153 (as nu). Earlier: WP152 (the "Ready to Apply?" lead is "Submit the application form."). Earlier: WP148: as nu
} as const;

/** Page-level primary-CTA helper: label + href for a registered key. */
export const ctaFor = (key: Parameters<typeof cta>[0]) => {
  const c = cta(key);
  return { label: c.label, href: c.href };
};

/** Value of a fact's stat (never typed into pages). */
export function statValue(id: string): string {
  const v = fact(id).stat?.value;
  if (!v) throw new Error(`Fact ${id} has no stat`);
  return v;
}

/** Survey proof number for meta descriptions: "48.0% to 78.2%" (OC-01), always with its qualifier in the same sentence. */
export const surveyShort = () => {
  const s = fact('OC-01').stat!;
  return `${s.from} to ${s.value}`;
};

/** schema.org Service node describing a program (provider = CodersTrust). */
export function serviceNode(o: {
  path: string;
  name: string;
  description: string;
  audience: string;
  areaServed?: string[];
}): JsonLdNode {
  return {
    '@type': 'Service',
    '@id': `${pageUrl(o.path)}#service`,
    name: o.name,
    serviceType: 'Youth workforce development',
    description: o.description,
    provider: ref(ORG_ID),
    audience: { '@type': 'Audience', audienceType: o.audience },
    ...(o.areaServed?.length && { areaServed: o.areaServed }),
  };
}
