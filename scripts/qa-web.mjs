/**
 * Browser QA for the Brightlife site.
 *
 * - Captures screenshots for every route at the required viewports.
 * - Checks console/page errors, failed requests, horizontal overflow and titles.
 * - Runs axe-core accessibility checks per route.
 * - Exercises the 3D hero controls and the contact form.
 *
 * Usage: start the app (`npm run dev` or `npm start`), then `npm run qa:web`.
 * Env: QA_BASE_URL (default http://127.0.0.1:5173), QA_SCREENSHOT_DIR,
 *      PLAYWRIGHT_CHANNEL.
 */
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = (process.env.QA_BASE_URL ?? "http://127.0.0.1:5173").replace(/\/$/, "");
const screenshotDir = process.env.QA_SCREENSHOT_DIR
  ? path.resolve(process.env.QA_SCREENSHOT_DIR)
  : path.join(root, "docs", "qa", "screenshots");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("Playwright is not installed. Run: npm install");
  console.error("Then install a browser with: npx playwright install chromium");
  process.exit(2);
}

const routes = [
  "/about",
  "/projects",
  "/services",
  "/electrical",
  "/security",
  "/network",
  "/fire",
  "/automation",
  "/mep",
  "/contact",
  // Home last: the software-WebGL 3D scene is the heaviest page and can
  // degrade the browser's screenshot pipeline for pages captured after it.
  "/",
];

const viewports = [
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
  { name: "360x800", width: 360, height: 800 },
];

await mkdir(screenshotDir, { recursive: true });

const launchOptions = { headless: true };
if (process.env.PLAYWRIGHT_CHANNEL) launchOptions.channel = process.env.PLAYWRIGHT_CHANNEL;
const browser = await chromium.launch(launchOptions);

const failures = [];
const warnings = [];
const results = { routes: {}, viewports: {}, axe: {}, interactions: {}, contactForm: {} };
const axeSource = await readFile(path.join(root, "node_modules", "axe-core", "axe.min.js"), "utf8");

function routeSlug(route) {
  return route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "-");
}

async function runAxe(page, label) {
  // Freeze transitions/animations and force scroll-reveals visible so axe sees
  // final colors, not mid-transition opacity values (avoids flaky contrast hits).
  await page.addStyleTag({
    content:
      "*,*::before,*::after{transition:none !important;animation:none !important} .reveal{opacity:1 !important;transform:none !important}",
  });
  await page.evaluate((source) => {
    if (!window.axe) window.eval(source);
  }, axeSource);
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, { resultTypes: ["violations"] });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact ?? "unknown",
      help: violation.help,
      nodes: violation.nodes?.length ?? 0,
      targets: violation.nodes?.slice(0, 5).map((node) => node.target?.join(" ") ?? "?"),
    }));
  });
  results.axe[label] = violations;
  for (const violation of violations) {
    const line = `axe ${violation.impact}: ${violation.id} (${violation.nodes} node(s)) - ${violation.help}`;
    if (violation.impact === "serious" || violation.impact === "critical") failures.push([label, line]);
    else warnings.push([label, line]);
  }
  return violations;
}

