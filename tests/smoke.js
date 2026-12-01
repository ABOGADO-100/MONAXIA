const { chromium, devices } = require("playwright");

async function assertModeStarted(page, mode) {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await page.locator(`[data-mode="${mode}"]`).click();
  const intro = await page.evaluate(() => ({
    running: window.MONAXIA_API?.state?.running,
    mode: window.MONAXIA_API?.state?.mode,
    wave: window.MONAXIA_API?.state?.wave,
    active: window.MONAXIA_API?.state?.waveActive,
    announcementVisible: !document.getElementById("waveAnnouncement")?.classList.contains("hidden"),
    controlsHidden: document.getElementById("controls")?.classList.contains("hidden"),
    waveButtonExists: !!document.getElementById("waveBtn"),
    hpFill: !!document.getElementById("hpFill"),
    quickStats: ["quickAttack","quickRate","quickBulletSpeed","quickReload","quickAccuracy"].every(id=>!!document.getElementById(id))
  }));
  if (!intro.running || intro.mode!==mode || !intro.announcementVisible || !intro.controlsHidden || intro.waveButtonExists || !intro.hpFill || !intro.quickStats) {
    throw new Error(`${mode} wave intro/HUD did not initialize correctly: ${JSON.stringify(intro)}`);
  }
  if(mode==="endless"&&(intro.wave!==1||intro.active))throw new Error("Endless mode should announce wave 1 before starting.");
  await page.waitForFunction(()=>window.MONAXIA_API?.state?.waveActive===true,{timeout:3000});
  const state=await page.evaluate(()=>({
    running:window.MONAXIA_API.state.running,mode:window.MONAXIA_API.state.mode,
    active:window.MONAXIA_API.state.waveActive,
    controlsVisible:!document.getElementById("controls").classList.contains("hidden"),
    announcementHidden:document.getElementById("waveAnnouncement").classList.contains("hidden")
  }));
  if(!state.running||state.mode!==mode||!state.active||!state.controlsVisible||!state.announcementHidden)throw new Error(`${mode} did not start automatically: ${JSON.stringify(state)}`);
}

async function testUpdateRate(page) {
  const initial = await page.evaluate(() => {
    const s = window.MONAXIA_API.state;
    window.__smokeOriginalEnemies = s.enemies;
    const template = s.enemies[0] || {};
    s.enemies = Array.from({length:24}, (_,i) => ({
      ...template,
      type:"small", x:260+i, y:510, hp:1000, maxHp:1000, r:8,
      defense:0, attack:1, speed:0, range:0, reward:0,
      passedPlayer:true, attackCooldown:999, specialCooldown:999,
      attackState:"idle", attackStateTimer:0, attackWindup:0,
      chargeWarning:0, chargeInvulnerable:false, beamWarning:0,
      swordWarning:0, thrustWarning:0, thrustTimer:0,
      bossBeamWarning:0, bossThrustWarning:0, swordComboWarning:0,
      swordComboCount:0, slashCount:0, dissipateTimer:undefined
    }));
    s.heroWeaponCooldown = 5;
    return s.heroWeaponCooldown;
  });
  await page.waitForTimeout(250);
  const result = await page.evaluate(() => {
    const s = window.MONAXIA_API.state;
    const remaining = s.heroWeaponCooldown;
    s.enemies = window.__smokeOriginalEnemies;
    delete window.__smokeOriginalEnemies;
    return {remaining, count:s.enemies.length};
  });
  const elapsed = initial - result.remaining;
  if (elapsed < 0.1 || elapsed > 0.5) {
    throw new Error("Player update ran more or less than once per frame with multiple enemies: "+elapsed.toFixed(3)+"s");
  }
}

