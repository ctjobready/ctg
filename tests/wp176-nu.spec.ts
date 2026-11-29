import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { fact, facts, sources } from '../src/data/facts';
import { titleCase } from '../src/lib/titleCase.mjs';
import { DIST_DIR } from './support/env';

/**
 * WP176 (owner statement of 30 November 2026, source OWNERNU30: it adopts the FAQ at pgd.coderstrust.global/nu-pgd/, last updated 24 November 2026). Run `npm run build`, then
 * `PORT=4917 npx playwright test tests/wp176-nu.spec.ts --project=chromium`. The tests read src/data/facts.ts and the built files.
 *   Facts      NU-10 now says "On-Campus and Instructor-Led; some classes are held online" (it said online delivery is not available); new NU-17 to NU-23: the BDT 2,000 seat booking counts toward the admission fee,
 *              the admission fee of BDT 11,500, the rest of the BDT 50,000 fee in six monthly installments (BDT 6,500; the last BDT 6,000), 10% off for paying the whole fee at once, classes start December 20, 2026,
 *              regular classes Friday and Saturday 6:00 PM-9:00 PM, and the steps to apply. The BDT 45,000 special price expired on 30 November 2026 and is never published.
 *   Hub FAQ    the NU overview answers nine questions in place (what the diploma is, the courses, fit and eligibility, who awards it, the steps to apply, the fee, payment methods, when classes start, where they are held);
 *              each answer carries its facts on data-fact and the FAQPage JSON-LD matches the visible list. NU-17 to NU-23 render on the overview only; the four course pages keep their two questions.
 *   Dates      NU-10 shows in the Delivery row of all five NU pages, so the overview and the four course pages are dated 2026-11-30.
 */

const DAY = '2026-11-30';
const html = (rel: string) => readFileSync(join(DIST_DIR, rel), 'utf8');
const decode = (s: string) =>
  s.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const visible = (raw: string) =>
  decode(
    raw
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<span class="sr-only"[^>]*>[\s\S]*?<\/span>/g, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:)])/g, '$1')
    .trim();
const main = (rel: string) => /<main[\s\S]*<\/main>/.exec(html(rel))?.[0] ?? '';
type Node = Record<string, unknown>;
const ld = (rel: string): Node[] =>
  [...html(rel).matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]) as Node;
    return ((j['@graph'] as Node[] | undefined) ?? [j]) as Node[];
  });
const nodes = (rel: string, type: string): Node[] => ld(rel).filter((x) => [x['@type']].flat().includes(type));
function sitePages(dir = DIST_DIR, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sitePages(p, out);
    else if (name === 'index.html') out.push(p.slice(DIST_DIR.length + 1));
  }
  return out;
}
/** The <dl> rows (dt -> visible dd) of the first <dl> with that class. */
function rows(rel: string, cls: string): [string, string][] {
  const dl = new RegExp(`<dl\\b[^>]*class="${cls}"[\\s\\S]*?</dl>`).exec(html(rel))?.[0] ?? '';
  return [...dl.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [visible(m[1]), visible(m[2])]);
}

const NU = 'programs/nu-postgraduate-diploma/index.html';
const NU_COURSES = ['digital-marketing', 'ict', 'cyber-security', 'data-analytics'].map((s) => `programs/nu-postgraduate-diploma/${s}/index.html`);
const NU_PAGES = [NU, ...NU_COURSES];
const NEW_IDS = ['NU-17', 'NU-18', 'NU-19', 'NU-20', 'NU-21', 'NU-22', 'NU-23'];

