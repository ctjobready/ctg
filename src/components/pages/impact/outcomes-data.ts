/**
 * Published survey aggregates for /impact/outcomes-2026/ and the downloadable CSV.
 *
 * Source: CodersTrust Impact Survey, December 2026 (surveyed completers; chart percentages from the Impact Report, edition 261206C;
 * register v1.32 of 8 December 2026 moved the page from the October 2026 edition, 261014B).
 * Headline figures live in the facts dataset (OC-01 … OC-09); this module holds the distributions behind the charts
 * and the headline shares the register publishes, so that every published percentage or median has a CSV row.
 *
 * Percentages only. The percentages are the Impact Report's; the report prints no base, so the bases are the survey's own
 * counts as the register records them (429 paired completers, 375 paired income answers, 222 completers who first earned
 * during or after training, and 67 completers with no prior income, of whom 48 were earning). No count for any category is
 * stated or reconstructed here. Where the register records no base (respondent profile, main income source, recommendation
 * score, districts) the shares are shown without one.
 * Every percentage reproduces a register headline (checked in `assertConsistent` and `assertAgainstRegister`).
 *
 * Grouping: education categories are shown as grouped in the source; every district under 3.0% is combined into
 * "Other Districts" (the only place the below-3% fold applies); the 0–10 recommendation score shows all eleven scores.
 * Shares are rounded to one decimal, so a group may add to 99.9 or 100.1.
 *
 * This file has no imports, so it can also be run directly to regenerate the CSV:
 *   node --experimental-strip-types -e "import('./src/components/pages/impact/outcomes-data.ts').then((m) => process.stdout.write(m.csvText()))" > public/data/outcomes-2026-aggregates.csv
 */
/**
 * The page's dates, in one place (review round 14, n3). The source snapshot (the survey results) and the page's last content change are
 * different things: the first is "December 2026" (the edition the page reports); the second is the date of the page's last editorial change and moves with it. The
 * page header ("Source snapshot: December 2026 · Last updated …"; WP36 made "Last updated" the site's one dating phrase) and the JSON-LD `dateModified` both read PAGE_LAST_REVIEWED,
 * so they cannot disagree. `datePublished` is the date the page first published survey results (7 October 2026, from the October snapshot); it does not move with a new edition.
 */
export const SOURCE_SNAPSHOT = 'December 2026';
export const DATE_PUBLISHED = '2026-10-07';
export const PAGE_LAST_REVIEWED = '2026-12-08'; // 8 December 2026 (register v1.32: the page reports the December 2026 survey, Impact Report 261206C; the median individual change, OC-03c, is withdrawn). 26 November 2026 (WP170: the speed-to-earning heading reads "Most Surveyed New Earners Started Earning in Six Months or Less"). 21 November 2026 (WP166-C, the marketing-effectiveness review: the lead, the respondents band moved above How to Read This Survey, the hero link and the closing heading). 3 November 2026 (WP161-A, adversarial review A-06: "Download the Data" says shares are rounded to one decimal; A-05 and A-06 also reword the Dataset description). 2 November 2026 (WP157: the 48.0% is a share of surveyed completers, not of all respondents; the employment-by-type chart says its shares are rounded; the CSV says "base not available"). 1 November 2026 (WP147: the method line uses the survey's public name and the 58.7% tile says who the surveyed new earners are in plain words). 31 October 2026 (WP135: the closing line asks for two suitable times; the "On This Page" list gains the closing heading). 29 October 2026 (WP104: the 70.8% sentence is stated once, in Results in Brief). 21 October 2026: the survey figures moved to Impact Report 261014B (before: 15 October, when the page heading changed, WP41)

export interface ShareCell {
  label: string;
  /** Published share of respondents, in percent (one decimal). */
  pct: number;
}
export interface Dist {
  id: string;
  measure: string;
  /** Base as stated in the Impact Report; undefined = not stated (then no base is shown or exported). */
  statedBase?: number;
  cells: ShareCell[];
}

const pct = (n: number, base: number) => Math.round((n / base) * 1000) / 10;
/** Share of a stated count in a stated base (only used for the one stated count, 48 of 67). */
export const percent = pct;

/**
 * The CSV repeats a row's stated base only when the share does not imply a cell smaller than this (the release gate
 * scripts/check-budget.mjs reads a base and a percentage together). The share itself is always published.
 */
export const MIN_CELL = 10;