async function testPixelAssets(page,label) {
  const result = await page.evaluate(async () => {
    const files=["city-frames.webp","hero-mini.webp","portrait-mini.webp","effects.svg",
      "enemy-air.svg","enemy-heavy.svg","enemy-bossH.svg"];
    const responses=await Promise.all(files.map(async file=>({
      file,ok:(await fetch("assets/pixel/"+file)).ok
    })));
    const load=src=>new Promise((resolve,reject)=>{
      const image=new Image();image.onload=()=>resolve({w:image.naturalWidth,h:image.naturalHeight});
      image.onerror=()=>reject(new Error("Image failed: "+src));
      image.src=src;
    });
    const [background,hero,portrait]=await Promise.all([
      load("assets/pixel/city-frames.webp"),
      load("assets/pixel/hero-mini.webp"),
      load("assets/pixel/portrait-mini.webp")
    ]);
    return {responses,background,hero,portrait};
  });
  if(result.responses.some(x=>!x.ok))throw new Error(label+" pixel asset request failed: "+JSON.stringify(result.responses));
  if(result.background.w!==500||result.background.h!==178)throw new Error(label+" background atlas has the wrong dimensions: "+JSON.stringify(result.background));
  if(result.hero.w!==64||result.hero.h!==138)throw new Error(label+" heroine sprite has the wrong dimensions: "+JSON.stringify(result.hero));
  if(result.portrait.w!==64||result.portrait.h!==64)throw new Error(label+" portrait has the wrong dimensions: "+JSON.stringify(result.portrait));
}

async function assertExclusivePanels(page) {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await page.locator("#menuLeaderboardBtn").click();
  if (!(await page.locator("#leaderboardPanel").isVisible()) ||
      !(await page.locator("#settingsPanel").isHidden())) {
    throw new Error("Ranking should be the only open overlay.");
  }

  await page.locator("#settingsBtn").click();
  if (!(await page.locator("#settingsPanel").isVisible()) ||
      !(await page.locator("#leaderboardPanel").isHidden())) {
    throw new Error("Settings did not replace ranking.");
  }

  await page.locator("#settingsRankingBtn").click();
  if (!(await page.locator("#leaderboardPanel").isVisible()) ||
      !(await page.locator("#settingsPanel").isHidden())) {
    throw new Error("Ranking did not replace settings.");
  }

  await page.locator("#leaderboardClose").click();
  if (!(await page.locator("#settingsPanel").isVisible()) ||
      !(await page.locator("#leaderboardPanel").isHidden())) {
    throw new Error("Closing ranking did not restore settings.");
  }

  await page.locator("#settingsClose").click();
  if (!(await page.locator("#settingsPanel").isHidden()) ||
      !(await page.locator("#leaderboardPanel").isHidden())) {
    throw new Error("Closing settings left an overlay visible.");
  }

  await page.locator("#settingsBtn").click();
  const settingsBox = await page.locator("#settingsPanel").boundingBox();
  await page.locator("#settingsRankingBtn").click();
  const rankingBox = await page.locator("#leaderboardPanel").boundingBox();
  if (!(await page.locator("#leaderboardPanel").isVisible()) ||
      !(await page.locator("#settingsPanel").isHidden())) {
    throw new Error("Settings-to-ranking switch did not replace the panel.");
  }
  await page.locator("#leaderboardClose").click();
  if (!(await page.locator("#settingsPanel").isVisible())) throw new Error("Ranking close did not restore settings.");
  await page.locator("#settingsClose").click();

  await page.locator("#menuLeaderboardBtn").click();
  await page.locator("#rankingSettingsBtn").click();
  if (!(await page.locator("#settingsPanel").isVisible()) ||
      !(await page.locator("#leaderboardPanel").isHidden())) {
    throw new Error("Ranking-to-settings switch failed.");
  }
  await page.locator("#settingsClose").click();
  if (!(await page.locator("#leaderboardPanel").isVisible())) throw new Error("Closing settings did not restore ranking.");
  await page.locator("#leaderboardClose").click();

  const overlayState = await page.evaluate(() => ({
    portrait: matchMedia("(orientation: portrait)").matches,
    viewport: { width: innerWidth, height: innerHeight }
  }));
  if (!overlayState.portrait || overlayState.viewport.height <= overlayState.viewport.width) {
    throw new Error("The mobile test viewport is not portrait: " + JSON.stringify(overlayState));
  }
  for (const panel of [settingsBox, rankingBox]) {
    if (!panel || panel.width <= 0 || panel.height <= 0 || panel.width > overlayState.viewport.width) {
      throw new Error("Panel does not fit the portrait viewport: " + JSON.stringify({panel,overlayState}));
    }
  }
}