test.describe('WP176: the register mirror (src/data/facts.ts) for the owner statement of 30 November 2026', () => {
  test('OWNERNU30 is a source: the owner statement of November 30, 2026, adopting the FAQ last updated November 24, 2026', () => {
    const s = sources.OWNERNU30;
    expect(s?.id).toBe('OWNERNU30');
    expect(s?.label).toBe('CodersTrust (owner statement, November 30, 2026)');
    expect(s?.citation).toContain('November 30, 2026');
    expect(s?.citation).toContain('pgd.coderstrust.global/nu-pgd/');
    expect(s?.citation).toContain('last updated November 24, 2026');
  });

  test('NU-10 says some classes are held online (it said online delivery is not available), and cites the owner statement', () => {
    expect(fact('NU-10').text).toBe('On-Campus and Instructor-Led; some classes are held online');
    expect(fact('NU-10').sourceIds).toEqual(['OWNERNU30']);
  });

  test('NU-17 to NU-23: the seat booking, the admission fee, the installments, the full-payment discount, the start date, the class days and times, the steps to apply', () => {
    const want: Record<string, string> = {
      'NU-17': 'A seat booking of BDT 2,000 counts toward the admission fee',
      'NU-18': 'The admission fee is BDT 11,500',
      'NU-19': 'The rest of the BDT 50,000 fee is paid in six monthly installments of BDT 6,500, the last one BDT 6,000',
      'NU-20': 'Paying the whole fee at once gets 10% off',
      'NU-21': 'Classes start on December 20, 2026',
      'NU-22': 'Regular classes are held on Friday and Saturday, 6:00 PM–9:00 PM',
      'NU-23': 'To apply, register, pay the BDT 2,000 seat booking, then add your education details and upload your documents; an admissions advisor guides you through the National University formalities',
    };
    for (const [id, text] of Object.entries(want)) {
      expect(fact(id).text, id).toBe(text);
      expect(fact(id).status, id).toBe('V');
      expect(fact(id).group, id).toBe('admissions');
      expect(fact(id).sourceIds, id).toEqual(['OWNERNU30']);
    }
    expect(Object.keys(want)).toEqual(NEW_IDS);
  });

  test('the fee adds up: the admission fee plus five installments of BDT 6,500 plus the last of BDT 6,000 is the BDT 50,000 program fee (NU-03)', () => {
    const n = (s: string) => Number(s.replace(/,/g, ''));
    const admission = n(/BDT ([\d,]+)/.exec(fact('NU-18').text)![1]);
    const [, count, each, last] = /(\w+) monthly installments of BDT ([\d,]+), the last one BDT ([\d,]+)/.exec(fact('NU-19').text)!;
    expect(count).toBe('six');
    expect(admission + 5 * n(each) + n(last)).toBe(n(/BDT ([\d,]+)/.exec(fact('NU-03').text)![1]));
    expect(admission + 5 * n(each) + n(last)).toBe(n(/BDT ([\d,]+) fee/.exec(fact('NU-19').text)![1]));
    expect(n(/BDT ([\d,]+)/.exec(fact('NU-17').text)![1])).toBeLessThan(admission); // the seat booking counts toward the admission fee
  });

  test('the BDT 45,000 special price (expired November 30, 2026) is in no fact and no source; no new fact states a price per seat or per student', () => {
    for (const f of Object.values(facts)) expect(JSON.stringify(f), f.id).not.toContain('45,000');
    for (const s of Object.values(sources)) expect(JSON.stringify(s), s.id).not.toContain('45,000');
    // the content rule price.per-trainee: no "per seat", "per student" or "fee per", and no amount followed by "a seat" or "a student" ("A seat booking of BDT 2,000" is not a price per seat)
    for (const id of NEW_IDS) expect(fact(id).text, id).not.toMatch(/\bper[- ](?:seat|student|trainee|learner)|\bfee per\b|BDT [\d,]+\s*(?:\/|per|a|each)\s*(?:seat|student|trainee|learner)/i);
  });
});

