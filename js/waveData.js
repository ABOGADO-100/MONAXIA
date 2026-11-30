(() => {
"use strict";

const ENEMY_TYPES = {
  small:  {jp:"MX-S01 / KAMIKAZE",firstWave:1,hp:1,attack:20,defense:0,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:0.7},attack:{base:1,perWave:0.8},defense:{base:0,perWave:0.05}},speed:200,attackSpeed:1,attackInterval:1,fireInterval:1,bulletSpeed:0,range:12,reward:1,spawnWeight:"danger",interval:[0.18,0.55],stunResistance:0,damageType:"self",basicAttack:{type:"self",range:12,damage:1},selfDestruct:{warning:.25,radius:12,damage:1}},
  ground: {jp:"MX-R02 / RIFLE",firstWave:1,hp:15,attack:30,defense:5,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:0.9},attack:{base:1,perWave:0.9},defense:{base:0,perWave:0.12}},speed:30,attackSpeed:0,attackInterval:60,fireInterval:60,bulletSpeed:30,range:150,reward:10,spawnWeight:"normal",interval:[0.45,0.90],stunResistance:1,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:120,kind:"ranged"}},
  fast:   {jp:"MX-F03 / STRIKER",firstWave:3,hp:12,attack:25,defense:5,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:0.8},attack:{base:1,perWave:1},defense:{base:0,perWave:0.12}},speed:120,attackSpeed:5,attackInterval:30,fireInterval:30,bulletSpeed:0,range:36,reward:50,spawnWeight:"danger",interval:[0.35,0.70],stunResistance:12,damageType:"melee",basicAttack:{type:"melee",damage:1,range:36}},
  medium: {jp:"MX-S04 / CHARGE",firstWave:4,hp:10,attack:50,defense:5,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:0.9},attack:{base:1,perWave:1.1},defense:{base:0,perWave:0.12}},speed:100,attackSpeed:1,attackInterval:1,fireInterval:1,bulletSpeed:0,range:22,reward:50,spawnWeight:"danger",interval:[0.55,1.00],stunResistance:1,damageType:"self",basicAttack:{type:"self",range:22,damage:1},selfDestruct:{warning:.45,radius:22,damage:1}},
  air:    {jp:"MX-A05 / DRONE",firstWave:5,hp:10,attack:30,defense:3,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:0.8},attack:{base:1,perWave:0.9},defense:{base:0,perWave:0.1}},speed:50,attackSpeed:0,attackInterval:75,fireInterval:75,bulletSpeed:30,range:150,reward:10,spawnWeight:"normal",interval:[0.45,0.90],stunResistance:3,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:120,kind:"ranged"}},
  slow:   {jp:"MX-H06 / BRUISER",firstWave:10,hp:50,attack:60,defense:5,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.1},attack:{base:1,perWave:1.1},defense:{base:0,perWave:0.18}},speed:40,attackSpeed:1,attackInterval:50,fireInterval:50,bulletSpeed:0,range:36,reward:100,spawnWeight:"danger",interval:[0.80,1.35],stunResistance:15,damageType:"melee",basicAttack:{type:"melee",damage:1,range:36}},
  large:  {jp:"MX-S07 / HEAVY CHARGE",firstWave:11,hp:100,attack:200,defense:10,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.3},attack:{base:1,perWave:1.25},defense:{base:0,perWave:0.25}},speed:10,attackSpeed:1,attackInterval:45,fireInterval:45,bulletSpeed:0,range:32,reward:300,spawnWeight:"danger",interval:[0.90,1.50],stunResistance:10,damageType:"self",basicAttack:{type:"self",range:32,damage:1},selfDestruct:{warning:.7,radius:32,damage:1}},
  heavy:  {jp:"MX-H08 / ARMORED",firstWave:13,hp:200,attack:40,defense:20,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.5},attack:{base:1,perWave:1},defense:{base:0,perWave:0.35}},speed:20,attackSpeed:5,attackInterval:75,fireInterval:75,bulletSpeed:0,range:150,reward:500,spawnWeight:"danger",interval:[1.10,1.80],stunResistance:40,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:170,kind:"heavyBasic"}},
  eliteS: {jp:"MX-E09 / RANGER",firstWave:18,hp:150,attack:100,defense:15,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.35},attack:{base:1,perWave:1.25},defense:{base:0,perWave:0.25}},speed:50,attackSpeed:10,attackInterval:72,fireInterval:72,bulletSpeed:50,range:220,reward:1000,spawnWeight:"danger",interval:[1.40,2.20],stunResistance:20,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:200,kind:"eliteBasic"}},
  eliteM: {jp:"MX-E10 / ASSAULT",firstWave:20,hp:150,attack:100,defense:15,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.35},attack:{base:1,perWave:1.35},defense:{base:0,perWave:0.25}},speed:100,attackSpeed:30,attackInterval:60,fireInterval:60,bulletSpeed:0,range:48,reward:1000,spawnWeight:"danger",interval:[1.20,2.00],stunResistance:10,damageType:"melee",basicAttack:{type:"melee",damage:1,range:48}},
  bossH:  {jp:"MX-BH25 / FORTRESS",firstWave:25,hp:1000,attack:150,defense:40,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.6},attack:{base:1,perWave:1.3},defense:{base:0,perWave:0.35}},speed:70,attackSpeed:15,attackInterval:75,fireInterval:75,bulletSpeed:0,range:180,reward:5000,spawnWeight:"boss",interval:[2.00,3.00],stunResistance:200,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:150,kind:"bossBasic"}},
  bossS:  {jp:"MX-BS25 / LANCER",firstWave:25,hp:1500,attack:200,defense:20,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.7},attack:{base:1,perWave:1.4},defense:{base:0,perWave:0.3}},speed:150,attackSpeed:20,attackInterval:75,fireInterval:75,bulletSpeed:0,range:260,reward:5000,spawnWeight:"boss",interval:[2.00,3.00],stunResistance:150,damageType:"shooting",basicAttack:{type:"projectile",damage:1,speed:160,kind:"bossBasic"}},
  bossM:  {jp:"MX-BM25 / REAPER",firstWave:25,hp:1500,attack:200,defense:20,growth:{hp:1,attack:1,defense:1},growthCurve:{hp:{base:1,perWave:1.7},attack:{base:1,perWave:1.4},defense:{base:0,perWave:0.3}},speed:150,attackSpeed:20,attackInterval:60,fireInterval:60,bulletSpeed:0,range:180,reward:5000,spawnWeight:"boss",interval:[2.00,3.00],stunResistance:150,damageType:"melee",basicAttack:{type:"melee",damage:1,range:48}}
};

