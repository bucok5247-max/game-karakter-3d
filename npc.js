(function(){
var files=["man-in-polo-shirt.glb","man-in-shorts-and-cap.glb","man-with-backpack.glb","older-man-in-cardigan.glb","woman-in-denim-jacket.glb","woman-in-tracksuit.glb"];
var models=[],mixers=[],done=false,last=performance.now();
var credit=document.createElement("div");
credit.textContent="NPC models: vinish.dev (CC BY 4.0)";
credit.style.cssText="position:fixed;right:8px;bottom:8px;font-size:10px;color:#fff;opacity:.7;z-index:99;pointer-events:none";
document.body.appendChild(credit);
function loadScript(src,cb){var s=document.createElement("script");s.src=src;s.onload=cb;document.head.appendChild(s)}
loadScript("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js",function(){
 var loader=new THREE.GLTFLoader(),left=files.length;
 files.forEach(function(f,i){loader.load(f,function(g){models[i]=g;if(--left===0)ready()},undefined,function(){if(--left===0)ready()})});
});
var sceneRef=null,camRef=null;
var origRender=THREE.WebGLRenderer.prototype.render;
THREE.WebGLRenderer.prototype.render=function(scene,camera){
 sceneRef=scene;camRef=camera;
 var now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;
 mixers.forEach(function(m){
   if(!m.group.visible)return;
   var p=m.group.position,sp=m.prev?Math.hypot(p.x-m.prev.x,p.z-m.prev.z)/Math.max(dt,.001):0;
   m.prev={x:p.x,z:p.z};
   var want=sp>4?m.run:(sp>.2?m.walk:m.idle);
   if(want&&m.current!==want){if(m.current)m.current.fadeOut(.2);want.reset().fadeIn(.2).play();m.current=want}
   if(m.current===m.walk)m.walk.timeScale=Math.max(.6,sp/1.8);
   m.mixer.update(dt);
   if(camRef&&p.distanceTo(camRef.position)>60)m.group.visible=false;
 });
 return origRender.call(this,scene,camera);
};
function ready(){
 if(done||!sceneRef){setTimeout(ready,500);return}
 done=true;
 var warga=[];
 sceneRef.traverse(function(o){if(o.limb&&o.j&&o.s!==undefined)warga.push(o)});
 var good=models.filter(Boolean);
 if(!good.length)return;
 warga.forEach(function(g,i){
   var src=good[i%good.length];
   var clone=THREE.SkeletonUtils.clone(src.scene);
   var box=new THREE.Box3().setFromObject(clone);
   var h=box.max.y-box.min.y||1,sc=1.75/h;
   clone.scale.setScalar(sc);
   clone.position.y=-box.min.y*sc;
   clone.traverse(function(o){if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
   g.children.slice().forEach(function(c){c.visible=false});
   g.add(clone);
   var mixer=new THREE.AnimationMixer(clone);
   function find(name){var c=src.animations.filter(function(a){return a.name.toLowerCase().indexOf(name)>=0})[0];return c?mixer.clipAction(c):null}
   var walk=find("walk"),idle=find("idle")||walk,run=find("run")||walk;
   if(walk)walk.play();
   mixers.push({group:g,mixer:mixer,walk:walk,idle:idle,run:run,current:walk,prev:null});
 });
}
})();
