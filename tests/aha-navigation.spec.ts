import { expect, test, type Locator, type Page } from "@playwright/test";

const assets = "/assets/aha-cards/";
const overlay = (page: Page) => page.locator("[data-aha-transition]");
const nav = (page: Page) => page.getByRole("navigation", { name: "Navegación principal" });
const link = (page: Page, name: string) => nav(page).getByRole("link", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "4g", downlink: 10 } });
    const decoded = new Set<string>();
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      decoded.add(new URL(this.src).pathname);
    };
    Object.assign(window, { ahaDecoded: decoded });
  });
});

async function expectDecoded(page: Page, file: string) {
  await page.waitForFunction((path) => (window as unknown as { ahaDecoded: Set<string> }).ahaDecoded.has(path), `${assets}${file}`, { timeout: 5_000 });
}

async function expectAnchor(page: Page, id: string) {
  await expect.poll(() => page.locator(`#${id}`).evaluate((section) => {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    return Math.abs(section.getBoundingClientRect().top - padding);
  })).toBeLessThanOrEqual(2);
}

async function pressAtCenter(page: Page, element: Locator, touch = false) {
  // A real pointer on the sticky header doesn't auto-scroll it into view like Locator.click().
  await expect(element).toBeVisible();
  const box = (await element.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function hoverHeaderLink(page: Page, name: string) {
  const box = (await link(page, name).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

test("las cinco opciones usan la carta correspondiente y revelan el destino ya posicionado en ambas rutas", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(link(page, "Inicio")).toHaveAttribute("aria-current", "location");

  for (const [name, file, url, section] of [
    ["Nosotros", "aha-transition-10-hd.webp", "/#nosotros", "nosotros"],
    ["Servicios", "aha-transition-J-hd.webp", "/#servicios", "servicios"],
    ["Proyectos", "aha-transition-K-hd.webp", "/#proyectos", "proyectos"],
    ["Inicio", "aha-transition-A-hd.webp", "/", ""],
    ["Contacto", "aha-back.png", "/contacto", ""],
    ["Servicios", "aha-transition-J-hd.webp", "/#servicios", "servicios"],
    ["Contacto", "aha-back.png", "/contacto", ""],
    ["Inicio", "aha-transition-A-hd.webp", "/", ""],
  ]) {
    const previous = await page.evaluate(() => ({ url: location.href, y: scrollY }));
    await hoverHeaderLink(page, name);
    await expectDecoded(page, file);
    await pressAtCenter(page, link(page, name));
    const image = overlay(page).locator("img");
    // Returning to a card can use the lightweight copy while the one-slot HD cache is refilled.
    const light = file.replace("-transition", "").replace("-hd", "");
    await expect(image).toHaveAttribute("src", new RegExp(`^${assets}(${file}|${light})$`));
    expect(await image.evaluate((node: HTMLImageElement) => node.naturalWidth > 0 && node.naturalHeight > 0)).toBe(true);
    expect(await page.evaluate(() => ({ url: location.href, y: scrollY }))).toEqual(previous);
    const covered = await page.evaluate(async () => {
      const cover = document.querySelector<HTMLElement>("[data-aha-cover]")!;
      await Promise.all(cover.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(cover).opacity;
    });
    expect(covered).toBe("1");
    await expect(page).toHaveURL(url);
    if (section) await expectAnchor(page, section);
    else await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(link(page, name)).toHaveAttribute("aria-current", name === "Contacto" ? "page" : "location");
    await expect(overlay(page)).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("los CTA repartidos por el sitio van a Contacto con el reverso Aha", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [area, label] of [
    [".site-header", "Iniciar proyecto"],
    ["#inicio", "Solicitar diagnóstico"],
    ["#inicio", "Hablemos"],
    [".about-section", "Definir mi proyecto"],
    ["#servicios", "Cuéntanos tu proyecto"],
    ["#proyectos", "Crear algo así"],
    [".closing-cta", "Definir mi proyecto"],
    [".site-footer", "Contacto"],
  ]) {
    await page.goto("/");
    const cta = page.locator(area).getByRole("link", { name: label, exact: true });
    await cta.hover();
    await expectDecoded(page, "aha-back.png");
    await cta.click();
    await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-back.png`);
    await expect(page).toHaveURL("/contacto");
    await expect(overlay(page)).toHaveCount(0);
  }
});

test("los enlaces de contenido y del pie animan anclas locales o desde Contacto", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [start, area, label, section, rank] of [
    ["/", "#inicio", "Explorar servicios", "servicios", "J"],
    ["/", "#inicio", "Hay más por descubrir", "nosotros", "10"],
    ["/", ".about-section", "Así trabajamos", "proceso", "J"],
    ["/contacto", ".site-footer", "Proceso", "proceso", "J"],
    ["/contacto", ".site-footer", "Servicios", "servicios", "J"],
    ["/contacto", ".site-footer", "Proyectos", "proyectos", "K"],
  ]) {
    await page.goto(start);
    const anchor = page.locator(area).getByRole("link", { name: label, exact: true });
    await anchor.hover();
    await expectDecoded(page, `aha-transition-${rank}-hd.webp`);
    await anchor.click();
    await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-transition-${rank}-hd.webp`);
    await expect(page).toHaveURL(`/#${section}`);
    await expectAnchor(page, section);
    await expect(overlay(page)).toHaveCount(0);
  }
  await page.goto("/contacto");
  await page.locator(".site-footer .brand").hover();
  await expectDecoded(page, "aha-transition-A-hd.webp");
  await page.locator(".site-footer .brand").click();
  await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-transition-A-hd.webp`);
  await expect(page).toHaveURL("/");
  await expect(overlay(page)).toHaveCount(0);
});

test("el hover prepara HD una sola vez y V2 mantiene su lanzamiento, pose y zoom", async ({ page }) => {
  // Isolate intent from the idle queue.
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  const hdRequests: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith(`${assets}aha-transition-`)) hdRequests.push(path);
  });
  await page.goto("/");
  await expect(link(page, "Inicio")).toHaveAttribute("aria-current", "location");
  await expect(page.locator("[data-aha-card-rain] canvas")).toBeVisible();
  expect(hdRequests).toEqual([]);

  await hoverHeaderLink(page, "Proyectos");
  await expectDecoded(page, "aha-transition-K-hd.webp");
  await pressAtCenter(page, link(page, "Proyectos"));
  const image = overlay(page).locator("img");
  await expect(image).toHaveAttribute("src", `${assets}aha-transition-K-hd.webp`);
  await expect(image).toHaveJSProperty("naturalWidth", 3072);
  await expect(image).toHaveJSProperty("naturalHeight", 4608);
  const result = await image.evaluate((image) => {
    const card = image.parentElement!;
    const animation = card.getAnimations()[0];
    const cover = card.parentElement!.getBoundingClientRect();
    const previousTime = animation.currentTime;
    animation.pause();
    const sample = (time: number) => {
      animation.currentTime = time;
      const transform = new DOMMatrixReadOnly(getComputedStyle(card).transform);
      const { width, height, x, y } = card.getBoundingClientRect();
      return {
        dx: transform.m41, dy: transform.m42, aligned: transform.isIdentity,
        cx: x + width / 2 - (cover.x + cover.width / 2),
        cy: y + height / 2 - (cover.y + cover.height / 2), width, height,
      };
    };
    try {
      return {
        launch: Array.from({ length: 76 }, (_, index) => sample(index * 10)),
        hold: [750, 800, 849, 850].map(sample),
        zoom: [851, 950, 1100, 1250].map(sample),
        coverEnd: animation.effect!.getTiming().duration,
      };
    } finally {
      animation.currentTime = previousTime;
      animation.play();
    }
  });

  expect(result.coverEnd).toBe(1430);
  expect(result.launch[0].dy).toBeLessThan(-300);
  expect(result.launch[0].aligned).toBe(false);
  for (const [index, frame] of result.launch.entries()) {
    expect(frame.dy).toBeLessThanOrEqual(.01);
    if (index === 0) continue;
    const previous = result.launch[index - 1];
    expect(frame.dy).toBeGreaterThanOrEqual(previous.dy - .01);
    expect(Math.abs(frame.dx)).toBeLessThanOrEqual(Math.abs(previous.dx) + .01);
  }
  for (const frame of result.hold) {
    expect(frame).toEqual(result.hold[0]);
    expect(frame.aligned).toBe(true);
    expect(Math.abs(frame.cx)).toBeLessThanOrEqual(.5);
    expect(Math.abs(frame.cy)).toBeLessThanOrEqual(.5);
  }
  expect(result.zoom[0].width - result.hold[0].width).toBeLessThan(.1);
  for (const [index, frame] of result.zoom.entries()) {
    expect(Math.abs(frame.cx)).toBeLessThanOrEqual(.5);
    expect(Math.abs(frame.cy)).toBeLessThanOrEqual(.5);
    expect(frame.width / frame.height).toBeCloseTo(2 / 3, 2);
    if (index > 0) expect(frame.width).toBeGreaterThan(result.zoom[index - 1].width);
  }
  await expect(page).toHaveURL("/#proyectos");
  await expect(overlay(page)).toHaveCount(0);
  expect(hdRequests).toEqual([`${assets}aha-transition-K-hd.webp`]);
});

test("mantiene la cobertura escarlata hasta que Contacto termina de cargar", async ({ page }) => {
  let release!: () => void;
  const responseGate = new Promise<void>((resolve) => { release = resolve; });
  await page.route((url) => url.pathname === "/contacto", async (route) => {
    await responseGate;
    await route.continue();
  });

  try {
    await page.goto("/");
    await hoverHeaderLink(page, "Contacto");
    await expectDecoded(page, "aha-back.png");
    await link(page, "Contacto").click();
    const cover = overlay(page).locator("[data-aha-cover]");
    await expect(cover).toHaveCSS("opacity", "1");
    await expect(page.locator("main.contact-page")).toHaveCount(0);
    // Keep the destination blocked beyond the 220 ms reveal window.
    await page.waitForTimeout(350);
    await expect(overlay(page)).toHaveCSS("opacity", "1");
    release();
    await expect(page.locator("main.contact-page")).toBeVisible();
    await expect(overlay(page)).toHaveCount(0);
  } finally {
    release();
  }
});

test("ignora clics consecutivos y conserva Atrás, Adelante y los enlaces directos", async ({ page }) => {
  await page.goto("/#nosotros");
  await expectAnchor(page, "nosotros");
  await expect(link(page, "Nosotros")).toHaveAttribute("aria-current", "location");
  await pressAtCenter(page, link(page, "Nosotros"));
  await expect(overlay(page)).toHaveCount(0);

  await hoverHeaderLink(page, "Servicios");
  await expectDecoded(page, "aha-transition-J-hd.webp");
  await nav(page).evaluate((element) => {
    for (const href of ["/#servicios", "/#proyectos", "/contacto"]) {
      element.querySelector(`[href="${href}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    }
  });
  await expect(overlay(page)).toHaveCount(1);
  await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-transition-J-hd.webp`);
  await expect(page).toHaveURL("/#servicios");
  await expect(overlay(page)).toHaveCount(0);

  await pressAtCenter(page, link(page, "Contacto"));
  await expect(page).toHaveURL("/contacto");
  await expect(overlay(page)).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL("/#servicios");
  await expectAnchor(page, "servicios");
  await page.goBack();
  await expect(page).toHaveURL("/#nosotros");
  await expectAnchor(page, "nosotros");
  await page.goForward();
  await expect(page).toHaveURL("/#servicios");
  await expectAnchor(page, "servicios");
  await page.goForward();
  await expect(page).toHaveURL("/contacto");
  await expect(page.locator("main.contact-page")).toBeVisible();
  await expect(overlay(page)).toHaveCount(0);
  await page.goto("/contacto");
  await expect(link(page, "Contacto")).toHaveAttribute("aria-current", "page");
});

test.describe("navegación táctil", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("usa la carta en móvil y aterriza debajo del header", async ({ page }) => {
    const hdRequests: string[] = [];
    page.on("request", (request) => { if (request.url().includes("-hd.webp")) hdRequests.push(request.url()); });
    await page.goto("/contacto");
    await pressAtCenter(page, page.getByRole("button", { name: "Menú" }), true);
    await pressAtCenter(page, page.getByRole("navigation", { name: "Navegación móvil" }).getByRole("link", { name: /Servicios/ }), true);
    await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-J.webp`);
    await expect(page).toHaveURL("/#servicios");
    await expectAnchor(page, "servicios");
    await expect(overlay(page)).toHaveCount(0);
    await expect(page.locator("#servicios")).toBeFocused();
    const toggle = page.getByRole("button", { name: "Menú" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await pressAtCenter(page, toggle, true);
    await expect(page.getByRole("navigation", { name: "Navegación móvil" }).getByRole("link", { name: /Servicios/ })).toHaveAttribute("aria-current", "location");
    expect(hdRequests).toEqual([]);
  });
});

test("navega directamente con movimiento reducido, teclado o ambas cartas no disponibles", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((records) => {
      if (records.some((record) => Array.from(record.addedNodes).some((node) =>
        node instanceof HTMLElement && node.hasAttribute("data-aha-transition")))) document.documentElement.dataset.ahaRan = "true";
    }).observe(document, { subtree: true, childList: true });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const hdRequests: string[] = [];
  await page.route(`**${assets}aha-transition-*-hd.webp`, (route) => {
    hdRequests.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.route(`**${assets}aha-K.webp`, (route) => route.abort());
  await page.goto("/");
  await link(page, "Nosotros").click();
  await expect(page).toHaveURL("/#nosotros");
  await expectAnchor(page, "nosotros");
  expect(hdRequests).toEqual([]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await link(page, "Servicios").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/#servicios");
  await expect(page.locator("#servicios")).toBeFocused();
  await link(page, "Proyectos").click();
  await expect(page).toHaveURL("/#proyectos");
  await expectAnchor(page, "proyectos");
  await expect(page.locator("html")).not.toHaveAttribute("data-aha-ran");
});

test("usa una carta ligera lista cuando la HD sigue bloqueada", async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let requests = 0;
  await page.route(`**${assets}aha-transition-K-hd.webp`, async (route) => {
    requests++;
    await gate;
    await route.abort();
  });
  try {
    await page.goto("/");
    await link(page, "Proyectos").hover();
    await expect.poll(() => requests).toBe(1);
    await expectDecoded(page, "aha-K.webp");
    await pressAtCenter(page, link(page, "Proyectos"));
    await expect(overlay(page).locator("img")).toHaveAttribute("src", `${assets}aha-K.webp`);
    await expect(page).toHaveURL("/#proyectos");
    expect(requests).toBe(1);
  } finally { release(); }
});

test("un clic en frío no espera a que llegue ninguna de las cartas", async ({ page }) => {
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/aha-(transition-)?K(-hd)?\.webp$/, async (route) => {
    await gate;
    await route.abort();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => Object.keys(document.querySelector(".site-header a") ?? {}).some((key) => key.startsWith("__reactProps$")));
    await pressAtCenter(page, link(page, "Proyectos"));
    await expect(page).toHaveURL("/#proyectos", { timeout: 900 });
    await expect(overlay(page)).toHaveCount(0);
  } finally { release(); }
});

test("el warmup empieza en inactividad, prepara Contacto y no decodifica todas las HD", async ({ page }) => {
  const hd = `${assets}aha-transition-J-hd.webp`;
  // Delay idle callbacks, without blocking the initial render or pointer intent.
  await page.addInitScript(() => {
    const idle = window.requestIdleCallback.bind(window);
    const held: (() => void)[] = [];
    window.requestIdleCallback = (callback, options) => { held.push(() => idle(callback, options)); return 0; };
    Object.assign(window, { runAhaIdle: () => {
      window.requestIdleCallback = idle;
      held.splice(0).forEach((run) => run());
    } });
  });
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  await expect(page.locator("#inicio")).toBeVisible();
  expect(requests.some((url) => url.includes("-hd.webp") || new URL(url).pathname === "/contacto")).toBe(false);
  await page.evaluate(() => (window as unknown as { runAhaIdle: () => void }).runAhaIdle());
  await expectDecoded(page, "aha-back.png");
  await expect.poll(() => requests.some((url) => new URL(url).pathname === "/contacto")).toBe(true);
  await expect.poll(() => requests.filter((url) => url.includes("-hd.webp")).length).toBe(4);
  expect(await page.evaluate(() => [...(window as unknown as { ahaDecoded: Set<string> }).ahaDecoded].filter((path) => path.endsWith("-hd.webp")))).toEqual([hd]);
  const cached = await page.request.head(hd);
  expect(cached.headers()["cache-control"]).toBe("public, max-age=3600");
});
