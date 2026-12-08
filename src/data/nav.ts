/**
 * Navigation structure (planning/03 §3). Paths are root-relative and resolved by url().
 * Every statistic below is read from the Facts Register (facts.ts): ID-02, RC-02. Cards that show a figure list its fact IDs in `factIds` (rendered as data-fact).
 * The About card shows no count: SC-01 and SC-03 need their footnotes, and a menu card has no room for them (review round 11, F17/M10).
 * WP30c (cycle-7 IA review): a featured panel points to a different decisive page than the first item of its own menu, with that page's own menu description
 * as its text (About: Governance and Accountability; Our Model: the JobReady Platform status; Programs: YouthWIDE; Partner with Us: Governments).
 */
import { fact } from './facts';
import { COURSES_URL } from '../lib/site';

const stat = (id: string) => {
  const s = fact(id).stat;
  if (!s) throw new Error(`Fact ${id} has no stat`);
  return s;
};
const trial = stat('RC-02');
const trialPoints = `+${trial.numeric} Percentage Points`;
/**
 * YouthWIDE's one-line description (the Programs menu and its featured panel; Home's carousel showed it on a seventh slide until WP53): co-funded country cohorts designed for three regions (IN-02; the YouthWIDE page names them: South Asia, Sub-Saharan Africa and the Middle East and North Africa),
 * from training to paid digital work. The three regions are not listed here: with them spelled out (no "MENA") the line is longer than a menu line should be.
 * WP54 (cycle-28 review, Claude S7): the line no longer carries the Bangladesh aim. It said "..., with a Bangladesh initiative that aims to train ... by 2030" (IN-01; WP45, cycle-21 review: "a national initiative in Bangladesh" read as an existing national
 * program; WP48: IN-01's own wording), which put a Bangladesh target in the menu of every page of a global site. The aim stays on the YouthWIDE page, the Programs hub and Impact, where it is labeled as an aim; this line states IN-02 only.
 */
// WP166-A (marketing review R7-12, owner approval of 21 November 2026): the menu line names the program's audience first, as the other partner programs' lines do ("For universities and
// colleges."), so a ministry or funder can tell the flagship is theirs (the YouthWIDE page's lead: "YouthWIDE helps governments and funders ..."). The featured panel says something else (R7-08, below).
const youthwideLine = 'For governments and funders: co-funded country cohorts designed for three regions.';

export interface NavLink {
  label: string;
  href: string;
  /** One-line description shown in mega-menu panels. */
  description?: string;
  /** Listed in the footer column (default true). Hub overview links are not: the column heading already links to the hub. */
  footer?: boolean;
  /** Sub-heading of the menu section the link sits under (mega menu and mobile drawer); links without one come first, unheaded. */
  group?: string;
  /** Only in the header menus (the NU course pages and the Courses link): teaser lists elsewhere show the program links alone. */
  menuOnly?: boolean;
  /** Register facts the description states (rendered as data-fact on the description in the header menus). */
  factIds?: string[];
  /** Link path of the item this one is nested under (mega menu, drawer and footer render it as a child list of that item). */
  parent?: string;
}

export interface NavFeature {
  kind: 'about' | 'model' | 'pilot' | 'stat' | 'discovery';
  eyebrow?: string;
  title: string;
  text?: string;
  /** Large figure shown on stat cards. */
  figure?: string;
  /** Register facts the card displays (rendered as data-fact; used by the status gate). */
  factIds?: string[];
    cta: { label: string; href: string };
}

export interface NavGroup {
  id: string;
  label: string;
  /** Hub page for the group (no-JS fallback and footer heading link). */
  href: string;
  items: NavLink[];
  feature: NavFeature;
}

const PARTNER_PROGRAMS = 'Partner Programs';
const LEARNER_PROGRAMS = 'For Individual Learners';
const NU_PARENT = '/programs/nu-postgraduate-diploma/';

