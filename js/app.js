(()=>{"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
const waveBalanceDiagnostics=window.MONAXIA_WAVES?.buildWaveBalanceDiagnostics?.(1)||[];
const waveBalanceSummary=window.MONAXIA_WAVES?.buildWaveBalanceSummary?.(1)||[];
if(waveBalanceDiagnostics.some(r=>r.warnings?.length)) console.warn("MONAXIA balance diagnostics:",waveBalanceDiagnostics.filter(r=>r.warnings.length));
if(waveBalanceSummary.length){
  console.groupCollapsed("MONAXIA // WAVE BALANCE REPORT");
  console.table(waveBalanceSummary.map(r=>({WAVE:r.wave,TYPE:r.kind,ENEMIES:r.enemies,HP:r.totalHp,ATTACK:r.totalAttack,PRESSURE:r.totalAttackPressure,"ACTIVE PRESSURE":r.activeAttackPressure,"HP x":r.hpRatio,"ATK x":r.attackRatio,"PRESSURE x":r.attackPressureRatio,"DIFF x":r.difficultyRatio,STATUS:r.balanceStatus,WARNINGS:r.warnings.join(",")})));
  console.log(window.MONAXIA_WAVES?.formatWaveBalanceReport?.(1)||"");
  console.groupEnd();
}
const W=canvas.width,H=canvas.height;const PLAYER={x:48,y:135};
const path=[{x:490,y:135},{x:430,y:135},{x:360,y:135},{x:290,y:135},{x:220,y:135},{x:150,y:135},{x:90,y:135},{x:48,y:135}];
const STARTING_BUILDS={
  standard:{name:"STANDARD",stats:{hp:100,attack:20,rate:50,bulletSpeed:50,reload:50,accuracy:50}},
  rapid:{name:"RAPID FIRE",stats:{hp:85,attack:14,rate:90,bulletSpeed:55,reload:80,accuracy:45}},
  heavy:{name:"HEAVY",stats:{hp:130,attack:40,rate:25,bulletSpeed:45,reload:30,accuracy:55}},
  sniper:{name:"SNIPER",stats:{hp:80,attack:55,rate:15,bulletSpeed:95,reload:35,accuracy:95}},
  mobile:{name:"MOBILE",stats:{hp:90,attack:18,rate:65,bulletSpeed:80,reload:70,accuracy:65}}
};