// ---- Who responded (OC-09) -------------------------------------------------------------------
export const AGE: Dist = {
  id: 'OC-09-age',
  measure: 'Respondents by Age Group',
  cells: [
    { label: '15–24', pct: 14.0 },
    { label: '25–35', pct: 52.5 },
    { label: '36–45', pct: 25.2 },
    { label: '46 and Over', pct: 8.3 },
  ],
};

/** Education categories as grouped in the source. */
export const EDUCATION: Dist = {
  id: 'OC-09-education',
  measure: 'Respondents by Highest Education',
  cells: [
    { label: 'Higher Secondary Certificate (HSC) or Below', pct: 10.0 },
    { label: 'Diploma', pct: 4.3 },
    { label: 'Bachelor’s Degree', pct: 34.4 },
    { label: 'Master’s Degree or Higher', pct: 51.3 },
  ],
};

/**
 * District of residence. The Impact Report does not state the base for this question, so only the published shares are
 * kept. Every district under 3.0% is combined into "Other Districts" (page text: "Districts under 3% are combined into
 * Other districts"); that remainder is 100% minus the shares shown.
 */
export const DISTRICT_FOLD_BELOW = 3.0;
export const OTHER_DISTRICTS = 'Other Districts';
/** Districts at or above DISTRICT_FOLD_BELOW; the smaller ones are not listed anywhere. */
const DISTRICT_SHARES: ShareCell[] = [
  { label: 'Dhaka', pct: 38.4 },
  { label: 'Chattogram', pct: 9.2 },
  { label: 'Barishal', pct: 4.6 },
];
const tenths = (p: number) => Math.round(p * 10);
export const DISTRICTS: { id: string; measure: string; cells: ShareCell[] } = {
  id: 'OC-09-district',
  measure: 'Respondents by District of Residence',
  cells: [
    ...DISTRICT_SHARES,
    { label: OTHER_DISTRICTS, pct: (1000 - DISTRICT_SHARES.reduce((s, c) => s + tenths(c.pct), 0)) / 10 },
  ],
};

// ---- Employment by type (OC-04, base 429) ---------------------------------------------
export const EMPLOYMENT_BASE = 429;
export const EMPLOYMENT_TYPES = [
  { label: 'Salaried Employment', before: 40.8, after: 54.5 },
  { label: 'Freelancing', before: 5.4, after: 14.2 },
  { label: 'Business Ownership', before: 3.0, after: 9.6 },
];
export const EMPLOYED = { before: 49.2, after: 78.3 };
/** Share of those employed before training who reported they were no longer employed (OC-01). The report states no count for it. */
export const EXIT = { share: 5.7 };

// ---- Speed to earnings (OC-05, base 222; cumulative) ---------------------------------
export const SPEED_BASE = 222;
export const SPEED: ShareCell[] = [
  { label: 'During the Course', pct: 22.5 },
  { label: 'By 3 Months', pct: 36.0 },
  { label: 'By 6 Months', pct: 55.9 },
  { label: 'By 12 Months', pct: 74.8 },
  { label: 'By 2 Years', pct: 91.0 },
];

// ---- Income direction (OC-03b, base 375) ---------------------------------------------
export const INCOME_BASE = 375;
export const INCOME_DIRECTION: ShareCell[] = [
  { label: 'Increased', pct: 71.5 },
  { label: 'Unchanged', pct: 22.7 },
  { label: 'Decreased', pct: 5.9 },
];

// ---- Career outcomes (OC-08, base 429) ------------------------------------------------
export const CAREER: Dist = {
  id: 'OC-08',
  measure: 'Career and Education Outcomes Reported',
  statedBase: 429,
  cells: [
    { label: 'Freelancing or Remote Job', pct: 18.2 },
    { label: 'New Job', pct: 11.2 },
    { label: 'Started a Business', pct: 7.5 },
    { label: 'Better Position', pct: 5.8 },
    { label: 'Higher Education', pct: 7.7 },
    { label: 'Promotion', pct: 3.5 },
    { label: 'Salary Increase', pct: 2.8 },
    { label: 'Other or No Change', pct: 43.4 },
  ],
};

// ---- Main income source (OC-07; base not stated) --------------------------------------------
/**
 * The Impact Report's chart shows foreign-client freelancing (7.6%) and a job abroad (3.8%) as two bars, as the published report does. The
 * two add to 11.4%, the report's summary of them; the summary is held as its own CSV row (OC-07-summary) and the page states the combined
 * share as "about 11%". The shares add to 100.1% (one-decimal rounding).
 */