export const navGroups: NavGroup[] = [
  {
    id: 'about',
    label: 'About',
    href: '/about/',
    items: [
      { label: 'Our Story', href: '/about/', description: 'How CodersTrust began and where it is heading.' },
      { label: 'Leadership and Team', href: '/about/team/', description: 'Founders, advisors and the executive team.' },
      { label: 'Governance and Accountability', href: '/about/governance/', description: 'How CodersTrust is organized and reports to partners.' },
      { label: 'Instructors and Mentors', href: '/about/mentors/', description: 'The practitioners who teach and mentor learners.' },
      { label: 'Recognition and Media', href: '/about/recognition/', description: 'Listings, honors and press coverage.' },
      { label: 'Careers', href: '/careers/', description: 'Working at CodersTrust and how to apply.' },
      { label: 'Contact', href: '/contact/', description: 'Offices, email and phone.' },
    ],
    // WP166-A (R7-08): a featured panel adds something the menu item beside it does not say (four of five panels repeated their item's description word for word); headings and links unchanged.
    feature: {
      kind: 'about',
      eyebrow: 'For Due-Diligence Teams',
      title: 'Governance and Accountability',
      text: 'The contracting entity, safeguarding and reporting, in one place.',
      cta: { label: 'See How We Report to Partners', href: '/about/governance/' },
    },
  },
  {
    id: 'model',
    label: 'Our Model',
    href: '/our-model/',
    items: [
      { label: 'How It Works', href: '/our-model/', description: 'From partner goals to training, placement support and tracked outcomes.' },
      // WP166-A (R7-11): what a reader gets, from the TalentLEAP page's H1 ("A Skill-by-Skill Path from Learning to Earning"), not a category term for the brand name.
      { label: 'TalentLEAP', href: '/our-model/talentleap/', description: 'A skill-by-skill path from learning to earning.' },
      // WP45 (cycle-21 review): IN-04 names two marketplaces in pre-launch, the employer marketplace and the gig-work marketplace, so the menu names both (tests/wp25s.spec.ts forbids "employer and gig-work").
      // WP163 (owner answers of 3 November 2026): no capability carries a live or pre-launch label, so the menu line and the feature say what the platform offers (IN-04).
      { label: 'JobReady Platform', href: '/our-model/jobready-platform/', description: 'An AI Tutor, adaptive learning paths, an AI career coach, partner portals and work marketplaces.' },
    ],
    feature: {
      kind: 'pilot',
      eyebrow: 'AI Capabilities',
      title: 'JobReady Platform',
      // WP166-A (R7-08): the platform page's H1 ("A Platform Built to Connect Learning to Work"); the menu item beside the panel lists the capabilities.
      text: 'Built to connect learning to work.',
      cta: { label: 'See the Platform Capabilities', href: '/our-model/jobready-platform/' },
    },
  },
  {
    id: 'programs',
    label: 'Programs',
    href: '/programs/',
    items: [
      { label: 'Programs Overview', href: '/programs/', description: 'Every program, by audience and delivery route.' },
      // WP27: not "National…" alone, which fits Bangladesh only: the page's own description (IN-02: the program through which funders deploy the model in a country). WP54: the line states IN-02 only (the Bangladesh aim, IN-01, is no longer in it).
      { label: 'YouthWIDE', href: '/programs/youthwide/', description: youthwideLine, factIds: ['IN-02'], group: PARTNER_PROGRAMS },
      { label: 'JobReady@Campus', href: '/programs/jobready-campus/', description: 'For universities and colleges.', group: PARTNER_PROGRAMS },
      { label: 'JobReady@Work', href: '/programs/jobready-work/', description: 'For employers and corporate teams.', group: PARTNER_PROGRAMS },
      { label: 'SuperKids', href: '/programs/superkids/', description: 'For schools and young learners.', group: PARTNER_PROGRAMS },
      // WP27: admissions' eligibility sentence (NU-01), the same words on the NU pages, the Programs hub and the FAQs (Home's programs slide, which carried it too, is gone: WP53).
      // WP166-A (R7-10): the line says what the offer is before it screens anyone out ("NU" unexplained, eligibility first); eligibility stays on the five diploma pages, the Programs hub and the FAQs.
      { label: 'NU Post Graduate Diploma', href: '/programs/nu-postgraduate-diploma/', description: 'Four National University of Bangladesh diploma courses, from digital marketing to data analytics.', group: LEARNER_PROGRAMS },
      { label: 'Digital Marketing', href: '/programs/nu-postgraduate-diploma/digital-marketing/', description: 'SEO, social media, advertising and analytics.', group: LEARNER_PROGRAMS, menuOnly: true, parent: NU_PARENT, footer: false },
      { label: 'ICT', href: '/programs/nu-postgraduate-diploma/ict/', description: 'Programming, databases, networks, mobile and web development.', group: LEARNER_PROGRAMS, menuOnly: true, parent: NU_PARENT, footer: false },
      // WP76 (owner answer 2026-10-22: the diploma has four courses): Cyber Security and Data Analytics nest under the diploma the same way (header menu and mobile drawer; the footer does not list courses).
      { label: 'Cyber Security', href: '/programs/nu-postgraduate-diploma/cyber-security/', description: 'Cryptography, network security, digital forensics, cyber law and risk management.', group: LEARNER_PROGRAMS, menuOnly: true, parent: NU_PARENT, footer: false },
      { label: 'Data Analytics', href: '/programs/nu-postgraduate-diploma/data-analytics/', description: 'Analytics tools, databases, data visualization and machine learning.', group: LEARNER_PROGRAMS, menuOnly: true, parent: NU_PARENT, footer: false },
      // WP161 (A-35): JobReady.global sells self-paced, live-online and on-campus courses, so the line does not say "self-paced" only
      // WP166-A (R7-14): families too (SuperKids courses are on JobReady.global: the SuperKids page's lead), so a parent looking under "For Individual Learners" finds them.
      { label: 'Courses', href: COURSES_URL, description: 'Courses for individual learners and families on JobReady.global, including SuperKids.', group: LEARNER_PROGRAMS, menuOnly: true },
    ],
    feature: {
      kind: 'pilot',
      eyebrow: 'Partner Programs',
      title: 'YouthWIDE',
      // WP166-A (R7-08): the YouthWIDE page's H1, not the menu line beside it.
      text: 'From training to paid digital work, country by country.',
      cta: { label: 'Explore YouthWIDE', href: '/programs/youthwide/' },
    },
  },
  {
    id: 'impact',
    label: 'Impact',
    href: '/impact/',
    items: [
      // WP166-A (R7-09, R7-13, R7-15): each line states the concrete thing its page leads with; the trial page is named "Randomized Trial Results" (its <title>) in the menu, the drawer and the footer, the phrase funders scan for.
      // The reviewer's trial line ended "... by BIGD."; the menu is on every page, and the settled rule is that an acronym is spelled out where a page first names it and Home names BIGD nowhere (WP35, tests/wp35.spec.ts), so it stops at the program.
      { label: 'Impact Overview', href: '/impact/', description: 'Headline results, each with its kind of evidence.' },
      { label: 'Randomized Trial Results', href: '/impact/independent-evaluation/', description: 'An independent evaluation of CodersTrust’s WSDFM program.' },
      { label: 'Impact Survey 2026', href: '/impact/outcomes-2026/', description: 'Employment and income among surveyed completers at the December 2026 survey.' },
      { label: 'Case Studies', href: '/impact/case-studies/', description: 'Five programs across Kosovo, Albania and Bangladesh.' },
      { label: 'Success Stories', href: '/impact/stories/', description: 'Individual learner stories and outcomes.' },
      { label: 'Global Reach', href: '/impact/global-reach/', description: `${stat('SC-03').value} ${stat('SC-03').label}.`, factIds: ['SC-03'] },
      { label: 'In the Field', href: '/impact/in-the-field/', description: 'Photographs from programs and events.' },
      { label: 'News Photographs', href: '/impact/in-the-field/news-photos/', description: 'Photographs published with CodersTrust news.', parent: '/impact/in-the-field/' },
    ],
    feature: {
      kind: 'stat',
      eyebrow: 'Randomized Trial of CodersTrust’s WSDFM Program',
      title: 'More Employment for Women Offered a Place',
      figure: trialPoints,
      factIds: ['RC-02'],
      cta: { label: 'Read the Trial Results', href: '/impact/independent-evaluation/' },
    },
  },
  {
    id: 'partner',
    label: 'Partner with Us',
    href: '/partner-with-us/',
    items: [
      { label: 'Partnership Overview', href: '/partner-with-us/', description: 'Choose the route that fits your organization.' },
      // WP166-A (R7-15): the Development Partners page's H1 ("Youth Employment Results You Can Report"), not consultancy jargon.
      { label: 'Development Partners and NGOs', href: '/partner-with-us/development-partners/', description: 'Youth employment results you can report.' },
      // WP48 (cycle-23 review): not "National programs for youth employment." (a 100,000+ national program is a design option CodersTrust has not yet delivered); the blurb says what the Governments page offers. The featured panel below and the audience router (Home, 404, partner hub) say the same.
      { label: 'Governments', href: '/partner-with-us/governments/', description: 'Curriculum, trainer training and phased delivery for ministries.' },
      { label: 'Foundations and CSR', href: '/partner-with-us/foundations/', description: 'Fund outcomes you can track.' },
      { label: 'Universities', href: '/partner-with-us/universities/', description: 'Make students job-ready.' },
      { label: 'Employers', href: '/partner-with-us/employers/', description: 'Train your team or hire talent.' },
      { label: 'Local Partners in Bangladesh', href: '/partner-with-us/local-partners/', description: 'NGOs, colleges, chambers and associations delivering locally.' },
      { label: 'Investors', href: '/partner-with-us/investors/', description: 'For impact investors: back JobReady’s staged rollout.' },
    ],
    feature: {
      kind: 'discovery',
      eyebrow: 'For Ministries and Public Agencies',
      title: 'Governments',
      // WP166-A (R7-08): the partner hub's own title for the government route; the menu item beside the panel keeps the inputs.
      text: 'Turn existing labs into a workforce pipeline.',
      cta: { label: 'Explore the Government Route', href: '/partner-with-us/governments/' },
    },
  },
];

