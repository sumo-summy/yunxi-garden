'use strict';
const $=s=>document.querySelector(s), T=Engine,canvas=$('canvas'), V=(...v)=>new T.Vector3(...v), C=c=>new T.Color(c);
const {sin,cos,PI,sqrt,abs,hypot}=Math, tau=2*PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let seed=71;
function rand(){ seed=seed*16807%2147483647;return seed/2147483647 }
const between=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:innerWidth>=700,alpha:false})}
catch(e){$('nav').hidden=true;$('#tip').style.color='#234';$('#tip').textContent='此设备未能启动 WebGL，请开启硬件加速后重试';throw e}
const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.07,145);
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
const sun=new T.DirectionalLight(0xffdfae,2.15), skyLight=new T.HemisphereLight(0xfff7e8,0xa5b7d7,1.94);
sun.position.set(9,15,-8);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.5,far:46});
sun.shadow.mapSize.setScalar(innerWidth<600?1024:2048);sun.shadow.normalBias=.026;sun.shadow.bias=-.00028;
scene.add(sun,skyLight);scene.fog=new T.FogExp2(0xffe5c7,.031);
const sky=new T.Mesh(new T.SphereGeometry(105,48,24),new T.ShaderMaterial({
side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},rain:{value:0},skyTime:{value:0}},
vertexShader:'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 d; uniform float night,rain,skyTime;
float billow(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec4 n=fract(sin(dot(i,vec2(17.13,79.31))+vec4(0.,17.13,79.31,96.44))*3251.72);
 return mix(mix(n.x,n.y,u.x),mix(n.z,n.w,u.x),u.y);
}
void main(){
 vec3 v=normalize(d);float h=smoothstep(-.03,.57,v.y);
 vec3 c=mix(mix(vec3(1.,.79,.58),vec3(.175,.575,.89),h),mix(vec3(.18,.28,.42),vec3(.012,.024,.1),h),night);
 vec2 p=v.xz*2.48/max(.12,v.y+.14)+vec2(.016,.007)*skyTime;
 p+=.32*vec2(sin(p.y*1.8),cos(p.x*1.73));
 float mist=billow(p)+.43*billow(2.4*p)+.174*billow(5.3*p)+.066*billow(10.4*p);
 // 昼夜共用同一片卷云。星光随云量、降雨逐渐隐去。
 float bank=smoothstep(.78,.89,mist)*smoothstep(.025,.19,v.y);
 vec3 cumulus=mix(vec3(.78,.705,.70),vec3(1.,.966,.89),smoothstep(.83,1.08,mist));
 cumulus+=vec3(.24,.16,.087)*(1.-smoothstep(.81,.91,mist));
 if(night>.01){
 vec2 uv=v.xz/(1.+max(v.y,0.))*102.;
 vec2 cell=floor(uv);
 float r=fract(sin(dot(cell,vec2(7.13,41.28)))*12743.931);
 float star=length(fract(uv)-.18-vec2(fract(r*84.),fract(r*73.))*.64);
 float radius=.033+.059*r;
 float twinkle=.79+.21*sin(skyTime*1.6+52.*r);
 c+=vec3(.86,.91,1.)*(1.-smoothstep(.0,radius+.043,star))*step(.83,r)*night*twinkle*smoothstep(.08,.32,v.y);
 }
 c=mix(c,mix(cumulus,vec3(.048,.081,.163),night),bank*mix(.91,.65,night));
 float s=distance(v,normalize(vec3(-.25,.252,-1.)));
 c+=mix(vec3(.91,.396,.105),vec3(.16,.25,.47),night)*exp(-s*7.);
 c+=mix(vec3(1.45,1.16,.73),vec3(.89,.99,1.13),night)*(1.-smoothstep(.042,.045,s));
 c+=vec3(.46,.27,.086)*exp(-abs(s-.046)*48.)*(1.-night);
 c=mix(c,mix(vec3(.59,.74,.79),vec3(.09,.155,.23),night)*(.95-h*.46),rain*.97);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`}));
scene.add(sky);
// 同类摆件共享合并后的几何体，减少每帧绘制次数。
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
// 夜间给塔窗和灯芯加暖光。
const month={value:0},windClock={value:0},daylight={value:1};
// 地图俯视投影。红通道存叶影，绿通道存近地遮蔽，随摆件布局重建。
const shadowPaper=document.createElement('canvas');
shadowPaper.width=shadowPaper.height=768;
const gardenShade=new T.CanvasTexture(shadowPaper);
gardenShade.flipY=false;
function stampShade(){
 const b=shadowPaper.getContext('2d'),old=seed;
 b.setTransform(24,0,0,24,384,384);
 b.fillStyle='#000';b.fillRect(-16,-16,32,32);
 b.globalCompositeOperation='lighter';
 function soft(x,z,r,green,opacity){
 const g=b.createRadialGradient(x,z,0,x,z,r);
 g.addColorStop(0,green?'#00ff00':'#ff0000');g.addColorStop(1,'#000');
 b.globalAlpha=opacity;b.fillStyle=g;b.fillRect(x-r,z-r,r*2,r*2);
 }
 for(const o of items){
 const {x,z}=o.position,k=o.scale.x;
 if(abs(x)>21||abs(z)>21||o.name==='荷花')continue;
 const tree=/松|樱|枫|竹林/.test(o.name);
 soft(x,z,k*(tree?1.65:o.name==='绣球'?1.04:o.name==='水亭'||o.name==='塔'?2.8:.67),true,.84);
 if(!tree)continue;
 seed=741;
 for(let j=0;j<12;j++){
 const a=j*2.4,R=1.93-j*.13,X=x+k*(R*sin(a)-1.73),Z=z+k*(R*cos(a)+1.45);
 soft(X,Z,1.54*k,false,.23);
 for(let i=0;i<40;i++){
 const r=sqrt(rand())*1.21*k;
 soft(X+r*cos(i*2.4),Z+r*sin(i*2.4),between(.11,.41)*k,false,.47);
 }
 }
 }
 b.globalAlpha=1;b.globalCompositeOperation='source-over';gardenShade.needsUpdate=true;seed=old;
}
const unlit=mat.clone(), emission={value:.32};
mat.onBeforeCompile=shader=>{
 shader.uniforms.shadowInk={value:gardenShade};shader.uniforms.breeze=windClock;shader.uniforms.daylight=daylight;
 shader.fragmentShader='uniform sampler2D shadowInk;uniform float breeze,daylight;\n'+shader.fragmentShader;
 shader.uniforms.lanternPower=emission;shader.uniforms.season=month;
 shader.fragmentShader='uniform float season; varying float upperFace;\n'+shader.fragmentShader;
 shader.vertexShader='varying float upperFace;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n upperFace=(modelMatrix*vec4(normal,0.)).y;');
 shader.vertexShader='varying vec3 worldPt;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n worldPt=(modelMatrix*vec4(transformed,1.)).xyz;');
 shader.fragmentShader='varying vec3 worldPt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 q=worldPt;
 // 暖色石材肌理与顺纹木色
 float grain=fract(sin(dot(floor(q*68.),vec3(7.63,13.89,31.77)))*4375.3);
 float shade=sin(q.x*1.4+sin(q.z*1.8))*cos(q.z*1.9+sin(q.x*2.9));
 if(q.y<1.64 && max(abs(q.x),abs(q.z))<15.95){
 vec2 uv=q.xz/32.+.5;
 vec2 drift=vec2(.075*sin(breeze*1.4+q.z*3.),.043*cos(breeze+q.x*2.))/32.;
 float canopyShade=texture2D(shadowInk,uv+drift).r*daylight;
 float contactShade=texture2D(shadowInk,uv).g*(1.-smoothstep(.29,.85,q.y));
 diffuseColor.rgb*=1.-vec3(.50,.38,.19)*canopyShade-vec3(.55,.48,.35)*contactShade;
 }
 float moss=step(vColor.r*1.18,vColor.g);
 if(season>.5){
 float grass=step(vColor.r*1.12,vColor.g)*step(vColor.b*1.05,vColor.g);
 float pink=step(.82,vColor.r)*step(.26,vColor.b)*step(vColor.g,.76);
 float leafMask=max(grass,pink);
 if(season<1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.39,.15)*(.9+shade*.24),leafMask*.73);
 else if(season<2.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.24,.044)*(.75+shade*.3),leafMask*.8);
 else{
 float cap=smoothstep(.23,.78,upperFace+shade*.12+grain*.06);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.89,.97),max(cap*.94,leafMask*.57));
 }
 }
 // 苔痕在水线附近加深，石面以宽色块和细碎斑点叠色。
 float grey=max(vColor.r,max(vColor.g,vColor.b))-min(vColor.r,min(vColor.g,vColor.b));
 if(grey<.19 && q.y<1.57 && vColor.r<.81){
 float vein=sin(13.*q.x+5.*q.z+3.*sin(q.z*4.+q.y*9.)+shade*6.);
 float island=smoothstep(.24,.69,shade+.12*vein+.23*grain);
 diffuseColor.rgb*=.93+.115*island+.046*vein;
 float patina=(1.-smoothstep(.15,.64,q.y))*island;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.107,.196,.081),patina*.63);
 diffuseColor.rgb*=.65+.35*smoothstep(.02,.31,q.y);
 }
 float woodTone=step(vColor.g*2.,vColor.r)*step(vColor.r,.42);
 float striation=sin(q.x*99.+q.z*88.+3.*sin(q.y*3.+q.z*9.)+shade);
 diffuseColor.rgb*=1.+woodTone*(.09*striation+.06*shade);
 diffuseColor.rgb*=.975+grain*.055+shade*(.034+moss*.14);
 `);
 shader.fragmentShader='uniform float lanternPower;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float paper = float(vColor.r > .99 && vColor.g > .47 && vColor.g < .75 && vColor.b < .46);
 float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight+=daylight*vec3(.123,.093,.054)*fresnel*max(.0,upperFace+.1);
 float silk = float(vColor.r > .81 && vColor.r < .83 && vColor.g < .09);
 outgoingLight += lanternPower*(paper*vec3(1.,.58,.17)+silk*vec3(.86,.125,.012));
 #include <opaque_fragment>`);
};
const post=new T.CylinderGeometry(1,1,1,16);
const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0),round=new T.IcosahedronGeometry(1,1),pole=new T.CylinderGeometry(.83,1,1,8),leaf=new T.ConeGeometry(1,1,5);
const up=V(0,1,0),tmp=new T.Object3D(),v=V(),cache={};
// 合并模型时保留曲面法线，非均匀缩放以逆转置变换修正。
let pos=[],rgb=[],norm=[];
const normal=V(), pebble=new T.IcosahedronGeometry(1,1);
function tri(a,b,c,tint){
 const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize(),color=C(tint);
 for(const p of [a,b,c]){pos.push(...p);norm.push(n.x,n.y,n.z);rgb.push(color.r,color.g,color.b)}
}
function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(c,d,a,tint)}

function part(geo,c,x,y,z,w,h,d,rot=0){
 tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
 if(typeof rot==='number')tmp.rotation.set(0,rot,0);else tmp.quaternion.copy(rot);
 tmp.updateMatrix();const col=C(c),a=geo.attributes.position,idx=geo.index;
 for(let i=0,n=idx?idx.count:a.count;i<n;i++){
 const j=idx?idx.getX(i):i;
 v.fromBufferAttribute(a,j).applyMatrix4(tmp.matrix);
 normal.fromBufferAttribute(geo.attributes.normal,j).divide(tmp.scale).applyQuaternion(tmp.quaternion).normalize();
 norm.push(normal.x,normal.y,normal.z);
 pos.push(v.x,v.y,v.z);rgb.push(col.r,col.g,col.b);
 }
}
function finish(){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 pos=[];rgb=[];norm=[];return g;
}
function mesh(g,m=mat){
 const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o);return o;
}
const box=(...a)=>part(cube,...a),blob=(...a)=>part(ball,...a);
function line(c,a,b,r,geo=pole){
 const start=V(...a),dir=V(...b).sub(start),mid=start.addScaledVector(dir,.5);
 part(geo,c,...mid.toArray(),r,dir.length(),r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
}
const wood=0x843e29,ink=0x294654,gold=0xd79b53,stone=0xc9bfa6;
const greens=[0x468365,0x70a568,0xaac76b,0x89b269],pinks=[0xf59ca2,0xffc2ba,0xffd9cf,0xf4acb1];
// 用离线生成的花枝纹理制作交叉叶簇，每个树种共享一份几何和材质。
const foliage=new Map();
// 角色共用曲面工具。按参数格计算光滑法线和顶点色，沿用原有的合批与拾取。
const blend=(a,b,t)=>C(a).lerp(C(b),clamp(t,0,1));
const mix1=(a,b,t)=>a+(b-a)*t;
const bellCurve=(x,w)=>Math.exp(-(x*x)/(w*w));
const satin=unlit.clone();
satin.onBeforeCompile=shader=>{
 shader.uniforms.warmth=daylight;
 shader.fragmentShader='uniform float warmth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 n=normalize(normal);
 vec3 key=normalize(vec3(-.46,.73,.56));
 float f=dot(n,key);
 float wrap=smoothstep(-.29,.21,f);
 float stroke=pow(1.-clamp(dot(n,normalize(vViewPosition)),0.,1.),3.);
 vec3 shade=mix(vec3(.62,.55,.62),vec3(1.04,.98,.93),.61*wrap+.39*(.5+.5*f));
 vec3 silkEdge=stroke*vec3(.42,.27,.16)*smoothstep(-.35,.73,n.y-.5*n.x);
 vec3 painted=diffuseColor.rgb*shade+silkEdge;
 outgoingLight=mix(outgoingLight*.62+painted*vec3(.13,.17,.33),painted*.79+outgoingLight*.28,warmth);
 #include <opaque_fragment>`);
};
function skinGrid(N,M,at,tint,loopU=false){
 const pts=[],ns=[],cs=[],stride=N+1;
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
 const a=i/N,b=j/M;
 pts.push(V(...at(a,b)));
 cs.push(C(typeof tint==='function'?tint(a,b):tint));
 }
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
 const k=j*stride+i;
 const dx=pts[k+(i===N?loopU?1-N:0:1)].clone().sub(pts[k-(i?1:loopU?1-N:0)]);
 const dy=pts[k+(j===M?0:stride)].clone().sub(pts[k-(j?stride:0)]);
 const n=dx.cross(dy);
 if(n.lengthSq()<1e-20)n.set(0,j===0?-1:1,0);
 ns.push(n.normalize());
 }
 function emit(k){
 const p=pts[k],n=ns[k],c=cs[k];
 pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b);
 }
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
 const k=j*stride+i;
 emit(k);emit(k+1);emit(k+1+stride);emit(k+1+stride);emit(k+stride);emit(k);
 }
}
// Catmull-Rom 插值保留控制环的轮廓。每行分别是高度、左右半径、前后半径和前后偏移。
function profile(rows,t){
 const x=clamp(t,0,1)*(rows.length-1),k=Math.min(Math.floor(x),rows.length-2),f=x-k;
 return rows[k].map((b,m)=>{
 const a=rows[Math.max(0,k-1)][m],c=rows[k+1][m],d=rows[Math.min(rows.length-1,k+2)][m];
 return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));
 });
}
function lathe(rows,color,N=32,M=(rows.length-1)*2,shape=null){
 skinGrid(N,M,(u,t)=>{
 const [h,r,d,z=0]=profile(rows,t),a=tau*u;
 const p=[r*sin(a),h,z+d*cos(a)];
 return shape?shape(p,a,t):p;
 },color,true);
}
// 管线使用平行移动的局部坐标，发卷、项链与尾巴弯曲处不会突然翻转。
function cord(path,radius,color,steps=12,sides=6){
 let axis=V(1,0,0);
 const rings=[];
 for(let j=0;j<=steps;j++){
 const t=j/steps,dir=V(...path(Math.min(1,t+.002))).sub(V(...path(Math.max(0,t-.002)))).normalize();
 if(abs(dir.dot(axis))>.99)axis=abs(dir.y)<.9?V(0,1,0):V(0,0,1);
 const b=dir.clone().cross(axis).normalize();axis=b.clone().cross(dir).normalize();
 rings.push([V(...path(t)),axis,b]);
 }
 skinGrid(sides,steps,(u,t)=>{
 const [p,a,b]=rings[Math.round(t*steps)],r=typeof radius==='function'?radius(t):radius;
 return p.clone().addScaledVector(a,r*cos(tau*u)).addScaledVector(b,r*sin(tau*u)).toArray();
 },typeof color==='function'?(u,t)=>color(t,u):color,true);
}
function jewel(c,x,y,z,r,s=r,d=r){part(round,c,x,y,z,r,s,d)}
function silkFlower(x,y,z,r,color){
 for(let i=0;i<5;i++){
 const a=tau*i/5;
 skinGrid(4,5,(u,v)=>{
 const h=r*(.1+v*.9),w=(u*2-1)*r*.395*sin(.085+v*3.0)**.54;
 return [x+h*sin(a)+w*cos(a),y+h*cos(a)-w*sin(a),z+r*(v*.24+.11*sin(v*PI)+.14*(2*u-1)**2)];
 },(u,v)=>blend(color,0xfff4dd,v*.69));
 }
 jewel(0xffc769,x,y,z+r*.24,r*.24);
}
function dressMesh(o){o.traverse(m=>{if(m.material&&!m.material.map)m.material=satin})}


