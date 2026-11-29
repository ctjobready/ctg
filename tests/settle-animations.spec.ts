import { expect, test } from '@playwright/test';
import { DESKTOP, fontsReady, open, scrollThrough, settleAnimations } from './support/browser';
import { pagesWithMarkup } from './support/pages';

/**
 * settleAnimations must leave no reveal half-way, including inside off-screen `band--defer` sections
 * (content-visibility: auto). Chromium does not resolve style in a skipped subtree, so a reveal whose
 * IntersectionObserver callback lands after scrollThrough has moved on neither starts nor advances (its `finished`
 * promise never settles) until something reads the element's style. axe's color-contrast does exactly that and judges
 * the eyebrow mid-fade: the intermittent `.eyebrow` failures on the case-study and In the Field pages.
 */
test.describe('settleAnimations', () => {
  test.use({ viewport: DESKTOP });

  test('finishes a reveal triggered inside an off-screen deferred section', async ({ page }) => {
    const target = pagesWithMarkup(/class="band [^"]*band--defer[^"]*"[^>]*>\s*<div[^>]*>\s*<header[^>]*data-reveal/)[0];
    expect(target, 'a page with a deferred section whose header reveals').toBeDefined();
    await open(page, target.rel);
    await fontsReady(page);
    await scrollThrough(page);
    await settleAnimations(page);

    // Force the late-callback timing: the section is off-screen (skipped) when its header becomes visible.
    // Reset it to its pre-reveal style first (resolved once), then reveal it without anything reading its style.
    const header = page.locator('.band--defer header[data-reveal]').last();
    const skipped = await header.evaluate((el) => {
      el.classList.remove('is-visible');
      void getComputedStyle(el).opacity;
      el.classList.add('is-visible');
      return el.closest('.band--defer')!.getBoundingClientRect().top > window.innerHeight;
    });
    expect(skipped, 'deferred section is below the fold').toBe(true);

    await settleAnimations(page);

    // Read style the way axe does, then check nothing started and the eyebrow is fully opaque.
    const state = await header.evaluate(async (el) => {
      const opacity = getComputedStyle(el).opacity;
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const running = el.getAnimations().filter((a) => a.playState === 'running').length;
      return { opacity, running };
    });
    expect(state).toEqual({ opacity: '1', running: 0 });
  });
});
