(()=>{
"use strict";
const ids=["settingsPanel","leaderboardPanel","statPanel","resultPanel","gameOver","storyPanel","upgradePanel"];
let stack=[];
const $=id=>document.getElementById(id);
const visible=id=>{const el=$(id);return !!el&&!el.classList.contains("hidden")};
function open(id){
  const target=$(id);
  if(!target)return false;
  const current=ids.find(other=>other!==id&&visible(other));
  if(current)stack.push(current);
  const previousIndex=stack.lastIndexOf(id);
  if(previousIndex>=0)stack=stack.slice(0,previousIndex);
  ids.forEach(other=>{if(other!==id)$(other)?.classList.add("hidden")});
  target.classList.remove("hidden");
  target.setAttribute("aria-modal","true");
  return true;
}
function close(id,{restore=true}={}){
  $(id)?.classList.add("hidden");
  $(id)?.removeAttribute("aria-modal");
  if(!restore)return;
  while(stack.length){
    const previous=stack.pop();
    const target=$(previous);
    if(target){target.classList.remove("hidden");target.setAttribute("aria-modal","true");break;}
  }
}
function closeAll(){
  stack=[];
  ids.forEach(id=>{$(id)?.classList.add("hidden");$(id)?.removeAttribute("aria-modal")});
}
window.MONAXIA_UI={open,close,closeAll,isVisible:visible};
})();