function attachErrorCollectors(page) {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text().slice(0, 240)}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${String(error).slice(0, 240)}`));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });
  return errors;
}

try {
  // ----------------------------------------------------------------------- //
  // 1. Route x viewport screenshots + structural checks
  // ----------------------------------------------------------------------- //
  for (const viewport of viewports) {
    // Fresh browser per viewport: long WebGL/software-rendering sessions can
    // poison the screenshot pipeline of a shared browser process.
    const viewportBrowser = await chromium.launch(launchOptions);
    for (const route of routes) {
      const context = await viewportBrowser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        isMobile: viewport.width < 500,
        hasTouch: viewport.width < 500,
      });
      const page = await context.newPage();
      const label = `${route} @ ${viewport.name}`;
      const errors = attachErrorCollectors(page);
      const outDir = path.join(screenshotDir, routeSlug(route));
      await mkdir(outDir, { recursive: true });

      try {
        const response = await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
        if (!response?.ok()) failures.push([label, `unexpected status ${response?.status()}`]);
        // Settle: allow 3D/assets to load, capped so slow software WebGL does not stall QA.
        if (route === "/") {
          await page
            .waitForSelector(".stage__canvas canvas", { timeout: 25_000 })
            .catch(() => warnings.push([label, "3D canvas did not appear within 25s (poster may be shown)"]));
          await page.waitForTimeout(2_500);
        } else {
          await page.waitForTimeout(600);
        }

        const metrics = await page.evaluate(() => ({
          title: document.title,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          h1: document.querySelector("h1")?.textContent?.trim().slice(0, 120) ?? null,
          main: Boolean(document.querySelector("main")),
        }));
        results.routes[`${route} ${viewport.name}`] = metrics;
        if (!metrics.title) failures.push([label, "missing document title"]);
        if (!metrics.main) failures.push([label, "missing <main> landmark"]);
        if (metrics.overflowX > 1) failures.push([label, `horizontal overflow: ${metrics.overflowX}px`]);

        // Force scroll-reveal content visible so full-page captures show the designed page.
        await page.addStyleTag({
          content:
            "*,*::before,*::after{transition:none !important;animation:none !important} .reveal{opacity:1 !important;transform:none !important}",
        });
        const screenshotPath = path.join(outDir, `${viewport.name}.png`);
        // Full page for content routes (guarded against Chromium's tall-page
        // capture limit); viewport only for the fixed 3D stage.
        const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
        const fullPage = route !== "/" && pageHeight <= 8000;
        try {
          await page.screenshot({ path: screenshotPath, fullPage, animations: "disabled", timeout: 90_000 });
        } catch (error) {
          warnings.push([label, `screenshot failed (${String(error).slice(0, 120)}); retrying viewport capture`]);
          await page.screenshot({ path: screenshotPath, fullPage: false, timeout: 90_000 });
        }
        results.viewports[`${route} ${viewport.name}`] = path.relative(root, screenshotPath);
      } catch (error) {
        failures.push([label, `qa threw: ${String(error).slice(0, 300)}`]);
      }
      if (errors.length) failures.push([label, ...errors.slice(0, 6)]);
      await context.close();
    }
    await viewportBrowser.close();
  }

  // ----------------------------------------------------------------------- //
  // 2. Accessibility: axe on every route at desktop
  // ----------------------------------------------------------------------- //
  for (const route of routes) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    try {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(route === "/" ? 6_000 : 600);
      await runAxe(page, route);
    } catch (error) {
      failures.push([`axe ${route}`, `threw: ${String(error).slice(0, 240)}`]);
    }
    await context.close();
  }

  // ----------------------------------------------------------------------- //
  // 3. Hero 3D controls (desktop)
  // ----------------------------------------------------------------------- //
  {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 700 },
      reducedMotion: "reduce",
    });
    // This block verifies hero control STATE LOGIC. Under CI software WebGL the
    // 3D loop can starve the main thread for minutes and time out even queued
    // evaluations, so heavy 3D assets are blocked here. Canvas/3D loading is
    // covered by the screenshot phase, which renders the real scene.
    await context.route("**/*", (route) => {
      const url = route.request().url();
      if (/\.(glb|gltf|hdr|ktx2?|bin)(\?|$)/i.test(url)) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    const label = "hero controls";
    const errors = attachErrorCollectors(page);
    try {
      await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      // Wait for hydrated hero controls rather than a fixed sleep.
      await page.waitForSelector(".hero__system[aria-pressed]", { timeout: 45_000 });
      await page.waitForTimeout(1_500);
      const canvasReady = await page.evaluate(() => Boolean(document.querySelector(".stage__canvas canvas")));
      results.interactions.canvasPresent = canvasReady;

      const systemTitles = {
        Electrical: "Electrical",
        Security: "Security & Surveillance",
        Network: "Network Infrastructure",
        Automation: "Smart Automation",
        MEP: "MEP Engineering",
      };
      let systemsOk = 0;
      for (const [buttonText, expectedTitle] of Object.entries(systemTitles)) {
        await page.locator(".hero__system", { hasText: buttonText }).first().evaluate((el) => el.click(), undefined, { timeout: 60_000 });
        await page.waitForTimeout(2_500);
        const title = (await page.locator(".hero__readout-title").innerText()).trim();
        if (title === expectedTitle) systemsOk += 1;
        else failures.push([label, `system ${buttonText}: expected "${expectedTitle}", got "${title}"`]);
      }
      results.interactions.systemsSelected = `${systemsOk}/${Object.keys(systemTitles).length}`;

      await page.locator(".hero__system", { hasText: "Fire" }).first().evaluate((el) => el.click(), undefined, { timeout: 60_000 });
      await page.waitForTimeout(1_000);
      results.interactions.fireSelected =
        (await page.locator(".hero__readout-title").innerText()).trim() === "Fire & Safety";

      await page.locator(".hero__level", { hasText: "02" }).evaluate((el) => el.click(), undefined, { timeout: 60_000 });
      await page.waitForTimeout(800);
      results.interactions.floor02Pressed =
        (await page.locator(".hero__level", { hasText: "02" }).getAttribute("aria-pressed")) === "true";

      await page.locator("#building-mode").evaluate((el) => {
        el.value = "xray";
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }, undefined, { timeout: 60_000 });
      await page.waitForTimeout(1_500);
      results.interactions.modeXray = (await page.locator("#building-mode").inputValue()) === "xray";
      await page.locator("#building-mode").evaluate((el) => {
        el.value = "complete";
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }, undefined, { timeout: 60_000 });
      await page.waitForTimeout(1_000);

      await page.locator(".hero__mode-row .hero__button", { hasText: "Evening" }).evaluate((el) => el.click(), undefined, { timeout: 60_000 });
      await page.waitForTimeout(600);
      results.interactions.eveningOn =
        (await page.locator(".hero__mode-row .hero__button", { hasText: "Day" }).getAttribute("aria-pressed")) === "true";
      await page.locator(".hero__mode-row .hero__button", { hasText: "Day" }).evaluate((el) => el.click(), undefined, { timeout: 60_000 });
      await page.waitForTimeout(600);

      await page.locator(".hero__buttons .hero__button", { hasText: "Reset view" }).evaluate((el) => el.click(), undefined, { timeout: 60_000 });
      await page.waitForTimeout(1_200);
      results.interactions.resetToIdle = (await page.locator(".hero__readout").innerText())
        .toLowerCase()
        .includes("interactive model");

      for (const [key, value] of Object.entries(results.interactions)) {
        if (key === "systemsSelected") {
          if (!value.startsWith("5/5")) failures.push([label, `systemsSelected: ${value}`]);
        } else if (value !== true) {
          warnings.push([label, `${key}: ${value}`]);
        }
      }
    } catch (error) {
      failures.push([label, `threw: ${String(error).slice(0, 300)}`]);
    }
    // The blocked 3D assets above intentionally produce fetch errors here;
    // real console-error checks run for every route/viewport in the screenshot phase.
    const relevantErrors = errors.filter(
      (entry) => !/net::ERR_FAILED|Failed to fetch|Failed to load resource/.test(entry),
    );
    if (relevantErrors.length) failures.push([label, ...relevantErrors.slice(0, 6)]);
    await context.close();
  }

  // ----------------------------------------------------------------------- //
  // 4. Contact form: validation + submitted state
  // ----------------------------------------------------------------------- //
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const label = "/contact form";
    const errors = attachErrorCollectors(page);
    try {
      await page.goto(`${baseUrl}/contact`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(1_200);
      await page.locator(".contact-submit").click();
      await page.waitForTimeout(800);
      const nameError = await page.locator("#contact-name-error").innerText().catch(() => "");
      results.contactForm.validationShown = nameError.includes("Please enter your name");
      await page.fill("#contact-name", "QA Tester");
      await page.fill("#contact-phone", "+91 90000 00000");
      await page.fill("#contact-email", "qa@example.com");
      await page.selectOption("#contact-project-type", { index: 1 });
      await page.selectOption("#contact-service", { index: 1 });
      await page.fill("#contact-location", "Kolathur");
      await page.fill("#contact-message", "QA verification of the contact form handoff.");
      await page.locator(".contact-submit").click();
      await page.waitForTimeout(1_500);
      results.contactForm.submittedShown = await page.locator(".contact-status").isVisible().catch(() => false);
      if (!results.contactForm.validationShown) failures.push([label, "empty submit did not show name validation"]);
      if (!results.contactForm.submittedShown) failures.push([label, "valid submit did not show submitted status"]);
    } catch (error) {
      failures.push([label, `threw: ${String(error).slice(0, 300)}`]);
    }
    if (errors.length) failures.push([label, ...errors.slice(0, 6)]);
    await context.close();
  }

  // ----------------------------------------------------------------------- //
  // 5. Internal link check from nav + footer at desktop
  // ----------------------------------------------------------------------- //
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const label = "internal links";
    try {
      await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.waitForTimeout(1_000);
      const hrefs = await page.evaluate(() =>
        Array.from(document.querySelectorAll("header a[href], footer a[href]"))
          .map((a) => a.getAttribute("href"))
          .filter((h) => h && h.startsWith("/") && !h.startsWith("//")),
      );
      const unique = [...new Set(hrefs)];
      results.internalLinks = {};
      for (const href of unique) {
        const response = await page.request.get(`${baseUrl}${href.split("#")[0]}`);
        results.internalLinks[href] = response.status();
        if (!response.ok()) failures.push([label, `${href} -> ${response.status()}`]);
      }
    } catch (error) {
      failures.push([label, `threw: ${String(error).slice(0, 300)}`]);
    }
    await context.close();
  }
} finally {
  await browser.close();
}

results.failures = failures;
results.warnings = warnings;
console.log(JSON.stringify(results, null, 2));
if (failures.length > 0) {
  console.error(`Web QA failed with ${failures.length} failure group(s).`);
  process.exit(1);
}
console.log("Web QA passed.");









