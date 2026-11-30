const { chromium, devices } = require("playwright");

async function runModeTest(page, mode) {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await page.locator(`[data-mode="${mode}"]`).click();
  await page.waitForTimeout(100);

  const state = await page.evaluate(() => ({
    running: window.MONAXIA_API?.state?.running,
    mode: window.MONAXIA_API?.state?.mode,
    menuHidden: document.getElementById("menu")?.classList.contains("hidden"),
    controlsVisible: !document.getElementById("controls")?.classList.contains("hidden")
  }));

  if (!state.running || state.mode !== mode || !state.menuHidden || !state.controlsVisible) {
    throw new Error(`${mode} did not start correctly: ${JSON.stringify(state)}`);
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true });

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const desktopErrors = [];
  desktop.on("pageerror", error => desktopErrors.push("pageerror: " + error.message));
  desktop.on("console", message => {
    if (message.type() === "error") desktopErrors.push("console: " + message.text());
  });

  await runModeTest(desktop, "endless");
  await desktop.locator("#waveBtn").click();
  await desktop.waitForTimeout(100);

  const waveState = await desktop.evaluate(() => ({
    wave: window.MONAXIA_API?.state?.wave,
    waveActive: window.MONAXIA_API?.state?.waveActive
  }));

  if (waveState.wave !== 1 || !waveState.waveActive) {
    throw new Error("START WAVE did not start wave 1: " + JSON.stringify(waveState));
  }

  await runModeTest(desktop, "story");
  const storyVisible = await desktop.locator("#storyPanel").isVisible();
  if (!storyVisible) throw new Error("STORY MODE panel is not visible.");

  if (desktopErrors.length) {
    throw new Error("Desktop browser errors detected:\n" + desktopErrors.join("\n"));
  }

  const mobile = await browser.newPage({
    ...devices["iPhone 13"],
    isMobile: true,
    hasTouch: true
  });
  const mobileErrors = [];
  mobile.on("pageerror", error => mobileErrors.push("pageerror: " + error.message));
  mobile.on("console", message => {
    if (message.type() === "error") mobileErrors.push("console: " + message.text());
  });

  await runModeTest(mobile, "endless");
  await mobile.locator("#waveBtn").tap();
  await mobile.waitForTimeout(100);

  const mobileWaveState = await mobile.evaluate(() => ({
    wave: window.MONAXIA_API?.state?.wave,
    waveActive: window.MONAXIA_API?.state?.waveActive
  }));

  if (mobileWaveState.wave !== 1 || !mobileWaveState.waveActive) {
    throw new Error("Mobile START WAVE did not start wave 1: " + JSON.stringify(mobileWaveState));
  }

  await runModeTest(mobile, "story");
  if (!(await mobile.locator("#storyPanel").isVisible())) {
    throw new Error("Mobile STORY MODE panel is not visible.");
  }

  if (mobileErrors.length) {
    throw new Error("Mobile browser errors detected:\n" + mobileErrors.join("\n"));
  }

  console.log("MONAXIA desktop + mobile smoke test passed.");
  await browser.close();
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