const ENEMY_SPECIALS = {
  eliteS:{
    specialInterval:5,
    attacks:[
      {type:"projectile",count:1,damage:1,speed:180,spread:0,kind:"eliteLaser"},
      {type:"beam",warning:.35,damage:1.15,width:7,life:.25},
      {type:"missile",count:4,damage:.35,speed:145,spread:.24}
    ]
  },
  eliteM:{
    specialInterval:5.5,
    attacks:[
      {type:"sword",warning:.25,damage:1.0,range:48,width:10,life:.2},
      {type:"slash",count:3,damage:.55,range:44,interval:.16},
      {type:"thrust",warning:.35,speed:500,duration:.32,damage:1.35}
    ]
  },
  bossH:{
    specialInterval:4.5,
    attacks:[
      {type:"projectile",count:3,damage:.65,speed:190,spread:.24,kind:"tripleLaser"},
      {type:"projectile",count:12,damage:.22,speed:260,spread:.495,kind:"gatling"},
      {type:"missile",count:8,damage:.4,speed:150,spread:.32},
      {type:"missile",count:3,damage:.8,speed:120,spread:.16}
    ]
  },
  bossS:{
    specialInterval:5,
    attacks:[
      {type:"projectile",count:5,damage:.55,speed:210,spread:.64,kind:"beam"},
      {type:"beam",warning:.4,damage:1.35,width:9,life:.28},
      {type:"missile",count:20,damage:.22,speed:145,spread:.55}
    ],
    charge:{warning:.45,duration:.65,speed:520,damage:2}
  },
  bossM:{
    specialInterval:4.2,
    attacks:[
      {type:"projectile",count:8,damage:.18,speed:220,spread:.49,kind:"gatling"},
      {type:"swordCombo",warning:.3,count:3,damage:.5,range:58,perp:12,interval:.16,life:.16},
      {type:"thrust",warning:.35,speed:500,duration:.32,damage:1.5},
      {type:"beam",warning:.35,damage:1.2,width:10,life:.22}
    ],
    split:{count:3,hpRatio:.28,defenseRatio:.8,attackRatio:.7,dissipate:1.2}
  },
  heavy:{
    specialInterval:4.5,
    attacks:[{type:"missile",count:3,damage:.7,speed:170,spread:.3}]
  }
};

