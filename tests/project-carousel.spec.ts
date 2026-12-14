import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { showcaseProjects } from "../src/lib/projects";

test("proyectos: rotación cada cinco segundos, barra de tiempo y pausa accesible", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const carousel = page.getByRole("region", { name: "Portfolio de proyectos" });
  await carousel.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await carousel.screenshot({ path: ".impeccable/review/project-autoplay-timer.png" });
  const timer = carousel.locator(".project-timer-fill");
  await expect(timer).toHaveCSS("animation-duration", "5s");
  await expect(timer).toHaveCSS("animation-play-state", "running");
  await expect(carousel).toHaveAttribute("data-rotation-paused", "false");
  await carousel.locator(".project-preview").hover();
  await expect(timer).toHaveCSS("animation-play-state", "running");
  await expect(carousel).toHaveAttribute("data-project", "jyrocam", { timeout: 6_000 });
  const pause = carousel.getByRole("button", { name: "Pausar rotación de proyectos" });
  await pause.focus();
  await expect(timer).toHaveCSS("animation-play-state", "running");
  await pause.click();
  await expect(carousel.getByRole("button", { name: "Reanudar rotación de proyectos" })).toHaveAttribute("aria-pressed", "true");
  await expect(carousel).toHaveAttribute("data-rotation-paused", "true");
  await expect(timer).toHaveCSS("animation-play-state", "paused");
  const resume = carousel.getByRole("button", { name: "Reanudar rotación de proyectos" });
  await resume.focus();
  await page.keyboard.press("Space");
  await expect(carousel).toHaveAttribute("data-rotation-paused", "false");
  await expect(timer).toHaveCSS("animation-play-state", "running");
});

test("proyectos: navegación manual, teclado, enfoque y servicios de cada aplicación", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#proyectos");
  const carousel = page.getByRole("region", { name: "Portfolio de proyectos" });
  await expect(carousel.locator(".project-timer")).toHaveCount(0);
  await expect(carousel.getByRole("button", { name: /rotación de proyectos/ })).toHaveCount(0);
  await expect(carousel).toHaveAttribute("data-project", "agrocamp");
  await expect(carousel).toHaveAttribute("data-tone", "green");
  await expect(carousel).toContainText("Gestión agrícola");
  await expect(carousel).toContainText("Aplicación web PWA");
  await expect(carousel.locator(".project-stage")).toContainText("Proyecto realizado");

  await carousel.getByRole("button", { name: "Proyecto siguiente" }).click();
  await expect(carousel).toHaveAttribute("data-project", "jyrocam");
  await expect(carousel).toHaveAttribute("data-tone", "sky");
  await expect(carousel).toContainText("Android y Windows");
  await expect(carousel).toContainText("App Android · App de escritorio");
  await expect(carousel.getByRole("button", { name: "Mostrar JyroCam" })).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("ArrowRight");
  await expect(carousel).toHaveAttribute("data-project", "ricespace");
  await expect(carousel.locator(".project-stage")).toContainText("Concepto de interfaz");
  await page.keyboard.press("ArrowRight");
  await expect(carousel).toHaveAttribute("data-project", "lapica");
  await expect(carousel).toHaveAttribute("data-tone", "orange");
  await expect(carousel).toContainText("Descubrimiento gastronómico");
  await page.keyboard.press("ArrowLeft");
  await expect(carousel).toHaveAttribute("data-project", "ricespace");
  await carousel.getByRole("button", { name: "Mostrar AgroCamp" }).click();
  await expect(carousel).toHaveAttribute("data-project", "agrocamp");
  await expect(carousel.getByRole("status")).toContainText("Proyecto 1 de 4");
  await carousel.getByRole("link", { name: "Crear algo así" }).click();
  await expect(page).toHaveURL(/\/contacto$/);
});

test("proyectos: imágenes cargadas, marcos redondeados y diseño sin desbordamiento", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const carousel = page.getByRole("region", { name: "Portfolio de proyectos" });
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 1000 });
    for (const project of showcaseProjects) {
      await carousel.getByRole("button", { name: `Mostrar ${project.name}` }).click();
      await expect(carousel).toHaveAttribute("data-project", project.id);
      if (project.image) {
        const image = carousel.getByRole("img", { name: project.image.alt });
        await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBeTruthy();
        await expect(image).toHaveCSS("object-fit", "contain");
        await expect(image).toHaveCSS("border-radius", "12px");
        const frame = await image.boundingBox();
        expect(frame!.x).toBeGreaterThanOrEqual(0);
        expect(frame!.x + frame!.width).toBeLessThanOrEqual(width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${project.name} a ${width}px`).toBeTruthy();
      // Chromium can paint an offscreen fixed skip link inside a tall element
      // capture. Match its normally offscreen appearance without hiding focus.
      if (width === 1440 || width === 390) await page.locator("#proyectos").screenshot({
        path: `.impeccable/review/project-${project.id}-${width}.png`,
        style: ".skip-link:not(:focus-visible) { opacity: 0; }",
      });
    }
  }
});

test("proyectos: accesibilidad de las diapositivas realizadas y del concepto", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#proyectos");
  const carousel = page.getByRole("region", { name: "Portfolio de proyectos" });
  for (const project of showcaseProjects) {
    await carousel.getByRole("button", { name: `Mostrar ${project.name}` }).click();
    const result = await new AxeBuilder({ page }).include("#proyectos").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(result.violations, project.name).toEqual([]);
  }
});
