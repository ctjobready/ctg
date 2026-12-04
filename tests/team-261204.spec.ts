import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { DIST_DIR } from './support/env';

/**
 * Team roster of 4 December 2026 (owner decisions; facts register v1.29, IV-D50 and IV-D51):
 *   - Steven Rockefeller III joins the advisors and is listed first, with his LinkedIn photo and roles.
 *   - Md. Hazrat Ali Nahid has left CodersTrust: no team profile, no mentor card, no name anywhere in the built site.
 *   - The Team page no longer separates out a Bangladesh team: the executive and Bangladesh groups are one Leadership Team,
 *     as on the investor deck's team slide, with the deck's six people (Asad Zaman and Mahzabin Akter are no longer shown).
 */

const html = (rel: string) => readFileSync(join(DIST_DIR, rel), 'utf8');
const visible = (raw: string) =>
  raw
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') || p.endsWith('.txt') || p.endsWith('.xml') ? [p] : [];
  });

test.describe('Team roster of 4 December 2026', () => {
  test('Steven Rockefeller III is the first advisor on the Team page', () => {
    const raw = html('about/team/index.html');
    const advisors = raw.slice(raw.indexOf('id="advisors"'), raw.indexOf('id="leadership"'));
    const names = [...advisors.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => visible(m[1]));
    expect(names).toEqual(['Steven Rockefeller III', 'Faruque Hossain', 'Abdul Karim']);
    expect(visible(advisors)).toContain('Advisor; Director of Portfolio Management, Pondmoon Capital');
    expect(advisors).toContain('data-asset="team-steven-rockefeller-iii"');
  });

  test('his profile states the registered roles and links his LinkedIn profile', () => {
    const raw = html('about/team/steven-rockefeller-iii/index.html');
    const t = visible(raw);
    expect(t).toContain('Steven Rockefeller III is an Advisor to CodersTrust. He is Director of Portfolio Management at Pondmoon Capital and a Senior Advisor to Dot Inc.');
    expect(t).toContain('He was previously Director of Business Development at Zammo.ai, an AI voice computing platform. Earlier, he worked at Cushman & Wakefield.');
    expect(raw).toContain('href="https://www.linkedin.com/in/steven-rockefeller-iii-755a0414/"');
    expect(raw).toContain('"dateModified":"2026-12-04"');
    // No money and no family-lineage claim on the page (neither is registered for the site).
    expect(t).not.toMatch(/\$\s?\d|grant|sixth-generation/i);
  });

  test('one Leadership Team, no separate Bangladesh group', () => {
    const raw = html('about/team/index.html');
    const t = visible(raw);
    expect(t).not.toContain('Bangladesh Leadership');
    expect(t).not.toContain('Executive Team');
    const start = raw.indexOf('id="leadership"');
    const leadership = raw.slice(start, raw.indexOf('</section>', start));
    const names = [...leadership.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => visible(m[1]));
    expect(names).toEqual([
      'Md. Shamsul Haque',
      'Mahdee Zaman',
      'Shafqat Ullah',
      'Rezaul Karim Khan',
      'Md. Zahurul Islam',
      'Md. Fahim Sheikh',
    ]);
    expect(visible(html('about/team/zahurul-islam/index.html'))).toContain('Leadership Team');
  });

  test('Md. Hazrat Ali Nahid appears nowhere on the built site except his legacy redirect stub', () => {
    expect(existsSync(join(DIST_DIR, 'about/team/hazrat-ali-nahid/index.html'))).toBe(false);
    const hits = walk(DIST_DIR)
      .filter((f) => !f.includes(join('team-member', 'md-hazrat-ali-nahid')) && !f.includes(join('mentor', 'md-hazrat-ali-nahid')))
      .filter((f) => /hazrat|nahid/i.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
    // The legacy profile URL now lands on the Team page.
    expect(html('team-member/md-hazrat-ali-nahid/index.html')).toMatch(/about\/team\/"/);
  });
});

test.describe('Profiles no longer shown (4 December 2026)', () => {
  for (const [slug, legacy] of [
    ['asad-zaman', 'team-member/h-m-asad-uz-zaman'],
    ['mahzabin-akter', 'team-member/mahzabin-akter'],
  ]) {
    test(`${slug}: no profile page, and the legacy URL lands on the Team page`, () => {
      expect(existsSync(join(DIST_DIR, `about/team/${slug}/index.html`))).toBe(false);
      expect(html(`${legacy}/index.html`)).toMatch(/about\/team\/"/);
    });
  }
});