async function assertButtonHitTarget(page, selector) {
  const result = await page.locator(selector).evaluate(element => {
    const r = element.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return {
      id: element.id,
      rect: { x:r.x,y:r.y,width:r.width,height:r.height },
      topId: top?.closest("button")?.id || null,
      ownPointerEvents: getComputedStyle(element).pointerEvents,
      wrapperPointerEvents: getComputedStyle(element.parentElement).pointerEvents,
      touchAction: getComputedStyle(element).touchAction
    };
  });
  if (result.rect.width < 20 || result.rect.height < 20 ||
      result.topId !== result.id || result.ownPointerEvents === "none") {
    throw new Error("Control is covered or not hit-testable: " + JSON.stringify(result));
  }
}

async function dispatchTouch(page, selector, type, identifier, x, y) {
  await page.locator(selector).evaluate((element, args) => {
    const event = new Event(args.type, { bubbles:true, cancelable:true });
    const touch = { identifier:args.identifier, clientX:args.x, clientY:args.y };
    Object.defineProperty(event, "changedTouches", { value:[touch] });
    element.dispatchEvent(event);
  }, { type, identifier, x, y });
}

async function testReferenceVisuals(page) {
  await page.goto("http://127.0.0.1:4173/", {waitUntil:"networkidle"});
  const title=await page.evaluate(()=>({
    panel:!document.getElementById("menu").classList.contains("hidden"),
    backdrop:!!document.querySelector(".title-backdrop img"),
    character:!!document.querySelector(".title-character img"),
    logo:document.querySelector(".title-logo")?.textContent.trim()
  }));
  if(!title.panel||!title.backdrop||!title.character||title.logo!=="MONAXIA")throw new Error("Reference title screen visual elements missing: "+JSON.stringify(title));
  const enemyPaths=["enemy-kamikaze.svg","enemy-rifle.svg","enemy-fast.svg","enemy-heavy.svg","enemy-air.svg","enemy-elite.svg","enemy-bossH.svg","enemy-bossS.svg","enemy-bossM.svg"];
  const dims=await page.evaluate(async(paths)=>{
    const out={};
    for(const p of paths){const img=new Image();img.src="assets/pixel/"+p;await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});out[p]=[img.naturalWidth,img.naturalHeight];}
    return out;
  },enemyPaths);
  for(const [path,dim] of Object.entries(dims))if(dim[0]!==196||dim[1]!==196)throw new Error("Enemy asset is not 196x196: "+path+" "+dim);
}

