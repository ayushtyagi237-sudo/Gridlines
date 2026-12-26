import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
const $=s=>document.getElementById(s), V=T.Vector3, pi=Math.PI, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
const cars=[['Apex','27','#ff5837',318,14.6,1],['Volt','08','#daff22',307,16.4,1.02],['Tidal','41','#40ede6',311,14.2,1.1],['Orion','63','#b181ff',326,13.3,.97],['Sol','95','#ff9a33',314,15.5,1.03],['Ghost','12','#c7defd',322,14.2,1.01]].map(([name,num,color,max,acc,grip],i)=>({name,num,color,max,acc,grip,i}))
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:true,powerPreference:'high-performance'}),camera=new T.PerspectiveCamera(48,1,.1,1600),shop=new T.Scene(),track=new T.Scene()
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18
let w,h,selected=0,state='shop',rot=0,drag,player,time=0,count=0,elapsed=0,lastLap=0,laps=[],flash='',until=0,boost=false,charge=1,ranking=[],keys={},best,place

const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
function resize(){w=innerWidth;h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt((state==="race"?[980000,2000000,3200000][prefs.quality]:2350000)/w/h)));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
resize();addEventListener('resize',resize)
function light(scene,col,pos,intensity){const sun=new T.DirectionalLight(col,intensity);sun.position.set(...pos);scene.add(sun)}
const env=new T.PMREMGenerator(renderer);shop.environment=track.environment=env.fromScene(new RoomEnvironment(),.04).texture;shop.environmentIntensity=1.04;track.environmentIntensity=.64;env.dispose()
shop.add(new T.HemisphereLight(0xefedff,0x99aafa,1));light(shop,0xffffff,[-3,6,3],2.4);light(shop,0xc5dfff,[1,3,-4],3.4)
function texture(width,height,draw){let c=document.createElement('canvas');c.width=width;c.height=height;draw(c.getContext('2d'),width,height);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function gradient(g,h,stops){let f=g.createLinearGradient(0,0,0,h);for(let [u,c] of stops)f.addColorStop(u,c);g.fillStyle=f;g.fillRect(0,0,g.canvas.width,h)}
shop.background=texture(32,512,(g,w,h)=>gradient(g,h,[[0,'#090b10'],[.33,'#273042'],[.435,'#536075'],[.445,'#252c35'],[.8,'#0d1015'],[1,'#08090a']]))
const shadowTex=texture(256,128,(g,w,h)=>{g.filter='blur(10px)';g.fillStyle='#000e';g.fillRect(25,18,206,92);g.fillRect(20,32,219,64)})
function shadow(){let o=new T.Mesh(new T.PlaneGeometry(6.95,2.94),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));o.rotation.order="YXZ";o.rotation.x=-pi/2;o.position.set(-.2,.024,0);return o}
let pad=shadow();shop.add(pad)
function carView(car,thumb=false){
 camera.clearViewOffset();camera.fov=thumb?24:25
 let d=thumb?8.05:Math.max(10.55,15.35/camera.aspect)
 let a=thumb?-.31:-.68+rot
 camera.position.set(-.2+Math.sin(a)*d,d*(thumb?.27:w<h?.34:.246),Math.cos(a)*d);camera.lookAt(-.2,.48,0)
 camera.updateProjectionMatrix()
 if(!thumb)camera.setViewOffset(w,h,w<h?0:-w*.039,h*(w<h?.061:.086),w,h)
 renderer.render(shop,camera)
}
const loader=new GLTFLoader()
async function load(){
 let bg=shop.background;shop.background=null;renderer.setSize(340,143,false);camera.aspect=340/143
 for(let car of cars){
  let bin=Uint8Array.from(atob(models[car.name]),c=>c.charCodeAt(0));delete models[car.name]
  car.root=(await loader.parseAsync(bin.buffer,'')).scene
  car.wheels=car.root.children.filter(m=>m.name!=='Chassis')
  car.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.side=T.DoubleSide;if(o.material.name.includes('slick'))o.material.roughness=.68}})
  shop.add(car.root);carView(car,true)
  const button=document.createElement('button');button.className='model';button.style.setProperty('--c',car.color)
  button.innerHTML='<img alt="" src="'+$('view').toDataURL()+'"><b>'+car.name+'</b><small>'+car.num+'</small>'
  button.onclick=()=>{pick(car.i);button.blur()};$('slots').append(button);shop.remove(car.root);car.shade=shadow()
 }
 shop.background=bg;resize();pick(0);$('start').disabled=false;requestAnimationFrame(frame)
}
function pick(i){
 selected=(i+6)%6;rot=0;let c=cars[selected]
 for(let a of cars){a.root.removeFromParent();a.shade.removeFromParent();a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);a.wheels.forEach(m=>m.rotation.z=0);$('slots').children[a.i].classList.toggle('selected',a===c)}
 shop.add(c.root);document.body.style.setProperty('--car',c.color)
 $('eyebrow').textContent='Garage   /   0'+(selected+1)+'   —   06'
 $('name').innerHTML=c.name+'<span>'+c.num+'</span>'
 $('stats').innerHTML='<div><strong>'+c.max+'</strong> km/h</div><div>0–100 <strong>'+accTime(c)+'s</strong></div><div>Grip <strong>'+Math.round(c.grip*100)+'</strong></div>'
}
function accTime(c){let v=0,t=0;while(v<27.778){v+=c.acc*(1-.7*v/(c.max/3.6))*.01;t+=.01}return t.toFixed(2)}
$('view').onpointerdown=e=>{if(state==='shop'){drag=e.clientX;$('view').setPointerCapture(e.pointerId)}}
$('view').onpointermove=e=>{if(drag!=null){rot+=(e.clientX-drag)*.009;drag=e.clientX}}
$('view').onlostpointercapture=()=>drag=null
// Closed circuit, sampled at equal distances in metres.
const venues=[
 ['Meridian GP','Alpine · Clear','#365a77',[[0,0],[0,-167],[37,-245],[150,-276],[229,-235],[239,-149],[166,-67],[214,5],[337,-4],[398,53],[360,161],[222,238],[110,228],[18,163],[0,96]]],
 ['Ember Ridge','Desert · Sunset','#994931',[[0,0],[0,-204],[68,-258],[193,-186],[375,-192],[523,-161],[563,-79],[460,-10],[325,-54],[198,-4],[253,83],[482,134],[498,231],[353,262],[80,216],[0,144]]],
 ['Nova Bay','City · Night','#473a98',[[0,0],[0,-185],[70,-245],[370,-245],[433,-183],[433,-112],[361,-62],[196,-67],[134,-7],[198,52],[385,59],[445,121],[445,178],[377,238],[268,233],[191,152],[58,151],[0,102]]],
 ['Storm Pines','Woodland · Rain','#245c53',[[0,0],[0,-172],[56,-228],[128,-181],[163,-57],[243,-44],[327,-197],[443,-222],[504,-95],[432,7],[482,139],[400,212],[254,158],[161,254],[45,255],[0,143]]]
].map(([name,desc,tone,coords])=>{
 let curve=new T.CatmullRomCurve3(coords.map(([x,z])=>new V(x,0,z)),true)
 curve.arcLengthDivisions=4000
 let len=curve.getLength(),n=Math.ceil(len/1.65),pts=curve.getSpacedPoints(n)
 let bb=new T.Box3().setFromPoints(pts)
 return {name,desc,tone,len,n,pts,center:bb.getCenter(new V()),size:bb.getSize(new V())}
})
const prefs={route:0,level:1,field:2,length:1,quality:innerWidth<760?0:1}
const modes=['Rookie','Sport','Pro','Elite'],counts=[0,3,5],lengths=[1,3,5]
try{let old=JSON.parse(localStorage.gridRSettings);for(let k in prefs)if(Number.isInteger(old?.[k])&&old[k]>=0&&old[k]<(k==='route'||k==='level'?4:3))prefs[k]=old[k]}catch{}
let L,N,points,venue,active=[],total,camMode=0,worldKey='',sun,sky,rain,glow,flame,burst=0,slipstream=false,boardTime=0,previousGear=1
function saveKey(){return ['gridR',prefs.route,prefs.field?prefs.level:0,prefs.field,prefs.length].join('.')}
function configure(){
 venue=venues[prefs.route];L=venue.len;N=venue.n;points=venue.pts;total=lengths[prefs.length]
 best=0;try{best=+localStorage.getItem(saveKey())||0;localStorage.gridRSettings=JSON.stringify(prefs)}catch{}
 $('current').textContent=$('event').textContent=venue.name
 $('record').textContent=best?'Best '+fmt(best):'No time set'
 $('distance').textContent=(L/1000).toFixed(2)+' km · '+total+(total===1?' lap':' laps')+' · '+(prefs.field?modes[prefs.level]:'Solo')
 map($('outline'),false)
 for(let [id,key] of Object.entries({routes:'route',level:'level',field:'field',length:'length',quality:'quality'})){
  Array.from($(id).children).forEach((el,j)=>{el.classList.toggle('active',prefs[key]===j);el.setAttribute('aria-pressed',String(prefs[key]===j));if(id==='level')el.disabled=!prefs.field})
 }
 $('level').style.opacity=prefs.field?1:.45
}
function option(id,key,i,html){
 let b=document.createElement('button');b.innerHTML=html;b.onclick=()=>{prefs[key]=i;configure()};$(id).append(b);return b
}
venues.forEach((v,i)=>{
 const b=option('routes','route',i,'<div class="small">0'+(i+1)+' &nbsp; / &nbsp; '+(v.len/1000).toFixed(2)+' km</div><canvas width="360" height="210"></canvas><strong>'+v.name+'</strong><div class="small sub">'+v.desc+'</div>')
 b.className='route';b.style.setProperty('--tone',v.tone);map(b.querySelector('canvas'),false,v)
})
for(let [key,labels] of Object.entries({level:modes,field:['Time trial','3 rivals','5 rivals'],length:['1 lap','3 laps','5 laps'],quality:['Light','High','Ultra']}))labels.forEach((v,i)=>option(key,key,i,v))
configure()
$('config').onclick=()=>{state='setup';$('setup').hidden=false}
$('close').onclick=()=>{$('setup').hidden=true;state='shop';shop.userData.view=null}
$('go').onclick=()=>{if(!$('start').disabled)begin()}
function cycleCam(){camMode=(camMode+1)%3;$('cam').textContent=['Chase','Close','T-cam'][camMode]}
$('cam').onclick=cycleCam