export const NEWS_LINK: NavLink = { label: 'News', href: '/news/' };
export const BLOG_LINK: NavLink = { label: 'Blog', href: '/blog/' };
/** WP167 (owner approval of 2026-11-23, marketing review R7-16): with a live Blog the header, drawer and no-JS nav carry one item, "News and Blog" (it opens News; the News page links the Blog), not two. */
export const NEWS_AND_BLOG_LINK: NavLink = { label: 'News and Blog', href: '/news/' };
/**
 * Plain top-level links after the groups. WP165 (owner request of 5 November 2026): Blog sits beside News, its sibling (News is a top-level link, not an
 * item of a menu); like News it is also in the mobile drawer, the no-JS nav and the footer's bottom row (footerBottomLinksFor). WP165 follow-up (owner,
 * 5 November 2026): the Blog link is there only while at least one Blog post is live (published, not a draft); with none, every page carries News alone,
 * as before WP165. `blogLive` is hasLiveBlogPosts() (src/components/pages/blog/blog.ts), read by SiteHeader and Footer.
 */
export const topLinksFor = (blogLive: boolean): NavLink[] => (blogLive ? [NEWS_AND_BLOG_LINK] : [NEWS_LINK]);
/** The footer's own list (WP167): News and Blog stay two links there, the sitemap. */
const footerTopLinksFor = (blogLive: boolean): NavLink[] => (blogLive ? [NEWS_LINK, BLOG_LINK] : [NEWS_LINK]);