test.describe('WP176: the NU overview answers the admissions questions in place (visible FAQ and FAQPage JSON-LD)', () => {
  const want: [string, string, string][] = [
    // WP176 rework: no "National University diploma" (tests/wp149.spec.ts); the answers are tightened so the overview stays under its word cap (tests/wp30d.spec.ts, tests/wp76.spec.ts)
    ['What Is the NU Post Graduate Diploma?', 'A National University Post Graduate Diploma of 1 Year (2 Semesters), with 40 Credit Hours and 10 Subjects in each course.', 'NU-02 NU-09 NU-11'],
    ['Which Courses Can I Choose?', 'The NU Post Graduate Diploma has four courses: Digital Marketing, Information and Communication Technology (ICT), Cyber Security and Data Analytics.', 'NU-13'],
    ['Is the NU Post Graduate Diploma Right for Me?', '', 'NU-01'], // the answer is pinned by tests/wp161-c.spec.ts
    ['Who Awards the Diploma?', 'National University awards the Post Graduate Diploma. CodersTrust is an affiliated college under the National University of Bangladesh.', 'NU-11 NU-12 NU-04'],
    ['What Are the Steps to Apply?', 'To apply, register, pay the BDT 2,000 seat booking, then add your education details and upload your documents; an admissions advisor guides you through the National University formalities.', 'NU-23'],
    ['Can I Pay the Program Fee in Installments?', 'Yes. The program fee is BDT 50,000, payable in installments. The admission fee is BDT 11,500, and a seat booking of BDT 2,000 counts toward it. The rest is paid in six monthly installments of BDT 6,500, the last one BDT 6,000. Paying the whole fee at once gets 10% off.', 'NU-03 NU-16 NU-18 NU-17 NU-19 NU-20'],
    ['Which Payment Methods Can I Use?', 'Pay instantly online; transfer via mobile merchant accounts; visit a CodersTrust Bangladesh (CTBD) campus for cash or POS payments; or make a bank deposit.', 'NU-05'],
    ['When Do Classes Start?', 'Classes start on December 20, 2026. Regular classes are held on Friday and Saturday, 6:00 PM–9:00 PM. Apply by December 10, 2026.', 'NU-21 NU-22 NU-15'],
    ['Where Are Classes Held?', 'Classes are held at CodersTrust Mirpur Campus; some classes are held online.', 'NU-14 NU-10'],
  ];

  test('nine questions in this order, each in Title Case, the FAQPage JSON-LD the same list and answers', () => {
    const faq = nodes(NU, 'FAQPage')[0];
    const qs = (faq.mainEntity as Node[]).map((q) => [q.name as string, (q.acceptedAnswer as Node).text as string]);
    expect(qs.map(([q]) => q)).toEqual(want.map(([q]) => q));
    for (const [q, a] of want) {
      if (a) expect(qs.find(([x]) => x === q)?.[1], q).toBe(a);
      expect(q, q).toBe(titleCase(q));
    }
  });

  test('the visible answers carry their facts on data-fact (the evidence the number guard reads)', () => {
    const h = html(NU);
    for (const [q, a, ev] of want) {
      if (a) expect(h, q).toContain(`<p data-fact="${ev}">${a.replace(/&/g, '&amp;')}</p>`);
      else expect(h, q).toContain(`data-fact="${ev}"`);
    }
    const faq = /<section[^>]*id="faq"[\s\S]*?<\/section>/.exec(h)?.[0] ?? '';
    const questions = [...faq.matchAll(/<summary[^>]*>([\s\S]*?)<\/summary>/g)].map((m) => visible(m[1]));
    expect(questions, 'the accordion lists the nine questions').toEqual(want.map(([q]) => q));
  });

  test('no "How Do I Apply?", no "Where Do I Find Eligibility, Schedule and Fees?", no class schedule line, no claim that CodersTrust awards or certifies the diploma, no expired price', () => {
    const t = visible(main(NU));
    expect(t).not.toContain('How Do I Apply?');
    expect(t).not.toContain('Where Do I Find Eligibility, Schedule and Fees?');
    expect(t).not.toMatch(/class schedule|schedule is|schedule to be/i);
    expect(t).not.toMatch(/CodersTrust (?:awards|certifies|grants|issues)/i);
    expect(t).not.toContain('online delivery is not available');
    expect(t).not.toMatch(/National University diploma/); // tests/wp149.spec.ts: the program is the "National University Post Graduate Diploma"
    expect(t).not.toContain('45,000');
    expect(t).toContain('National University awards the Post Graduate Diploma.');
    // the affiliated-college sentence with its College Code stays on the page twice (tests/wp105.spec.ts); the FAQ does not add a third
    expect(t.split('College Code: 6634').length - 1).toBe(2);
  });

  test('NU-17 to NU-23 render on the overview only; NU-10 renders on all five NU pages, in the Delivery row; the four course pages keep their two questions', () => {
    const pages = sitePages();
    for (const id of NEW_IDS) {
      const on = pages.filter((p) => new RegExp(`data-fact="[^"]*\\b${id}\\b`).test(html(p))).sort();
      expect(on, id).toEqual([NU]);
    }
    const nu10 = pages.filter((p) => /data-fact="[^"]*\bNU-10\b/.test(html(p))).sort();
    expect(nu10, 'NU-10').toEqual([...NU_PAGES].sort());
    for (const rel of NU_PAGES) {
      expect(rows(rel, 'ba').find(([k]) => k === 'Delivery')?.[1], rel).toBe('On-Campus and Instructor-Led; some classes are held online.');
      expect(visible(main(rel)), rel).not.toContain('online delivery is not available');
      expect(visible(main(rel)), rel).not.toContain('45,000');
    }
    for (const rel of NU_COURSES) expect((nodes(rel, 'FAQPage')[0].mainEntity as Node[]).map((q) => q.name), rel).toEqual(['What Will I Be Able to Do After This Course?', 'Is This the Right Course for Me?']);
  });
});

test.describe(`WP176: the five NU pages are dated ${DAY} (NU-10's new wording shows on each)`, () => {
  test('PAGE_UPDATED.nu and PAGE_UPDATED.nuCourse read 2026-11-30 (the source is read: PAGE_UPDATED cannot be imported in a spec)', () => {
    const meta = readFileSync('src/components/pages/programs/meta.ts', 'utf8');
    for (const key of ['nu', 'nuCourse']) expect(new RegExp(`\\n  ${key}: '${DAY}',`).test(meta), key).toBe(true);
  });

  for (const rel of NU_PAGES) {
    test(`${rel}: "Last updated" and the WebPage dateModified are ${DAY}`, () => {
      expect(/Last updated <time datetime="([^"]+)"/.exec(html(rel))?.[1]).toBe(DAY);
      expect(nodes(rel, 'WebPage')[0]?.dateModified).toBe(DAY);
    });
  }
});