function canopy(o,type){
 const far=type.startsWith('远');if(!['春樱','松','枫','绣球','远松','远春樱'].includes(type))return;
 const saved=seed;
 if(!foliage.has(type)){
 const pine=type.endsWith('松'),bush=type==='绣球',maple=type==='枫';
 const surface=document.createElement('canvas');surface.width=surface.height=384;
 const b=surface.getContext('2d');
 const palette=pine?['#456b51','#37634b','#75955a','#8ea461']:maple?['#d74724','#fa8537','#fcad49','#ac4126']:bush?['#cec9ff','#aeb7ee','#fad2ed','#a687d0']:['#ffccd0','#ffebdc','#ffb2bb','#ef97a5'];
 seed=224;
 for(let i=0;i<(pine?103:135);i++){
 const t=2.4*i,r=sqrt(rand())*161,x=192+cos(t)*r,y=192+sin(t)*r;
 b.save();b.translate(x,y);b.rotate(t);
 if(pine||maple||i%7===0){
 for(let k=0;k<9;k++){
 b.rotate(.67);b.fillStyle=pine||maple?pick(palette):'#859556';
 b.beginPath();b.moveTo(-3,0);b.quadraticCurveTo(14,-9,33,0);b.quadraticCurveTo(11,6,-3,0);b.fill();
 }
 }else{
 for(let j=0;j<3;j++){
 const color=pick(palette);b.save();b.translate(between(-17,17),between(-17,17));
 for(let k=0;k<5;k++){
 b.rotate(tau/5);b.fillStyle=color;b.beginPath();b.ellipse(7,0,8,5,0,0,tau);b.fill();
 }
 b.fillStyle='#db895d';b.beginPath();b.arc(0,0,2.8,0,tau);b.fill();b.restore();
 }
 }
 b.restore();
 }
 if(far){
 // 在叶簇中央补不透明的底色，边缘保留零散枝叶。远处每根枝条用三片叶簇。
 b.globalCompositeOperation='destination-over';
 const grad=b.createLinearGradient(0,30,0,354);
 grad.addColorStop(0,pine?'#74985b':'#ffcabb');grad.addColorStop(.5,pine?'#365f4d':'#e39599');grad.addColorStop(1,pine?'#123e3a':'#bb747e');
 b.fillStyle=grad;
 for(let i=0;i<100;i++){
 const a=i*2.4,r=sqrt(rand())*139;
 b.beginPath();b.ellipse(192+r*cos(a),192+r*sin(a),between(29,56),between(18,39),rand()*.4,0,tau);b.fill();
 }
 b.globalCompositeOperation='source-atop';b.fillStyle=grad;b.globalAlpha=.48;b.fillRect(0,0,384,384);
 }
 const tex=new T.CanvasTexture(surface);tex.colorSpace='srgb';
 const material=new T.MeshLambertMaterial({map:tex,alphaTest:.46,side:T.DoubleSide,vertexColors:true});
 const pts=[],uv=[],normals=[],tones=[];
 function sprig(x,y,z,r,a,e){
 const sh=between(.7,1.04)*(bush?1:clamp(.56+y*.13,.65,1.2));
 for(const [u,v] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
 const h=(u-.5)*r,l=(v-.5)*r*(pine?(far?.433:.64):far?.714:1);
 pts.push(x+h*cos(a)+l*sin(a)*sin(e),y+l*cos(e),z-h*sin(a)+l*cos(a)*sin(e));
 uv.push(u,v);normals.push(.55*sin(a),.84,.55*cos(a));tones.push(sh,sh,sh);
 }
 }
 if(bush){
 for(let j=0;j<34;j++){
 const a=j*2.4,r=sqrt(rand())*.61;
 sprig(r*cos(a),.39+.42*(.6-r)+rand()*.22,r*sin(a),.42,a,rand()*1.5);
 }
 }else for(let j=0;j<10;j++){
 const a=j*2.4,r=1.8-j*.15;
 if(far){
 for(let k=0;k<3;k++){
 const l=k*PI/3+j*.6;
 sprig(r*cos(a)+.16*sin(l),2.16+j*.26+between(-.13,.13),r*sin(a)+.16*cos(l),between(2.24,2.86),l,between(-.6,.6));
 }
 }else for(let k=0;k<(pine?22:24);k++){
 const l=k*2.4,R=sqrt(rand())*1.16;
 sprig(r*cos(a)+R*sin(l),2.12+j*.26+between(-.34,.47)*(pine?.46:1),r*sin(a)+R*cos(l),between(.77,1.16),l,between(-1,1));
 }
 }
 material.onBeforeCompile=shader=>{
 shader.uniforms.breeze=windClock;
 shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
 float sway=sin(breeze*1.4+wp.z*3.)+.39*sin(breeze*2.7+wp.x*3.);
 transformed.x+=.046*sway*(.19+uv.y);
 transformed.y+=.018*cos(breeze*1.87+wp.x*2.)*uv.y;
 `);
 shader.uniforms.season=month;
 shader.fragmentShader='uniform float season;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 if(season>.5){
 float k=dot(diffuseColor.rgb,vec3(.28,.55,.17));
 vec3 tint=season<1.5?vec3(.20,.72,.31):season<2.5?vec3(1.,.275,.038):vec3(.89,.96,1.);
 diffuseColor.rgb=tint*(.29+k*.85);
 }`);
 };
 const geom=new T.BufferGeometry();
 for(const [key,array,n] of [['position',pts,3],['normal',normals,3],['color',tones,3],['uv',uv,2]])geom.setAttribute(key,new T.Float32BufferAttribute(array,n));
 foliage.set(type,[geom,material]);
 }
 seed=saved;
 const crown=new T.Mesh(...foliage.get(type));crown.receiveShadow=false;
 crown.raycast=()=>{};o.add(crown);
}
function tree(type,far=false){
 const pine=type==='松',colors=pine?[0x225349,0x356d52,0x488258]:type==='枫'?[0xd54927,0xff9534,0xe76a24]:pinks;
 const trunk=0x593b32;
 if(!far)for(let j=0;j<7;j++){
 const a=j*2.4;
 line(trunk,[.072,.32,0],[.58*sin(a),-.06,.58*cos(a)],.105);
 }
 line(trunk,[0,-.1,0],[.34,1.6,0],.22);
 line(trunk,[.34,1.55,0],[-.15,3.45,0],.16);
 for(let i=0;i<10;i++){
 const a=i*2.4,r=1.8-i*.15,x=cos(a)*r,z=sin(a)*r,y=2.05+i*.26;
 line(trunk,[.17,1.3+i*.19,0],[x*.8,y-.3,z*.8],.092);
 line(trunk,[x*.8,y-.3,z*.8],[x,y,z],.065);
 if(!far){
 for(let k=0;k<6;k++){
 const u=a+k*1.047,L=.65+.23*sin(k+i);
 line(trunk,[x,y-.05,z],[x+L*cos(u),y+.12+.14*sin(k),z+L*sin(u)],.027);
 }
 }
 if(!far&&!pine){
 const saved=seed;
 for(let k=0;k<12;k++){
 const t=k*2.4,rr=between(.75,1.42),px=x+cos(t)*rr,pz=z+sin(t)*rr,py=y+between(-.52,.44);
 if(k%2===0)line(trunk,[x,y-.2,z],[px,py,pz],.019);
 const color=type==='枫'?0xffbf4a:pick([0xffe5db,0xffabb1,0xfff6e4]);
 for(let l=0;l<5;l++){
 const angle=l*tau/5+t;
 blade(px,py,pz,angle,.078,.035,.031,-.012,0xe68773,color,2);
 }
 }
 seed=saved;
 }
 for(let j=0;j<(far?6:35);j++){
 const b=j*2.4,u=sqrt(rand())*.95;
 const color=pick(colors),h=y+between(-.13,.2),size=far?.59:between(.16,.47),thick=pine?.16:between(.17,.4);
 // 轮廓不对称的层叠枝簇，外缘伸出细梢，保留实体拾取和投影。
 if(j<(far?4:6)){
 const X=x+sin(b)*u,Z=z+cos(b)*u,R=far?.41:size*.62,H=far?(pine?.147:.263):thick*.52;
 const n=far?8:12,top=[X,h+H,Z],bottom=[X,h-H*.72,Z],c=C(color);
 function rim(k){
 const a=tau*k/n,r=R*(.96+.21*sin(a*3+b)+.15*cos(a*5+i));
 return [X+r*cos(a),h+H*.32*sin(a*3+b),Z+r*sin(a)];
 }
 for(let k=0;k<n;k++){
 const p=rim(k),q=rim(k+1);
 tri(top,q,p,c.clone().multiplyScalar(.88+.13*sin(k+b)));
 tri(bottom,p,q,c.clone().multiplyScalar(.57));
 }
 }

 }
 }
}
function roof(y,w){
 // 四坡攒尖顶：连续曲面、筒瓦、滴水瓦当与飞檐。
 const count=w>2?32:20;
 for(let side=0;side<4;side++){
 const a=side*PI/2;
 const pt=(u,t,dh=0)=>{
 const v=1-t,x=w*u*v,z=w*v;
 return [x*cos(a)+z*sin(a),y+w*(.06*t+.52*t*t+.193*u**6*v**4)+dh,z*cos(a)-x*sin(a)];
 };
 for(let j=0;j<count;j++){
 const u=2*j/count-1,U=u+2/count;
 for(let k=0;k<10;k++){
 const t=k/10,T=(k+1)/10;
 quad(pt(u,t),pt(U,t),pt(U,T),pt(u,T),j%2?0x294450:0x314e59);
 if(k<8){
 const r=.019*(1-t);
 quad(pt(u-.012,t),pt(u,t,r),pt(u,T,r),pt(u-.012,T),0x668088);
 quad(pt(u,t,r),pt(u+.012,t),pt(u+.012,T),pt(u,T,r),0x415c65);
 }
 }
 quad(pt(u,0),pt(U,0),pt(U,0,-.104),pt(u,0,-.104),ink);
 quad(pt(u,0,-.105),pt(U,0,-.105),pt(U,.41,-.225),pt(u,.41,-.225),0x703c2e);
 const tip=pt(u,0,-.043);
 part(ball,0x829193,...tip,.044,.044,.044);
 if(w>2&&j%2===0)line(0xb2693b,pt(u,0,-.118),pt(u,.36,-.239),.029,cube);
 }
 for(let k=0;k<10;k++){
 line(ink,pt(1,k/10,.045),pt(1,(k+1)/10,.045),.062);
 line(gold,pt(1,k/10,.105),pt(1,(k+1)/10,.105),.012);
 }
 line(ink,pt(1,0,.03),pt(1,-.056,.107),.065);
 const tip=pt(1,0,-.288);
 line(gold,pt(1,0),tip,.012);
 part(pole,gold,...tip,.07,.11,.07);
 part(leaf,0xd64e27,...pt(1,0,-.44),.027,.172,.028);
 }
}
// 斗、栱、昂在柱头层层出挑。合并进建筑几何体，复用材质和阴影。
function brackets(x,y,z){
 const jade=0x39716c,cinnabar=0x9b4833;
 for(let j=0;j<3;j++){
 const Y=y+j*.102,W=.29+j*.162;
 box(j===1?jade:cinnabar,x,Y,z,W,.082,.19);
 box(j===1?cinnabar:jade,x,Y+.042,z,.18,.074,W);
 for(let s of [-1,1]){
 box(gold,x+s*(W-.056)/2,Y+.052,z,.055,.083,.215);
 box(gold,x,Y+.09,z+s*(W-.056)/2,.194,.071,.05);
 }
 }
}
function hall(tower){
 let h=.25;box(stone,0,.08,0,3.65,.32,3.65);
 for(let j=0;j<(tower?5:1);j++){
 const w=(tower?1.23:1.52)-j*.12,H=tower?1.28:2.6;
 if(tower){
 box(0xffdeb0,0,h+H*.5,0,w*1.8,H,w*1.8);
 for(const [dy,c,s] of [[.01,ink,.3],[.075,gold,.27],[.154,wood,.25],[.269,0x3a6768,.216],[.33,gold,.18],[1.06,0x365953,.25],[1.122,gold,.214]]){
 box(c,0,h+dy,0,2*w+s,.067,2*w+s);
 }
 for(const side of [-1,1])for(let k=-4;k<=4;k++){
 const a=w*k/4;
 box(wood,a,h+.504,side*(w+.106),.033,.34,.044);
 box(wood,side*(w+.106),h+.504,a,.044,.34,.033);
 }
 }
 for(const s of [-1,1]){
 for(const t of [-1,1]){
 part(post,wood,w*s,h+H/2,w*t,.125,H,.125);
 box(gold,s*w,h+H-.26,t*w,.32,.12,.32);
 const lx=s*w*.78,ly=h+H-.54,lz=t*w*.78;
 part(round,0xe95229,lx,ly,lz,.165,.23,.165);
 for(const side of [-1,1])part(pole,gold,lx,ly+.21*side,lz,.092,.05,.092);
 line(gold,[lx,ly-.22,lz],[lx,ly-.43,lz],.018);
 part(leaf,0xb8371b,lx,ly-.48,lz,.042,.18,.042);
 if(!tower){
 brackets(s*w,h+H-.356,t*w);
 for(let j=0;j<8;j++){
 const a=j*PI/4;
 const pt=b=>[lx+.169*cos(b)*sin(a),ly+.225*sin(b),lz+.169*cos(b)*cos(a)];
 for(let k=-3;k<3;k++)line(0xf9a348,pt(k*.42),pt((k+1)*.42),.005,cube);
 }
 for(const d of [.12,H-.45,H-.35])part(pole,gold,s*w,h+d,t*w,.138,.046,.138);
 part(pole,stone,s*w,h+.04,t*w,.214,.18,.214);
 line(wood,[s*w,h+H-.63,t*w],[s*(w-.49),h+H-.15,t*w],.065,cube);
 line(wood,[s*w,h+H-.63,t*w],[s*w,h+H-.15,t*(w-.49)],.065,cube);
 }
 }
 for(let k=0;k<2;k++){
 box(wood,s*w*k,h+H-.12,s*w*(1-k),k?.2:2*w+.5,.23,k?2*w+.5:.2);
 if(!tower){
 for(let n=-5;n<=5;n++){
 const X=n*.22;
 box(gold,k?s*w:X,h+H-.26,k?X:s*w,.045,.18,.045);
 }
 box(0x48645e,s*w*k,h+H-.35,s*w*(1-k),k?.13:2*w,.075,k?2*w:.13);
 for(const dy of [.065,.171]){
 box(0x39716c,s*(w+.107)*k,h+H-dy,s*(w+.107)*(1-k),k?.024:2*w,.062,k?2*w:.024);
 }
 for(let j=-4;j<=4;j++){
 const X=j*.29;
 const p=(u,v)=>[k?s*(w+.13):X+u,h+H-.12+v,k?X+u:s*(w+.13)];
 for(let t=0;t<4;t++)line(gold,p(.11*cos(t*PI/2),.067*sin(t*PI/2)),p(.11*cos((t+1)*PI/2),.067*sin((t+1)*PI/2)),.01,cube);
 }
 if(!k&&s===1)continue;
 }
 for(let i=-3;i<=3;i++)box(wood,k?s*w:i*w/4,h+(tower?.57:.39),k?i*w/4:s*w,.055,tower?H:.52,.055);
 box(wood,s*w*k,h+.66,s*w*(1-k),k?.1:2*w,.12,k?2*w:.1);
 }
 }
 h+=H;roof(h,w*1.51);h+=w*.4;
 }
 part(pole,ink,0,h+.48,0,.14,.23,.14);
 for(let k=0;k<5;k++)part(pole,gold,0,h+.64+k*.091,0,.165-k*.019,.046,.165-k*.019);
 part(leaf,gold,0,h+1.19,0,.068,.36,.068);
}
// 曲面花瓣与叶片。沿中脉折出两侧，根部、瓣缘分别着色。
function blade(x,y,z,a,len,lift,width,bend,base,edge,n=5){
 function pt(t,k){
 const w=width*k*sin(PI*t)**.76,r=len*t;
 return [x+r*sin(a)+w*cos(a),y+lift*t+bend*sin(PI*t)+abs(w)*.29,z+r*cos(a)-w*sin(a)];
 }
 for(let j=0;j<n;j++){
 const t=j/n,u=(j+1)/n,col=C(base).lerp(C(edge),u);
 for(const k of [-1,1]){
 const tint=k<0?col:col.clone().multiplyScalar(.87);
 if(j>0)tri(pt(t,0),pt(t,k),pt(u,k),tint);
 if(j<n-1)tri(pt(u,k),pt(u,0),pt(t,0),tint);
 }
 }
}
function hydrangea(){
 const saved=seed;seed=111;
 for(let j=0;j<110;j++){
 const a=j*2.4,r=sqrt(rand())*.56;
 blade(r*sin(a),.11+rand()*.26,r*cos(a),a+rand(),.29,between(-.08,.21),.097,.072,0x194c49,pick([0x689657,0x457556,0x91b661]),4);
 }
 for(let j=0;j<13;j++){
 const a=j*2.4,r=.54*sqrt(j/13),x=r*cos(a),z=r*sin(a),y=.69-.49*r+rand()*.11;
 const col=pick([0x808ad6,0xba83c7,0x618ece,0xa592df]);
 part(round,col,x,y,z,.165,.148,.165);
 for(let i=0;i<43;i++){
 const h=1-i*.032,b=2.4*i,R=.165*sqrt(1-h*h),X=x+R*cos(b),Y=y+.15*h,Z=z+R*sin(b);
 const c=C(col).lerp(C(0xffefff),between(.18,.61)+.15*h);
 const pt=(u,v,w)=>[X+cos(b)*(v*h+w*R/.165)-sin(b)*u,Y-v*R/.165+w*h,Z+sin(b)*(v*h+w*R/.165)+cos(b)*u];
 for(let k=0;k<4;k++){
 const t=b+k*PI/2,P=(l,d,w)=>pt(l*cos(t)-d*sin(t),l*sin(t)+d*cos(t),w);
 quad(P(0,0,0),P(.037,-.024,.012),P(.055,0,.023),P(.037,.024,.012),c);
 }
 tri(pt(-.011,-.007,.009),pt(.011,-.007,.009),pt(0,.012,.009),0xffecac);
 }
 }
 seed=saved;
}
function lotus(){
 for(let j=0;j<9;j++){
 const a=j*tau/9,x=.57*sin(a),z=.57*cos(a),r=.22+.064*sin(4*j);
 pick(pinks); // 保留原有造景随机序列
 const pt=(k,l)=>{const b=k*6.04/28+a;return [x+r*l*sin(b),.019+l*(.031+.013*sin(b*6+j)),z+r*l*cos(b)]};
 for(let k=0;k<28;k++){
 tri(pt(k,0),pt(k,1),pt(k+1,1),k%3?0x519459:0x65a35b);
 if(k%2===0)tri(pt(k,.04),pt(k,.93),pt(k+.17,.93),0x9fc764);
 }
 }
 for(let i=0;i<27;i++){
 const l=Math.floor(i/9);
 blade(0,.066,0,i*2.4,.36-l*.119,.14+l*.105,.09-l*.012,-.049,0xffefcb,l===2?0xf36891:0xff99b2,8);
 }
 part(round,0xffc44a,0,.267,0,.07,.067,.07);
}
function prop(type){
 if(cache[type])return cache[type];
 switch(type){
 case '远松':case '远春樱':tree(type.slice(1),true);break;
 case '春樱':case '松':case '枫':tree(type);break;
 case '水亭':case '塔':hall(type==='塔');break;
 case '月门':{
 // 月洞门在粉墙上真实开孔，内圈为青砖压边。
 for(let i=0;i<72;i++){
 const a=i*tau/72,A=(i+1)*tau/72;
 const circle=(t,r,d)=>[r*sin(t),1.47+r*cos(t),d];
 const edge=(t,h)=>circle(t,1.815/Math.max(abs(sin(t)),abs(cos(t))),h);
 for(const s of [-1,1]){
 const h=.16*s;
 quad(circle(a,1.659,h),circle(A,1.659,h),edge(A,h),edge(a,h),0xf6e7cf);
 for(const [r,R,d,c] of [[1.424,1.487,.208,ink],[1.487,1.631,.231,i%3?0x486069:0x536f75],[1.631,1.649,.245,gold],[1.649,1.703,.207,ink]]){
 quad(circle(a,r,s*d),circle(a,R,s*d),circle(A,R,s*d),circle(A,r,s*d),c);
 quad(circle(a,R,s*d),circle(A,R,s*d),circle(A,R,h),circle(a,R,h),ink);
 }
 }
 quad(circle(a,1.424,-.21),circle(A,1.424,-.21),circle(A,1.424,.21),circle(a,1.424,.21),0x39515a);
 }
 for(const side of [-1,1]){
 const x=side*2.416;
 box(0xf6e7cf,x,1.633,0,1.202,3.266,.32);
 for(let k=0;k<4;k++)box(k%2?ink:0x9c9e90,x,.065+.103*k,0,1.224,.11,.394);
 for(let k=-3;k<=3;k++){
 const h=sqrt(.401**2-(.122*k)**2);
 for(let s of [-1,1]){
 box(wood,x+k*.122,1.651,s*.19,.022,2*h,.03);
 box(wood,x,1.651+.122*k,s*.19,2*h,.022,.03);
 }
 }
 for(let s of [-1,1]){
 part(new T.CylinderGeometry(.432,.432,.024,32),0xffe3ae,x,1.651,s*.167,1,1,1,new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2));
 const p=t=>[x+.421*cos(t),1.651+.421*sin(t),s*.197];
 for(let k=0;k<24;k++)line(wood,p(k*PI/12),p((k+1)*PI/12),.032);
 }
 box(wood,side*3,1.64,0,.16,3.25,.391);
 }
 box(wood,0,3.211,0,6.25,.11,.486);
 box(0x36605c,0,3.294,0,6.47,.091,.69);
 for(let k=0;k<48;k++){
 const pt=(t,r)=>{const x=(t/24-1)*3.337;return [x,3.37+.307*(x/3.337)**6+.193*(1-abs(r))**2,.491*r]};
 for(const side of [-1,1]){
 for(let n=0;n<4;n++){
 const a=n*.25*side,b=a+.25*side;
 quad(pt(k,a),pt(k+1,a),pt(k+1,b),pt(k,b),k%2?ink:0x385565);
 line(0x50717a,pt(k,a),pt(k,b),.023,cube);
 }
 part(ball,0x869893,...pt(k,side),.061,.051,.048);
 }
 line(ink,pt(k,0),pt(k+1,0),.083);
 }
 break;

 }
 case '竹林':
 for(let i=0;i<10;i++){
 const x=rand()*1.7-.85,z=rand()*1.7-.85,h=between(2.6,5.6);
 line(0x638545,[x,0,z],[x,h,z],.048);
 for(let j=1;j*.43<h;j++)part(pole,0x92ab62,x,j*.43,z,.055,.024,.055);
 for(let j=0;j<26;j++){
 const a=j*2.4,y=h*(.4+rand()*.6),col=pick(greens),dy=between(-.38,.3);
 const X=x+.46*sin(a),Y=y+dy,Z=z+.46*cos(a);
 quad([x,y-.012,z],[x,y+.012,z],[X,Y+.006,Z],[X,Y-.006,Z],0x52693b);
 for(let k=-1;k<=1;k++)blade(X,Y,Z,a+k*.78,.4-.09*abs(k),-.14+.13*sin(j+k),.039,.074,0x40663f,col,2);
 }
 }break;
 case '石灯':
 part(pole,stone,0,.43,0,.14,.9,.14);part(post,stone,0,.11,0,.287,.192,.287);part(post,0xb9aa8c,0,.24,0,.212,.083,.212);
 for(let k=0;k<3;k++)box(k===1?gold:ink,0,.786+.043*k,0,.46+.052*k,.045,.46+.052*k);
 for(let s of [-1,1])for(let k=-1;k<=1;k++){
 box(0x684f38,k*.102,1.09,s*.196,.018,.44,.018);
 box(0x684f38,s*.196,1.09,k*.102,.018,.44,.018);
 box(wood,0,1.21,s*.2,.41,.021,.021);box(wood,s*.2,1.21,0,.021,.021,.41);
 }
 box(0xffcb68,0,1.09,0,.37,.44,.37);
 for(let s of [-1,1])for(let t of [-1,1])box(ink,s*.2,1.09,t*.2,.047,.47,.047);
 // 小石灯采用四片起翘坡面和鎏金脊线。
 for(let k=0;k<4;k++){
 const a=k*PI/2;
 const pt=(u,v,h=0)=>{
 const z=.392*(1-v),x=u*z;
 return [x*cos(a)+z*sin(a),1.326+.219*v*v+.087*u**4*(1-v)**3+h,z*cos(a)-x*sin(a)];
 };
 for(let j=-6;j<6;j++){
 const u=j/6,U=(j+1)/6;
 for(let m=0;m<6;m++){
 const v=m/6,V=(m+1)/6;
 quad(pt(u,v),pt(U,v),pt(U,V),pt(u,V),j%2?ink:0x3f5d64);
 quad(pt(u,v),pt(u+.03,v,.012),pt(u+.03,V,.012),pt(u,V),0x668889);
 }
 quad(pt(u,0),pt(U,0),pt(U,0,-.043),pt(u,0,-.043),ink);
 quad(pt(u,0,-.043),pt(U,0,-.043),pt(U,1,-.08),pt(u,1,-.08),0x674433);
 part(ball,gold,...pt(u,0,-.021),.018,.016,.017);
 }
 for(let m=0;m<6;m++)line(gold,pt(1,m/6,.015),pt(1,(m+1)/6,.015),.014);
 const p=t=>[.211*sin(a)+.144*cos(a)*sin(t),1.078+.128*cos(t),.211*cos(a)-.144*sin(a)*sin(t)];
 for(let j=0;j<16;j++)line(wood,p(j*PI/8),p((j+1)*PI/8),.011,cube);
 }
 part(post,gold,0,1.548,0,.081,.036,.081);part(round,ink,0,1.623,0,.065,.094,.065);
 part(leaf,gold,0,1.717,0,.033,.079,.033);
 for(let j=0;j<4;j++)part(post,[gold,ink,stone,ink][j],0,.651+.032*j,0,.151+.027*j,.043,.151+.027*j);
 break;
 case '茶席':
 box(wood,0,.47,0,1.65,.095,.86);box(0x9caf92,0,.521,0,.53,.018,.87);
 for(let s of [-1,1])for(let t of [-1,1])box(wood,s*.7,.24,t*.31,.079,.48,.079);
 for(let s of [-1,1]){
 part(pole,0xd9ba7c,0,.074,s*.96,.39,.14,.39);
 part(pole,0xb4d6c9,0,.577,s*.29,.081,.098,.081);part(pole,0xffebbd,0,.628,s*.29,.074,.007,.074);part(pole,0x51777b,0,.539,s*.29,.102,.018,.102);
 part(pole,0xbb6c26,0,.632,s*.29,.063,.006,.063);
 }
 part(round,0x885335,0,.65,0,.166,.119,.143);
 part(pole,0x552f22,0,.743,0,.111,.015,.111);
 part(pole,0xc19a5e,0,.754,0,.098,.008,.098);
 part(round,0x774129,0,.762,0,.099,.031,.099);blob(wood,0,.801,0,.03,.023,.03);
 for(let i=0;i<14;i++){
 const pt=t=>[-.128-.105*sin(t),.657+.065*cos(t),0];
 line(0x7a4130,pt(i*PI/14),pt((i+1)*PI/14),.015);
 }
 for(let s of [-1,1]){
 box(gold,.239*s,.534,0,.005,.003,.87);
 for(let k=-3;k<=3;k++)box(0x986749,s*.55,.52,k*.119,.526,.004,.003);
 }
 line(wood,[.12,.66,0],[.192,.69,0],.04);
 line(wood,[.182,.69,0],[.232,.766,0],.027);
 part(pole,gold,.232,.765,0,.029,.011,.029);
 part(pole,0x322418,.232,.772,0,.02,.006,.02);break;
 case '纸伞':
 part(pole,wood,0,1.03,0,.038,2.17,.038);
 for(let i=0;i<32;i++){
 const a=i*tau/32;
 for(let j=1;j<=7;j++){
 const r=j*.15;
 box(i%4?0xd4533c:0xffac77,r*sin(a),2.29-r*.33,r*cos(a),r*.211,.056,.169,a);
 }
 line(gold,[0,2.34,0],[1.11*sin(a),1.965,1.11*cos(a)],.013);
 }
 part(pole,ink,0,2.34,0,.082,.18,.082);break;
 case '芦苇':{
 const saved=seed;
 for(let i=0;i<36;i++){
 const x=rand()-.5,z=rand()-.5,h=between(.46,1.32);
 line(0x8b983e,[x,0,z],[x+.17,h,z],.015);
 line(0xf7ddaa,[x+.17,h,z],[x+.29,h+.26,z],.058,leaf);
 line(0x829748,[x,0,z],[x-.31,h*.82,z],.059,leaf);
 }
 seed=saved;break}
 case '湖石':for(let i=0;i<5;i++)blob(0x647876,rand(),.2,rand(),.48,rand()+.2,.46,i);break;
 case '绣球':hydrangea();for(let j=0;j<33*4;j++)rand();break;
 case '荷花':lotus();break;
 }
 return cache[type]=finish();
}
// 池岸、步道和桥面共用同一套坐标，漫游时沿桥拱抬高视线。
const pond=(x,z)=>x*x/81+z*z/25<1,bridge=(x,z)=>abs(x)<1.21&&abs(z)<5.5;
function ground(x,z){return bridge(x,z)?.31+1.11*cos(z*PI/11):.31}
// 记录可压低的岸石和草木顶点，重排水亭时重新计算覆盖范围。
let landscape,bank;
function terrainPiece(){
 const o=mesh(finish());
 o.userData.original=o.geometry.attributes.position.array.slice();
 return o;
}
function deckAt(x,z,halls){
 for(const h of halls){
 const a=h.rotation.y,dx=x-h.position.x,dz=z-h.position.z,s=h.scale.x;
 if(abs(dx*cos(a)-dz*sin(a))<1.84*s&&abs(dz*cos(a)+dx*sin(a))<1.84*s)return .24*s;
 }
 return 0;
}
function settle(){
 stampShade();
 const halls=items.filter(o=>o.name==='水亭');
 for(const o of items)if(o.name==='茶席')o.position.y=.285+deckAt(o.position.x,o.position.z,halls);
 for(const o of [landscape,bank]){
 if(!o)continue;
 const attr=o.geometry.attributes.position,arr=attr.array,src=o.userData.original;
 arr.set(src);
 for(let i=0;i<arr.length;i+=9){
 if(deckAt(src[i],src[i+2],halls))for(let j=1;j<9;j+=3)arr[i+j]=Math.min(.27,src[i+j]);
 }
 attr.needsUpdate=true;
 }
}
for(let i=0;i<150;i++){
 const a=i*tau/150,x=9*sin(a),z=5*cos(a);
 if(abs(x)>1.3){
 const base=pick([0x768479,0x9ea08b,0x566565]),w=between(.4,.79),H=between(.28,.65),D=between(.36,.74);
 // 沿水线分出磨圆的石脚、棱面和长苔的石顶。
 skinGrid(10,6,(u,t)=>{
 const b=tau*u,r=Math.max(.0001,(1-t**3.1)**.54)*(.91+.11*sin(3*b+i)+.063*cos(b*4+t*4));
 const dx=w*r*cos(b),dz=D*r*sin(b);
 return [x+dx*cos(a)+dz*sin(a),-.072+(.16+H)*t*(.89+.094*sin(i)+.12*r*sin(2*b+i)),z+dz*cos(a)-dx*sin(a)];
 },(u,t)=>blend(C(base).multiplyScalar(.49+.68*t),0x869542,clamp((t-.74)*3+.22*sin(6*PI*u+i),0,.72)),true);
 if(i%3===1){
 const X=x*.929,Z=z*.926;
 part(pebble,base,X,.045,Z,.178,.115,.194,a);
 for(let j=0;j<9;j++){
 const d=j*2.4;
 blade(X+.04*cos(d),.06,Z+.07*sin(d),d,.14+.08*sin(j),.13+.07*cos(j),.038,.056,0x22534b,greens[j%4],3);
 }
 }
 }
}
for(let i=0;i<96;i++){
 const a=i*tau/96,b=(i+1)*tau/96;
 const point=(a,r)=>[sin(a)*9*r,.275,cos(a)*5*r];
 const col=C(0x9db66d);
 for(const p of [point(a,1),point(a,13),point(b,13),point(a,1),point(b,13),point(b,1)]){pos.push(...p);norm.push(0,1,0);rgb.push(col.r,col.g,col.b)}
}
for(let i=0;i<3800;i++){
 const x=between(-16,16),z=between(-15,16);
 if(pond(x,z)||abs(x)<1.26)continue;
 const col=pick(greens);
 if(i%8===0){
 const H=.16+rand()*.36,old=seed;
 for(let k=0;k<9;k++){
 const a=k*2.4+i,r=rand()*.33;
 blade(x+r*cos(a),.272,z+r*sin(a),a+.93,between(.14,.39),H*between(.37,1.03),between(.024,.064),.067,0x375338,col,3);
 }
 seed=old;
 }
 else {
 const h=.09+rand()*.23;
 for(let j=0;j<3;j++){
 const a=i+j*2.1;
 tri([x-.026*cos(a),.27,z+.026*sin(a)],[x+.026*cos(a),.27,z-.026*sin(a)],[x+.124*sin(a),.27+h*(1-.13*j),z+.124*cos(a)],col);
 }
 }
}
// 路旁成片的野花和弯草，合入原草地的绘制批次。
{
 const old=seed;seed=257;
 for(let j=0;j<110;j++){
 const z=between(5.83,12.4),x=(j%2?1:-1)*between(1.31,7.1),c=pick([0xffdf93,0xffeed9,0xffa99e,0xf8d4ef]);
 for(let k=0;k<6;k++){
 const X=x+between(-.12,.12),Z=z+between(-.21,.21),h=between(.4,.66);
 blade(X,.27,Z,j+k,.17,h-.34,.035,.066,0x42603f,0xaacb69,3);
 if(k>1)continue;
 quad([X-.007,.27,Z],[X+.007,.27,Z],[X+.055,h,Z],[X+.044,h,Z],0x63834a);
 for(let t=0;t<5;t++)blade(X+.05,h,Z,t*tau/5,.061,.029,.023,-.008,0xe8a343,c,2);
 }
 }
 seed=old;
}
landscape=terrainPiece();
// 石拱下沿用椭圆放样，每一段拱券与桥面共用坐标。步行高度仍沿原来的余弦曲线。
{
 const crest=z=>.31+1.11*cos(z*PI/11);
 const arch=z=>1.135*sqrt(Math.max(0,1-(z/5.56)**2))-.12;
 const pine=0x275154,red=0x90382b,bronze=0xc48642,light=0xf5cf83;
 for(let i=0;i<32;i++){
 const z=-5.5+11*i/32,Z=z+11/32;
 const P=(x,t,y=0)=>[x,crest(t)+y,t],B=(x,t,y=0)=>[x,arch(t)+y,t];
 quad(B(-1.14,z),B(1.14,z),B(1.14,Z),B(-1.14,Z),0x685b57);
 quad(P(-1.21,z,-.024),P(-1.21,Z,-.024),P(1.21,Z,-.024),P(1.21,z,-.024),0x655750);
 const shift=i%2?.314:-.314;
 for(const [l,r] of [[-.917,shift],[shift,.917],[-1.207,-.918],[.918,1.207]]){
 const t=z+.006,T=Z-.006,L=l+.008,R=r-.008;
 const color=(abs(l)>.917||abs(r)>.917)?0xac9a80:[0xd4c3a7,0xe2d4be,0xc9bca8,0xd9cdb8][(i+(l>-.6?1:0))%4];
 quad(P(L,t,.014),P(L,T,.014),P(R,T,.014),P(R,t,.014),color);
 for(let s=0;s<2;s++){
 const x=s?R:L,X=s?r:l,y=s?T:t,Y=s?Z:z;
 quad(P(x,t,.014),P(x,T,.014),P(X,Z,-.025),P(X,z,-.025),0xb9a78d);
 quad(P(L,y,.014),P(R,y,.014),P(r,Y,-.025),P(l,Y,-.025),s?0x917964:0xdbccb5);
 }
 }
 for(const s of [-1,1]){
 const x=1.14*s,X=1.21*s;
 quad(B(x,z),B(x,Z),P(x,Z,-.023),P(x,z,-.023),i%2?0x968a7f:0xb3a38c);
 quad(B(s*1.146,z+.004),B(s*1.146,Z-.004),B(s*1.146,Z-.004,.199),B(s*1.146,z+.004,.199),i%3?0xd4c3a9:stone);
 quad(P(X,z,-.023),P(X,Z,-.023),P(X,Z,-.111),P(X,z,-.111),0x9d856d);
 quad(P(x,z,-.11),P(X,z,-.11),P(X,Z,-.11),P(x,Z,-.11),0x786052);
 const strand=(x,h,r,c,geo=cube)=>line(c,P(x*s,z,h),P(x*s,Z,h),r,geo);
 strand(.852,.018,.025,pine);strand(.82,.018,.009,bronze);
 strand(1.11,.098,.158,0xb9a68c);
 strand(1.118,.212,.057,pine);strand(1.118,.25,.018,bronze);
 strand(1.118,.623,.062,pine);strand(1.118,.673,.026,light);
 strand(1.118,.72,.063,red,pole);
 }
 }
 // 回纹栏板围合菱形花心。
 for(const s of [-1,1])for(let j=0;j<=8;j++){
 const z=11*j/8-5.5,y=crest(z),x=1.118*s;
 box(0xd6c7ad,x,y+.43,z,.167,.838,.168);
 for(const [h,w,c,H] of [[.135,.25,stone,.168],[.239,.203,pine,.041],[.296,.194,bronze,.032],[.76,.208,pine,.061],[.799,.232,light,.028],[.841,.249,stone,.067]])
 box(c,x,y+h,z,w,H,w);
 for(const sign of [-1,1]){
 box(0xa18f7d,x,y+.523,z+sign*.086,.096,.342,.007);
 box(0xeee2c8,x,y+.523,z+sign*.091,.059,.271,.005);
 }
 part(post,bronze,x,y+.89,z,.087,.048,.087);
 part(round,0xe9d7b5,x,y+.983,z,.084,.127,.084);
 for(let k=0;k<8;k++){
 const a=tau*k/8;
 const p=(u,t)=>[x+sin(a+u)*t,y+.941+.074*(t-.07),z+cos(a+u)*t];
 const q=p(0,.102);q[1]+=.067;
 quad([x+.046*sin(a),y+.883,z+.046*cos(a)],p(-.41,.115),q,p(.41,.115),0xd6bc92);
 }
 if(j===8)continue;
 const P=(u,h)=>[x,crest(z+u)+h,z+u];
 for(let k=0;k<2;k++){
 const a=.344+.6875*k;
 const pt=n=>P(a+.211*cos(n*PI/2),.438+.16*sin(n*PI/2));
 for(let n=0;n<4;n++)line(red,pt(n),pt(n+1),.035,cube);
 for(const v of [-1,1]){
 const t=a+v*.216;
 for(const h of [.33,.546]){
 line(pine,P(t,h),P(t-.128*v,h),.029,cube);
 line(pine,P(t,h),P(t,.438),.03,cube);
 }
 }
 part(ball,bronze,...P(a,.438),.04,.065,.064);
 }
 line(red,P(.6875,.218),P(.6875,.65),.055,cube);
 }
 // 桥心嵌一朵莲花，顺着铺石起伏，避免行走视角闪烁。
 const point=(a,r)=>[r*sin(a),crest(r*cos(a))+.02,r*cos(a)];
 for(let j=0;j<64;j++){
 const a=j*tau/64,b=(j+1)*tau/64;
 for(const [r,R,c] of [[.646,.666,0x99846b],[.613,.627,0xb09c76],[.141,.153,0x957456]])quad(point(a,r),point(a,R),point(b,R),point(b,r),c);
 if(j%8===0)quad(point(a,.173),point(a-.28,.343),point(a,.592),point(a+.28,.343),0xa9987b);
 }
}