/** Utility link: course catalogue lives on jobready.global. */
export const utilityLink: NavLink = { label: 'Courses', href: COURSES_URL };

/** Primary header CTA. */
export const headerCta: NavLink = { label: 'Talk to Us', href: '/contact/' };

/** PromoBar (planning/03 §3.1) — hidden on the outcomes page itself. One statement, the trial's employment result (WP31: the survey sentence is gone, the survey stays one text link away). */
export const promo = {
  lead: 'Randomized trial of CodersTrust’s WSDFM program:',
  rest: `women offered a place were ${trial.numeric} percentage points more likely to be employed.`,
  /** The same statement for a phone (up to 575 px). */
  short: `+${trial.numeric} percentage points in employment for women offered a place.`, // WP167 (owner approval of 2026-11-23, R7-P1): a sentence, not a fragment
  /** Bump to show a changed announcement to people who dismissed the previous one. */
  storageKey: 'ct-promo-v4',
  factId: 'RC-02',
  links: [
    // WP167 (owner answer of 2026-11-23): the bar keeps one link, "Impact Survey 2026" (it had two, "Trial Results" and this one); the trial stays one click away in the Impact menu and on Home.
    { label: 'Impact Survey 2026', href: '/impact/outcomes-2026/' },
  ],
  hideOnPath: '/impact/outcomes-2026/',
};