const COMPOSITIONS = {
  "自爆・小構築1": {
    firstWave:1,
    phases:[
      [{enemy:"small",count:3},{enemy:"ground",count:1}],
      [{enemy:"small",count:2},{enemy:"ground",count:2}]
    ]
  },
  "自爆・小構築2": {
    firstWave:1,
    phases:[
      [{enemy:"ground",count:2},{enemy:"small",count:4}],
      [{enemy:"small",count:2},{enemy:"ground",count:2}]
    ]
  },
  "チュートリアル自爆構築1": {
    firstWave:2,
    phases:[
      [{enemy:"small",count:1},{enemy:"ground",count:1}],
      [{enemy:"small",count:1},{enemy:"ground",count:1}]
    ]
  },
  "チュートリアル射撃構築1": {
    firstWave:3,
    phases:[
      [{enemy:"ground",count:3}],
      [{enemy:"ground",count:3}]
    ]
  },
  "チュートリアル混成構築1": {
    firstWave:4,
    phases:[
      [{enemy:"small",count:1},{enemy:"ground",count:3}],
      [{enemy:"ground",count:2},{enemy:"small",count:2}]
    ]
  },
  "射撃型構築0": {
    firstWave:3,
    phases:[
      [{enemy:"ground",count:4}],
      [{enemy:"ground",count:4}]
    ]
  },
  "射撃・自爆混成1": {
    firstWave:4,
    phases:[
      [{enemy:"small",count:2},{enemy:"ground",count:3}],
      [{enemy:"ground",count:4},{enemy:"small",count:1}]
    ]
  },
  "近接型構築0": {
    firstWave:3,
    phases:[
      [{enemy:"fast",count:3}],
      [{enemy:"fast",count:3}]
    ]
  },
  "空爆構築1": {
    firstWave:5,
    phases:[
      [{enemy:"air",count:8},{enemy:"ground",count:5}],
      [{enemy:"ground",count:4},{enemy:"air",count:6},{enemy:"small",count:10}]
    ]
  },
  "序盤空爆構築1": {
    firstWave:6,
    phases:[
      [{enemy:"air",count:7},{enemy:"ground",count:3}],
      [{enemy:"air",count:7},{enemy:"small",count:13}]
    ]
  },
  "自爆包囲構築1": {
    firstWave:4,
    phases:[
      [{enemy:"medium",count:3},{enemy:"small",count:10},{enemy:"ground",count:3}],
      [{enemy:"medium",count:3},{enemy:"fast",count:4}]
    ]
  },
  "終盤自爆包囲構築1": {
    firstWave:23,
    phases:[
      [{enemy:"medium",count:2},{enemy:"small",count:6},{enemy:"ground",count:3}],
      [{enemy:"medium",count:2},{enemy:"fast",count:4}]
    ]
  },
  "終盤護衛構築1": {
    firstWave:23,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"air",count:5},{enemy:"ground",count:7},{enemy:"eliteS",count:1}],
      [{enemy:"large",count:2},{enemy:"slow",count:2},{enemy:"medium",count:3},{enemy:"small",count:7},{enemy:"fast",count:3}]
    ]
  },
  "終盤決戦構築1": {
    firstWave:24,
    phases:[
      [{enemy:"large",count:4},{enemy:"heavy",count:2},{enemy:"ground",count:2},{enemy:"medium",count:3}],
      [{enemy:"eliteS",count:1},{enemy:"eliteM",count:1},{enemy:"fast",count:5},{enemy:"small",count:12}]
    ]
  },
  "高速突破構築1": {
    firstWave:5,
    phases:[
      [{enemy:"fast",count:8},{enemy:"air",count:4}],
      [{enemy:"fast",count:6},{enemy:"medium",count:2}]
    ]
  },
  "処理速度試験1": {
    firstWave:1,
    phases:[
      [{enemy:"small",count:25}],
      [{enemy:"small",count:25}]
    ]
  },
  "処理速度試験・序盤1": {
    firstWave:9,
    phases:[
      [{enemy:"small",count:18}],
      [{enemy:"small",count:17}]
    ]
  },
  "近接型構築1": {
    firstWave:10,
    phases:[
      [{enemy:"fast",count:4},{enemy:"slow",count:2}],
      [{enemy:"fast",count:4},{enemy:"slow",count:2}]
    ]
  },
  "中盤近接構築1": {
    firstWave:10,
    phases:[
      [{enemy:"fast",count:4},{enemy:"slow",count:1}],
      [{enemy:"fast",count:3},{enemy:"slow",count:2}]
    ]
  },
  "中盤混成構築1": {
    firstWave:12,
    phases:[
      [{enemy:"ground",count:3},{enemy:"fast",count:3},{enemy:"medium",count:1}],
      [{enemy:"ground",count:2},{enemy:"fast",count:2},{enemy:"medium",count:1}]
    ]
  },
  "中盤鈍足構築1": {
    firstWave:14,
    phases:[
      [{enemy:"slow",count:2},{enemy:"ground",count:3}],
      [{enemy:"slow",count:1},{enemy:"medium",count:2},{enemy:"fast",count:2}]
    ]
  },
  "突破阻止構築1": {
    firstWave:11,
    phases:[
      [{enemy:"large",count:1},{enemy:"medium",count:3},{enemy:"fast",count:4}],
      [{enemy:"slow",count:2},{enemy:"large",count:1}]
    ]
  },
  "重装護衛構築1": {
    firstWave:13,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"medium",count:5},{enemy:"ground",count:6},{enemy:"small",count:3}],
      [{enemy:"heavy",count:1},{enemy:"large",count:2}]
    ]
  },
  "鈍足構築1": {
    firstWave:10,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"large",count:3}],
      [{enemy:"slow",count:4},{enemy:"heavy",count:1}]
    ]
  },
  "防空突破構築1": {
    firstWave:13,
    phases:[
      [{enemy:"air",count:8},{enemy:"heavy",count:1},{enemy:"ground",count:4}],
      [{enemy:"large",count:2},{enemy:"air",count:4}]
    ]
  },
  "終盤防空突破構築1": {
    firstWave:16,
    phases:[
      [{enemy:"air",count:6},{enemy:"ground",count:4}],
      [{enemy:"slow",count:1},{enemy:"air",count:2},{enemy:"fast",count:1}]
    ]
  },
  "終盤入口防空構築1": {
    firstWave:16,
    phases:[
      [{enemy:"air",count:5},{enemy:"ground",count:3},{enemy:"slow",count:1}],
      [{enemy:"air",count:2},{enemy:"fast",count:1}]
    ]
  },
  "終盤入口総合構築1": {
    firstWave:17,
    phases:[
      [{enemy:"slow",count:1},{enemy:"medium",count:2},{enemy:"air",count:3},{enemy:"fast",count:3}],
      [{enemy:"heavy",count:1},{enemy:"air",count:2},{enemy:"fast",count:1}]
    ]
  },
  "エリート前哨構築1": {
    firstWave:19,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"large",count:1},{enemy:"ground",count:1},{enemy:"fast",count:3}],
      [{enemy:"slow",count:1},{enemy:"medium",count:2},{enemy:"fast",count:5}]
    ]
  },
  "プレイヤーキラー3": {
    firstWave:11,
    phases:[
      [{enemy:"small",count:20},{enemy:"fast",count:5}],
      [{enemy:"small",count:20},{enemy:"fast",count:5}]
    ]
  },
  "総合混成構築0": {
    firstWave:13,
    phases:[
      [{enemy:"slow",count:1},{enemy:"medium",count:1},{enemy:"air",count:4},{enemy:"fast",count:4}],
      [{enemy:"slow",count:1},{enemy:"medium",count:2},{enemy:"fast",count:2}]
    ]
  },
  "エリート護衛構築1": {
    firstWave:18,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"air",count:6},{enemy:"small",count:10}],
      [{enemy:"air",count:4},{enemy:"small",count:9}]
    ]
  },
  "弾幕構築1": {
    firstWave:18,
    phases:[
      [{enemy:"air",count:4},{enemy:"small",count:4}],
      [{enemy:"air",count:4},{enemy:"small",count:3}]
    ]
  },
  "終盤弾幕構築1": {
    firstWave:21,
    phases:[
      [{enemy:"ground",count:6},{enemy:"air",count:5}],
      [{enemy:"ground",count:6},{enemy:"air",count:6},{enemy:"eliteS",count:1}]
    ]
  },
  "終盤圧迫構築1": {
    firstWave:21,
    phases:[
      [{enemy:"ground",count:7},{enemy:"air",count:6},{enemy:"fast",count:2}],
      [{enemy:"eliteS",count:1}]
    ]
  },
  "決戦前哨構築1": {
    firstWave:22,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"heavy",count:1},{enemy:"large",count:2},{enemy:"fast",count:3}],
      [{enemy:"eliteM",count:1},{enemy:"slow",count:2},{enemy:"air",count:2}]
    ]
  },
  "最終防衛構築1": {
    firstWave:23,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"large",count:2},{enemy:"air",count:5},{enemy:"eliteS",count:1},{enemy:"eliteM",count:1}],
      [{enemy:"medium",count:1},{enemy:"fast",count:2},{enemy:"small",count:16},{enemy:"ground",count:1}]
    ]
  },
  "最終決戦構築1": {
    firstWave:24,
    phases:[
      [{enemy:"large",count:2},{enemy:"heavy",count:1},{enemy:"ground",count:1},{enemy:"air",count:1},{enemy:"medium",count:5}],
      [{enemy:"eliteS",count:1},{enemy:"eliteM",count:1},{enemy:"fast",count:5},{enemy:"small",count:13}]
    ]
  },
  "突破阻止構築0": {
    firstWave:18,
    phases:[
      [{enemy:"heavy",count:1},{enemy:"fast",count:5},{enemy:"large",count:1}],
      [{enemy:"medium",count:4},{enemy:"fast",count:3}]
    ]
  },
  "エリート強襲構築1": {
    firstWave:20,
    phases:[
      [{enemy:"fast",count:5},{enemy:"slow",count:2},{enemy:"medium",count:3},{enemy:"heavy",count:1}],
      [{enemy:"eliteM",count:1},{enemy:"eliteS",count:1}]
    ]
  },
  "エリート混成構築1": {
    firstWave:20,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"large",count:2},{enemy:"air",count:5}],
      [{enemy:"eliteM",count:1},{enemy:"fast",count:5}]
    ]
  },
  "プレイヤーキラー1": {
    firstWave:20,
    phases:[
      [{enemy:"large",count:6},{enemy:"heavy",count:3}],
      [{enemy:"eliteS",count:1},{enemy:"eliteM",count:1},{enemy:"ground",count:1}]
    ]
  },
  "プレイヤーキラー2": {
    firstWave:20,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"eliteM",count:1}],
      [{enemy:"eliteS",count:1}]
    ]
  },
  "終盤混成構築1": {
    firstWave:22,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"heavy",count:1},{enemy:"fast",count:4}],
      [{enemy:"eliteS",count:1},{enemy:"air",count:4}]
    ]
  },
  "終盤総合構築1": {
    firstWave:22,
    phases:[
      [{enemy:"eliteS",count:1},{enemy:"large",count:1},{enemy:"fast",count:5},{enemy:"heavy",count:2},{enemy:"slow",count:1},{enemy:"air",count:2}],
      [{enemy:"eliteS",count:1},{enemy:"eliteM",count:1},{enemy:"air",count:2}]
    ]
  },
  "重装ボス構築1": {
    firstWave:10,
    phases:[
      [{enemy:"small",count:10}],
      [{enemy:"bossH",count:1}]
    ]
  },
  "射撃ボス構築1": {
    firstWave:10,
    phases:[
      [{enemy:"ground",count:10}],
      [{enemy:"bossS",count:1}]
    ]
  },
  "近接ボス構築1": {
    firstWave:10,
    phases:[
      [{enemy:"fast",count:8},{enemy:"slow",count:2}],
      [{enemy:"bossM",count:1}]
    ]
  }
};

