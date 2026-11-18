import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("inicio: recursos, servicios y composición responsive", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
    await page.goto("/");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Soluciones web");
    await expect(page.getByText("Molina, Región del Maule, Chile", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    expect(await page.locator(".card-info-title h2").evaluate((element) => element.scrollWidth <= element.clientWidth), `Título de tarjeta sin recorte a ${width}px`).toBeTruthy();
    const jelly = page.locator(".hero-jellyfish");
    await expect(jelly.locator("img")).toHaveJSProperty("complete", true);
    const image = await jelly.boundingBox();
    const title = await page.locator("#hero-title").boundingBox();
    if (width >= 1280) expect(image!.x).toBeGreaterThan(title!.x + title!.width * .65);
    await page.screenshot({ path: `.impeccable/review/home-${width}.png`, fullPage: true });
    if (width === 1440) await page.screenshot({ path: ".impeccable/review/hero-desktop.png" });
  }
  await expect(page.locator(".process-steps li:nth-child(-n+3) svg.lucide-arrow-right")).toHaveCount(3);
  await page.getByRole("button", { name: /Diseño UI\/UX/ }).click();
  await expect(page.getByRole("region", { name: /Diseño UI\/UX/ })).toContainText("prototipos");
  expect(errors).toEqual([]);
});

test("hero: la tarjeta Tu idea no tiene flecha decorativa y los tres beneficios responden al hover", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const ideaCard = page.locator(".floating-info-secondary");
  await expect(ideaCard.locator(".card-top svg")).toHaveCount(0);
  const benefits = page.locator(".hero-benefits .benefit-card");
  await expect(benefits).toHaveCount(3);
  for (const benefit of await benefits.all()) {
    const initial = await benefit.boundingBox();
    await benefit.hover();
    await expect.poll(async () => (await benefit.boundingBox())!.y).toBeLessThan(initial!.y - 2);
    await expect(benefit).toHaveCSS("border-top-color", "rgb(180, 78, 63)");
  }
});

test("móvil: menú accesible, anclas y reducción de movimiento", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menú" }).click();
  await expect(page.getByRole("button", { name: "Cerrar" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menú" })).toBeFocused();
  await page.getByRole("button", { name: "Menú" }).click();
  await page.getByRole("navigation", { name: "Navegación móvil" }).getByRole("link", { name: /Servicios/ }).click();
  await expect(page.getByRole("navigation", { name: "Navegación móvil" })).toHaveCount(0);
  await expect(page).toHaveURL(/#servicios$/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await page.locator(".hero-jellyfish img").evaluate((element) => getComputedStyle(element).animationName)).toBe("none");
  await expect(page.locator(".hero-jellyfish video")).toHaveCount(0);
});

test("navegación: permanece visible arriba al bajar por la página", async ({ page }) => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.locator("#proyectos").scrollIntoViewIfNeeded();
    const header = page.locator(".site-header");
    await expect(header).toBeVisible();
    await expect.poll(() => header.evaluate((element) => Math.abs(element.getBoundingClientRect().top))).toBeLessThanOrEqual(1);
    if (width < 700) await expect(header.getByRole("button", { name: "Menú" })).toBeVisible();
    else await expect(header.getByRole("link", { name: "Inicio", exact: true })).toBeVisible();
  }
});

test("navegación: la opción activa sigue la sección visible y la ruta actual", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  const link = (name: string) => nav.getByRole("link", { name, exact: true });

  await expect(nav.getByRole("link")).toHaveText(["Inicio", "Nosotros", "Servicios", "Proyectos", "Contacto"]);
  await expect(link("Inicio")).toHaveAttribute("aria-current", "location");
  await link("Servicios").click();
  await expect(link("Servicios")).toHaveAttribute("aria-current", "location");
  await page.locator("#proyectos").scrollIntoViewIfNeeded();
  await expect(link("Proyectos")).toHaveAttribute("aria-current", "location");
  await link("Nosotros").click();
  await expect(link("Nosotros")).toHaveAttribute("aria-current", "location");
  await link("Inicio").click();
  await expect(link("Inicio")).toHaveAttribute("aria-current", "location");

  await link("Contacto").click();
  await expect(link("Contacto")).toHaveAttribute("aria-current", "page");
});

test("medusa: reproduce automáticamente el MP4 local y pausa fuera de pantalla", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const video = page.locator(".hero-jellyfish video");
  await expect(video).toHaveAttribute("src", "/assets/medusa-roja.mp4");
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("loop", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.videoWidth === 1920 && !element.paused && element.currentTime > .1)).toBeTruthy();
  await expect(page.locator(".hero-jellyfish")).toHaveAttribute("data-video-ready", "true");
  await expect(page.getByRole("button", { name: /Pausar animación de medusa/ })).toHaveCount(0);
  await expect.poll(() => page.locator(".card-jelly video").evaluate((element: HTMLVideoElement) => !element.paused)).toBeTruthy();
  await page.locator("#hero-title").evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished));
  });
  await page.screenshot({ path: ".impeccable/review/hero-video-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".hero-jellyfish").scrollIntoViewIfNeeded();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => !element.paused)).toBeTruthy();
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo(0, 0); });
  await page.screenshot({ path: ".impeccable/review/hero-video-mobile.png", fullPage: true });
  await page.locator("#proyectos").scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty("paused", true);
});

