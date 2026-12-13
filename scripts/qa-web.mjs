import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseUrl = (process.env.QA_BASE_URL ?? "http://localhost:5173").replace(/\/$/, "");
const screenshotDir = process.env.QA_SCREENSHOT_DIR
  ? path.resolve(process.env.QA_SCREENSHOT_DIR)
  : path.join(root, "docs", "screenshots");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("Playwright is not installed. Run: npm install");
  console.error("Then install a browser with: npx playwright install chromium");
  process.exit(2);
}

await mkdir(screenshotDir, { recursive: true });

const launchOptions = { headless: true };
if (process.env.PLAYWRIGHT_CHANNEL) launchOptions.channel = process.env.PLAYWRIGHT_CHANNEL;
const browser = await chromium.launch(launchOptions);

const failures = [];
const results = {};
const axeSource = await readFile(path.join(root, "node_modules", "axe-core", "axe.min.js"), "utf8");

async function runAxe(page, label) {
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
    }));
  });
  results.axe ??= {};
  results.axe[label] = violations;
  for (const violation of violations) {
    if (violation.impact === "serious" || violation.impact === "critical") {
      failures.push([label, `axe ${violation.impact}: ${violation.id} (${violation.nodes} node(s)) — ${violation.help}`]);
    }
  }
  return violations;
}