const WAVE_DATA = [
  {wave:1,kind:"normal",compositions:["自爆・小構築1"]},
  {wave:2,kind:"normal",compositions:["チュートリアル自爆構築1"]},
  {wave:3,kind:"normal",compositions:["チュートリアル射撃構築1"]},
  {wave:4,kind:"normal",compositions:["チュートリアル混成構築1"]},
  {wave:5,kind:"normal",compositions:["近接型構築0"]},
  {wave:6,kind:"mass",compositions:["序盤空爆構築1"]},
  {wave:7,kind:"normal",compositions:["自爆包囲構築1"]},
  {wave:8,kind:"normal",compositions:["高速突破構築1","射撃型構築0"]},
  {wave:9,kind:"mass",compositions:["処理速度試験・序盤1"]},
  {wave:10,kind:"boss",compositions:["重装ボス構築1","射撃ボス構築1","近接ボス構築1"],bossRandom:true},
  {wave:11,kind:"normal",compositions:["突破阻止構築1"]},
  {wave:12,kind:"normal",compositions:["中盤混成構築1"]},
  {wave:13,kind:"mass",compositions:["重装護衛構築1","防空突破構築1"]},
  {wave:14,kind:"normal",compositions:["中盤鈍足構築1"]},
  {wave:15,kind:"mass",compositions:["プレイヤーキラー3"]},
  {wave:16,kind:"normal",compositions:["終盤入口防空構築1"]},
  {wave:17,kind:"normal",compositions:["終盤入口総合構築1"]},
  {wave:18,kind:"mass",compositions:["エリート護衛構築1","弾幕構築1"]},
  {wave:19,kind:"normal",compositions:["エリート前哨構築1"]},
  {wave:20,kind:"boss",compositions:["重装ボス構築1","射撃ボス構築1","近接ボス構築1"],bossRandom:true},
  {wave:21,kind:"mass",compositions:["終盤圧迫構築1","終盤弾幕構築1"]},
  {wave:22,kind:"normal",compositions:["決戦前哨構築1"]},
  {wave:23,kind:"mass",compositions:["最終防衛構築1"]},
  {wave:24,kind:"mass",compositions:["最終決戦構築1"]},
  {wave:25,kind:"normal",compositions:["終盤総合構築1"]}
];

