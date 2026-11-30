const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];

  page.on("pageerror", error => errors.push("pageerror: " + error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push("console: " + message.text());
  });

  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });

  await page.locator('[data-mode="endless"]').click();
  await page.waitForTimeout(100);

  const endlessState = await page.evaluate(() => ({
    running: window.MONAXIA_API?.state?.running,
    mode: window.MONAXIA_API?.state?.mode,
    menuHidden: document.getElementById("menu")?.classList.contains("hidden"),
    controlsVisible: !document.getElementById("controls")?.classList.contains("hidden")
  }));

  if (!endlessState.running || endlessState.mode !== "endless" ||
      !endlessState.menuHidden || !endlessState.controlsVisible) {
    throw new Error("ENDLESS MODE did not start correctly: " + JSON.stringify(endlessState));
  }

  await page.locator("#waveBtn").click();
  await page.waitForTimeout(100);

  const waveState = await page.evaluate(() => ({
    wave: window.MONAXIA_API?.state?.wave,
    waveActive: window.MONAXIA_API?.state?.waveActive
  }));

  if (waveState.wave !== 1 || !waveState.waveActive) {
    throw new Error("START WAVE did not start wave 1: " + JSON.stringify(waveState));
  }

  await page.locator("#menuBtn").click();
  await page.waitForTimeout(50);
  await page.locator('[data-mode="story"]').click();
  await page.waitForTimeout(100);

  const storyState = await page.evaluate(() => ({
    running: window.MONAXIA_API?.state?.running,
    mode: window.MONAXIA_API?.state?.mode,
    storyVisible: !document.getElementById("storyPanel")?.classList.contains("hidden")
  }));

  if (!storyState.running || storyState.mode !== "story" || !storyState.storyVisible) {
    throw new Error("STORY MODE did not start correctly: " + JSON.stringify(storyState));
  }

  if (errors.length) {
    throw new Error("Browser errors detected:\n" + errors.join("\n"));
  }

  console.log("MONAXIA smoke test passed.");
  await browser.close();
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