async function testTouchControls(page) {
  await assertModeStarted(page, "endless");
  await page.evaluate(() => {
    const s=window.MONAXIA_API.state;
    s.defense.barrier=1;
    s.subweapon={key:"beam",ammo:1};
    window.MONAXIA_API.updateHUD();
  });
  for (const selector of ["#movePadBtn","#barrierBtn","#useSubweaponBtn","#dodgeBtn","#fireBtn"]) {
    await assertButtonHitTarget(page, selector);
  }

  if (await page.locator("#supportBtn").count() !== 0) {
    throw new Error("Manual healing/support button should not exist.");
  }

  const moveBox = await page.locator("#movePadBtn").boundingBox();
  await dispatchTouch(page,"#movePadBtn","touchstart",301,moveBox.x+8,moveBox.y+moveBox.height/2);
  let movement = await page.evaluate(() => ({left:window.MONAXIA_API.state.moveLeft,right:window.MONAXIA_API.state.moveRight}));
  if (!movement.left || movement.right) throw new Error("Left half of movement pad did not activate: "+JSON.stringify(movement));

  await dispatchTouch(page,"#movePadBtn","touchmove",301,moveBox.x+moveBox.width-8,moveBox.y+moveBox.height/2);
  movement = await page.evaluate(() => ({left:window.MONAXIA_API.state.moveLeft,right:window.MONAXIA_API.state.moveRight}));
  if (!movement.right || movement.left) throw new Error("Movement pad did not switch direction while held: "+JSON.stringify(movement));
  await dispatchTouch(page,"#movePadBtn","touchend",301,moveBox.x+moveBox.width-8,moveBox.y+moveBox.height/2);
  movement = await page.evaluate(() => ({left:window.MONAXIA_API.state.moveLeft,right:window.MONAXIA_API.state.moveRight}));
  if (movement.left || movement.right) throw new Error("Movement pad stayed active after touch end.");

  const fireBox = await page.locator("#fireBtn").boundingBox();
  await dispatchTouch(page,"#fireBtn","touchstart",302,fireBox.x+fireBox.width/2+16,fireBox.y+fireBox.height/2-16);
  let firing = await page.evaluate(() => ({firing:window.MONAXIA_API.state.firing,aim:{...window.MONAXIA_API.state.aim}}));
  if (!firing.firing || firing.aim.y >= 0) throw new Error("Aim/fire touch did not start firing or point upward: "+JSON.stringify(firing));

  await dispatchTouch(page,"#fireBtn","touchmove",302,fireBox.x+fireBox.width/2-16,fireBox.y+fireBox.height/2+16);
  const movedAim = await page.evaluate(() => ({...window.MONAXIA_API.state.aim}));
  if (movedAim.y <= 0) throw new Error("Aim did not follow touch movement: "+JSON.stringify(movedAim));
  await dispatchTouch(page,"#fireBtn","touchend",302,fireBox.x+fireBox.width/2-16,fireBox.y+fireBox.height/2+16);
  if (await page.evaluate(() => window.MONAXIA_API.state.firing)) {
    throw new Error("Firing did not stop after releasing the fire control.");
  }

  await page.evaluate(() => {window.MONAXIA_API.state.dodgeCooldown=0;});
  const barrierBox=await page.locator("#barrierBtn").boundingBox();
  await dispatchTouch(page,"#barrierBtn","touchstart",303,barrierBox.x+barrierBox.width/2,barrierBox.y+barrierBox.height/2);
  const barrier=await page.evaluate(()=>({stored:window.MONAXIA_API.state.defense.barrier,active:window.MONAXIA_API.state.defense.barrierActive}));
  if(barrier.stored!==0||!barrier.active)throw new Error("Barrier touch did not deploy: "+JSON.stringify(barrier));
  await dispatchTouch(page,"#barrierBtn","touchend",303,barrierBox.x+barrierBox.width/2,barrierBox.y+barrierBox.height/2);

  const dodgeBox=await page.locator("#dodgeBtn").boundingBox();
  await dispatchTouch(page,"#dodgeBtn","touchstart",304,dodgeBox.x+dodgeBox.width/2,dodgeBox.y+dodgeBox.height/2);
  const dodge=await page.evaluate(()=>window.MONAXIA_API.state.dodgeTimer);
  if(dodge<=0)throw new Error("Dodge touch did not activate.");
  await dispatchTouch(page,"#dodgeBtn","touchend",304,dodgeBox.x+dodgeBox.width/2,dodgeBox.y+dodgeBox.height/2);

  await page.evaluate(() => {
    const s=window.MONAXIA_API.state;
    s.aim={x:1,y:0};
    s.subweapon={key:"beam",ammo:1};
    s.enemies=[{x:120,y:135,hp:100,maxHp:100,defense:0,type:"ground",r:5,chargeInvulnerable:false}];
    window.MONAXIA_API.updateHUD();
  });
  const subBox=await page.locator("#useSubweaponBtn").boundingBox();
  await dispatchTouch(page,"#useSubweaponBtn","touchstart",305,subBox.x+subBox.width/2,subBox.y+subBox.height/2);
  const subweapon=await page.evaluate(()=>window.MONAXIA_API.state.subweapon);
  if(subweapon!==null)throw new Error("Subweapon touch did not activate the subweapon.");
  await dispatchTouch(page,"#useSubweaponBtn","touchend",305,subBox.x+subBox.width/2,subBox.y+subBox.height/2);
}

