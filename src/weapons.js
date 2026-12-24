// Weapon stats and models. Models point down -Z, origin at the pistol grip.
import * as THREE from 'three';import{RoundedBoxGeometry}from'three/addons/geometries/RoundedBoxGeometry.js';import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
import{toon,ink}from'./toon.js';
// dmg [near,far], range [start,end] metres, rpm, mag, reserve, reload s, hip spread rad, ads spread, recoil [up,side] rad, ads time, zoom, move multiplier
export const WEAPONS={
  roaster:{name:'Dry Roaster',cls:'Assault Rifle',dmg:[34,24],range:[18,45],rpm:680,mag:30,res:150,reload:1.9,hip:.042,ads:.0022,rec:[.0085,.0042],adsT:.22,zoom:1.35,move:.96,auto:1,head:1.5,snd:'ar'},
  crackler:{name:'Crackler-9',cls:'SMG',dmg:[29,17],range:[10,26],rpm:900,mag:32,res:160,reload:1.55,hip:.03,ads:.005,rec:[.0068,.0056],adsT:.16,zoom:1.25,move:1.05,auto:1,head:1.35,snd:'smg'},
  goober:{name:'Big Goober',cls:'LMG',dmg:[36,29],range:[24,60],rpm:600,mag:80,res:240,reload:3.9,hip:.058,ads:.0034,rec:[.0078,.0052],adsT:.36,zoom:1.35,move:.86,auto:1,head:1.45,snd:'lmg'},
  longshell:{name:'Longshell .50',cls:'Sniper',dmg:[105,98],range:[60,120],rpm:48,mag:5,res:30,reload:2.7,hip:.09,ads:.0001,rec:[.05,.01],adsT:.32,zoom:4.6,move:.9,auto:0,head:2,scope:1,snd:'sniper'},
  shaker:{name:'Salt Shaker',cls:'Shotgun',dmg:[19,4],range:[6,18],rpm:85,mag:7,res:42,reload:2.6,hip:.062,ads:.045,rec:[.034,.01],adsT:.2,zoom:1.15,move:1,auto:0,pellets:9,head:1.15,snd:'shotgun'},
  tapper:{name:'Tapper DMR',cls:'Marksman',dmg:[52,44],range:[30,70],rpm:300,mag:15,res:75,reload:2.1,hip:.055,ads:.0009,rec:[.018,.005],adsT:.26,zoom:3,move:.94,auto:0,head:2,scope:2,snd:'dmr'},
  pocket:{name:'Pocket Nut',cls:'Pistol',dmg:[34,20],range:[10,26],rpm:420,mag:12,res:60,reload:1.25,hip:.026,ads:.0045,rec:[.013,.005],adsT:.12,zoom:1.15,move:1.1,auto:0,head:1.5,pistol:1,snd:'pistol'}};