function buildEndlessWaveConfig(wave){
  if(wave<=25)return WAVE_DATA.find(w=>w.wave===wave)||null;
  const cycle=Math.floor((wave-26)/10);
  const bossWave=wave%10===0;
  const massWave=!bossWave&&(wave%3===0||wave%7===0);
  const earlyPool=["終盤圧迫構築1","終盤弾幕構築1","終盤護衛構築1","終盤決戦構築1","終盤混成構築1","終盤総合構築1"];
  const latePool=["終盤圧迫構築1","終盤弾幕構築1","終盤護衛構築1","終盤決戦構築1","終盤混成構築1","終盤総合構築1","突破阻止構築0","プレイヤーキラー1","プレイヤーキラー2","エリート混成構築1","エリート強襲構築1"];
  const pool=wave<36?earlyPool:latePool;
  const pick=(offset)=>pool[(cycle*3+wave+offset)%pool.length];
  const countScale=Math.min(1.9,1+cycle*.08+(massWave?.12:0));
  const phaseCount=(entry)=>Math.max(1,Math.round(entry.count*countScale));
  const makeScaled=(name,suffix)=>{
    const base=COMPOSITIONS[name];
    const generatedName="ENDLESS_"+wave+"_"+suffix;
    COMPOSITIONS[generatedName]={
      firstWave:wave,
      phases:base.phases.map(phase=>phase.map(entry=>({...entry,count:phaseCount(entry)})))
    };
    return generatedName;
  };
  if(bossWave){
    const bossScale=Math.min(2.2,1+cycle*.12);
    const supportScale=Math.min(1.8,1+cycle*.08);
    const makeBoss=(name,suffix)=>{
      const base=COMPOSITIONS[name];
      const generatedName="ENDLESS_"+wave+"_"+suffix;
      COMPOSITIONS[generatedName]={
        firstWave:wave,
        phases:base.phases.map(phase=>phase.map(entry=>({...entry,count:Math.max(1,Math.round(entry.count*(entry.enemy.startsWith("boss")?bossScale:supportScale)))})))
      };
      return generatedName;
    };
    return {
      wave,
      kind:"boss",
      compositions:[
        makeBoss("重装ボス構築1","BOSS_H"),
        makeBoss("射撃ボス構築1","BOSS_S"),
        makeBoss("近接ボス構築1","BOSS_M")
      ],
      bossRandom:true,
      maxSimultaneous:[4,6]
    };
  }
  const count=massWave?2:1;
  const compositions=[];
  for(let i=0;i<count;i++)compositions.push(makeScaled(pick(i*3),String(i)));
  return {
    wave,
    kind:massWave?"mass":"normal",
    compositions,
    maxSimultaneous:massWave
      ? [Math.min(55,30+cycle*2),Math.min(70,50+cycle*2)]
      : [Math.min(7,4+Math.floor(cycle/3)),Math.min(9,5+Math.floor(cycle/3))]
  };
}