async function collectPage(context, name) {
  const page = await context.newPage();
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text().slice(0, 240)}`);
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${String(error).slice(0, 240)}`));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`);
  });
  return { page, errors, name };
}

try {
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const desktopPage = await collectPage(desktop, "desktop");
  await desktopPage.page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 60_000 });
  await desktopPage.page.waitForTimeout(10_000);
  results.desktop = await desktopPage.page.evaluate(() => ({
    frameMs: document.body.dataset.frameMs ?? null,
    tier: document.body.dataset.tier ?? null,
    firstFrameMs: document.body.dataset.firstFrameMs ?? null,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
  }));
  const stage = desktopPage.page.locator(".stage__canvas");
  if (await stage.count()) {
    await stage.screenshot({ path: path.join(screenshotDir, "qa-hero-1440.png") });
  }
  if (desktopPage.errors.length) failures.push(["desktop", ...desktopPage.errors]);
  await runAxe(desktopPage.page, "desktop /");

  // Functional control checks: every visible hero control must do something observable.
  const interactions = {};
  try {
    const page = desktopPage.page;
    const systemTitles = {
      Electrical: "Electrical",
      Security: "Security & Surveillance",
      Network: "Network Infrastructure",
      Automation: "Smart Automation",
      MEP: "MEP Engineering",
    };
    let systemsOk = 0;
    for (const [buttonText, expectedTitle] of Object.entries(systemTitles)) {
      await page.locator(".hero__system", { hasText: buttonText }).first().click();
      await page.waitForTimeout(1500);
      const title = await page.locator(".hero__readout-title").innerText();
      if (title.trim() === expectedTitle) systemsOk += 1;
      else failures.push(["desktop", `system ${buttonText}: expected readout "${expectedTitle}", got "${title.trim()}"`]);
    }
    interactions.systemsSelected = `${systemsOk}/${Object.keys(systemTitles).length}`;

    await page.locator(".hero__system", { hasText: "Fire" }).first().click();
    await page.waitForTimeout(1500);
    const fireTitle = await page.locator(".hero__readout-title").innerText();
    interactions.fireSelected = fireTitle.trim() === "Fire & Safety";

    await page.locator(".hero__level", { hasText: "02" }).click();
    await page.waitForTimeout(1200);
    interactions.floor02Pressed =
      (await page.locator(".hero__level", { hasText: "02" }).getAttribute("aria-pressed")) === "true";

    await page.selectOption("#building-mode", "xray");
    await page.waitForTimeout(1200);
    interactions.modeXray = (await page.locator("#building-mode").inputValue()) === "xray";
    await page.selectOption("#building-mode", "complete");
    await page.waitForTimeout(800);

    await page.locator(".hero__mode-row .hero__button", { hasText: "Evening" }).click();
    await page.waitForTimeout(800);
    interactions.eveningOn =
      (await page.locator(".hero__mode-row .hero__button", { hasText: "Day" }).getAttribute("aria-pressed")) === "true";
    await page.locator(".hero__mode-row .hero__button", { hasText: "Day" }).click();
    await page.waitForTimeout(800);

    await page.locator(".hero__buttons .hero__button", { hasText: "Reset view" }).click();
    await page.waitForTimeout(1500);
    const readoutAfterReset = await page.locator(".hero__readout").innerText();
    interactions.resetToIdle = readoutAfterReset.toLowerCase().includes("interactive model");

    results.interactions = interactions;
    for (const [key, value] of Object.entries(interactions)) {
      const ok = typeof value === "string" ? value.startsWith("5/5") || value === "6/6" : value === true;
      if (!ok) failures.push(["desktop", `interaction ${key} failed: ${value}`]);
    }
  } catch (error) {
    failures.push(["desktop", `interaction checks threw: ${String(error).slice(0, 240)}`]);
  }
  await desktop.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mobilePage = await collectPage(mobile, "mobile");
  await mobilePage.page.goto(`${baseUrl}/`, { waitUntil: "networkidle", timeout: 60_000 });
  await mobilePage.page.waitForTimeout(8_000);
  results.mobile = await mobilePage.page.evaluate(() => ({
    frameMs: document.body.dataset.frameMs ?? null,
    tier: document.body.dataset.tier ?? null,
    firstFrameMs: document.body.dataset.firstFrameMs ?? null,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
  }));
  const mobileStage = mobilePage.page.locator(".stage__canvas");
  if (await mobileStage.count()) {
    await mobileStage.screenshot({ path: path.join(screenshotDir, "qa-hero-390.png") });
  }
  if (mobilePage.errors.length) failures.push(["mobile", ...mobilePage.errors]);
  await mobile.close();

  for (const route of ["/contact", "/electrical", "/services"]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const routePage = await collectPage(context, route);
    const response = await routePage.page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await routePage.page.waitForTimeout(1_500);
    results[route] = { status: response?.status() ?? null, title: await routePage.page.title() };
    if (!response?.ok()) failures.push([route, `unexpected status ${response?.status()}`]);
    if (routePage.errors.length) failures.push([route, ...routePage.errors]);
    await runAxe(routePage.page, route);
    await context.close();
  }

  // Contact form: validation messages, then successful mailto handoff state.
  const contactContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const contactPage = await collectPage(contactContext, "/contact form");
  await contactPage.page.goto(`${baseUrl}/contact`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await contactPage.page.waitForTimeout(1_500);
  await contactPage.page.locator(".contact-submit").click();
  await contactPage.page.waitForTimeout(800);
  const nameError = await contactPage.page.locator("#contact-name-error").innerText().catch(() => "");
  const validationShown = nameError.includes("Please enter your name");
  await contactPage.page.fill("#contact-name", "QA Tester");
  await contactPage.page.fill("#contact-phone", "+91 90000 00000");
  await contactPage.page.fill("#contact-email", "qa@example.com");
  await contactPage.page.selectOption("#contact-project-type", { index: 1 });
  await contactPage.page.selectOption("#contact-service", { index: 1 });
  await contactPage.page.fill("#contact-location", "Kolathur");
  await contactPage.page.fill("#contact-message", "QA verification of the contact form handoff.");
  await contactPage.page.locator(".contact-submit").click();
  await contactPage.page.waitForTimeout(1_500);
  const submittedShown = await contactPage.page.locator(".contact-status").isVisible().catch(() => false);
  results.contactForm = { validationShown, submittedShown };
  if (!validationShown) failures.push(["/contact form", "empty submit did not show name validation"]);
  if (!submittedShown) failures.push(["/contact form", "valid submit did not show submitted status"]);
  if (contactPage.errors.length) failures.push(["/contact form", ...contactPage.errors]);
  await contactContext.close();
} finally {
  await browser.close();
}

console.log(JSON.stringify({ baseUrl, results, failures }, null, 2));
if (failures.length > 0) process.exit(1);
console.log("Web QA passed.");