for(let s of [-1,1])for(let i=0;i<16;i++)for(let j=-1;j<2;j++)box(pick([0xc6bbaa,0xe2d5bd,0xb1b4a6]),j*.76,.275,s*(5.77+i*.59),.735,.077,.56);
mesh(finish());
for(let i=0;i<88;i++){
 const a=i*2.4,r=between(57,78),h=between(15,33)*(cos(a)>.94?.58:1);
 const col=C(pick([0x397073,0x618c85,0x234c59])),w=between(6,14),d=between(7,15);
 function crag(j,k){
 const t=j/12,b=k*tau/24,R=(1-t**3.2)**.56*(1+.19*sin(5*b+a)+.108*cos(7*b+t*9+a)+.051*sin(11*b+t*17));
 return [r*sin(a)+w*(R*cos(b)+.26*t*sin(i)),(h*.84+2)*t-4+R*(1.26*cos(5*b+i)+.54*sin(9*b+j)),-r*cos(a)+d*R*sin(b)];
 }
 for(let j=0;j<12;j++)for(let k=0;k<24;k++)quad(crag(j,k),crag(j+1,k),crag(j+1,k+1),crag(j,k+1),col.clone().multiplyScalar(.59+j*.059));
}
// 远山单独控制空气透视，峰顶透出青黛，谷底留一层薄雾。
const ridge=unlit.clone();
ridge.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 rockPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockPoint=position;');
 shader.fragmentShader='varying vec3 rockPoint;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
 float depth=length(rockPoint-cameraPosition);
 float vapor=sin(rockPoint.x*.32+sin(rockPoint.z*.72))*.42+sin(rockPoint.z*.28)*.47;
 float height=rockPoint.y+vapor;
 float haze=.64+.24*smoothstep(47.,84.,depth)-.137*smoothstep(3.,21.,height);
 haze+=.087*(1.-smoothstep(.0,3.,abs(height-9.)));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(haze,.29,.985));`);
};
const hills=mesh(finish(),ridge);hills.castShadow=hills.receiveShadow=false;
const layout=[['茶席',-4.7,-5.35,1,.36],['纸伞',-5.2,4.61,.96,.21],['芦苇',6.45,3.83,.98],['芦苇',-7.2,-3.22,1.14],['水亭',-4.7,-5.35,1.24,.36],['塔',6.4,-10,1.08,.35],['春樱',-6.9,5.45,1.28],['春樱',4.5,-5.1,.87],['月门',0,-8.3,1],['松',8.6,5,1.29],['枫',-9,1,1.15],['竹林',-2.9,-8,1.1],['竹林',9.7,1,1.4],['竹林',-7,6,1.24]];
for(let s of [-1,1]){
 for(let t of [-1,1])layout.push(['石灯',1.65*s,5.53*t,1.14],['绣球',2.55*s,5.68*t,1.35],['荷花',3*s,3.55*t,1.1],['荷花',4.4*s,2.91*t,.78]);
}
for(let i=0;i<54;i++){
 const a=i*tau/54; layout.push([pick(['竹林','远松','远松','远春樱']),sin(a)*between(14,20),cos(a)*between(14,19),between(.72,1.33),a]);
}
// 用一张共享的柔光纹理表现灯火。
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96;
const ctx=glowCanvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
grad.addColorStop(0,'#ffefb2');grad.addColorStop(.18,'#ffb644a0');grad.addColorStop(1,'#ff932000');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
const lightMat=new T.SpriteMaterial({opacity:.23,map:new T.CanvasTexture(glowCanvas),blending:T.AdditiveBlending,depthWrite:false});
function halo(parent,x,y,z,r){
 const o=new T.Sprite(lightMat);o.position.set(x,y,z);o.scale.setScalar(r);parent.add(o);
}
let items=[],historyStack=[],future=[],selection=null,tool='',initial=JSON.stringify(layout);
function setItem(o,data){
 const [type,x,z,s=1,a=0]=data;
 o.position.set(x,type==='荷花'?0:.285,z);o.scale.setScalar(s);o.rotation.y=a;
}
// 旋转体：内、外壁共享剖面，釉色和金线直接写进顶点。造景与工坊共用此建模函数。
function vesselGeometry(v,fired){
 const glaze=[0x71b8ab,0xf5e3bb,0x304c78,0xb3442d][v.glaze];
 const color=C(fired?glaze:0xc08259),height=v.height,R=v.profile,N=R.length-1,steps=48;
 const radius=(j,inside)=>R[j]-(inside?.037:0);
 const pt=(j,a,inside)=>[radius(j,inside)*sin(a),height*j/N,radius(j,inside)*cos(a)];
 function vertex(j,a,inside){
 const k=inside?-1:1;
 const y=(R[Math.max(0,j-1)]-R[Math.min(N,j+1)])*N/(height*(j===0||j===N?1:2));
 const mag=k/Math.hypot(1,y);
 norm.push(sin(a)*mag,y*mag,cos(a)*mag);
 pos.push(...pt(j,a,inside));
 const gloss=.89+.08*cos(j*.58)+.035*sin(j*2.8)+.035*cos(a*16);
 const col=color.clone().multiplyScalar(gloss*(inside?.53:1));
 rgb.push(col.r,col.g,col.b);
 }
 for(let i=0;i<steps;i++){
 const a=tau*i/steps,b=tau*(i+1)/steps;
 for(let j=0;j<N;j++){
 for(const inside of [false,true]){
 const A=inside?b:a,B=inside?a:b;
 vertex(j,A,inside);vertex(j,B,inside);vertex(j+1,B,inside);
 vertex(j+1,B,inside);vertex(j+1,A,inside);vertex(j,A,inside);
 }
 if(fired&&[1,N-2,Math.floor(N*.61)].includes(j)){
 const ring=(t,h)=>[(R[j]+.009)*sin(t),height*j/N+h,(R[j]+.009)*cos(t)];
 quad(ring(a,-.009),ring(b,-.009),ring(b,.009),ring(a,.009),0xeac580);
 }
 }
 quad(pt(N,a,false),pt(N,b,false),pt(N,b,true),pt(N,a,true),fired?0xf4ce88:0x986542);
 }
 part(post,0x5d4838,0,.018,0,R[0],.035,R[0]);
 if(fired)v.stems.forEach(([kind,x,y,z],n)=>{
 const start=[0,height*.69,0],end=[x,height+y,z],mid=[x*.28,height+y*.51,z*.35];
 line(0x486245,start,mid,.014);line(0x506839,mid,end,.011);
 for(let q=0;q<(kind===4?8:3);q++){
 const f=(q+.3)/8,s=q%2?-1:1;
 const base=[mid[0]+(x-mid[0])*f,mid[1]+(end[1]-mid[1])*f,mid[2]+(z-mid[2])*f];
 line(q%2?0x789047:0x426f52,base,[base[0]+s*.21,base[1]+.16,base[2]+.075],.056,leaf);
 }
 if(kind===4)return;
 const tint=[0xfff3de,0xec7089,0xffbb33,0xb383ea][kind];
 for(let q=0;q<(kind===0?3:1);q++){
 const X=x+q*.116,Y=end[1]-q*.093,Z=z+.03*q;
 if(q)line(0x526b40,end,[X,Y,Z],.012);
 const m=kind===2?12:kind===3?9:5,r=kind===0?.069:.101;
 for(let j=0;j<m;j++){
 const t=tau*j/m+n;
 part(round,tint,X+r*cos(t),Y+r*sin(t),Z+.028*sin(t*3),r*.78,r*.77,.056,t);
 }
 part(round,0xf7af39,X,Y,Z+.064,r*.52,r*.52,.044);
 }
 });
 return finish();
}
function add(data){
 const o=mesh(data[0]==='手作花器'?vesselGeometry(data[5],true):prop(data[0]));
 if(data[5])o.userData.craft=data[5];
 o.name=data[0];canopy(o,o.name);setItem(o,data);items.push(o);
 if(o.name==='石灯')halo(o,0,1.1,0,1.28);
 if(o.name==='水亭')for(let s of [-1,1])for(let t of [-1,1])halo(o,1.18*s,2.29,1.18*t,1.5);
 return o;
}
function snapshot(){return JSON.stringify(items.map(o=>[o.name,o.position.x,o.position.z,o.scale.x,o.rotation.y,o.userData.craft]))}
function save(){settle();renderer.shadowMap.needsUpdate=true;try{localStorage.setItem('yunxi.garden.v1',snapshot())}catch{hint('本次更改仅在当前页面有效')}}
function restore(str){
 const data=JSON.parse(str);items.forEach(o=>{scene.remove(o);if(o.userData.craft)o.geometry.dispose()});items=[];data.forEach(add);settle();renderer.shadowMap.needsUpdate=true;
}
try{restore(localStorage.getItem('yunxi.garden.v1')||initial)}catch{restore(initial)}
// 半分辨率镜像相机，水纹在屏幕空间轻微扰动倒影。
const mirror=camera.clone(),target=new T.WebGLRenderTarget(1,1);
const water=new T.Mesh(new T.PlaneGeometry(18.4,10.4),new T.ShaderMaterial({
 uniforms:{image:{value:target.texture},clock:{value:0},night:{value:0},rain:{value:0}},
 vertexShader:`varying vec4 clip; varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,
 fragmentShader:`uniform sampler2D image;uniform float clock,night,rain;varying vec4 clip;varying vec3 world;
 void main(){
 vec2 uv=.5+.5*clip.xy/clip.w;uv.y=1.-uv.y;
 float x=world.x,z=world.z,t=clock;
 float w=sin(z*34.+sin(6.*x+t)+t*1.6)+.5*sin(z*67.-t*2.+x*3.)+sin(z*8.+x+t);
 float f=abs(normalize(cameraPosition-world).y);
 vec3 r=texture2D(image,uv+vec2(.0018*sin(z*13.+t),w*.004)).rgb;
 vec3 c=mix(mix(vec3(.026,.435,.412),vec3(.012,.069,.111),night),r,.72-.52*f);
 float edge=length(world.xz/vec2(9.,5.));
 c*=.99-.27*smoothstep(.81,1.0,edge);
 c+=vec3(.007,.067,.109)*(1.-night)*(1.-smoothstep(.4,1.,edge));
 float glitter=sin(x*24.+t)*sin(z*61.-x*8.+t)*sin(t*1.4+z*5.);
 c+=vec3(1.,.94,.72)*smoothstep(.845,.97,glitter)*(.73-.46*night);
 vec2 p=world.xz*3.3;
 p+=.43*sin(p.yx*1.6+t*.63)+.14*sin(p*3.-t*.74);
 float caustic=abs(sin(p.x+p.y)+sin(p.y*1.6-p.x*.7+t*.53)+.6*cos(p.y*2.7+t*.44));
 c+=vec3(.21,.36,.24)*f*f*(1.-night)*(.12+.49*(1.-smoothstep(0.,.24,caustic)));
 if(rain>0.001){
 vec2 cell=world.xz*2.;
 float k=fract(dot(floor(cell),vec2(.5371,.8423)));
 float age=fract(t*.93+k);
 float ring=abs(length(fract(cell)-.5)-.41*age);
 c=mix(c,c*.68+vec3(.062,.11,.14)*(1.-night*.8),rain);
 c+=vec3(.22)*(1.-smoothstep(.008,.033,ring))*(1.-age)*rain*(1.-night*.73);
 }
 c+=smoothstep(2.21,2.48,w)*vec3(.41,.42,.32)*(.8-night*.62);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}));
water.rotation.x=-PI/2;scene.add(water);
// 岸边草丛、近岸小花和石阶上的落英。
for(let i=0;i<540;i++){
 const a=rand()*tau,x=sin(a)*9.7,z=cos(a)*5.72;
 if(abs(x)<1.35)continue;
 for(let j=0;j<3;j++)line(pick(greens),[x,.26,z],[x+between(-.22,.22),between(.39,.82),z+between(-.2,.2)],.04,leaf);
 if(i%3===0){
 const c=pick([0xffeaac,0xfff7e1,0xfcb6c2]);
 const h=.555+.081*sin(3.6*i);
 quad([x-.008,.255,z],[x+.008,.255,z],[x+.007,h,z],[x-.007,h,z],0x507146);
 for(let k=0;k<5;k++)blade(x,h,z,i+k*tau/5,.071,.043,.029,-.009,0xffac48,c,3);
 }
}
for(let i=0;i<330;i++){
 const x=between(-6,5),z=between(-9,11);
 if(!pond(x,z)||bridge(x,z))blob(pick(pinks),x,ground(x,z)+(bridge(x,z)?.032:.01),z,.052,.009,.026,i);
}
bank=terrainPiece();bank.castShadow=false;settle();
let coverOn=true,curtain=false,flyIn=0,sceneAge=0,menuPage='',showLetter=false;
let mode='view',night=false,dusk=0,yaw=0,pitch=-.16,orbit=.39,zoom=1,eye=V(0,0,9),dest=[],clock=0;
function resize(){
 const d=Math.min(Math.max(devicePixelRatio,1.25),1.7,sqrt(2350000/(innerWidth*innerHeight)));
 renderer.setPixelRatio(d);renderer.setSize(innerWidth,innerHeight,false);target.setSize(Math.ceil(innerWidth*d*.5),Math.ceil(innerHeight*d*.5));
 camera.aspect=innerWidth/innerHeight;
}
resize();window.addEventListener('resize',resize);
function view(){
 if(coverOn||curtain||flyIn>0){cinemaView();return}
 if(speaking>=0){portraitView();return}
 const portrait=camera.aspect<.85;
 camera.fov=mode==='seat'?79:mode==='walk'?72:portrait?76:63;
 camera.updateProjectionMatrix();
 if(mode==='angle'||mode==='fetch'||mode==='sail'){
 const fishing=mode!=='fetch';
 camera.fov=portrait?62:53;camera.updateProjectionMatrix();
 if(fishing){
 camera.position.set(4.65,portrait?4.8:3.55,4.13);camera.lookAt(4.07,0,-.28);
 }else{
 camera.position.set(0,portrait?3.01:2.21,12.8);camera.lookAt(0,.4,9.86);
 }
 }else if(mode==='seat'){
 camera.position.copy(eye);camera.rotation.set(pitch,yaw,0,'YXZ');
 }else if(mode==='walk'){camera.position.copy(eye);camera.position.y=ground(eye.x,eye.z)+1.52+.025*sin(clock*9)*Number(!!dest.length);camera.rotation.set(pitch,yaw,0,'YXZ')}
 else {
 const edit=mode==='edit',r=edit?10*zoom:portrait?10.7:11.02;
 camera.position.set(sin(orbit)*r,edit?(portrait?25:18)*zoom:portrait?4.8:4.0,cos(orbit)*r);
 camera.lookAt(0,edit?0:portrait?1.35:2.19,0);
 }
 camera.updateMatrixWorld();
}
let frame=0;
function draw(){
 view();setDetail();sky.position.copy(camera.position);
 const atLake=abs(camera.position.x)<21&&abs(camera.position.z)<18;
 for(const o of outskirts){
 const p=o.position;
 o.visible=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2<36*36;
 }
 if(atLake&&(frame++%3===0||dirty||mode==='walk'&&(dest.length||Object.values(keys).some(Boolean)||stick.some(Boolean)))){
 mirror.copy(camera);mirror.position.y*=-1;
 const forward=camera.getWorldDirection(V());forward.y*=-1;mirror.lookAt(forward.add(mirror.position));
 sky.position.copy(mirror.position);water.visible=false;renderer.setRenderTarget(target);renderer.render(scene,mirror);
 renderer.setRenderTarget(null);water.visible=true;sky.position.copy(camera.position);dirty=false;
 }
 renderer.render(scene,camera);
}
let dirty=true;
// 环境声与触碰时的五声音阶，全程本地合成。
let audio,volume,filter,playing=false,note=0;
function chime(){
 if(!playing)return;
 const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
 o.frequency.value=[392,440,523.25,659.25,587.33,440,329.63][note++%7];
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.075,t+.034);g.gain.exponentialRampToValueAtTime(.0001,t+2.5);
 o.connect(g).connect(volume);o.start();o.stop(t+2.6);
}
$('#sound').onclick=()=>{
 if(!audio){
 audio=new AudioContext();volume=audio.createGain();volume.connect(audio.destination);
 const noise=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 filter=audio.createBiquadFilter();filter.frequency.value=580;
 const source=audio.createBufferSource(),gain=audio.createGain();
 source.buffer=noise;source.loop=true;gain.gain.value=.12;source.connect(filter).connect(gain).connect(volume);source.start();
 }
 playing=!playing;volume.gain.value=Number(playing);
 if(playing){audio.resume();if(!musicOpen)chime()}else{endLoop();audio.suspend()}
 $('#wave').setAttribute('d',playing?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 10 5 5m0-5-5 5');
 $('#sound').setAttribute('aria-label',playing?'静音':'开启声音');syncSound();
};
document.addEventListener('visibilitychange',()=>{if(playing){if(document.hidden)audio.suspend();else audio.resume()}});
let timeout;
function hint(msg,ms=4100){
 clearTimeout(timeout);$('#tip').textContent=msg;$('#tip').style.opacity=1;
 timeout=setTimeout(()=>$('#tip').style.opacity=0,ms);
}
const ringGeo=new T.RingGeometry(.97,1,56),ripples=[],fish=[],boats=[];
function ripple(x,z){
 if(ripples.length>=12){const old=ripples.shift();scene.remove(old);old.material.dispose()}
 const o=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xfff6cd,transparent:true,depthWrite:false}));
 o.rotation.x=-PI/2;o.position.set(x,.032,z);o.userData.born=clock;scene.add(o);ripples.push(o);
}
const species=[
 ['丹顶',0xfff5da,0xd93321,0xffe2bf,'日间 · 浅水'],
 ['绯霞',0xf47630,0xffe8b8,0xff9653,'日间 · 荷畔'],
 ['青瓷',0x619899,0xd7f8d9,0x7ec6c8,'日间 · 桥边'],
 ['墨玉',0x33465e,0xffd871,0xe1bc6c,'夜间 · 桥边'],
 ['月白',0xf1f3ff,0x98bcff,0xe6eeff,'夜间 · 荷畔'],
 ['流金',0xffb02e,0xffed8e,0xffca4f,'夜间 · 浅水']
];
// 同种鱼只制作一对身体与尾鳍网格。鳍条以顶点色勾线，鳞片沿着鱼背弧度排布。
function koiMesh(kind){
 const [,body,accent,fin]=species[kind];
 const shape=[[-.288,.022,.016],[-.226,.031,.037],[-.119,.064,.06],[0,.092,.078],[.112,.099,.074],[.197,.074,.057],[.252,.038,.031],[.268,.002,.003]];
 function onBody(a,t,lift=0){
 const [z,r,h]=profile(shape,t);
 return [(r+lift)*sin(a),(h+lift)*cos(a),z];
 }
 function paint(u,t){
 const a=tau*u,x=sin(a),y=cos(a),z=t;
 const p=kind===0?1.06-Math.hypot(x*.95,(z-.63)*6.8):.49+sin(z*16+x*2+kind)*.51+.25*sin(z*33-x*4);
 const base=blend(body,accent,clamp((p-.44)*7,0,1)*clamp(y*3+.25,0,1));
 return blend(base,0xffefcd,clamp(-y*.71,0,1));
 }
 skinGrid(28,32,(u,t)=>onBody(u*tau,t),paint,true);
 for(let j=0;j<9;j++)for(let k=-6;k<=6;k++){
 const a=(k+j%2*.5)*.246,t=.235+j*.04;
 const c=paint(a/tau,t),p=(v,w)=>onBody(a+v,t+w,.001);
 quad(p(-.108,0),p(0,-.027),p(.108,0),p(0,-.018),blend(c,kind===0?0xae8669:0xfff4ca,kind===0?.225:.39));
 }
 for(const s of [-1,1]){
 jewel(0xe7b974,s*.066,.033,.191,.016,.016,.017);
 jewel(0x162539,s*.071,.039,.196,.012);
 jewel(0xfff9eb,s*.075,.048,.197,.004);
 cord(t=>[s*(.024+t*.055),-.009-.015*t,.249-.038*t*t],t=>.0038-.003*t,0xffcf99,7,4);
 skinGrid(18,6,(u,t)=>[s*(.067+.123*t*sin(.21+u*2.8)),.011+.029*sin(PI*t)-.012*u,.088-.102*u-.113*t],(u,t)=>blend(fin,0xfff1d2,t*(.68+.27*cos(18*PI*u))));
 }
 skinGrid(20,3,(t,u)=>[.011*sin(8*t)*u,.056+.022*t+.036*u*sin(PI*t),-.145+.234*t-.034*u],(t,u)=>blend(fin,0xfffadd,u*(.55+.33*cos(t*20*PI))));
 const g=finish();
 for(const side of [-1,1]){
 skinGrid(20,9,(u,t)=>[side*(.019*u+.117*t*sin(u*1.81)),.022*sin(t*PI*1.2+u)*t+.005*sin(u*11)*t,-t*(.078+.143*sin(u*2.19))+.021],(u,t)=>blend(fin,0xffefdc,t*(.55+.34*cos(20*u*PI))));
 }
 return [g,finish()];
}
const breeds=species.map((_,i)=>koiMesh(i));
for(let i=0;i<12;i++){
 const [g,fluke]=breeds[i%6],o=mesh(g,satin);
 o.castShadow=false;o.position.set(i%2?3:-3,.028,i*.58-2.8);
 const tail=new T.Mesh(fluke,satin);tail.position.z=-.266;o.add(tail);fish.push(o);
}


let lure=null;
function floatLight(p){
 if(boats.length>=16)scene.remove(boats.shift());
 if(!cache.boat){
 box(wood,0,.044,0,.38,.074,.38);box(0xffbc4a,0,.21,0,.235,.3,.235);cache.boat=finish();
 }
 const o=mesh(cache.boat);o.castShadow=false;o.position.set(p.x,0,p.z);halo(o,0,.29,0,1.32);o.userData.born=clock;boats.push(o);
}
const motes=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:0xffcbbe}),210);
motes.frustumCulled=false;scene.add(motes);
const dust=Array.from({length:210},()=>[between(-11,11),rand()*8,between(-10,10)]);
function sprinkle(p){
 for(let i=0;i<72;i++)dust[i]=[p.x+between(-1.72,1.72),p.y+between(2,4),p.z+between(-1.7,1.7)];
}
const vapour=new T.Group();scene.add(vapour);
for(let i=0;i<15;i++){
 const mist=new T.Sprite(new T.SpriteMaterial({map:lightMat.map,blending:T.AdditiveBlending,depthWrite:false}));
 vapour.add(mist);
}
function animatePool(dt){
 vapour.visible=mode==='seat'&&!!seatTea;
 if(vapour.visible){
 vapour.position.copy(seatTea.position);vapour.rotation.copy(seatTea.rotation);vapour.scale.copy(seatTea.scale);
 vapour.children.forEach((o,i)=>{
 const t=(clock*.43+i/15)%1;
 o.position.set(.045*sin(t*6+clock)*t,.644+t*.36,-.29+.038*cos(t*5+clock)*t);
 o.scale.set(.04+.114*t,.099,.05);o.material.opacity=.069*sin(PI*t);
 });
 }
 for(let i=ripples.length-1;i>=0;i--){
 const o=ripples[i],age=clock-o.userData.born;o.scale.setScalar(.08+age*.77);o.material.opacity=.8-age*.4;
 if(age>2){scene.remove(o);o.material.dispose();ripples.splice(i,1)}
 }
 fish.forEach((o,i)=>{
 if(mode==='angle'&&o===hooked)return;
 const a=i*2.4+clock*.39,feed=lure&&clock-lure.born<7;
 const x=feed?lure.x+sin(a)*.59:(i%2?4:-4)+sin(a)*2,z=feed?lure.z+cos(a)*.56:cos(a)*2.7;
 const dx=x-o.position.x,dz=z-o.position.z;
 o.children[0].rotation.y=.64*sin(clock*7+i);
 const angle=Math.atan2(dx,dz)-o.rotation.y;
 o.rotation.y+=Math.atan2(sin(angle),cos(angle))*Math.min(1,dt*5.6)+.22*dt*sin(a*18);
 const k=dt*Math.min(1.6,2.5/(hypot(dx,dz)+.02));
 o.position.x+=dx*k;o.position.z+=dz*k;
 });
 for(const o of boats){
 const age=clock-o.userData.born;o.position.y=.024+.023*sin(age*2);o.rotation.y=age*.16;
 o.position.x+=dt*.036*sin(age);o.position.z+=dt*.041*cos(age);
 if(age>65)o.scale.setScalar(Math.max(0,1-(age-65)*.2));
 }
 while(boats.length&&clock-boats[0].userData.born>70)scene.remove(boats.shift());
 dust.forEach((p,i)=>{
 p[1]-=dt*(night?.075:.39+i%4*.065);
 if(p[1]<.08){p[1]=7;p[0]=between(-12,12);p[2]=between(-9,10)}
 const a=clock+i*3.7;
 tmp.position.set(p[0]+.65*sin(a),p[1]+.13*sin(2*a),p[2]+.39*cos(a));
 tmp.rotation.set(a,2*a,.3);tmp.scale.set(.032,.012,.053);
 if(month.value===3)tmp.scale.setScalar(.028);
 if(month.value===1)tmp.scale.setScalar(.014*(1+sin(a)));if(night)tmp.scale.setScalar(.012*(1+sin(a*2)));
 if(tmp.position.distanceToSquared(camera.position)<.58)tmp.scale.setScalar(0);
 tmp.updateMatrix();motes.setMatrixAt(i,tmp.matrix);
 });motes.instanceMatrix.needsUpdate=true;
}

// 造景：点击放置，直接拖动已有的景物，最近 40 步可撤销。
const cursor=new T.Mesh(new T.RingGeometry(.95,1,64),new T.MeshBasicMaterial({color:0xffea9b,depthTest:false,transparent:true}));
cursor.renderOrder=10;cursor.rotation.x=-PI/2;cursor.visible=false;scene.add(cursor);
function choose(o=null){
 selection=o;tool='';cursor.visible=!!o;$('#actions').hidden=!o;$('#tray').hidden=mode!=='edit'||!!o;
 if(o){cursor.position.copy(o.position);cursor.position.y+=.1;cursor.scale.setScalar(o.scale.x)}
 document.querySelectorAll('#tray button').forEach(b=>b.classList.remove('active'));
}
function checkpoint(before){
 if(before===snapshot())return;
 historyStack.push(before);if(historyStack.length>40)historyStack.shift();future=[];save();
}
function change(fn){
 const before=snapshot();fn();checkpoint(before);
}
for(const name of ['春樱','水亭','竹林','月门','石灯','荷花','茶席','纸伞','芦苇','松','枫','塔','湖石','绣球']){
 const b=document.createElement('button');b.textContent=name;
 b.onclick=()=>{const prev=tool;choose();if(prev===name)return;tool=name;b.classList.add('active');hint(name==='荷花'?'点池面种荷花':'点岸边放置，可连续摆放')};$('#tray').append(b);
}
$('#rotate').onclick=()=>change(()=>selection.rotation.y+=PI/6);
$('#scale').onclick=()=>change(()=>{const s=selection.scale.x>=1.85?.55:selection.scale.x+.22;selection.scale.setScalar(s);choose(selection)});
$('#remove').onclick=()=>change(()=>{scene.remove(selection);if(selection.userData.craft)selection.geometry.dispose();items.splice(items.indexOf(selection),1);choose()});
$('#cancel').onclick=()=>choose();
function back(stack,other){
 if(!stack.length){hint('没有更多记录');return}
 choose();other.push(snapshot());restore(stack.pop());save();
}
$('#undo').onclick=()=>back(historyStack,future);$('#redo').onclick=()=>back(future,historyStack);
$('#reset').onclick=()=>change(()=>{choose();restore(initial);hint('已复原，可撤销')});
let stick=[0,0],keys={},hiddenUI=false;
let previousMode='view',resumeWalk,seatTea;
function sit(o){
 seatTea=items.find(t=>t.name==='茶席'&&deckAt(t.position.x,t.position.z,[o]));
 previousMode=mode;resumeWalk=[eye.clone(),yaw,pitch];
 const s=o.scale.x,a=o.rotation.y;
 switchMode('seat');
 eye.copy(o.position).addScaledVector(V(sin(a),0,cos(a)),-1.07*s);
 eye.y+=1.34*s;yaw=a+PI;pitch=-.24;
 hint(seatTea?'拖动环顾 · 点茶席听琴':'拖动环顾 · 点亭柱听琴');view();
}
function leaveSeat(){
 switchMode(previousMode);
 if(previousMode==='walk'){eye.copy(resumeWalk[0]);yaw=resumeWalk[1];pitch=resumeWalk[2];view()}
}
function switchMode(m){
 flyIn=0;
 $('#guide').hidden=m!=='walk';$('#near').hidden=true;
 closeMusic();mode=m;choose();dirty=true;dest=[];keys={};stick=[0,0];hiddenUI=false;
 document.body.classList.toggle('walk',m==='walk');$('header').hidden=m!=='view';$('nav').hidden=m!=='view';
 $('#quiet').textContent=m==='seat'?'起身':'返回';$('#quiet').hidden=m!=='walk'&&m!=='seat';$('#joy').hidden=m!=='walk';$('#edit').hidden=m!=='edit';
 if(m==='walk'){eye.set(0,0,8.7);pitch=-.08;yaw=0;$('#joy').classList.remove('idle');setTimeout(()=>$('#joy').classList.add('idle'),3700)}
 if(m==='edit')zoom=1;
 hint(m==='edit'?'点摆件编辑 · 拖空地转向 · 双指缩放':m==='walk'?'拖动画面环顾，摇杆或点地行走':night?'轻点池面，放一盏河灯':'轻触花树，落一阵花雨');
 view();
}
$('#walk').onclick=()=>switchMode('walk');$('#build').onclick=()=>switchMode('edit');
$('#done').onclick=$('#quiet').onclick=()=>mode==='seat'?leaveSeat():switchMode('view');
$('#hide').onclick=()=>{closeMusic();hiddenUI=true;$('header').hidden=$('nav').hidden=true;$('#quiet').hidden=false;hint('',0)};
$('#time').onclick=()=>{
 night=!night;$('#time span').textContent=night?'天明':'入夜';chime();motes.material.color.set(night?0xffef75:0xffcbbe);
 hint(night?'轻点池面，放一盏河灯':'轻拨池水，唤来锦鲤');
};
const ray=new T.Raycaster(),plane=new T.Plane(up,0);
function point(x,y){
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
 return ray.ray.intersectPlane(plane,V());
}
function valid(type,p){
 return p&&abs(p.x)<17&&abs(p.z)<16&&!bridge(p.x,p.z)&&(type==='荷花'?pond(p.x,p.z):!pond(p.x,p.z));
}
function dry(x,z){return abs(x)<42&&abs(z)<38&&abs(x)+abs(z)<59&&!solidAt(x,z)&&(!pond(x,z)||abs(x)<.96)}
function walkTo(p){
 if(!dry(p.x,p.z)){hint('点近一些的岸边试试');return}
 dest=[];
 if(eye.z*p.z<0&&abs(eye.x)<9&&abs(p.x)<9){
 if(abs(eye.z)>5)dest.push(V(0,0,Math.sign(eye.z)*5.45));
 if(abs(p.z)>5)dest.push(V(0,0,Math.sign(p.z)*5.45));
 }
 dest.push(p);
}
function tap(x,y){
 flyIn=0;
 if(busy())return;
 if(minigame()){playTap(x,y);return}
 if(musicOpen){pluck(Math.min(4,Math.floor(5*x/innerWidth)));return}
 const p=point(x,y);
 if(mode==='view'&&ray.intersectObject(desk,true).length){openDesk();return}
 if(mode==='view'&&ray.intersectObject(cat,true).length){cat.userData.act();return}
 if(mode==='walk'){
 if(touchWorld())return;
 // 点击拱桥时将行走目标落在桥板上。
 for(let i=0;i<25;i++){
 const z=5.5-i*.44;
 const q=ray.ray.intersectPlane(new T.Plane(up,-ground(0,z)),V());
 if(q&&abs(q.z-z)<.25&&abs(q.x)<1.21){walkTo(V(clamp(q.x,-.86,.86),0,q.z));return}
 }
 }
 if(mode==='edit'){
 if(!tool){choose(ray.intersectObjects(items,false)[0]?.object);return}
 if(!valid(tool,p)){hint(tool==='荷花'?'荷花要种在池里':'请在池岸空地放置');return}
 if(tool==='手作花器'){
 change(()=>add([tool,p.x,p.z,1,orbit,copyVase(vase)]));choose();hint('花器已安放 · 点它可以移动或旋转');
 }else change(()=>add([tool,p.x,p.z,1,orbit]));chime();return;
 }
 const hit=ray.intersectObjects(items,false)[0];
 if(hit&&(!p||hit.distance<camera.position.distanceTo(p))){
 const o=hit.object;
 if(o.userData.craft){openPot(o);return}
 if(o.name==='水亭'||o.name==='茶席'){
 if(mode==='seat'||o.name==='茶席'&&!items.some(h=>h.name==='水亭'&&deckAt(o.position.x,o.position.z,[h]))){
 $('#qin').click();return;
 }
 sit(o.name==='水亭'?o:items.find(h=>h.name==='水亭'&&deckAt(o.position.x,o.position.z,[h])));return;
 }
 if(['远春樱','远松','春樱','松','枫','竹林','绣球'].includes(o.name)){
 sprinkle(o.position);chime();return;
 }
 if(o.name==='石灯'){o.children[0].visible=!o.children[0].visible;o.material=o.children[0].visible?mat:unlit;chime();return}
 }
 if(!p)return;
 if(pond(p.x,p.z)&&!bridge(p.x,p.z)){
 ripple(p.x,p.z);lure={x:p.x,z:p.z,born:clock};
 if(night)floatLight(p);chime();
 }else if(mode==='walk')walkTo(p);
 else{sprinkle(p);chime()}
}
let gesture=null,touches=new Map(),pinch=0;
function span(){const [a,b]=touches.values();return hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 if(!pottery.hidden){potDown(e);return}
 if(busy()||!$('#album').hidden)return;flyIn=0;canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
 if(touches.size>1){pinch=span();return}
 const p=point(e.x,e.y),o=mode==='edit'&&!tool?ray.intersectObjects(items,false)[0]?.object:null;
 gesture={x:e.x,y:e.y,orbit,yaw,pitch,o,delta:o&&p?o.position.clone().sub(p):null,before:o?snapshot():'',moved:false};
};
canvas.onpointermove=e=>{
 if(!pottery.hidden){potMove(e);return}
 if(!gesture||!touches.has(e.pointerId))return;
 touches.set(e.pointerId,e);
 if(touches.size>1){
 gesture.moved=true;const d=span();if(mode==='edit')zoom=clamp(zoom*pinch/Math.max(d,1),.42,1.7);pinch=d;return;
 }
 const g=gesture,dx=e.x-g.x,dy=e.y-g.y;
 if(hypot(dx,dy)<5&&!g.moved)return;
 g.moved=true;dirty=true;
 if(minigame()){if(mode==='fetch'&&wandMode)dragWand(e.x,e.y);return}
 if(mode==='walk'||mode==='seat'){yaw=g.yaw+dx*.006;pitch=clamp(g.pitch+dy*.005,-1.37,1.21)}
 else if(g.o&&g.delta){
 const p=point(e.x,e.y)?.add(g.delta);
 if(valid(g.o.name,p)){g.o.position.x=p.x;g.o.position.z=p.z;choose(g.o);renderer.shadowMap.needsUpdate=true}
 }else orbit=g.orbit-dx*.006;
};
canvas.onpointerup=canvas.onpointercancel=e=>{
 if(!pottery.hidden){potUp(e);return}
 touches.delete(e.pointerId);
 if(!gesture)return;
 if(gesture.o)checkpoint(gesture.before);
 if(!gesture.moved&&e.type==='pointerup'&&!touches.size)tap(e.x,e.y);
 gesture=null;
};
canvas.onwheel=e=>{if(mode==='edit')zoom=clamp(zoom*Math.exp(e.deltaY*.001),.42,1.7)};
canvas.oncontextmenu=e=>e.preventDefault();
const joy=$('#joy');
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joy.classList.remove('idle');joy.onpointermove(e)};
joy.onpointermove=e=>{
 if(!joy.hasPointerCapture(e.pointerId))return;
 const rect=joy.getBoundingClientRect(),x=e.x-rect.x-43,y=e.y-rect.y-43,n=Math.max(29,hypot(x,y));
 stick=[x/n,y/n];$('#knob').style.transform='translate('+stick[0]*29+'px,'+stick[1]*29+'px)';
};
joy.onpointerup=joy.onpointercancel=()=>{stick=[0,0];$('#knob').style.transform='';joy.classList.add('idle')};
window.onkeydown=e=>{if(menuPage||coverOn||curtain){if(e.key==='Escape'){if(menuPage)closePage();else if(curtain)leaveShow()}else if(coverOn&&!menuPage&&e.key==='Enter'&&!e.repeat&&e.target===document.body)enterGarden();return}if(!seasonRoom.hidden){if(e.key==='Escape')stepBack();return}if(!pottery.hidden){if(e.key==='Escape')closePot();return}if(!studio.hidden){if(e.key==='Escape')leaveDesk();return}if(minigame()){if(e.key==='Escape'){if(!$('#album').hidden)closeAlbum();else exitPlay()}if(e.code==='Space'&&!e.repeat&&$('#album').hidden){e.preventDefault();pressPlay()}return}if(busy()){if(e.key==='Escape')dismiss();return}if(e.code==='KeyE'&&!$('#near').hidden){$('#near').click();return}if(musicOpen&&/^[1-5]$/.test(e.key)&&!e.repeat)pluck(Number(e.key)-1);keys[e.code]=true;if(e.key==='Escape'){if(musicOpen)closeMusic();else if(mode==='seat')leaveSeat();else switchMode('view')}};
window.onkeyup=e=>{keys[e.code]=false;if(e.code==='Space')holding=false};
window.onblur=()=>{holding=false;keys={};joy.onpointerup()};
function move(dt){
 const k=(...names)=>Number(names.some(n=>keys[n]));
 const x=stick[0]+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),z=stick[1]+k('KeyS','ArrowDown')-k('KeyW','ArrowUp');
 const step=dt*(keys.ShiftLeft?6.2:3.65);
 let d=V(x,0,z).applyAxisAngle(up,yaw);
 if(d.length()>.04){dest=[];d.clampLength(0,1).multiplyScalar(step)}
 else if(dest.length){d=dest[0].clone().sub(eye);if(d.length()<step+.01)dest.shift();d.clampLength(0,step)}
 else return;
 const old=eye.clone();
 if(dry(eye.x+d.x,eye.z))eye.x+=d.x;
 if(dry(eye.x,eye.z+d.z))eye.z+=d.z;
 if(old.distanceTo(eye)<.0001)dest=[];
}
let last=performance.now();
function loop(now){
 requestAnimationFrame(loop);if(document.hidden)return;
 const dt=clamp((now-last)*.001,0,.08);clock+=dt;last=now;
 chapterTick(dt);
 if(!pottery.hidden){potFrame(dt);musicStep();return}
 if(!studio.hidden){studioFrame(now);musicStep();return}
 if(mode==='walk'&&!busy())move(dt);
 worldStep(dt);
 if(playing)filter.frequency.value=420+rainMix*1600+130*sin(clock*.72)+Math.max(0,6-abs(camera.position.z))*85;
 weatherStep(dt);musicStep();
 if(dusk!==Number(night)||rainMix!==lastRain){
 dusk=clamp(dusk+(night?dt:-dt)*.63,0,1);
 lastRain=rainMix;sun.intensity=(2.15-dusk*1.4)*(1-.78*rainMix);sun.color.copy(C(0xffdfae)).lerp(C(0x91aaff),dusk);
 skyLight.color.copy(C(0xfff7e8)).lerp(C(0x859bea),dusk);skyLight.intensity=1.94-dusk*1.24;
 scene.fog.density=.031+rainMix*.024;scene.fog.color.copy(C(0xffe5c7)).lerp(C(0xabc5cd),rainMix).lerp(C(0x36517e),dusk);
 sky.material.uniforms.night.value=water.material.uniforms.night.value=dusk;
 }
 emission.value=.32+dusk*.97;lightMat.opacity=.23+dusk*.60+.032*sin(clock*2);
 sky.material.uniforms.skyTime.value=clock;windClock.value=clock;daylight.value=(1.-dusk*.84)*(1.-rainMix*.82);
 water.material.uniforms.clock.value=clock;
 animatePool(dt);if(minigame())playStep(dt);contacts();seasonStep(dt);draw();if(!seasonRoom.hidden)paintSeason(dt);
}
// 启动入口在文件末尾。
// 晴雨渐变。雨丝用一次实例绘制，水圈随池面着色器同步。
let raining=false,rainMix=0,lastRain=0;
const rainMesh=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xdff8ff,transparent:true,opacity:.28,depthWrite:false}),850);
rainMesh.frustumCulled=false;rainMesh.visible=false;scene.add(rainMesh);
const drops=Array.from({length:850},()=>[between(-14,14),rand()*12,between(-12,12)]);
$('#weather').onclick=()=>{
 raining=!raining;$('#weather span').textContent=raining?'放晴':'听雨';
 if(raining&&!playing&&!audio)$('#sound').click();
 hint(raining?'雨落池心 · 点水亭入座':'云开见山');
};
function weatherStep(dt){
 rainMix=clamp(rainMix+(raining?dt:-dt)*.65,0,1);
 rainMesh.visible=rainMix>0;
 sky.material.uniforms.rain.value=water.material.uniforms.rain.value=rainMix;
 if(!rainMesh.visible)return;
 rainMesh.material.opacity=rainMix*(.27-dusk*.13);
 drops.forEach(([x,y,z],i)=>{
 const h=(y+120-(clock*8.4)%12)%12;
 tmp.position.set(x+h*.09+(mode==='walk'?eye.x:0),h,z+(mode==='walk'?eye.z:0));tmp.rotation.set(0,0,-.09);tmp.scale.set(.011,.23,.011);
 if(mode==='seat'&&hypot(x-eye.x,z-eye.z)<2.15)tmp.scale.setScalar(0);
 tmp.updateMatrix();rainMesh.setMatrixAt(i,tmp.matrix);
 });
 rainMesh.instanceMatrix.needsUpdate=true;
}
// 抚琴仅播放预置乐句和即时琴音。
const pads=[...document.querySelectorAll('#keys button')],tones=[293.66,329.63,369.99,440,493.88];
const melodies=[[0,2,3,4,3,2,1,0],[4,2,1,3,2,0,1,0],[2,1,0,1,2,4,3,2]];
let musicOpen=false,looping=false,tuneId=0,index=0,due=0;
const melody=n=>melodies[n].map((key,i)=>({key,delay:[.43,.42,.68,.51,.32,.4,.68,1.25][i]}));
let score=melody(0);
for(let i=0;i<16;i++)$('#score').append(document.createElement('i'));
function showScore(live=-1){
 [...$('#score').children].forEach((d,i)=>{
 d.className=i===live?'live':score[i]?'filled':'';
 d.style.transform='translateY('+(score[i]?(2-score[i].key)*2.5:0)+'px)';
 });
 $('#songName').textContent=['春晓','夜雨','听竹'][tuneId];
 $('#replay').textContent=looping?'暂停':'循环';
 $('#qin').textContent=looping?'琴音':'抚琴';
}
function endLoop(){looping=false;showScore()}
function closeMusic(){
 musicOpen=false;$('#music').hidden=true;if(mode==='seat')$('#quiet').hidden=false;$('nav').hidden=mode!=='view';
}
$('#qin').onclick=()=>{
 musicOpen=true;$('#music').hidden=false;$('nav').hidden=true;$('#quiet').hidden=true;
 showScore();hint('点琴键试音，或选曲循环听');
};
$('#finish').onclick=()=>{closeMusic();hint(looping?'旋律会随你游园':'轻拨池水，唤来锦鲤')};
function ring(key){
 const t=audio.currentTime;
 for(const [ratio,level,decay] of [[1,.127,2.65],[2.002,.052,1.1],[3.01,.025,.63],[5.06,.011,.27]]){
 const osc=audio.createOscillator(),g=audio.createGain();osc.frequency.value=tones[key]*ratio;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.012);
 g.gain.exponentialRampToValueAtTime(.0001,t+decay);
 osc.connect(g).connect(volume);osc.start(t);osc.stop(t+decay+.03);
 }
 const pad=pads[key];pad.classList.add('ring');clearTimeout(pad.off);
 pad.off=setTimeout(()=>pad.classList.remove('ring'),370);
 const x=[-5,-2.8,1.8,3.6,5.2][key],z=sin(key*1.6)*2.3;
 ripple(x,z);lure={x,z,born:clock};
 if(night&&musicOpen)floatLight(lure);
}
function pluck(key){
 if(!playing)$('#sound').click();
 if(looping)endLoop();
 ring(key);
}
pads.forEach((b,i)=>{
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);b.last=i;pluck(i)};
 b.onpointermove=e=>{
 if(!b.hasPointerCapture(e.pointerId))return;
 const j=pads.indexOf(document.elementFromPoint(e.clientX,e.clientY));
 if(j>=0&&j!==b.last){b.last=j;pluck(j)}
 };
 b.onclick=e=>{if(!e.detail)pluck(i)};
});
$('#keys').style.touchAction='none';
$('#nextSong').onclick=()=>{tuneId=(tuneId+1)%melodies.length;score=melody(tuneId);index=due=0;showScore()};
$('#replay').onclick=()=>{
 if(looping){endLoop();return}
 if(!score.length)return;
 if(!playing)$('#sound').click();
 looping=true;index=0;due=audio.currentTime;showScore();hint('收琴后也能继续听');
};
function musicStep(){
 if(!looping||!playing||audio.currentTime<due)return;
 ring(score[index].key);showScore(index);index=(index+1)%score.length;
 due=audio.currentTime+score[index].delay;
}
// 新园区与人物

// 四方庭院。局部坐标 +Z 总朝向池心，建筑、人物和路标使用同一坐标变换。
const outerStart=scene.children.length;
const sites=[
 ['听竹院','清音 · 合奏',0,-29,0,0x407a73],
 ['花灯巷','阿照 · 扎灯',30,0,-PI/2,0xb95137],
 ['云来茶舍','苏禾 · 调茶',0,29,PI,0x416697],
 ['海棠圃','小棠 · 育花',-30,0,PI/2,0xbf647c],
 ['照影池','锦鲤 · 水亭',0,0,0,0x508c80]
];
const people=[],objects=[],blocks=[],regions=[],gardenFlowers=[],skyLamps=[],bells=[];
function loc(i,u,z,h=.3){
 const [,,x0,z0,a]=sites[i];return V(x0+cos(a)*u+sin(a)*z,h,z0+cos(a)*z-sin(a)*u);
}
function place(i,o,x,z,h=.3,a=0){
 o.position.copy(loc(i,x,z,h));o.rotation.y=sites[i][4]+a;return o;
}
function fixture(i,type,x,z,s=1,a=0){
 const o=place(i,mesh(prop(type)),x,z,.285,a);canopy(o,type);o.scale.setScalar(s);
 if(type==='石灯')halo(o,0,1.09,0,1.4);
 return o;
}
function solidAt(x,z){
 for(const [cx,cz,w,h] of blocks)if(abs(x-cx)<w&&abs(z-cz)<h)return true;
 return false;
}
function block(i,x,z,w,h){
 const p=loc(i,x,z);blocks.push([p.x,p.z,i%2?h:w,i%2?w:h]);
}
function active(o,i,fn){
 o.userData.town=i;o.userData.act=fn;objects.push(o);return o;
}
// 合并分区地表，按距离裁剪。曲折石径把四座庭院连成一圈。
const track=[];
function road(x,z,X,Z,width=2.16){
 const n=Math.ceil(hypot(X-x,Z-z)/.72),a=Math.atan2(X-x,Z-z),length=hypot(X-x,Z-z)/n;
 const y=.295+track.length*.00073;track.push([x,z,X,Z]);
 for(let j=0;j<n;j++){
 const k=(j+.5)/n,px=x+(X-x)*k,pz=z+(Z-z)*k;
 for(let s of [-1,1]){
 const offset=width*.25*s;
 box(pick([0xc0b8a0,0xd2c8af,0xdcd1b9,0xbab89f]),px+offset*cos(a),y,pz-offset*sin(a),width*.5-.017,.044,length-.016,a);
 if(j%3===0&&!(abs(px)<2.85&&abs(pz)<13)&&!sites.some(([, ,X,Z])=>hypot(px-X,pz-Z)<6.2))for(let b=0;b<4;b++){
 const l=s*(width*.5+between(.07,.65));
 blob(pick(greens),px+l*cos(a),.32,pz-l*sin(a),.21,rand()*.22,.23,j);
 }
 }
 }
}
road(0,-14,0,-29);road(0,14,0,29);
for(let s of [-1,1]){
 road(s*10,0,s*30,0);
 for(let t of [-1,1]){
 road(0,t*11,s*10,t*7);road(s*10,t*7,s*12,0);
 road(s*27,0,s*20,t*18);road(s*20,t*18,0,t*26);
 }
}
const paths=mesh(finish());paths.castShadow=false;
function nearRoad(x,z){
 return track.some(([a,b,c,d])=>{
 const u=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((a-c)**2+(b-d)**2),0,1);
 return hypot(x-a-(c-a)*u,z-b-(d-b)*u)<1.37;
 });
}
for(let i=0;i<4;i++){
 const group=new T.Group();scene.add(group);regions.push(group);
 for(let j=0;j<890;j++){
 const x=between(-42,42),z=between(-39,39);
 if(abs(x)+abs(z)>61||Math.max(abs(x),abs(z))<15||nearRoad(x,z)||sites.some(([, ,a,b])=>hypot(x-a,z-b)<7))continue;
 const c=pick(greens);
 part(leaf,c,x,.37,z,.082,between(.25,.62),.08,j);
 if(j%3===0)blob(pick([0xffce65,0xfff2db,0xffa1b4]),x,.59,z,.087,.084,.087);
 if(j%6===0)blob(c,x,.31,z,.65,.36,.68,j);
 }
 group.add(mesh(finish()));
}
for(let i=0;i<145;i++){
 const a=i*2.4,r=between(21,47),x=sin(a)*r,z=cos(a)*r;
 if(hypot(abs(x)-21.6,abs(z)-19.36)<5.7||nearRoad(x,z)||sites.some(([, ,X,Z])=>hypot(x-X,z-Z)<8))continue;
 const kind=i%6===1?'远春樱':'远松',t=mesh(prop(kind));canopy(t,kind);t.position.set(x,.26,z);t.scale.setScalar(between(.88,2.4));t.rotation.y=a;t.castShadow=false;
}
for(let i=0;i<68;i++){
 const a=tau*i/68,r=between(47,54);
 part(round,pick([0x62836c,0x4f806b,0x80a883]),r*sin(a),-1.1,r*cos(a),between(4,8),between(4,10),7,a);
}
mesh(finish()).castShadow=false;
function house(accent){
 // 双坡瓦顶、格栅窗、门帘与挑檐下的纸灯。
 box(stone,0,.16,0,7.3,.36,4.9);box(0xf5e4cb,0,1.82,0,6.8,3.03,4.45);
 for(let s of [-1,1]){
 for(let j=0;j<8;j++){
 const x=s*(.3+j*.49);
 box(ink,x,4.56-j*.175,0,.54,.24,5.66);
 for(let k=-6;k<=6;k++)box(0x496066,x,4.72-j*.175,k*.45,.54,.075,.052);
 }
 // 山墙、封檐板与双层花格
 tri([0,4.56,2.24],[s*3.42,3.29,2.24],[0,3.29,2.24],0xf3dbb0);
 line(wood,[0,4.54,2.86],[s*3.99,3.14,2.86],.093,cube);
 line(gold,[0,4.45,2.94],[s*3.96,3.06,2.94],.019,cube);
 for(let k=1;k<=12;k++){
 const x=.242*k;
 box(wood,s*x,3.31+(1.19-x*.35)*.5,2.315,.045,1.19-x*.35,.067);
 }
 for(const X of [.84,3.34]){
 brackets(s*X,2.94,2.55);
 part(post,stone,s*X,.403,2.55,.187,.196,.187);
 for(const y of [.535,2.804,2.889])part(post,gold,s*X,y,2.55,.125,.033,.125);
 }
 for(const y of [.68,2.98])box(wood,s*2.04,y,2.416,2.36,.106,.154);
 for(const y of [1.19,2.45])for(let k=-2;k<=2;k++){
 const x=s*2.04+.38*k;
 const p=n=>[x+.183*cos(n*PI/2),y+.201*sin(n*PI/2),2.445];
 for(let j=0;j<4;j++)line(0x683927,p(j),p(j+1),.016,cube);
 }
 for(let k=0;k<5;k++)part(round,0xffdea4,s*.41+.13*sin(k*tau/5),2.41+.13*cos(k*tau/5),2.621,.061,.065,.015);
 part(round,gold,s*.41,2.41,2.637,.064,.064,.012);
 part(round,gold,s*.131,1.49,2.43,.053,.055,.057);
 for(let k=0;k<12;k++){
 const p=j=>[s*.131+.081*cos(j*PI/6),1.411+.081*sin(j*PI/6),2.481];
 line(gold,p(k),p(k+1),.013);
 }
 for(let j=0;j<3;j++)part(post,j===1?wood:gold,s*2.73,2.395+j*.037,2.88,.122,.03,.122);
 part(leaf,0xbc3824,s*2.73,2.214,2.88,.052,.242,.052);
 box(0x314651,s*2.04,1.81,2.26,2.32,2.42,.11);
 box(0xffdeb0,s*2.04,1.82,2.33,2.11,1.95,.05);
 for(let k=-5;k<=5;k++)box(wood,s*2.04+k*.19,1.82,2.39,.043,2.1,.08);
 for(let k=-2;k<=2;k++)box(wood,s*2.04,1.82+k*.42,2.4,2.2,.053,.07);
 for(let x of [.84,3.34])part(pole,wood,s*x,1.87,2.55,.113,3.32,.113);
 box(wood,s*.4,1.43,2.32,.78,2.24,.15);
 box(accent,s*.41,2.36,2.59,.8,1.02,.042);
 box(0xffe2a6,s*.41,2.01,2.62,.75,.04,.04);
 part(round,0xe95229,s*2.73,2.73,2.88,.22,.31,.22);
 line(gold,[s*2.73,2.24,2.88],[s*2.73,3.52,2.88],.023);
 }
 box(wood,0,3.24,2.61,7.3,.21,.23);box(ink,0,4.89,0,.22,.22,6.01);
 box(stone,0,.062,2.72,2.08,.19,.78);
 return mesh(finish());
}
function lanternFrame(c){
 part(round,c,0,.51,0,.29,.38,.29);
 for(const y of [.18,.84])part(pole,gold,0,y,0,.17,.069,.17);
 for(let k=0;k<8;k++){
 const a=k*PI/4;
 for(let j=0;j<8;j++){
 const point=n=>[.298*cos(a)*sin(n),.51+.385*cos(n),.298*sin(a)*sin(n)];
 line(0xcd833b,point(j*PI/8),point((j+1)*PI/8),.009);
 }
 }
 line(gold,[0,0,0],[0,.17,0],.015);return finish();
}
const lampGeo=lanternFrame(0xe95229),paleLamp=lanternFrame(0xffcb68);
for(let i=0;i<4;i++){
 const c=sites[i][5];
 // 铺地与围墙
 for(let x=-5;x<=5;x++)for(let z=-3;z<=4;z++)box(pick([0xc8c3ab,0xc2bba9,0xded0b4]),x,.32,z,.987,.053,.987);
 for(let s of [-1,1]){
 box(0xf7ecd2,s*6.5,1.16,-2.5,.29,2.3,9.4);box(ink,s*6.5,2.35,-2.5,.62,.21,9.7);
 for(let k=-7;k<2;k++)box(0x52646a,s*6.5,2.48,k,.67,.1,.11);
 for(let k=0;k<3;k++)box(0x815339,s*5.6,.56+k*.16,3,.1,.065,3);
 for(let k=0;k<5;k++)box(wood,s*5.6,.54,1.5+k*.75,.11,1.03,.1);
 block(i,s*6.5,-2.5,.28,4.68);
 }
 place(i,mesh(finish()),0,0,0);
 if(i===0){
 fixture(i,'塔',0,-5.6,1.26);block(i,0,-5.6,2.3,2.3);
 }else{
 if(i===3){
 for(let k=0;k<4;k++){
 const z=-2.6-k*1.58;
 for(let s of [-1,1]){
 part(pole,wood,s*1.92,1.41,z,.092,2.9,.092);
 box(wood,s*1.92,2.69,-4.97,.151,.158,5.7);
 for(let j=0;j<46;j++){
 const a=j/45,h=sin(a*PI/2),x=s*(1-h)*1.94;
 const y=2.6+.76*sin(a*PI/2);
 blob(pick(greens),x,y,z,.29,.252,.37,a);
 blob(pick(pinks),x,y-between(.13,.37),z+.17,.144,.135,.134,a);
 }
 for(let j=0;j<9;j++){
 const x=s*between(.21,1.82),len=between(.23,.91);
 for(let m=0;m<7;m++)blob(pick([0xbb92dd,0xe2b7ef,0xf6cdf6]),x,3.2-abs(x)*.28-len*m/7,z,.084-.007*m,.103,.081,m);
 }
 }
 }
 place(i,mesh(finish()),0,0);
 fixture(i,'春樱',0,-10,1.85);
 }else{
 const h=place(i,house(c),0,-5.2);block(i,0,-5.2,3.59,2.47);
 for(let s of [-1,1])halo(h,2.73*s,2.73,2.88,1.6);
 }
 if(i===2){
 for(let k=-6;k<=6;k++){
 const col=k%2?0xf9e0ad:0x385b71;
 box(col,k*.49,2.94,-1.68,.49,.074,1.66,new T.Quaternion().setFromAxisAngle(V(1,0,0),.19));
 box(col,k*.49,2.64,-.88,.49,.32,.048);
 part(round,col,k*.49,2.5,-.88,.25,.135,.023);
 }
 place(i,mesh(finish()),0,0);
 }
 }
 for(let s of [-1,1]){
 fixture(i,i===0?'竹林':i===1?'枫':'春樱',s*4.65,-1.94,1.32);
 fixture(i,i===0?'竹林':i===3?'春樱':'松',s*5,5.76,1.28);
 fixture(i,'石灯',s*2.52,4.44,1);
 for(let j=0;j<5;j++)fixture(i,'绣球',s*between(4.12,5.18),j*.92-.61,between(.68,1.03));
 for(let j=0;j<4;j++)fixture(i,'石灯',s*1.73,6.3+j*3.14,.82);
 }
 if(i===2){
 fixture(i,'纸伞',3.1,2.63,1.43);fixture(i,'茶席',3.1,2.63,1.03);
 fixture(i,'纸伞',-3.3,2.63,1.43);fixture(i,'茶席',-3.3,2.63,1.03);
 }
 if(i===1)for(let k=0;k<2;k++){
 const z=k*3.4-1;
 for(let s of [-1,1])part(pole,wood,s*4.2,2,z,.077,4,.077);
 for(let j=-5;j<=5;j++){
 const y=3.3+.027*j*j;
 line(wood,[j*.77,y,z],[(j+1)*.77,3.3+.027*(j+1)**2,z],.012);
 const o=place(i,mesh(j%2?lampGeo:paleLamp),j*.77,z,y-.54);
 o.scale.setScalar(.63);halo(o,0,.51,0,1.45);
 }
 place(i,mesh(finish()),0,0);
 }
}

// 本地绘制木匾，保留文字数据供静态审核。
function sign(i,label,z,height){
 const plate=document.createElement('canvas');plate.width=640;plate.height=172;
 const brush=plate.getContext('2d');
 brush.fillStyle='#3b3028';brush.fillRect(0,0,640,172);brush.strokeStyle='#c09c5b';brush.lineWidth=5;
 brush.strokeRect(9,9,622,154);brush.strokeRect(18,18,604,136);
 brush.fillStyle='#ffdf98';brush.textAlign='center';brush.textBaseline='middle';brush.font='bold 88px KaiTi,SimSun,serif';
 [...label].forEach((c,k)=>brush.fillText(c,320+(k-(label.length-1)/2)*122,92));
 const o=new T.Mesh(new T.PlaneGeometry(1.84,.494),new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)}));
 scene.add(o);place(i,o,0,z,height);
}
sign(0,'听竹院',-3.29,2.93);sign(1,'花灯巷',-.65,2.56);sign(2,'云来茶舍',-.81,3.06);sign(3,'海棠圃',-2.1,3.37);
// 人物分为衣袍、头部、手臂和眼睛，视线跟随来客。
const sphere=new T.SphereGeometry(1,16,12),silk=new T.CylinderGeometry(.53,1,1,24);
const soft=(...args)=>part(sphere,...args);
function child(parent,g,x=0,y=0,z=0){
 const o=new T.Mesh(g,mat);parent.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;
}
// 四位园中人的独立配色与头饰。脸部曲面同时是眉、眼、嘴、鬓角的定位基准。
// 绣样在本地绘一次。每人一张图集，衣身、裙摆、左右袖共用，图案沿各自的裁片坐标铺开。
function brocade(id){
 const cloth=document.createElement('canvas');cloth.width=1024;cloth.height=1024;
 const b=cloth.getContext('2d'),[main,shade,under,silk,accent]=[
 ['#287676','#123649','#d8f1dd','#8bdbbc','#f8cf81'],
 ['#ca4122','#381d2b','#f59850','#ed7333','#ffdb81'],
 ['#244667','#192836','#8bb1c2','#577a95','#e2c295'],
 ['#cb4a62','#74213e','#ffdfc2','#f99598','#ffda90']
 ][id];
 const fill=(c,x,y,w,h)=>{b.fillStyle=c;b.fillRect(x,y,w,h)};
 const ink=(p,c,w=2)=>{b.lineWidth=w;b.strokeStyle=c;b.stroke(new Path2D(p))};
 const shape=(p,c)=>{b.fillStyle=c;b.fill(new Path2D(p))};
 const dot=(x,y,r,c)=>{b.fillStyle=c;b.beginPath();b.arc(x,y,r,0,tau);b.fill()};
 const shift=(x,y,r,a,fn)=>{b.save();b.translate(x,y);b.rotate(a);b.scale(r,r);fn();b.restore()};
 b.lineJoin=b.lineCap='round';
 function sprig(){
 if(id===0){
 ink('M-34 49 Q-2 -16 24 -53',accent,2.3);
 for(let k=0;k<6;k++)shift(-23+k*7,26-k*12,1,k%2?.92:-.99,()=>shape('M0 0 Q-11 -18 -2 -46 Q5 -23 0 0',k%2?accent:under));
 }else if(id===1){
 ink('M0 -49 V-29 M0 28 V49 M-6 40 V54 M6 40 V54',accent,2.4);
 shape('M-17 -29 Q-52 0 -17 29 H17 Q52 0 17 -29Z',accent);
 for(const k of [-1,1])ink('M'+(12*k)+' -28 Q'+(29*k)+' 0 '+(12*k)+' 28',shade,2);
 shape('M0 -15 L7 0 L0 15 L-7 0Z',shade);fill(accent,-18,-37,36,5);fill(accent,-18,32,36,5);
 }else if(id===2){
 for(let k=0;k<4;k++)ink('M-66 '+(22+k*6)+'q44 4 64 -32q24 40 65 32',accent,2);
 ink('M-45 0 C-10 8 -14 -43 12 -34 C28 -30 26 -11 9 -13 C-3 -15 3 -25 9 -23 M25 -12 Q29 -28 49 -23',under,3);
 }else{
 for(let k=0;k<5;k++)shift(0,0,1,k*tau/5,()=>{
 shape('M0 1 Q-29 -28 -7 -42 L0 -37 L7 -42 Q29 -28 0 1',under);
 ink('M0 -4 L-6 -21 M0 -4 L6 -22',main,2);
 });
 dot(0,0,9,accent);dot(0,0,4,shade);
 }
 }
 function band(y,w,c){fill(c,0,y,1024,w)}
 for(const [top,height,c1,c2] of [[0,350,shade,main],[350,355,main,id===2?shade:silk],[705,319,id===1?shade:main,id===2?silk:under]]){
 const g=b.createLinearGradient(0,top,0,top+height);g.addColorStop(0,c1);g.addColorStop(1,c2);band(top,height,g);
 b.save();b.beginPath();b.rect(0,top,1024,height);b.clip();
 b.globalAlpha=.105;
 for(let y=top-4;y<top+height;y+=28)for(let x=-28;x<=1024;x+=28){
 shift(x,y,1,0,()=>ink('M0 -14 L14 0 L0 14 L-14 0 Z M-4 0 L0 4 L4 0 L0 -4Z',under,1.2));
 }
 b.globalAlpha=.83;
 for(let k=0;k<16;k++){
 const x=k*64;
 if(top===0)shift(x,153+40*(k%2),k%2?.54:.86,.13*sin(k),sprig);
 if(top===350&&k%2===0)shift(x,522,.95,.12*sin(k),sprig);
 if(top===705&&k%3===0)shift((k-1)*64,862,.8,.18,sprig);
 }
 b.restore();
 }
 for(const y of [14,365]){
 band(y,52,shade);band(y,4,accent);band(y+48,3,accent);band(y+58,3,under);
 for(let k=0;k<32;k++)shift(k*32,y+26,1,0,()=>{
 ink('M-16 0 L0 -17 L16 0 L0 17Z',accent,2);dot(0,0,4,accent);
 });
 }
 // 对襟、斜襟、背心和花瓣领各有独立镶边。
 const seam=(p,w,c)=>{ink(p,accent,w+6);ink(p,shade,w+3);ink(p,c,w-4)};
 if(id===1){
 for(const side of [-1,1])shift(512,1024,1,0,()=>{
 b.scale(side,1);
 shape('M16 0L81 -38L126 -156L151 -320H0V0',main);
 seam('M27 -6Q47 -96 78 -147L109 -320',23,shade);
 for(let j=0;j<3;j++)ink('M0 '+(-108-j*66)+' h40 q14 -8 0 -15 h-14',accent,3);
 });
 }else if(id===2){
 seam('M406 1025Q464 920 606 722',34,under);
 seam('M604 1024Q582 930 510 852',26,silk);
 }else{
 seam('M430 1028 Q465 949 517 875',34,under);
 seam('M593 1028 Q562 907 438 705',42,id===3?'#ffdfce':'#edfff1');
 ink('M596 1024 Q568 910 452 705',main,5);
 }
 // Canvas 纵轴与衣料的高度轴同向。
 const texture=new T.CanvasTexture(cloth);texture.flipY=false;texture.colorSpace='srgb';texture.anisotropy=4;
 const material=satin.clone();material.map=texture;material.onBeforeCompile=satin.onBeforeCompile;
 return material;
}
function cutSilk(root,material,N,M,at,lo,hi,shade=0xffffff){
 // 与 skinGrid 相同的三角顺序。裁片的经线接缝位于身后。
 const pts=[],uv=[],color=[],indices=[],g=new T.BufferGeometry();
 for(let j=0;j<=M;j++)for(let k=0;k<=N;k++){
 const u=k/N,t=j/M,c=C(typeof shade==='function'?shade(u,t):shade);
 pts.push(...at(u,t));uv.push(u,(lo+t*(hi-lo))/1024);color.push(c.r,c.g,c.b);
 if(!j||!k)continue;
 const d=j*(N+1)+k,l=d-N-2;
 indices.push(l,l+1,d,l,d,d-1);
 }
 for(const [name,arr,n] of [['position',pts,3],['uv',uv,2],['color',color,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 g.setIndex(indices);g.computeVertexNormals();
 const v=child(root,g);v.material=material;return v;
}


function resident(i){
 const root=new T.Group(),head=new T.Group(),arms=[];
 const primary=[0x237975,0xb54630,0x355681,0xcc527e][i],light=[0x93e0c6,0xffb365,0x93ced4,0xffb0aa][i];
 const dark=[0x163946,0x482439,0x21304d,0x702657][i],gem=[0x40cebb,0xfe8541,0x64d1de,0xfe7f97][i];
 const skin=[0xffceac,0xf9ba8e,0xeab38e,0xffcfb2][i],hair=[0x231e31,0x39222a,0x736775,0x331d31][i],glint=[0x695675,0x925244,0xf4e6d0,0xa34e62][i];
 const ivory=0xfff0d9,brass=0xf9c77b,elder=i===2,maid=i===0||i===3;
 const height=1.423;
 scene.add(root);place(i,root,-.85,.56,.338);root.scale.setScalar([1.01,1.045,1.064,.956][i]);
 for(const s of [-1,1]){
 soft(dark,s*.088,.063,.041,.084,.064,.144);
 soft(0x392536,s*.088,.026,.041,.087,.02,.149);
 part(post,ivory,s*.088,.17,0,.064,.202,.064);
 }
 const silkRoll=brocade(i),robe=[0x115755,0xb33521,0x263955,0xb33856][i];
 const trim=[0x8fddc7,0xff893d,0xadc9c7,0xffbac0][i],collar=[0x153c48,0x462433,0x294250,0x782f49][i];
 const brooch=(x,y,z)=>{
 jewel(brass,x,y,z,.043,.048,.019);jewel(gem,x,y,z+.014,.031,.036,.015);jewel(ivory,x-.01,y+.012,z+.028,.007);
 };
 const bodice=[[.644,.16,.122],[.748,.169,.133],[.895,.167,.145],[1.029,.204,.152],[1.091,.214,.129],[1.136,.147,.106],[1.172,.088,.081]];
 const top=(u,t)=>{
 const [h,r,d]=profile(bodice,t),a=tau*(u-.5);
 return [sin(a)*r,h,d*cos(a)];
 };
 cutSilk(root,silkRoll,56,36,top,710,1018);
 part(post,skin,0,1.183,0,.075,.15,.075);
 // 胸前云肩沿肩坡下垂，领缘与发束分开。小棠的云肩为贝壳瓣，清音用短披帛。
 if(maid){
 const yoke=(a,t)=>{
 const l=(.105+(i===3?.027:.014)*cos(8*a)+.051*cos(a)**6)*t;
 const r=.076+.193*sin(t*1.45),d=.082+.11*sin(t*1.57);
 return [r*sin(a),1.166-l-.014*t,d*cos(a)];
 };
 skinGrid(96,13,(u,t)=>yoke(u*tau,t),(u,t)=>blend(collar,robe,t*.92).multiplyScalar(.78+.24*cos(u*16*PI)),true);
 lathe([[1.13,.142,.119],[1.157,.106,.103],[1.186,.079,.082]],collar);
 part(post,brass,0,1.178,0,.094,.008,.093);
 for(const t of [.862,1])cord(u=>yoke(u*tau,t),t===1?.005:.002,brass,96,5);
 for(let k=-4;k<=4;k++){
 const a=k*PI/8;
 if(i===3||k%2===0)silkFlower(...yoke(a,.696),i===3?.023:.015,trim);
 }
 for(const side of [-1,1]){
 const path=t=>[side*(.139+.091*sin(t*PI)),1.093-.727*t,-.087-.106*t-.074*sin(PI*t)];
 skinGrid(6,24,(u,t)=>{const [x,y,z]=path(t);return [x+.081*(u-.5),y+.044*abs(u-.5)*t,z+.016*cos(t*9+u*4)]},(u,t)=>u===1||u===0?brass:blend(light,primary,.55+.41*cos(8*t)));
 cord(t=>[side*.146*t,.969+.105*t*t,.189-.052*t*t],.0028,brass,16);
 }
 brooch(0,.964,.185);
 jewel(trim,0,.898,.179,.012,.025,.013);
 }else{
 const scarf=elder?0x172d46:0x77202a;
 lathe([[1.103,.214,.162],[1.141,.161,.139],[1.18,.105,.109],[1.199,.088,.082]],(u,t)=>blend(scarf,collar,t),48,12,
 (p,a,t)=>[p[0],p[1]-.039*(1-t)**2*cos(a+.24),p[2]]);
 for(const y of [1.166,1.189])part(post,brass,0,y,0,y>1.17?.098:.126,.006,y>1.17?.10:.123);
 if(elder){
 for(let j=0;j<17;j++){
 const t=(j-8)/8;
 jewel(j%3===0?brass:0x82552f,.152*t,.951+.14*t*t,.169-.062*t*t,.0105);
 }
 brooch(0,.927,.168);
 }else{
 for(let k=0;k<3;k++){
 const y=.997-k*.081;
 cord(t=>[(t-.5)*.084,y,.16-.022*k*.27],.0045,brass,6);
 jewel(brass,0,y,.16-.022*k*.27,.012);
 }
 }
 }
 // 裙摆按角色裁出不同褶量。制灯人穿短袍配绑腿，茶师穿双层长衫。
 const hem=[.135,.326,.155,.163][i];
 const skirt=(u,t)=>{
 const a=(u-.5)*tau,n=maid?20:12,r=mix1([.361,.267,.275,.395][i],.154,t)-.026*sin(t*PI)+(.012*cos(n*a+t*.68)+.004*cos(2*n*a))*(1-.8*t);
 return [sin(a)*r,hem+(.702-hem)*t+.016*cos(6*a)*(1-t),.838*cos(a)*r-.019*(1-t)];
 };
 cutSilk(root,silkRoll,112,18,skirt,2,347,(u,t)=>C(0xffffff).multiplyScalar(.836+.15*cos(tau*u*(maid?20:12)+.68*t)));
 lathe([[hem-.034,maid?.338:.242,.253,-.018],[hem+.068,maid?.294:.228,.2,-.018],[.644,.163,.13,0]],(u,t)=>blend(maid?ivory:dark,robe,t));
 if(i===1)for(const s of [-1,1]){
 part(post,dark,s*.088,.261,0,.084,.393,.088);
 for(let j=0;j<3;j++)part(post,0xb87442,s*.088,.143+j*.052,0,.086,.022,.09);
 }
 lathe([[.635,.192,.161],[.668,.187,.153],[.719,.182,.148],[.754,.177,.147]],(u,t)=>blend(collar,robe,.52+.31*sin(t*PI)));
 for(const h of [.645,.672,.745])part(post,brass,0,h,0,h<.7?.194:.181,.008,h<.7?.162:.152);
 for(let k=-3;k<=3;k++){
 const a=k*.398; jewel(k%2?gem:brass,.185*sin(a),.703,.154*cos(a),.011,.014,.009);
 }
 brooch(0,.699,.157);
 child(root,finish());
 for(const side of [-1,1]){
 const arm=new T.Group();arm.position.set(side*.19,1.042,0);root.add(arm);
 const sleeve=(u,t)=>{
 const a=tau*(u-.5),f=sin(t*PI/2),c=maid?.066:elder?.039:-.013;
 const r=.083+c*f+.011*sin(PI*t)+.006*cos(a*9)*t;
 return [r*sin(a),-.409*t-(maid?.101:.034)*t*t*(1-cos(a)),r*cos(a)*.95];
 };
 cutSilk(arm,silkRoll,48,24,(u,v)=>sleeve(u,1-v),353,701);
 lathe([[-.026,.093,.086],[.014,.094,.086],[.06,.073,.065],[.083,.01,.013]],(u,t)=>blend(robe,trim,t*.69),32);
 for(const t of [.155,.216]){
 cord(u=>{const p=sleeve(u,t);return [p[0]*1.02,p[1],p[2]*1.02]},.0045,brass,40,5);
 }
 // 袖口有内衬，翻掌时也能看到袖缘。
 skinGrid(48,4,(u,t)=>{const p=sleeve(u,1);return [p[0]*(1-.69*t),p[1]+.024*t,p[2]*(1-.69*t)]},(u,t)=>blend(collar,0x201828,t));
 part(post,ivory,0,-.441,.021,.059,.082,.055);
 soft(skin,0,-.505,.046,.045,.063,.048);
 soft(skin,-side*.042,-.499,.059,.022,.038,.022);
 for(let k=-1;k<=2;k++)soft(skin,k*.019-.009,-.55+.005*abs(k),.046,.011,.028,.017);
 child(arm,finish());arm.rotation.z=side*.417;arms.push(arm);
 }
 // 腰间挂绦沿外裙垂下，玉坠与职业信物分别随动作轻摆。
 for(const s of [-1,1]){
 const L=(maid?.386:.254)+s*.033;
 const strip=(u,t)=>[s*(.047+.057*t+.021*sin(6*t))+(u-.5)*.058,-L*t,.115*t+.014*sin(t*3)];
 skinGrid(8,18,strip,(u,t)=>u===0||u===1?brass:blend(robe,trim,t*.73));
 silkFlower(...strip(.5,.874),.021,trim);
 }
 const charmLine=t=>[-.063-.078*t,-.183*t-.054*sin(PI*t),.044*t+.009];
 cord(charmLine,.003,brass);for(let k=0;k<7;k++)jewel(brass,...charmLine(k/6),.006);
 if(i===0){
 part(silk,brass,-.141,-.209,.049,.043,.068,.04);jewel(0x944b1a,-.141,-.248,.049,.012);
 }else if(i===1){
 soft(0xf54c25,-.141,-.218,.047,.044,.056,.043);
 for(const y of [-.166,-.269])part(post,brass,-.141,y,.048,.032,.017,.032);
 }else if(i===2){
 soft(0x9cbcb4,-.141,-.229,.047,.046,.061,.036);
 part(post,0x6d4022,-.141,-.174,.047,.034,.022,.032);
 }else silkFlower(-.141,-.207,.065,.052,gem);
 const sash=child(root,finish(),0,.675,.183);


 head.position.y=height;root.add(head);
 const face=[[-.206,.002,.002,.096],[-.19,.067,.055,.088],[-.145,.134,.123,.052],[-.093,.185,.169,.012],[-.024,.205,.185,.005],[.062,.208,.193,0],[.139,.19,.172,-.011],[.191,.132,.127,-.012],[.22,.002,.002,-.015]];
 const faceZ=(x,y)=>{
 let k=0;while(k<face.length-2&&face[k+1][0]<y)k++;
 const t=clamp((y-face[k][0])/(face[k+1][0]-face[k][0]),0,1);
 const r=profile(face,(k+t)/(face.length-1));
 return r[3]+r[2]*sqrt(Math.max(0,1-(x/r[1])**2));
 };
 lathe(face,(u,v)=>{
 const x=Math.min(u,1-u);
 return blend(skin,0xfa796d,.52*bellCurve(x-.085,.046)*bellCurve(v-.396,.085)+.17*bellCurve(v-.24,.1));
 },52,32);
 for(const s of [-1,1]){
 soft(skin,s*.199,-.052,.012,.031,.052,.026);
 jewel(0xd4715c,s*.208,-.052,.031,.012,.026,.008);
 const brow=t=>{const x=s*(.034+.102*t),y=.023+.02*sin(t*2.75)+.006*t;return [x,y,faceZ(x,y)+.005]};
 cord(brow,t=>.002+.007*sin(.4+2.7*t),hair,12);
 }
 soft(0xffac87,0,-.085,.186,.012,.009,.012);
 soft(0xffecd1,-.003,-.082,.195,.005,.003,.003);
 const smile=t=>{const x=(t-.5)*.077,y=-.135+.012*(2*t-1)**2;return [x,y,faceZ(x,y)+.006]};
 cord(smile,t=>.002+.0027*sin(t*PI),0x9e4346,14);
 soft(0xffb095,0,-.143,.179,.014,.004,.003);
 if(maid)for(let j=0;j<3;j++)jewel(0xd85a47,.009*(j-1),.034+.014*(j%2),.196,.0036,j===1?.012:.005,.003);

 child(head,finish());
 // 杏眼、虹膜与睫毛共享眼睑的枢轴，眨眼时不会把眼睛挤进脸里。
 for(const s of [-1,1]){
 const lens=(x,y,z=0)=>[s*x,y,faceZ(x,y-.046)+.006+z];
 const rim=(u,v,z=0)=>lens(.083+.046*u,.004*u+v*sqrt(Math.max(.0001,1-u*u))*(v<0?.029:.037),z);
 skinGrid(20,5,(a,b)=>rim(a*2-1,b*2-1),(a,b)=>blend(0xfff7ea,0xcfacc2,b**3*.69));
 const iris=[0x2cafa9,0xe57637,0x738ab1,0xd05365][i];
 const disc=(x,y,rx,ry,z,c)=>skinGrid(28,6,(u,t)=>lens(x+rx*sin(u*tau)*t,y+ry*cos(u*tau)*t,z),c);
 disc(.081,.003,.029,.033,.002,(a,t)=>blend(0x2a1c2c,iris,(.7-.6*cos(a*tau)*t)*(1-t**12)));
 disc(.081,.009,.015,.024,.004,0x211829);
 disc(.081-.012*s,.018,.0085,.0085,.006,0xfffdf4);
 disc(.081+.014*s,-.011,.004,.004,.006,ivory);
 cord(t=>rim(t*2-1,1,.008),t=>.002+.0045*sin(2.44*t),0x281526,16);
 cord(t=>rim(t*.82+.18,-1,.004),.0017,0x502639,9);
 if(maid)tri(rim(.65,1,.01),rim(.99,1,.009),lens(.146,.024,.014),0x27162a);
 }
 const eyes=child(head,finish(),0,-.046,0);
 // 沿头部切线梳出成束的刘海与侧发，在发脊和弯折处绘制反光。
 const hairTint=(u,v)=>blend(hair,glint,.035+.29*bellCurve(v-.48,.088)+.075*cos(PI*u));
 skinGrid(48,20,(u,t)=>{
 const a=u*tau,b=mix1(-1.43+1.99*Math.max(0,cos(a))**2,1.564,t);
 return [.235*sin(a)*cos(b),.041+.23*sin(b),.224*cos(a)*cos(b)-.026];
 },(u,t)=>hairTint(u*40,t*.72),true);
 for(let k=-6;k<=6;k++){
 const a=k*.219,fall=.033+.031*cos(k*2.17+i*.61)-.123*(k/6)**4;
 skinGrid(7,14,(u,t)=>{
 const b=a+.196*(u*2-1)*(1-.968*t**3)+.19*sin(t*3.5+i*.86)+.12*t;
 const h=mix1(1.47,fall/.236,t)+.079*sin(t*PI);
 const r=1+.043*sin(u*PI)+.016*cos(3*k);
 return [.227*r*sin(b)*cos(h),.032+.236*sin(h),.221*r*cos(b)*cos(h)-.007];
 },(u,v)=>hairTint(u,v+.03*sin(3*k+u)));
 }
 for(const s of [-1,1]){
 for(let j=0;j<3;j++){
 const l=(maid?.31:.167)+j*.023;
 skinGrid(7,13,(u,t)=>{
 const a=1.013+.24*j+.21*(u*2-1)*(1-t**4)+.055*sin(6*t+j);
 const d=.227+.008*sin(u*PI)+.018*sin(PI*t)-.037*cos(t*3.35)**6;
 return [s*sin(a)*d,.161-(l+.121)*t,.224*cos(a)+.036*t+.014*sin(t*PI)];
 },(u,t)=>hairTint(u,t+.27));
 }
 if(maid){
 for(let k=0;k<4;k++){
 const L=(i===0?.72:.48)+.035*cos(k*3);
 cord(t=>[s*(.045+k*.044+.022*sin(t*6+k)),.12-t*L,-.151-.088*t+.026*sin(t*5+k)],
 t=>(.068+.008*sin(7*t))*(1-.968*t**5),(t,u)=>hairTint(u,t+.21),16,9);
 }
 }
 }
 if(i===0||i===3){
 for(const s of i===0?[0]:[-1,1]){
 const x=s*.202,Y=s?.183:.277;
 soft(hair,x,Y,-.109,.116,.117,.12);
 for(let k=-2;k<=2;k++){
 cord(t=>[x+k*.028+.014*sin(t*PI),Y+.107*sin(PI*t)-.013,-.104+.121*cos(PI*t)],.013,blend(hair,glint,.15),12);
 }
 }
 cord(t=>[-.234+.531*t,.18+.093*t,-.028],.007,brass);
 silkFlower(.188,.155,.141,.073,i===0?0x58bca6:0xe53768);
 silkFlower(.117,.182,.178,.038,0xffb457);
 for(let k=0;k<4;k++)jewel(brass,.19+k*.021,.219+.014*k,.112-k*.029,.012);
 }else if(i===1){
 lathe([[.146,.245,.234],[.174,.25,.243],[.224,.232,.222],[.287,.19,.17],[.308,.004,.004]],(u,t)=>t<.29?primary:dark);
 lathe([[.172,.256,.247],[.184,.254,.247]],brass,48,1);
 soft(hair,0,.309,-.026,.094,.092,.09);
 brooch(0,.178,.241);
 for(const s of [-1,1])cord(t=>[s*(.193+.077*t),.159-.544*t,-.113-.137*t],t=>.019+.015*t,primary,13);
 }else{
 lathe([[.191,.356,.336],[.214,.348,.325],[.274,.203,.198],[.352,.095,.087],[.365,.004,.004]],(u,t)=>blend(0x986039,0xffce7c,.49+.12*cos(20*tau*t)),64,42);
 for(let k=0;k<28;k++){
 const a=k*tau/28;
 cord(t=>[(.095+.254*t)*sin(a),.36-.187*t+.038*t*t,(.094+.239*t)*cos(a)],.003,0xfdd785,7,4);
 }
 for(const s of [-1,1]){
 cord(t=>[s*.083+.061*cos(tau*t),-.05+.061*sin(tau*t),.208-s*.018*cos(tau*t)],.004,0x593a2b,32);
 cord(t=>[s*(.143+.052*t),-.046+.022*t,.191-.172*t],.0045,brass,6);
 cord(t=>[s*.074*t,-.107-.012*t-.013*t*t,.198-.018*t],t=>.014-.012*t,0xf8e5d4,12);
 }
 cord(t=>[-.022+t*.044,-.054+.01*sin(t*PI),.224],.004,0x653d27);
 for(let j=-3;j<=3;j++)cord(t=>[j*.011-.01*sin(t*3),-.168-.12*t+.004*j*j,.156-.021*t],t=>.021*(1-.98*t**3),0xe6d7bc,10);
 }
 child(head,finish());
 for(let j=0;j<(maid?3:1);j++){
 const x=j*.016,l=maid?.163-.028*j:.054;
 cord(t=>[x,-t*l,0],.0024,brass,5,4);
 for(let k=1;k<=3;k++)jewel(k===3?gem:brass,x,-k*l/3,0,.007,k===3?.019:.007,.007);
 }
 const charm=child(head,finish(),.21,maid?.133:-.072,maid?.15:.033);
 dressMesh(root);
 people.push({root,head,arms,eyes,i,charm,height,sash});active(root,i,()=>meet(i));block(i,-.85,.56,.34,.34);
}


for(let i=0;i<4;i++)resident(i);
// 三枚编钟、制灯架、茶罐与花畦。
for(let s of [-1,1]){
 part(post,wood,s*1.19,1,0,.079,2,.079);
 part(post,stone,s*1.19,.095,0,.183,.17,.183);
 for(const y of [.193,.252,1.64,1.76])part(post,gold,s*1.19,y,0,.089,.03,.089);
 line(wood,[s*1.19,1.52,0],[s*.81,1.92,0],.082,cube);
 part(round,gold,s*1.19,2.115,0,.058,.119,.058);
 }
 for(let k=-4;k<=4;k++)box(0x3f7971,.24*k,1.948,.114,.20,.13,.019);
box(wood,0,1.94,0,2.86,.18,.21);box(gold,0,2.04,0,2.95,.037,.25);
place(0,mesh(finish()),1.24,0);
for(let j=0;j<3;j++){
 const h=.57-j*.105;
 line(gold,[0,0,0],[0,-.25,0],.023);
 part(silk,[0x4e9d91,0xd59d4d,0xb34e36][j],0,-.25-h/2,0,.256,h,.25);
 part(pole,gold,0,-.25-h,0,.275,.052,.273);
 for(let k=0;k<12;k++){
 const a=k*PI/6;
 for(let n=0;n<3;n++){
 const r=.177+n*.024;
 jewel(0xe9b858,r*sin(a),-.25-h*(.27+.19*n),r*cos(a),.016);
 }
 }
 for(let k=0;k<2;k++)part(post,k?gold:ink,0,-.25-h*(k?.81:.76),0,k?.238:.232,.016,k?.238:.232);
 soft(wood,0,-.31-h,0,.053,.086,.053);
 const o=place(0,mesh(finish()),.51+j*.73,0,2.15);
 bells.push(o);active(o,0,()=>strike(j));
}
block(0,1.24,0,1.32,.27);
for(let i of [1,2]){
 box(wood,0,.66,0,2.28,.12,.85);
 for(let s of [-1,1])for(let t of [-1,1])box(wood,s*.97,.33,t*.33,.09,.66,.09);
 box(sites[i][5],0,.55,.432,2.19,.31,.021);
 box(gold,0,.43,.453,2.19,.024,.02);
 active(place(i,mesh(finish()),1.09,.25),i,()=>meet(i));block(i,1.09,.25,1.27,.53);
 for(let j=0;j<3;j++){
 if(i===2){
 part(pole,[0xf5ddbe,0x479981,0x995049][j],0,.16,0,.182,.32,.18);
 part(pole,wood,0,.344,0,.166,.05,.166);soft(gold,0,.392,0,.042,.028,.042);
 }
 const o=place(i,mesh(i===1?(j===1?paleLamp:lampGeo):finish()),.43+j*.66,.25,1.03);
 if(i===1)o.scale.setScalar(.83);
 active(o,i,()=>meet(i));
 }
}
for(let j=0;j<3;j++){
 part(pole,0xb36238,0,.219,0,.345,.418,.345);part(pole,0xe79761,0,.43,0,.355,.08,.355);
 part(pole,0x533b2a,0,.477,0,.303,.023,.303);
 const x=.25+j*.82;
 active(place(3,mesh(finish()),x,.51),3,()=>garden(j));
 line(0x498143,[0,0,0],[0,.9,0],.028);
 for(let k=0;k<6;k++){
 const a=k*tau/6;
 soft(0x639542,.117*cos(a),.19+.082*k,.117*sin(a),.164,.039,.084,-a);
 soft([0xff8f9c,0xffdfa2,0xb59cec][j],.142*cos(a),.92+.142*sin(a),0,.112,.113,.066);
 }
 soft(0xf7b24b,0,.921,.061,.097,.097,.053);
 const f=place(3,mesh(finish()),x,.51,.777);gardenFlowers.push(f);active(f,3,()=>garden(j));
}
block(3,1.06,.51,1.26,.45);
// 橘猫随行。脚爪、尾巴与身体分开动画。
const cat=new T.Group();scene.add(cat);cat.position.set(.69,.34,6.08);
// 橘子：由相连控制环塑出体态，背纹按曲面坐标着色，头、耳朵、尾巴分开活动。
const catHead=new T.Group(),ears=[],paws=[];
cat.add(catHead);catHead.position.set(0,.425,.238);
{
 const cream=0xffedcf,fur=0xf9a04a,ginger=0xbf5427;
 skinGrid(44,42,(u,t)=>{
 const [z,r,y,h]=profile([[-.332,.001,.001,.233],[-.26,.14,.142,.22],[-.129,.183,.179,.229],[.012,.165,.16,.226],[.164,.16,.178,.242],[.249,.114,.153,.27],[.301,.002,.003,.291]],t);
 return [r*sin(u*tau),h+y*cos(u*tau),z];
 },(u,t)=>{
 const q=Math.min(u,1-u),stripe=sin(t*42+.68*cos(13*u));
 const coat=blend(fur,ginger,clamp((stripe-.18)*2,0,1)*clamp(1.14-q*3.7,0,1));
 return blend(coat,cream,clamp((q-.303)*13,0,1)+clamp((t-.62)*5,0,1));
 },true);
 soft(cream,0,.238,.233,.126,.126,.091);
 cord(t=>[.168*sin(t*tau),.31-.018*cos(t*tau),.202+.146*cos(t*tau)],.022,0xbf3630,36,9);
 for(const s of [-1,1])cord(t=>[.17*sin(t*tau),.309-.018*cos(t*tau)+s*.016,.202+.146*cos(t*tau)],.004,0xfcc377,36,5);
 cord(t=>[.018*sin(t*tau),.272+.022*cos(t*tau),.354],.005,0xce8535,16);
 soft(0xffb338,0,.224,.365,.049,.049,.049);
 jewel(0xffec9c,-.014,.243,.407,.012,.009,.008);
 part(post,0x91411a,0,.218,.365,.05,.007,.05);
 jewel(0x6e361c,0,.203,.41,.013);
 child(cat,finish());
 const skull=[[-.168,.001,.001,.035],[-.143,.108,.102,.032],[-.104,.185,.151,.014],[-.043,.222,.182,.004],[.023,.213,.187,.001],[.108,.185,.157,-.006],[.165,.13,.12,-.013],[.195,.058,.061,-.021],[.202,.001,.001,-.02]];
 lathe(skull,(u,t)=>{
 const q=Math.min(u,1-u),mask=bellCurve(q,.041)*.213;
 const tabby=bellCurve(q-.065,.017)*bellCurve(t-.664,.12)+bellCurve(q,.023)*bellCurve(t-.688,.097);
 const sides=bellCurve(q-.197,.053)*(.98*bellCurve(t-.418,.019)+.97*bellCurve(t-.347,.02));
 return blend(blend(fur,ginger,Math.min(1,(tabby+sides)*1.8)),cream,(.343+mask-t)*18);
 },96,54);
 for(const s of [-1,1]){
 soft(cream,s*.043,-.061,.174,.064,.046,.031);
 soft(0xfe9172,s*.131,-.048,.15,.027,.012,.009);
 cord(t=>[s*(.052+.052*t),.079+.006*sin(t*PI),.164-.024*t],t=>.003+.006*sin(t*PI),cream,7);
 cord(t=>[s*.048*t,-.062-.016*sin(t*PI),.206-.002*t],.0028,0x813c2e,10);
 for(let k=-1;k<=1;k++){
 const p=t=>[s*(.085+.19*t),-.056+k*.013+t*(k*.04+.019)-.03*t*t,.195-.054*t*t];
 cord(p,t=>.0026-.0024*t,0xfff1d4,9,4);
 jewel(0xaf6839,s*(.061+.006*k),-.055+.01*k,.204,.0022);
 }
 // 颊毛沿着面部外轮廓分层。
 for(let k=0;k<4;k++){
 cord(t=>[s*(.17+.061*t-.009*k),-.022-.018*k+.006*t-.016*t*t,.044+.021*k-.044*t],t=>.026*(1-.99*t),k>1?cream:fur,6);
 }
 }
 soft(0x743929,0,-.045,.209,.021,.014,.012);
 soft(0xf79a89,0,-.041,.217,.015,.009,.006);
 cord(t=>[0,-.049-t*.013,.21],.0025,0x75342a,4);
 child(catHead,finish());
 for(const s of [-1,1]){
 skinGrid(24,14,(u,t)=>{
 const r=.099*(1-.968*t**1.35),a=tau*u;
 return [s*.055*t+r*sin(a),.161*t,.67*r*cos(a)-.02*t];
 },(u,t)=>blend(fur,ginger,t*.48),true);
 skinGrid(10,10,(u,t)=>[s*(.009+.034*t)+(.064-.062*t)*(u*2-1),.025+.109*t,.061-.047*t-.015*(u*2-1)**2*(1-t)],(u,t)=>blend(0xe97a6b,0xffc2a6,t));
 for(let k=0;k<4;k++)cord(t=>[s*(.019*k-.027)+s*.018*t,t*(.044+.022*sin(k)),.062+.008*t],t=>.012*(1-.985*t),cream,5,4);
 ears.push(child(catHead,finish(),s*.129,.101,-.003));
 }
 for(const s of [-1,1])for(const t of [-1,1]){
 soft(fur,0,.067,-.009,.065,.109,.072);
 soft(cream,0,-.017,.014,.066,.051,.076);
 for(let k=-1;k<=1;k++)soft(cream,.03*k,-.032,.071-.01*abs(k),.027,.028,.032);
 paws.push(child(cat,finish(),s*.107,.074,t*.182));
 }
}
for(const s of [-1,1]){
 const x=s*.086;
 soft(0x632c22,x,0,.169,.049,.054,.025);
 soft(0x349581,x,-.003,.177,.046,.048,.023);
 soft(0x132637,x,.003,.181,.038,.044,.023);
 soft(0xfff9ed,x-.015,.019,.204,.012,.012,.004);
 soft(0xc3ffee,x+.017,-.013,.204,.005,.005,.002);
 soft(0xffdf8b,x,-.035,.194,.011,.005,.003);
}
const catGaze=child(catHead,finish(),0,.006,0);
for(const s of [-1,1])cord(t=>[s*(.042+.089*t),.004+.023*sin(PI*t),.194-.038*t],.0056,0x523127,12);
const sleepy=child(catHead,finish());
const curl=t=>[.109*sin(4.2*t),t*.398+.071*sin(PI*t),-.263*sin(2.85*t)];
cord(curl,t=>.064-.016*t+.009*sin(t*PI),t=>t>.82?0xffedc6:sin(27*t)>.39?0xbe5b2d:0xf6973b,50,12);
soft(0xffedc6,...curl(1),.051,.051,.051);
const tail=child(cat,finish(),0,.229,-.228);
dressMesh(cat);
function kittenMotion(){
 const t=clock-petAt,pet=clamp(Math.min(t*5,(1.9-t)*2),0,1);
 const tracking=mode==='fetch'&&wandMode;
 const nod=tracking?clamp((wand.position.y-cat.position.y-.42)*-.55,-.46,.13):mode==='fetch'&&stage==='idle'?-.51:-.06;
 catHead.rotation.x=nod+.069*sin(clock*2.51)-.21*pet;
 catHead.rotation.z=.044*sin(clock*1.8)+.28*pet+.145*(speaking===4?1:0);
 catHead.rotation.y=.09*sin(clock*1.51);
 catHead.position.y=.425+.006*sin(clock*3.1);
 catGaze.scale.y=clamp((1-sin(clock*1.61)) *65,.05,1)*(1-pet);
 sleepy.visible=catGaze.scale.y<.27;catGaze.visible=!sleepy.visible;
 ears.forEach((e,k)=>e.rotation.z=(k?1:-1)*(-.08-.27*pet-.21*Math.max(0,sin(clock*2.14+k))**19));
 tail.rotation.z=.56*sin(clock*2.71)+.19*sin(clock*5.53);
 tail.rotation.x=.18*cos(clock*2.33)-.14;
 for(let k=0;k<4;k++){
 const p=paws[k],stride=p.position.z-(k%2?.182:-.182);
 p.position.y=.074+abs(stride)*.34;p.rotation.x=-stride*2;
 }
}


let following=false,petAt=-10;
active(cat,4,()=>dialog('池边 · 橘子',following?'它蹭了蹭你的手，尾巴弯成一个小钩。':'小猫歪着头，等你伸手。',[
 ['摸摸头',()=>{petAt=clock;chime();dismiss();hint('呼噜，呼噜……')}],
 [following?'留在这里':'一起散步',()=>{following=!following;dismiss();hint(following?'橘子会跟着你游园':'橘子在这里等你')}],['玩绣球',()=>startPlay('fetch')]
]));

// 游园图与四枚印记。进度独立于用户原有造景存档。
const atlas=$('#atlas'),talk=$('#talk'),near=$('#near');
const busy=()=>coverOn||curtain||!!menuPage||!atlas.hidden||!talk.hidden;
const book={marks:[],growth:[0,0,0],winds:[]};
try{
 const data=JSON.parse(localStorage.getItem('yunxi.visits.v1'));
 if(data&&Array.isArray(data.marks)&&data.growth?.length===3)Object.assign(book,data);
}catch{}
function keep(){
 try{localStorage.setItem('yunxi.visits.v1',JSON.stringify(book))}catch{hint('本次游园进度仅保留到离开页面')}
}
// 对话只借用相机，不改漫游位置和玩家视角。听钟、种花等需要观察场景时立即退出特写。
let speaking=-1;
function endPortrait(){
 $('#newMark')?.remove();
 if(speaking>=0)dirty=true;
 speaking=-1;document.body.classList.remove('portraitTalk');
}
function framePortrait(name){
 flyIn=0;
 endPortrait();
 const who=['清音 · 守钟人','阿照 · 制灯人','苏禾 · 调一盏茶','小棠 · 花圃主人','池边 · 橘子'].indexOf(name);
 if(who<0)return;
 speaking=who;dirty=true;document.body.classList.add('portraitTalk');
}
function portraitView(){
 const i=speaking,pet=i===4,actor=pet?cat:people[i].root;
 const wide=camera.aspect>=1.32,s=actor.scale.x;
 const angle=actor.rotation.y+(pet?.08:.106);
 const range=pet?1.44:1.94*s;
 const h=actor.position.y+(pet?.431:people[i].height*s);
 camera.fov=pet?(wide?40:Math.max(48,24/camera.aspect)):(wide?36:Math.max(46,24/camera.aspect));camera.fov=Math.min(76,camera.fov);
 camera.updateProjectionMatrix();
 camera.position.set(actor.position.x+range*sin(angle),h+(pet?.16:.032),actor.position.z+range*cos(angle));
 camera.lookAt(actor.position.x,h-(pet?.028:.18*s),actor.position.z);
 camera.projectionMatrix.elements[8]=wide?.47:0;
 camera.projectionMatrix.elements[9]=wide?0:-.17;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.updateMatrixWorld();
}


let session=0,waiting=null,nearIndex=-1;
function freeze(){
 flyIn=0;
 dest=[];keys={};joy.onpointerup();document.body.classList.add('busy');near.hidden=true;hint('',0);
}
function dismiss(){
 endPortrait();
 session++;talk.hidden=atlas.hidden=true;document.body.classList.remove('busy');waiting=null;
}
function dialog(name,message,actions){
 framePortrait(name);
 freeze();atlas.hidden=true;talk.hidden=false;talk.querySelector('h3').textContent=name;
 talk.querySelector('p').textContent=message;const row=$('#choices');row.replaceChildren();
 for(const [text,cb] of actions){
 const b=document.createElement('button');b.textContent=text;b.onclick=cb;row.append(b);
 }
}
function travel(i){
 closePage();
 dismiss();switchMode('walk');
 eye.copy(i===4?V(0,0,8.7):loc(i,.28,6.14,0));yaw=sites[i][4];pitch=-.128;
 if(following)cat.position.copy(eye).addScaledVector(V(cos(yaw),0,-sin(yaw)),1.2);
 dirty=true;view();hint(i===4?'桥头的小猫在等你':sites[i][0]+' · 点人物或物件试试');
}
function openAtlas(){
 flyIn=0;
 endPortrait();
 freeze();atlas.hidden=false;talk.hidden=true;
 $('#progress').textContent='点地名前往 · 印记 '+book.marks.length+'/4 · 风铃 '+book.winds.length+'/4';
 $('#festival').hidden=book.marks.length!==4;document.querySelectorAll('.bellMark').forEach((b,i)=>b.style.color=book.winds.includes(i)?'#b5492b':'#51655d');
 $('#pin').style.left=(50+(mode==='walk'?eye.x:0)*1.09)+'%';
 $('#pin').style.top=(50+(mode==='walk'?eye.z:8.7)*1.28)+'%';
 [...$('#chart').querySelectorAll('button')].forEach((b,i)=>{
 b.classList.toggle('completed',book.marks.includes(i));
 b.querySelector('em').textContent=book.marks.includes(i)?'已盖印 · 再玩':sites[i][1];
 });
}
sites.forEach(([title,,x,z],i)=>{
 const b=document.createElement('button');b.textContent=title;b.append(document.createElement('em'));
 b.style.left=50+x*1.09+'%';b.style.top=50+z*1.28+'%';b.onclick=()=>travel(i);$('#chart').append(b);
});
$('#atlasBtn').onclick=$('#guide').onclick=openAtlas;$('#fold').onclick=$('#dismiss').onclick=dismiss;
function reward(i,text){
 const first=!book.marks.includes(i);if(first){book.marks.push(i);keep()}updateRoute();
 const actions=[['继续游园',dismiss],['游园图',openAtlas]];
 if(first&&book.marks.length<4){const n=nextYard();actions.unshift(['去'+sites[n][0],()=>travel(n)])}
 if(book.marks.length===4)actions.unshift(['共赏飞灯',festival]);
 dialog(sites[i][0]+' · 已盖印 '+book.marks.length+'/4',text,actions);
 const mark=document.createElement('div');mark.id='newMark';mark.innerHTML=sealArt(i,true);talk.prepend(mark);if(first)chime();
}
function launch(p,warm){
 if(skyLamps.length>=52)scene.remove(skyLamps.shift());
 const o=mesh(warm?paleLamp:lampGeo);o.castShadow=false;
 o.position.copy(p);o.userData.start=clock;o.userData.phase=rand()*tau;o.scale.setScalar(.89);
 halo(o,0,.51,0,1.7);skyLamps.push(o);
}
function festival(){
 closePage();
 dismiss();switchMode('view');orbit=.39;
 if(!night)$('#time').click();if(raining)$('#weather').click();
 for(let i=0;i<42;i++)launch(V(between(-10,8),between(.28,5.8),between(-9,3)),i%2);
 startShow();
}
$('#festival').onclick=festival;
const pitchNames=['青钟','金钟','赤钟'],teaNames=['桂花','青梅','红枣'],flora=['海棠','金盏','紫菀'];
let tune=[],played=[],recipe=[],mix=[],colorChoice=0;
function playBell(k){
 if(!playing&&!audio)$('#sound').click();
 if(playing)ring(k*2);bells[k].userData.born=clock;
}
function hear(){
 const run=++session;played=[];if(!playing&&!audio)$('#sound').click();
 dialog('清音 · 听竹院','听一听钟声，记住亮起的顺序。',pitchNames.map(s=>[s,null]));
 const keys=[...document.querySelectorAll('#choices button')];
 keys.forEach(b=>b.disabled=true);
 tune.forEach((key,j)=>setTimeout(()=>{
 if(session!==run)return;
 playBell(key);keys[key].classList.add('lit');
 setTimeout(()=>keys[key].classList.remove('lit'),490);
 },360+j*800));
 setTimeout(()=>{if(session===run)bellTurn()},tune.length*800+310);
}
function bellTurn(){
 dialog('清音 · 轮到你了',played.length?'已敲响 '+played.map(k=>pitchNames[k]).join('、'):'照刚才的顺序敲钟。',[
 ...pitchNames.map((s,i)=>[s,()=>strike(i)]),['再听',hear]]);
}
function strike(k){
 playBell(k);
 if(talk.hidden){hint('和清音说话，试试合奏');return}
 if(k!==tune[played.length]){
 dialog('清音','这一声不一样。慢慢来，我们再听一遍。',[['重听',hear],['自己试试',()=>{played=[];bellTurn()}]]);return;
 }
 played.push(k);
 if(played.length===tune.length)reward(0,'最后一声落在了竹梢上。下次来，我们换一支曲子。');
 else bellTurn();
}
function plantStep(j){
 if(book.growth[j]===3)book.growth[j]=0;
 else book.growth[j]++;
 keep();chime();
 if(book.growth[j]===3){
 book.flower=flora[j];keep();sprinkle(gardenFlowers[j].position);reward(3,flora[j]+'开了。花会留在圃里，随时可以回来照料另外两盆。');
 }else garden(j);
}
function garden(j){
 const stage=book.growth[j];
 dialog('小棠 · '+flora[j],['土松好了，给它一粒种子吧。','种子醒了，浇一点水。','嫩芽探头了，还差一点阳光。','这盆花已经盛开了。'][stage],[
 [['播种','浇水','拨开枝叶','重新栽种'][stage],()=>plantStep(j)],['换一盆',()=>meet(3)],...(stage===3?[['去陶花坊',()=>{dismiss();openPot()}]]:[])]);
}
function tea(){
 dialog('苏禾 · 调一盏茶','客人想喝 '+recipe.map(k=>teaNames[k]).join('、')+' 茶。已放入 '+(mix.map(k=>teaNames[k]).join('、')||'清水')+'。',[
 ...teaNames.map((n,k)=>[n,()=>{
 mix.push(k);chime();
 if(mix.length<2){tea();return}
 if([...recipe].sort().join()===mix.sort().join())reward(2,'正是这个味道，茶汤已经分给了等候的客人。');
 else dialog('苏禾','味道稍有不同。换一盏清水试试？',[['再调一次',()=>{mix=[];tea()}]]);
 }])]);
}
function meet(i){
 session++;
 if(i===0){
 tune=Array.from({length:book.marks.includes(0)?5:3},()=>Math.floor(rand()*3));
 dialog('清音 · 守钟人','风吹过来的时候，我会敲一串钟。你能接上这 '+tune.length+' 声吗？',[['听钟',hear],['自由敲钟',()=>{dismiss();hint('点钟架上的三枚钟')}]]);return;
 }
 if(i===1){
 dialog('阿照 · 制灯人','我已经糊好了灯面。你想用哪种颜色写下心愿？',[['朱砂',()=>wish(0)],['蜜金',()=>wish(1)]]);return;
 }
 if(i===2){
 const j=Math.floor(rand()*3);recipe=[j,(j+1+Math.floor(rand()*2))%3];mix=[];tea();return;
 }
 if(i===3)dialog('小棠 · 花圃主人','选一盆喜欢的花，一起把它养大吧。',flora.map((s,j)=>[s+(book.growth[j]===3?' ✓':''),()=>garden(j)]));
}
function wish(c){
 colorChoice=c;
 dialog('阿照 · '+(c?'蜜金灯':'朱砂灯'),'选一句祝愿，再把灯送上夜空。',['平安','欢喜','自在'].map((s,j)=>[s,()=>{
 book.wish=s;keep();if(!night)$('#time').click();
 for(let n=0;n<5;n++)launch(loc(1,(n-2)*.92,-.96,1.12+rand()),colorChoice);
 reward(1,'愿你'+s+'。飞灯已经升起，抬头看看吧。');
 }]));
}
near.onclick=()=>{if(nearIndex===9)openDesk();else if(nearIndex>=5)windSong(nearIndex-5);else if(nearIndex===4)cat.userData.act();else if(nearIndex>=0)meet(nearIndex)};
function touchWorld(){
 const hit=ray.intersectObjects(objects,true).find(h=>h.distance<8);
 if(!hit)return false;
 let o=hit.object;
 while(o&&!o.userData.act)o=o.parent;
 if(!o)return false;
 o.userData.act();return true;
}
let shadowX=0,shadowZ=0;
function worldStep(dt){
 const x=mode==='walk'||mode==='seat'?eye.x:0,z=mode==='walk'||mode==='seat'?eye.z:0;
 if(hypot(x-shadowX,z-shadowZ)>6){
 shadowX=x;shadowZ=z;sun.position.set(x+9,15,z-8);sun.target.position.set(x,0,z);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;
 }
 let distance=6.85;nearIndex=-1;
 for(const actor of people){
 const {root,head,arms,eyes,i}=actor;
 const dx=x-root.position.x,dz=z-root.position.z,d=hypot(dx,dz);
 if(d<distance){nearIndex=i;distance=d}
 if(d>7)actor.greeted=false;
 if(d>18)continue;
 if(d<6&&!actor.greeted){actor.greeted=true;actor.greeting=clock}
 const a=speaking===i?.1:Math.atan2(dx,dz)-root.rotation.y;
 head.rotation.y=clamp(Math.atan2(sin(a),cos(a)),-.7,.7);
 head.rotation.z=.036*sin(clock*1.72+i);head.position.y=actor.height+.012*sin(clock*2);
 eyes.scale.y=clamp((1.-sin(clock*1.77+i))*96,.038,1);
 const t=clock-(actor.greeting??-9),wave=speaking===i?0:clamp(Math.min(t*3,(2.65-t)*2),0,1);
 head.rotation.x=.032*sin(clock*1.25+i)+.12*wave*sin(t*3.);
 arms[0].rotation.z=-.417+wave*(-1.61+.31*sin(t*7))+.032*sin(clock*1.6+i);
 arms[1].rotation.x=-.19+.095*sin(clock*2.1);
 actor.charm.rotation.z=.085*sin(clock*2.21+i)+.09*head.rotation.z;
 actor.sash.rotation.z=.039*sin(clock*1.82+i);actor.sash.rotation.x=-.075-.046*cos(clock*1.68+i);
 arms[0].rotation.x=-.26-.32*wave;
 arms[0].rotation.z+=.075*wave*sin(clock*10);
 }
 gardenFlowers.forEach((f,i)=>{
 const target=[.001,.08,.41,1][book.growth[i]]||.001;
 f.scale.setScalar(f.scale.x+(target-f.scale.x)*Math.min(1,dt*4));f.rotation.z=.055*sin(clock*1.6+i);
 });
 for(const b of bells){const age=clock-(b.userData.born??-99);b.rotation.x=.53*sin(age*11)*Math.exp(-age*2)}
 winds.forEach((bell,i)=>{
 const p=bell.position,d=hypot(x-p.x,z-p.z);
 if(d<distance&&d<5.6){nearIndex=5+i;distance=d}
 const age=clock-(bell.userData.rank??-90);
 bell.rotation.z=.064*sin(clock*1.8+i)+.48*sin(age*7)*Math.exp(-age*.93);
 });
 const dx=x-cat.position.x,dz=z-cat.position.z,d=hypot(dx,dz);
 if(d<distance&&d<3.48)nearIndex=4;
 const walk=!busy()&&following&&mode==='walk'&&d>1.42;
 if(walk){
 const a=dt*clamp(d*1.66,1,6.5)/d;
 cat.position.x+=dx*a;cat.position.z+=dz*a;
 }
 cat.position.y=ground(cat.position.x,cat.position.z)+.021+Math.max(0,1-(clock-petAt)*1.42)*.22*abs(sin((clock-petAt)*5));
 if(speaking!==4)cat.rotation.y=mode==='view'?orbit+.25*sin(clock):Math.atan2(dx,dz);tail.rotation.z=.65*sin(clock*3);
 paws.forEach((p,i)=>p.position.z=(i%2?.182:-.182)+(walk?.092*sin(clock*16+(i%3?PI:0)):0));
 if(hypot(x-5.85,z-10.6)<3.35&&hypot(x-5.85,z-10.6)<distance&&nearIndex!==4)nearIndex=9;
 near.hidden=mode!=='walk'||busy()||nearIndex<0||musicOpen;
 if(!near.hidden){
 const label=nearIndex===9?'书案 · 听景':nearIndex>=5?windNames[nearIndex-5]+' · 摇铃':nearIndex===4?'逗逗橘子':sites[nearIndex][1];
 if(near.textContent!==label)near.textContent=label;
 }
 for(let j=skyLamps.length-1;j>=0;j--){
 const o=skyLamps[j],age=clock-o.userData.start;o.position.y+=dt*(.38+.09*cos(o.userData.phase));o.position.x+=dt*.27*sin(age+o.userData.phase);o.rotation.y=clock*.3;
 if(age>32){scene.remove(o);skyLamps.splice(j,1)}
 }
}
// 外环四个折角各藏一枚风铃，铃声短句可以拼成完整旋律。
const winds=[],windNames=['流萤','松雪','晴岚','落霞'];
const themes=[[0,2,3,4],[4,2,3,1],[0,1,3,2],[4,3,1,0]];
let songTimer;
function windSong(i){
 if(!playing&&!audio)$('#sound').click();
 winds[i].userData.rank=clock;
 const fresh=!book.winds.includes(i);
 if(fresh){book.winds.push(i);keep()}
 const full=book.winds.length===4;
 hint(windNames[i]+(full?' · 四季合鸣':' · 风铃 '+book.winds.length+'/4'));
 clearInterval(songTimer);
 const song=full?themes.flat():themes[i];
 let n=0;
 function next(){
 if(!playing||document.hidden||n>=song.length){clearInterval(songTimer);return}
 ring(song[n++]);
 }
 next();songTimer=setInterval(next,490);
}
for(const s of [-1,1])for(const t of [-1,1]){
 const i=winds.length,x=s*21.6,z=t*19.36,a=Math.atan2(-x,-z);
 for(const j of [-1,1]){
 part(pole,wood,j*1.41,1.53,0,.118,3.05,.118);
 part(pole,stone,j*1.41,.25,0,.242,.51,.242);
 for(const y of [.57,2.55,2.88])part(pole,gold,j*1.41,y,0,.136,.082,.136);
 }
 box(wood,0,2.83,0,3.9,.24,.29);box(ink,0,3.02,0,4.26,.21,.67);
 for(let j=-10;j<=10;j++)box(0x49616a,j*.21,3.16,0,.083,.086,.74);
 const arch=mesh(finish());arch.position.set(x,.28,z);arch.rotation.y=a;
 line(wood,[0,0,0],[0,-.92,0],.016);
 part(silk,sites[i][5],0,-.45,0,.34,.45,.34);
 part(pole,gold,0,-.67,0,.36,.071,.36);
 soft(gold,0,-.739,0,.08,.08,.08);
 box(0xffdfaf,0,-1.21,0,.18,.59,.025);
 box(sites[i][5],0,-1.26,.014,.076,.19,.008);
 const bell=mesh(finish());bell.position.set(x,2.99,z);bell.rotation.y=a;
 winds.push(bell);active(bell,5+i,()=>windSong(i));active(arch,5+i,()=>windSong(i));
 halo(bell,0,-.81,0,1.86);
 for(let j=0;j<8;j++){
 const o=mesh(prop(j%3===0?'远春樱':'绣球'));if(j%3===0)canopy(o,'远春樱');
 const side=j%2?1:-1,dist=3.7+(j%3)*.72;
 o.position.set(x+s*(1.6+side*dist),.29,z+t*(1.8-side*dist));o.scale.setScalar(j%3?1.32:1.05);
 }
 const dot=document.createElement('i');dot.className='bellMark';dot.textContent='♬';
 dot.style.left=50+s*22+'%';dot.style.top=50+t*24+'%';$('#chart').append(dot);
}
const outskirts=scene.children.slice(outerStart).filter(o=>o.position.length()>13&&o!==cat);
// 池畔小游
// 两种游戏共享独立的镜头、返回路径和存档。退出时恢复漫游位置、朝向和猫的位置。
const minigame=()=>mode==='angle'||mode==='fetch';
let resumePlay,hooked=null,holding=false,stage='idle',elapsed=0,cast=V(),level=0,progress=0,breed=0;
const diary={pounces:0,counts:[0,0,0,0,0,0],records:[0,0,0,0,0,0],returns:0};
try{
 const s=JSON.parse(localStorage.getItem('yunxi.pool.v1'));
 if(s&&[s.counts,s.records].every(a=>Array.isArray(a)&&a.length===6&&a.every(Number.isFinite))&&Number.isInteger(s.returns))Object.assign(diary,s);
}catch{}
function rememberPlay(){try{localStorage.setItem('yunxi.pool.v1',JSON.stringify(diary))}catch{hint('浏览器无法保存，本次游玩仍可继续')}}
function playLabel(){
 $('#gameTitle').textContent=mode==='angle'?'锦鲤 '+diary.counts.filter(Boolean).length+' / 6':wandMode?'扑中 '+diary.pounces+' 次':'接球 '+diary.returns+' 次';
 $('#flipTime').textContent=night?'天明':'入夜';
}
const reel=$('#reel'),gauge=$('#meter'),album=$('#album');
function startPlay(m){
 dismiss();
 wandMode=false;wand.visible=false;cat.rotation.x=0;
 resumePlay={mode,eye:eye.clone(),cat:cat.position.clone(),pitch,yaw,hiddenUI};
 switchMode(m);$('#playBar').hidden=$('#playActions').hidden=false;
 $('#library').hidden=$('#retryCast').hidden=m==='fetch';$('#wandBtn').hidden=m!=='fetch';$('#wandBtn').textContent='逗猫棒';$('#flipTime').hidden=false;
 playLabel();resetPlay();
}
function clearCatch(){
 if(hooked){hooked.scale.setScalar(1);hooked.position.y=.028;hooked.rotation.x=hooked.rotation.z=0;hooked=null}
 bobber.visible=thread.visible=false;gauge.hidden=true;holding=false;
}
function resetPlay(){
 clearCatch();stage='idle';elapsed=0;lure=null;reel.disabled=false;ballToy.visible=false;
 $('#retryCast').hidden=true;
 if(mode==='angle'){
 reel.textContent='抛竿';hint('轻点水面选钓点 · 也可自动抛竿',9000);
 }else{
 playLabel();ballToy.visible=true;cat.position.copy(home);ballToy.position.copy(home).add(V(.38,.13,.2));
 reel.textContent='投出绣球';hint('轻点草地投球 · 也可以摸摸橘子',8500);
 }
}
function exitPlay(){
 clearCatch();ballToy.visible=wand.visible=false;wandMode=false;cat.rotation.x=0;album.hidden=$('#playBar').hidden=$('#playActions').hidden=true;
 const old=resumePlay;switchMode(old.mode);
 eye.copy(old.eye);cat.position.copy(old.cat);pitch=old.pitch;yaw=old.yaw;lure=null;
 if(old.hiddenUI)$('#hide').click();
 view();dirty=true;
}
$('#fishplay').onclick=()=>startPlay('angle');
$('#catplay').onclick=()=>startPlay('fetch');
$('#goBack').onclick=exitPlay;
$('#flipTime').onclick=()=>{
 $('#time').click();playLabel();
 if(mode==='angle')resetPlay();
};
$('#retryCast').onclick=resetPlay;
function openAlbum(){
 holding=false;album.hidden=false;
 album.querySelector('p').textContent='共相遇 '+diary.counts.reduce((a,b)=>a+b,0)+' 次 · 记录后放归池中';
 $('#entries').replaceChildren();
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 species.forEach(([name,base,mark,fin,where],i)=>{
 const entry=document.createElement('div'),known=diary.counts[i]>0;
 entry.classList.toggle('unknown',!known);
 entry.innerHTML='<svg viewBox="0 0 100 50"><path fill="'+hex(fin)+'" d="M33 22Q18 9 4 8L13 24 4 42Q21 40 33 28L55 26Q39 43 56 46L71 25 55 3Q40 3 56 23Z"/><path fill="'+hex(base)+'" d="M20 25Q60 -3 92 20Q100 25 92 30Q60 53 20 25"/><ellipse cx="73" cy="25" rx="8" ry="7" fill="'+hex(mark)+'"/><circle cx="84" cy="20" r="2" fill="#34413d"/><circle cx="84" cy="30" r="2" fill="#34413d"/>'+(i?'<path fill="'+hex(mark)+'" d="M44 19q20-13 13 9t-13-9"/>':'')+'</svg>';
 const label=document.createElement('span');label.textContent=known?name+' × '+diary.counts[i]:'未遇见';
 const info=document.createElement('small');info.textContent=known?'最长 '+diary.records[i]+' 厘米':where;
 entry.append(label,info);$('#entries').append(entry);
 });
}
function closeAlbum(){album.hidden=true}
$('#library').onclick=openAlbum;$('#albumClose').onclick=closeAlbum;
// 立体浮漂、鱼线和收线反馈。
part(pole,0xf4e9c9,0,.21,0,.018,.48,.018);
soft(0xe55c34,0,.097,0,.071,.112,.071);
part(pole,0xffce61,0,.376,0,.023,.13,.023);
const bobber=mesh(finish()),thread=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xfff9d9,transparent:true,opacity:.65}));
scene.add(thread);bobber.visible=thread.visible=false;bobber.castShadow=false;
const spots=[[4.4,1.48],[6,1.12],[2.43,.42]];
function castLine(p){
 if(stage!=='idle')return;
 if(p&&(!pond(p.x,p.z)||p.x<1.48||p.x>7.95||abs(p.z)>3.38)){
 hint('点石桥右边的池水试试');return;
 }
 if(!p){
 const available=night?[5,4,3]:[0,1,2];
 let slot=available.findIndex(i=>diary.counts[i]===0);
 if(slot<0)slot=Math.floor(rand()*3);
 p=V(spots[slot][0],0,spots[slot][1]);
 }
 const slot=p.x<3.3?2:p.x>5.22?1:0;
 breed=night?5-slot:slot;
 cast.copy(p);stage='cast';elapsed=0;holding=false;
 bobber.visible=thread.visible=true;reel.disabled=true;reel.textContent='等鱼儿靠近';
 $('#retryCast').hidden=false;hint(species[breed][4]+' · 静候上钩');
}
function finishFishing(){
 const size=Math.round(16+rand()*24+breed*2);
 const fresh=!diary.counts[breed];
 diary.counts[breed]++;diary.records[breed]=Math.max(size,diary.records[breed]);rememberPlay();playLabel();
 stage='show';elapsed=0;gauge.hidden=true;thread.visible=bobber.visible=holding=false;
 $('#retryCast').hidden=true;reel.textContent='放回池中';chime();ripple(hooked.position.x,hooked.position.z);
 hint((fresh&&diary.counts.every(Boolean)?'鱼谱已集齐 · ':fresh?'新朋友 · ':'')+species[breed][0]+'　'+size+' 厘米',60000);
}
function angleStep(dt){
 if(stage==='idle')return;
 const t=elapsed;
 if(stage==='show'){
 // 鱼身原点靠近头部，按含尾鳍的整体长度计算相机距离并把轮廓中心移回取景框。
 const length=Math.min(1.86,1.16+camera.aspect*.39);
 const distance=Math.max(1.77,.819*length/(camera.aspect*2*Math.tan(camera.fov*PI/360)*.77));
 const p=camera.getWorldDirection(V()).multiplyScalar(distance).add(camera.position);
 hooked.position.copy(p).addScaledVector(V(1,0,0).applyQuaternion(camera.quaternion),.118*length);
 hooked.position.y+=.046*sin(clock*2);
 hooked.rotation.set(0,PI*.54,.26*sin(clock*2.7));hooked.scale.setScalar(length);
 hooked.children[0].rotation.y=.44*sin(clock*5);return;
 }
 if(stage==='cast'){
 const k=Math.min(t/.64,1);
 bobber.position.lerpVectors(V(5.2,1.4,3.65),cast,k);bobber.position.y+=1.23*sin(PI*k);
 if(k===1){
 ripple(cast.x,cast.z);stage='wait';elapsed=0;chime();
 hooked=fish[breed];hooked.position.set(cast.x+.78,.03,cast.z-.72);
 }
 }else{
 const b=stage==='reel',u=b?progress:0;
 bobber.position.lerpVectors(cast,V(4.38,0,1.9),u);
 bobber.position.y=b?.025+.034*sin(15*t):.014*sin(t*4);
 bobber.rotation.z=.15*sin(t*(b?12:3));
 const r=b?.14:.14+.82*Math.max(0,1-t/1.9),a=t*2;
 hooked.position.set(bobber.position.x+r*sin(a),.033,bobber.position.z+r*cos(a));
 hooked.rotation.y=a+PI*.62;hooked.children[0].rotation.y=.58*sin(t*10);
 if(!b&&t>=1.9){
 stage='reel';elapsed=0;level=.16;progress=0;gauge.hidden=false;
 reel.disabled=false;reel.textContent='按住收线';chime();ripple(cast.x,cast.z);hint('按住右移，松开左移 · 留在绿色区',60000);
 }
 if(stage==='reel'){
 const middle=.5+.19*sin(elapsed*1.42);
 level=clamp(level+dt*(holding?.49:-.36),.023,.977);
 if(abs(level-middle)<.19)progress+=dt*.52;
 $('#zone').style.left=(middle-.19)*100+'%';$('#cursor').style.left=level*100+'%';
 $('#catchFill').style.width=clamp(progress,0,1)*100+'%';
 if(progress>=1){finishFishing();return}
 }
 }
 const end=V(5.55,2.96,3.85),a=bobber.position.clone().add(V(0,.39,0)),dir=end.clone().sub(a);
 thread.position.lerpVectors(a,end,.5);thread.scale.set(.006,dir.length(),.006);thread.quaternion.setFromUnitVectors(up,dir.normalize());
}
// 绣球沿抛物线飞行，橘子追到落点叼回，接球后解锁其余配色。
const home=V(0,.35,10.74),landing=V(),launchPoint=V();
const toys=[0xcf4936,0x488db3,0xc76591,0x399b72];
function toyShape(color){
 soft(color,0,0,0,.144,.144,.144);
 for(let k=0;k<4;k++){
 const a=k*PI/4;
 const pt=t=>[.144*sin(t)*cos(a),.144*cos(t),.144*sin(t)*sin(a)];
 cord(t=>pt(t*tau),.005,0xffda90,32);
 for(const side of [-1,1]){
 const b=a+PI/8;
 const mark=(t,v)=>{const y=.15*sin(t),r=.147*cos(t);return [r*cos(b+v)*side,y,r*sin(b+v)*side]};
 quad(mark(.53,0),mark(0,.26),mark(-.53,0),mark(0,-.26),0xffd596);
 for(let j=0;j<4;j++)cord(t=>mark(.52*sin((j+t)*PI/2),.235*cos((j+t)*PI/2)),.003,0xffe3a5,7,4);
 jewel(0xf2b04f,...mark(0,0),.012);
 }
 }
 return finish();
}
const toyShapes=toys.map(toyShape),ballToy=mesh(toyShapes[0]);ballToy.visible=false;
let toyColor=0,catHeading=0;
function toss(p){
 if(stage!=='idle')return;
 if(!p)p=V(between(-1.31,1.31),0,between(7.31,8.65));
 const span=Math.min(2.55,Math.max(.51,camera.aspect*1.86));
 landing.set(clamp(p.x,-span,span),.47,clamp(p.z,6.54,10.45));
 if(hypot(landing.x,landing.z-home.z)<.72)landing.z=9.84;
 launchPoint.copy(ballToy.position);elapsed=0;stage='chase';reel.disabled=true;reel.textContent='追球中';chime();hint('橘子出发啦');
}
function fetchStep(dt){
 const t=elapsed,p=cat.position;
 let speed=0,jump=0;
 if(stage==='idle'){
 catHeading=.23*sin(clock*1.45);p.copy(home);
 jump=Math.max(0,1-(clock-petAt)*1.4)*.34*abs(sin((clock-petAt)*5));
 }else{
 const back=stage==='back',goal=back?home:landing;
 if(!back){
 const k=Math.min(1,t/.84);
 ballToy.position.lerpVectors(launchPoint,landing,k);
 ballToy.position.y+=1.38*sin(PI*k)+.22*Math.max(0,sin((t-.84)*10))*Math.max(0,1-(t-.84)*2)*(k===1);
 ballToy.rotation.x+=dt*8;
 }
 const dx=goal.x-p.x,dz=goal.z-p.z,d=hypot(dx,dz);
 speed=(back||t>.25)?Math.min(d/Math.max(.001,dt),back?2.37:3.14):0;
 if(d>.025){
 catHeading=Math.atan2(dx,dz);p.x+=dx*speed*dt/d;p.z+=dz*speed*dt/d;
 }
 if(back){
 ballToy.position.set(p.x+.43*sin(catHeading),.69,p.z+.43*cos(catHeading));
 if(d<.09){
 stage='idle';diary.returns++;rememberPlay();playLabel();chime();
 toyColor=(toyColor+1)%4;ballToy.geometry=toyShapes[toyColor];
 ballToy.position.copy(home).add(V(.38,.13,.2));petAt=clock;
 reel.disabled=false;reel.textContent='再投一次';hint(diary.returns%4?'橘子叼回来了 · 换个方向再试试':'四种绣球都玩过啦！');
 }
 }else if(d<.11&&t>1.02){
 stage='back';elapsed=0;reel.textContent='叼回来啦';chime();
 }
 }
 p.y=.34+jump+.044*abs(sin(clock*11))*speed;
 cat.rotation.y=catHeading;cat.rotation.x=-.055*speed*sin(clock*10);
 paws.forEach((o,i)=>o.position.z=(i%2?.182:-.182)+.034*speed*sin(clock*15+(i%3?PI:0)));
}
function playStep(dt){
 if(!album.hidden)dt=0;
 elapsed+=dt;
 if(mode==='angle')angleStep(dt);else if(wandMode)wandStep(dt);else fetchStep(dt);
}
function playTap(x,y){
 if(!album.hidden)return;
 const p=point(x,y);
 if(mode==='fetch'){
 if(wandMode){dragWand(x,y);return}
 if(ray.intersectObject(cat,true).length&&stage==='idle'){petAt=clock;chime();hint('眯起眼睛，呼噜呼噜……');return}
 toss(p);
 }else if(stage==='idle'&&p)castLine(p);
}
function pressPlay(){
 if(reel.disabled)return;
 if(mode==='fetch'){if(wandMode)moveWand();else toss();return}
 if(stage==='idle')castLine();
 else if(stage==='reel')holding=true;
 else if(stage==='show'){resetPlay();hint('已经游回池中 · 可以再抛一竿')}
}
reel.onpointerdown=e=>{reel.setPointerCapture(e.pointerId);pressPlay()};
reel.onpointerup=reel.onlostpointercapture=reel.onpointercancel=()=>holding=false;
reel.onclick=e=>{if(!e.detail)pressPlay()};
// 逗猫棒
// 羽毛的目标随手指移动，橘子先追逐、再蓄力起跳，触碰后羽毛会弹开。
let wandMode=false,pounce=-1,cool=0;
const featherGoal=V(),pawStart=V(),pawEnd=V();
line(0xffeaba,[0,.065,0],[.24,.99,0],.009);
line(0x855333,[.24,.99,0],[1.36,1.42,.41],.027);
for(let i=0;i<3;i++){
 const c=[0xd0472c,0xffdfb3,0x508e81][i],x=(i-1)*.19;
 const feather=(u,t)=>[t*x+u*.057*sin(t*PI)**.75,-.048-t*.254+.018*abs(u),.076*i*t+.038*sin(t*PI)];
 skinGrid(6,16,(u,t)=>feather(u*2-1,t),(u,t)=>blend(c,0xffead4,.176+.19*sin(t*33+abs(u-.5)*4)));
 cord(t=>feather(0,t),t=>.005-.004*t,0xf0be72,10,4);
}
soft(0xffc559,0,.035,0,.076,.076,.076);
const wand=mesh(finish());wand.visible=false;wand.castShadow=false;
// 静态阴影只在造景变化时更新。移动物件另用贴地软影，以免影子留在起点。
cat.traverse(o=>o.castShadow=false);ballToy.castShadow=false;
function contact(){
 const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:lightMat.map,color:0x100e0a,transparent:true,depthWrite:false,opacity:.7}));
 o.rotation.x=-PI/2;scene.add(o);return o;
}
const catShade=contact(),toyShade=contact();
for(const {root} of people){
 const shadow=contact();shadow.position.copy(root.position);shadow.position.y=.365;
 shadow.scale.set(1.34,1.26,1);shadow.material.opacity=.95;
}
function contacts(){
 kittenMotion();
 const p=cat.position;
 catShade.position.set(p.x,ground(p.x,p.z)+.032,p.z);
 catShade.scale.set(1.13,1.38,1);catShade.material.opacity=clamp(.83-(p.y-catShade.position.y)*.9,.21,.85);
 toyShade.visible=ballToy.visible;
 if(toyShade.visible){
 const b=ballToy.position;toyShade.position.set(b.x,ground(b.x,b.z)+.034,b.z);
 toyShade.scale.setScalar(.56);toyShade.material.opacity=clamp(.93-b.y*.64,.08,.72);
 }
}
function moveWand(){
 const w=clamp(camera.aspect*1.43,.38,1.94);
 featherGoal.set(cat.position.x>0?-w:w,1.1,between(8.18,10.39));
}
function dragWand(x,y){
 const p=point(x,y);
 if(!p)return;
 const w=clamp(camera.aspect*1.65,.42,2.3);
 featherGoal.set(clamp(p.x*.78,-w,w),.96,clamp(12.8+(p.z-12.8)*.72,7.28,10.77));
}
$('#wandBtn').onclick=()=>{
 wandMode=!wandMode;pounce=-1;cool=0;resetPlay();cat.rotation.x=0;
 $('#wandBtn').textContent=wandMode?'玩绣球':'逗猫棒';
 if(wandMode){
 reel.textContent='晃一晃';ballToy.visible=false;wand.visible=true;moveWand();wand.position.copy(featherGoal);
 hint('在画面上拖动羽毛，等橘子扑过来',7200);
 }else wand.visible=false;
};
function wandStep(dt){
 const p=cat.position,w=wand.position;
 w.lerp(featherGoal,Math.min(1,dt*8));w.y=featherGoal.y+sin(clock*4)*.054;
 wand.rotation.z=.117*sin(clock*3);
 const dx=w.x-p.x,dz=w.z-p.z,d=hypot(dx,dz);
 cool-=dt;
 if(pounce<0){
 p.y=.349;cat.rotation.x=0;
 if(d>.1)cat.rotation.y=Math.atan2(dx,dz);
 if(d>.79){
 const k=dt*Math.min(3.45,d*2.83)/d;p.x+=dx*k;p.z+=dz*k;
 p.y+=.036*abs(sin(clock*13));
 paws.forEach((o,i)=>o.position.z=(i%2?.182:-.182)+.074*sin(clock*16+(i%3?PI:0)));
 }else if(cool<=0){
 pounce=0;pawStart.copy(p);pawEnd.copy(w);
 }
 return;
 }
 const prev=pounce;
 pounce=Math.min(1,pounce+dt*1.63);
 const t=pounce;
 p.lerpVectors(pawStart,pawEnd,t);p.y=.348+.481*sin(PI*t);cat.rotation.x=-.524*sin(PI*t);
 if(prev<.53&&t>=.53&&hypot(w.x-pawEnd.x,w.z-pawEnd.z)<.59){
 diary.pounces++;rememberPlay();playLabel();chime();moveWand();hint('扑到了！',1150);
 }
 if(t===1){pounce=-1;cool=.38}
}


// 书案与装裱立轴，画纸和画框共用本地 Canvas 纹理。
const studio=$('#studio'),desk=new T.Group();
scene.add(desk);desk.position.set(5.85,.32,10.6);desk.rotation.y=-.58;
active(desk,9,()=>openDesk());blocks.push([5.85,10.6,1.15,.65]);
box(0x633929,0,.78,0,2.63,.115,1.27);
for(const d of [-1,1]){
 for(const e of [-1,1]){
 box(wood,d*1.13,.395,e*.48,.11,.79,.11);
 box(gold,d*1.13,.113,e*.48,.126,.035,.126);
 }
 box(0x67422f,d*.89,1.46,-.68,.065,2.92,.065);
 box(0x402b21,0,1.95+d*.91,-.63,1.96,.07,.075);
}
box(0xaaa07c,0,1.95,-.648,1.65,1.82,.052);
box(0xfff1cc,-.18,.845,.02,1.19,.015,1.12);
part(post,0x323332,.889,.882,.26,.222,.08,.222);
part(post,0x161819,.889,.925,.26,.159,.012,.159);
part(post,0x416365,.94,1.017,-.31,.136,.37,.136);
for(let i=0;i<4;i++)line(0xb37532,[.94,.91,-.31],[.74+i*.118,1.57-.048*i,-.29],.021);
line(0xa47032,[-1.12,.917,-.44],[-.85,.917,.25],.032);
line(ink,[-.85,.917,.25],[-.78,.917,.435],.044,leaf);
child(desk,finish());
const makeSheet=()=>{const c=document.createElement('canvas');c.width=c.height=800;return c};
const mounted=makeSheet(),scrollMap=new T.CanvasTexture(mounted);scrollMap.colorSpace='srgb';
const hanging=new T.MeshBasicMaterial({map:scrollMap,side:T.DoubleSide});
for(const isWall of [true,false]){
 const o=new T.Mesh(new T.PlaneGeometry(1,1),hanging);desk.add(o);o.scale.setScalar(isWall?1.54:1.08);
 if(isWall)o.position.set(0,1.95,-.61);else{o.rotation.x=-PI/2;o.position.set(-.18,.855,.02)}
}
// 听景只播放四幅内置动画。画面不接收触点，不访问旧版画稿。
const xuan=$('#scenery'),art=xuan.getContext('2d');
const buttonsOf=id=>[...document.querySelectorAll('#'+id+' button')];
let paper=1;
const wash=(()=>{
 const canvas=xuan,ctx=art,reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const presets={cloud:{particleType:'cloud',secondaryColor:'#eaf4fc',particleSpeed:1.25}};
  const styles = {
    cloud: { count: 22, size: 1, x: 21, y: -3, life: 23, sway: 5 },
    rain: { count: 70, size: .22, x: -35, y: 150, life: 10, sway: 0 },
    star: { count: 62, size: .11, x: 9, y: -8, life: 26, sway: 3 },
    petal: { count: 35, size: .25, x: 23, y: 33, life: 19, sway: 16 }
  };
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const list = [];
  const rings = [];
  let w = 0, h = 0, scale = 1, limit = 90, elapsed = 0;
  let previous = 0, budget = 0, drag = null, scene = presets.cloud, sprite, backdrop, particleInk;

  function tint(color, base, amount) {
    const channels = [1, 3, 5].map(i => {
      const foreground = parseInt(color.slice(i, i + 2), 16);
      const background = parseInt(base.slice(i, i + 2), 16);
      return Math.round(foreground * amount + background * (1 - amount));
    });
    return 'rgb(' + channels.join(', ') + ')';
  }

  function makeCloud() {
    const cloud = document.createElement('canvas');
    cloud.width = 270;
    cloud.height = 130;
    const brush = cloud.getContext('2d');
    const dark = ['rain','star'].includes(scene.particleType);
    const puffs = [[58, 82, 43], [91, 70, 52], [132, 55, 55], [170, 68, 50], [210, 79, 41], [141, 82, 65]];
    for (const [x, y, radius] of puffs) {
      const glow = brush.createRadialGradient(x - radius * .15, y - radius * .2, radius * .13, x, y, radius);
      glow.addColorStop(0, dark ? '#dae8f6b8' : '#fffffff6');
      glow.addColorStop(.45, dark ? '#b6cce58b' : '#ffffffaa');
      glow.addColorStop(1, '#ffffff00');
      brush.fillStyle = glow;
      brush.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    brush.globalCompositeOperation = 'source-atop';
    brush.globalAlpha = dark ? .24 : .17;
    brush.fillStyle = scene.secondaryColor;
    brush.fillRect(0, 0, cloud.width, cloud.height);
    return cloud;
  }

  // Sky landmarks are painted only on resize or scene change.
  function paintBackdrop() {
    backdrop ??= document.createElement('canvas');
    const density = Math.min(scale, 1);
    backdrop.width = Math.max(1, Math.round(w * density));
    backdrop.height = Math.max(1, Math.round(h * density));
    const brush = backdrop.getContext('2d');
    brush.scale(density, density);
    const dark = ['rain','star'].includes(scene.particleType);
    const kind = scene.particleType;
    const glow = brush.createRadialGradient(w * .48, h * .39, 0, w * .48, h * .39, Math.max(w, h) * .63);
    glow.addColorStop(0, dark ? '#e5edff16' : '#ffffff78');
    glow.addColorStop(1, '#ffffff00');
    brush.fillStyle = glow;
    brush.fillRect(0, 0, w, h);
    const landscape = {
      cloud: ['#88afc443', '#648f9f49', '#e0f0f2ca', '#9ebdcbbe'],
      rain: ['#819aab52', '#192d3eea', '#6b8499a9', '#25384bdc'],
      star: ['#59608750', '#131a2df0', '#49516fda', '#101728e8'],
      petal: ['#ca96a861', '#a0818e55', '#efd8d5b8', '#caabbfc2']
    }[kind];
    const shore = h * .61;
    const water = brush.createLinearGradient(0, shore, 0, h);
    water.addColorStop(0, landscape[2]);
    water.addColorStop(1, landscape[3]);
    brush.fillStyle = water;
    brush.fillRect(0, shore, w, h - shore);

    // A few uneven ridges surround the open middle of the lake.
    for (let layer = 0; layer < 2; layer++) {
      const y = shore + h * (layer ? .018 : .003);
      const left = layer ? .105 : .174;
      const right = layer ? .085 : .143;
      brush.fillStyle = landscape[layer];
      brush.beginPath();
      brush.moveTo(0, y - h * left);
      brush.bezierCurveTo(w * .08, y - h * (left + .033), w * .14, y - h * left * .72, w * .19, y - h * left * .62);
      brush.bezierCurveTo(w * .24, y - h * left * .82, w * .31, y - h * left * .15, w * .43, y - h * .007);
      brush.bezierCurveTo(w * .58, y + h * .013, w * .61, y - h * right * .63, w * .72, y - h * right * .52);
      brush.bezierCurveTo(w * .84, y - h * (right + .045), w * .87, y - h * right * .8, w, y - h * right);
      brush.lineTo(w, y + h * .016);
      brush.quadraticCurveTo(w * .43, y - h * .009, 0, y + h * .017);
      brush.closePath();
      brush.fill();
    }

    // Static, uneven dashes give the lake its own texture.
    brush.lineCap = 'round';
    brush.strokeStyle = dark ? '#e8ebff26' : '#fbf6ee77';
    for (let i = 0; i < 72; i++) {
      const depth = ((i * .381966 + .14) % 1) ** 1.75;
      const x = ((i * .6180339 + .41) % 1) * w;
      const y = shore + depth * (h - shore);
      const span = (3 + depth * 23) * (1 + i % 5 * .6);
      brush.globalAlpha = .22 + (i % 8) * .08;
      brush.lineWidth = .45 + depth * .6;
      brush.beginPath();
      brush.moveTo(x, y);
      brush.lineTo(x + span, y);
      brush.stroke();
    }
    brush.globalAlpha = 1;
    if (!dark) {
      brush.fillStyle = kind === 'petal' ? '#8d65682c' : '#526b791b';
      for (let i = 0; i < 1400; i++) {
        const x = ((i * .6180339 + .13) % 1) * w;
        const y = ((Math.floor(i / 3) * .4142136 + i * .1297) % 1) * h;
        brush.fillRect(x, y, .65, .65);
      }
    }

    if (kind === 'star') {
      const x = w * .7, y = h * .23, r = Math.min(w, h) * .36;
      const halo = brush.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, '#bdb4e93b');
      halo.addColorStop(1, '#aca9ed00');
      brush.fillStyle = halo;
      brush.fillRect(x - r, y - r, r * 2, r * 2);
      brush.fillStyle = dark ? '#e8e5fa' : '#6b638b';
      brush.globalAlpha = dark ? .32 : .24;
      for (let i = 0; i < 54; i++) {
        const dotX = ((i * .6180339) % 1) * w;
        const dotY = ((i * .381966 + Math.floor(i / 6) * .07) % 1) * h * .75;
        brush.fillRect(dotX, dotY, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
      }
      brush.globalAlpha = 1;
    }

    if (kind === 'cloud') {
      brush.globalAlpha = .43;
      for (let i = 0; i < 6; i++) {
        const size = Math.min(w, 800) * (.34 + (i % 3) * .08);
        brush.drawImage(sprite, w * (i * .24 - .3), h * (.47 + (i % 2) * .06), size, size * .49);
      }
      brush.globalAlpha = 1;
    }
  }

  function resize(){w=h=800;scale=1;limit=115;paintBackdrop()}
  function spawn(x, y, ambient = false) {
    if (list.length >= limit) {
      if (ambient) return;
      const oldest = list.findIndex(p => !p.ambient);
      list.splice(Math.max(0, oldest), 1);
    }
    const style = styles[scene.particleType];
    const size = random(20, 57) * style.size * (w < 650 ? .84 : 1.15);
    const life = style.life * random(.75, 1.35) * (ambient ? 1 : .68);
    list.push({
      x, y, ambient, size, life, age: ambient ? random(1, life * .55) : 0,
      vx: style.x * random(.4, 1.05) + random(-9, 9), vy: style.y * random(.5, 1.1) + random(-7, 7),
      phase: random(0, 6.28), weight: ambient ? random(.33, .79) : random(.7, 1)
    });
  }

  function setScene(next) {
    scene = next;
    list.length = 0;
    rings.length = 0;
    drag = null;
    sprite = makeCloud();
    const ink = { cloud: '#ffffff', rain: '#cae4f9', petal: '#c46e92', star: '#f0e9ff' };
    particleInk = tint(ink[scene.particleType], scene.secondaryColor, .84);
    resize();
    const count = Math.min(styles[scene.particleType].count, limit - 15);
    for (let i = 0; i < count; i++) {
      spawn(random(0, w), random(h * .08, h * .88), true);
    }
    budget = 0;
  }

  function paint(p) {
    const { x, y, size, phase, age, life, weight } = p;
    const fade = Math.min(1, age / .65, (life - age) / 2.5) * weight;
    ctx.globalAlpha = Math.max(0, fade);
    if (scene.particleType === 'cloud') {
      ctx.drawImage(sprite, x - size * 1.9, y - size * .9, size * 3.8, size * 1.82);
      return;
    }
    ctx.beginPath();
    if (scene.particleType === 'rain') {
      ctx.strokeStyle = particleInk;
      ctx.lineWidth = 1.1;
      ctx.moveTo(x, y);
      ctx.lineTo(x + size * .4, y - size * 2.2);
      ctx.stroke();
    } else if (scene.particleType === 'petal') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(phase + age * .35);
      ctx.fillStyle = '#ffffff';
      ctx.ellipse(0, 0, size * .45, size * .95, .5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = particleInk;
      ctx.globalAlpha *= .44;
      ctx.beginPath();
      ctx.ellipse(size * .15, 0, size * .22, size * .76, .5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = particleInk;
      ctx.globalAlpha *= .72 + Math.sin(phase + elapsed * 1.1) * .28;
      const r = size * .78;
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + .55, y - .55, x + r, y);
      ctx.quadraticCurveTo(x + .55, y + .55, x, y + r);
      ctx.quadraticCurveTo(x - .55, y + .55, x - r, y);
      ctx.quadraticCurveTo(x - .55, y - .55, x, y - r);
      ctx.fill();
    }
  }

  function frame(now) {
    
    if (!backdrop || (previous && reducedMotion.matches && now - previous < 32)) return;
    const dt = previous ? Math.min((now - previous) / 1000, .06) : 0;
    previous = now;
    elapsed += dt;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(backdrop, 0, 0, w, h);
    if (!reducedMotion.matches) {
      ctx.strokeStyle = '#fff7e7';
      ctx.lineWidth = .8;
      for (let i = 0; i < 9; i++) {
        const phase = i * 2.29 + elapsed * .56;
        const x = ((i * .6180339) % 1) * w + Math.sin(phase) * 19;
        const y = h * (.627 + i * .037);
        ctx.globalAlpha = (.5 + .5 * Math.cos(phase)) * .27;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 15, y - 1, x + 30 + i * 4, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    
    const speed = scene.particleSpeed * (reducedMotion.matches ? .3 : 1);
    const style = styles[scene.particleType];
    budget += dt * style.count / style.life;
    if (budget >= 1) {
      budget -= 1;
      const count = list.reduce((n, p) => n + Number(p.ambient), 0);
      if (count < style.count) spawn(random(0, w), random(h * .05, h * .93), true);
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.age += dt;
      if (p.age >= p.life) { list.splice(i, 1); continue; }
      const easing = 1 - Math.exp(-dt * 1.2);
      p.vx += (Math.sign(p.vx || style.x) * Math.abs(style.x) * .65 - p.vx) * easing;
      p.vy += (Math.sign(p.vy || style.y) * Math.abs(style.y) * .78 - p.vy) * easing;
      p.x += (p.vx + Math.sin(elapsed * 1.1 + p.phase) * style.sway) * dt * speed;
      p.y += p.vy * dt * speed;
      const edge = Math.min(22, p.size * .55);
      if (p.x < edge || p.x > w - edge) {
        p.vx = (p.x < edge ? 1 : -1) * Math.max(5, Math.abs(p.vx) * .62);
        p.x = clamp(p.x, edge, w - edge);
      }
      if (p.y < edge || p.y > h - edge) {
        p.vy = (p.y < edge ? 1 : -1) * Math.max(5, Math.abs(p.vy) * .62);
        p.y = clamp(p.y, edge, h - edge);
      }
    }
    for (const p of list) paint(p);
    for (let i = rings.length - 1; i >= 0; i--) {
      const ring = rings[i];
      ring.age += dt;
      if (ring.age > .82) { rings.splice(i, 1); continue; }
      ctx.globalAlpha = (1 - ring.age / .82) * .55;
      ctx.strokeStyle = ring.water ? '#fff1d9' : particleInk;
      ctx.lineWidth = 1;
      const radius = 8 + ring.age * 48;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, radius, ring.water || scene.particleType === 'rain' ? radius * .24 : radius, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (ring.water && ring.age > .13) {
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, radius * .68, radius * .17, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function burst(x, y) {
    for (let i = 0; i < 4; i++) spawn(x + random(-20, 20), y + random(-14, 14));
    const water = y >= h * .6;
    if (water || scene.particleType === 'star') chime();
    if (!reducedMotion.matches) {
      if (rings.length >= 12) rings.shift();
      rings.push({ x, y, age: 0, water });
    }
  }


 return {
 set(k){
 const type=['cloud','cloud','rain','star','petal'][k];
 setScene({particleType:type,particleSpeed:1.45,secondaryColor:['#fff3dc','#eaf4fc','#486078','#202b47','#fff0f3'][k]});
 previous=0;
 },
 base(){return backdrop},
 frame,burst
 };
})();
function changePaper(){
 wash.set(paper);
 const back=wash.base(),g=back.getContext('2d');
 const gradient=g.createLinearGradient(0,0,0,800);
 const dark=paper===2||paper===3;
 gradient.addColorStop(0,['#f4e8c9','#bedce2','#2c3e50','#101733','#f7d8dd'][paper]);
 gradient.addColorStop(1,dark?'#455b73':'#faf1d7');
 g.globalCompositeOperation='destination-over';g.fillStyle=gradient;g.fillRect(0,0,800,800);g.globalCompositeOperation='source-over';
 g.fillStyle=dark?'#fff3ce':'#dc7857';g.beginPath();g.arc(564,187,42,0,tau);g.fill();
 for(let j=0;j<3;j++){
 g.fillStyle=dark?'#1b293a45':'#39574528';g.beginPath();g.moveTo(0,492);
 for(let i=0;i<=800;i+=2){
 const y=405+j*36-62*cos(i*.009+j*.8)-26*sin(i*.023+j)-8*sin(i*.091)-3*sin(i*.31);
 g.lineTo(i,Math.min(487,y));
 }
 g.lineTo(800,492);g.fill();
 }
 mounted.getContext('2d').drawImage(back,0,0,800,800);
 scrollMap.needsUpdate=true;
}
const vistas=['晚风吹过远山','听雨落在池面','星光落进水里','春风带来落花'];
function vista(i){
 paper=i+1;changePaper();
 buttonsOf('paperScenes').forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',String(i===j))});
 $('#studioNote').textContent=vistas[i];
 $('#artSound').textContent=playing?'静音':'开声';
}
function openDesk(){
 if(busy()||musicOpen||minigame())return;
 flyIn=0;freeze();studio.hidden=false;vista(paper-1);
}
function leaveDesk(){studio.hidden=true;dismiss();dirty=true}
function studioFrame(now){wash.frame(now);art.globalAlpha=1}
buttonsOf('paperScenes').forEach((b,i)=>b.onclick=()=>{vista(i);chime()});
$('#studioOpen').onclick=openDesk;$('#studioExit').onclick=leaveDesk;
$('#artSound').onclick=()=>{$('#sound').click();$('#artSound').textContent=playing?'静音':'开声'};
$('#waves').onclick=()=>{for(const x of [172,395,624])wash.burst(x,x===395?652:550)};
changePaper();
function dot(b,x,y,r,c,ratio=1,a=0){
 b.beginPath();b.ellipse(x,y,r,r*ratio,a,0,tau);b.fillStyle=c;b.fill();
}

// 陶花坊使用独立场景，共用庭院的 WebGL 上下文。只在手势改变模型时重建几何。
const pottery=$('#pottery'),potScene=new T.Scene(),potCam=new T.PerspectiveCamera(36,1,.05,30);
const copyVase=v=>JSON.parse(JSON.stringify(v));
function blankVase(i){
 const anchors=[[.31,.44,.53,.54,.46,.33,.21,.18,.26],[.28,.31,.36,.42,.51,.54,.46,.21,.165],[.27,.39,.48,.56,.63,.69,.735,.759,.77]][i];
 const profile=Array.from({length:33},(_,n)=>{
 const t=n/4,k=Math.floor(t),u=t-k;
 return anchors[k]+((anchors[k+1]??anchors[k])-anchors[k])*u;
 });
 return {shape:i,profile,height:[1.38,1.53,.68][i],glaze:0,stems:[],fired:false};
}
let vase=blankVase(0),potHistory=[],potDrag=null,spinning=true,fireClock=0,potChanged=true,potOriginal=null,draft;
try{
 const data=JSON.parse(localStorage.getItem('yunxi.ceramic'));
 if(data?.profile?.length===33&&Array.isArray(data.stems))vase=data;
}catch{}
const potKey=new T.DirectionalLight(0xffe1b7,2.32);potKey.position.set(-4,5,3);
const rimLight=new T.DirectionalLight(0xffcc84,1.64);rimLight.position.set(2,2,-4);
potScene.add(potKey,rimLight,new T.HemisphereLight(0xfff7ee,0xb99481,1.48));
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthWrite:false,depthTest:false,uniforms:{heat:{value:0}},
 vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.999,1.);}',
 fragmentShader:`varying vec2 p;uniform float heat;
 void main(){
 vec2 q=p-vec2(.38,.54);
 float n=fract(sin(dot(floor(p*650.),vec2(74.2,33.7)))*3889.);
 vec3 c=mix(vec3(.033,.081,.079),vec3(.36,.49,.38),exp(-dot(q,q)*6.));
 c+=.017*sin(19.*p.x+4.*p.y)+n*.011;
 float table=1.-smoothstep(.27,.28,p.y);
 c=mix(c,vec3(.13,.066,.038)*(.72+.12*sin(p.y*312.+sin(p.x*12.))+n*.1),table);
 gl_FragColor=vec4(mix(c,vec3(.95,.23,.035),heat*.7),1.);
 #include <colorspace_fragment>
 }`
}));
bg.frustumCulled=false;bg.renderOrder=-10;potScene.add(bg);
const ceramic=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const sheen={value:0};
ceramic.onBeforeCompile=shader=>{
 shader.uniforms.sheen=sheen;
 shader.fragmentShader='uniform float sheen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 reflected=reflect(-normalize(vViewPosition),normal);
 float stripe=pow(max(0.,dot(normalize(reflected.xz),normalize(vec2(-.6,.8)))),90.);
 outgoingLight+=sheen*(.22*stripe*max(0.,1.-abs(reflected.y))+.12*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.));
 #include <opaque_fragment>`);
};
const potMesh=new T.Mesh(new T.BufferGeometry(),ceramic);potScene.add(potMesh);
for(let j=0;j<5;j++){
 const r=[1.18,1.19,1.14,1.16,1.11][j];
 part(post,[0x593821,0xae7840,0x61452f,0xc89154,0x805334][j],0,-.24+j*.053,0,r,.056,r);
}
for(let j=0;j<36;j++){
 const a=tau*j/36;
 line(0xb6885d,[.94*sin(a),.003,.94*cos(a)],[1.05*sin(a),.003,1.05*cos(a)],.008,cube);
}
const wheel=new T.Mesh(finish(),mat);potScene.add(wheel);
const potNote=s=>$('#potTip').textContent=s;
function potStore(){
 if(potOriginal)return;
 try{localStorage.setItem('yunxi.ceramic',JSON.stringify(vase))}catch{potNote('本次草稿仅在当前页面保留')}
}
function potControls(){
 $('#potUndo').disabled=!potHistory.length||!!fireClock;
 $('#potSpin').textContent=spinning?'停转':'转动';
 $('#potFire').textContent=fireClock?'窑火中…':vase.fired?'再做一只':'烧制';
 $('#shapes').hidden=$('#glazes').hidden=vase.fired;
 $('#flowers').hidden=$('#potPlace').hidden=!vase.fired;
 $('#potPlace').textContent=potOriginal?'更新花器':'摆入庭院';
 $('#potSound').textContent=playing?'静音':'开声';
 buttonsOf('shapes').forEach((b,i)=>b.classList.toggle('on',vase.shape===i));
 buttonsOf('glazes').forEach((b,i)=>b.classList.toggle('on',i===vase.glaze));
 buttonsOf('flowers').forEach((b,i)=>b.textContent=['白梅','海棠','金盏','紫菀','青叶'][i]+(i>0&&i<4&&book.growth[i-1]!==3?'·芽':''));
 pottery.querySelectorAll('button').forEach(b=>{if(!['potExit','potUndo'].includes(b.id))b.disabled=!!fireClock});
}
function openPot(o=null){
 if(busy()||minigame()||musicOpen)return;
 freeze();potOriginal=o;
 if(o){draft=vase;vase=copyVase(o.userData.craft)}
 pottery.hidden=false;potHistory=[];potDrag=null;fireClock=0;spinning=!vase.fired;potMesh.rotation.y=0;
 potChanged=true;potControls();potFrame(0);
 potNote(vase.fired?'选花插入，拖动花头调整高低和方向':'拖瓶身两侧收放，拖瓶口调整高度');
}
function closePot(){
 potStore();if(potOriginal)vase=draft;
 pottery.hidden=true;potOriginal=null;potDrag=null;fireClock=0;dismiss();dirty=true;
}
function potBegin(){potHistory.push(copyVase(vase));if(potHistory.length>35)potHistory.shift()}
function potCommit(){potChanged=true;potControls();potStore()}
function potFrame(dt){
 const wide=innerWidth>innerHeight;
 const angle=vase.fired?.31:.43,focus=vase.fired?1.12:.72;
 const height=Math.max(wide?3.5:4.9,(wide?5.1:2.7)*innerHeight/innerWidth);
 const dist=height/(2*Math.tan(PI/10));
 potCam.aspect=innerWidth/innerHeight;
 potCam.setViewOffset(innerWidth,innerHeight,wide?innerWidth*.21:0,wide?0:innerHeight*.083,innerWidth,innerHeight);
 potCam.position.set(0,focus+sin(angle)*dist,cos(angle)*dist);potCam.lookAt(0,focus,0);potCam.updateMatrixWorld();
 if(fireClock){
 fireClock=Math.max(0,fireClock-dt);
 if(!fireClock){
 vase.fired=true;spinning=false;potMesh.rotation.y=0;potCommit();chime();potNote('开窑了 · 选花枝装点，或直接摆入庭院');
 }
 }
 const heat=sin(PI*fireClock/2.45);bg.material.uniforms.heat.value=heat;
 potKey.color.copy(C(0xffe1b7)).lerp(C(0xff6420),heat);potKey.intensity=2.32+heat*4;
 if(potChanged){
 potMesh.geometry.dispose();potMesh.geometry=vesselGeometry(vase,vase.fired);potChanged=false;
 }
 sheen.value=vase.fired?1:0;
 if(spinning&&!potDrag)potMesh.rotation.y+=dt*(fireClock?3.4:.72);
 wheel.rotation.y=potMesh.rotation.y;
 renderer.render(potScene,potCam);
}
function potPoint(e){
 ray.setFromCamera(new T.Vector2(e.x/innerWidth*2-1,1-e.y/innerHeight*2),potCam);
 return ray.ray.intersectPlane(new T.Plane(V(0,0,1),0),V());
}
function potDown(e){
 if(potDrag||fireClock)return;
 const p=potPoint(e);if(!p)return;
 canvas.setPointerCapture(e.pointerId);
 let stem=-1;
 if(vase.fired){
 let d=.39;
 vase.stems.forEach(([,x,y,z],i)=>{
 const u=V(x,y+vase.height,z).applyAxisAngle(up,potMesh.rotation.y).project(potCam);
 const r=hypot((u.x+1)*innerWidth*.5-e.x,(1-u.y)*innerHeight*.5-e.y)/innerHeight;
 if(r<Math.min(.105,d)){stem=i;d=r}
 });
 }
 const turn=vase.fired?stem<0:abs(p.x)>.93||p.y>vase.height+.23||p.y<-.15;
 potDrag={id:e.pointerId,p,turn,stem,x:e.x,a:potMesh.rotation.y,shape:copyVase(vase)};
 if(!turn)potBegin();
}
function potMove(e){
 const d=potDrag;if(!d||e.pointerId!==d.id)return;
 if(d.turn){potMesh.rotation.y=d.a+(e.x-d.x)*.012;return}
 const p=potPoint(e);if(!p)return;
 if(d.stem>=0){
 const s=vase.stems[d.stem],a=potMesh.rotation.y,x=clamp(p.x,-.99,.99);
 s[1]=cos(a)*x;s[3]=sin(a)*x;s[2]=clamp(p.y-vase.height,.18,1.18);
 }else{
 const center=clamp(d.p.y/d.shape.height,0,1);
 const amount=(p.x-d.p.x)*(d.p.x<0?-1:1);
 vase.profile=d.shape.profile.map((r,j)=>clamp(r+amount*Math.exp(-(((j/32-center)*6.2)**2)),j<3?.19:.115,.88));
 vase.shape=-1;
 if(center>.78)vase.height=clamp(d.shape.height+p.y-d.p.y,.56,1.8);
 }
 potChanged=true;
}
function potUp(e){
 if(!potDrag||potDrag.id!==e.pointerId)return;
 potDrag=null;potCommit();
}
$('#kilnOpen').onclick=()=>openPot();$('#potExit').onclick=closePot;
$('#potSound').onclick=()=>{$('#sound').click();potControls()};
$('#potSpin').onclick=()=>{spinning=!spinning;potControls()};
$('#potUndo').onclick=()=>{if(potHistory.length){vase=potHistory.pop();potCommit()}};
buttonsOf('shapes').forEach((b,i)=>b.onclick=()=>{
 potBegin();
 if(i===3)vase.profile=vase.profile.map((r,j,a)=>(2*r+(a[j-1]??r)+(a[j+1]??r))/4);
 else vase={...blankVase(i),glaze:vase.glaze};
 potCommit();chime();
});
buttonsOf('glazes').forEach((b,i)=>b.onclick=()=>{
 potBegin();vase.glaze=i;potCommit();potNote('已选'+b.textContent+'釉 · 烧制后显色');chime();
});
$('#potFire').onclick=()=>{
 potBegin();
 if(vase.fired){vase=blankVase(0);potNote('新的泥坯 · 可撤销回上一件');potCommit()}
 else{fireClock=2.45;potNote('窑火渐暖，静候釉色浮现');potControls();chime()}
 spinning=true;
};
buttonsOf('flowers').forEach((b,i)=>b.onclick=()=>{
 if(i>0&&i<4&&book.growth[i-1]!==3){
 potNote('先到游园图西侧的海棠圃，养开'+flora[i-1]+'后就能剪枝');return;
 }
 const j=vase.stems.length;
 if(j>=9){potNote('瓶中已有九枝，可撤销调整');return}
 potBegin();spinning=false;potMesh.rotation.y=0;
 vase.stems.push([i,.77*sin(j*2.4),.74+.27*cos(j*2.4),.32*sin(j*3.8)]);
 potCommit();chime();potNote('拖动花头调整姿态 · 滑动空处转瓶');
});
$('#potPlace').onclick=()=>{
 const work=copyVase(vase),o=potOriginal;
 if(o){
 closePot();
 change(()=>{o.geometry.dispose();o.userData.craft=work;o.geometry=vesselGeometry(work,true)});
 hint('这只花器已更新');return;
 }
 closePot();switchMode('edit');tool='手作花器';
 hint('点岸边放置花器 · 新作品已保存在陶花坊',8000);
};