export const SOURCE: Dist = {
  id: 'OC-07',
  measure: 'Main income source',
  cells: [
    { label: 'Job in Bangladesh', pct: 48.2 },
    { label: 'Own Business', pct: 10.3 },
    { label: 'Freelancing in Bangladesh', pct: 6.3 },
    { label: 'Freelancing for Foreign Clients', pct: 7.6 },
    { label: 'Job Abroad', pct: 3.8 },
    { label: 'Other', pct: 16.5 },
    { label: 'No Current Income', pct: 7.4 },
  ],
};

// ---- Recommendation score 0–10 (OC-06; base not stated) -------------------------------------
/**
 * The Impact Report publishes the share for each of the 11 scores and does not state the base, so only those published
 * shares are held. The below-3% fold is a district rule and is not applied here (review round 9, N6): the scale is
 * ordered, so every score from 0 to 10 is shown, as a percentage only. The shares are rounded to one decimal and add to
 * 99.8; scores of 7 or more add to 70.6, within rounding of the report's 70.7 headline.
 */
export const RECOMMEND: { id: string; measure: string; cells: ShareCell[] } = {
  id: 'OC-06-recommend',
  measure: 'Recommendation score (0–10)',
  cells: [
    { label: '0', pct: 4.8 },
    { label: '1', pct: 1.9 },
    { label: '2', pct: 0.8 },
    { label: '3', pct: 1.3 },
    { label: '4', pct: 2.7 },
    { label: '5', pct: 10.2 },
    { label: '6', pct: 7.5 },
    { label: '7', pct: 9.9 },
    { label: '8', pct: 13.7 },
    { label: '9', pct: 5.9 },
    { label: '10', pct: 41.1 },
  ],
};

// ---- No prior income (OC-02: 48 of 67) ----------------------------------------------
export const NO_PRIOR = { base: 67, earning: 48 };

// ---- Headline shares the register publishes (OC-01 … OC-09) ----------------------------------
/**
 * Percentages and medians that the register states in its headline sentences but that no chart shows. Each has its own
 * CSV row, so the download holds one row per published percentage or median. `fact` names the register entry whose text
 * must contain the figure (checked in `assertAgainstRegister`).
 */
interface Headline {
  id: string;
  measure: string;
  category: string;
  type: 'percent' | 'percentage_points' | 'percent_change';
  value: number;
  fact: string;
  /** Base, where the register records one. */
  base?: number;
  /** The wording the register states for this figure, where it is not the bare one-decimal share (e.g. "About 11%"). */
  registerText?: string;
}
const HEADLINES: Headline[] = [
  { id: 'OC-01', measure: 'Net gain in employment, among surveyed completers', category: 'December 2026 survey vs. before training', type: 'percentage_points', value: 29.1, fact: 'OC-01', base: EMPLOYMENT_BASE },
  { id: 'OC-03', measure: 'Change in median monthly income', category: 'December 2026 survey vs. before training', type: 'percent_change', value: 200, fact: 'OC-03' },
  { id: 'OC-06-summary', measure: 'Learner experience, among responding completers', category: 'Rate instructors good or better', type: 'percent', value: 91.7, fact: 'OC-06' },
  { id: 'OC-06-summary', measure: 'Learner experience, among responding completers', category: 'Rate their overall experience good or better', type: 'percent', value: 87.1, fact: 'OC-06' },
  { id: 'OC-06-summary', measure: 'Learner experience, among responding completers', category: 'Recommendation score of 7 or more out of 10', type: 'percent', value: 70.7, fact: 'OC-06' },
  { id: 'OC-07-summary', measure: 'Main income source, summary shares', category: 'Freelancing for foreign clients or a job abroad', type: 'percent', value: 11.4, fact: 'OC-07', registerText: 'About 11%' },
  { id: 'OC-07-summary', measure: 'Main income source, summary shares', category: 'Work as the main income source', type: 'percent', value: 76.1, fact: 'OC-07' },
  { id: 'OC-08-summary', measure: 'Career and education outcomes, summary shares', category: 'Report a specific career or education outcome', type: 'percent', value: 56.6, fact: 'OC-08', base: CAREER.statedBase },
  { id: 'OC-08-summary', measure: 'Career and education outcomes, summary shares', category: 'Gained a new income source', type: 'percent', value: 36.8, fact: 'OC-08', base: CAREER.statedBase },
  { id: 'OC-09-profile', measure: 'Respondent profile', category: 'Hold a bachelor’s degree or higher', type: 'percent', value: 85.7, fact: 'OC-09' },
  { id: 'OC-09-profile', measure: 'Respondent profile', category: 'Aged 15–35', type: 'percent', value: 66.5, fact: 'OC-09' },
  { id: 'OC-09-profile', measure: 'Respondent profile', category: 'Women', type: 'percent', value: 19.3, fact: 'OC-09' },
  { id: 'OC-09-profile', measure: 'Respondent profile', category: 'Live outside Dhaka', type: 'percent', value: 61.6, fact: 'OC-09' },
  { id: 'OC-09-profile', measure: 'Respondent profile', category: 'Rural', type: 'percent', value: 14.0, fact: 'OC-09' },
];