function growthCurveValue(curve,wave){const base=curve?.base??0;const perWave=curve?.perWave??0;return base+Math.max(0,wave-1)*perWave;}

function calculateDifficultyScore(report,baseline){
  if(!report||!baseline)return 1;
  const hpRatio=baseline.totalHp>0?Math.max(.01,report.totalHp/baseline.totalHp):1;
  const attackRatio=baseline.totalAttack>0?Math.max(.01,report.totalAttack/baseline.totalAttack):1;
  const pressureRatio=baseline.activeAttackPressure>0?Math.max(.01,report.activeAttackPressure/baseline.activeAttackPressure):1;
  const countRatio=baseline.totalEnemies>0?Math.max(.01,report.totalEnemies/baseline.totalEnemies):1;
  return Math.pow(hpRatio,.30)*Math.pow(attackRatio,.25)*Math.pow(pressureRatio,.30)*Math.pow(countRatio,.15);
}

function buildWaveBalanceDiagnostics(maxWave=25,playerGrowth=1){
  if(arguments.length===1&&maxWave<=10){playerGrowth=maxWave;maxWave=25;}
  const reports=Array.from({length:Math.max(1,Math.floor(maxWave))},(_,i)=>getWaveBalanceReport(i+1,playerGrowth)).filter(Boolean);
  const normalReports=reports.filter(r=>r.kind!=="boss");
  const baseline=normalReports[0];
  const endpoint=normalReports[normalReports.length-1];
  const endpointScore=calculateDifficultyScore(endpoint,baseline);
  const firstWave=normalReports[0]?.wave??1;
  const lastWave=normalReports[normalReports.length-1]?.wave??firstWave;

  return reports.map((report,i)=>{
    const prev=reports[i-1];
    const hpRatio=prev&&prev.totalHp>0?report.totalHp/prev.totalHp:1;
    const attackRatio=prev&&prev.totalAttack>0?report.totalAttack/prev.totalAttack:1;
    const attackPressureRatio=prev&&prev.totalAttackPressure>0?report.totalAttackPressure/prev.totalAttackPressure:1;
    const enemyCountRatio=prev&&prev.totalEnemies>0?report.totalEnemies/prev.totalEnemies:1;
    const difficultyScore=calculateDifficultyScore(report,baseline);
    const progress=lastWave>firstWave?Math.max(0,Math.min(1,(report.wave-firstWave)/(lastWave-firstWave))):0;
    const targetDifficultyScore=report.kind==="boss"
      ? Math.max(endpointScore*1.15,difficultyScore)
      : Math.pow(Math.max(1,endpointScore),progress);
    const difficultyRatio=targetDifficultyScore>0?difficultyScore/targetDifficultyScore:1;
    const targetBand=report.kind==="boss"
      ? {min:1.00,max:1.35}
      : (report.kind==="mass" ? {min:.80,max:1.25} : {min:.85,max:1.20});
    const balanceStatus=difficultyRatio<targetBand.min?"LOW":(difficultyRatio>targetBand.max?"HIGH":"OK");
    const warnings=[];
    if(i>0){
      if(hpRatio>2.5)warnings.push("TOTAL_HP_SPIKE");
      else if(hpRatio>2.0)warnings.push("TOTAL_HP_SPIKE_HARD");
      else if(hpRatio>1.5)warnings.push("TOTAL_HP_SPIKE_SOFT");
      if(attackRatio>2.5)warnings.push("TOTAL_ATTACK_SPIKE");
      else if(attackRatio>2.0)warnings.push("TOTAL_ATTACK_SPIKE_HARD");
      else if(attackRatio>1.5)warnings.push("TOTAL_ATTACK_SPIKE_SOFT");
      if(attackPressureRatio>2.5)warnings.push("ATTACK_PRESSURE_SPIKE");
      else if(attackPressureRatio>2.0)warnings.push("ATTACK_PRESSURE_SPIKE_HARD");
      else if(attackPressureRatio>1.5)warnings.push("ATTACK_PRESSURE_SPIKE_SOFT");
      if(enemyCountRatio>2.5)warnings.push("ENEMY_COUNT_SPIKE");
      else if(enemyCountRatio>2.0)warnings.push("ENEMY_COUNT_SPIKE_HARD");
      else if(enemyCountRatio>1.5)warnings.push("ENEMY_COUNT_SPIKE_SOFT");
      if(hpRatio<.6)warnings.push("TOTAL_HP_DROP");
      if(attackRatio<.6)warnings.push("TOTAL_ATTACK_DROP");
      if(attackPressureRatio<.6)warnings.push("ATTACK_PRESSURE_DROP");
    }
    if(balanceStatus==="HIGH")warnings.push("TARGET_DIFFICULTY_HIGH");
    else if(balanceStatus==="LOW")warnings.push("TARGET_DIFFICULTY_LOW");
    if(report.kind==="mass"&&report.totalHp<=0)warnings.push("EMPTY_MASS_WAVE");
    if(report.bossRandom&&report.bossVariantReports?.length)warnings.push("BOSS_VARIANT_EXPECTED");
    return {
      ...report,
      hpRatio,
      attackRatio,
      attackPressureRatio,
      enemyCountRatio,
      difficultyScore,
      targetDifficultyScore,
      difficultyRatio,
      targetBand,
      balanceStatus,
      warnings
    };
  });
}

