import { expect, test } from "@playwright/test";
import { brandMarquee } from "../src/lib/brands";

test("marquee: dos direcciones, carga local y continuidad exacta al reiniciar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const section = page.locator("[data-logo-marquee]");
  await section.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(section.getByRole("heading", { name: brandMarquee.title })).toBeVisible();
  await expect(section.getByText(brandMarquee.description)).toBeVisible();
  expect(await section.evaluate((element) => [element.previousElementSibling?.classList.contains("home-hero"), element.nextElementSibling?.id])).toEqual([true, "nosotros"]);
  await expect(page.locator("#nosotros")).toContainText("aplicaciones nativas");
  await expect(page.getByText("Conócenos", { exact: true })).toHaveCount(0);
  await expect(section.locator("[data-marquee-row]")).toHaveCount(2);
  await expect(section.getByRole("img")).toHaveCount(brandMarquee.rows.flat().length);
  await expect.poll(() => section.locator('[data-marquee-group="original"] img').evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBeTruthy();

  for (const [index, row] of (await section.locator("[data-marquee-row]").all()).entries()) {
    await expect(row.locator('[data-marquee-group="copy"]')).toHaveAttribute("aria-hidden", "true");
    expect(await row.locator('[data-marquee-group="copy"] img').evaluateAll((images) => images.every((image) => image.getAttribute("alt") === ""))).toBeTruthy();
    const measurements = await row.evaluate((element) => {
      const track = element.querySelector<HTMLElement>("[data-marquee-track]")!;
      const groups = track.querySelectorAll<HTMLElement>("[data-marquee-group]");
      const animation = track.getAnimations()[0];
      const reverse = getComputedStyle(track).animationDirection === "reverse";
      const duration = Number(animation.effect!.getTiming().duration);
      animation.pause();
      animation.currentTime = 0;
      const start = new DOMMatrix(getComputedStyle(track).transform).m41;
      animation.currentTime = duration / 2;
      const middle = new DOMMatrix(getComputedStyle(track).transform).m41;
      animation.currentTime = duration - .1;
      const before = groups[reverse ? 0 : 1].getBoundingClientRect().left;
      animation.currentTime = duration + .1;
      const after = groups[reverse ? 1 : 0].getBoundingClientRect().left;
      animation.currentTime = duration / 4;
      return {
        start, middle, duration, reverse,
        timing: getComputedStyle(track).animationTimingFunction,
        groupWidth: groups[0].getBoundingClientRect().width,
        copyWidth: groups[1].getBoundingClientRect().width,
        seamDifference: Math.abs(before - after),
        viewportWidth: innerWidth,
      };
    });
    expect(measurements.reverse).toBe(index === 1);
    expect(measurements.timing).toBe("linear");
    expect(measurements.duration).toBeGreaterThanOrEqual(25000);
    const pixelsPerSecond = measurements.groupWidth / (measurements.duration / 1000);
    expect(pixelsPerSecond).toBeGreaterThan(20);
    expect(pixelsPerSecond).toBeLessThan(85);
    expect(measurements.groupWidth).toBe(measurements.copyWidth);
    expect(measurements.groupWidth).toBeGreaterThanOrEqual(measurements.viewportWidth);
    expect(measurements.middle).toBeCloseTo(-measurements.groupWidth / 2, 1);
    expect(measurements.seamDifference).toBeLessThan(1);
    expect(index === 0 ? measurements.middle < measurements.start : measurements.middle > measurements.start).toBeTruthy();
  }
  await section.screenshot({ path: ".impeccable/review/marquee-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await section.screenshot({ path: ".impeccable/review/marquee-mobile.png" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("marquee: pausa al hover y aumenta la opacidad de la marca sin control visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const section = page.locator("[data-logo-marquee]");
  const track = section.locator("[data-marquee-track]").first();
  const logo = section.locator('[data-marquee-group="original"] li').nth(1);
  await expect(section.getByRole("button")).toHaveCount(0);
  await section.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS("animation-play-state", "running");
  await section.getByRole("heading").hover();
  await section.getByText(brandMarquee.description).hover();
  await expect(track).toHaveCSS("animation-play-state", "running");
  const logoBounds = await logo.boundingBox();
  await page.mouse.move(logoBounds!.x + logoBounds!.width / 2, logoBounds!.y + logoBounds!.height / 2);
  await expect(track).toHaveCSS("animation-play-state", "paused");
  await expect(section.locator("[data-marquee-track]").nth(1)).toHaveCSS("animation-play-state", "paused");
  await expect(logo.locator("img")).toHaveCSS("opacity", "0.92");
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS("animation-play-state", "running");
});

test("marquee: movimiento reducido muestra todas las marcas sin copias ni scroll lateral", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const section = page.locator("[data-logo-marquee]");
  await section.scrollIntoViewIfNeeded();
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const track of await section.locator("[data-marquee-track]").all()) await expect(track).toHaveCSS("animation-name", "none");
    for (const copy of await section.locator('[data-marquee-group="copy"]').all()) await expect(copy).toBeHidden();
    const visibleLogos = await section.locator('[data-marquee-group="original"] li').evaluateAll((logos) => logos.every((logo) => {
      const bounds = logo.getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.width > 0;
    }));
    expect(visibleLogos, `Todas las marcas visibles a ${width}px`).toBeTruthy();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  }
});
