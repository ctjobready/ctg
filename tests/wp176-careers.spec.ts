import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { DIST_DIR } from './support/env';

/**
 * WP176 (owner decisions of 29 and 30 November 2026), Careers. Run `npm run build`, then `PORT=4917 npx playwright test tests/wp176-careers.spec.ts --project=chromium`.
 *   Systems Administrator          its category is Operations (it was Marketing and Sales): listed under Operations on /careers/, the eyebrow on its page says Operations.
 *   Sr. Manager, Business Dev. (CTG) location "Chattogram, Bangladesh"; "Ctg branch" reads "Chattogram branch" everywhere in the summary and text, including the heading
 *                                  "Overall Management of Chattogram Branch"; the title "(CTG)", the page title and the slug do not change.
 *   Dates                          both pages and /careers/ pin dateModified 2026-11-30 (visible text changed); the post's own `modified` front-matter date is the old
 *                                  site's date, never printed, and is left as it was (the WP169/WP170 role edits left it alone too).
 */

const DAY = '2026-11-30';
const SITE = 'https://coderstrust.global';
const CONTENT = join(process.cwd(), 'src', 'content', 'careers');
const SYS = 'systems-administrator';
const SRM = 'sr-manager-business-development-and-sales-ctg';

const html = (rel: string) => readFileSync(join(DIST_DIR, rel, 'index.html'), 'utf8');
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
const text = (raw: string) =>
  decode(
    raw
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<style[\s\S]*?<\/style>/g, ' ')
      .replace(/<span class="sr-only"[^>]*>[\s\S]*?<\/span>/g, '')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:)])/g, '$1')
    .trim();
const mainRaw = (rel: string) => /<main[\s\S]*<\/main>/.exec(html(rel))?.[0] ?? '';
const meta = (rel: string, name: string) => decode(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`).exec(html(rel))?.[1] ?? '');
type Node = Record<string, unknown>;
const ld = (rel: string): Node[] =>
  [...html(rel).matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const j = JSON.parse(m[1]) as { '@graph'?: Node[] } & Node;
    return (j['@graph'] ?? [j]) as Node[];
  });
const front = (slug: string): Record<string, string> => {
  const src = readFileSync(join(CONTENT, `${slug}.md`), 'utf8');
  const block = /^---\n([\s\S]*?)\n---/.exec(src)![1];
  return Object.fromEntries(block.split('\n').map((l) => /^(\w+): (.*)$/.exec(l)!).map((m) => [m[1], m[2].startsWith('"') ? (JSON.parse(m[2]) as string) : m[2]]));
};
const body = (slug: string) => readFileSync(join(CONTENT, `${slug}.md`), 'utf8').replace(/^---\n[\s\S]*?\n---/, '');

test.describe('WP176: Systems Administrator moves to Operations', () => {
  test('the front matter names the Operations category', () => {
    expect(front(SYS).category).toBe('operations');
  });

  test('the role page eyebrow says Operations', () => {
    const main = mainRaw(`careers/${SYS}`);
    expect(text(/<p class="hero__eyebrow"[^>]*>([\s\S]*?)<\/p>/.exec(main)![1])).toBe('Operations');
  });

  test('/careers/ lists it under Operations (3 roles) and no longer under Marketing and Sales (5 roles)', () => {
    const raw = mainRaw('careers');
    const chips = [...raw.matchAll(/<label class="rf__chip"[^>]*for="(rf-[^"]+)"[^>]*>([\s\S]*?)<\/label>/g)].map((m) => [m[1], text(m[2])]);
    expect(chips).toContainEqual(['rf-operations', 'Operations 3']);
    expect(chips).toContainEqual(['rf-marketing-sales', 'Marketing and Sales 5']);
    expect(chips[0]).toEqual(['rf-all', 'All Roles 29']);
    const item = new RegExp(`<div class="rf__item"[^>]*data-category="([^"]+)"[^>]*>(?:(?!</article>)[\\s\\S])*?/careers/${SYS}/`).exec(raw);
    expect(item?.[1]).toBe('operations');
  });
});

test.describe('WP176: Sr. Manager, Business Development and Sales (CTG) says Chattogram', () => {
  test('the front matter: location "Chattogram, Bangladesh", the summary says "Chattogram branch", title, seoTitle and slug are unchanged', () => {
    const d = front(SRM);
    expect(d.location).toBe('Chattogram, Bangladesh');
    expect(d.summary).toBe('Provide strategic direction and leadership for the Chattogram branch team.');
    expect(d.summary.length).toBeLessThanOrEqual(155);
    expect(d.title).toBe('Sr. Manager, Business Development and Sales (CTG)');
    expect(d.seoTitle).toBe('Sr. Manager, Business Development (CTG)');
    expect(d.legacyUrl).toBe(`${SITE}/jobs/${SRM}/`);
  });

  test('the text has no "Ctg" left; the heading and its first line say Chattogram', () => {
    const b = body(SRM);
    expect(b).not.toMatch(/\bCtg\b/);
    expect(b).toContain('### Overall Management of Chattogram Branch');
    expect(b).toContain('- Provide strategic direction and leadership for the Chattogram branch team.');
  });

  test('the page: Location reads "Chattogram, Bangladesh", the heading and meta description say Chattogram, the H1 and <title> keep "(CTG)"', () => {
    const rel = `careers/${SRM}`;
    const main = mainRaw(rel);
    const t = text(main);
    expect(t).toMatch(/Location Chattogram, Bangladesh/);
    expect(t).toContain('Overall Management of Chattogram Branch');
    expect(t).toContain('Provide strategic direction and leadership for the Chattogram branch team.');
    expect(t).not.toMatch(/\bCtg\b/);
    expect(meta(rel, 'description')).toBe('Provide strategic direction and leadership for the Chattogram branch team.');
    expect([...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]))).toEqual(['Sr. Manager, Business Development and Sales (CTG)']);
    expect(decode(/<title>([^<]*)<\/title>/.exec(html(rel))![1])).toBe('Sr. Manager, Business Development (CTG) | CodersTrust');
    expect(html(rel)).toContain(`<link rel="canonical" href="${SITE}/careers/${SRM}/">`);
  });

  test('/careers/ shows the corrected summary on the role card', () => {
    const t = text(mainRaw('careers'));
    expect(t).toContain('Provide strategic direction and leadership for the Chattogram branch team.');
    expect(t).not.toMatch(/\bCtg\b/);
  });
});

test.describe('WP176: careers pages pin dateModified 2026-11-30', () => {
  for (const rel of ['careers', `careers/${SYS}`, `careers/${SRM}`]) {
    test(`${rel}: WebPage dateModified ${DAY}`, () => {
      expect(ld(rel).find((n) => n['@type'] === 'WebPage')?.dateModified).toBe(DAY);
    });
  }
});