function at(d){let a=((d/L%1)+1)%1*N,i=Math.floor(a)%N;return points[i].clone().lerp(points[i+1],a%1)}
function dir(d){return at(d+2).sub(at(d-2)).normalize()}
function pos(d,l=0,y=0){let p=at(d),u=dir(d);p.x-=u.z*l;p.z+=u.x*l;p.y=y;return p}
function angle(d){let u=dir(d);return Math.atan2(-u.x,-u.z)}
function bend(d){let v=dir(d-6),u=dir(d+6);return (v.x*u.z-v.z*u.x)/12}
function map(canvas,live,route=venue){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,points=route.pts;g.clearRect(0,0,w,h)
 const sc=.84*Math.min(w/route.size.x,h/route.size.z)
 function xy(p){return [w/2+(p.x-route.center.x)*sc,h/2+(p.z-route.center.z)*sc]}
 g.beginPath();points.forEach(p=>g.lineTo(...xy(p)));g.closePath();g.lineJoin='round'
 for(let [width,col] of [[live?16:10,'#080b0ed6'],[live?7:5,live?'#ffffffbd':'#ddff41']]){g.strokeStyle=col;g.lineWidth=width;g.stroke()}
 if(live)for(let c of [...active.filter(c=>c!==player),player]){g.beginPath();g.arc(...xy(at(c.d)),c===player?12:7,0,7);g.fillStyle=c===player?'#dcff41':c.color;g.fill();g.strokeStyle='#121318';g.lineWidth=3;g.stroke()}
}
map($('outline'),false)
let seed=47;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function buildWorld(){
 const worldID=prefs.route+'-'+prefs.quality
 if(worldID===worldKey)return
 worldKey=worldID
 for(const c of cars){c.root.removeFromParent();c.shade.removeFromParent()}
 const used=new Set()
 track.traverse(m=>{
  if(m.geometry)used.add(m.geometry)
  if(m.material){used.add(m.material);for(const t of Object.values(m.material))if(t?.isTexture&&t!==shadowTex)used.add(t)}
  if(m.isInstancedMesh||m.isReflector)m.dispose()
 })
 used.forEach(x=>x.dispose());sun?.shadow.dispose();track.clear()
 const biome=prefs.route,desert=biome===1,night=biome===2,wet=biome===3,q=prefs.quality
 renderer.shadowMap.enabled=q>0
 renderer.shadowMap.type=T.PCFShadowMap
 seed=61+biome*123;rain=null
 track.environmentIntensity=night?.6:wet?.82:.72
 const haze=[0xbccedb,0xf0ab80,0x241c4c,0x91a3a9][biome]
 track.fog=new T.FogExp2(haze,[.0031,.0025,.0038,.0062][biome])
 let sunlight=new V(...[[-.64,.87,-.43],[-.47,.32,-.92],[.35,.92,.44],[-.5,1,.2]][biome]).normalize()
 sun=new T.DirectionalLight([0xfff1db,0xffac68,0xa7b9ff,0xe6f1ff][biome],[2.58,3.55,1.26,.86][biome])
 sun.castShadow=q>0;sun.userData.dir=sunlight
 sun.shadow.mapSize.setScalar(q===2?2048:1024);sun.shadow.bias=-.00022;sun.shadow.normalBias=.026;sun.shadow.radius=2
 Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:.2,far:156});sun.shadow.camera.updateProjectionMatrix()
 track.add(sun,sun.target,new T.HemisphereLight([0xe2f1ff,0xffdac5,0x92afff,0xdaedfc][biome],desert?0xab7352:0x777c86,night?.8:wet?1.46:1.13))
 sky=new T.Mesh(new T.SphereGeometry(1050,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 uniforms:{zen:{value:new T.Color([0x226fb5,0x654571,0x060822,0x384659][biome])},low:{value:new T.Color(haze)},sunDir:{value:sunlight},day:{value:night?0:wet?.18:1},cover:{value:wet?.92:desert?.26:night?.1:.55}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform vec3 zen,low,sunDir;uniform float day,cover;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.34,72.1)))*43758.5);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(ray);float y=max(.001,d.y);vec2 v=d.xz/(y+.055)*1.3;
 float cl=noise(v)*.5+noise(v*2.1)*.27+noise(v*5.)*.14+noise(v*12.)*.09;
 float s=max(0.,dot(sunDir,d));vec3 rgb=mix(low,zen,smoothstep(.0,.65,pow(y,.62)));
 rgb=mix(rgb,mix(low*.53,vec3(1.45,.97,.88),day*.64),smoothstep(.41,.72,cl)*cover*smoothstep(.01,.12,y));
 rgb+=day*vec3(1.,.65,.28)*(pow(s,12.)*.33+pow(s,240.)*1.4+smoothstep(.9997,.99987,s)*7.);
 gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 track.add(sky)

