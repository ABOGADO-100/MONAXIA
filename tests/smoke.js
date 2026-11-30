const { chromium, devices } = require("playwright");

async function assertModeStarted(page, mode) {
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
    throw new Error(`${mode} did not start: ${JSON.stringify(state)}`);
  }
}

async function testStartScreenAndSettings(page) {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await page.locator("#menuLeaderboardBtn").click();
  if (!(await page.locator("#leaderboardPanel").isVisible())) {
    throw new Error("Title screen ranking button did not open the ranking panel.");
  }
  await page.locator("#leaderboardClose").click();
  await page.locator("#settingsBtn").click();
  if (!(await page.locator(".control-guide").isVisible())) {
    throw new Error("Control guide is not visible in Settings.");
  }
  await page.locator("#settingsClose").click();
}

async function testGameplayAndSupportShop(page, useTouch = false) {
  await assertModeStarted(page, "endless");

  const movePad = page.locator("#movePadBtn");
  const bounds = await movePad.boundingBox();
  if (!bounds) throw new Error("Move pad is not visible.");
  if (!useTouch) {
    await page.mouse.move(bounds.x + 20, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(30);
    const left = await page.evaluate(() => ({
      left: window.MONAXIA_API.state.moveLeft,
      right: window.MONAXIA_API.state.moveRight
    }));
    await page.mouse.up();
    if (!left.left || left.right) throw new Error("Move pad left half did not select left movement.");

    await page.mouse.move(bounds.x + bounds.width - 20, bounds.y + bounds.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(30);
    const right = await page.evaluate(() => ({
      left: window.MONAXIA_API.state.moveLeft,
      right: window.MONAXIA_API.state.moveRight
    }));
    await page.mouse.up();
    if (!right.right || right.left) throw new Error("Move pad right half did not select right movement.");
  } else {
    await page.locator("#movePadBtn").tap();
  }

  if (await page.locator("[data-weapon]").count() !== 0) {
    throw new Error("Combat screen still contains weapon purchase controls.");
  }
  if (await page.locator("#shopWeaponList, #shopSubweaponList").count() !== 0) {
    throw new Error("Shop still exposes weapon purchase lists.");
  }

  if (useTouch) await page.locator("#waveBtn").tap();
  else await page.locator("#waveBtn").click();

  await page.waitForTimeout(100);
  const wave = await page.evaluate(() => ({
    number: window.MONAXIA_API.state.wave,
    active: window.MONAXIA_API.state.waveActive
  }));
  if (wave.number !== 1 || !wave.active) throw new Error("START WAVE failed: " + JSON.stringify(wave));

  await page.evaluate(() => {
    const s = window.MONAXIA_API.state;
    s.hp = s.maxHp * .5;
    s.supportCharges = 1;
    s.defense.barrier = 0;
    s.sp = 5000;
    window.MONAXIA_API.updateHUD();
  });
  if (useTouch) await page.locator("#supportBtn").tap();
  else await page.locator("#supportBtn").click();

  const pulse = await page.evaluate(() => ({
    hp: window.MONAXIA_API.state.hp,
    barrier: window.MONAXIA_API.state.defense.barrier,
    charges: window.MONAXIA_API.state.supportCharges
  }));
  if (pulse.hp <= 50 || pulse.barrier !== 1 || pulse.charges !== 0) {
    throw new Error("Support pulse did not restore the player: " + JSON.stringify(pulse));
  }

  await page.evaluate(() => {
    const s = window.MONAXIA_API.state;
    s.waveActive = false;
    s.wave = 1;
    window.MONAXIA_API.showUpgrades();
  });
  await page.locator("#openShopBtn").click();
  if (!(await page.locator("#shopView").isVisible())) throw new Error("Support shop did not open from the modification phase.");

  await page.evaluate(() => { window.MONAXIA_API.state.sp = 5000; window.MONAXIA_API.renderShop(); });
  const barrierCell = page.locator("#shopDefenseList .shop-item").nth(1);
  if (useTouch) await barrierCell.tap();
  else await barrierCell.click();
  const barrierAfterPurchase = await page.evaluate(() => window.MONAXIA_API.state.defense.barrier);
  if (barrierAfterPurchase !== 2) throw new Error("Barrier cell purchase did not increase barrier storage.");

  const mobility = page.locator("#shopSupportList .shop-item").nth(1);
  if (useTouch) await mobility.tap();
  else await mobility.click();
  const walkSpeed = await page.evaluate(() => window.MONAXIA_API.state.walkSpeed);
  if (walkSpeed <= 92) throw new Error("Mobility module did not increase movement speed.");

  const supportPulse = page.locator("#shopSupportList .shop-item").nth(2);
  if (useTouch) await supportPulse.tap();
  else await supportPulse.click();
  const charges = await page.evaluate(() => window.MONAXIA_API.state.supportCharges);
  if (charges !== 1) throw new Error("Support charge purchase did not add a charge.");

  await page.locator("#shopBackBtn").click();
  if (!(await page.locator("#upgradeView").isVisible())) throw new Error("Shop back button did not return to modifications.");
  await page.evaluate(() => window.MONAXIA_API.applyUpgrade({ key: "hp", level: 1 }));
  if (!(await page.locator("#upgradePanel").isHidden())) throw new Error("Selecting a modification did not close the intermission panel.");
}

async function testResultRanking(page) {
  await page.evaluate(() => window.MONAXIA_FEATURES.result("defeat"));
  if (!(await page.locator("#resultPanel").isVisible())) throw new Error("Result panel did not open.");
  await page.locator("#resultLeaderboardBtn").click();
  if (!(await page.locator("#leaderboardPanel").isVisible())) {
    throw new Error("Result screen ranking button did not open the ranking panel.");
  }
  await page.locator("#leaderboardClose").click();
  await page.locator("#resultContinue").click();
  if (!(await page.locator("#menu").isVisible())) throw new Error("Result title button did not return to title.");
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  for (const [label, contextOptions, touch] of [
    ["desktop", { viewport: { width: 1280, height: 720 } }, false],
    ["mobile-landscape", { ...devices["iPhone 13"], viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, isMobile: true, hasTouch: true }, true]
  ]) {
    const page = await browser.newPage(contextOptions);
    const errors = [];
    page.on("pageerror", error => errors.push("pageerror: " + error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push("console: " + message.text());
    });
    page.on("response", response => {
      if (response.status() >= 400) errors.push("HTTP " + response.status() + ": " + response.url());
    });

    await testStartScreenAndSettings(page);
    await testGameplayAndSupportShop(page, touch);
    if (!touch) await testResultRanking(page);

    const assetChecks = await page.evaluate(async () => {
      const files = ["hero.svg", "city-background.svg", "enemy-bossH.svg"];
      return Promise.all(files.map(async file => {
        const response = await fetch("assets/pixel/" + file);
        return { file, ok: response.ok };
      }));
    });
    if (assetChecks.some(asset => !asset.ok)) throw new Error(label + " pixel assets failed: " + JSON.stringify(assetChecks));
    if (errors.length) throw new Error(label + " browser errors:\n" + errors.join("\n"));

    console.log(label + " test passed.");
    await page.close();
  }
  await browser.close();
  console.log("MONAXIA desktop + mobile support-shop/control/ranking smoke tests passed.");
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
