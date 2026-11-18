import { expect, test } from "@playwright/test";

test("la lluvia 3D se dibuja y se mueve detrás de la página en escritorio y móvil", async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const background = page.locator("[data-aha-card-rain]");
  const canvas = background.locator("canvas");
  await expect(background).toHaveAttribute("aria-hidden", "true");
  await expect(background).toHaveCSS("pointer-events", "none");
  await expect(canvas).toBeVisible();

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(background).toHaveCSS("height", `${height}px`);
    await expect.poll(() => canvas.evaluate(async (element: HTMLCanvasElement) => {
      const gl = element.getContext("webgl2");
      if (!gl) return false;
      const sample = () => new Promise<string>((resolve) => requestAnimationFrame(() => {
        const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
        gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let occupied = 0;
        let fingerprint = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          if (pixels[i]) { occupied++; fingerprint = (fingerprint + i + pixels[i - 1]) >>> 0; }
        }
        resolve(occupied > 1_000 ? `${occupied}:${fingerprint}` : "");
      }));
      const first = await sample();
      return Boolean(first && (await sample()) !== first);
    }), { timeout: 15_000 }).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`home-${width}.png`) });
  }

  await page.getByRole("button", { name: "Menú" }).click();
  await page.getByRole("navigation", { name: "Navegación móvil" }).getByRole("link", { name: /Contacto/ }).click();
  await expect(page).toHaveURL(/\/contacto$/);
  await expect(canvas).toBeVisible();
  await canvas.evaluate((element: HTMLCanvasElement) => element.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext());
  await expect(canvas).toHaveCount(0);
  await expect(background.locator("span")).toHaveCount(5);
});

test("con movimiento reducido, la alternativa estática no inicia WebGL", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/contacto");
  const background = page.locator("[data-aha-card-rain]");
  await expect(background.locator("canvas")).toHaveCount(0);
  await expect(background.locator("span")).toHaveCount(5);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("sin WebGL el sitio usa las cartas estáticas", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      return type.startsWith("webgl") ? null : Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto("/");
  const background = page.locator("[data-aha-card-rain]");
  await expect(background.locator("span")).toHaveCount(5);
  await expect(background.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