function buildWaveBalanceSummary(maxWave=25,playerGrowth=1){
  if(arguments.length===1&&maxWave<=10){playerGrowth=maxWave;maxWave=25;}
  return buildWaveBalanceDiagnostics(maxWave,playerGrowth).map(r=>({
    wave:r.wave,kind:r.kind,enemies:r.totalEnemies,
    totalHp:Math.round(r.totalHp*10)/10,
    totalAttack:Math.round(r.totalAttack*10)/10,
    totalAttackPressure:Math.round(r.totalAttackPressure*10)/10,
    activeAttackPressure:Math.round(r.activeAttackPressure*10)/10,
    hpRatio:Math.round(r.hpRatio*100)/100,
    attackRatio:Math.round(r.attackRatio*100)/100,
    attackPressureRatio:Math.round(r.attackPressureRatio*100)/100,
    difficultyScore:Math.round(r.difficultyScore*100)/100,
    targetDifficultyScore:Math.round(r.targetDifficultyScore*100)/100,
    difficultyRatio:Math.round(r.difficultyRatio*100)/100,
    targetBand:{min:Math.round(r.targetBand.min*100)/100,max:Math.round(r.targetBand.max*100)/100},
    balanceStatus:r.balanceStatus,
    warnings:[...r.warnings]
  }));
}

function formatWaveBalanceReport(maxWave=25,playerGrowth=1){
  if(arguments.length===1&&maxWave<=10){playerGrowth=maxWave;maxWave=25;}
  const rows=buildWaveBalanceSummary(maxWave,playerGrowth);
  const header="WAVE | TYPE | ENEMIES | TOTAL HP | TOTAL ATK | ATK PRESSURE | ACTIVE PRESSURE | HP x | ATK x | PRESSURE x | DIFF x | STATUS | WARNINGS";
  const lines=rows.map(r=>[
    String(r.wave).padStart(2,"0"),String(r.kind).padEnd(6," "),String(r.enemies).padStart(3," "),
    String(r.totalHp).padStart(8," "),String(r.totalAttack).padStart(9," "),String(r.totalAttackPressure).padStart(13," "),String(r.activeAttackPressure).padStart(15," "),
    r.hpRatio.toFixed(2).padStart(4," "),r.attackRatio.toFixed(2).padStart(5," "),r.attackPressureRatio.toFixed(2).padStart(9," "),
    r.difficultyRatio.toFixed(2).padStart(5," "),
    r.balanceStatus.padEnd(4," "),
    r.warnings.join(",")||"-"
  ].join(" | "));
  return [header,...lines].join("\n");
}

function validateWaveData() {
  const errors=[];
  const lastUse={};
  for (const wave of WAVE_DATA) {
    const maxSim = wave.kind==="mass" ? [30,50] : [4,5];
    wave.maxSimultaneous=maxSim;
    let waveRegisteredCount=0;
    for (const name of wave.compositions) {
      const c=COMPOSITIONS[name];
      if(!c){errors.push("Unknown composition: "+name);continue;}
      const totalCount=c.phases.flat().reduce((sum,e)=>sum+e.count,0);
      waveRegisteredCount+=totalCount;
      if(c.firstWave>wave.wave) errors.push(name+" used before firstWave at wave "+wave.wave);
      for(const phase of c.phases) for(const entry of phase) {
        const e=ENEMY_TYPES[entry.enemy];
        if(!e) errors.push("Unknown enemy: "+entry.enemy);
        else if(e.firstWave>wave.wave) errors.push(entry.enemy+" used before firstWave at wave "+wave.wave);
        if(e.growthCurve&&!e.growthCurve.hp||e.growthCurve&&!e.growthCurve.attack||e.growthCurve&&!e.growthCurve.defense) errors.push("Incomplete growthCurve: "+entry.enemy);
      }
      if(lastUse[name]!==undefined && wave.wave-lastUse[name]<3 && !(lastUse[name]<=2 && wave.wave<=2)) {
        errors.push("Cooldown violation: "+name+" at wave "+wave.wave);
      }
      lastUse[name]=wave.wave;
    }
    if(wave.kind==="mass" && waveRegisteredCount<30) errors.push("Mass wave has fewer than 30 registered enemies: wave "+wave.wave+" ("+waveRegisteredCount+")");
    if(wave.kind==="mass" && waveRegisteredCount>50) errors.push("Mass wave has more than 50 registered enemies: wave "+wave.wave+" ("+waveRegisteredCount+")");
  }
  return errors;
}