/** Items in menu order with their nested children (items whose `parent` is the link path of another item) listed under that item. */
export type NavNode = NavLink & { children: NavLink[] };
export function nestItems(items: NavLink[]): NavNode[] {
  const top: NavNode[] = items.filter((i) => !i.parent).map((i) => ({ ...i, children: [] }));
  for (const i of items.filter((x) => x.parent)) {
    const host = top.find((t) => t.href === i.parent);
    if (!host) throw new Error(`nav: ${i.label} is nested under ${i.parent}, which is not an item of the same menu`);
    host.children.push(i);
  }
  return top;
}

export interface FooterLink {
  label: string;
  href: string;
  /** Nested under this link, as in the menus. */
  children?: { label: string; href: string }[];
}

/** Footer columns mirror the mega-menus (planning/03 §3.3). */
export const footerColumns = navGroups
  .filter((g) => ['about', 'model', 'programs', 'impact', 'partner'].includes(g.id))
  .map((g) => ({
    id: g.id,
    title: g.label,
    href: g.href,
    links: nestItems(g.items.filter((i) => i.footer !== false)).map<FooterLink>(({ label, href, children }) => ({
      label,
      href,
      ...(children.length ? { children: children.map(({ label: l, href: h }) => ({ label: l, href: h })) } : {}),
    })),
  }));

/** The footer's bottom row: the top-level links (Blog only while a Blog post is live, as in the header), then Privacy and Accessibility. */
export const footerBottomLinksFor = (blogLive: boolean): NavLink[] => [
  ...footerTopLinksFor(blogLive),
  { label: 'Privacy', href: '/privacy-policy/' },
  { label: 'Accessibility', href: '/accessibility/' },
];

/**
 * JobReady's definition, as IN-04 registers it ("JobReady is CodersTrust’s digital learning and earning platform, being built as ..."). The investor card names the platform in these words and says nothing about what it does for youth
 * (IN-04: the employer and gig-work marketplaces are in pre-launch, so the card does not say the platform "connects" youth to work); the build stops if the register stops opening with the definition.
 */
const jobreadyDefinition = /^JobReady is (CodersTrust’s digital learning and earning platform)\b/.exec(fact('IN-04').text)?.[1];
if (!jobreadyDefinition) throw new Error('nav: IN-04 no longer opens "JobReady is CodersTrust’s digital learning and earning platform"; update the investor card');

/** Audience router (Home, 404, partner hub): who are you? Same order as the Partner with Us menu. */
export const audiences = [
  // WP166-A (R7-15): as the Partner with Us menu line (the 404 page's router reads it; Home's router has its own card lines since WP166-A, R1-04).
  { id: 'development-partners', title: 'Development Partners', icon: 'globe', text: 'Youth employment results you can report', href: '/partner-with-us/development-partners/' },
  { id: 'governments', title: 'Governments', icon: 'landmark', text: 'Curriculum, trainer training and phased delivery for ministries', href: '/partner-with-us/governments/' },
  { id: 'foundations', title: 'Foundations and CSR', icon: 'heart-handshake', text: 'Fund outcomes you can track', href: '/partner-with-us/foundations/' },
  { id: 'universities', title: 'Universities', icon: 'graduation-cap', text: 'Make students job-ready', href: '/partner-with-us/universities/' },
  { id: 'employers', title: 'Employers', icon: 'briefcase', text: 'Train your team or hire talent', href: '/partner-with-us/employers/' },
  { id: 'local-partners', title: 'Local Partners in Bangladesh', icon: 'map-pin', text: 'NGOs, colleges, chambers and associations delivering locally', href: '/partner-with-us/local-partners/' },
  // WP46 (cycle-22 review): JobReady is not defined on Home, so the investor card says what it is, in the partner hub's words for this route.
  // WP48 (cycle-23 review, item 33): the card now also states the investor's route ("Back JobReady, ...").
  // WP50 (cycle-25 review, item 14): the card backs the staged rollout and names the platform in IN-04's own definition; it was "Back JobReady, the platform we are building to connect emerging-market youth to work.", which understated the live modules
  // and claimed a connection to work while the marketplaces are in pre-launch.
  { id: 'investors', title: 'Investors', icon: 'trending-up', text: `Back the staged rollout of JobReady, ${jobreadyDefinition}.`, href: '/partner-with-us/investors/' },
] as const;
