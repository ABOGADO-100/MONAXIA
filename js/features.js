(()=>{"use strict";
const SAVE_KEY="monaxia.save.v1";
const SETTINGS_KEY="monaxia.settings.v1";
const $=id=>document.getElementById(id);
let settings=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"null")||{bgm:70,se:80};
let runStartedAt=0,damageDealt=0,suspended=false;
const api=()=>window.MONAXIA_API;
function fmtTime(sec){const s=Math.max(0,Math.floor(sec));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function safeState(){const s=api()?.state;if(!s)return null;return JSON.parse(JSON.stringify({mode:s.mode,running:s.running,sp:s.sp,kills:s.kills,hp:s.hp,maxHp:s.maxHp,wave:s.wave,enemies:s.enemies,shots:s.shots,particles:s.particles,spawnLeft:s.spawnLeft,spawnTimer:s.spawnTimer,waveActive:s.waveActive,enhance:s.enhance,weapon:s.weapon,weaponPurchasedThisWave:s.weaponPurchasedThisWave,subweaponPurchasedWave:s.subweaponPurchasedWave,subweapon:s.subweapon,walkSpeed:s.walkSpeed||92,heroWeaponCooldown:s.heroWeaponCooldown,heroWeaponAmmo:s.heroWeaponAmmo,heroWeaponReload:s.heroWeaponReload,aim:s.aim,firing:false,enemyProjectiles:s.enemyProjectiles,enemyAttackTimer:s.enemyAttackTimer,abilities:s.abilities,defense:s.defense,special:s.special,playerStats:s.playerStats,runStartStats:s.runStartStats,waveConfig:s.waveConfig,phaseIndex:s.phaseIndex,phaseQueue:s.phaseQueue,phaseElapsed:s.phaseElapsed,maxSimultaneous:s.maxSimultaneous,hitInvuln:s.hitInvuln||0,hitStop:s.hitStop||0,screenShake:s.screenShake||0,knockbackX:s.knockbackX||0,knockbackY:s.knockbackY||0,hurtTimer:s.hurtTimer||0,barrierTimer:s.barrierTimer||0,dodgeTimer:s.dodgeTimer||0,dodgeCooldown:s.dodgeCooldown||0,dodgeDx:s.dodgeDx||0,dodgeDy:s.dodgeDy||0,moveLeft:false,moveRight:false,moveVelocity:0,facing:s.facing||1,walkPhase:s.walkPhase||0,worldScroll:s.worldScroll||0,focusPaused:false}))}
function saveGame(reason="suspend"){const data={version:1,reason,at:Date.now(),state:safeState(),modLevels:{...api()?.modLevels},selectedBuild:api()?.selectedBuild||"standard",settings};if(!data.state)return false;localStorage.setItem(SAVE_KEY,JSON.stringify(data));flash(t("save.saved"));return true}
function loadGame(){const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;try{const d=JSON.parse(raw),s=api()?.state;if(!d?.state||!s)return false;delete d.state.supportCharges;Object.assign(s,d.state);s.firing=false;s.focusPaused=false;s.moveLeft=false;s.moveRight=false;s.moveVelocity=0;s.last=performance.now();if(d.modLevels&&api()?.modLevels)Object.assign(api().modLevels,d.modLevels);api().selectedBuild=d.selectedBuild||"standard";s.running=true;s.last=performance.now();document.querySelectorAll(".panel,.story,.stat-panel,.upgrade").forEach(el=>el.classList.add("hidden"));window.MONAXIA_UI?.closeAll();$("controls")?.classList.remove("hidden");api().updateHUD?.();runStartedAt=Date.now()-(d.state.elapsedSeconds||0)*1000;flash(t("save.loaded"));return true}catch(e){console.warn("MONAXIA save load failed",e);return false}}
function deleteSave(){localStorage.removeItem(SAVE_KEY);flash(t("save.deleted"))}
function result(reason){const s=api()?.state;if(!s)return;const elapsed=(runStartedAt?Date.now()-runStartedAt:0)/1000;const title=reason==="clear"?t("result.clear"):reason==="retreat"?t("result.retreat"):reason==="suspend"?t("result.suspend"):t("result.defeat");$("resultStats").innerHTML="<div class='result-row'><span>"+t("result.kills")+"</span><b>"+(s.kills||0)+"</b></div><div class='result-row'><span>"+t("result.wave")+"</span><b>"+(s.wave||0)+"</b></div><div class='result-row'><span>"+t("result.sp")+"</span><b>"+(s.sp||0)+"</b></div><div class='result-row'><span>"+t("result.damage")+"</span><b>"+Math.round(damageDealt)+"</b></div><div class='result-row'><span>"+t("result.time")+"</span><b>"+fmtTime(elapsed)+"</b></div><div class='result-row'><span>"+t("result.reason")+"</span><b>"+title+"</b></div>";window.MONAXIA_UI?.closeAll();window.MONAXIA_UI?.open("resultPanel");$("controls").classList.add("hidden");window.MONAXIA_LEADERBOARD?.onResult?.({wave:s.wave||0,mode:s.mode||"endless",build:api()?.selectedBuild||"standard"})}
function suspend(){const s=api()?.state;if(!s)return; s.running=false;s.firing=false;const data=safeState();data.elapsedSeconds=(runStartedAt?Date.now()-runStartedAt:0)/1000;localStorage.setItem(SAVE_KEY,JSON.stringify({version:1,reason:"suspend",at:Date.now(),state:data,modLevels:{...api().modLevels},selectedBuild:api().selectedBuild||"standard",settings}));result("suspend")}
function retreat(){const s=api()?.state;if(!s)return;s.running=false;s.firing=false;localStorage.removeItem(SAVE_KEY);result("retreat")}
function flash(msg){const el=$("message");if(!el)return;el.textContent=msg;el.classList.remove("hidden");clearTimeout(flash.timer);flash.timer=setTimeout(()=>el.classList.add("hidden"),1500)}
window.MONAXIA_FEATURES={saveGame,loadGame,deleteSave,result,setDamage:(v)=>damageDealt+=v,getSettings:()=>settings,se};
function se(type="ui"){
  if(!settings.se)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    const ac=se.ac||(se.ac=new AC());if(ac.state==="suspended")ac.resume();
    const o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
    const cfg=type==="shot"?{a:180,b:90,d:.045}:{a:520,b:760,d:.07};
    o.type=type==="shot"?"square":"triangle";o.frequency.setValueAtTime(cfg.a,now);o.frequency.exponentialRampToValueAtTime(cfg.b,now+cfg.d);
    g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.055*(settings.se/100),now+.005);g.gain.exponentialRampToValueAtTime(.0001,now+cfg.d);
    o.connect(g).connect(ac.destination);o.start(now);o.stop(now+cfg.d+.01);
  }catch(e){}
}
function init(){window.MONAXIA_I18N?.apply();$("settingsBtn")?.addEventListener("click",()=>{window.MONAXIA_UI?.open("settingsPanel");se()});
document.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>se()));
$("fireBtn")?.addEventListener("pointerdown",()=>se("shot"));
$("game")?.addEventListener("pointerdown",()=>{if(api()?.state?.running)se("shot")});$("settingsClose")?.addEventListener("click",()=>window.MONAXIA_UI?.close("settingsPanel"));$("settingsRankingBtn")?.addEventListener("click",()=>window.MONAXIA_LEADERBOARD?.open());$("rankingSettingsBtn")?.addEventListener("click",()=>window.MONAXIA_UI?.open("settingsPanel"));$("langJa")?.addEventListener("click",()=>window.MONAXIA_I18N.setLocale("ja"));$("langEn")?.addEventListener("click",()=>window.MONAXIA_I18N.setLocale("en"));$("bgmVolume")?.addEventListener("input",e=>{settings.bgm=+e.target.value;localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings))});$("seVolume")?.addEventListener("input",e=>{settings.se=+e.target.value;localStorage.setItem(SETTINGS_KEY,JSON.stringify(settings))});$("suspendBtn")?.addEventListener("click",suspend);$("retreatBtn")?.addEventListener("click",retreat);$("resultContinue")?.addEventListener("click",()=>{window.MONAXIA_UI?.closeAll();$("menu").classList.remove("hidden")});$("bgmVolume").value=settings.bgm;$("seVolume").value=settings.se;
if(localStorage.getItem(SAVE_KEY)){const b=document.createElement("button");b.id="continueSaveBtn";b.dataset.i18n="save.continue";b.textContent=t("save.continue");$("menu").appendChild(b);b.addEventListener("click",()=>{if(loadGame())$("menu").classList.add("hidden")})}
runStartedAt=Date.now();
}
function t(k){return window.MONAXIA_I18N?.t(k)||k}
document.addEventListener("DOMContentLoaded",init);
})();