export const PRIMARIES=['roaster','crackler','goober','longshell','shaker','tapper'];
export const CAMOS={factory:{n:'Factory',b:'#3b3f4a',a:'#23252d',c:'#8a5a36'},ghillie:{n:'Snot Green',b:'#efeedd',a:'#63e01c',c:'#efeedd'},goop:{n:'Goop',b:'#7b4bc4',a:'#3f2374',c:'#a4f04a'},shell:{n:'Roasted',b:'#eda33a',a:'#8a4d1d',c:'#fbc566'},gold:{n:'Gold',b:'#f7c933',a:'#c08a12',c:'#ffe58a'},pink:{n:'Beanie',b:'#f58a9b',a:'#9a72bd',c:'#fff1f3'}};
const M=new THREE.Matrix4();
// seg: bevel steps on boxes. done(cell) splits the result into map tiles so off-screen ones can be skipped.
export function builder(seg=2){const gs=[];const put=(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g=g.index?g.toNonIndexed():g;const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');g.applyMatrix4(M.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));gs.push(g);};
  return{box:(c,w,h,d,x,y,z,rx,ry,rz,r=.004)=>put(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.1,h/2.1,d/2.1)),c,x,y,z,rx,ry,rz),
    cyl:(c,r,l,x,y,z,r2=r,n=14)=>put(new THREE.CylinderGeometry(r2,r,l,n),c,x,y,z,-Math.PI/2),
    cylY:(c,r,l,x,y,z,r2=r,n=14)=>put(new THREE.CylinderGeometry(r2,r,l,n),c,x,y,z),
    cylX:(c,r,l,x,y,z,n=12)=>put(new THREE.CylinderGeometry(r,r,l,n),c,x,y,z,0,0,Math.PI/2),
    tor:(c,R,r,x,y,z,rx=0,arc=6.2832)=>put(new THREE.TorusGeometry(R,r,8,22,arc),c,x,y,z,rx),
    sph:(c,r,x,y,z,sx=1,sy=1,sz=1)=>{const g=new THREE.SphereGeometry(r,18,12);g.scale(sx,sy,sz);put(g,c,x,y,z);},
    ext:(c,pts,w,x=0,y=0,z=0,bev=.003)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:w-2*bev,bevelSize:bev,bevelThickness:bev,bevelSegments:1,curveSegments:6});g.translate(0,0,-(w-2*bev)/2);g.rotateY(Math.PI/2);put(g,c,x,y,z);},
    geo:put,done:cell=>{if(!cell)return mergeGeometries(gs);const by={};for(const g of gs){g.computeBoundingSphere();const c=g.boundingSphere.center;(by[Math.floor(c.x/cell)+','+Math.floor(c.z/cell)]??=[]).push(g);}return Object.values(by).map(l=>mergeGeometries(l));}};}