// ---- Consistency with the register ----------------------------------------------------------
const sumTenths = (cs: ShareCell[]) => cs.reduce((s, c) => s + tenths(c.pct), 0);
const must = (ok: boolean, msg: string) => {
  if (!ok) throw new Error(`outcomes-data: ${msg}`);
};
/** Throws at build time if a distribution no longer adds up (within one-decimal rounding) or contradicts a published headline. */
export function assertConsistent(): void {
  const near = (a: number, b: number, tolerance = 1) => Math.abs(a - b) <= tolerance;
  // Each share is rounded to one decimal (at most 0.05 off), so a sum may differ from 100% by half a tenth per share added.
  for (const d of [AGE, EDUCATION, CAREER, SOURCE, DISTRICTS, RECOMMEND]) {
    must(near(sumTenths(d.cells), 1000, Math.ceil(d.cells.length / 2)), `${d.id} shares should add up to 100% within rounding (got ${sumTenths(d.cells) / 10})`);
  }
  must(near(sumTenths(INCOME_DIRECTION), 1000, 2), 'income direction shares should add up to 100% within rounding');
  must(near(tenths(AGE.cells[0].pct) + tenths(AGE.cells[1].pct), 665), 'aged 15–35 should be 66.5%');
  must(near(tenths(EDUCATION.cells[2].pct) + tenths(EDUCATION.cells[3].pct), 857), 'bachelor’s or higher should be 85.7%');
  must(tenths(100) - tenths(DISTRICTS.cells[0].pct) === 616, 'outside Dhaka should be 61.6%');
  must(EMPLOYED.before === 49.2 && EMPLOYED.after === 78.3, 'employment should be 49.2 → 78.3');
  must(tenths(EMPLOYED.after) - tenths(EMPLOYED.before) === 291, 'net employment gain should be 29.1 percentage points');
  must(EMPLOYMENT_TYPES[0].before === 40.8 && EMPLOYMENT_TYPES[0].after === 54.5, 'salaried should be 40.8 → 54.5');
  must(EMPLOYMENT_TYPES[1].before === 5.4 && EMPLOYMENT_TYPES[1].after === 14.2, 'freelancing should be 5.4 → 14.2');
  must(EMPLOYMENT_TYPES[2].before === 3 && EMPLOYMENT_TYPES[2].after === 9.6, 'business should be 3.0 → 9.6');
  must(EXIT.share === 5.7, 'exit share should be 5.7% of those employed before training');
  must(SPEED[2].pct === 55.9 && SPEED[3].pct === 74.8 && SPEED[4].pct === 91 && SPEED[0].pct === 22.5 && SPEED[1].pct === 36, 'speed to earnings should match OC-05');
  must(INCOME_DIRECTION[0].pct === 71.5 && INCOME_DIRECTION[1].pct === 22.7 && INCOME_DIRECTION[2].pct === 5.9, 'income direction should match OC-03b');
  // Recommendation score: all eleven scores, in order, as published shares.
  const scores = RECOMMEND.cells;
  must(scores.length === 11 && scores.every((c, i) => c.label === String(i)), 'the recommendation-score distribution must show every score from 0 to 10, in order (no fold, no merged buckets)');
  must(near(sumTenths(scores.slice(7)), 707, Math.ceil(scores.slice(7).length / 2)), 'scores of 7+ should be 70.7% within rounding');
  must(pct(NO_PRIOR.earning, NO_PRIOR.base) === 71.6, 'no-prior-income earners should be 71.6%');
  // Work as the main income source is the first five cells (76.1% in the report; 76.2% summed from the one-decimal shares).
  must(near(sumTenths(SOURCE.cells.slice(0, 5)), 761), 'work as main income source should be 76.1% within rounding');
  must(SOURCE.cells[3].pct === 7.6 && SOURCE.cells[4].pct === 3.8, 'foreign-client freelancing (7.6) and job abroad (3.8) should be separate cells');
  must(near(tenths(SOURCE.cells[3].pct) + tenths(SOURCE.cells[4].pct), 110, 5), 'foreign-client freelancing plus job abroad should round to about 11%');
  must(near(sumTenths(SOURCE.cells), 1000, 2), 'main income source shares should add to 99.9–100.1% within one-decimal rounding');
  must(near(1000 - tenths(CAREER.cells[7].pct), 566), 'specific career or education outcome should be 56.6%');
  must(near(tenths(CAREER.cells[0].pct) + tenths(CAREER.cells[1].pct) + tenths(CAREER.cells[2].pct), 368), 'new income source should be 36.8%');
  must(DISTRICTS.cells.every((c) => c.label === OTHER_DISTRICTS || c.pct >= DISTRICT_FOLD_BELOW), `every district under ${DISTRICT_FOLD_BELOW}% must be combined into "${OTHER_DISTRICTS}"`);
  must(DISTRICTS.cells[DISTRICTS.cells.length - 1].label === OTHER_DISTRICTS, '"Other Districts" should come last');
}

