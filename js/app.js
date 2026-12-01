(()=>{"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
const PIXEL_SPRITES={};
[
  ["background","city-frames.webp"],
  ["hero","hero-mini.webp"],
  ["effects","effects.svg"],
  ["small","enemy-kamikaze.svg"],["medium","enemy-kamikaze.svg"],["large","enemy-heavy.svg"],
  ["ground","enemy-rifle.svg"],["slow","enemy-heavy.svg"],["fast","enemy-fast.svg"],
  ["air","enemy-air.svg"],["heavy","enemy-heavy.svg"],["eliteS","enemy-elite.svg"],["eliteM","enemy-fast.svg"],
  ["bossH","enemy-bossH.svg"],["bossS","enemy-bossS.svg"],["bossM","enemy-bossM.svg"]
].forEach(([key,file])=>{const image=new Image();image.src="assets/pixel/"+file;PIXEL_SPRITES[key]=image;});
const W=canvas.width,H=canvas.height;const PLAYER_RIGHT_WALL=Math.min(W-90,220);const PLAYER={x:48,y:510};
const path=[{x:W+24,y:510},{x:430,y:510},{x:360,y:510},{x:290,y:510},{x:220,y:510},{x:150,y:510},{x:90,y:510},{x:48,y:510}];
const STARTING_BUILDS={
  standard:{name:"STANDARD",stats:{hp:100,attack:20,rate:50,bulletSpeed:50,reload:50,accuracy:50}},
  rapid:{name:"RAPID FIRE",stats:{hp:85,attack:14,rate:90,bulletSpeed:55,reload:80,accuracy:45}},
  heavy:{name:"HEAVY",stats:{hp:130,attack:40,rate:25,bulletSpeed:45,reload:30,accuracy:55}},
  sniper:{name:"SNIPER",stats:{hp:80,attack:55,rate:15,bulletSpeed:95,reload:35,accuracy:95}},
  mobile:{name:"MOBILE",stats:{hp:90,attack:18,rate:65,bulletSpeed:80,reload:70,accuracy:65}}
};
let selectedBuild="standard";
const START_STATS=STARTING_BUILDS.standard.stats;
const STAT_LABELS={hp:"HP",attack:"攻撃力",rate:"連射力",bulletSpeed:"弾速",reload:"装填速度",accuracy:"集弾力"};
const STAT_KEYS=["hp","attack","rate","bulletSpeed","reload","accuracy"];
const state=window.MONAXIA_STATE={mode:null,running:false,sp:200,kills:0,hp:100,maxHp:100,wave:0,enemies:[],shots:[],particles:[],spawnLeft:0,spawnTimer:0,waveActive:false,last:0,enhance:0,weapon:"assault",weaponPurchasedThisWave:false,subweaponPurchasedWave:0,subweapon:null,heroWeaponCooldown:0,heroWeaponAmmo:0,heroWeaponReload:0,aim:{x:1,y:0},firing:false,enemyProjectiles:[],enemyAttackTimer:0,abilities:{shootReduction:0,meleeReduction:0,hpRegen:0,onKillHeal:0,critRate:0,critDamage:0,penetration:0,burn:0,stun:0},defense:{barrier:0,barrierActive:false,revivalLevel:0,revivalUsed:false},special:{nextWaveDouble:false,extraCandidates:false,rerollUsed:0,appearanceAdjustments:{STATUS:0,ABILITY:0,DEFENSE:0,SPECIAL:0}},playerStats:{...START_STATS},runStartStats:{...START_STATS},waveConfig:null,phaseIndex:0,phaseQueue:[],phaseElapsed:0,maxSimultaneous:5};
const WEAPONS={
  assault:{name:"アサルトライフル",short:"ASSAULT RIFLE",cost:800,rate:.18,damage:18,mag:30,range:150,bulletSpeed:250,spread:.06,reload:1.7,color:"#b83b54"},
  smg:{name:"サブマシンガン",short:"SUB MACHINE GUN",cost:700,rate:.09,damage:10,mag:40,range:105,bulletSpeed:230,spread:.14,reload:1.5,color:"#d94b62"},
  machine:{name:"機関銃",short:"MACHINE GUN",cost:1200,rate:.055,damage:16,mag:60,range:145,bulletSpeed:280,spread:.16,reload:2.5,color:"#5c505f"},
  shotgun:{name:"ショットガン",short:"SHOTGUN",cost:1000,rate:.55,damage:48,mag:8,range:95,bulletSpeed:210,spread:.32,pellets:6,reload:2.2,color:"#ee7887"}
};
const SUBWEAPONS={
  rocket:{name:"多連装ロケットランチャー",short:"MLRS",cost:4000,damage:260,shots:10,spread:.16,radius:34,homing:1.8,color:"#ee7887"},
  pile:{name:"パイルバンカー",short:"PILE BUNKER",cost:3500,damage:900,range:48,color:"#5c505f"},
  beam:{name:"照射ビーム砲",short:"BEAM CANNON",cost:5000,damage:1500,range:999,duration:.35,color:"#d94b62"}
};
const story=[
["DAY 01","都市防衛線。正体不明の無人兵器が、旧首都の居住区へ侵入を開始した。"],
["DAY 02","モナクシアは通常の強化人間とは違う。複数系統の強化を同時運用できる特別仕様だ。"],
["DAY 03","敵部隊に重装型を確認。モナクシアの戦闘ログには、まだ未使用の強化領域が残っている。"],
["DAY 04","青白い夜明け。防衛網の奥で、都市を再起動させるための中枢システムが発見された。"],
["DAY 05","最終防衛線。中枢を守り切れば、MONAXIA計画の真実へアクセスできる。"]
];
const MOD_VALUES={
  hp:[0,50,100,200,300,500],attack:[0,10,30,50,100,200],rate:[0,5,10,15,20,30],
  bulletSpeed:[0,5,10,15,20,30],reload:[0,5,10,15,20,30],accuracy:[0,5,10,15,20,30],magazine:[0,5,10,15]
};
const MOD_NAMES={hp:"HP",attack:"攻撃力",rate:"連射力",bulletSpeed:"弾速",reload:"装填速度",accuracy:"集弾力",magazine:"装弾数",shootReduction:"射撃ダメージ軽減",meleeReduction:"近接ダメージ軽減",hpRegen:"HP回復",onKillHeal:"撃破時回復",critRate:"クリティカル率",critDamage:"クリティカルダメージ",penetration:"貫通",burn:"状態異常(炎)",stun:"状態異常(スタン)",barrier:"バリア",revival:"復活",nextWaveDouble:"次ウェーブで2個取得",extraCandidates:"改造候補を追加",reroll:"再抽選",appearanceUp:"改造の出現率増加",appearanceDown:"改造の出現率減少"};
const modLevels={hp:0,attack:0,rate:0,bulletSpeed:0,reload:0,accuracy:0,magazine:0};
function rebuildPlayerStats(){state.playerStats={...state.runStartStats};for(const key of STAT_KEYS)state.playerStats[key]+=MOD_VALUES[key][modLevels[key]||0];state.maxHp=state.playerStats.hp;}
const ABILITY_VALUES={shootReduction:[0,3,5,8,10,20],meleeReduction:[0,3,5,8,10,20],hpRegen:[0,1,2,3,5,10],onKillHeal:[0,5,8,10,15,20],critRate:[0,5,10,15,20,25],critDamage:[0,25,50,75,100,150],penetration:[0,1,2,3,4,5],burn:[0,1,2,3,4,5],stun:[0,1,2,3,4,5],barrier:[0,1,2,3,0,0],revival:[0,10,20,30,40,50]};
const MOD_CATEGORY={STATUS:["hp","attack","rate","bulletSpeed","reload","accuracy","magazine"],ABILITY:["shootReduction","meleeReduction","hpRegen","onKillHeal","critRate","critDamage","penetration","burn","stun"],DEFENSE:["barrier","revival"],SPECIAL:["nextWaveDouble","extraCandidates","reroll","appearanceUp","appearanceDown"]};
const MOD_WEIGHTS={STATUS:60,ABILITY:25,DEFENSE:12,SPECIAL:3};
const MOD_RARITY={shootReduction:"veryLow",meleeReduction:"veryLow",hpRegen:"low",onKillHeal:"low",critRate:"low",critDamage:"low",penetration:"veryLow",burn:"veryLow",stun:"ultraLow",barrier:"medium",revival:"normal",nextWaveDouble:"veryLow",extraCandidates:"low",reroll:"low",appearanceUp:"ultraLow",appearanceDown:"ultraLow"};
const modSpecialLevels={nextWaveDouble:1,extraCandidates:1,reroll:1,appearanceUp:1,appearanceDown:1};
function pickWeightedCategory(){const entries=Object.entries(MOD_WEIGHTS);let total=entries.reduce((s,[k,w])=>s+w,0),r=Math.random()*total;for(const [k,w] of entries){r-=w;if(r<=0)return k}return "STATUS";}
function makeModificationChoices(count=4){const result=[];const seen=new Set();while(result.length<count){const category=pickWeightedCategory();const pool=MOD_CATEGORY[category].filter(k=>!seen.has(k)&&(k!=="revival"||!state.defense.revivalUsed));if(!pool.length)continue;const key=pool[Math.floor(Math.random()*pool.length)];seen.add(key);const level=key in MOD_VALUES?1+Math.floor(Math.random()*5):key in ABILITY_VALUES?1+Math.floor(Math.random()*5):1;result.push({key,level,category});}return result;}
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let waveIntroTimer=null;
function reset(mode){const build=STARTING_BUILDS[selectedBuild]||STARTING_BUILDS.standard;clearTimeout(waveIntroTimer);state.waveIntroPending=false;$("waveAnnouncement")?.classList.add("hidden");state.mode=mode;state.running=true;state.hudUpdateClock=0;PLAYER.x=48;PLAYER.y=510;window.MONAXIA_INPUT_RESET?.();window.MONAXIA_LOOP_RESET?.();state.sp=200;state.kills=0;state.hp=build.stats.hp;state.maxHp=build.stats.hp;state.wave=0;state.enemies=[];state.shots=[];state.enemyProjectiles=[];state.particles=[];state.spawnLeft=0;state.spawnTimer=0;state.waveActive=false;state.enhance=0;state.hero={power:1,armor:0,reactor:0,reflex:0};state.abilities={shootReduction:0,meleeReduction:0,hpRegen:0,onKillHeal:0,critRate:0,critDamage:0,penetration:0,burn:0,stun:0};state.defense={barrier:0,barrierActive:false,revivalLevel:0,revivalUsed:false};state.moveLeft=false;state.moveRight=false;state.walkSpeed=92;state.moveVelocity=0;state.moveAccel=520;state.moveDecel=760;state.walkPhase=0;state.facing=1;state.focusPaused=false;state.worldScroll=0;state.special={nextWaveDoubleTarget:0,extraCandidates:false,rerollUsed:0,appearanceAdjustments:{STATUS:0,ABILITY:0,DEFENSE:0,SPECIAL:0}};state.playerStats={...build.stats};state.runStartStats={...build.stats};for(const key of Object.keys(MOD_VALUES))modLevels[key]=0;state.waveConfig=null;state.phaseIndex=0;state.weapon="assault";state.weaponPurchasedThisWave=false;state.subweaponPurchasedWave=0;state.subweapon=null;state.heroWeaponCooldown=0;state.heroWeaponAmmo=heroMagazineCapacity();state.heroWeaponReload=0;state.dodgeCooldown=0;state.dodgeTimer=0;state.moveLeft=false;state.moveRight=false;state.worldScroll=0;state.dodgeTimer=0;state.hurtTimer=0;state.barrierTimer=0;state.rearThreatCooldown=0;state.rearThreatCount=0;state.hitStop=0;state.screenShake=0;state.knockbackX=0;state.knockbackY=0;state.hitInvuln=0;state.moveVelocity=0;state.walkPhase=0;state.facing=1;state.focusPaused=false;state.aim={x:1,y:0};state.phaseQueue=[];state.phaseElapsed=0;state.maxSimultaneous=5;window.MONAXIA_UI?.closeAll();$("menu").classList.add("hidden");$("gameOver").classList.add("hidden");$("controls").classList.add("hidden");$("upgradePanel").classList.add("hidden");$("upgradeView").classList.remove("hidden");$("shopView").classList.add("hidden");updateHUD();if(mode==="story")showStory(0);else startWave()}
function showStory(i){
  if(i>=story.length){$("storyPanel").classList.add("hidden");return}
  const key="story.day"+String(i+1).padStart(2,"0");
  $("storyLabel").textContent=story[i][0];
  $("storyText").textContent=window.MONAXIA_I18N?.t(key)||story[i][1];
  $("storyPanel").classList.remove("hidden")
}
window.addEventListener("monaxia:locale",()=>{if(state.mode==="story"&&!$("storyPanel").classList.contains("hidden"))showStory(Math.max(0,state.wave))});
function randBetween(a,b){return a+Math.random()*(b-a)}
function effectiveStat(raw){let value=Math.max(0,raw),whole=Math.floor(value/100),rest=value-whole*100,total=0;for(let i=0;i<whole;i++)total+=100*Math.max(0,1-i*.005);total+=rest*Math.max(0,1-whole*.005);return total}
function getStatValue(key){return state.playerStats[key]}
function statRatio(key){return effectiveStat(getStatValue(key))/effectiveStat(state.runStartStats[key])}
function formatStat(key){return Math.round(getStatValue(key)*100)/100}
function playerGrowthMultiplier(){let sum=0;for(const key of STAT_KEYS)sum+=effectiveStat(state.playerStats[key])/effectiveStat(state.runStartStats[key]);return sum/STAT_KEYS.length}
function enemyGrowthCorrection(){return 1+(playerGrowthMultiplier()-1)*.5}
function chooseWaveConfig(wave){if(!window.MONAXIA_WAVES)return null;if(wave<=window.MONAXIA_WAVES.WAVE_DATA.length){return JSON.parse(JSON.stringify(window.MONAXIA_WAVES.WAVE_DATA[wave-1]))}return window.MONAXIA_WAVES.buildEndlessWaveConfig?.(wave)||null}
function buildPhaseQueue(config,phaseIndex){const entries=[];for(const name of config.compositions){const c=window.MONAXIA_WAVES.COMPOSITIONS[name];const phase=c.phases[phaseIndex]||[];for(const e of phase)entries.push({...e});}
const raw=[];for(const entry of entries){const def=window.MONAXIA_WAVES.ENEMY_TYPES[entry.enemy];for(let i=0;i<entry.count;i++)raw.push({enemy:entry.enemy,delay:randBetween(def.interval[0],def.interval[1])});}
if(!raw.length)return[];let total=raw.reduce((sum,e)=>sum+e.delay,0);const scale=total>19.5?19.5/total:1;let at=0;return raw.map((e,i)=>{at+=e.delay*scale;return{enemy:e.enemy,at:Math.max(0.05,at)};})}
function beginPhase(){state.phaseQueue=buildPhaseQueue(state.waveConfig,state.phaseIndex);state.phaseElapsed=0}
function startWave(){
  if(state.waveActive||state.waveIntroPending||!state.running||!$("upgradePanel").classList.contains("hidden")||!$("storyPanel").classList.contains("hidden")||!$("resultPanel").classList.contains("hidden"))return;
  if(state.mode==="story"&&state.wave>=5){endGame(true);return}
  clearTimeout(waveIntroTimer);
  state.wave++;
  state.waveIntroPending=true;
  state.weaponPurchasedThisWave=false;
  state.waveConfig=chooseWaveConfig(state.wave);
  state.isBossWave=!!state.waveConfig?.bossRandom;
  if(state.waveConfig&&state.waveConfig.bossRandom)state.waveConfig.compositions=[state.waveConfig.compositions[Math.floor(Math.random()*state.waveConfig.compositions.length)]];
  state.maxSimultaneous=state.waveConfig?(Array.isArray(state.waveConfig.maxSimultaneous)?Math.floor(randBetween(state.waveConfig.maxSimultaneous[0],state.waveConfig.maxSimultaneous[1]+1)):state.waveConfig.maxSimultaneous):5;
  state.phaseIndex=0;state.waveActive=false;state.phaseQueue=[];state.phaseElapsed=0;
  $("controls").classList.add("hidden");
  $("waveAnnouncementNumber").textContent=state.wave;
  $("waveAnnouncementCaption").textContent=window.MONAXIA_I18N?.t("wave.starting")||"DEFENSE START";
  $("waveAnnouncement").classList.toggle("is-boss",state.isBossWave);
  $("waveAnnouncement").classList.remove("hidden");
  updateHUD();
  waveIntroTimer=setTimeout(()=>{
    state.waveIntroPending=false;
    $("waveAnnouncement").classList.add("hidden");
    if(!state.running||!state.waveConfig||!$("upgradePanel").classList.contains("hidden")||!$("storyPanel").classList.contains("hidden")||!$("resultPanel").classList.contains("hidden"))return;
    state.waveActive=true;
    beginPhase();
    $("controls").classList.remove("hidden");
    updateHUD();
  },1400);
}
function enemyWaveGrowth(d,key,wave){const curve=d?.growthCurve?.[key];if(curve&&window.MONAXIA_WAVES?.growthCurveValue)return window.MONAXIA_WAVES.growthCurveValue(curve,wave);if(key==="defense")return Math.max(0,wave-1)*.2;return wave;}
function spawnEnemy(type){const d=window.MONAXIA_WAVES.ENEMY_TYPES[type]||window.MONAXIA_WAVES.ENEMY_TYPES.ground;const growth=enemyGrowthCorrection();const hp=d.hp*enemyWaveGrowth(d,"hp",state.wave)*growth*(d.growth?.hp??1);const defense=d.defense+enemyWaveGrowth(d,"defense",state.wave)*(d.growth?.defense??1);state.enemies.push({x:path[0].x,y:path[0].y,seg:0,speed:d.speed,hp,maxHp:hp,r:d.radius??(type.startsWith("boss")?12:(type.startsWith("elite")?8:5)),reward:d.reward,attack:d.attack*enemyWaveGrowth(d,"attack",state.wave)*growth*(d.growth?.attack??1),type,defense,armored:d.armored??(type==="heavy"||type.startsWith("boss")),range:d.range||0,attackSpeed:d.attackSpeed||0,fireInterval:d.fireInterval||0,bulletSpeed:d.bulletSpeed||0,stunResistance:d.stunResistance||0,damageType:d.damageType||"shooting",attackCooldown:randBetween(enemyAttackInterval({type})*.8,enemyAttackInterval({type})*1.2),specialCooldown:enemySpecialInterval({type}),attackPattern:0,phaseTriggered:false,chargeTriggered:false,attackWindup:0,attackWindupType:null,attackWindupAngle:0,attackWindupRange:0,attackWindupDamage:0,attackWindupKind:"ranged",attackState:"idle",attackStateTimer:0,chargePending:false,passedPlayer:false,hitInvuln:0,selfDestructTimer:null,selfDestructRadius:d.selfDestruct?.radius||0,selfDestructWarning:d.selfDestruct?.warning||0,selfDestructDamage:d.selfDestruct?.damage||d.attack} )}
function advanceEnemy(e,dt){path[path.length-1].x=Math.max(12,PLAYER.x-60);path[path.length-1].y=PLAYER.y;let remain=e.speed*dt;while(remain>0&&e.seg<path.length-1){const a=path[e.seg],b=path[e.seg+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),current=Math.hypot(e.x-a.x,e.y-a.y),need=len-current,step=Math.min(remain,need);e.x+=dx/len*step;e.y+=dy/len*step;remain-=step;if(step>=need-.001){e.seg++;if(e.seg>=path.length-1){e.x=b.x;e.y=b.y;return true}}}return false}
function distanceToPath(x,y){let best=999;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1);best=Math.min(best,Math.hypot(x-(a.x+t*dx),y-(a.y+t*dy)))}return best}
function heroMagazineCapacity(){return activeWeapon().mag+MOD_VALUES.magazine[modLevels.magazine||0]}
function activeWeapon(){return WEAPONS[state.weapon]||WEAPONS.assault}
function nearestEnemy(range){
  let target=null,best=Infinity;
  for(const e of state.enemies){const d=Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y);if(d<=range&&d<best){best=d;target=e}}
  return target;
}
function aimEnemy(range){
  let target=null,best=Infinity;
  const ax=state.aim.x,ay=state.aim.y;
  for(const e of state.enemies){
    const ex=e.x-PLAYER.x,ey=e.y-PLAYER.y,d=Math.hypot(ex,ey);
    if(d>range||d<1)continue;
    const forward=(ex*ax+ey*ay)/d;
    const perpendicular=Math.abs(ex*ay-ey*ax);
    if(forward<0.25||perpendicular>Math.max(5,d*.09))continue;
    if(d<best){best=d;target=e}
  }
  return target;
}
function fireHeroWeapon(){
  const w=activeWeapon();
  if(state.heroWeaponReload>0||state.heroWeaponCooldown>0)return;
  if(state.heroWeaponAmmo<=0){state.heroWeaponReload=weaponReloadSeconds(w);return}
  const aimLength=Math.hypot(state.aim.x,state.aim.y)||1;
  const aimX=state.aim.x/aimLength,aimY=state.aim.y/aimLength;
  state.heroWeaponAmmo--;
  state.heroWeaponCooldown=w.rate*(50/effectiveStat(state.playerStats.rate));
  const attackScale=effectiveStat(state.playerStats.attack)/20;
  const bulletSpeedScale=effectiveStat(state.playerStats.bulletSpeed)/50;
  const accuracy=effectiveStat(state.playerStats.accuracy);
  const baseSpread=w.spread*(1-clamp(accuracy/100,0,1));
  const pellets=w.pellets||1;
  for(let i=0;i<pellets;i++){
    const angle=Math.atan2(aimY,aimX)+(Math.random()-.5)*baseSpread;
    let damage=w.damage*attackScale;
    const critical=Math.random()<state.abilities.critRate/100;
    if(critical)damage*=1+state.abilities.critDamage/100;
    state.shots.push({x:PLAYER.x,y:PLAYER.y,damage,type:"hero",speed:w.bulletSpeed*bulletSpeedScale,dx:Math.cos(angle),dy:Math.sin(angle),penetration:state.abilities.penetration,hitTargets:[],critical});
    state.particles.push({x:PLAYER.x+state.aim.x*8,y:PLAYER.y+state.aim.y*8,vx:state.aim.x*20,vy:state.aim.y*20,life:.08,muzzle:true});
  }
  if(state.heroWeaponAmmo<=0)state.heroWeaponReload=weaponReloadSeconds(w);
}
function dodge(){
  if(!state.running||state.dodgeCooldown>0||state.dodgeTimer>0)return;
  const direction=state.moveRight?1:(state.moveLeft?-1:state.facing||1);
  state.dodgeDx=direction;state.dodgeDy=0;
  state.dodgeTimer=.12;state.dodgeCooldown=.8;
  flash(direction>0?"EVADE // RIGHT":"EVADE // LEFT");
}
function deployBarrier(){
  if(!state.running||state.defense.barrier<=0||state.defense.barrierActive)return;
  state.defense.barrier--;
  state.defense.barrierActive=true;
  state.barrierTimer=1.2;
  flash("BARRIER // LEFT ARM DEPLOYED");
}
function useSubweapon(){
  if(!state.subweapon||state.subweapon.ammo<=0)return flash("NO SUBWEAPON");
  const w=SUBWEAPONS[state.subweapon.key];
  const damage=w.damage*effectiveStat(state.playerStats.attack)/20;
  if(state.subweapon.key==="pile"){
    const target=nearestEnemy(w.range);
    if(!target)return flash("NO TARGET");
    for(const e of [...state.enemies]){
      if(Math.hypot(e.x-target.x,e.y-target.y)<=16&&Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<=w.range)hit(e,damage,0,true);
    }
    burst(target.x,target.y,16);
  }else if(state.subweapon.key==="rocket"){
    const targets=[...state.enemies].sort((a,b)=>Math.hypot(a.x-PLAYER.x,a.y-PLAYER.y)-Math.hypot(b.x-35,b.y-38));
    if(!targets.length)return flash("NO TARGET");
    for(let i=0;i<w.shots;i++){
      const target=targets[i%targets.length];
      const angle=Math.atan2(target.y-PLAYER.y,target.x-PLAYER.x)+(Math.random()-.5)*w.spread;
      state.shots.push({x:PLAYER.x,y:PLAYER.y,target,damage,type:"subRocket",speed:180,dx:Math.cos(angle),dy:Math.sin(angle),homing:w.homing,radius:w.radius,hitTargets:[]});
    }
  }else if(state.subweapon.key==="beam"){
    const ox=PLAYER.x,oy=PLAYER.y,dx=state.aim.x,dy=state.aim.y;
    for(const e of [...state.enemies]){
      const ex=e.x-ox,ey=e.y-oy,along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
      if(along>=0&&perp<=5)hit(e,damage,0);
    }
    state.particles.push({x:ox,y:oy,vx:dx*120,vy:dy*120,life:w.duration,beam:true,dx,dy});
  }
  state.subweapon=null;
  updateHUD();
}
function updateHeroWeapon(dt){
  if(state.heroWeaponCooldown>0)state.heroWeaponCooldown-=dt;
  if(state.heroWeaponReload>0){state.heroWeaponReload-=dt;if(state.heroWeaponReload<=0)state.heroWeaponAmmo=heroMagazineCapacity();return}
  if(state.firing)fireHeroWeapon();
}
function defeatEnemy(e){const i=state.enemies.indexOf(e);if(i>=0)state.enemies.splice(i,1);state.sp+=Math.round(e.reward);state.kills++;if(state.abilities.onKillHeal>0)state.hp=Math.min(state.maxHp,state.hp+state.maxHp*state.abilities.onKillHeal/100);burst(e.x,e.y,e.type.startsWith("boss")?18:e.type.startsWith("elite")?12:7)}
function hit(e,damage,splash,ignoreDefense=false){if(e.chargeInvulnerable)return;const reduced=ignoreDefense?Math.max(1,damage):Math.max(1,damage-e.defense);e.hp-=reduced;if(window.MONAXIA_FEATURES?.setDamage)window.MONAXIA_FEATURES.setDamage(reduced);state.particles.push({x:e.x,y:e.y,vx:(Math.random()-.5)*20,vy:(Math.random()-.5)*20,life:.12,hitSpark:true,critical:damage>reduced*1.25});if(state.abilities.burn>0){e.burnUntil=performance.now()/1000+3;e.burnDamage=state.playerStats.attack*(state.abilities.burn*.1);e.burnTick=0;}if(state.abilities.stun>0){e.stunAccum=(e.stunAccum||0)+state.abilities.stun;if(e.stunAccum>=e.stunResistance){e.stunUntil=performance.now()/1000+([0,.2,.3,.4,.5,.7][state.abilities.stun]||.2);e.stunAccum=0;e.stunFlash=.18;}}
if(splash)for(const o of [...state.enemies])if(o!==e&&Math.hypot(o.x-e.x,o.y-e.y)<splash){const splashDamage=Math.max(1,damage*.35-o.defense);o.hp-=splashDamage;if(window.MONAXIA_FEATURES?.setDamage)window.MONAXIA_FEATURES.setDamage(splashDamage);state.particles.push({x:o.x,y:o.y,vx:(Math.random()-.5)*18,vy:(Math.random()-.5)*18,life:.1,hitSpark:true});if(o.hp<=0)defeatEnemy(o)}if(e.hp<=0)defeatEnemy(e)}
function burst(x,y,n){for(let i=0;i<n;i++)state.particles.push({x,y,vx:(Math.random()-.5)*35,vy:(Math.random()-.5)*35,life:.3+Math.random()*.25})}
function reloadSeconds(){const r=effectiveStat(state.playerStats.reload);return clamp(1.8*(50/r),.25,4);}
function damagePlayer(raw,type,sourceX=PLAYER.x,sourceY=PLAYER.y){if(state.dodgeTimer>0||state.hitInvuln>0)return;if(state.defense.barrierActive){state.defense.barrierActive=false;state.barrierTimer=.35;state.hitStop=.03;state.screenShake=Math.max(state.screenShake,.05);flash("BARRIER // BLOCKED");return;}state.hurtTimer=.28;state.hitInvuln=.22;state.hitStop=.055;state.screenShake=.11;const dx=PLAYER.x-sourceX,dy=PLAYER.y-sourceY,len=Math.hypot(dx,dy)||1;const knockback=type==="melee"?20:8;state.knockbackX=dx/len*knockback;state.knockbackY=dy/len*knockback;let damage=raw;const reduction=(type==="melee"?state.abilities.meleeReduction:state.abilities.shootReduction);damage*=1-reduction/100;state.hp-=damage;flash("BASE DAMAGE -"+Math.ceil(damage));if(state.hp<=0){if(!state.defense.revivalUsed&&state.defense.revivalLevel>0){state.defense.revivalUsed=true;state.hp=state.maxHp*state.defense.revivalLevel/100;flash("REVIVAL // "+state.defense.revivalLevel+"% HP");}else endGame(false)}}
function enemyAttackInterval(e){
  const d=window.MONAXIA_WAVES?.ENEMY_TYPES?.[e.type];
  if(!d)return 1;
  // attackInterval is measured in frames: lower value = faster attack.
  // 60 frames = 1 second at the game's target update rate.
  return clamp(d.attackInterval/60,.05,3);
}
function enemyProjectileSpeed(e,fallback=110){
  const d=window.MONAXIA_WAVES?.ENEMY_TYPES?.[e.type];
  return d&&d.bulletSpeed>0?d.bulletSpeed*4:fallback;
}
function enemySpecialInterval(e){
  const d=window.MONAXIA_WAVES?.ENEMY_TYPES?.[e.type];
  const s=window.MONAXIA_WAVES?.ENEMY_SPECIALS?.[e.type];
  return s?.specialInterval??(d?.specialInterval??enemyAttackInterval(e)*4);
}
function enemySpecialData(e){
  return window.MONAXIA_WAVES?.ENEMY_SPECIALS?.[e.type]||null;
}
function enemyBasicAttack(e){
  const data=window.MONAXIA_WAVES?.ENEMY_TYPES?.[e.type]?.basicAttack;
  if(!data)return;
  if(data.type==="projectile"){
    const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
    state.enemyProjectiles.push({
      x:e.x,y:e.y,dx:Math.cos(a),dy:Math.sin(a),
      speed:data.speed??enemyProjectileSpeed(e),
      damage:e.attack*(data.damage??1),
      type:e.type,kind:data.kind||"ranged"
    });
  }else if(data.type==="melee"){
    if(Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<=data.range+(e.r||5)){
      damagePlayer(e.attack*(data.damage??1),"melee",e.x,e.y);
    }
  }
}
function fireEnemy(e,damage=e.attack,speed=enemyProjectileSpeed(e),kind="ranged"){
  const angle=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
  state.enemyProjectiles.push({x:e.x,y:e.y,dx:Math.cos(angle),dy:Math.sin(angle),speed,damage,type:e.type,kind});
}
function spawnInterceptableMissile(e,damage,speed=enemyProjectileSpeed(e,145),spread=.25){
  const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x)+(Math.random()-.5)*spread;
  state.enemyProjectiles.push({x:e.x,y:e.y,dx:Math.cos(a),dy:Math.sin(a),speed,damage,type:e.type,kind:"interceptable",hp:1,interceptable:true,missileLife:5});
}
function spawnSpecialProjectile(e,data,angle){
  const count=data.count||1;
  for(let i=0;i<count;i++){
    const offset=count===1?0:(i-(count-1)/2)*(data.spread/(count-1));
    const aa=angle+offset;
    state.enemyProjectiles.push({x:e.x,y:e.y,dx:Math.cos(aa),dy:Math.sin(aa),speed:data.speed,damage:e.attack*data.damage,type:e.type,kind:data.kind||"ranged"});
  }
}
function eliteAttack(e){
  const data=enemySpecialData(e);if(!data)return;e.attackState="special";
  const pattern=e.attackPattern=(e.attackPattern||0)%data.attacks.length;e.attackPattern++;
  const attack=data.attacks[pattern];
  const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
  if(attack.type==="projectile"){
    spawnSpecialProjectile(e,attack,a);
    e.attackState="idle";
    flash(e.type==="eliteS"?"ELITE SHOOTER // LASER":"ELITE MELEE // PROJECTILES");
  }else if(attack.type==="beam"){
    e.beamWarning=attack.warning;e.beamAngle=a;e.beamDamage=attack.damage;e.beamWidth=attack.width;e.beamLife=attack.life;
    flash("ELITE SHOOTER // BEAM WARNING");
  }else if(attack.type==="missile"){
    for(let i=0;i<attack.count;i++)spawnInterceptableMissile(e,e.attack*attack.damage,attack.speed,attack.spread);
    e.attackState="idle";
    flash("ELITE SHOOTER // MISSILES");
  }else if(attack.type==="sword"){
    e.swordWarning=attack.warning;e.swordDamage=attack.damage;e.swordRange=attack.range;e.swordWidth=attack.width;e.swordLife=attack.life;
    flash("ELITE MELEE // SWORD BEAM");
  }else if(attack.type==="slash"){
    e.slashCount=attack.count;e.slashTimer=attack.interval;e.slashDamage=attack.damage;e.slashRange=attack.range;
    flash("ELITE MELEE // SLASH COMBO");
  }else if(attack.type==="thrust"){
    e.thrustWarning=attack.warning;e.thrustSpeed=attack.speed;e.thrustDuration=attack.duration;e.thrustDamage=attack.damage;
    e.thrustDx=Math.cos(a);e.thrustDy=Math.sin(a);
    flash("ELITE MELEE // THRUST WARNING");
  }
}
function bossSpecial(e){
  const data=enemySpecialData(e);if(!data)return;e.attackState="special";
  const pattern=e.attackPattern=(e.attackPattern||0)%data.attacks.length;e.attackPattern++;
  const attack=data.attacks[pattern],a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
  if(attack.type==="projectile"){
    spawnSpecialProjectile(e,attack,a);
    e.attackState="idle";
    flash(e.type==="bossH"?"HEAVY BOSS // SPECIAL":e.type==="bossS"?"SHOOTING BOSS // BURST":"MELEE BOSS // LASER GATLING");
  }else if(attack.type==="missile"){
    for(let i=0;i<attack.count;i++)spawnInterceptableMissile(e,e.attack*attack.damage,attack.speed,attack.spread);
    flash("BOSS // MISSILES");
  }else if(attack.type==="beam"){
    e.bossBeamWarning=attack.warning;e.bossBeamAngle=a;e.bossBeamDamage=attack.damage;e.bossBeamWidth=attack.width;e.bossBeamLife=attack.life;
    flash("BOSS // BEAM WARNING");
  }else if(attack.type==="swordCombo"){
    e.swordComboWarning=attack.warning;e.swordComboTimer=0;e.swordComboCount=attack.count;e.swordComboDamage=attack.damage;e.swordComboRange=attack.range;e.swordComboPerp=attack.perp;e.swordComboInterval=attack.interval;e.swordComboLife=attack.life;
    flash("MELEE BOSS // BEAM SWORD");
  }else if(attack.type==="thrust"){
    e.bossThrustWarning=attack.warning;e.bossThrustSpeed=attack.speed;e.bossThrustDuration=attack.duration;e.bossThrustDamage=attack.damage;
    e.bossThrustDx=Math.cos(a);e.bossThrustDy=Math.sin(a);
    flash("MELEE BOSS // THRUST WARNING");
  }
}
function updateEnemyAttacks(dt){
  for(const e of state.enemies){
    const dist=Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y);
    if(e.attackState!=="idle"){
      e.attackStateTimer=(e.attackStateTimer||0)+dt;
      if(e.attackStateTimer>2.5&&!e.chargeInvulnerable&&!e.attackWindup&&!e.beamWarning&&!e.bossBeamWarning&&!e.swordWarning&&!e.thrustWarning&&!e.slashTimer&&!e.swordComboCount&&!e.bossThrustTimer){
        e.attackState="idle";e.attackStateTimer=0;
      }
    }else e.attackStateTimer=0;
    if(e.attackWindup>0){
      e.attackWindup-=dt;
      if(e.attackWindup<=0){
        if(e.attackWindupType==="melee") enemyBasicAttack(e);
        else {
          const a=e.attackWindupAngle;
          state.enemyProjectiles.push({x:e.x,y:e.y,dx:Math.cos(a),dy:Math.sin(a),speed:e.attackWindupSpeed??enemyProjectileSpeed(e),damage:e.attackWindupDamage||e.attack,type:e.type,kind:e.attackWindupKind||"ranged"});
        }
        e.attackWindupType=null;
      }
      continue
    }
    if(e.specialCooldown!==undefined&&e.specialCooldown<90)e.specialCooldown=Math.max(0,e.specialCooldown-dt);
    if(e.dissipateTimer!==undefined){e.dissipateTimer-=dt;if(e.dissipateTimer<=0){const i=state.enemies.indexOf(e);if(i>=0)state.enemies.splice(i,1);continue}}
    if(e.chargeWarning){e.chargeWarning-=dt;if(e.chargeWarning<=0){const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x),charge=enemySpecialData(e)?.charge||{};e.attackState="charge";e.chargeInvulnerable=true;e.chargeTimer=charge.duration??.65;e.chargeSpeed=charge.speed??520;e.chargeDamage=charge.damage??2;e.chargeDx=Math.cos(a);e.chargeDy=Math.sin(a);flash("SHOOTING BOSS // CHARGE");}continue}
    if(e.chargeInvulnerable){e.chargeTimer-=dt;e.x+=e.chargeDx*e.chargeSpeed*dt;e.y+=e.chargeDy*e.chargeSpeed*dt;if(Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<10){if(state.defense.barrierActive){state.defense.barrierActive=false;state.barrierTimer=.35;flash("BARRIER // CHARGE BLOCKED")}else damagePlayer(e.attack*(e.chargeDamage??2),"bossCharge",e.x,e.y);e.chargeInvulnerable=false;e.chargeSpeed=0;e.chargeTimer=0;e.attackState="idle";continue}if(e.chargeTimer<=0){e.chargeInvulnerable=false;e.chargeSpeed=0;e.attackState="idle"}continue}
    if((e.type==="bossH"||e.type==="bossS"||e.type==="bossM")&&e.hp<e.maxHp*.5&&!e.phaseTriggered){e.phaseTriggered=true;e.defense*=.7;e.stunResistance*=.7;if(e.type==="bossH")e.attack*=2;if(e.type==="bossM")e.attack*=1.5;e.specialCooldown=1;flash("BOSS // SECOND PHASE");}
    if(e.type==="bossS"&&e.hp<e.maxHp*.5&&e.specialCooldown<=0&&e.attackState==="idle"){
      e.specialCooldown=enemySpecialInterval(e);
      bossSpecial(e);
      e.chargePending=!!e.bossBeamWarning;
      continue
    }
    if(e.type==="bossS"&&e.bossBeamWarning){
      e.attackState="beam";e.bossBeamWarning-=dt;
      if(e.bossBeamWarning<=0){
        const aa=e.bossBeamAngle,dx=Math.cos(aa),dy=Math.sin(aa),ex=PLAYER.x-e.x,ey=PLAYER.y-e.y;
        const along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
        if(along>=0&&perp<=(e.bossBeamWidth??9))damagePlayer(e.attack*(e.bossBeamDamage??1.35),"ranged",e.x,e.y);
        state.particles.push({x:e.x,y:e.y,vx:0,vy:0,life:e.bossBeamLife??.28,enemyBeam:true,dx,dy});e.bossBeamWarning=0;e.attackState="idle";if(e.chargePending){e.chargePending=false;e.chargeWarning=enemySpecialData(e)?.charge?.warning??.45;flash("SHOOTING BOSS // CHARGE WARNING");}
      }
      continue
    }
    if(e.type==="bossH"&&e.specialCooldown<=0){e.specialCooldown=enemySpecialInterval(e);bossSpecial(e);continue}
    if(e.type==="bossM"&&e.specialCooldown<=0){e.specialCooldown=enemySpecialInterval(e);bossSpecial(e);continue}
    if(e.type==="eliteS"&&e.beamWarning){
      e.beamWarning-=dt;
      if(e.beamWarning<=0){
        const a=e.beamAngle,dx=Math.cos(a),dy=Math.sin(a);
        const ex=PLAYER.x-e.x,ey=PLAYER.y-e.y,along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
        if(along>=0&&perp<=(e.beamWidth??7))damagePlayer(e.attack*(e.beamDamage??1.15),"ranged",e.x,e.y);
        state.particles.push({x:e.x,y:e.y,vx:0,vy:0,life:e.beamLife??.25,enemyBeam:true,dx,dy});
        e.attackState="idle";
      }
      continue
    }
    if(e.type==="eliteM"&&e.swordWarning){
      e.swordWarning-=dt;
      if(e.swordWarning<=0){
        const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x),dx=Math.cos(a),dy=Math.sin(a);
        const ex=PLAYER.x-e.x,ey=PLAYER.y-e.y,along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
        if(along>=0&&along<=(e.swordRange??48)&&perp<=(e.swordWidth??10))damagePlayer(e.attack*(e.swordDamage??1.1),"melee",e.x,e.y);
        state.particles.push({x:e.x,y:e.y,vx:0,vy:0,life:e.swordLife??.2,enemySword:true,dx,dy});
        e.attackState="idle";
      }
      continue
    }
    if(e.type==="eliteM"&&e.slashTimer!==undefined){
      e.slashTimer-=dt;
      if(e.slashTimer<=0){
        if(e.slashCount>0){
          if(dist<=(e.slashRange??44))damagePlayer(e.attack*(e.slashDamage??.55),"melee",e.x,e.y);
          e.slashCount--;
          if(e.slashCount>0)e.slashTimer=e.slashInterval??.16;
          else {delete e.slashTimer;e.attackState="idle";}
        }else {delete e.slashTimer;e.attackState="idle";}
      }
      continue
    }
    if(e.type==="eliteM"&&e.thrustWarning){
      e.thrustWarning-=dt;
      if(e.thrustWarning<=0){
        e.thrustInvulnerable=false;
        e.thrustTimer=.28;e.thrustSpeed=420;
      }
      continue
    }
    if(e.type==="eliteM"&&e.thrustTimer){
      e.thrustTimer-=dt;e.x+=e.thrustDx*e.thrustSpeed*dt;e.y+=e.thrustDy*e.thrustSpeed*dt;
      if(Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<10){
        damagePlayer(e.attack*1.35,"melee",e.x,e.y);e.thrustTimer=0;e.thrustSpeed=0;continue
      }
      if(e.thrustTimer<=0){e.thrustSpeed=0;e.attackState="idle";}
      continue
    }
    if(e.type==="bossM"&&e.swordComboWarning){
      e.swordComboWarning-=dt;
      if(e.swordComboWarning<=0){e.swordComboWarning=0;e.swordComboTimer=0}
      continue
    }
    if(e.type==="bossM"&&e.swordComboCount>0){
      e.swordComboTimer-=dt;
      if(e.swordComboTimer<=0){
        const aa=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x),dx=Math.cos(aa),dy=Math.sin(aa),ex=PLAYER.x-e.x,ey=PLAYER.y-e.y;
        const along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
        if(along>=0&&along<=(e.swordComboRange??58)&&perp<=(e.swordComboPerp??12))damagePlayer(e.attack*(e.swordComboDamage??.5),"melee",e.x,e.y);
        state.particles.push({x:e.x,y:e.y,vx:0,vy:0,life:e.swordComboLife??.16,enemySword:true,dx,dy});
        e.swordComboCount--;e.swordComboTimer=e.swordComboCount>0?(e.swordComboInterval??.16):999;
        if(e.swordComboCount<=0){delete e.swordComboCount;delete e.swordComboTimer;e.attackState="idle"}
      }
      continue
    }
    if(e.type==="bossM"&&e.bossThrustWarning){
      e.bossThrustWarning-=dt;
      if(e.bossThrustWarning<=0){
        e.bossThrustTimer=e.bossThrustDuration??.32;e.bossThrustSpeed=e.bossThrustSpeed??500;
      }
      continue
    }
    if(e.type==="bossM"&&e.bossThrustTimer){
      e.bossThrustTimer-=dt;e.x+=e.bossThrustDx*e.bossThrustSpeed*dt;e.y+=e.bossThrustDy*e.bossThrustSpeed*dt;
      if(Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<10){
        damagePlayer(e.attack*(e.bossThrustDamage??1.5),"melee",e.x,e.y);e.bossThrustTimer=0;e.bossThrustSpeed=0;continue
      }
      if(e.bossThrustTimer<=0){e.bossThrustSpeed=0;e.attackState="idle";}
      continue
    }
    if(e.type==="bossM"&&e.bossBeamWarning){
      e.bossBeamWarning-=dt;
      if(e.bossBeamWarning<=0){
        const aa=e.bossBeamAngle,dx=Math.cos(aa),dy=Math.sin(aa),ex=PLAYER.x-e.x,ey=PLAYER.y;
        const along=ex*dx+ey*dy,perp=Math.abs(ex*dy-ey*dx);
        if(along>=0&&perp<=(e.bossBeamWidth??10))damagePlayer(e.attack*(e.bossBeamDamage??1.2),"melee",e.x,e.y);
        state.particles.push({x:e.x,y:e.y,vx:0,vy:0,life:e.bossBeamLife??.22,enemyBeam:true,dx,dy});
        e.attackState="idle";
      }
      continue
    }
    if(e.type==="bossM"&&e.hp<e.maxHp*.5&&!e.phaseTriggered){
      e.phaseTriggered=true;e.defense*=.7;e.attack*=1.5;
      const split=enemySpecialData(e)?.split||{};
      flash("MELEE BOSS // SPLIT");
      for(let i=0;i<(split.count??3);i++){
        const child={...e,type:"bossM",x:e.x+(i-1)*12,y:e.y+((i%2)*10-5),hp:e.maxHp*(split.hpRatio??.28),maxHp:e.maxHp*(split.hpRatio??.28),r:9,defense:e.defense*(split.defenseRatio??.8),attack:e.attack*(split.attackRatio??.7),splitCount:0,phaseTriggered:true,attackCooldown:.5,specialCooldown:99,dissipateTimer:split.dissipate??1.2};
        state.enemies.push(child)
      }
      const idx=state.enemies.indexOf(e);if(idx>=0)state.enemies.splice(idx,1);continue
    }
    if(e.range>0){
      e.attackCooldown-=dt;
      if(e.attackCooldown<=0&&dist<=e.range+30&&e.attackState==="idle"){
        if(e.type==="eliteS"||e.type==="eliteM")eliteAttack(e);
        else if(e.type==="heavy"&&e.hp<e.maxHp*.5){}
        else {
          const basic=window.MONAXIA_WAVES?.ENEMY_TYPES?.[e.type]?.basicAttack;
          if(basic?.type==="melee"||basic?.type==="projectile"){
            const isMelee=basic.type==="melee";
            e.attackWindupType=isMelee?"melee":"ranged";
            e.attackWindup=isMelee?.12:.18;
            e.attackWindupAngle=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
            e.attackWindupRange=basic.range??e.range;
            e.attackWindupDamage=e.attack*(basic.damage??1);
            e.attackWindupSpeed=basic.speed??enemyProjectileSpeed(e);
            e.attackWindupKind=basic.kind||"ranged";
            flash(isMelee?"ENEMY // MELEE WARNING":"ENEMY // FIRE WARNING");
          }
        }
        e.attackCooldown=randBetween(enemyAttackInterval(e)*.85,enemyAttackInterval(e)*1.15);
      }
    }
    if(e.type==="heavy"&&e.hp<e.maxHp*.5&&e.specialCooldown<=0){e.specialCooldown=enemySpecialInterval(e);const special=enemySpecialData(e)?.attacks?.[0];for(let i=0;i<(special?.count??3);i++)spawnInterceptableMissile(e,e.attack*(special?.damage??.7),special?.speed??enemyProjectileSpeed(e,170),special?.spread??.3);flash("HEAVY // INTERCEPTABLE MISSILES");}
  }
  const rearThreatCount=state.enemies.filter(e=>e.passedPlayer&&e.x<PLAYER.x).length;
  if(rearThreatCount>0&&state.rearThreatCount===0&&state.rearThreatCooldown<=0){
    flash("REAR THREAT // ENEMY BEHIND");
    state.rearThreatCooldown=1.2;
  }
  state.rearThreatCount=rearThreatCount;
  for(const p of [...state.enemyProjectiles]){
    if(p.missileLife!==undefined){p.missileLife-=dt;if(p.missileLife<=0){state.enemyProjectiles.splice(state.enemyProjectiles.indexOf(p),1);continue}}
    p.x+=p.dx*p.speed*dt;p.y+=p.dy*p.speed*dt;
    if(Math.hypot(p.x-PLAYER.x,p.y-PLAYER.y)<7){if(p.kind==="charge"&&state.defense.barrierActive){state.defense.barrierActive=false;state.barrierTimer=.35;flash("BARRIER // CHARGE BLOCKED")}else damagePlayer(p.damage,p.kind==="charge"?"bossCharge":"ranged",p.x,p.y);state.enemyProjectiles.splice(state.enemyProjectiles.indexOf(p),1);continue}
    if(p.x<-20||p.x>W+20||p.y<-20||p.y>H+20)state.enemyProjectiles.splice(state.enemyProjectiles.indexOf(p),1);
  }
}
function weaponReloadSeconds(w){const r=effectiveStat(state.playerStats.reload);return clamp(w.reload*(50/r),.3,5);}
function applyAbility(key,level){const value=ABILITY_VALUES[key]?.[level]??0;if(key in state.abilities)state.abilities[key]=Math.max(state.abilities[key],value);else if(key==="barrier")state.defense.barrier=Math.min(3,state.defense.barrier+level);else if(key==="revival")state.defense.revivalLevel=Math.max(state.defense.revivalLevel,value);else if(key==="nextWaveDouble")state.special.nextWaveDoubleTarget=state.wave+1;else if(key==="extraCandidates")state.special.extraCandidates=true;else if(key==="reroll")state.special.rerollUsed=0;else if(key==="appearanceUp")state.special.appearanceAdjustments.STATUS+=5;else if(key==="appearanceDown")state.special.appearanceAdjustments.ABILITY-=5;}
function currentLevelFor(key){return modLevels[key]||0;}
function showUpgrades(){
  $("shopView").classList.add("hidden");
  $("upgradeView").classList.remove("hidden");
  const box=$("upgradeChoices"),utility=$("upgradeUtility");
  box.innerHTML="";utility.innerHTML="";
  const doubleNow=state.special.nextWaveDoubleTarget===state.wave;
  const count=doubleNow?2:(state.special.extraCandidates?5:4);
  makeModificationChoices(count).forEach(u=>{
    const current=currentLevelFor(u.key);
    const effectiveLevel=keyIsStatus(u.key)?(u.level===current?Math.min(5,current+1):Math.max(current,u.level)):u.level;
    const value=keyIsStatus(u.key)?MOD_VALUES[u.key][effectiveLevel]:ABILITY_VALUES[u.key]?.[effectiveLevel]??u.level;
    const b=document.createElement("button");
    b.className="upgrade-choice";
    const suffix=keyIsStatus(u.key)?"+"+value:""+abilityDisplay(u.key,value);
    b.innerHTML="<b>"+MOD_NAMES[u.key]+" / Lv."+u.level+"</b><span>"+(keyIsStatus(u.key)?"現在 Lv."+current+" → 取得後 Lv."+effectiveLevel:"取得効果")+"</span><em>"+suffix+"</em>";
    b.addEventListener("click",()=>applyUpgrade(u));
    box.appendChild(b);
  });
  if(state.special.rerollUsed<5){
    const rb=document.createElement("button");
    rb.className="upgrade-utility";
    const cost=100*Math.pow(2,state.special.rerollUsed);
    rb.textContent="REROLL // "+cost+" SP";
    rb.disabled=state.sp<cost;
    rb.addEventListener("click",()=>{
      if(state.sp<cost)return flash("SP不足");
      state.sp-=cost;state.special.rerollUsed++;showUpgrades();
    });
    utility.appendChild(rb);
  }
  $("upgradeSub").textContent="WAVE "+state.wave+" CLEAR // SELECT 1 / "+count;
  $("controls").classList.add("hidden");
  $("upgradePanel").classList.remove("hidden");
  updateHUD();
}
function openShop(){
  if($("upgradePanel").classList.contains("hidden"))return;
  $("upgradeView").classList.add("hidden");
  $("shopView").classList.remove("hidden");
  renderShop();
}
function closeShop(){
  $("shopView").classList.add("hidden");
  $("upgradeView").classList.remove("hidden");
}
function renderShop(){
  const defenseList=$("shopDefenseList"),supportList=$("shopSupportList");
  defenseList.innerHTML="";supportList.innerHTML="";
  $("shopSp").textContent=Math.floor(state.sp);
  const items=[
    {key:"barrier",group:"defense",name:"バリアセル",description:"保管バリアを1層補充（最大3層）",cost:350},
    {key:"armor",group:"defense",name:"複合装甲プレート",description:"被ダメージ軽減を強化",cost:500},
    {key:"mobility",group:"support",name:"駆動補助サーボ",description:"移動速度を強化",cost:450},
  ];
  const stateFor=(key)=>{
    if(key==="barrier")return state.defense.barrier>=3?"最大":"購入";
    if(key==="armor")return state.abilities.shootReduction>=30&&state.abilities.meleeReduction>=30?"最大":"購入";
    if(key==="mobility")return state.walkSpeed>=140?"最大":"購入";
    return "購入";
  };
  items.forEach(item=>{
    const list=item.group==="defense"?defenseList:supportList;
    const status=stateFor(item.key);
    const atLimit=status!=="購入";
    const b=document.createElement("button");
    b.className="shop-item"+(atLimit?" equipped":"");
    b.disabled=atLimit||state.sp<item.cost;
    b.innerHTML="<span class='shop-item-copy'><b>"+item.name+"</b><small>"+item.description+"</small></span><strong>"+item.cost+" SP</strong><span class='shop-buy-label'>"+(atLimit?status:state.sp<item.cost?"SP不足":"購入")+"</span>";
    b.addEventListener("click",()=>{purchaseSupport(item.key);renderShop()});
    list.appendChild(b);
  });
  $("shopMessage").textContent="サポート設備はインターミッション中に購入できます。効果は上限に達すると購入できません。";
}
function purchaseSupport(key){
  const catalog={
    barrier:{cost:350,canBuy:()=>state.defense.barrier<3,apply:()=>{state.defense.barrier=Math.min(3,state.defense.barrier+1)}},
    armor:{cost:500,canBuy:()=>state.abilities.shootReduction<30||state.abilities.meleeReduction<30,apply:()=>{state.abilities.shootReduction=Math.min(30,state.abilities.shootReduction+5);state.abilities.meleeReduction=Math.min(30,state.abilities.meleeReduction+5)}},
    mobility:{cost:450,canBuy:()=>state.walkSpeed<140,apply:()=>{state.walkSpeed=Math.min(140,state.walkSpeed+8)}},
  };
  const item=catalog[key];
  if(!item||!item.canBuy())return flash("SUPPORT MODULE // LIMIT REACHED");
  if(state.sp<item.cost)return flash("SP不足");
  state.sp-=item.cost;item.apply();flash("SUPPORT MODULE INSTALLED");updateHUD();
}
function keyIsStatus(key){return key in MOD_VALUES}
function abilityDisplay(key,value){if(["shootReduction","meleeReduction","hpRegen","onKillHeal","critRate","critDamage"].includes(key))return "+"+value+"%";if(key==="penetration"||key==="burn"||key==="stun"||key==="barrier")return "+"+value;if(key==="revival")return "復活時HP "+value+"%";return "有効";}
function applyUpgrade(mod){const current=modLevels[mod.key]||0;if(keyIsStatus(mod.key)){const maxLevel=mod.key==="magazine"?3:5;if(mod.level===current)modLevels[mod.key]=Math.min(maxLevel,current+1);else if(mod.level>current)modLevels[mod.key]=mod.level;else return flash("LOWER LEVEL // NO CHANGE");}else{applyAbility(mod.key,mod.level);}const oldMax=state.maxHp;rebuildPlayerStats();if(mod.key==="hp")state.hp=Math.min(state.maxHp,state.hp+(state.maxHp-oldMax));state.enhance++;updateHUD();$("statPanel").classList.add("hidden");$("shopView").classList.add("hidden");$("upgradePanel").classList.add("hidden");$("upgradeView").classList.remove("hidden");$("controls").classList.add("hidden");flash("MOD INSTALLED // "+MOD_NAMES[mod.key]+" Lv."+modLevels[mod.key]);if(state.mode==="story"){if(state.wave>=5){endGame(true);return}showStory(state.wave)}else{startWave()}}
function update(dt){if(!state.running)return;if(state.hitStop>0){state.hitStop=Math.max(0,state.hitStop-dt);state.screenShake=Math.max(0,state.screenShake-dt*1.8);return;}
if(state.waveActive){state.phaseElapsed+=dt;state.hp=Math.min(state.maxHp,state.hp+state.maxHp*(state.abilities.hpRegen/100)*dt);const next=state.phaseQueue[0];if(next&&state.enemies.length<state.maxSimultaneous&&state.phaseElapsed>=next.at){spawnEnemy(next.enemy);state.phaseQueue.shift()}if(!next&&state.enemies.length===0){const nextPhase=state.phaseIndex+1;const hasNext=state.waveConfig&&state.waveConfig.compositions.some(name=>window.MONAXIA_WAVES.COMPOSITIONS[name].phases[nextPhase]);if(hasNext){state.phaseIndex=nextPhase;beginPhase()}else{state.waveActive=false;state.sp+=Math.round((25+state.wave*8));flash("WAVE CLEAR // ENHANCEMENT READY");showUpgrades()}}}
for(const e of [...state.enemies]){
  const now=performance.now()/1000;
  if(e.stunUntil&&now<e.stunUntil)continue;
  if(e.burnUntil&&now<e.burnUntil){e.burnTick=(e.burnTick||0)+dt;if(e.burnTick>=.5){e.burnTick=0;e.hp-=Math.max(1,e.burnDamage-e.defense*.25);if(e.hp<=0){defeatEnemy(e);continue}}}
  if(e.selfDestructTimer!==null&&e.selfDestructTimer!==undefined){
    e.selfDestructTimer-=dt;
    if(e.selfDestructTimer<=0){
      const i=state.enemies.indexOf(e);if(i>=0)state.enemies.splice(i,1);
      damagePlayer(e.selfDestructDamage??e.attack,e.damageType==="shooting"?"ranged":"melee",e.x,e.y);
      burst(e.x,e.y,e.type==="large"?18:e.type==="medium"?12:8);
      if(!state.running)return;
      continue;
    }
  }else if(e.selfDestructRadius>0&&Math.hypot(e.x-PLAYER.x,e.y-PLAYER.y)<=e.selfDestructRadius+8){
    e.selfDestructTimer=e.selfDestructWarning||.25;
    e.speed=0;
    flash((e.type==="small"?"SMALL":e.type==="medium"?"MEDIUM":"LARGE")+" SELF-DESTRUCT // WARNING");
    continue;
  }
  if(e.passedPlayer){
    const dx=PLAYER.x-e.x,dy=PLAYER.y-e.y,dist=Math.hypot(dx,dy)||1;
    const stopRange=e.range>0?e.range:0;
    if(dist>stopRange){
      const step=Math.min(e.speed*dt,dist-stopRange);
      e.x+=dx/dist*step;e.y+=dy/dist*step;
    }
  }else if(advanceEnemy(e,dt)){
    if(e.selfDestructRadius>0){e.selfDestructTimer=e.selfDestructWarning||.25;e.speed=0;continue}
    e.passedPlayer=true;
    e.seg=path.length-1;
    e.attackCooldown=Math.min(e.attackCooldown??.1,.1);
  }
}
updateEnemyAttacks(dt);
if(state.dodgeCooldown>0)state.dodgeCooldown=Math.max(0,state.dodgeCooldown-dt);if(state.hitInvuln>0)state.hitInvuln=Math.max(0,state.hitInvuln-dt);
if(state.hurtTimer>0)state.hurtTimer=Math.max(0,state.hurtTimer-dt);
if(state.barrierTimer>0)state.barrierTimer=Math.max(0,state.barrierTimer-dt);if(state.barrierTimer<=0)state.defense.barrierActive=false;if(state.rearThreatCooldown>0)state.rearThreatCooldown=Math.max(0,state.rearThreatCooldown-dt);
{
  const inputDir=(state.moveRight?1:0)-(state.moveLeft?1:0);
  state.moveVelocity=inputDir*state.walkSpeed;
  if(inputDir!==0)state.facing=inputDir;
  const previousX=PLAYER.x;
  const rightWall=PLAYER_RIGHT_WALL;
  PLAYER.x=clamp(PLAYER.x+state.moveVelocity*dt,48,rightWall);
  const actualDx=PLAYER.x-previousX;
  state.worldScroll+=actualDx*.42;
  if(Math.abs(state.moveVelocity)>0)state.walkPhase+=dt*10;
  else state.walkPhase+=dt*1.5;
}
if(state.dodgeTimer>0){
  const dodgeSpeed=64/.12;
  PLAYER.x+=state.dodgeDx*dodgeSpeed*dt;PLAYER.y+=state.dodgeDy*dodgeSpeed*dt;
  PLAYER.x=clamp(PLAYER.x,48,PLAYER_RIGHT_WALL);PLAYER.y=clamp(PLAYER.y,32,H-32);
  state.dodgeTimer=Math.max(0,state.dodgeTimer-dt);
}
if(Math.abs(state.knockbackX)>0.01||Math.abs(state.knockbackY)>0.01){PLAYER.x=clamp(PLAYER.x+state.knockbackX*dt,48,PLAYER_RIGHT_WALL);PLAYER.y=clamp(PLAYER.y+state.knockbackY*dt,32,H-32);const kbDecay=Math.max(0,1-dt*10);state.knockbackX*=kbDecay;state.knockbackY*=kbDecay;}else{state.knockbackX=0;state.knockbackY=0;}
if(state.screenShake>0)state.screenShake=Math.max(0,state.screenShake-dt*1.8);
updateHeroWeapon(dt);
for(const s of [...state.shots]){
  if(s.type==="subRocket"&&s.target&&state.enemies.includes(s.target)){
    const tx=s.target.x-s.x,ty=s.target.y-s.y,d=Math.hypot(tx,ty)||1;
    const turn=Math.min(1,s.homing*dt);
    s.dx=s.dx*(1-turn)+(tx/d)*turn;s.dy=s.dy*(1-turn)+(ty/d)*turn;
    const l=Math.hypot(s.dx,s.dy)||1;s.dx/=l;s.dy/=l;
  }
  const step=s.speed*dt;s.x+=s.dx*step;s.y+=s.dy*step;
  if(s.type==="hero"){
    let intercepted=null;
    for(const p of state.enemyProjectiles){if(p.interceptable&&Math.hypot(p.x-s.x,p.y-s.y)<7){intercepted=p;break}}
    if(intercepted){state.enemyProjectiles.splice(state.enemyProjectiles.indexOf(intercepted),1);burst(intercepted.x,intercepted.y,4);flash("MISSILE // INTERCEPTED");state.shots.splice(state.shots.indexOf(s),1);continue}
  }
  let impacted=null;for(const e of state.enemies){if(s.hitTargets.includes(e))continue;if(Math.hypot(e.x-s.x,e.y-s.y)<7){impacted=e;break}}if(impacted){
    if(s.type==="subRocket"){
      for(const e of [...state.enemies])if(Math.hypot(e.x-impacted.x,e.y-impacted.y)<=s.radius)hit(e,s.damage,0);
      burst(impacted.x,impacted.y,18);
      state.shots.splice(state.shots.indexOf(s),1);continue;
    }
    hit(impacted,s.damage,s.splash);s.hitTargets.push(impacted);if(s.penetration>0){s.penetration--;continue}state.shots.splice(state.shots.indexOf(s),1);continue
  }if(s.x<-20||s.x>W+20||s.y<-20||s.y>H+20)state.shots.splice(state.shots.indexOf(s),1)}
for(const p of state.particles){
  p.life-=dt;
  if(!p.beam){p.x+=p.vx*dt;p.y+=p.vy*dt}
}
state.particles=state.particles.filter(p=>p.life>0);state.hudUpdateClock=(state.hudUpdateClock||0)+dt;if(state.hudUpdateClock>=.12){state.hudUpdateClock%=.12;updateHUD();}}
function draw(){
  const t=performance.now()/1000;
  const scroll=state.worldScroll||0;
  ctx.fillStyle="#f2f6f9";ctx.fillRect(0,0,W,H);
  const shake=state.screenShake>0?state.screenShake*18:0;ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  // MONAXIA pixel-art environment. The SVG is a true pixel-clustered background;
  // the procedural skyline remains as a fallback while the image is loading.
  const bg=PIXEL_SPRITES.background;
  if(bg&&bg.complete&&bg.naturalWidth){
    const bgFrame=Math.floor(t*5)%5;
    ctx.drawImage(bg,bgFrame*100,0,100,178,0,0,W,H);
  }else{
    const layers=[{step:58,speed:.16,base:18,amp:18},{step:43,speed:.28,base:27,amp:24},{step:31,speed:.42,base:34,amp:30}];
    for(let layer=0;layer<layers.length;layer++){
      const cfg=layers[layer];
      for(let i=-2;i<Math.ceil(W/cfg.step)+2;i++){
        const x=i*cfg.step-((scroll*cfg.speed)%cfg.step);
        const h=cfg.base+((i*17+layer*23)%cfg.amp);
        ctx.fillStyle=layer===0?"#e2ebf1":layer===1?"#d5e2ea":"#cbdbe5";
        ctx.fillRect(x,118-h,cfg.step-5,h);
        if(layer>0){ctx.fillStyle=layer===1?"#ee7887":"#f8c1ca";if(Math.sin(t*(1.1+layer*.25)+i)>0)ctx.fillRect(x+7,123-h,3,2);}
      }
    }
    for(let x=0;x<W;x+=16){const sx=x-(scroll%32);ctx.fillStyle=x%32?"#e8f0f5":"#dfe9ef";ctx.fillRect(sx,126,8,H-126)}
    ctx.fillStyle="#c7d9e5";
    for(let i=0;i<18;i++){const x=((i*73-scroll*.55)%W+W)%W,y=(i*47)%H;ctx.fillRect(x,y,18,2)}
  }
  // Right-side incoming indicators: enemies outside the viewport are telegraphed without revealing their exact position.
  const incomingEnemies=state.enemies.filter(e=>e.x>W);
  ctx.globalAlpha=.5+.15*Math.sin(t*2);
  ctx.fillStyle="#e44f67";ctx.fillRect(W-4,106,2,58);
  for(let i=0;i<Math.min(4,incomingEnemies.length);i++){const yy=112+i*12;ctx.beginPath();ctx.moveTo(W-10,yy);ctx.lineTo(W-2,yy+4);ctx.lineTo(W-10,yy+8);ctx.strokeStyle="#e44f67";ctx.lineWidth=2;ctx.stroke()}
  ctx.globalAlpha=.35;
  ctx.strokeStyle="#d94b62";ctx.lineWidth=1;
  // Compact aim indicator: the same direction used by the hold-to-fire control.
  if(state.running){
    ctx.globalAlpha=.22;
    ctx.strokeStyle="#dff4ff";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(PLAYER.x,PLAYER.y);ctx.lineTo(PLAYER.x+state.aim.x*58,PLAYER.y+state.aim.y*58);ctx.stroke();
    ctx.globalAlpha=1;
  }
  const scanY=((t*22)%H);ctx.beginPath();ctx.moveTo(0,scanY);ctx.lineTo(W,scanY);ctx.stroke();
  ctx.globalAlpha=1;
  const rearThreats=state.enemies.filter(e=>e.passedPlayer&&e.x<PLAYER.x);
  if(rearThreats.length){
    ctx.globalAlpha=.45+.15*Math.sin(t*5);
    ctx.strokeStyle="#e44f67";
    ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(4,100);ctx.lineTo(4,170);ctx.stroke();
    for(let i=0;i<Math.min(4,rearThreats.length);i++){
      const yy=112+i*12;
      ctx.beginPath();
      ctx.moveTo(10,yy);
      ctx.lineTo(2,yy+4);
      ctx.lineTo(10,yy+8);
      ctx.stroke();
    }
    ctx.fillStyle="#e44f67";
    ctx.font="bold 7px system-ui";
    ctx.fillText("REAR",7,94);
    ctx.globalAlpha=1;
  }
  // Defense-line marker keeps the protected left-side boundary readable while remaining non-blocking.
  ctx.globalAlpha=.55;ctx.strokeStyle="#d94b62";ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(48,103);ctx.lineTo(48,167);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  ctx.lineWidth=30;ctx.strokeStyle="#b8c8d2";ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle="#5c505f";ctx.stroke();
  drawBase(24,PLAYER.y);drawHero(PLAYER.x,PLAYER.y);
  for(const e of state.enemies)drawEnemy(e);
  for(const s of state.shots)drawShot(s);
  for(const p of state.enemyProjectiles){ctx.fillStyle=p.kind==="missile"||p.kind==="interceptable"?"#ee7887":p.kind==="beam"||p.kind==="tripleLaser"?"#d94b62":"#e44f67";ctx.fillRect(p.x|0,p.y|0,p.kind==="beam"?6:3,p.kind==="beam"?2:3)}
  for(const p of state.particles){
    if(p.enemyBeam||p.enemySword){
      ctx.save();ctx.strokeStyle=p.enemyBeam?"#d94b62":"#e44f67";ctx.lineWidth=p.enemyBeam?5:4;ctx.globalAlpha=Math.max(0,p.life/(p.enemyBeam?.25:.2));ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+p.dx*(p.enemyBeam?700:48),p.y+p.dy*(p.enemyBeam?700:48));ctx.stroke();ctx.restore();
    }else if(p.beam){
      ctx.save();ctx.strokeStyle="#d94b62";ctx.lineWidth=4;ctx.globalAlpha=Math.max(0,p.life/.35);ctx.beginPath();ctx.moveTo(PLAYER.x,PLAYER.y);ctx.lineTo(PLAYER.x+p.dx*700,PLAYER.y+p.dy*700);ctx.stroke();ctx.restore();
    }else if(p.muzzle){
      const fx=PIXEL_SPRITES.effects;
      ctx.save();ctx.globalAlpha=Math.max(0,p.life/.08);
      if(fx&&fx.complete&&fx.naturalWidth)ctx.drawImage(fx,0,0,32,32,p.x-8,p.y-8,16,16);
      else{ctx.fillStyle="#f38a97";ctx.fillRect(p.x-3,p.y-3,6,6);}
      ctx.restore();
    }else if(p.hitSpark){
      const fx=PIXEL_SPRITES.effects;
      ctx.save();ctx.globalAlpha=Math.max(0,p.life/.12);
      if(fx&&fx.complete&&fx.naturalWidth)ctx.drawImage(fx,0,0,32,32,p.x-8,p.y-8,16,16);
      else{ctx.strokeStyle=p.critical?"#f38a97":"#f5eaf0";ctx.lineWidth=p.critical?2:1;ctx.beginPath();ctx.moveTo(p.x-4,p.y);ctx.lineTo(p.x+4,p.y);ctx.moveTo(p.x,p.y-4);ctx.lineTo(p.x,p.y+4);ctx.stroke();}
      ctx.restore();
    }else{ctx.fillStyle="#f38a97";ctx.fillRect(p.x|0,p.y|0,2,2)}
  }
  ctx.restore();
}
function drawHero(x,y){
  const t=performance.now()/1000;
  const moving=state.running&&(state.waveActive||state.firing||Math.abs(state.moveVelocity)>3||state.dodgeTimer>0);
  const hurt=state.hurtTimer>0;
  const barrier=state.defense.barrierActive;
  const dodge=state.dodgeTimer>0;
  const bob=moving?Math.sin(t*9)*1.1:Math.sin(t*2)*.3;
  const recoil=state.heroWeaponCooldown>0?2:0;
  const reloadProgress=state.heroWeaponReload>0?clamp(1-state.heroWeaponReload/weaponReloadSeconds(activeWeapon()),0,1):0;
  const stride=moving?Math.sin(state.walkPhase)*1.5:0;
  ctx.save();ctx.translate(x,y+bob);if(dodge)ctx.translate(state.dodgeDx*10,state.dodgeDy*10);
  const heroSprite=PIXEL_SPRITES.hero;
  if(heroSprite&&heroSprite.complete&&heroSprite.naturalWidth){
    if(state.aim.x<-.15)ctx.scale(-1,1);
    const spriteBob=moving?Math.sin(state.walkPhase*2)*1.2:bob;
    ctx.drawImage(heroSprite,-21,-91+spriteBob,42,91);
    if(barrier){
      const fx=PIXEL_SPRITES.effects;
      if(fx&&fx.complete&&fx.naturalWidth){ctx.globalAlpha=.42+.16*Math.sin(t*18);ctx.drawImage(fx,64,0,32,32,-28,-74,56,74);ctx.globalAlpha=1;}
      ctx.strokeStyle="#d94b62";ctx.globalAlpha=.55+.25*Math.sin(t*24);ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(0,-43,25,48,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    }
    if(hurt){ctx.globalAlpha=.28+.18*Math.sin(t*30);ctx.fillStyle="#e44f67";ctx.fillRect(-13,-82,26,48);ctx.globalAlpha=1;ctx.fillStyle="#241a22";ctx.fillRect(-5,-69,4,2);ctx.fillRect(1,-69,4,2);}
    if(state.heroWeaponReload>0){
      ctx.fillStyle="#b83b54";ctx.fillRect(-8,-27,16,2);
      ctx.fillStyle="#d94b62";ctx.fillRect(-8,-27,16*reloadProgress,2);
    }
    ctx.restore();return;
  }
  // MONAXIA: silver-haired heroine in a charcoal coat with crimson details; pixel art is loaded from the character atlas.
  ctx.fillStyle="#d94b62";ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(0,0,19+Math.sin(t*3)*1.2,0,Math.PI*2);ctx.strokeStyle="#d94b62";ctx.stroke();ctx.globalAlpha=1;

  // Hair and face.
  ctx.fillStyle="#263b58";
  ctx.fillRect(-6,-22,12,7);
  ctx.fillRect(-8,-19,3,10);ctx.fillRect(5,-19,3,11);
  ctx.fillRect(-9,-10,3,7);ctx.fillRect(7,-10,3,8);
  ctx.fillRect(8,-17,4,3);ctx.fillRect(11,-15,3,3);
  ctx.fillStyle="#f2c9ad";ctx.fillRect(-3,-16,6,7);
  ctx.fillStyle="#100e15";if(!hurt){ctx.fillRect(-2,-14,1,1);ctx.fillRect(1,-14,1,1)}else{ctx.fillRect(-2,-13,1,1);ctx.fillRect(1,-13,1,1);ctx.fillRect(-3,-15,2,1);ctx.fillRect(1,-15,2,1)}
  ctx.fillStyle="#b83b54";ctx.fillRect(-4,-10,8,2);

  // White clothing: a simple fitted jacket/tunic and trousers, not powered armor.
  ctx.fillStyle="#ffffff";ctx.fillRect(-7,-8,14,12);
  ctx.fillStyle="#eef4f8";ctx.fillRect(-5,-6,10,8);
  ctx.fillStyle="#b83b54";ctx.fillRect(-3,-5,6,2);
  ctx.fillStyle="#ffffff";ctx.fillRect(-5,3,10,4);

  // Small armor only at the shoulders, forearms and boots.
  ctx.fillStyle="#c7d3dc";ctx.fillRect(-9,-6,2,5);ctx.fillRect(7,-6,2,5);
  ctx.fillStyle="#dbe6ed";ctx.fillRect(-10,3,3,4);ctx.fillRect(7,3,3,4);
  ctx.fillStyle="#dbe6ed";ctx.fillRect(-6,14,5,3);ctx.fillRect(1,14,5,3);

  // Arms follow the aim direction while retaining a lightweight human silhouette.
  // On hit, the face closes its eyes and the pose recoils; barrier deployment pushes the left arm forward.

  const ax=state.aim.x,ay=state.aim.y;
  const px=-ay*2.2,py=ax*2.2;
  ctx.save();ctx.translate(px,py);
  if(barrier){
    ctx.fillStyle="#ffffff";ctx.fillRect(-14,-4,3,10);
    ctx.fillStyle="#dbe6ed";ctx.fillRect(-15,5,3,2);
    ctx.strokeStyle="#d94b62";ctx.globalAlpha=.55+.25*Math.sin(t*24);ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(-18,1,12,Math.PI*.55,Math.PI*1.45);ctx.stroke();ctx.globalAlpha=1;
  }else{
    ctx.fillStyle="#ffffff";ctx.fillRect(-10,-3,3,9);ctx.fillRect(7,-3,3,9);
    ctx.fillStyle="#dbe6ed";ctx.fillRect(-11,4,3,2);ctx.fillRect(8,4,3,2);
  }
  ctx.restore();

  // White trousers and small protective boots.
  ctx.fillStyle="#ffffff";ctx.fillRect(-5,7,4,8);ctx.fillRect(1,7,4,8);
  ctx.fillStyle="#eef4f8";ctx.fillRect(-6+stride,14,5,3);ctx.fillRect(1-stride,14,5,3);
  ctx.fillStyle="#c7d3dc";ctx.fillRect(-6+stride,16,5,2);ctx.fillRect(1-stride,16,5,2);

  // Enhancement interface / reactor and weapon.
  ctx.fillStyle="#d94b62";ctx.globalAlpha=.4+.25*Math.sin(t*12);ctx.fillRect(-2,6,4,3);ctx.globalAlpha=1;if(hurt){ctx.fillStyle="#e44f67";ctx.globalAlpha=.35+.2*Math.sin(t*30);ctx.fillRect(-10,-2,20,2);ctx.globalAlpha=1;}
  ctx.strokeStyle="#d94b62";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(ax*22,ay*22);ctx.stroke();
  ctx.fillStyle="#ee7887";ctx.fillRect(7+recoil,-1,9,2);
  ctx.fillStyle="#ffffff";ctx.fillRect(14+recoil,-2,4,3);
  if(state.heroWeaponReload>0){
    ctx.fillStyle="#b83b54";ctx.fillRect(-5,-25,10,2);
    ctx.fillStyle="#d94b62";ctx.fillRect(-5,-25,10*reloadProgress,2);
  }
  ctx.restore();
}
function drawBase(x,y){
  const t=performance.now()/1000;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle="#fff";ctx.fillRect(-13,-17,22,26);
  ctx.fillStyle="#b83b54";ctx.fillRect(-8,-13,12,7);
  ctx.fillStyle="#d94b62";ctx.fillRect(-11,9,24,3);
  ctx.fillStyle="#ee7887";ctx.fillRect(-4,-5,4,4);
  ctx.globalAlpha=.25+.15*Math.sin(t*3);ctx.strokeStyle="#d94b62";ctx.beginPath();ctx.arc(0,-4,18,0,Math.PI*2);ctx.stroke();
  ctx.restore();
}
function drawEnemy(e){
  const t=performance.now(),pulse=.5+.5*Math.sin(t/120+(e.x+e.y)*.03);
  if(e.selfDestructTimer!==null&&e.selfDestructTimer!==undefined){ctx.save();ctx.globalAlpha=.25+.35*pulse;ctx.strokeStyle="#e44f67";ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,e.selfDestructRadius,0,Math.PI*2);ctx.stroke();ctx.restore();}
  if(e.attackWindup>0){
    const a=e.attackWindupAngle||Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);
    const pulse=.35+.3*Math.sin(t/45);
    ctx.save();ctx.globalAlpha=pulse;ctx.strokeStyle=e.attackWindupType==="melee"?"#e44f67":"#ee7887";ctx.lineWidth=e.attackWindupType==="melee"?3:2;
    if(e.attackWindupType==="melee"){
      const r=e.attackWindupRange||e.range||40;
      ctx.beginPath();ctx.arc(e.x,e.y,r,a-.55,a+.55);ctx.stroke();
    }else{
      const len=Math.min(700,e.attackWindupRange||e.range||180);
      ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*len,e.y+Math.sin(a)*len);ctx.stroke();
    }
    ctx.restore();
  }
  if(e.beamWarning){const a=e.beamAngle||0;ctx.save();ctx.globalAlpha=.25+.2*pulse;ctx.strokeStyle="#d94b62";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*700,e.y+Math.sin(a)*700);ctx.stroke();ctx.restore();}
  if(e.swordWarning||e.thrustWarning||e.chargeWarning>0){const a=Math.atan2(PLAYER.y-e.y,PLAYER.x-e.x);const len=e.chargeWarning>0?520:(e.thrustWarning?180:48);ctx.save();ctx.globalAlpha=.3+.25*pulse;ctx.strokeStyle="#e44f67";ctx.lineWidth=e.chargeWarning>0?4:3;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(a)*len,e.y+Math.sin(a)*len);ctx.stroke();ctx.restore();}
  if(e.dissipateTimer!==undefined){ctx.save();ctx.globalAlpha=clamp(e.dissipateTimer/1.2,0,1);ctx.strokeStyle="#5c505f";ctx.setLineDash([3,3]);ctx.strokeRect(e.x-9,e.y-9,18,18);ctx.restore();}
  const warningActive=e.attackWindup>0||e.beamWarning>0||e.swordWarning>0||e.thrustWarning>0||e.chargeWarning>0||e.bossBeamWarning>0||e.swordComboWarning>0||e.bossThrustWarning>0||e.selfDestructTimer!==null&&e.selfDestructTimer!==undefined;
  if(warningActive){
    const warningColor=e.attackWindupType==="melee"||e.swordWarning||e.thrustWarning||e.bossThrustWarning||e.chargeWarning||e.swordComboWarning||e.selfDestructTimer!==null&&e.selfDestructTimer!==undefined?"#e44f67":"#ee7887";
    ctx.save();ctx.globalAlpha=.55+.35*pulse;ctx.fillStyle=warningColor;ctx.font="bold 10px system-ui";ctx.textAlign="center";ctx.fillText("!",e.x,e.y-12);ctx.restore();
  }
  const enemySprite=PIXEL_SPRITES[e.type]||PIXEL_SPRITES.ground;
  if(enemySprite&&enemySprite.complete&&enemySprite.naturalWidth){
    const boss=e.type.startsWith("boss"),heavy=e.type==="heavy"||e.type==="large";
    const width=boss?43:heavy?29:e.type==="air"?24:22;
    const height=boss?39:heavy?31:e.type==="air"?17:26;
    const hpRatio=clamp(e.hp/e.maxHp,0,1);
    ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.passedPlayer?1:-1,1);
    ctx.drawImage(enemySprite,-width/2,-height/2,width,height);
    ctx.fillStyle="#100e15";ctx.fillRect(-width/2,-height/2-5,width,2);
    ctx.fillStyle="#d94b62";ctx.fillRect(-width/2,-height/2-5,width*hpRatio,2);
    ctx.restore();return;
  }
  const s=7+(e.type.startsWith("boss")?6:e.type.startsWith("elite")?3:e.type==="heavy"?2:0);
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.passedPlayer?1:-1,1);
  ctx.fillStyle=e.armored?"#60798a":"#eef4f8";ctx.strokeStyle="#100e15";ctx.lineWidth=1.5;
  if(e.type==="small"||e.type==="medium"||e.type==="large"){ctx.rotate(Math.PI/4);ctx.fillRect(-s*.7,-s*.7,s*1.4,s*1.4);ctx.strokeRect(-s*.7,-s*.7,s*1.4,s*1.4);ctx.fillStyle="#e44f67";ctx.fillRect(-2,-2,4,4);}
  else if(e.type==="air"){ctx.fillRect(-s,-3,s*2,6);ctx.fillRect(-3,-s,s*.9,4);ctx.fillRect(3,-s,s*.9,4);ctx.strokeRect(-s,-3,s*2,6);}
  else if(e.type==="fast"||e.type==="eliteM"){ctx.beginPath();ctx.moveTo(s,0);ctx.lineTo(-s,-s*.65);ctx.lineTo(-s,s*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#ee7887";ctx.fillRect(-2,-2,4,4);}
  else if(e.type==="bossH"||e.type==="bossS"||e.type==="bossM"){ctx.fillRect(-s,-s*.7,s*2,s*1.4);ctx.strokeRect(-s,-s*.7,s*2,s*1.4);ctx.fillStyle=e.type==="bossS"?"#d94b62":"#b83b54";ctx.fillRect(-3,-3,6,6);ctx.fillStyle="#5c505f";ctx.fillRect(-s-3,-3,3,6);ctx.fillRect(s,-3,3,6);}
  else {ctx.fillRect(-s,-s*.65,s*2,s*1.3);ctx.strokeRect(-s,-s*.65,s*2,s*1.3);ctx.fillStyle="#b83b54";ctx.fillRect(-3,-2,6,4);if(e.type==="heavy"||e.type==="eliteS"){ctx.fillStyle="#5c505f";ctx.fillRect(-s-2,-s*.45,3,s*.9);ctx.fillRect(s-1,-s*.45,3,s*.9);}}
  ctx.fillStyle="#d94b62";ctx.fillRect(-s,-s-4,2*s*clamp(e.hp/e.maxHp,0,1),2);
  ctx.restore();
}
function drawShot(s){
  if(s.type==="beam")return;
  ctx.fillStyle=s.type==="hero"?activeWeapon().color:"#ee7887";
  ctx.fillRect(s.x|0,s.y|0,s.type==="subRocket"?5:3,s.type==="subRocket"?5:3);
}
function updateHUD(){
  $("gold").textContent=Math.floor(state.sp);
  $("hp").textContent=Math.max(0,Math.ceil(state.hp));
  const hpPercent=state.maxHp>0?clamp(state.hp/state.maxHp*100,0,100):0;
  $("hpFill").style.width=hpPercent+"%";
  $("hpFill").parentElement.setAttribute("aria-valuemax",String(Math.round(state.maxHp)));
  $("hpFill").parentElement.setAttribute("aria-valuenow",String(Math.max(0,Math.ceil(state.hp))));
  $("wave").textContent=state.wave;
  $("quickAttack").textContent=formatStat("attack");
  $("quickRate").textContent=formatStat("rate");
  $("quickBulletSpeed").textContent=formatStat("bulletSpeed");
  $("quickReload").textContent=formatStat("reload");
  $("quickAccuracy").textContent=formatStat("accuracy");
  $("shopSp").textContent=Math.floor(state.sp);
  $("barrierBtn").disabled=state.defense.barrier<=0;
  $("barrierBtn").classList.toggle("unavailable",state.defense.barrier<=0);
  $("useSubweaponBtn").disabled=!state.subweapon||state.subweapon.ammo<=0;
  $("useSubweaponBtn").classList.toggle("unavailable",!state.subweapon||state.subweapon.ammo<=0);
}function flash(text){$("message").textContent=text;$("message").classList.remove("hidden");clearTimeout(flash.timer);flash.timer=setTimeout(()=>$("message").classList.add("hidden"),1300)}
function endGame(win){clearTimeout(waveIntroTimer);state.waveIntroPending=false;$("waveAnnouncement")?.classList.add("hidden");state.running=false;state.waveActive=false;$("upgradePanel").classList.add("hidden");$("gameOver").classList.add("hidden");if(window.MONAXIA_FEATURES?.result)window.MONAXIA_FEATURES.result(win?"clear":"defeat");}
function point(ev){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)/r.width*W,y:(ev.clientY-r.top)/r.height*H}}
window.addEventListener("keydown",ev=>{if(ev.key==="ArrowLeft"||ev.key==="a"||ev.key==="A"){ev.preventDefault();state.moveLeft=true;}if(ev.key==="ArrowRight"||ev.key==="d"||ev.key==="D"){ev.preventDefault();state.moveRight=true;}});window.addEventListener("keyup",ev=>{if(ev.key==="ArrowLeft"||ev.key==="a"||ev.key==="A")state.moveLeft=false;if(ev.key==="ArrowRight"||ev.key==="d"||ev.key==="D")state.moveRight=false;});function pauseForFocusLoss(){if(!state.running)return;state.focusPaused=true;state.moveLeft=false;state.moveRight=false;state.firing=false;state.moveVelocity=0;state.last=performance.now();window.MONAXIA_INPUT_RESET?.();}function resumeFromFocus(){if(!state.focusPaused)return;state.focusPaused=false;state.last=performance.now();window.MONAXIA_LOOP_RESET?.();flash("SYSTEM // RESUME");}window.addEventListener("blur",pauseForFocusLoss);window.addEventListener("focus",resumeFromFocus);window.addEventListener("pagehide",pauseForFocusLoss);document.addEventListener("visibilitychange",()=>document.hidden?pauseForFocusLoss():resumeFromFocus());
canvas.addEventListener("contextmenu",ev=>ev.preventDefault());
canvas.addEventListener("selectstart",ev=>ev.preventDefault());
document.addEventListener("selectstart",ev=>{if(ev.target instanceof Element && ev.target.closest("#app"))ev.preventDefault();});
function updateAimFromFireControl(ev){
  const rect=$("fireBtn").getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  let dx=ev.clientX-cx,dy=ev.clientY-cy;
  const len=Math.hypot(dx,dy);
  if(len<4)return;
  state.aim={x:dx/len,y:dy/len};
  state.facing=state.aim.x<0?-1:1;
}
canvas.addEventListener("pointermove",ev=>{
  if(ev.pointerType==="touch")return;
  if(!state.running)return;
  const p=point(ev),dx=p.x-PLAYER.x,dy=p.y-PLAYER.y,len=Math.hypot(dx,dy)||1;state.aim={x:dx/len,y:dy/len};
});
canvas.addEventListener("pointerdown",ev=>{
  if(ev.pointerType==="touch")return;
  if(state.running&&!$("upgradePanel").classList.contains("hidden"))return;
  if(!state.running)return;
  const p=point(ev),dx=p.x-PLAYER.x,dy=p.y-PLAYER.y,len=Math.hypot(dx,dy)||1;
  state.aim={x:dx/len,y:dy/len};state.firing=true;
});
canvas.addEventListener("pointerup",ev=>{ev.preventDefault();state.firing=false});
canvas.addEventListener("pointercancel",ev=>{ev.preventDefault();state.firing=false});
canvas.addEventListener("pointerleave",()=>state.firing=false);
const movePad=$("movePadBtn");
let movePointerId=null;
function setMovePadDirection(ev){
  const rect=movePad.getBoundingClientRect();
  const direction=ev.clientX<rect.left+rect.width/2?"left":"right";
  state.moveLeft=state.running&&direction==="left";
  state.moveRight=state.running&&direction==="right";
  movePad.dataset.active=direction;
}
function stopMovePad(ev){
  if(movePointerId!==null&&ev.pointerId!==movePointerId)return;
  state.moveLeft=false;state.moveRight=false;movePad.dataset.active="";
  const pointerId=movePointerId;movePointerId=null;
  if(pointerId!==null&&movePad.hasPointerCapture?.(pointerId))movePad.releasePointerCapture(pointerId);
}
movePad.addEventListener("pointerdown",ev=>{
  if(ev.pointerType==="touch")return;
  if(!state.running)return;
  ev.preventDefault();movePointerId=ev.pointerId;movePad.setPointerCapture?.(ev.pointerId);setMovePadDirection(ev);
});
let moveTouchId=null;
function setMoveTouchDirection(touch){
  const rect=movePad.getBoundingClientRect();
  const direction=touch.clientX<rect.left+rect.width/2?"left":"right";
  state.moveLeft=state.running&&direction==="left";
  state.moveRight=state.running&&direction==="right";
  movePad.dataset.active=direction;
}
function stopMoveTouch(){moveTouchId=null;state.moveLeft=false;state.moveRight=false;movePad.dataset.active="";}
movePad.addEventListener("touchstart",ev=>{
  if(!state.running)return;
  ev.preventDefault();
  const touch=ev.changedTouches[0];
  if(!touch)return;
  moveTouchId=touch.identifier;setMoveTouchDirection(touch);
},{passive:false});
movePad.addEventListener("touchmove",ev=>{
  if(moveTouchId===null)return;
  ev.preventDefault();
  for(const touch of ev.changedTouches){if(touch.identifier===moveTouchId){setMoveTouchDirection(touch);break;}}
},{passive:false});
movePad.addEventListener("touchend",ev=>{for(const touch of ev.changedTouches){if(touch.identifier===moveTouchId){stopMoveTouch();break;}}},{passive:false});
movePad.addEventListener("touchcancel",ev=>{for(const touch of ev.changedTouches){if(touch.identifier===moveTouchId){stopMoveTouch();break;}}},{passive:false});
movePad.addEventListener("pointermove",ev=>{if(movePointerId===ev.pointerId)setMovePadDirection(ev)});
movePad.addEventListener("pointerup",stopMovePad);
movePad.addEventListener("pointercancel",stopMovePad);
movePad.addEventListener("lostpointercapture",()=>{state.moveLeft=false;state.moveRight=false;movePointerId=null;movePad.dataset.active=""});