// ext(): points are [z,y] in weapon space (forward = -z), extruded across x.
export const HOLD={roaster:[0,.012,-.27],crackler:[0,.0,-.2],goober:[0,.0,-.3],longshell:[0,.01,-.3],shaker:[0,.012,-.33],tapper:[0,.012,-.31],pocket:[-.012,-.03,.012]};
export const MUZZLE={roaster:[0,.062,-.6],crackler:[0,.055,-.4],goober:[0,.06,-.68],longshell:[0,.062,-.93],shaker:[0,.066,-.67],tapper:[0,.062,-.74],pocket:[0,.056,-.19]};
export const SIGHT={roaster:.128,crackler:.118,goober:.138,longshell:.135,shaker:.098,tapper:.136,pocket:.0835};
const cache={};
export function weaponGeo(id,camo='factory'){const key=id+camo;if(cache[key])return cache[key];
  const k=CAMOS[camo],B=k.b,A=k.a,C=k.c,D='#1c1d23',G='#5e636f',b=builder();
  const grip=(z=0,c=C)=>{b.ext(c,[[-.018,.02],[.022,.02],[.05,-.085],[.012,-.092]],.03,0,0,z);b.box(A,.032,.008,.044,0,-.09,z+.03,.0);};
  const guard=(z=-.045)=>b.tor(A,.026,.0042,0,.0,z,0).valueOf;
  const trig=()=>{b.ext(D,[[-.075,.022],[-.075,-.012],[-.055,-.024],[-.018,-.024],[-.018,-.017],[-.052,-.017],[-.068,-.008],[-.068,.022]],.012);b.box(G,.006,.026,.006,0,.002,-.038,.25);};
  const rail=(z0,z1,y)=>{b.box(D,.022,.008,Math.abs(z1-z0),0,y,(z0+z1)/2);for(let z=z0;z>z1;z-=.02)b.box(G,.024,.006,.008,0,y+.006,z-.006,0,0,0,.001);};
  const dot=(z,y)=>{b.box(A,.034,.012,.05,0,y+.006,z);b.box(D,.004,.04,.034,-.019,y+.03,z);b.box(D,.004,.04,.034,.019,y+.03,z);b.box(D,.042,.005,.034,0,y+.051,z);};
  const scope=(z,y,l,r)=>{b.cyl(D,r,l,0,y,z);b.cyl(A,r*1.35,l*.2,0,y,z-l*.52,r*1.45,18);b.cyl(A,r*1.3,l*.16,0,y,z+l*.5,r*1.2,18);b.cyl('#7fd0f0',r*1.2,.004,0,y,z-l*.622);b.cylY(G,r*.55,.03,0,y+r+.008,z);b.cylX(G,r*.55,.03,r+.008,y,z);b.box(A,.022,.03,.02,0,y-r-.008,z-l*.25);b.box(A,.022,.03,.02,0,y-r-.008,z+l*.25);};
  if(id=='roaster'){grip();trig();b.box(B,.046,.058,.25,0,.05,-.05);b.box(A,.05,.03,.2,0,.028,-.06);b.ext(A,[[-.09,.03],[-.155,.03],[-.175,-.05],[-.2,-.125],[-.145,-.14],[-.118,-.06]],.028);for(const y of[-.03,-.06,-.09])b.box(G,.031,.004,.05,0,y,-.14-(-y-.03)*.45,.32);
    b.box(C,.05,.052,.22,0,.052,-.285,0,0,0,.012);for(let i=0;i<4;i++)b.box(D,.053,.014,.028,0,.056,-.215-i*.046);b.cyl(D,.011,.2,0,.062,-.48);b.cyl(A,.017,.055,0,.062,-.57,.015);for(let i=0;i<2;i++)b.box(D,.036,.01,.008,0,.062,-.56-i*.018);
    rail(.05,-.38,.086);dot(-.07,.092);b.box(G,.014,.012,.05,0,.097,-.345);b.box(D,.024,.03,.06,0,.056,.1);b.ext(B,[[.11,.082],[.29,.084],[.295,-.045],[.255,-.045],[.215,.02],[.11,.032]],.038);b.box(D,.042,.135,.014,0,.02,.297);b.box(G,.012,.012,.03,.028,.066,-.01);b.box(D,.004,.024,.06,.0245,.055,-.055);}
  if(id=='crackler'){grip();trig();b.box(B,.044,.06,.24,0,.048,-.055,0,0,0,.012);b.ext(A,[[-.075,.02],[-.118,.02],[-.135,-.06],[-.135,-.17],[-.092,-.17],[-.092,-.06]],.026);b.cyl(C,.028,.13,0,.05,-.225,.026,10);for(let i=0;i<4;i++)b.cyl(D,.0295,.008,0,.05,-.18-i*.028);b.cyl(D,.0125,.09,0,.055,-.335);b.cyl(A,.019,.05,0,.055,-.378);
    rail(.04,-.16,.082);dot(-.05,.084);b.box(D,.012,.012,.22,.018,.07,.15);b.box(D,.012,.012,.22,-.018,.07,.15);b.box(A,.05,.1,.016,0,.03,.262);b.box(G,.034,.012,.02,-.02,.07,-.13);}
  if(id=='goober'){grip();trig();b.box(B,.06,.078,.34,0,.05,-.08);b.box(A,.066,.03,.3,0,.092,-.07);b.box(C,.13,.11,.12,-.01,-.045,-.13,0,0,0,.016);b.box(A,.136,.02,.126,-.01,.004,-.13);for(let i=0;i<5;i++)b.cylX('#e0b23a',.007,.05,-.045+i*.004,.022+i*.011,-.13);
    b.box(A,.052,.04,.2,0,.035,-.35);b.cyl(D,.0135,.34,0,.06,-.47);b.cyl(G,.021,.2,0,.06,-.42,.021,8);b.cyl(A,.02,.07,0,.06,-.65,.016);for(const s of[1,-1])b.cyl(G,.006,.2,s*.02,.018,-.44);rail(.05,-.18,.108);dot(-.05,.103);b.ext(B,[[.09,.085],[.28,.08],[.29,-.06],[.24,-.055],[.18,.01],[.09,.015]],.044);b.box(D,.048,.145,.016,0,.01,.292);b.tor(G,.03,.005,0,.12,-.24,0,3.14);}
  if(id=='longshell'){b.ext(C,[[-.42,.045],[.06,.05],[.13,.03],[.18,.072],[.33,.07],[.335,-.06],[.27,-.055],[.17,-.03],[.075,-.085],[.03,-.075],[.02,.0],[-.42,.012]],.044,0,0,0,.006);trig();b.box(B,.04,.042,.3,0,.062,-.05);b.cyl(D,.0135,.56,0,.062,-.46,.011);b.box(A,.042,.03,.075,0,.062,-.77);for(const z of[-.75,-.785])b.box(D,.046,.012,.01,0,.062,z);b.cyl(D,.012,.13,0,.062,-.86);
    b.box(A,.03,.07,.07,0,-.015,-.1);scope(-.03,.135,.27,.019);b.cylX(G,.006,.055,.04,.06,.055);b.sph(D,.013,.07,.055,.055);b.box(D,.05,.12,.018,0,.005,.34);b.box(B,.03,.025,.12,0,.083,.245);for(const s of[1,-1])b.cyl(G,.006,.2,s*.022,.018,-.38);}
  if(id=='shaker'){grip();trig();b.box(B,.044,.062,.22,0,.046,-.06);b.cyl(D,.0155,.46,0,.066,-.42);b.cyl(A,.014,.38,0,.032,-.38);b.box(C,.05,.044,.15,0,.034,-.33,0,0,0,.014);for(let i=0;i<5;i++)b.box(A,.052,.03,.006,0,.03,-.28-i*.024);b.box(A,.02,.05,.018,0,.05,-.56);b.ext(C,[[.05,.07],[.27,.05],[.28,-.075],[.23,-.07],[.05,.012]],.04,0,0,0,.006);b.box(D,.044,.13,.014,0,-.01,.282);b.sph('#e8622d',.005,0,.088,-.64);b.cyl(A,.019,.03,0,.066,-.655);for(let i=0;i<4;i++)b.cylY(i%2?'#d8232f':'#e0b23a',.009,.045,-.031,.055,-.0-i*.024);}
  if(id=='tapper'){grip();trig();b.box(B,.044,.054,.25,0,.05,-.055);b.box(A,.028,.11,.06,0,-.04,-.13,.1);b.box(C,.046,.046,.27,0,.05,-.31,0,0,0,.012);for(let i=0;i<5;i++)b.box(D,.049,.01,.03,0,.054,-.22-i*.046);b.cyl(D,.0115,.28,0,.062,-.58);b.cyl(A,.017,.06,0,.062,-.71);rail(.05,-.38,.083);scope(-.04,.136,.19,.017);b.ext(B,[[.07,.08],[.28,.08],[.285,-.05],[.245,-.05],[.2,.012],[.07,.02]],.036);b.box(D,.04,.138,.014,0,.015,.287);}
  if(id=='pocket'){b.ext(C,[[-.022,.03],[.026,.03],[.052,-.085],[.008,-.09]],.03);trig();b.box(B,.03,.034,.2,0,.057,-.075);b.box(A,.028,.02,.17,0,.034,-.065);b.cyl(D,.009,.02,0,.056,-.18);for(let i=0;i<4;i++)b.box(D,.032,.024,.004,0,.058,.003+i*.0085-.012);b.box(D,.006,.009,.006,0,.078,-.165);b.box(D,.016,.009,.008,0,.078,.015);b.box(A,.032,.01,.046,0,-.092,.032);}
  return cache[key]=b.done();}
let wm,wi;
export function weaponMesh(id,camo,o={}){wm??=toon({vertexColors:true});wi??=ink(1.5,'#17121a',.005);const g=new THREE.Group(),m=new THREE.Mesh(weaponGeo(id,camo),wm);g.add(m,new THREE.Mesh(m.geometry,wi));m.castShadow=!o.view;return g;}
