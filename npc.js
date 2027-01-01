(function(){
var files=["man-in-polo-shirt.glb","man-with-backpack.glb","older-man-in-cardigan.glb","woman-in-tracksuit.glb"];
var models=[],mixers=[],last=performance.now(),counter=0,playerMarked=false,candCount=0;
var credit=document.createElement("div");
credit.textContent="NPC: loading...";
credit.style.cssText="position:fixed;right:8px;bottom:8px;font-size:11px;color:#fff;background:rgba(0,0,0,.5);padding:2px 6px;z-index:99;pointer-events:none";
document.body.appendChild(credit);
function loadScript(src,cb){var s=document.createElement("script");s.src=src;s.onload=cb;document.head.appendChild(s)}
loadScript("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js",function(){
 var loader=new THREE.GLTFLoader();
 files.forEach(function(f,i){loader.load(f,function(g){models[i]=g},undefined,function(){models[i]=null})});
});
var sceneRef=null,camRef=null;
var origRender=THREE.WebGLRenderer.prototype.render;
THREE.WebGLRenderer.prototype.render=function(scene,camera){
 sceneRef=scene;camRef=camera;
 var now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;
 mixers.forEach(function(m){
   var p=new THREE.Vector3();m.group.getWorldPosition(p);
   m.clone.visible=!camRef||p.distanceTo(camRef.position)<=60;
   if(!m.clone.visible)return;
   var sp=m.prev?Math.hypot(p.x-m.prev.x,p.z-m.prev.z)/Math.max(dt,.001):0;
   m.prev={x:p.x,z:p.z};
   var want=sp>4?m.run:(sp>.2?m.walk:m.idle);
   if(want&&m.current!==want){if(m.current)m.current.fadeOut(.2);want.reset().fadeIn(.2).play();m.current=want}
   if(m.current===m.walk)m.walk.timeScale=Math.max(.6,sp/1.8);
   m.mixer.update(dt);
 });
 return origRender.call(this,scene,camera);
};
function attach(g){
 var good=models.filter(Boolean);
 if(!good.length)return;
 var src=good[counter++%good.length];
 var clone=THREE.SkeletonUtils.clone(src.scene);
 var box=new THREE.Box3().setFromObject(clone);
 var h=box.max.y-box.min.y||1,sc=1.75/h;
 clone.scale.setScalar(sc);
 clone.position.y=-box.min.y*sc;
 clone.traverse(function(o){if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
 g.children.slice().forEach(function(c){c.visible=false});
 g.add(clone);
 g.userData.npcDone=true;
 var mixer=new THREE.AnimationMixer(clone);
 function find(name){var c=src.animations.filter(function(a){return a.name.toLowerCase().indexOf(name)>=0})[0];return c?mixer.clipAction(c):null}
 var walk=find("walk"),idle=find("idle")||walk,run=find("run")||walk;
 if(walk)walk.play();
 mixers.push({group:g,clone:clone,mixer:mixer,walk:walk,idle:idle,run:run,current:walk,prev:null});
}
function humanSized(o){
 if(!o.isGroup||o.children.length<2)return false;
 var box=new THREE.Box3().setFromObject(o);
 var sx=box.max.x-box.min.x,sy=box.max.y-box.min.y,sz=box.max.z-box.min.z;
 return sy>1.0&&sy<2.8&&sx<2&&sz<2;
}
setInterval(function(){
 var loaded=models.filter(Boolean).length;
 credit.textContent="NPC vinish.dev | model: "+loaded+"/"+files.length+" | kandidat: "+candCount+" | terpasang: "+mixers.length;
 if(!sceneRef||!camRef||loaded===0)return;
 var all=[];
 sceneRef.traverse(function(o){if(humanSized(o))all.push(o)});
 var cands=all.filter(function(o){
   if(o.userData.npcDone||o.userData.isPlayer)return false;
   var p=o.parent;
   while(p){if(all.indexOf(p)>=0)return false;p=p.parent}
   return true;
 });
 candCount=cands.length+mixers.length;
 if(!playerMarked&&cands.length){
   cands.sort(function(a,b){
     var pa=new THREE.Vector3(),pb=new THREE.Vector3();
     a.getWorldPosition(pa);b.getWorldPosition(pb);
     return pa.distanceTo(camRef.position)-pb.distanceTo(camRef.position);
   });
   var p0=new THREE.Vector3();cands[0].getWorldPosition(p0);
   if(p0.distanceTo(camRef.position)<10){
     cands[0].userData.isPlayer=true;
     playerMarked=true;
     cands.shift();
   }
 }
 cands.forEach(attach);
},1000);
})();