$("useSubweaponBtn").addEventListener("pointerdown",ev=>{if(ev.pointerType==="touch")return;ev.preventDefault();if(state.running)useSubweapon()});
$("useSubweaponBtn").addEventListener("touchstart",ev=>{ev.preventDefault();if(state.running)useSubweapon()},{passive:false});
$("dodgeBtn").addEventListener("pointerdown",ev=>{if(ev.pointerType==="touch")return;ev.preventDefault();if(state.running)dodge()});
$("dodgeBtn").addEventListener("touchstart",ev=>{ev.preventDefault();if(state.running)dodge()},{passive:false});
$("barrierBtn").addEventListener("pointerdown",ev=>{if(ev.pointerType==="touch")return;ev.preventDefault();if(state.running)deployBarrier()});
$("barrierBtn").addEventListener("touchstart",ev=>{ev.preventDefault();if(state.running)deployBarrier()},{passive:false});
$("fireBtn").addEventListener("pointerdown",ev=>{
  if(ev.pointerType==="touch")return;
  ev.preventDefault();
  if(!state.running)return;
  updateAimFromFireControl(ev);
  state.firing=true;
  ev.currentTarget.setPointerCapture?.(ev.pointerId);
});
let fireTouchId=null;
window.MONAXIA_INPUT_RESET=()=>{movePointerId=null;moveTouchId=null;fireTouchId=null;state.moveLeft=false;state.moveRight=false;state.firing=false;movePad.dataset.active="";$("fireBtn").dataset.active="";};
function fireTouchPoint(touch){
  const rect=$("fireBtn").getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  let dx=touch.clientX-cx,dy=touch.clientY-cy,len=Math.hypot(dx,dy);
  if(len<4)return;
  state.aim={x:dx/len,y:dy/len};state.facing=state.aim.x<0?-1:1;
}
$("fireBtn").addEventListener("touchstart",ev=>{
  ev.preventDefault();
  if(!state.running)return;
  const touch=ev.changedTouches[0];
  if(!touch)return;
  fireTouchId=touch.identifier;fireTouchPoint(touch);state.firing=true;
},{passive:false});
$("fireBtn").addEventListener("touchmove",ev=>{
  if(fireTouchId===null)return;
  ev.preventDefault();
  for(const touch of ev.changedTouches){if(touch.identifier===fireTouchId){fireTouchPoint(touch);break;}}
},{passive:false});
$("fireBtn").addEventListener("touchend",ev=>{for(const touch of ev.changedTouches){if(touch.identifier===fireTouchId){fireTouchId=null;state.firing=false;break;}}},{passive:false});
$("fireBtn").addEventListener("touchcancel",ev=>{fireTouchId=null;state.firing=false;},{passive:false});
$("fireBtn").addEventListener("pointermove",ev=>{
  if(state.firing)updateAimFromFireControl(ev);
});
$("fireBtn").addEventListener("pointerup",ev=>{
  ev.preventDefault();
  state.firing=false;
  if(ev.currentTarget.hasPointerCapture?.(ev.pointerId))ev.currentTarget.releasePointerCapture(ev.pointerId);
});
$("fireBtn").addEventListener("pointercancel",ev=>{ev.preventDefault();state.firing=false});
$("fireBtn").addEventListener("lostpointercapture",()=>{state.firing=false});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>reset(b.dataset.mode)));
document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>{selectedBuild=b.dataset.template;document.querySelectorAll("[data-template]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");}));
function renderStats(){const rows=$("statRows");if(!rows)return;rows.innerHTML="";for(const key of STAT_KEYS){const row=document.createElement("div");row.className="stat-row";row.innerHTML="<span>"+STAT_LABELS[key]+"</span><b>"+formatStat(key)+"</b><span class=\"growth\">×"+statRatio(key).toFixed(2)+"</span>";rows.appendChild(row)}}
$("statBtn").addEventListener("click",()=>{renderStats();window.MONAXIA_UI?.open("statPanel")});
$("statClose").addEventListener("click",()=>$("statPanel").classList.add("hidden"));
$("storyNext").addEventListener("click",()=>{$("storyPanel").classList.add("hidden");startWave()});$("openShopBtn").addEventListener("click",openShop);$("shopBackBtn").addEventListener("click",closeShop);
$("retryBtn").addEventListener("click",()=>reset(state.mode));$("menuBtn").addEventListener("click",()=>{state.running=false;$("gameOver").classList.add("hidden");$("controls").classList.add("hidden");$("menu").classList.remove("hidden")});
const FIXED_STEP=1/60;
let loopLastTs=0,loopAccumulator=0,idleNeedsDraw=true,pausedDrawn=false;
window.MONAXIA_LOOP_RESET=()=>{loopLastTs=0;loopAccumulator=0;pausedDrawn=false;};
function loop(ts){
  if(!loopLastTs)loopLastTs=ts;
  const elapsed=Math.min(Math.max(0,(ts-loopLastTs)/1000),.1);
  loopLastTs=ts;
  if(state.running&&!state.focusPaused){
    loopAccumulator+=elapsed;
    let steps=0;
    while(loopAccumulator>=FIXED_STEP&&steps<4){
      update(FIXED_STEP);
      loopAccumulator-=FIXED_STEP;
      steps++;
    }
    if(steps===4&&loopAccumulator>FIXED_STEP*2)loopAccumulator=FIXED_STEP;
    draw();idleNeedsDraw=false;pausedDrawn=false;
  }else if(state.running&&state.focusPaused){
    loopAccumulator=0;
    if(!pausedDrawn){draw();pausedDrawn=true;}
  }else if(idleNeedsDraw){
    draw();idleNeedsDraw=false;loopAccumulator=0;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.MONAXIA_API={state,modLevels,STARTING_BUILDS,updateHUD,reset,startWave,showUpgrades,applyUpgrade,openShop,closeShop,renderShop,flash};
Object.defineProperty(window.MONAXIA_API,"selectedBuild",{get:()=>selectedBuild,set:v=>{if(STARTING_BUILDS[v])selectedBuild=v}});
window.MONAXIA_API.playerGrowthMultiplier=playerGrowthMultiplier;})();