async function testShopAndWave(page) {
  const wave=await page.evaluate(()=>({number:window.MONAXIA_API.state.wave,active:window.MONAXIA_API.state.waveActive}));
  if(wave.number!==1||!wave.active)throw new Error("Automatic first wave failed: "+JSON.stringify(wave));

  await page.evaluate(() => {
    const s=window.MONAXIA_API.state;
    s.waveActive=false;s.wave=1;s.sp=5000;s.hp=s.maxHp*.45;
    window.MONAXIA_API.showUpgrades();
  });
  await page.locator("#openShopBtn").click();
  if(!(await page.locator("#shopView").isVisible()))throw new Error("Shop did not open during the modification phase.");

  const shopInfo=await page.evaluate(()=>({
    defense:[...document.querySelectorAll("#shopDefenseList .shop-item")].map(x=>x.innerText),
    support:[...document.querySelectorAll("#shopSupportList .shop-item")].map(x=>x.innerText),
    hp:window.MONAXIA_API.state.hp
  }));
  if(shopInfo.defense.length!==2||shopInfo.support.length!==1)throw new Error("Unexpected support-shop inventory: "+JSON.stringify(shopInfo));
  if(/回復|修理|ポーション|HEAL|REPAIR|POTION|RECOVERY/i.test(shopInfo.defense.join(" ")+" "+shopInfo.support.join(" "))) {
    throw new Error("Healing item found in shop inventory: "+JSON.stringify(shopInfo));
  }

  await page.evaluate(()=>{window.MONAXIA_API.state.sp=5000;window.MONAXIA_API.renderShop()});
  await page.locator("#shopDefenseList .shop-item").first().click();
  const barrier=await page.evaluate(()=>window.MONAXIA_API.state.defense.barrier);
  if(barrier!==1)throw new Error("Barrier module purchase failed.");

  await page.locator("#shopSupportList .shop-item").first().click();
  const speed=await page.evaluate(()=>window.MONAXIA_API.state.walkSpeed);
  if(speed<=92)throw new Error("Mobility module purchase failed.");

  const hpAfter=await page.evaluate(()=>window.MONAXIA_API.state.hp);
  if(hpAfter!==shopInfo.hp)throw new Error("Shop purchases unexpectedly restored health.");

  await page.locator("#shopBackBtn").click();
  await page.evaluate(()=>window.MONAXIA_API.applyUpgrade({key:"hp",level:1}));
  if(!(await page.locator("#upgradePanel").isHidden()))throw new Error("Modification selection did not close intermission.");
  const next=await page.evaluate(()=>({wave:window.MONAXIA_API.state.wave,pending:window.MONAXIA_API.state.waveIntroPending,introVisible:!document.getElementById("waveAnnouncement").classList.contains("hidden"),controlsHidden:document.getElementById("controls").classList.contains("hidden")}));
  if(next.wave!==2||!next.pending||!next.introVisible||!next.controlsHidden)throw new Error("Next wave did not auto-announce after upgrade: "+JSON.stringify(next));
}