test("medusa: fotograma estático sin descargar video en movimiento reducido o error", async ({ page }) => {
  const videos: string[] = [];
  page.on("request", (request) => { if (request.url().endsWith(".mp4")) videos.push(request.url()); });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".hero-jellyfish img")).toHaveJSProperty("naturalWidth", 960);
  await expect(page.locator(".hero-jellyfish video")).toHaveCount(0);
  expect(videos).toEqual([]);
  await page.route("**/assets/medusa-roja.mp4", (route) => route.abort());
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator(".hero-jellyfish video")).toHaveCount(0);
  await expect(page.locator(".hero-jellyfish")).toHaveAttribute("data-video-ready", "false");
  await expect(page.locator(".hero-jellyfish img")).toHaveCSS("opacity", "1");
});

test("asistente: validación, persistencia, resumen editable y descarga sin envío simulado", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/contacto");
  await expect(page.locator(".wizard-progress ol li")).toHaveCount(3);
  await expect(page.getByText("Alcance", { exact: true })).toHaveCount(0);
  await page.screenshot({ path: ".impeccable/review/contact-desktop.png", fullPage: true });
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByText("Selecciona un tipo de proyecto.")).toBeVisible();
  await page.getByLabel("Aplicación web", { exact: true }).check();
  await page.getByLabel("Rubro o actividad").fill("Educación");
  await page.getByLabel("¿Qué te gustaría conseguir?").fill("Necesitamos organizar las reservas de nuestras clases en línea.");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByLabel("Pagos en línea", { exact: true })).toHaveCount(0);
  await page.getByLabel("Reservas", { exact: true }).check();
  const activeUsers = page.getByLabel(/cuántos usuarios activos/);
  await expect(activeUsers).not.toHaveAttribute("required", "");
  await activeUsers.fill("-5");
  await page.getByLabel("Sitios que te sirven de referencia").fill("no-es-url");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(activeUsers).toBeFocused();
  await expect(activeUsers).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Usa direcciones completas")).toBeVisible();
  await activeUsers.fill("25");
  await page.getByLabel("Sitios que te sirven de referencia").fill("https://example.com");
  await page.reload();
  await expect(page.getByLabel("Reservas", { exact: true })).toBeChecked();
  await expect(activeUsers).toHaveValue("25");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await activeUsers.scrollIntoViewIfNeeded();
    await expect(activeUsers).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: `.impeccable/review/contact-functions-${width}.png` });
  }
  await expect(page.getByLabel("Sitios que te sirven de referencia")).toHaveValue("https://example.com");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tu contacto" })).toBeVisible();
  await page.getByRole("button", { name: "Revisar resumen" }).click();
  await expect(page.getByText("Escribe tu nombre.")).toBeVisible();
  await expect(page.getByText("Necesitamos tu consentimiento")).toBeVisible();
  await page.getByLabel("Tu nombre", { exact: true }).fill("Persona de prueba");
  await page.getByLabel("Correo electrónico", { exact: true }).fill("prueba@example.com");
  await page.getByLabel("Acepto el tratamiento").check();
  await page.getByRole("button", { name: "Revisar resumen" }).click();
  await expect(page.getByRole("heading", { name: "Tu proyecto, en resumen." })).toBeVisible();
  await expect(page.getByText("Usuarios activos en la empresa", { exact: true })).toBeVisible();
  await expect(page.getByText("25", { exact: true })).toBeVisible();
  await expect(page.getByText("Integración de envío pendiente", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar solicitud", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Editar tu proyecto" }).click();
  await expect(page.getByLabel("Rubro o actividad")).toHaveValue("Educación");
  await page.getByLabel("Rubro o actividad").fill("Educación y formación");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Revisar resumen" }).click();
  await expect(page.getByText("Educación y formación", { exact: true })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar resumen" }).click();
  expect((await downloadPromise).suggestedFilename()).toBe("RiceWare-AI-requisitos.txt");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: ".impeccable/review/contact-summary.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".impeccable/review/contact-summary-mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("button", { name: "Borrar borrador" }).click();
  await page.getByRole("button", { name: "Confirmar eliminación" }).click();
  await expect(page.getByLabel("Rubro o actividad")).toHaveValue("");
  await page.goto("/contacto");
  await page.screenshot({ path: ".impeccable/review/contact-mobile.png", fullPage: true });
});

test("accesibilidad: inicio y contacto cumplen las reglas automáticas WCAG AA", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/contacto"]) {
      await page.goto(route);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(result.violations, `${route} @ ${width}`).toEqual([]);
    }
  }
});

test("API: validación de servidor, origen, antispam y configuración pendiente", async ({ request }) => {
  const invalid = await request.post("/api/leads", { data: {} });
  expect(invalid.status()).toBe(422);
  const crossOrigin = await request.post("/api/leads", { data: {}, headers: { Origin: "https://another.example" } });
  expect(crossOrigin.status()).toBe(403);
  const valid = { projectType: "Aplicación web", industry: "Educación", objective: "Organizar las reservas de las clases.", features: ["Reservas"], otherFeatures: "", references: "", name: "Persona de prueba", email: "prueba@example.com", company: "", phone: "", consent: true, website: "" };
  const unavailable = await request.post("/api/leads", { data: valid });
  expect(unavailable.status()).toBe(503);
  const spam = await request.post("/api/leads", { data: { ...valid, website: "bot" } });
  expect(spam.status()).toBe(422);
});