/** Checks the data against the register text it publishes: every headline share must appear in its fact, and so must each chart's key figures. */
export function assertAgainstRegister(factText: (id: string) => string): void {
  const has = (id: string, figure: string) => must(factText(id).includes(figure), `register entry ${id} does not contain "${figure}"`);
  for (const h of HEADLINES) has(h.fact, h.registerText ?? (h.type === 'percentage_points' ? `${h.value.toFixed(1)} percentage-point` : h.type === 'percent_change' ? `${((100 + h.value) / 100).toFixed(1)}×` : `${h.value.toFixed(1)}%`));
  for (const v of [EMPLOYED.before, EMPLOYED.after]) has('OC-01', `${v.toFixed(1)}%`);
  for (const t of EMPLOYMENT_TYPES) for (const v of [t.before, t.after]) has('OC-04', `${v.toFixed(1)}%`);
  for (const c of INCOME_DIRECTION) has('OC-03b', `${c.pct.toFixed(1)}%`);
  for (const i of [0, 2, 3, 4]) has('OC-05', `${SPEED[i].pct.toFixed(1)}%`);
  has('OC-02', `${pct(NO_PRIOR.earning, NO_PRIOR.base).toFixed(1)}%`);
  has('OC-07', 'About 11%');
  has('OC-01', `${EXIT.share.toFixed(1)}%`);
}

// ---- CSV of published aggregates -------------------------------------------------------------
const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export const CSV_HEADER = ['measure_id', 'measure', 'category', 'value_type', 'value', 'base_n', 'status'];

/** One exported row: a percentage, a percentage-point change or a median, and the base where the Impact Report states one. */
interface Rec {
  id: string;
  measure: string;
  category: string;
  type: 'percent' | 'percentage_points' | 'percent_change' | 'median_usd';
  value: string;
  base?: number;
  note?: string;
}

const NOT_STATED = 'base not available'; // WP157 (adversarial review F3): the CSV is public and "the report" (the internal Impact Report) is not something a reader can identify

/** The stated base is repeated on a row only if the share does not imply a cell under MIN_CELL (see MIN_CELL). */
const baseFor = (value: number, base?: number) => (base !== undefined && Math.round((value / 100) * base) >= MIN_CELL ? base : undefined);
const SHOWN_ON_PAGE = (base: number) => `base is n = ${base}, as for the other rows of this measure`;

