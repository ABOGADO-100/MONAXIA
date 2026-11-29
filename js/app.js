(()=>{"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
const W=canvas.width,H=canvas.height;
const path=[{x:-10,y:70},{x:100,y:70},{x:100,y:205},{x:245,y:205},{x:245,y:105},{x:370,y:105},{x:370,y:190},{x:490,y:190}];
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
const state={mode:null,running:false,gold:200,hp:100,maxHp:100,wave:0,enemies:[],towers:[],shots:[],particles:[],spawnLeft:0,spawnTimer:0,waveActive:false,last:0,selected:"gun",enhance:0,hero:{power:1,armor:0,reactor:0,reflex:0},playerStats:{...START_STATS},runStartStats:{...START_STATS},waveConfig:null,phaseIndex:0,phaseQueue:[],phaseElapsed:0,maxSimultaneous:5};
const defs={gun:{cost:75,range:68,rate:.48,damage:9,color:"#1e78d7"},cannon:{cost:140,range:82,rate:1.15,damage:28,color:"#f0c84b",splash:18},laser:{cost:220,range:105,rate:.12,damage:5,color:"#39a96b"}};
const story=[
["DAY 01","都市防衛線。正体不明の無人兵器が、旧首都の居住区へ侵入を開始した。"],
["DAY 02","モナクシアは通常の強化人間とは違う。複数系統の強化を同時運用できる特別仕様だ。"],
["DAY 03","敵部隊に重装型を確認。モナクシアの戦闘ログには、まだ未使用の強化領域が残っている。"],
["DAY 04","青白い夜明け。防衛網の奥で、都市を再起動させるための中枢システムが発見された。"],
["DAY 05","最終防衛線。中枢を守り切れば、MONAXIA計画の真実へアクセスできる。"]
];
const MOD_VALUES={
  hp:[0,50,100,200,300,500],attack:[0,10,30,50,100,200],rate:[0,5,10,15,20,30],
  bulletSpeed:[0,5,10,15,20,30],reload:[0,5,10,15,20,30],accuracy:[0,5,10,15,20,30]
};
const MOD_NAMES={hp:"HP",attack:"攻撃力",rate:"連射力",bulletSpeed:"弾速",reload:"装填速度",accuracy:"集弾力"};
const modLevels={hp:0,attack:0,rate:0,bulletSpeed:0,reload:0,accuracy:0};
function rebuildPlayerStats(){state.playerStats={...state.runStartStats};for(const key of STAT_KEYS)state.playerStats[key]+=MOD_VALUES[key][modLevels[key]||0];state.maxHp=state.playerStats.hp;state.hp=Math.min(state.maxHp,state.hp+Math.max(0,state.playerStats.hp-state.maxHp));}
function makeModificationChoices(){const keys=[...STAT_KEYS].sort(()=>Math.random()-.5);return keys.slice(0,4).map(key=>({key,level:1+Math.floor(Math.random()*5)}));}
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function reset(mode){const build=STARTING_BUILDS[selectedBuild]||STARTING_BUILDS.standard;state.mode=mode;state.running=true;state.gold=200;state.hp=build.stats.hp;state.maxHp=build.stats.hp;state.wave=0;state.enemies=[];state.towers=[];state.shots=[];state.particles=[];state.spawnLeft=0;state.spawnTimer=0;state.waveActive=false;state.enhance=0;state.hero={power:1,armor:0,reactor:0,reflex:0};state.playerStats={...build.stats};state.runStartStats={...build.stats};for(const key of STAT_KEYS)modLevels[key]=0;state.waveConfig=null;state.phaseIndex=0;state.phaseQueue=[];state.phaseElapsed=0;state.maxSimultaneous=5;$("menu").classList.add("hidden");$("gameOver").classList.add("hidden");$("controls").classList.remove("hidden");$("upgradePanel").classList.add("hidden");$("statPanel").classList.add("hidden");updateHUD();if(mode==="story")showStory(0);else flash("ENDLESS MODE // DEFENSE ONLINE")}
function showStory(i){if(i>=story.length){$("storyPanel").classList.add("hidden");return}$("storyLabel").textContent=story[i][0];$("storyText").textContent=story[i][1];$("storyPanel").classList.remove("hidden")}
function randBetween(a,b){return a+Math.random()*(b-a)}
function effectiveStat(raw){let value=Math.max(0,raw),whole=Math.floor(value/100),rest=value-whole*100,total=0;for(let i=0;i<whole;i++)total+=100*Math.max(0,1-i*.005);total+=rest*Math.max(0,1-whole*.005);return total}
function getStatValue(key){return state.playerStats[key]}
function statRatio(key){return effectiveStat(getStatValue(key))/effectiveStat(state.runStartStats[key])}
function formatStat(key){return Math.round(getStatValue(key)*100)/100}
function playerGrowthMultiplier(){let sum=0;for(const key of STAT_KEYS)sum+=effectiveStat(state.playerStats[key])/effectiveStat(state.runStartStats[key]);return sum/STAT_KEYS.length}
function enemyGrowthCorrection(){return 1+(playerGrowthMultiplier()-1)*.5}
function chooseWaveConfig(wave){if(!window.MONAXIA_WAVES)return null;const data=window.MONAXIA_WAVES.WAVE_DATA;if(wave<=data.length)return JSON.parse(JSON.stringify(data[wave-1]));const late=data.slice(20,24);const base=JSON.parse(JSON.stringify(late[(wave-26)%late.length]));base.wave=wave;base.kind=wave%5===0?"boss":"mass";if(base.kind==="boss")base.compositions=["重装ボス構築1","射撃ボス構築1","近接ボス構築1"];return base}
function buildPhaseQueue(config,phaseIndex){const entries=[];for(const name of config.compositions){const c=window.MONAXIA_WAVES.COMPOSITIONS[name];const phase=c.phases[phaseIndex]||[];for(const e of phase)entries.push({...e});}
const raw=[];for(const entry of entries){const def=window.MONAXIA_WAVES.ENEMY_TYPES[entry.enemy];for(let i=0;i<entry.count;i++)raw.push({enemy:entry.enemy,delay:randBetween(def.interval[0],def.interval[1])});}
if(!raw.length)return[];let total=raw.reduce((sum,e)=>sum+e.delay,0);const scale=total>19.5?19.5/total:1;let at=0;return raw.map((e,i)=>{at+=e.delay*scale;return{enemy:e.enemy,at:Math.max(0.05,at)};})}
function beginPhase(){state.phaseQueue=buildPhaseQueue(state.waveConfig,state.phaseIndex);state.phaseElapsed=0}
function startWave(){if(state.waveActive||!state.running||!$("upgradePanel").classList.contains("hidden"))return;if(state.mode==="story"&&state.wave>=5){endGame(true);return}state.wave++;state.waveConfig=chooseWaveConfig(state.wave);if(state.waveConfig&&state.waveConfig.bossRandom)state.waveConfig.compositions=[state.waveConfig.compositions[Math.floor(Math.random()*state.waveConfig.compositions.length)]];state.maxSimultaneous=state.waveConfig?(Array.isArray(state.waveConfig.maxSimultaneous)?Math.floor(randBetween(state.waveConfig.maxSimultaneous[0],state.waveConfig.maxSimultaneous[1]+1)):state.waveConfig.maxSimultaneous):5;state.phaseIndex=0;state.waveActive=true;state.phaseQueue=[];beginPhase();flash("WAVE "+state.wave+" // INCOMING");updateHUD()}
function spawnEnemy(type){const d=window.MONAXIA_WAVES.ENEMY_TYPES[type]||window.MONAXIA_WAVES.ENEMY_TYPES.ground;const growth=enemyGrowthCorrection();const hp=d.hp*state.wave*growth;const defense=d.defense+(state.wave-1)*.2;state.enemies.push({x:path[0].x,y:path[0].y,seg:0,speed:d.speed,hp,maxHp:hp,r:type.startsWith("boss")?12:(type.startsWith("elite")?8:5),reward:d.reward,attack:d.attack*state.wave*growth,type,defense,armored:type==="heavy"||type.startsWith("boss")})}
function advanceEnemy(e,dt){let remain=e.speed*dt;while(remain>0&&e.seg<path.length-1){const a=path[e.seg],b=path[e.seg+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),current=Math.hypot(e.x-a.x,e.y-a.y),need=len-current,step=Math.min(remain,need);e.x+=dx/len*step;e.y+=dy/len*step;remain-=step;if(step>=need-.001){e.seg++;if(e.seg>=path.length-1){e.x=b.x;e.y=b.y;return true}}}return false}
function distanceToPath(x,y){let best=999;for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1);best=Math.min(best,Math.hypot(x-(a.x+t*dx),y-(a.y+t*dy)))}return best}
function placeTower(x,y){const d=defs[state.selected];if(!state.running)return;if(state.gold<d.cost)return flash("資金不足");if(x<15||x>W-15||y<15||y>H-15||distanceToPath(x,y)<16)return flash("道路上には設置できません");if(state.towers.some(t=>Math.hypot(t.x-x,t.y-y)<24))return flash("近すぎます");state.gold-=d.cost;state.towers.push({x,y,type:state.selected,cool:0});updateHUD()}
function fire(t){const d=defs[t.type];let target=null,best=-1;for(const e of state.enemies){const dist=Math.hypot(e.x-t.x,e.y-t.y);if(dist<=d.range&&e.seg>best){best=e.seg;target=e}}if(!target)return;const rateScale=50/effectiveStat(state.playerStats.rate);t.cool=d.rate*rateScale*(1-.1*state.hero.reflex);const attackScale=effectiveStat(state.playerStats.attack)/20;const bulletSpeedScale=effectiveStat(state.playerStats.bulletSpeed)/50;state.shots.push({x:t.x,y:t.y,target,damage:d.damage*attackScale*state.hero.power,type:t.type,speed:(t.type==="laser"?220:150)*bulletSpeedScale,splash:d.splash||0})}
function hit(e,damage,splash){e.hp-=Math.max(1,damage-e.defense);if(splash)for(const o of state.enemies)if(o!==e&&Math.hypot(o.x-e.x,o.y-e.y)<splash)o.hp-=Math.max(1,damage*.35-o.defense);if(e.hp<=0){const i=state.enemies.indexOf(e);if(i>=0)state.enemies.splice(i,1);state.gold+=Math.round(e.reward*(1+.18*state.hero.reactor));burst(e.x,e.y,7)}}
function burst(x,y,n){for(let i=0;i<n;i++)state.particles.push({x,y,vx:(Math.random()-.5)*35,vy:(Math.random()-.5)*35,life:.3+Math.random()*.25})}
function showUpgrades(){const box=$("upgradeChoices");box.innerHTML="";makeModificationChoices().forEach(u=>{const current=modLevels[u.key]||0;const effectiveLevel=current===u.level?Math.min(5,current+1):Math.max(current,u.level);const value=MOD_VALUES[u.key][effectiveLevel];const b=document.createElement("button");b.className="upgrade-choice";b.innerHTML="<b>"+MOD_NAMES[u.key]+" / Lv."+u.level+"</b><span>現在 Lv."+current+" → 取得後 Lv."+effectiveLevel+"</span><em>+"+value+"（次レベル反映値）</em>";b.addEventListener("click",()=>applyUpgrade(u));box.appendChild(b)});$("upgradeSub").textContent="WAVE "+state.wave+" CLEAR // SELECT 1 / 4";$("upgradePanel").classList.remove("hidden")}
function applyUpgrade(mod){const current=modLevels[mod.key]||0;if(mod.level===current)modLevels[mod.key]=Math.min(5,current+1);else if(mod.level>current)modLevels[mod.key]=mod.level;else return flash("LOWER LEVEL // NO CHANGE");const oldMax=state.maxHp;rebuildPlayerStats();if(mod.key==="hp")state.hp=Math.min(state.maxHp,state.hp+(state.maxHp-oldMax));state.enhance++;updateHUD();$("statPanel").classList.add("hidden");$("upgradePanel").classList.add("hidden");flash("MOD INSTALLED // "+MOD_NAMES[mod.key]+" Lv."+modLevels[mod.key]);if(state.mode==="story"){if(state.wave>=5){endGame(true);return}showStory(state.wave)}}
function update(dt){if(!state.running)return;
if(state.waveActive){state.phaseElapsed+=dt;const next=state.phaseQueue[0];if(next&&state.enemies.length<state.maxSimultaneous&&state.phaseElapsed>=next.at){spawnEnemy(next.enemy);state.phaseQueue.shift()}if(!next&&state.enemies.length===0){const nextPhase=state.phaseIndex+1;const hasNext=state.waveConfig&&state.waveConfig.compositions.some(name=>window.MONAXIA_WAVES.COMPOSITIONS[name].phases[nextPhase]);if(hasNext){state.phaseIndex=nextPhase;beginPhase()}else{state.waveActive=false;state.gold+=Math.round((25+state.wave*8)*(1+.18*state.hero.reactor));flash("WAVE CLEAR // ENHANCEMENT READY");showUpgrades()}}}
for(const e of [...state.enemies])if(advanceEnemy(e,dt)){state.enemies.splice(state.enemies.indexOf(e),1);const damage=Math.max(1,e.attack*(1-state.hero.armor*.08));state.hp-=damage;flash("BASE DAMAGE -"+Math.ceil(damage));if(state.hp<=0){endGame(false);return}}
for(const t of state.towers){t.cool-=dt;if(t.cool<=0)fire(t)}
for(const s of [...state.shots]){if(!s.target||!state.enemies.includes(s.target)){state.shots.splice(state.shots.indexOf(s),1);continue}const dx=s.target.x-s.x,dy=s.target.y-s.y,d=Math.hypot(dx,dy),step=s.speed*dt;if(d<=step+2){hit(s.target,s.damage,s.splash);state.shots.splice(state.shots.indexOf(s),1)}else{s.x+=dx/d*step;s.y+=dy/d*step}}
for(const p of state.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt}state.particles=state.particles.filter(p=>p.life>0);updateHUD()}
function draw(){ctx.fillStyle="#f2f6f9";ctx.fillRect(0,0,W,H);
for(let x=0;x<W;x+=16){ctx.fillStyle=x%32?"#e8f0f5":"#dfe9ef";ctx.fillRect(x,0,8,H)}
ctx.fillStyle="#c7d9e5";for(let i=0;i<18;i++){const x=(i*73)%W,y=(i*47)%H;ctx.fillRect(x,y,18,2)}
ctx.lineWidth=30;ctx.strokeStyle="#b8c8d2";ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);ctx.stroke();
ctx.lineWidth=2;ctx.strokeStyle="#6f8798";ctx.stroke();drawBase(456,190);drawHero(35,38);
for(const t of state.towers)drawTower(t);for(const e of state.enemies)drawEnemy(e);for(const s of state.shots)drawShot(s);
for(const p of state.particles){ctx.fillStyle="#f0c84b";ctx.fillRect(p.x|0,p.y|0,2,2)}}
function drawHero(x,y){ctx.fillStyle="#fff";ctx.fillRect(x-5,y-8,10,12);ctx.fillStyle="#1e78d7";ctx.fillRect(x-4,y-11,8,5);ctx.fillStyle="#102033";ctx.fillRect(x-3,y-3,2,2);ctx.fillRect(x+1,y-3,2,2);ctx.fillStyle="#39a96b";ctx.fillRect(x-8,y+4,16,3);ctx.fillStyle="#f0c84b";ctx.fillRect(x+8,y-1,6,2)}
function drawBase(x,y){ctx.fillStyle="#fff";ctx.fillRect(x-13,y-17,22,26);ctx.fillStyle="#1e78d7";ctx.fillRect(x-8,y-13,12,7);ctx.fillStyle="#39a96b";ctx.fillRect(x-11,y+9,24,3);ctx.fillStyle="#f0c84b";ctx.fillRect(x-4,y-5,4,4)}
function drawTower(t){const c=defs[t.type].color;ctx.fillStyle="#fff";ctx.fillRect(t.x-9,t.y-9,18,18);ctx.strokeStyle="#6f8798";ctx.strokeRect(t.x-9,t.y-9,18,18);ctx.fillStyle=c;ctx.fillRect(t.x-5,t.y-5,10,10);ctx.fillStyle="#102033";ctx.fillRect(t.x-2,t.y-9,4,5)}
function drawEnemy(e){ctx.fillStyle=e.armored?"#6f8798":"#fff";ctx.fillRect(e.x-5,e.y-5,10,10);ctx.strokeStyle=e.armored?"#102033":"#6f8798";ctx.strokeRect(e.x-5,e.y-5,10,10);ctx.fillStyle="#1e78d7";ctx.fillRect(e.x-3,e.y-2,2,2);ctx.fillRect(e.x+2,e.y-2,2,2);ctx.fillStyle="#39a96b";ctx.fillRect(e.x-5,e.y-9,10*clamp(e.hp/e.maxHp,0,1),2)}
function drawShot(s){ctx.fillStyle=defs[s.type].color;ctx.fillRect(s.x|0,s.y|0,3,3)}
function updateHUD(){$("gold").textContent=Math.floor(state.gold);$("hp").textContent=Math.max(0,Math.ceil(state.hp));$("wave").textContent=state.wave;$("enhanceLevel").textContent="ENH "+state.enhance}
function flash(text){$("message").textContent=text;$("message").classList.remove("hidden");clearTimeout(flash.timer);flash.timer=setTimeout(()=>$("message").classList.add("hidden"),1300)}
function endGame(win){state.running=false;state.waveActive=false;$("upgradePanel").classList.add("hidden");$("gameOver").classList.remove("hidden");$("resultTitle").textContent=win?"DEFENSE COMPLETE":"SYSTEM FAILURE";$("resultText").textContent=win?(state.mode==="story"?"STORY MODE CLEAR // MONAXIA CORE UNLOCKED":"ENDLESS RECORD: WAVE "+state.wave):"防衛線が崩壊しました。"}
function point(ev){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)/r.width*W,y:(ev.clientY-r.top)/r.height*H}}
canvas.addEventListener("pointerdown",ev=>{if(state.running&&!$("upgradePanel").classList.contains("hidden"))return;if(state.running){const p=point(ev);placeTower(p.x,p.y)}});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>reset(b.dataset.mode)));
document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>{selectedBuild=b.dataset.template;document.querySelectorAll("[data-template]").forEach(x=>x.classList.remove("selected"));b.classList.add("selected");}));
function renderStats(){const rows=$("statRows");if(!rows)return;rows.innerHTML="";for(const key of STAT_KEYS){const row=document.createElement("div");row.className="stat-row";row.innerHTML="<span>"+STAT_LABELS[key]+"</span><b>"+formatStat(key)+"</b><span class=\"growth\">×"+statRatio(key).toFixed(2)+"</span>";rows.appendChild(row)}}
$("statBtn").addEventListener("click",()=>{renderStats();$("statPanel").classList.remove("hidden")});
$("statClose").addEventListener("click",()=>$("statPanel").classList.add("hidden"));
document.querySelectorAll("[data-tower]").forEach(b=>b.addEventListener("click",()=>{state.selected=b.dataset.tower;document.querySelectorAll(".tower-btn").forEach(x=>x.classList.remove("selected"));b.classList.add("selected")}));
$("waveBtn").addEventListener("click",startWave);$("storyNext").addEventListener("click",()=>$("storyPanel").classList.add("hidden"));
$("retryBtn").addEventListener("click",()=>reset(state.mode));$("menuBtn").addEventListener("click",()=>{state.running=false;$("gameOver").classList.add("hidden");$("controls").classList.add("hidden");$("menu").classList.remove("hidden")});
document.querySelector('[data-tower="gun"]').classList.add("selected");
function loop(ts){const dt=Math.min((ts-state.last)/1000,.05)||0;state.last=ts;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();