function mesh(geo,mat,x=0,y=0,z=0){let o=new T.Mesh(geo,mat);o.position.set(x,y,z);track.add(o);return o}
const paint=(color,map=null)=>new T.MeshLambertMaterial({color,map,side:T.DoubleSide})
function noise(n,r){let t=texture(512,512,(g,w,h)=>{let im=g.createImageData(w,h);for(let i=0;i<im.data.length;i+=4){let c=n+rand()*r;im.data.set([c,c,c,255],i)}g.putImageData(im,0,0)});t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
function strip(a,b,y,mat,tiling=1){
 let xyz=[],uv=[],id=[]
 for(let i=0;i<=N;i++){let d=i/N*L;xyz.push(...pos(d,a,y).toArray(),...pos(d,b,y).toArray());uv.push(0,d/tiling,1,d/tiling);let k=i*2;if(i<N)id.push(k,k+1,k+2,k+1,k+3,k+2)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(id);geo.computeVertexNormals();mesh(geo,mat)
}
for(let s of [-1,1])for(let i=0;i<105;i+=15){
 blockLight(i,s)
}
function blockLight(i,s){
 const t=new T.MeshStandardMaterial({color:0x28313c})
 let post=mesh(new T.CylinderGeometry(.065,.09,11,7),t);post.position.copy(pos(i,s*12,5.5))
 let top=mesh(new T.BoxGeometry(1.7,.17,.73),t);top.position.copy(pos(i,s*11.26,11));top.rotation.y=angle(i)
}
const grass=noise(130,118);grass.repeat.set(80,80)
mesh(new T.BoxGeometry(1800,.2,1800),paint(desert?0xca8958:night?0x232535:wet?0x355f38:0x64804d,grass),0,-.16,0)
const asphalt=texture(1024,1024,(g,w,h)=>{
 let a=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let k=(y*w+x)*4,c=64+rand()*53+4*Math.sin(x*4.6)+3*Math.sin(x*.22)
  a.data.set([c,c,c+2,255],k)
 }
 g.putImageData(a,0,0)
 for(let i=0;i<1400;i++){
  let x=rand()*w;g.fillStyle='rgba(5,7,11,'+(rand()*.09)+')';g.fillRect(x,0,rand()*3,h)
 }
 for(let x of [290,390,634,734]){
  let f=g.createLinearGradient(x-61,0,x+61,0);f.addColorStop(0,'#08091000');f.addColorStop(.5,'#08091055');f.addColorStop(1,'#08091000');g.fillStyle=f;g.fillRect(x-61,0,122,h)
 }
})
asphalt.wrapT=T.RepeatWrapping;asphalt.anisotropy=8
const surface=new T.MeshStandardMaterial({map:asphalt,color:night?0x626b8a:wet?0x707381:0xb7b7b4,bumpMap:asphalt,bumpScale:.024,roughness:wet?.43:night?.48:.84,metalness:wet?.26:.06,side:T.DoubleSide,envMapIntensity:wet?.42:.19})
strip(-8,8,0,surface,16)

if(q&&(wet||night)){
 // Mirror only the ribbon of asphalt, with a broken reflection on its aggregate.
 const road=track.children.find(m=>m.material===surface)
 const mirror=new Reflector(road.geometry.clone().rotateX(pi/2),{
  textureWidth:q===2?1024:640,textureHeight:q===2?576:360,multisample:0,clipBias:0
 })
 camera.layers.enable(1);road.layers.set(1);mirror.rotation.x=-pi/2;mirror.position.y=.005
 const mat=mirror.material
 mat.transparent=true;mat.depthWrite=false;mirror.renderOrder=-1
 mat.vertexShader='varying vec2 roadUV;\n'+mat.vertexShader.replace('vUv =','roadUV=uv; vUv =')
 mat.uniforms.grit={value:asphalt}
 mat.fragmentShader='varying vec2 roadUV;uniform sampler2D grit;\n'+mat.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 sampleAt=vUv.xy/vUv.w;
 float grain=texture2D(grit,roadUV).g;
 float pool=sin(roadUV.x*77.+roadUV.y)*.03+sin(roadUV.x*43.+roadUV.y*7.)*.06;
 sampleAt.y+=(grain-.094)*.092;
 vec4 base=texture2D(tDiffuse,sampleAt)*.44+texture2D(tDiffuse,sampleAt+vec2(.001,.004))*.28+texture2D(tDiffuse,sampleAt-vec2(.001,.004))*.28;
 `).replace('blendOverlay( base.rgb, color ), 1.0','base.rgb, clamp('+(wet?'.49':'.26')+'+pool-grain*.6,.075,.58)')
 track.add(mirror)
}

const curb=texture(16,128,g=>{g.fillStyle='#e3372e';g.fillRect(0,0,16,64);g.fillStyle='white';g.fillRect(0,64,16,64)});curb.wrapT=T.RepeatWrapping
for(let s of [-1,1]){
 strip(8*s,10*s,-.017,paint(desert?0x8f3524:night?0x23283a:0x236857));strip(7.52*s,8.46*s,.006,paint(0xffffff,curb),5.5)
 strip(7.38*s,7.56*s,.01,paint(0xffffff));strip(10*s,12*s,-.028,paint(0xbbab91))

}
let trees=[];let batches={},cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.75,1,1,6),cone=new T.ConeGeometry(1,1,8),dummy=new T.Object3D()
function part(geo,p,size,color,ry=0,rx=0){
 let set=batches[geo.uuid]??={geo,rows:[]};dummy.position.copy(p);dummy.scale.set(...size);dummy.rotation.set(rx,ry,0,'YXZ');dummy.updateMatrix();set.rows.push([dummy.matrix.clone(),new T.Color(color)])
}
function block(d,x,y,w,h,l,c){part(cube,pos(d,x,y),[w,h,l],c,angle(d))}
const signMats={}
function board(d,x,y,width,height,text,fg='#dcff41',bg='#101521',turn=0){
 let key=text+fg+bg+width;let mat=signMats[key]??=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture(1024,160,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='italic 1000 114px Arial';g.textAlign='center';g.fillText(text,512,120,925)})})
 let o=mesh(new T.PlaneGeometry(width,height),mat);o.position.copy(pos(d,x,y));o.rotation.y=angle(d)+turn
}
for(let i=0;i<L;i+=4){
 for(let s of [-1,1]){
  block(i,s*11.9,.43,.5,.98,4.25,Math.floor(i/16)%2?0xd6dbde:0x233041)
  if(i%12===0){block(i,s*12,1.6,.085,2.1,.085,0x414853);block(i,s*12,2.58,.066,.055,12.4,0x424453)}
  if(i%48===0)board(i,s*11.53,.52,7.7,.87,i%96?'GRIDLINE':venue.name.toUpperCase(),i%96?'#dcff41':'white','#141926',-s*pi/2)
  if(i>144&&i<L-95&&rand()<.69){
   let d=i+rand()*4,x=s*(17+rand()*34),ht=4+rand()*10
   trees.push([pos(d,x,ht*.5-.12),ht])
  }
 }
}
// Branch silhouettes are shared by crossed tree planes.
function pine(){
 return texture(384,768,(g,w,h)=>{
  g.strokeStyle='#362e29';g.lineWidth=8;g.beginPath();g.moveTo(192,768);g.lineTo(192,48);g.stroke()
  for(let i=0;i<520;i++){
   let t=1-i/520,x=192,y=10+t*590,side=rand()<.5?-1:1,dx=side*(.19+.81*rand())*(12+169*t**.77),dy=(rand()-.16)*92+12
   g.strokeStyle=['#112b20','#142f24','#183426','#1b382f','#244634','#2b4a37'][Math.floor(rand()*6)]
   g.lineWidth=3+rand()*4;g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy)
   for(let j=0;j<20;j++){
    let u=rand(),a=x+dx*u,b=y+dy*u
    g.moveTo(a,b);g.lineTo(a+side*rand()*23,b+(rand()-.48)*(35+36*t))
   }
   g.stroke()
  }
 })
}

function forest(){
 let treeMat=new T.MeshLambertMaterial({map:pine(),alphaTest:.48,side:T.DoubleSide}),planes=new T.InstancedMesh(new T.PlaneGeometry(),treeMat,trees.length*3),shade=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.32}),trees.length)
 trees.forEach(([p,h],i)=>{
  for(let j=0;j<3;j++){
   dummy.position.copy(p);dummy.scale.set(.54*h,h,1);dummy.rotation.set(0,i+j*pi/3,0);dummy.updateMatrix();planes.setMatrixAt(3*i+j,dummy.matrix)
  }
  dummy.position.copy(p);dummy.position.y=-.042;dummy.position.x+=h*.24;dummy.scale.set(.9*h,.41*h,1);dummy.rotation.set(-pi/2,.4,0,'YXZ');dummy.updateMatrix();shade.setMatrixAt(i,dummy.matrix)
 })
 track.add(planes,shade)
}
if(!desert&&!night)forest()
const rock=new T.IcosahedronGeometry(1,2)
const groundProfile=rock.attributes.position
for(let j=0;j<groundProfile.count;j++){
 const x=groundProfile.getX(j),y=groundProfile.getY(j),z=groundProfile.getZ(j)
 groundProfile.setY(j,y*(.9+.09*Math.sin(17*x+8*z)+.12*Math.sin(22*z-5*x)))
}
rock.computeVertexNormals()
if(desert){
 const mesa=new T.CylinderGeometry(.75,1,1,32,5)
 const ma=mesa.attributes.position
 for(let j=0;j<ma.count;j++){
  let x=ma.getX(j),y=ma.getY(j),z=ma.getZ(j)
  let theta=Math.atan2(z,x),ridge=1+.121*Math.cos(theta*5)+.064*Math.sin(theta*11)+.02*Math.cos(theta*16+y)
  ma.setXYZ(j,x*ridge,y+.024*Math.cos(5*theta),z*ridge)
 }
 mesa.computeVertexNormals()
 for(let i=0;i<100;i++){
  let a=i*2.4,r=618+rand()*245,x=260+Math.sin(a)*r,z=Math.cos(a)*r,ht=26+rand()*142,wide=32+rand()*90
  part(mesa,new V(x,ht*.34,z),[wide,ht*.74,wide],0x994b2f,a)
  for(let j=0;j<5;j++)part(mesa,new V(x,ht*(.71+j*.062),z),[wide*(.804-j*.031),ht*.074,wide*(.804-j*.031)],j%2?0xc47946:0x9a5034,a)
 }
 for(let i=0;i<850;i++){
  let d=rand()*L,x=(18+rand()*48)*(rand()<.5?-1:1),r=rand()**3*4+.25
  part(rock,pos(d,x,0),[r*1.35,r*.82,r],rand()>.5?0x914021:0xb05a36,d)
 }
}else if(!night){
 for(let i=0;i<155;i++){
  let a=i*2.4,r=700+rand()*135
  part(rock,new V(210+Math.sin(a)*r,-24,Math.cos(a)*r),[97+rand()*130,80+rand()*157,175],wet?0x26454e:0x446580,a)
 }
}
if(night){
 const fixtures=[];const windows=texture(256,512,g=>{
  g.fillStyle='#0f1530';g.fillRect(0,0,256,512)
  for(let y=0;y<512;y+=12)for(let x=0;x<256;x+=9){
   g.fillStyle=['#232b4e','#12132a','#284375','#879bce','#ffe6b9','#acb9ef'][Math.floor(rand()**2*6)]
   g.fillRect(x,y,6,6)
  }
 })
 const tower=new T.BoxGeometry(),bld=new T.InstancedMesh(tower,new T.MeshBasicMaterial({map:windows}),178)
 for(let i=0;i<178;i++){
  let a=i*2.4,r=420+rand()*152,x=215+Math.sin(a)*r,z=Math.cos(a)*r,ht=46+rand()*189
  dummy.position.set(x,ht/2,z);dummy.rotation.set(0,i,0);dummy.scale.set(36,ht,34);dummy.updateMatrix();bld.setMatrixAt(i,dummy.matrix)
  part(cube,new V(x,ht,z),[34,.9,34],i%3===1?0x85efff:0xb740ff,i)
 }
 track.add(bld)
 for(let s of [-1,1])for(let i=0;i<L;i+=18){
  block(i,s*12,5,.14,10,.14,0x3f4666);block(i,s*10,10,4,.13,.32,0xc6deff)
  dummy.position.copy(pos(i,s*9.2,9.89));dummy.scale.set(3,.18,.5);dummy.rotation.set(0,angle(i),0);dummy.updateMatrix();fixtures.push(dummy.matrix.clone())
 }
 let lamps=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xe6ffff,toneMapped:false}),fixtures.length)
 fixtures.forEach((m,i)=>lamps.setMatrixAt(i,m));track.add(lamps)
 for(let s of [-1,1]){
  strip(s*8.67,s*8.84,.011,new T.MeshBasicMaterial({color:s>0?0xff42ac:0x31ecff,side:T.DoubleSide}))
  strip(s*11.37,s*11.63,1.06,new T.MeshBasicMaterial({color:s>0?0xff42ac:0x31ecff,side:T.DoubleSide}))
 }
}
if(wet){
 const vectors=[]
 for(let i=0;i<1400;i++){let x=rand()*42-21,y=rand()*18,z=rand()*42-21;vectors.push(x,y,z,x+.034,y-.42,z+.03)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vectors,3))
 rain=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,opacity:.29,color:0xd2e7ff,depthWrite:false}));track.add(rain)
}

for(let d of [0,L*.28,L*.56,L*.81]){
 for(let s of [-1,1])block(d,s*10,3,.55,6,.72,0x1a202b)
 block(d,0,6.5,21,1.92,.62,0x131921);board(d-.35,0,6.5,12,1.66,'///  GRIDLINE')
}
for(let j=0;j<32;j++)for(let k=0;k<3;k++)block(k*.46,j*.46-7.13,.013,.46,.009,.46,(j+k)%2?0xfdfdfd:0x101113)
for(let i=0;i<10;i++){let s=i%2?1:-1,d=-5-i*7;block(d,s*2.7,.014,2.6,.006,.14,0xffffff);for(let j of [-1,1])block(d-1,s*2.7+j*1.3,.014,.12,.006,2,0xffffff)}
for(let i=-6;i<=10;i++){
 let d=i*10
 block(d,19,4,11,8,10.1,0xbfc4c5);block(d,13.42,5.6,.28,2.9,9.7,0x243448);block(d,13.32,2,.28,3.7,8.5,0x434953);block(d,18,8.3,14,.47,10.1,0xe4e3db)
 block(d,-22,10,15,.32,10.1,0x243347);block(d,-27,5,.35,10,.32,0x313e49)
 for(let k=0;k<10;k++){
  block(d,-15-k,1.36+k*.66,1,.6,10.1,0x344258)
  for(let j=0;j<15;j++){if(rand()<.15)continue;part(pole,pos(d-5+j*.66,-15-k,2.53+k*.66),[.14,.26,.14],0x644638);part(cube,pos(d-5+j*.66,-15-k,2.05+k*.66),[.38,.57+rand()*.41,.4],[0xd83921,0xeee1c2,0x172953,0x27303b,0xefad25][Math.floor(rand()*5)])}
 }
}
for(let d of [159,385,610,810,995,1200,1440])for(let j of [50,100])board(d-j,10,1.63,2,.93,String(j),'#111','#fff')
for(let {geo,rows} of Object.values(batches)){let m=new T.InstancedMesh(geo,paint(0xffffff),rows.length);rows.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,c)});track.add(m)}
 track.traverse(o=>{
  if(o.isMesh&&o!==sky&&!o.material.transparent){
   o.receiveShadow=true
   o.castShadow=o.isInstancedMesh||o.geometry.type==='CylinderGeometry'||(o.geometry.type==='BoxGeometry'&&o.position.y>1)
  }
 })
 const shine=texture(128,128,(g)=>{let f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,'#fff');f.addColorStop(.2,'#69e9ffcd');f.addColorStop(1,'#054cff00');g.fillStyle=f;g.fillRect(0,0,128,128)})
 glow=new T.Sprite(new T.SpriteMaterial({map:shine,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 flame=mesh(new T.ConeGeometry(.091,1,16),new T.MeshBasicMaterial({color:0x86ffff,transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 track.add(glow)
}
function effects(c){
 let center=pos(c.d+10,c.x*.7,0)
 sky.position.copy(camera.position)
 sun.target.position.copy(center);sun.position.copy(center).addScaledVector(sun.userData.dir,75)
 if(rain){rain.position.copy(camera.position);rain.position.y=-3-(time*19%4);rain.rotation.y=angle(c.d)}
 let power=boost&&state==='race'
 glow.visible=flame.visible=power
 if(power){
  let k=.73+.2*Math.sin(time*112)
  glow.scale.set(1.16*k,1.36*k,1)
  glow.position.copy(c.root.localToWorld(new V(2.53,.39,0)))
  flame.position.copy(c.root.localToWorld(new V(2.33+k/2,.389,0)))
  flame.quaternion.copy(c.root.quaternion);flame.rotateZ(-pi/2);flame.scale.y=k
 }
 $('hud').classList.toggle('power',power)
 if(boardTime<=time){
  let ranked=[...active].sort((a,b)=>b.d-a.d)
  $('board').innerHTML=ranked.map((a,i)=>'<div class="'+(a===c?'you':'')+'">'+(i+1)+' '+a.name+' <b>'+(a===c?'YOU':(a.d>c.d?'+':'−')+Math.abs(a.d-c.d).toFixed(0)+'m')+'</b></div>').join('')
  boardTime=time+.16
 }
}

let audio,osc,gain,sound=false
$('audio').onclick=()=>{
 sound=!sound;$('audio').textContent=sound?'Sound on':'Sound off'
 if(!audio){audio=new AudioContext();osc=audio.createOscillator();osc.type='sawtooth';let filter=audio.createBiquadFilter();filter.frequency.value=630;gain=audio.createGain();gain.gain.value=0;osc.connect(filter).connect(gain).connect(audio.destination);osc.start()}
 audio.resume()
}
function message(t,d=1.3){flash=t;until=time+d}
function begin(){
 if(!cars[5].root)return
 $('setup').hidden=true;$('cam').hidden=false
 buildWorld();boardTime=0;slipstream=false;burst=0
 for(let a of cars){a.root.removeFromParent();a.shade.removeFromParent()}
 player=cars[selected];state='race';resize();time=0;count=3;lastLap=0;laps=[];keys={};charge=1;boost=false;until=0
 $('modal').hidden=true;$('brand').hidden=$('garage').hidden=true;$('pause').hidden=$('hud').hidden=false
 let grid=active=[...cars.filter(c=>c!==player).slice(0,counts[prefs.field]),player]
 grid.forEach((c,i)=>{
  Object.assign(c,{d:-8-i*7,x:i%2?2.7:-2.7,v:0,sx:0,roll:0,finished:0,lane:i%2?2.7:-2.7,skill:([.77,.945,1,1.035][prefs.level]-i*.016)})
  track.add(c.root,c.shade)
 })
 camera.clearViewOffset();camera.fov=w<h?74:58;camera.updateProjectionMatrix();drawRace()
}
function garage(){
 shop.userData.view=null
 $('cam').hidden=true;state='shop';resize();keys={};$('modal').hidden=$('hud').hidden=$('pause').hidden=true;$('brand').hidden=$('garage').hidden=false;pick(selected)
}
function panel(done){
 state=done?'finish':'paused';$('hud').classList.remove('power');keys={};$('modal').hidden=false
 $('title').textContent=done&&!prefs.field?'Time trial':done?['Victory','2nd place','3rd place','4th place','5th place','6th place'][place-1]:'Paused'
 $('resume').hidden=done;$('restart').className=done?'primary':'secondary'
 $('results').innerHTML=done?venue.name+' · '+(prefs.field?modes[prefs.level]:'Time trial')+'<br>'+player.name+' #'+player.num+' &nbsp; / &nbsp; '+fmt(player.finished)+'<br>'+laps.map((l,i)=>'Lap '+(i+1)+' &nbsp; '+fmt(l)).join('<br>')+'<br><span class="tag">Personal best &nbsp; '+fmt(best)+'</span>':'Steering assist on · C camera<br>Gas W / ↑ &nbsp; Brake S / ↓<br>Steer A D / ← → &nbsp; Boost Space'
}
function pause(){if(state==='race')panel(false);else if(state==='paused'){state='race';$('modal').hidden=true}}
$('start').onclick=begin;$('pause').onclick=$('resume').onclick=pause;$('back').onclick=garage;$('restart').onclick=begin
addEventListener('keydown',e=>{
 if(state==='setup'){if(e.code==='Escape')$('close').click();return}
 if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()
 if(!e.repeat){
  if(e.code==='KeyC'&&state==='race')cycleCam()
  if(state==='shop'&&!$('start').disabled&&(e.code!=='Enter'||e.target.tagName!=='BUTTON')){
   if(e.code==='ArrowLeft'||e.code==='ArrowRight')pick(selected+(e.code==='ArrowLeft'?-1:1))
   if(e.code==='Enter'){e.preventDefault();begin()}
  }else if(['Escape','KeyP'].includes(e.code))pause()
  else if(e.code==='KeyR'&&state!=='shop')begin()
 }
 keys[e.code]=true
})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('blur',()=>{keys={};if(state==='race')pause();if(audio)gain.gain.setTargetAtTime(0,audio.currentTime,.01)})
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true;b.classList.add('down')}
 b.onlostpointercapture=()=>{keys[b.dataset.key]=false;b.classList.remove('down')}
}
function gap(a,b){return ((a.d-b.d+L*10.5)%L)-L/2}
function limit(c){let k=Math.max(Math.abs(bend(c.d+4)),Math.abs(bend(c.d+18)),.74*Math.abs(bend(c.d+38)));return Math.sqrt((prefs.route===3?21:29)*c.grip/Math.max(.0005,k))}
function step(dt){
 if(count>0){count=Math.max(0,count-dt);return}
 time+=dt
 for(let c of active){
  let curve=bend(c.d+6),target=limit(c),max=c.max/3.6,old=c.d
  if(c===player){
   let steer=+(keys.KeyD||keys.ArrowRight||false)-(keys.KeyA||keys.ArrowLeft||false),brake=keys.KeyS||keys.ArrowDown,gas=keys.KeyW||keys.ArrowUp
   boost=!!(keys.Space&&charge>0&&gas&&!brake)
   charge=clamp(charge+dt*(boost?-.25:keys.Space?0:brake?.115:.052),0,1)
   slipstream=!!gas&&c.v>25&&active.some(o=>o!==c&&gap(o,c)>5&&gap(o,c)<25&&Math.abs(c.x-o.x)<1.58)
   burst=mix(burst,boost?1:0,1-Math.exp(-dt*7))
   let acc=brake?(prefs.route===3?-21:-28):gas?c.acc*(1-.7*c.v/max):-5.8
   c.v=Math.max(0,c.v+(acc+(boost?18:slipstream?4:0))*dt)
   if(c.v>max+(boost?17:slipstream?5:0))c.v=Math.max(max+(boost?17:slipstream?5:0),c.v-19*dt)
   let slip=clamp((c.v-target)/22,0,1.6)
   c.sx=mix(c.sx,(steer*(12*c.grip-2*slip)-Math.sign(curve)*slip*7.1-(steer?0:Math.sign(c.x)*Math.max(0,Math.abs(c.x)-5)*.78))*Math.min(1,c.v/12),1-Math.exp(-dt*(prefs.route===3?4.4:6)))
   if(slip>.2)c.v=Math.max(0,c.v-8*slip*dt)
  }else{
   let other=active.filter(b=>b!==c&&gap(b,c)>0&&gap(b,c)<22&&Math.abs(c.x-b.x)<2.48).sort((a,b)=>gap(a,c)-gap(b,c))[0]
   if(other)c.lane=other.x>0?-3.3:3.3
   let tx=c.lane+Math.sin(.015*c.d+c.i*3)*1.04+clamp(bend(c.d+6)*100,-2.5,2.5)*prefs.level*.33
   c.sx=clamp((tx-c.x)*2,-6,6)*Math.min(1,c.v/10)
   let goal=Math.min(max*c.skill,Math.max(28,target*([.95,1.23,1.43,1.60][prefs.level]+c.i*.018)))
   if(other&&gap(other,c)<8)goal=Math.min(goal,other.v*.95)
   c.v+=clamp(goal-c.v,-23*dt,c.acc*c.skill*(1-.74*c.v/max)*dt)
  }
  c.x+=c.sx*dt
  if(Math.abs(c.x)>8)c.v=Math.max(0,c.v-(c.v>25?31:4)*dt)
  if(Math.abs(c.x)>10.45){c.x=Math.sign(c.x)*10.45;c.sx*=-.4;c.v*=.89}
  c.d+=c.v*dt/(1-clamp(curve*c.x,-.16,.16));c.roll=(c.roll+c.v*dt/.367)%(2*pi)
  if(c===player&&c.d>=(1+laps.length)*L){
   laps.push(time-lastLap);lastLap=time;message('LAP '+laps.length+'   /   '+fmt(laps.at(-1)),2.1)
  }
  if(!c.finished&&c.d>=total*L)c.finished=time
 }
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  let a=active[i],b=active[j],dz=gap(a,b),dx=a.x-b.x
  if(Math.abs(dz)>5.38||Math.abs(dx)>2.04)continue
  let front=dz>0?a:b,rear=front===a?b:a
  if(Math.abs(dz)>3.6&&Math.abs(dx)<1.82){
   rear.d-=5.38-Math.abs(dz);rear.v=Math.min(rear.v,Math.max(0,front.v-1.5))
   if(rear===player)message('TRAFFIC   /   MOVE TO PASS',.6)
  }else{
   let sep=(2.05-Math.abs(dx))*(dx>=0?1:-1)*.52
   a.x+=sep;b.x-=sep
  }
 }
 if(player.finished){
  place=1+active.filter(c=>c.finished&&c.finished<player.finished).length
  best=Math.min(best||Infinity,player.finished);try{localStorage.setItem(saveKey(),best)}catch{}
  $('record').textContent='Best '+fmt(best)
  panel(true)
 }
}
function drawRace(){
 for(let c of active){
  let p=pos(c.d,c.x,.016),yaw=angle(c.d)-pi/2-Math.atan2(c.sx,c.v+10)*.58
  c.root.position.copy(p);c.root.rotation.y=yaw;c.root.rotation.x=.018*clamp(c.sx/10,-1,1);c.shade.position.copy(p);c.shade.position.y=.031;c.shade.rotation.y=yaw
  c.wheels.forEach(m=>m.rotation.z=c.roll)
 }
 let c=player;let dist=[8.5,6.6,.88][camMode]
 camera.position.copy(pos(c.d-dist,c.x*(camMode===0?.93:1),[3.1,1.93,1.32][camMode]))
 camera.lookAt(pos(c.d+(camMode===2?18:10),c.x*.94,camMode===2?.46:1.04));effects(c)
 camera.fov=(w<h?75:56)+c.v*.075+burst*10+(camMode===2?12:0);camera.updateProjectionMatrix()
 $('speed').textContent=Math.round(c.v*3.6);$('clock').textContent=fmt(time);$('pos').innerHTML=(1+active.filter(o=>o.d>c.d).length)+'<small> / '+active.length+'</small>'
 $('lap').innerHTML=Math.min(total,1+laps.length)+'<small> / '+total+'</small>';$('message').textContent=count>0?Math.ceil(count):time<.82?'GO!':''
 $('charge').style.width=(charge*100)+'%';$('boost').textContent=boost?'Boost active':slipstream?'Slipstream':charge<.01?'Release boost':'Boost '+Math.round(charge*100)+'%'
 $('alert').textContent=time<until?flash:Math.abs(c.x)>8?'OFF TRACK':c.v>limit(c)+3?'BRAKE   /   CORNER':time>2&&c.v<1?'HOLD GAS TO ACCELERATE':''
 map($('map'),true);renderer.render(track,camera)
}
let last=0
function frame(now){
 let dt=Math.min(.125,(now-last)/1000);last=now
 if(state==='shop'&&(shop.userData.view!==[selected,w,h,rot].join())){carView(cars[selected]);shop.userData.view=[selected,w,h,rot].join()}else if(state!=='shop')shop.userData.view=null
 if(state==='race'){while(dt>0&&state==='race'){let t=Math.min(1/90,dt);step(t);dt-=t}drawRace()}
 if(audio){let active=sound&&state==='race'&&count===0;gain.gain.setTargetAtTime(active?.037:0,audio.currentTime,.05);osc.frequency.setTargetAtTime(68+burst*77+(player?.v||0)*2.4+((player?.v||0)%17)*5,audio.currentTime,.034)}
 requestAnimationFrame(frame)
}
load().catch(e=>{$('eyebrow').textContent='Loading failed: '+e.message;console.error(e)})