function recs(): Rec[] {
  const out: Rec[] = [];
  const pctRec = (id: string, measure: string, category: string, value: number, statedBase?: number): Rec => {
    const base = baseFor(value, statedBase);
    const note = statedBase === undefined ? NOT_STATED : base === undefined ? SHOWN_ON_PAGE(statedBase) : undefined;
    return { id, measure, category, type: 'percent', value: value.toFixed(1), base, note };
  };
  const emp = 'Employed, among surveyed completers';
  out.push(pctRec('OC-01', emp, 'Before Training', EMPLOYED.before, EMPLOYMENT_BASE));
  out.push(pctRec('OC-01', emp, 'At the December 2026 survey', EMPLOYED.after, EMPLOYMENT_BASE));
  out.push(pctRec('OC-01', 'Employed before training who reported no longer being employed', 'Share of those employed before training', EXIT.share));
  const none = 'Completers (2014–2023) with no income before training who were earning at the December 2026 survey';
  out.push(pctRec('OC-02', none, 'Earning', pct(NO_PRIOR.earning, NO_PRIOR.base), NO_PRIOR.base));
  out.push(pctRec('OC-02', none, 'Not Earning', pct(NO_PRIOR.base - NO_PRIOR.earning, NO_PRIOR.base), NO_PRIOR.base));
  out.push({ id: 'OC-03', measure: 'Median monthly income (USD)', category: 'Before Training', type: 'median_usd', value: '82', base: INCOME_BASE });
  out.push({ id: 'OC-03', measure: 'Median monthly income (USD)', category: 'At the December 2026 survey', type: 'median_usd', value: '245', base: INCOME_BASE });
  for (const c of INCOME_DIRECTION) out.push(pctRec('OC-03b', 'Direction of monthly income change', c.label, c.pct, INCOME_BASE));
  for (const t of EMPLOYMENT_TYPES) {
    const m = 'Employment by type, among surveyed completers';
    out.push(pctRec('OC-04', m, `${t.label}, before training`, t.before, EMPLOYMENT_BASE));
    out.push(pctRec('OC-04', m, `${t.label}, at the December 2026 survey`, t.after, EMPLOYMENT_BASE));
  }
  // WP46 (cycle-22 review, owner answer 2026-10-15): the months are counted from the end of the course. WP48 (cycle-23 review): the shares are cumulative and include the completers who first earned during the course (OC-05: "had started earning by six months after finishing it").
  for (const c of SPEED) out.push(pctRec('OC-05', 'Cumulative share of completers who first earned during or after training and had started earning by each point, with months counted from the end of the course and including earnings during the course (timing only)', c.label, c.pct, SPEED_BASE));
  // Recommendation score: the published share for each score 0–10 (no base is stated; no cell is folded).
  for (const c of RECOMMEND.cells) out.push(pctRec(RECOMMEND.id, RECOMMEND.measure, c.label, c.pct));
  for (const d of [CAREER, SOURCE, AGE, EDUCATION]) for (const c of d.cells) out.push(pctRec(d.id, d.measure, c.label, c.pct, d.statedBase));
  // Districts: the published shares only (under 3% combined into Other districts).
  for (const c of DISTRICTS.cells) out.push(pctRec(DISTRICTS.id, DISTRICTS.measure, c.label, c.pct));
  // Headline shares that no chart shows, so that every published percentage or median has a row.
  for (const h of HEADLINES) {
    if (h.type === 'percent') out.push(pctRec(h.id, h.measure, h.category, h.value, h.base));
    else out.push({ id: h.id, measure: h.measure, category: h.category, type: h.type, value: h.value.toFixed(h.type === 'percent_change' ? 0 : 1), base: h.base, note: h.base === undefined ? NOT_STATED : undefined });
  }
  return out;
}

export function csvRows(): string[][] {
  return recs().map((r) => [r.id, r.measure, r.category, r.type, r.value, r.base === undefined ? '' : String(r.base), r.note ? `published; ${r.note}` : 'published']);
}

export function csvText(): string {
  const lines = [CSV_HEADER, ...csvRows()].map((r) => r.map(q).join(','));
  return lines.join('\n') + '\n';
}

/**
 * Build-time guards: every row carries a value, the export holds only percentages, point changes, medians and bases the
 * report states, and no count column exists.
 */
export function assertPublication(): void {
  const stated = new Set([EMPLOYMENT_BASE, INCOME_BASE, SPEED_BASE, NO_PRIOR.base, CAREER.statedBase]);
  for (const r of csvRows()) {
    must(r[4] !== '', `CSV row has no value (${r[0]} ${r[2]})`);
    must(r[5] === '' || stated.has(Number(r[5])), `CSV base ${r[5]} is not stated in the report (${r[0]} ${r[2]})`);
  }
  must(!CSV_HEADER.some((h) => /^(n|cell_n|count)$/i.test(h)), 'the CSV must not export counts');
}