// 四时游：园林共用同一份季节，游玩时只临时切换天气、镜头与昼夜。
// 动物、人物和枝头花材保留本色，避免积雪着色覆盖五官。
for(const actor of [cat,...fish,...people.map(p=>p.root),...gardenFlowers,ballToy,wand]){
 actor.traverse(o=>{if(o.material===mat)o.material=unlit});
}
const seasonRoom=$('#seasonRoom'),fx=$('#seasonFX'),brushFX=fx.getContext('2d');
let trip=-1,priorSky=null,swipe=null,fw=0,fh=0,fold=0,foldTime=0,catchCount=0,liberate=-1;
const tipFX=s=>$('#seasonText').textContent=s;
const seasonColor=[0xffcbbe,0xeaff88,0xf9963d,0xfffffa];
const monthNames=['春樱','夏荷','秋枫','冬雪'];
function applyMonth(i){
 month.value=i;dirty=true;
 buttonsOf('months').forEach((b,j)=>b.classList.toggle('chosen',i===j));
 try{localStorage.setItem('yunxi.month',String(i))}catch{}
 motes.material.color.set(night?0xffef75:seasonColor[i]);
}
function adjustSky(n,r){
 if(night!==n)$('#time').click();
 raining=r;$('#weather span').textContent=r?'放晴':'听雨';
}
function restoreSky(){
 if(priorSky){adjustSky(...priorSky);priorSky=null}
}
function chooseTrip(i){
 restoreSky();trip=i;swipe=null;grove.visible=i===3;
 $('#months').hidden=$('#trips').hidden=i!==-1;
 $('#tripTools').hidden=i===-1;$('#weather').hidden=i!==-1;
 $('#fourBack').textContent=i<0?'‹ 返回':'‹ 四时';
 $('#fourSound').textContent=playing?'静音':'开声';
 mode=i===0?'sail':'view';dirty=true;view();
 if(i<0){tipFX('选一个季节，或点下方游玩');return}
 priorSky=[night,raining];
 $('#breeze').textContent=['折下一步','重新起雾','放飞','一阵风'][i];
 if(i===0){
 fold=0;foldTime=clock;tipFX('向上划，折起纸张 · 1 / 3');
 }else if(i===1){
 adjustSky(night,true);mist();tipFX('轻点窗面吹散薄雾，静候雾气重聚');
 }else if(i===2){
 adjustSky(true,false);resetFlies();tipFX('划过萤火，将它们收进玻璃瓶');
 }else{
 adjustSky(false,false);
 if(!playing&&!audio)$('#sound').click();
 $('#fourSound').textContent=playing?'静音':'开声';
 tipFX('横拨竹枝，快慢与方向都能改变回响');
 }
}
$('#four').onclick=()=>{
 freeze();seasonRoom.hidden=false;chooseTrip(-1);
};
function stepBack(){
 if(trip!==-1){chooseTrip(-1);return}
 seasonRoom.hidden=true;dismiss();mode='view';dirty=true;hint(monthNames[month.value]+' · 轻触池水唤鱼');
}
$('#fourBack').onclick=$('#tripBack').onclick=stepBack;
$('#fourSound').onclick=()=>{$('#sound').click();$('#fourSound').textContent=playing?'静音':'开声'};
buttonsOf('months').forEach((b,i)=>b.onclick=()=>{
 applyMonth(i);chime();tipFX(['春风轻，花落满池','新绿满园，荷叶舒展','枫叶染红了山径','雪落瓦上，静听风声'][i]);
});
buttonsOf('trips').forEach((b,i)=>b.onclick=()=>chooseTrip(i));
$('#weather').addEventListener('click',()=>{
 $('#fourSound').textContent=playing?'静音':'开声';
 tipFX(raining?'雨落池心':'云开见山');
});
// 荷叶簇与浮舟
const summerPads=new T.Group();scene.add(summerPads);
for(let i=0;i<26;i++){
 const a=i*2.4,x=(i%2?1:-1)*(4.27+1.18*cos(a)),z=2.64*sin(a);
 part(post,i%3?0x53966c:0x94ba61,x,.026,z,.28,.018,.24,a);
 if(i%4===0){
 line(0x659447,[x,0,z],[x,.22,z],.013);
 for(let j=0;j<8;j++)part(round,0xffbbca,x+.107*cos(j*.785),.244,z+.107*sin(j*.785),.07,.117,.067,j);
 }
}
const padsMesh=mesh(finish());padsMesh.castShadow=false;summerPads.add(padsMesh);
const fleet=[];
function sail(){
 if(fleet.length>=9){const old=fleet.shift();scene.remove(old);old.geometry.dispose()}
 const c=[0xb55338,0x3c7d84,0xc28941][fleet.length%3];
 for(const s of [-1,1]){
 quad([-.32,0,s*.12],[.32,0,s*.12],[.62,.26,s*.22],[-.62,.26,s*.22],s===1?c:0xecc787);
 tri([-.62,.26,s*.22],[0,.45,0],[.62,.26,s*.22],0xfff3db);
 tri([-.62,.26,s*.22],[-.32,0,s*.12],[-.31,0,0],0xd8af79);
 }
 quad([-.32,0,-.12],[.32,0,-.12],[.32,0,.12],[-.32,0,.12],0xffc884);
 for(const s of [-1,1]){
 tri([s*.62,.26,-.22],[s*.62,.26,.22],[0,.45,0],s===1?0xffe9b9:0xe8a35d);
 }
 for(let s of [-1,1])quad([s*.32,0,-.12],[s*.32,0,.12],[s*.62,.26,.22],[s*.62,.26,-.22],0xf3cf95);
 const o=mesh(finish(),unlit);o.castShadow=false;o.position.set(4.2,.034,.82);o.userData.velocity=V(-.18,0,-.47);
 fleet.push(o);ripple(4.2,.82);chime();
}
function nextFold(){
 if(fold===3){fold=0;$('#breeze').textContent='折下一步';tipFX('向上划，折起纸张 · 1 / 3');return}
 fold++;foldTime=clock;chime();
 if(fold===3){sail();$('#breeze').textContent='再折一艘'}
 tipFX(['','横划，压出两侧折痕 · 2 / 3','向上划，拉开船身 · 3 / 3','划动池水送风，带走小船'][fold]);
}
function gust(x,y,dx,dy){
 const p=point(x,y);if(p&&pond(p.x,p.z))ripple(p.x,p.z);
 for(const o of fleet){
 const v=o.userData.velocity;v.x+=dx*.012;v.z+=dy*.012;v.clampLength(0,2.35);
 }
}
function foldPaper(){
 const b=brushFX;
 b.fillStyle='#0b292c70';b.fillRect(0,0,fw,fh);
 b.save();b.translate(fw*.5,fh*.46);
 const size=Math.min(fw*.36,fh*.215);
 b.scale(size,size*(.42+.58*Math.min(1,(clock-foldTime)*3.5)));
 function paper(color,...pts){
 b.beginPath();pts.forEach(([x,y])=>b.lineTo(x,y));b.closePath();b.fillStyle=color;b.fill();b.strokeStyle='#987d544a';b.lineWidth=.009;b.stroke();
 }
 b.shadowBlur=20;b.shadowColor='#243d3e66';
 if(!fold){
 paper('#fff1cf',[-1,-.74],[1,-.74],[1,.74],[-1,.74]);
 paper('#ecc393',[-1,0],[1,0],[1,.74],[-1,.74]);
 }else if(fold===1){
 paper('#f3d2a2',[-1,.51],[0,-.63],[1,.51]);
 paper('#fff5df',[-1,.51],[0,-.63],[0,.51]);
 paper('#b85338',[-1,.28],[1,.28],[1,.56],[-1,.56]);
 }else{
 paper('#fff4dc',[0,-.69],[.88,0],[0,.69],[-.88,0]);
 paper('#c66a4d',[-.88,0],[0,-.04],[0,.69]);
 paper('#efb372',[0,-.04],[.88,0],[0,.69]);
 }
 b.shadowBlur=0;b.strokeStyle='#81402a';b.lineWidth=.023;b.setLineDash([.055,.055]);b.beginPath();
 if(fold===1){b.moveTo(0,-.6);b.lineTo(0,.5)}else{b.moveTo(-.81,0);b.lineTo(.81,0)}
 b.stroke();b.restore();
}
// 整窗散雾，露出实时庭院。
const fogSheet=document.createElement('canvas'),fogPen=fogSheet.getContext('2d');
let fogDirty=true,fogAt=0;
function mist(){
 fogSheet.width=fw;fogSheet.height=fh;
 fogPen.fillStyle='#bfd5dbb5';fogPen.fillRect(0,0,fw,fh);
 for(let i=0;i<3400;i++){
 const x=Math.random()*fw,y=Math.random()*fh;
 dot(fogPen,x,y,Math.random()*1.5,'#ffffff25');
 }
 fogAt=clock;fogDirty=false;
}
function clearMist(){fogPen.clearRect(0,0,fw,fh);fogAt=clock;chime()}
function pane(dt){
 if(fogDirty)mist();
 if(clock-fogAt>3.8){
 fogPen.fillStyle='rgba(192,214,220,'+Math.min(.04,.24*dt)+')';fogPen.fillRect(0,0,fw,fh);
 }
 const b=brushFX;b.drawImage(fogSheet,0,0);
 for(let i=0;i<140;i++){
 const x=fw*((i*.618)%1),y=(i*93.13+clock*(i%4===0?19:1.3))%fh,r=1+i%4;
 dot(b,x,y,r,'#43617128',1.36);dot(b,x-.3*r,y-.55*r,r*.45,'#ffffffa0');
 }
 b.fillStyle='#573925';for(const x of [0,fw-11])b.fillRect(x,0,11,fh);
 b.fillRect(0,0,fw,11);b.fillRect(0,fh-12,fw,12);
}
// 萤火瓶
const flies=Array.from({length:12},(_,i)=>({i,x:0,y:0,caught:false}));
function resetFlies(){catchCount=0;liberate=-1;flies.forEach(o=>o.caught=false)}
function collect(x,y){
 if(liberate>=0)return;
 for(const o of flies)if(!o.caught&&hypot(x-o.x,y-o.y)<36){
 o.caught=true;catchCount++;chime();tipFX(catchCount===12?'一瓶星光，点放飞送它们回家':'瓶中萤火 · '+catchCount+' / 12');
 }
}
function fireflies(dt){
 const b=brushFX,cx=fw*.5,cy=fh*.7,r=Math.min(42,fh*.077);
 b.save();b.translate(cx,cy);b.scale(r,r);
 b.beginPath();b.moveTo(-.58,-1.16);b.lineTo(.58,-1.16);b.bezierCurveTo(.47,-.58,1,-.91,1,.07);b.lineTo(.96,.8);b.quadraticCurveTo(.94,1.25,0,1.22);
 b.quadraticCurveTo(-.94,1.25,-.96,.8);b.lineTo(-1,.07);b.bezierCurveTo(-1,-.91,-.47,-.58,-.58,-1.16);
 b.fillStyle='#b0e6d62e';b.strokeStyle='#dfffea9c';b.lineWidth=.043;b.fill();b.stroke();b.fillStyle='#bc9561';b.fillRect(-.68,-1.26,1.36,.21);b.restore();
 for(const o of flies){
 const i=o.i,t=i*2.4+clock*.72;
 const x=fw*(.14+.72*((i*.618)%1)+.064*sin(t)),y=fh*(.24+.34*((i*.38)%1)+.056*cos(t*1.43));
 const X=o.caught?cx+r*.66*sin(t):x,Y=o.caught?cy+r*(.25+.64*cos(t*1.7)):y;
 const q=!o.x?1:Math.min(1,dt*(o.caught?5:2.7));
 o.x+=(X-o.x)*q;o.y+=(Y-o.y)*q;
 const g=b.createRadialGradient(o.x,o.y,0,o.x,o.y,25);
 g.addColorStop(0,'#ffffb1f7');g.addColorStop(.23,'#dbfb64a3');g.addColorStop(1,'#d6fa6200');
 dot(b,o.x,o.y,25,g);dot(b,o.x,o.y,3+sin(3*t),'#ffffbc');
 }
 if(liberate>=0&&clock-liberate>1.3)liberate=-1;
}
// 五枝竹，弹性回摆与五音共用同一次手势。
const grove=new T.Group();scene.add(grove);grove.visible=false;
for(let k=0;k<5;k++){
 const c=[0x518263,0x679556,0x45785d,0x80a75e,0x4e7451][k];
 for(let j=0;j<14;j++){
 const y=j*.52;
 part(post,c,0,y+.25,0,.048,.51,.048);
 part(post,0x355944,0,y,0,.057,.045,.057);
 part(post,0xa9c575,0,y+.027,0,.052,.014,.052);
 if(j<2||j%2===k%2)continue;
 const s=sin(j+k*5)>0?1:-1;
 line(c,[0,y,0],[s*.52,y+.28,.06],.014);
 for(let n=0;n<8;n++){
 const x=.07+n*.061,h=y+x*.54,t=n*2.11;
 const a=[s*x,h,.055],p=[s*(x+.29),h+.27*sin(t),.18*cos(t)];
 quad(a,[s*(x+.13),h+.18*sin(t)+.046,.06],p,[s*(x+.14),h+.18*sin(t)-.043,.06],n%2?0x76a957:0x315e46);
 }
 }
 const bamboo=child(grove,finish());bamboo.material=unlit;bamboo.userData={speed:0,at:-3};bamboo.castShadow=false;
}
function pluckStem(i,power){
 const o=grove.children[i];if(!o||clock-o.userData.at<.14)return;
 o.userData.speed=power;o.userData.at=clock;
 if(playing)ring(i);
}
function playWind(x,delta){
 const i=clamp(Math.floor(x/fw*5),0,4);
 pluckStem(i,clamp(-delta*.049,-2.1,2.1)||-.94);
}
function seasonStep(dt){
 summerPads.visible=month.value===1;
 motes.material.color.set(night?0xffef75:seasonColor[month.value]);
 if(grove.visible){
 view();const a=orbit;
 grove.position.set(camera.position.x-sin(a)*2.55,camera.position.y-3.65,camera.position.z-cos(a)*2.55);grove.rotation.y=a;
 const width=5.1*Math.tan(camera.fov*PI/360)*camera.aspect;
 for(const [i,o] of grove.children.entries()){
 o.position.x=(i-2)*width/5;
 o.userData.speed+=(-19*o.rotation.z-3.45*o.userData.speed)*dt;
 o.rotation.z=clamp(o.rotation.z+dt*o.userData.speed,-.38,.38);
 }
 }
 for(const [i,o] of fleet.entries()){
 const v=o.userData.velocity;v.multiplyScalar(Math.exp(-dt*.46));v.x+=dt*.21*sin(clock*.77+i);v.z+=dt*.16*cos(clock*.67+i);
 o.position.addScaledVector(v,dt);
 const p=o.position;
 if(p.x<2.1){p.x=2.1;v.x=abs(v.x)*.72}
 const d=hypot(p.x/7.64,p.z/3.86);
 if(d>1){p.x/=d;p.z/=d;v.multiplyScalar(-.75)}
 p.y=.044+.022*sin(clock*2.25+i);o.rotation.z=.074*cos(clock*1.79+i);
 if(v.length()>.13){
 const diff=Math.atan2(-v.z,v.x)-o.rotation.y;o.rotation.y+=Math.atan2(sin(diff),cos(diff))*dt*2;
 }
 }
}
function paintSeason(dt){
 if(fw!==innerWidth||fh!==innerHeight){
 fw=innerWidth;fh=innerHeight;const px=Math.min(1.5,devicePixelRatio);
 fx.width=fw*px;fx.height=fh*px;brushFX.setTransform(px,0,0,px,0,0);fogDirty=true;
 }
 brushFX.clearRect(0,0,fw,fh);
 if(trip===0&&fold<3)foldPaper();
 if(trip===1)pane(dt);
 if(trip===2)fireflies(dt);
}
fx.onpointerdown=e=>{
 if(swipe)return;
 fx.setPointerCapture(e.pointerId);swipe={id:e.pointerId,x:e.x,y:e.y,X:e.x,Y:e.y,angle:orbit};
 if(trip===1){if(fogDirty)mist();clearMist()}
 if(trip===2)collect(e.x,e.y);
 if(trip===3)playWind(e.x,0);
};
fx.onpointermove=e=>{
 if(!swipe||swipe.id!==e.pointerId)return;
 const dx=e.x-swipe.x,dy=e.y-swipe.y;
 if(trip<0){orbit=swipe.angle-(e.x-swipe.X)*.006;dirty=true}
 if(trip===0&&fold===3)gust(e.x,e.y,dx,dy);
 
 if(trip===2)collect(e.x,e.y);
 if(trip===3)playWind(e.x,dx);
 swipe.x=e.x;swipe.y=e.y;
};
fx.onpointerup=e=>{
 if(!swipe||swipe.id!==e.pointerId)return;
 if(trip===0&&fold<3){
 const dx=e.x-swipe.X,dy=e.y-swipe.Y;
 if(fold===1?abs(dx)>34:dy< -34)nextFold();
 else tipFX(fold===1?'沿纸面横划一下':'从下向上划一下');
 }
 swipe=null;
};
fx.onpointercancel=()=>swipe=null;
$('#breeze').onclick=()=>{
 if(trip===0)nextFold();
 if(trip===1){mist();chime()}
 if(trip===2){
 if(!catchCount){tipFX('先轻触几只发光的萤火虫');return}
 resetFlies();liberate=clock;chime();tipFX('萤火回到了园中');
 }
 if(trip===3)for(let i=0;i<5;i++)setTimeout(()=>{if(trip===3)pluckStem(i,-1.5)},155*i);
};
// 同类摆件共享近景和远景两套网格。每次仅在相机跨过临界距离时替换，避免逐帧重建。
const modelLevels=new Map();
function addLevel(name,r,make){
 const near=cache[name];if(!near)return;
 const originalSeed=seed;make();const far=finish();seed=originalSeed;
 const pair={near,far,r};modelLevels.set(near,pair);modelLevels.set(far,pair);
}
function buildLevels(){
 addLevel('绣球',11,()=>{
 for(let j=0;j<13;j++){
 const a=j*2.4,r=.54*sqrt(j/13),x=r*cos(a),z=r*sin(a);
 blob(j%3===0?0xd39ac7:j%2?0xbeb2ef:0x8c9fdd,x,.75-r*.46,z,.21,.162,.213,a);
 blob(0x527346,x,.264,z,.237,.252,.253,a);
 }
 });
 addLevel('石灯',13,()=>{
 part(pole,stone,0,.46,0,.158,.943,.158);
 part(pole,stone,0,.105,0,.28,.21,.28);
 box(ink,0,.817,0,.546,.102,.546);
 box(0xffcb68,0,1.09,0,.38,.44,.38);
 for(const x of [-.19,0,.19])for(const z of [-.19,0,.19])if(x||z)box(wood,x,1.088,z,.044,.44,.044);
 box(ink,0,1.332,0,.776,.076,.776);
 for(let j=0;j<4;j++){
 const x=j<2?1:-1,z=j%3?1:-1,X=j===0||j===3?1:-1;
 tri([x*.389,1.367,z*.389],[X*.389,1.367,x*.389],[0,1.553,0],ink);
 }
 blob(gold,0,1.58,0,.081,.113,.081);
 });
 addLevel('竹林',15,()=>{
 seed=611;
 for(let j=0;j<10;j++){
 const x=between(-.84,.84),z=between(-.84,.84),h=between(3.2,5.3);
 box(0x617644,x,h*.5,z,.069,h,.069);
 for(let n=0;n<28;n++){
 const a=n*2.4,y=h*between(.44,1);
 tri([x,y,z],[x+.53*sin(a),y+.058,z+.53*cos(a)],[x+.83*sin(a+.21),y-.16,z+.83*cos(a+.21)],pick(greens));
 }
 }
 });
 for(const name of ['远松','远春樱','松','春樱','枫'])addLevel(name,name.startsWith('远')?13:22,()=>{
 const bark=0x593b32;
 line(bark,[0,-.1,0],[.34,1.6,0],.39,cube);line(bark,[.34,1.55,0],[-.15,3.45,0],.26,cube);
 for(let j=0;j<10;j++){
 const a=j*2.4,R=1.8-j*.15;
 line(bark,[.17,1.3+j*.19,0],[R*cos(a),2.05+j*.26,R*sin(a)],.124,cube);
 }
 });
 addLevel('塔',27,()=>{
 let y=.25;
 for(let j=0;j<5;j++){
 const w=1.23-.12*j;
 box(0xffdeb0,0,y+.64,0,1.8*w,1.28,1.8*w);
 for(const s of [-1,1])for(let n=-3;n<=3;n++){
 box(wood,s*w,y+.64,n*w/3,.094,1.28,.087);
 box(wood,n*w/3,y+.64,s*w,.084,1.28,.088);
 }
 y+=1.28;
 box(wood,0,y-.06,0,2*w+.23,.18,2*w+.23);
 for(let k=0;k<4;k++){
 const a=k*PI/2;
 const point=(u,v)=>{const x=u*w*1.51*(1-v),z=w*1.51*(1-v);return [x*cos(a)+z*sin(a),y+w*(.78*v*v+.26*u**6*(1-v)**4),z*cos(a)-x*sin(a)]};
 for(let n=-4;n<4;n++)for(let m=0;m<3;m++)quad(point(n/4,m/3),point((n+1)/4,m/3),point((n+1)/4,(m+1)/3),point(n/4,(m+1)/3),ink);
 }
 y+=w*.4;
 }
 part(leaf,gold,0,y+.75,0,.162,1.2,.162);
 });
}
function setDetail(){
 for(const o of scene.children){
 const level=modelLevels.get(o.geometry);
 if(!level||!o.visible)continue;
 const r=level.r*o.scale.x*(o.geometry===level.near?1.07:.93);
 o.geometry=camera.position.distanceToSquared(o.position)>r*r?level.far:level.near;
 }
}


