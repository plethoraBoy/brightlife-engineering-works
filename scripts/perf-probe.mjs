/**
 * Frame-time probe for the 3D hero.
 *
 * Reads document.body.dataset.frameMs / tier / firstFrameMs written by the
 * scene's own frame probe, at desktop and mobile-emulated viewports.
 *
 * IMPORTANT: headless Chromium in this environment uses software WebGL
 * (SwiftShader). Numbers are NOT representative of RTX 3070 Ti GPU performance
 * and are reported as a software-rendering floor / emulation only.
 *
 * Usage: start the app, then `node scripts/perf-probe.mjs`.
 */
import { chromium } from "playwright";

const baseUrl = (process.env.QA_BASE_URL ?? "http://127.0.0.1:5173").replace(/\/$/, "");
const viewports = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "390x844", width: 390, height: 844 },
];

// HEADED=1 uses a real GPU-backed browser window instead of headless software WebGL.
const headed = process.env.HEADED === "1";
const browser = await chromium.launch({
  headless: !headed,
  args: headed ? ["--use-angle=d3d11", "--enable-gpu"] : [],
});
const results = { baseUrl, renderer: null, viewports: {} };

for (const vp of viewports) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  const page = await context.newPage();
  const started = Date.now();
  await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector(".stage__canvas canvas", { timeout: 60_000 }).catch(() => {});
  await page
    .waitForFunction(() => Boolean(document.body.dataset.frameMs), { timeout: 120_000 })
    .catch(() => {});
  const data = await page.evaluate(() => ({
    frameMs: document.body.dataset.frameMs ?? null,
    tier: document.body.dataset.tier ?? null,
    firstFrameMs: document.body.dataset.firstFrameMs ?? null,
    canvas: Boolean(document.querySelector(".stage__canvas canvas")),
  }));
  // Fallback measurement: count real rAF frames delivered over 5 seconds.
  const raf = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = () => {
          frames += 1;
          if (performance.now() - start >= 5000) {
            resolve({ frames, seconds: (performance.now() - start) / 1000 });
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      }),
  );
  if (!results.renderer) {
    results.renderer = await page.evaluate(() => {
      const gl = document.querySelector("canvas")?.getContext("webgl2");
      if (!gl) return "no webgl2";
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    });
  }
  // Sample the scene probe over time so adaptive-tier changes are visible.
  const series = [];
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(2000);
    series.push(await page.evaluate(() => ({
      t: Math.round(performance.now()),
      frameMs: document.body.dataset.frameMs ?? null,
      tier: document.body.dataset.tier ?? null,
    })));
  }
  results.viewports[vp.name] = {
    ...data,
    series,
    wallClockToProbeMs: Date.now() - started,
    fpsFromFrameMs: data.frameMs ? Math.round(1000 / Number(data.frameMs)) : null,
    measuredRafFps: Math.round((raf.frames / raf.seconds) * 10) / 10,
    rafFrames: raf.frames,
    rafSeconds: Math.round(raf.seconds * 10) / 10,
  };
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));



