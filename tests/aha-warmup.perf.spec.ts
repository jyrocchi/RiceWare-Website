import { test, type Page } from "@playwright/test";

async function instrument(page: Page) {
  await page.addInitScript(() => {
    let lcp = 0;
    let click = 0;
    let destinationAt = 0;
    let firstFrame: number | null = null;
    let card: string | null = null;
    const longTasks: number[] = [];
    const interactions: number[] = [];
    const decodes: { file: string; ms: number }[] = [];
    const observe = (type: string, handle: (entry: PerformanceEntry) => void) => {
      new PerformanceObserver((list) => list.getEntries().forEach(handle))
        .observe({ type, buffered: true, ...{ durationThreshold: 16 } });
    };
    observe("largest-contentful-paint", (entry) => { lcp = entry.startTime; });
    observe("longtask", (entry) => longTasks.push(entry.duration));
    observe("event", (entry) => {
      if ("interactionId" in entry && entry.interactionId) interactions.push(entry.duration);
    });

    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      const file = this.src.split("/").pop()!;
      if (!this.src.includes("/assets/aha-cards/")) return decode.call(this);
      const start = performance.now();
      try { await decode.call(this); }
      finally { decodes.push({ file, ms: Math.round(performance.now() - start) }); }
    };
    addEventListener("click", (event) => {
      if ((event.target as Element).closest(".site-header a")) click = event.timeStamp;
    }, true);
    (window as Window & { navigation?: EventTarget }).navigation?.addEventListener("currententrychange", () => {
      if (click && !destinationAt) destinationAt = performance.now();
    });
    new MutationObserver(() => {
      if (!click || card) return;
      const image = document.querySelector<HTMLImageElement>("[data-aha-transition] img");
      if (!image) return;
      card = image.src.split("/").pop()!;
      // The first rendering opportunity after mounting the WAAPI overlay (not a GPU paint timestamp).
      requestAnimationFrame(() => { firstFrame = Math.round(performance.now() - click); });
    }).observe(document, { childList: true, subtree: true });

    Object.assign(window, { ahaPerformance: () => ({
      lcp: lcp ? Math.round(lcp) : null, firstFrame, card,
      clickToURL: click && destinationAt ? Math.round(destinationAt - click) : null,
      maxInteraction: interactions.length ? Math.max(...interactions) : null,
      longTasks, decodes,
      jsHeapMiB: Math.round(((performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 2 ** 20),
      images: (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
        .filter(({ name }) => name.includes("/assets/aha-cards/"))
        .map(({ name, duration, responseStart, responseEnd, transferSize }) => ({
          file: name.split("/").pop(), ms: Math.round(duration),
          download: Math.round(responseEnd - responseStart), transferSize,
        })),
    }) });
  });
}

test("benchmark Aha en producción local", async ({ browser }) => {
  test.skip(!process.env.AHA_BENCHMARK, "Ejecutar con AHA_BENCHMARK=1");
  test.setTimeout(120_000);
  for (const [name, start, label, slow, mobile] of [
    ["servicios", "/", "Servicios", false, false],
    ["proyectos", "/", "Proyectos", false, false],
    ["contacto", "/", "Contacto", false, false],
    ["desde-contacto", "/contacto", "Servicios", false, false],
    ["proyectos-lento", "/", "Proyectos", true, false],
    ["servicios-móvil", "/", "Servicios", true, true],
  ] as const) {
    const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {});
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    await instrument(page);
    if (slow) {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8 });
      if (mobile) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    for (const visit of name === "servicios" ? ["fría", "repetida"] : ["fría"]) {
      await page.goto(`http://localhost:3100${start}`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => Object.keys(document.querySelector(".site-header a") ?? {}).some((key) => key.startsWith("__reactProps$")));
      if (mobile) await page.getByRole("button", { name: "Menú" }).tap();
      const nav = page.getByRole("navigation", { name: mobile ? "Navegación móvil" : "Navegación principal" });
      const box = (await nav.getByRole("link", { name: mobile ? new RegExp(label) : label, exact: !mobile }).boundingBox())!;
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (mobile) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
      await page.waitForURL(label === "Contacto" ? "**/contacto" : `**/#${label.toLowerCase()}`, { waitUntil: "commit" });
      await page.locator("[data-aha-transition]").waitFor({ state: "detached" });
      // Give asynchronous performance observers time to deliver entries.
      await page.waitForTimeout(300);
      console.log(JSON.stringify({ name, visit, ...await page.evaluate(() => (window as unknown as { ahaPerformance: () => object }).ahaPerformance()) }));
    }
    await context.close();
  }
  for (const mobile of [false, true]) {
    const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {});
    const page = await context.newPage();
    await instrument(page);
    for (const visit of ["fría", "repetida"]) {
      await page.goto("http://localhost:3100/");
      await page.waitForTimeout(2_500);
      console.log(JSON.stringify({ name: mobile ? "render-móvil" : "render-desktop", visit, ...await page.evaluate(() => (window as unknown as { ahaPerformance: () => object }).ahaPerformance()) }));
    }
    await context.close();
  }
});