buildLevels();
let savedMonth=0;
try{savedMonth=Number(localStorage.getItem('yunxi.month'))}catch{}
applyMonth([0,1,2,3].includes(savedMonth)?savedMonth:0);
// 春灯之约。复用四院印记和鱼谱，原存档无需重建。
const letter13=$('#titleScreen'),portal=$('#portal13'),page13=$('#page13');
const reduce13=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motifs=[
 'M17 53Q37 32 37 11M25 40L29 42M33 23l6 2M30 35Q10 31 12 15Q26 19 30 35ZM34 31Q40 17 53 21Q49 31 34 31ZM30 37Q47 37 47 53Q33 48 30 37Z',
 'M32 8V16M23 15H41V18Q59 29 41 42H23Q5 29 23 18ZM23 18H41M27 18Q18 29 27 42M37 18Q46 29 37 42M23 46H41M32 46V55M28 49V53M36 49V53',
 'M10 29H47Q44 47 29 47T10 29ZM46 32Q59 26 53 36Q50 40 43 40M15 50H48M22 24C15 17 29 16 24 10M33 24C25 18 43 17 37 10',
 'M32 24C13 3 2 34 23 34C1 49 34 62 32 40C34 62 63 44 41 34C64 29 46 7 35 24C48 3 15 2 32 24ZM32 28a4 4 0 1 0 .1 0'];
