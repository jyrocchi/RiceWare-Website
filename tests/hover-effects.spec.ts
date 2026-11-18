import { devices, expect, test, type Locator, type Page } from "@playwright/test";

async function moveToCharacter(page: Page, label: Locator, index: number) {
  await label.scrollIntoViewIfNeeded();
  const point = await label.evaluate((element, index) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!;
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }, index);
  await page.mouse.move(point.x, point.y);
}

function highlightedCharacter(page: Page) {
  return page.evaluate(() => Array.from(CSS.highlights.get("rw-global-hidden") ?? [], (range) => ({
    text: range.startContainer.textContent?.slice(range.startOffset, range.endOffset), index: range.startOffset,
  })));
}

test("scramble y aura: alternan color, mantienen geometría y permiten navegar", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  const aura = page.locator(".rw-cursor-aura");
  const hero = page.locator("#hero-title");
  const red = hero.locator('[data-scramble-base="red"]');
  const white = hero.locator('[data-scramble-base="white"]');
  const original = red.locator(".rw-scramble__original");
  const glyph = page.locator(".rw-global-scramble__glyph");
  const box = await hero.boundingBox();
  await expect(aura).toHaveCount(1);
  await expect(aura).toHaveCSS("pointer-events", "none");
  await moveToCharacter(page, original, 4);
  await page.clock.runFor(20);
  expect((await highlightedCharacter(page)).map(({ index }) => index)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  expect(await hero.boundingBox()).toEqual(box);
  await expect(original).toHaveText("requisitos");
  await expect(glyph).toHaveCount(9);
  await expect(glyph.first()).toHaveCSS("color", "rgb(245, 245, 245)");
  const initial = await glyph.allTextContents();
  await page.clock.runFor(80);
  expect(await glyph.allTextContents()).not.toEqual(initial);
  await page.clock.runFor(135);
  const remaining = await highlightedCharacter(page);
  expect(remaining.length).toBeGreaterThan(0);
  expect(remaining[0].index).toBeGreaterThan(0);
  await page.clock.runFor(160);
  await expect(aura).toHaveCSS("color", "rgb(245, 245, 245)");
  await expect(aura).toHaveAttribute("data-interactive", "");
  await expect(glyph).toHaveCount(0);
  expect(await highlightedCharacter(page)).toEqual([]);
  expect(await page.evaluate(() => CSS.highlights.get("rw-global-white")?.size)).toBe(9);
  await moveToCharacter(page, original, 2);
  await page.clock.runFor(20);
  expect((await highlightedCharacter(page)).map(({ index }) => index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  await expect(red).not.toHaveAttribute("data-scrambling", "");
  expect(await hero.boundingBox()).toEqual(box);

  await moveToCharacter(page, white.locator(".rw-scramble__original"), 0);
  await page.clock.runFor(20);
  expect((await highlightedCharacter(page)).map(({ text }) => text).join("")).toBe("Soluc");
  await expect(glyph.first()).toHaveCSS("color", "rgb(255, 48, 72)");
  await moveToCharacter(page, white.locator(".rw-scramble__original"), 10); // Espacio de «Soluciones web».
  await page.clock.runFor(20);
  await expect(glyph).toHaveCount(0);
  await expect.poll(() => highlightedCharacter(page)).toEqual([]);
  await page.mouse.move(1100, 200);
  await page.clock.runFor(240);
  await expect(aura).toHaveCSS("color", "rgb(255, 48, 72)");
  await expect(aura).not.toHaveAttribute("data-interactive", "");

  const contact = page.getByRole("link", { name: "Iniciar proyecto", exact: true });
  await moveToCharacter(page, contact.locator(".rw-scramble__original"), 0);
  await page.clock.runFor(20);
  expect((await highlightedCharacter(page)).map(({ text }) => text).join("")).toBe("Inici");
  await expect(glyph.first()).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(glyph.first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.clock.resume();
  await expect(contact).toHaveAccessibleName("Iniciar proyecto");
  await contact.click();
  await expect(page).toHaveURL(/\/contacto$/);
  await expect(aura).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("aura: nace bajo el puntero, las tres capas siguen a distinta velocidad y convergen", async ({ page }) => {
  await page.goto("/");
  const aura = page.locator(".rw-cursor-aura");
  await expect.poll(async () => {
    await page.locator("body").dispatchEvent("pointermove", { pointerType: "mouse", clientX: 100, clientY: 160 });
    return aura.getAttribute("data-visible");
  }).toBe("");
  const positions = await page.evaluate(async () => {
    const nodes = ["ring", "halo", "trail"].map((name) => document.querySelector(`.rw-cursor-aura__${name}`)!);
    const distance = () => nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return box.x + box.width / 2;
    });
    const start = distance();
    document.body.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: 500, clientY: 160 }));
    await new Promise(requestAnimationFrame);
    return { start, next: distance() };
  });
  expect(positions.start).toEqual([100, 100, 100]);
  const [ring, halo, trail] = positions.next;
  expect(ring).toBeLessThan(500);
  expect(ring).toBeGreaterThan(halo);
  expect(halo).toBeGreaterThan(trail);
  expect(trail).toBeGreaterThan(100);
  await expect.poll(() => page.locator(".rw-cursor-aura__trail").evaluate((node) => {
    const box = node.getBoundingClientRect();
    return box.x + box.width / 2;
  })).toBe(500);
  await page.locator("body").dispatchEvent("pointerout", { pointerType: "mouse", relatedTarget: null });
  await expect(aura).toHaveCSS("opacity", "0");
});

