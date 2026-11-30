function damagePlayer(raw,type){if(state.dodgeTimer>0)return;if(state.defense.barrierActive){state.defense.barrierActive=false;state.barrierTimer=.35;flash("BARRIER // BLOCKED");return;}state.hurtTimer=.28;let damage=raw;const reduction=(type==="melee"?state.abilities.meleeReduction:state.abilities.shootReduction);damage*=1-reduction/100;state.hp-=damage;flash("BASE DAMAGE -"+Math.ceil(damage));if(state.hp<=0){if(!state.defense.revivalUsed&&state.defense.revivalLevel>0){state.defense.revivalUsed=true;state.hp=state.maxHp*state.defense.revivalLevel/100;flash("REVIVAL // "+state.defense.revivalLevel+"% HP");}else endGame(false)}}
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