function sealArt(i,on){
 return '<svg class="stamp13'+(on?'':' empty')+'" viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="10" stroke-width="3"/><rect x="7" y="7" width="50" height="50" rx="7" stroke-width=".75"/><path d="'+motifs[i]+'"/></svg>';
}
for(let j=0;j<23;j++){
 const p=document.createElement('i');p.style.left=(-22+(j*53)%127)+'%';p.style.animationDelay=-j*.81+'s';p.style.animationDuration=10+j%7+'s';p.style.scale=.53+.31*(j%4);p.style.opacity=.53+.12*(j%4);$('#petals13').append(p);
}
const stopOrder=[0,2,3,1],yardNames=['清音','阿照','苏禾','小棠'],tasks=['合一支曲','做一盏灯','调一壶茶','养一盆花'];
const nextYard=()=>stopOrder.find(i=>!book.marks.includes(i));
let titleAge=0,showDone=false,restoreSound=0.72;
try{restoreSound=clamp(Number(localStorage.getItem('yunxi.gain')||.72)||.72,.05,1)}catch{}
function syncSound(){
 $('#titleSound').innerHTML=$('#sound svg').outerHTML.replace('id="wave"','');
 $('#titleSound').setAttribute('aria-label',playing?'关闭声音':'开启声音');
 if(volume&&playing)volume.gain.value=restoreSound;
}
function updateRoute(){
 const n=nextYard(),end=n===undefined;
 $('#route13 small').textContent='春灯之约　'+book.marks.length+' / 4';
 $('#route13 span').textContent=end?(book.celebrated?'重温灯会':'去赏飞灯'):'去'+sites[n][0]+' ›';
 $('#enter13 span').textContent=book.entered||book.marks.length?'继续游园':'入园';
}
function enterGarden(){
 if(!coverOn)return;
 closePage();coverOn=false;letter13.hidden=true;document.body.classList.remove('intro');
 orbit=.39;switchMode('view');flyIn=reduce13?0:1;dirty=true;chime();
 const first=!book.entered;book.entered=true;keep();updateRoute();
 hint(first?'点左上角赴约，或随处逛逛':'轻点池水唤鱼，轻触花树落英',6200);
}
function cinemaView(){
 const a=camera.aspect,vertical=a<=1,wide=a>1.3;
 let r=vertical?10.7:11.02,y=vertical?4.8:4,target=vertical?1.35:2.19,az=.39,shift=0;
 if(curtain){
 const t=reduce13?0:Math.min(sceneAge/12,1);
 az=.16+.46*t;y=3.05+1.42*t;target=2.62+t*2.38;r=vertical?10.85:11.35;
 }else{
 // 入园镜头从题签平滑移至玩家视点。
 const k=coverOn?1:flyIn*flyIn*(3-2*flyIn);
 az+=(vertical?-.072:-.12)*k+(reduce13?0:.055*sin(.134*titleAge)*k);
 shift=(vertical?-.012:wide?-.239:-.174)*k;
 target+=k*(vertical?2.21:.55);y+=k*(vertical?-.43:-.51);
 r+=k*(vertical?.15:.31);
 }
 camera.fov=vertical?76:63;camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[8]=shift;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.position.set(sin(az)*r,y,cos(az)*r);camera.lookAt(0,target,0);camera.updateMatrixWorld();
}
function returnTitle(){
 closePage();dismiss();switchMode('view');hint('',0);coverOn=true;titleAge=0;letter13.hidden=false;
 document.body.classList.add('intro');updateRoute();syncSound();dirty=true;
}
function closePage(){
 menuPage='';portal.hidden=true;document.body.classList.remove('panel13');
}
function panel(title,content){
 menuPage=title;flyIn=0;portal.hidden=false;document.body.classList.add('panel13');
 page13.innerHTML='<h2>'+title+'</h2>'+content;page13.scrollTop=0;
}
const plaque13=(text,id)=>'<button class="plaque" id="'+id+'"><span>'+text+'</span></button>';
function booklet(){
 const first=book.entered;
 panel('游园小笺','<p class="tale">今夜，照影池要放飞满园的灯。请去听竹院、云来茶舍、海棠圃和花灯巷，找四位老友各讨一枚印。你来时，灯会才开。</p><p class="sign">守园人　留</p><p>拖动看景，点池水引鱼。进入「漫游」后，点路面行走，点人物交谈。</p><p class="little">游园图能直达各院。想听景或做陶器，打开「闲趣」。</p>'+plaque13(coverOn?(first?'继续游园':'入园'):'知道了','goLetter'));
 $('#goLetter').onclick=coverOn?enterGarden:closePage;
}
function journal(){
 const m=nextYard(),done=m===undefined;
 panel('春灯之约','<p>'+(done?'四印已齐，照影池的灯正等你点亮。':'拜访四院，集齐四枚印，一同放飞天灯。')+'</p><div class="visits">'+stopOrder.map(i=>'<button data-yard="'+i+'">'+sealArt(i,book.marks.includes(i))+sites[i][0]+'<small>'+yardNames[i]+' · '+['合奏','扎灯','调茶','育花'][i]+'</small></button>').join('')+'</div><div class="record13"><span>院印 '+book.marks.length+' / 4</span><span>风铃 '+book.winds.length+' / 4</span><span>锦鲤 '+diary.counts.filter(Boolean).length+' / 6</span></div><p class="little">'+(done?'点印章可再访老友':'下一站，和'+yardNames[m]+tasks[m])+'</p>'+plaque13(done?(book.celebrated?'再赏飞灯':'共赏飞灯'):'前往'+sites[m][0],'visit13'));
 page13.querySelectorAll('[data-yard]').forEach(b=>b.onclick=()=>travel(Number(b.dataset.yard)));
 $('#visit13').onclick=done?festival:()=>travel(m);
}
const playPaths=[
 'M3 27Q27 0 48 28L60 17V43L48 30Q27 56 3 27ZM14 24v3M20 17Q30 28 20 38M22 17Q28 3 41 17M15 49H38',
 'M11 22L10 6 25 16Q32 14 39 16L54 6 53 22Q66 51 32 54Q-1 51 11 22ZM21 29v3M43 29v3M27 38q5 6 10 0M19 38H4M45 38H60',
 'M16 39L48 7Q55 1 58 9L25 46ZM19 38Q5 37 5 57Q18 49 24 45ZM30 55Q41 39 60 55',
 'M20 7H44M22 7C31 23 11 24 11 39Q11 58 32 56Q53 58 53 39C53 24 33 23 42 7ZM12 34H52M11 42H53M17 28H47',
 'M5 45L46 5Q56 0 59 13L19 54Q7 62 5 45ZM8 49L52 6M14 52L55 9M39 42V56Q27 61 31 54Q33 51 39 52M39 42L53 37V51Q41 56 45 49Q47 46 53 47',
 'M10 16Q33 5 55 18L51 52Q32 41 9 54ZM23 13L22 46M42 13L40 46M10 28L22 21L41 32L53 23M11 36L22 30L41 40L52 31'];