test("foco de teclado y cambios de preferencia restauran el texto sin quitar el feedback", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  const home = nav.getByRole("link", { name: "Inicio", exact: true });
  const label = home.locator(".rw-scramble");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(home).toBeFocused();
  await expect(label).toHaveAttribute("data-scrambling", "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(label).not.toHaveAttribute("data-scrambling", "");
  await expect(label).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(home).toHaveCSS("background-color", "rgb(207, 42, 35)");
  expect(await label.evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration))).toBeLessThan(0.001);
  await page.keyboard.press("Tab");
  await expect(home).not.toBeFocused();
  await expect(label).not.toHaveAttribute("data-scramble-active", "");
  await expect(nav.getByRole("link", { name: "Nosotros" }).locator(".rw-scramble")).toHaveAttribute("data-scramble-active", "");
  await expect(page.locator(".rw-cursor-aura")).toHaveCSS("display", "none");
});

test("un dispositivo táctil mantiene el menú operativo y sin aura ni scramble al tocar", async ({ browser }) => {
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  try {
    const page = await context.newPage();
    await page.goto("http://localhost:3100/");
    await page.getByRole("button", { name: "Menú" }).tap();
    const nav = page.getByRole("navigation", { name: "Navegación móvil" });
    await expect(nav.getByRole("link", { name: /Servicios/ })).toBeVisible();
    await expect(page.locator(".rw-cursor-aura")).toHaveCSS("display", "none");
    await expect(page.locator("[data-scrambling]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  } finally {
    await context.close();
  }
});

test("el scramble global cubre párrafos y contenido desplegado sin tocar el asistente", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const paragraph = page.locator(".hero-description");
  const text = await paragraph.textContent();
  await moveToCharacter(page, paragraph, 3);
  await expect.poll(() => highlightedCharacter(page)).toContainEqual({ text: "a", index: 3 });
  await expect(page.locator(".rw-global-scramble__glyph").first()).toBeVisible();
  await expect(paragraph).toHaveText(text!);
  await expect(page.locator(".rw-cursor-aura")).toHaveAttribute("data-interactive", "");
  await page.mouse.move(1100, 200);
  await expect(page.locator(".rw-global-scramble__glyph")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("Privacidad", { exact: true }).click();
  const detail = page.locator("#privacidad .legal-content p").first();
  await moveToCharacter(page, detail, 0);
  await expect.poll(() => page.evaluate(() => Array.from(CSS.highlights.get("rw-global-scarlet") ?? [], (range) => range.toString()))).toEqual(["E", "l", "a", "s", "i"]);
  await expect(page.locator(".rw-global-scramble__glyph")).toHaveCount(0);

  await page.goto("/contacto");
  const intro = page.locator(".contact-intro h1 span");
  await moveToCharacter(page, intro, 0);
  await expect.poll(() => page.evaluate(() => CSS.highlights.has("rw-global-white"))).toBe(true);
  const wizard = page.locator(".wizard-shell");
  await moveToCharacter(page, wizard.getByText("¿Qué tienes en mente?", { exact: true }), 1);
  await expect.poll(() => page.evaluate(() => CSS.highlights.has("rw-global-white") || CSS.highlights.has("rw-global-scarlet"))).toBe(false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await moveToCharacter(page, wizard.getByRole("button", { name: "Continuar", exact: true }), 0);
  await expect.poll(() => highlightedCharacter(page)).toEqual([]);
});
