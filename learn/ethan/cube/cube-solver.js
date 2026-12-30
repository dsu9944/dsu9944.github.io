(function(){
"use strict";
const script=document.currentScript,url=script&&new URL("cube-solver-worker.js?v=17",script.src).href;
let worker=null,isReady=false,seq=0,failed=false;
const pending=new Map();
function fail(){
 failed=true;isReady=false;
 pending.forEach(p=>{clearTimeout(p.timer);p.resolve(null);});pending.clear();
 if(worker){try{worker.terminate();}catch(e){}worker=null;}
}
function start(){
 if(worker||failed||!url||typeof Worker==="undefined")return;
 try{
  worker=new Worker(url);
  worker.onmessage=function(e){
   const d=e.data||{};
   if(d.ready){isReady=true;return;}
   const p=pending.get(d.id);if(!p)return;
   pending.delete(d.id);clearTimeout(p.timer);
   p.resolve(typeof d.solution==="string"?d.solution.trim().split(/\s+/).filter(Boolean):null);
  };
  worker.onerror=fail;
 }catch(e){fail();}
}
window.CubeLocalSolver={
 ready:()=>isReady,start:start,
 solveFromTo:function(from,to){
  if(from===to)return Promise.resolve([]);
  start();
  if(!isReady||!worker)return Promise.resolve(null);
  try{
   const E=window.CubeEngine,rel=E.relativeCubies(to,from),state=rel&&E.faceletsFromCubies(rel);
   if(!state)return Promise.resolve(null);
   return new Promise(resolve=>{
    const id=++seq;
    const timer=setTimeout(()=>{pending.delete(id);resolve(null);},2000);
    pending.set(id,{resolve,timer});worker.postMessage({id:id,state:state});
   });
  }catch(e){return Promise.resolve(null);}
 }
};
setTimeout(start,1000);
})();