function leisure(){
 const list=[['垂钓','收集六种锦鲤','fishplay'],['逗猫','玩绣球和羽毛','catplay'],['听景','看云雨与飞花','studioOpen'],['陶花坊','拉坯与插花','kilnOpen'],['抚琴','听三首小曲','qin'],['四时游','纸舟与流萤','four']];
 panel('园中闲趣','<div class="pastimes">'+list.map(([n,t,id],i)=>'<button data-game="'+id+'"><svg viewBox="0 0 64 64"><path stroke-width="2.6" d="'+playPaths[i]+'"/></svg>'+n+'<small>'+t+'</small></button>').join('')+'</div>');
 page13.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{closePage();$('#'+b.dataset.game).click()});
}
function settings13(){
 const line=(n,id,a)=>'<div class="line13">'+n+'<button id="'+id+'">'+a+'</button></div>';
 panel('园中设置',line('声音','listen13',playing?'静音':'开启')+'<label class="line13">音量<input id="gain13" type="range" min="5" max="100" value="'+Math.round(restoreSound*100)+'"></label>'+line('时辰','light13',night?'天明':'入夜')+line('天色','sky13',raining?'放晴':'听雨')+line('玩法','guide13','游园小笺')+plaque13('返回标题','toTitle'));
 for(const [b,id] of [['listen13','sound'],['light13','time'],['sky13','weather']])$('#'+b).onclick=()=>{$('#'+id).click();settings13()};
 $('#gain13').oninput=e=>{restoreSound=Number(e.target.value)/100;if(playing)volume.gain.value=restoreSound;try{localStorage.setItem('yunxi.gain',restoreSound)}catch{}};
 $('#guide13').onclick=booklet;$('#toTitle').onclick=returnTitle;
}
function startShow(){
 curtain=true;sceneAge=0;showDone=false;hint('',0);document.body.classList.add('curtain');
 $('#ending13').hidden=false;$('#ending13').classList.remove('arrived');
 const blessing=['平安','欢喜','自在'].includes(book.wish)?book.wish:'顺心';
 const plant=flora.includes(book.flower)?book.flower:'海棠';
 $('#dedication p').textContent='你种的'+plant+'开了。愿你岁岁'+blessing+'。';
 if(playing)ring(0);
}
function unveil(){
 if(showDone)return;showDone=true;book.celebrated=true;keep();updateRoute();
 $('#ending13').classList.add('arrived');chime();
}
function leaveShow(){
 unveil();curtain=false;$('#ending13').hidden=true;document.body.classList.remove('curtain');orbit=.39;dirty=true;hint('游记已盖满四印，随时都可以再看灯会');
}
function chapterTick(dt){
 if(coverOn)titleAge+=dt;
 if(flyIn>0)flyIn=Math.max(0,flyIn-dt*.91);
 if(curtain){
 const k=Math.floor(sceneAge/.72);sceneAge+=dt;
 if(playing&&!looping&&Math.floor(sceneAge/.72)!==k&&k<12)ring([2,4,3,1,0,1,2,4,3,2,1,0][k]);
 if(sceneAge>=6.5)unveil();
 }
}
$('#titleSound').onclick=()=>$('#sound').click();
$('#return13').onclick=closePage;portal.onclick=e=>{if(e.target===portal)closePage()};
$('#enter13').onclick=enterGarden;$('#how13').onclick=booklet;
$('#book13').onclick=journal;$('#route13').onclick=()=>{const i=nextYard();if(i===undefined)festival();else travel(i)};
$('#play13').onclick=leisure;$('#options13').onclick=settings13;
$('#skip13').onclick=unveil;$('#finish13').onclick=leaveShow;
updateRoute();syncSound();hint('',0);

loop(last);