function getEnemySpecialPressure(type,attack){
  const special=ENEMY_SPECIALS[type];
  if(!special?.attacks?.length)return 0;
  const interval=Math.max(.5,special.specialInterval??4);
  let damagePerCycle=0;
  for(const move of special.attacks){
    const count=move.count??1;
    const damage=move.damage??1;
    if(move.type==="slash"||move.type==="swordCombo") damagePerCycle+=count*damage;
    else damagePerCycle+=count*damage;
  }
  if(special.charge) damagePerCycle+=special.charge.damage??0;
  return attack*damagePerCycle/interval;
}

function getEnemyWaveStats(type,wave,playerGrowth=1){
  const d=ENEMY_TYPES[type];
  if(!d)return null;
  const correction=1+Math.max(0,playerGrowth-1)*0.5;
  const hp=d.hp*growthCurveValue(d.growthCurve?.hp,wave)*correction*(d.growth?.hp??1);
  const attack=d.attack*growthCurveValue(d.growthCurve?.attack,wave)*correction*(d.growth?.attack??1);
  const defense=d.defense+growthCurveValue(d.growthCurve?.defense,wave)*(d.growth?.defense??1);
  const attackIntervalSeconds=clampAttackIntervalSeconds(d.attackInterval);
  const basicAttackPressure=d.damageType==="self"?attack:attack/attackIntervalSeconds;
  const specialPressure=getEnemySpecialPressure(type,attack);
  // Specials are burst threats, not continuous DPS; weight them below basic attacks for sustained-pressure diagnostics.
  const attackPressure=basicAttackPressure+specialPressure*.35;
  return {type,wave,hp,attack,defense,attackInterval:d.attackInterval,attackIntervalSeconds,basicAttackPressure,specialPressure,attackPressure};
}

function clampAttackIntervalSeconds(frames){
  return Math.max(.05,Math.min(3,(frames??60)/60));
}

function getWaveBalanceReport(wave,playerGrowth=1){
  const w=wave<=WAVE_DATA.length
    ? WAVE_DATA.find(x=>x.wave===wave)
    : buildEndlessWaveConfig(wave);
  if(!w)return null;

  const buildCompositionReport=(compositionNames)=>{
    const counts={};
    for(const name of compositionNames){
      const c=COMPOSITIONS[name];
      if(!c)continue;
      for(const phase of c.phases)for(const entry of phase)counts[entry.enemy]=(counts[entry.enemy]??0)+entry.count;
    }
    const enemies=[];
    let totalHp=0,totalAttack=0,totalAttackPressure=0,totalEnemies=0;
    for(const [type,count] of Object.entries(counts)){
      const s=getEnemyWaveStats(type,wave,playerGrowth);
      if(!s)continue;
      const row={...s,count,totalHp:s.hp*count,totalAttack:s.attack*count,totalAttackPressure:s.attackPressure*count};
      enemies.push(row);
      totalEnemies+=count;
      totalHp+=row.totalHp;
      totalAttack+=row.totalAttack;
      totalAttackPressure+=row.totalAttackPressure;
    }
    const maxActive=w.kind==="mass"
      ? (w.maxSimultaneous?.[0]??30)
      : (w.maxSimultaneous?.[1]??5);
    const activeAttackPressure=totalEnemies>0?totalAttackPressure*Math.min(1,maxActive/totalEnemies):0;
    return {compositions:[...compositionNames],counts,enemies,totalEnemies,totalHp,totalAttack,totalAttackPressure,activeAttackPressure};
  };

  const bossVariantReports=w.bossRandom?w.compositions.map(name=>buildCompositionReport([name])):[];
  const selectedCompositions=w.bossRandom?[w.compositions[0]]:w.compositions;
  const selected=buildCompositionReport(selectedCompositions);

  let totals={totalEnemies:selected.totalEnemies,totalHp:selected.totalHp,totalAttack:selected.totalAttack,totalAttackPressure:selected.totalAttackPressure,activeAttackPressure:selected.activeAttackPressure};
  if(bossVariantReports.length){
    const average=(key)=>bossVariantReports.reduce((sum,r)=>sum+r[key],0)/bossVariantReports.length;
    totals={totalEnemies:average("totalEnemies"),totalHp:average("totalHp"),totalAttack:average("totalAttack"),totalAttackPressure:average("totalAttackPressure"),activeAttackPressure:average("activeAttackPressure")};
  }

  return {
    wave,kind:w.kind,compositions:[...selectedCompositions],counts:selected.counts,enemies:selected.enemies,
    totalEnemies:totals.totalEnemies,totalHp:totals.totalHp,totalAttack:totals.totalAttack,totalAttackPressure:totals.totalAttackPressure,activeAttackPressure:totals.activeAttackPressure,
    maxSimultaneous:w.maxSimultaneous??(w.kind==="mass"?[30,50]:[4,5]),
    bossRandom:!!w.bossRandom,bossVariantReports
  };
}

const validationErrors=validateWaveData(); if(validationErrors.length) console.warn("MONAXIA wave data:",validationErrors); window.MONAXIA_WAVES={ENEMY_TYPES,ENEMY_SPECIALS,COMPOSITIONS,WAVE_DATA,buildEndlessWaveConfig,growthCurveValue,getEnemyWaveStats,getWaveBalanceReport,buildWaveBalanceDiagnostics,buildWaveBalanceSummary,formatWaveBalanceReport,validateWaveData};
})();