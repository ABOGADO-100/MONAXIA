(()=>{"use strict";
const CONFIG=window.MONAXIA_LEADERBOARD_CONFIG||{enabled:false,endpoint:"",limit:100};
const state={rows:[],rank:null};
const KEY="monaxia.leaderboard.name.v1";
const PLAYER_KEY="monaxia.leaderboard.playerId.v1";
function playerId(){
  let id=localStorage.getItem(PLAYER_KEY);
  if(!id){
    id=globalThis.crypto?.randomUUID?.()||("p-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10));
    localStorage.setItem(PLAYER_KEY,id);
  }
  return id;
}
const $=id=>document.getElementById(id);
const t=k=>window.MONAXIA_I18N?.t(k)||k;
let lastResult=null;

function normalizeName(value){
  return String(value||"").trim().replace(/[<>]/g,"").slice(0,16);
}
function enabled(){return !!(CONFIG.enabled&&CONFIG.endpoint)}
function setStatus(message,error=false){
  const el=$("leaderboardStatus");if(!el)return;
  el.textContent=message;el.classList.toggle("error",!!error);
}
function renderMyRank(rank){const el=$("leaderboardMyRank");if(!el)return;el.textContent=rank?`${t("leaderboard.myRank")}: #${rank}`:t("leaderboard.myRankUnavailable")}
function renderRows(rows){
  const body=$("leaderboardRows");if(!body)return;
  if(!rows.length){body.innerHTML="<div class='leaderboard-empty'>"+t("leaderboard.empty")+"</div>";return}
  body.innerHTML=rows.map((r,i)=>{
    const name=normalizeName(r.name)||"ANONYMOUS";
    const wave=Math.max(0,Number(r.wave)||0);
    return "<div class='leaderboard-row"+(r.isMe?" is-me":"")+"'><span>"+(i+1)+"</span><b>"+name+"</b><strong>"+wave+"</strong></div>";
  }).join("");
}
async function fetchScores(){
  if(!enabled()){renderRows([]);setStatus(t("leaderboard.unavailable"),true);return}
  setStatus(t("leaderboard.loading"));
  try{
    const url=new URL(CONFIG.endpoint,window.location.href);
    url.searchParams.set("limit","100");
    const playerName=normalizeName(localStorage.getItem(KEY)||"");
    if(playerName)url.searchParams.set("name",playerName);
    url.searchParams.set("playerId",playerId());
    const res=await fetch(url.toString(),{headers:{Accept:"application/json"}});
    if(!res.ok)throw new Error("HTTP "+res.status);
    const data=await res.json();
    const scores=Array.isArray(data)?data:(data.scores||[]);
    state.rows=scores;state.rank=Number.isInteger(data.rank)?data.rank:null;
    renderRows(scores);renderMyRank(state.rank);
    setStatus(t("leaderboard.ready"));
  }catch(e){console.warn("MONAXIA leaderboard fetch failed",e);renderRows([]);setStatus(t("leaderboard.networkError"),true)}
}
async function submit(){
  if(!lastResult||!enabled())return;
  if(lastResult.mode!=="endless"){setStatus(t("leaderboard.endlessOnly"),true);return;}
  const input=$("leaderboardName");
  const name=normalizeName(input?.value)||"ANONYMOUS";
  if(input)input.value=name;
  localStorage.setItem(KEY,name);
  setStatus(t("leaderboard.submitting"));
  try{
    const payload={playerId:playerId(),name,wave:Math.max(0,Number(lastResult.wave)||0),mode:lastResult.mode||"endless",build:lastResult.build||"standard",version:"1"};
    const res=await fetch(CONFIG.endpoint,{method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(payload)});
    if(!res.ok)throw new Error("HTTP "+res.status);
    setStatus(t("leaderboard.submitted"));
    await fetchScores();
  }catch(e){console.warn("MONAXIA leaderboard submit failed",e);setStatus(t("leaderboard.submitError"),true)}
}
function open(){
  window.MONAXIA_UI?.open("leaderboardPanel");
  const input=$("leaderboardName");
  if(input&&!input.value)input.value=localStorage.getItem(KEY)||"";
  fetchScores();
}
function close(){window.MONAXIA_UI?.close("leaderboardPanel")}
function onResult(result){
  lastResult=result;
  const submitButton=$("leaderboardSubmit");if(submitButton)submitButton.disabled=!enabled()||result?.mode!=="endless";
  const input=$("leaderboardName");
  if(input&&!input.value)input.value=localStorage.getItem(KEY)||"";
}
function init(){
  $("leaderboardBtn")?.addEventListener("click",open);
  $("menuLeaderboardBtn")?.addEventListener("click",open);
  $("resultLeaderboardBtn")?.addEventListener("click",open);
  $("leaderboardClose")?.addEventListener("click",close);
  $("rankingSettingsBtn")?.addEventListener("click",()=>window.MONAXIA_UI?.open("settingsPanel"));
  $("leaderboardRefresh")?.addEventListener("click",fetchScores);
  $("leaderboardSubmit")?.addEventListener("click",submit);
  $("leaderboardName")?.addEventListener("keydown",e=>{if(e.key==="Enter")submit()});
  const submitButton=$("leaderboardSubmit");if(submitButton)submitButton.disabled=true;
  window.MONAXIA_LEADERBOARD={open,close,onResult,fetchScores,submit,enabled};
}
document.addEventListener("DOMContentLoaded",init);
})();