async function testStoryAutoStart(page) {
  await page.goto("http://127.0.0.1:4173/", {waitUntil:"networkidle"});
  await page.locator('[data-mode="story"]').click();
  if(!(await page.locator("#storyPanel").isVisible()))throw new Error("Story introduction did not appear.");
  await page.locator("#storyNext").click();
  const intro=await page.evaluate(()=>({
    wave:window.MONAXIA_API.state.wave,
    active:window.MONAXIA_API.state.waveActive,
    pending:window.MONAXIA_API.state.waveIntroPending,
    visible:!document.getElementById("waveAnnouncement").classList.contains("hidden"),
    controlsHidden:document.getElementById("controls").classList.contains("hidden")
  }));
  if(intro.wave!==1||intro.active||!intro.pending||!intro.visible||!intro.controlsHidden)throw new Error("Story did not transition into the first wave announcement: "+JSON.stringify(intro));
  await page.waitForFunction(()=>window.MONAXIA_API.state.waveActive===true,null,{timeout:3000});
  const active=await page.evaluate(()=>({wave:window.MONAXIA_API.state.wave,controls:!document.getElementById("controls").classList.contains("hidden"),announcementHidden:document.getElementById("waveAnnouncement").classList.contains("hidden")}));
  if(active.wave!==1||!active.controls||!active.announcementHidden)throw new Error("Story first wave did not begin automatically: "+JSON.stringify(active));
}

async function testResultRanking(page) {
  await page.evaluate(() => window.MONAXIA_FEATURES.result("defeat"));
  if (!(await page.locator("#resultPanel").isVisible())) throw new Error("Result panel did not open.");
  await page.locator("#resultLeaderboardBtn").click();
  if (!(await page.locator("#leaderboardPanel").isVisible()) ||
      !(await page.locator("#resultPanel").isHidden())) {
    throw new Error("Result screen ranking button did not replace the result panel.");
  }
  await page.locator("#leaderboardClose").click();
  if (!(await page.locator("#resultPanel").isVisible())) throw new Error("Closing ranking did not restore results.");
  await page.locator("#resultContinue").click();
  if (!(await page.locator("#menu").isVisible())) throw new Error("Result title button did not return to title.");
}

(async () => {
  const browser=await chromium.launch({headless:true});
  const targets=[
    ["desktop",{viewport:{width:1280,height:800}},false],
    ["mobile-portrait",{...devices["iPhone 13"],viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true},true]
  ];
  for(const [label,options,touch] of targets){
    const page=await browser.newPage(options);
    const errors=[];
    page.on("pageerror",error=>errors.push("pageerror: "+error.message));
    page.on("console",message=>{if(message.type()==="error")errors.push("console: "+message.text())});
    page.on("response",response=>{if(response.status()>=400)errors.push("HTTP "+response.status()+": "+response.url())});

    if(touch)await assertExclusivePanels(page);
    await assertModeStarted(page,"endless");
    const hud=await page.evaluate(()=>({sp:document.getElementById("gold").textContent,hp:document.getElementById("hp").textContent,hpFill:document.getElementById("hpFill").style.width,stats:[...document.querySelectorAll("#quickStats b")].map(x=>x.textContent),levelLabels:[...document.querySelectorAll(".hud *")].some(x=>/^Lv[.]?[ ]*[0-9]+$/i.test(x.textContent.trim())),waveLimit:[...document.querySelectorAll(".hud *")].some(x=>x.textContent.includes("/"))}));
    if(!hud.sp||!hud.hp||!hud.hpFill||hud.stats.length!==5||hud.levelLabels||hud.waveLimit)throw new Error("HUD requirements failed: "+JSON.stringify(hud));
    await testUpdateRate(page);
    await testPixelAssets(page,label);
    if(touch)await testTouchControls(page);
    await testShopAndWave(page);
    if(!touch){await testResultRanking(page);await testStoryAutoStart(page);await testReferenceVisuals(page);}

    
    if(errors.length)throw new Error(label+" browser errors:\n"+errors.join("\n"));
    console.log(label+" test passed.");
    await page.close();
  }
  await browser.close();
  console.log("MONAXIA desktop + portrait touch, exclusive panels, no-healing shop tests passed.");
})().catch(error=>{console.error(error.stack||error);process.exit(1)});
