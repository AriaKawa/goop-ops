// Loads the sculpted .glb operators and animates them procedurally (leg/arm IK, recoil, hops, deaths).
import{MeshoptSimplifier as MS}from'meshoptimizer';import * as THREE from 'three';import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';import{clone}from'three/addons/utils/SkeletonUtils.js';
import{toon,ink}from'./toon.js';import{weaponMesh,HOLD,WEAPONS}from'./weapons.js';
export const ROSTER={
  peanut:{name:'TheBurntPeanut',bio:'All shell, no limbs. Small target, quick feet, despite having none.',hp:95,speed:1.05,eye:1.34,r:.22,col:'#fbb94f'},
  cloakzy:{name:'Cloakzy',bio:'Backwards cap, forwards aim. Snaps to the sights faster.',hp:100,speed:1,eye:1.68,r:.2,adsK:.85,col:'#5a68b8'},
  hutch:{name:'HutchMF',bio:'A wall with a beard. Soaks up bullets, in no hurry.',hp:135,speed:.9,eye:1.62,r:.36,col:'#a2a2a6'},
  gingy:{name:'Gingy',bio:'Pink beanie, full backpack. Carries extra grenades.',hp:100,speed:1.02,eye:1.55,r:.18,nades:3,col:'#f58a9b'},
  summit:{name:'Summit1G',bio:'Half asleep until the last bullet. Steadier recoil.',hp:100,speed:1,eye:1.65,r:.2,recK:.78,col:'#d8232f'},
  coconut:{name:'CoconutB',bio:'Head like a coconut, because it is one. Heals sooner.',hp:105,speed:.99,eye:1.7,r:.21,regen:.65,col:'#d08a48'},
  gimmick:{name:'Gimmick',bio:'The moustache does the talking. Reloads quicker.',hp:100,speed:1,eye:1.62,r:.2,relK:.8,col:'#8d74ad'}};
export const IDS=Object.keys(ROSTER);const tpl={};
export async function loadChars(models,prog){const L=new GLTFLoader();let n=0;for(const id of IDS){const g=await L.parseAsync(await models(id),'');let mesh;g.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});mesh.geometry.computeBoundingSphere();await MS.ready;const G=mesh.geometry,lo=new THREE.BufferGeometry();for(const k in G.attributes)lo.setAttribute(k,G.attributes[k]);const ix=new Uint32Array(G.index.array),po=G.attributes.position;const[li]=MS.simplify(ix,new Float32Array(po.array),3,Math.floor(ix.length*.22/3)*3,.02,[]);lo.setIndex(new THREE.BufferAttribute(li,1));lo.boundingSphere=G.boundingSphere;tpl[id]={scene:g.scene,geo:G,lo};prog?.(++n/IDS.length);await new Promise(r=>setTimeout(r));}}
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),a=V(),b=V(),c=V(),d=V(),q1=Q(),q2=Q(),UP=new THREE.Vector3(0,1,0),X=new THREE.Vector3(1,0,0);
const damp=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-k*dt));
// first-person hands: cut the forearm + hand out of the operator's own mesh
const handCache={};export function fpHand(id,side){const k=id+side;if(k in handCache)return handCache[k];if(id=='peanut')return handCache[k]=null;const t=tpl[id],g=t.geo,sk=[];t.scene.traverse(o=>{if(o.isSkinnedMesh)sk.push(...o.skeleton.bones);});
  const want=new Set(sk.map((o,i)=>['upperArm'+side,'lowerArm'+side,'hand'+side].includes(o.name)?i:-1)),J=g.attributes.skinIndex,W=g.attributes.skinWeight,P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,I=g.index.array;
  const ok=i=>{let s=0;for(let k=0;k<4;k++)if(want.has(J.getComponent(i,k)))s+=W.getComponent(i,k);return s>.5;};
  const bone=n=>{const o=sk.find(b=>b.name==n);const p=V();while(o&&p){let q=o;p.set(0,0,0);while(q){p.add(q.position);q=q.parent?.isBone?q.parent:null;}return p;}};const w=bone('hand'+side),s=side=='L'?1:-1;
  const al=new THREE.Vector3(.68*s,-.72,.1).normalize(),ou=new THREE.Vector3(.72*s,.68,0);ou.addScaledVector(al,-ou.dot(al)).normalize();const th=V().crossVectors(al,ou).multiplyScalar(s);
  const pos=[],nor=[],col=[],f=(at,i,arr,o)=>{a.fromBufferAttribute(at,i);if(o)a.sub(o);arr.push(a.dot(ou)*-s,a.dot(th),-a.dot(al));}; // hand space: x=back of hand, y=thumb, -z=along fingers
  for(let i=0;i<I.length;i+=3)if(ok(I[i])&&ok(I[i+1])&&ok(I[i+2]))for(let k=0;k<3;k++){const v=I[i+(s>0?k:k)];f(P,v,pos,w);f(N,v,nor);col.push(C.getX(v),C.getY(v),C.getZ(v));}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));o.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=new THREE.Mesh(o,toon({vertexColors:true},.2));const G=new THREE.Group();G.add(m,new THREE.Mesh(o,ink(1.4,'#17121a',.004)));return handCache[k]=G;}
export class Char{
  constructor(id,o={}){this.id=id;this.root=clone(tpl[id].scene);this.B={};this.rest={};let mesh;this.root.traverse(n=>{if(n.isBone){this.B[n.name]=n;this.rest[n.name]=n.position.clone();}if(n.isSkinnedMesh)mesh=n;});this.root.rotation.order='YXZ';
    this.mat=toon({vertexColors:true},.3);mesh.material=this.mat;mesh.castShadow=true;mesh.receiveShadow=false;const k=new THREE.SkinnedMesh(mesh.geometry,ink(o.enemy?2.1:1.5,o.enemy?'#a3121c':'#17121a'));k.bind(mesh.skeleton,mesh.bindMatrix);mesh.boundingSphere=k.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.3);mesh.parent.add(k);this.mesh=mesh;this.line=k;
    this.gun=new THREE.Group();this.root.add(this.gun);this.ph=Math.random()*6;this.t=Math.random()*9;this.cr=0;this.rec=0;this.spd=0;this.lean=0;this.mv=new THREE.Vector2();this.blink=2;this.hurt=0;this.mouth=.6;this.dead=0;this.air=0;this.legs=!!this.B.footL;this.setGun(o.gun??'roaster',o.camo);}
  setGun(id,camo='factory'){if(this.gid==id&&this.camo==camo)return;this.gid=id;this.camo=camo;this.gun.clear();this.gm=weaponMesh(id,camo);this.gm.rotation.y=Math.PI;this.gun.add(this.gm);}
  wp(n,v){let o=this.B[n];v.setFromMatrixPosition(o.matrixWorld);return v;}
  aim(n,dir,rest){const B=this.B[n];B.parent.getWorldQuaternion(q1);d.copy(dir).normalize().applyQuaternion(q1.invert());B.quaternion.setFromUnitVectors(rest,d);B.updateMatrixWorld(true);}
  limb(u,l,e,tgt,pole){const ru=this.rest[l],rl=this.rest[e];let L1=ru.length(),L2=rl.length();const p=this.wp(u,V()),D=V().copy(tgt).sub(p);let dist=D.length();const st=Math.min(1.45,Math.max(1,dist/((L1+L2)*.985)));L1*=st;L2*=st;this.B[l].position.copy(ru).multiplyScalar(st);this.B[e].position.copy(rl).multiplyScalar(st);
    dist=Math.min(dist,(L1+L2)*.999);D.normalize();const ca=Math.max(-1,Math.min(1,(L1*L1+dist*dist-L2*L2)/(2*L1*dist)));const P=V().copy(pole).addScaledVector(D,-pole.dot(D)).normalize();const k=V().copy(D).multiplyScalar(ca*L1).addScaledVector(P,Math.sqrt(1-ca*ca)*L1);
    this.aim(u,k,V().copy(ru).normalize());const kp=this.wp(l,V());this.aim(l,V().copy(tgt).sub(kp),V().copy(rl).normalize());}
  // s:{pos,yaw,pitch,vx,vz (local right/forward),crouch,ground,ads,reload(0..1 or 0),sprint,cheer}
  update(dt,s){const R=this.root,B=this.B,r=this.rest;this.t+=dt;R.position.copy(s.pos);this.mat.userData.flash.value=Math.max(0,this.hurt*.75);this.hurt=Math.max(0,this.hurt-dt*6);this.mat.userData.flashCol.value.set('#ff5a4a');
    this.rec=Math.max(0,this.rec-dt*9);this.blink-=dt;if(this.blink<-.12)this.blink=1.2+Math.random()*3.5;
    if(s.dead){this.dead=Math.min(1,this.dead+dt*2.4);const e=1-(1-this.dead)**2,bo=this.dead<1?0:0;R.rotation.set(-e*1.5*(this.fall??1),s.yaw+Math.PI,0);R.position.y+=Math.sin(e*Math.PI)*.35+(this.id=='hutch'?.22:.12)*e;if(B.lids)B.lids.rotation.x=1.0*e;B.mouth.scale.set(1,1.4,1);this.gun.visible=false;if(this.legs)for(const k of['L','R']){for(const n of['lowerArm','hand','lowerLeg','foot']){B[n+k].position.copy(r[n+k]);B[n+k].quaternion.identity();}B['upperArm'+k].rotation.set(0,0,(k=='L'?1:-1)*e*1.1);B['lowerArm'+k].rotation.set(0,0,0);B['upperLeg'+k].rotation.set(-.5*e,0,(k=='L'?1:-1)*.25*e);B['lowerLeg'+k].rotation.set(.7*e,0,0);}else{B.spine.rotation.x=.4*e;B.chest.rotation.x=.5*e;B.head.rotation.x=.4*e;}return;}
    this.dead=0;this.gun.visible=true;R.rotation.set(0,s.yaw+Math.PI,0);
    this.cr=damp(this.cr,s.crouch?1:0,12,dt);this.mv.x=damp(this.mv.x,s.vx,10,dt);this.mv.y=damp(this.mv.y,s.vz,10,dt);const v=Math.hypot(this.mv.x,this.mv.y);this.air=damp(this.air,s.ground?0:1,12,dt);this.ph+=dt*(v>.3?3.2+v*1.55:0);const run=Math.min(1,v/5),P=s.pitch;
    const talk=Math.max(this.rec>.1?1:0,s.cheer?.7+.3*Math.sin(this.t*9):0);this.mouth=damp(this.mouth,.62+talk*.7,14,dt);B.mouth.scale.set(1+talk*.08,this.mouth,1);B.lids.rotation.x=this.blink<0?1.15:s.ads?.22:-.12;
    if(!this.legs){ // the peanut hops
      const h=Math.abs(Math.sin(this.ph*.8)),sq=v>.3?(h<.25?(.25-h)*.7:0):Math.sin(this.t*2.4)*.012;B.hips.position.set(0,r.hips.y+h*.16*run,0);const sy=1-sq-this.cr*.3+this.air*.06,sx=1/Math.sqrt(Math.max(.4,sy));B.hips.scale.set(sx,sy,sx);const ln=this.mv.y*.035;
      B.hips.rotation.set(ln*.7,0,this.mv.x*.03);B.spine.rotation.set(ln*.5+this.cr*.25-Math.sin(this.ph*1.6)*.05*run,0,Math.sin(this.t*1.7)*.02);B.chest.rotation.set(-this.cr*.2-P*.18,0,Math.sin(this.ph*.8)*.05*run);B.head.rotation.set(-P*.55-this.cr*.12-this.rec*.12,0,Math.sin(this.t*1.7+1)*.03);
      const e=s.cheer?Math.abs(Math.sin(this.t*5))*.25:0;this.gun.position.set(-.33,(.8+Math.sin(this.t*2.2)*.018)*(1-this.cr*.28)+h*.1*run+e,.16-this.rec*.07);this.gun.rotation.set(-P-this.rec*.12+(s.sprint?.4:0)+(s.reload?Math.sin(s.reload*Math.PI)*.7:0),s.sprint?.5:0,s.reload?Math.sin(s.reload*Math.PI)*.8:Math.sin(this.t*2)*.03);return;}
    const drop=this.cr*.36+Math.abs(Math.sin(this.ph))*.035*run,hy=r.hips.y;B.hips.position.set(Math.sin(this.ph)*.018*run,hy*(1-drop*.95)-(v>.3?.03:.012),-this.cr*.06);const stance=s.cheer?0:.5;
    B.hips.rotation.set(run*.06+this.cr*.12,-stance*.45+Math.sin(this.ph)*.08*run,0);B.spine.rotation.set(.04+run*.07+this.cr*.12,-stance*.3,Math.sin(this.t*1.8)*.008);B.chest.rotation.set(-P*.4+.02+Math.sin(this.t*2)*.012,-stance*.35,0);
    B.head.rotation.set(-P*.5-.03-this.cr*.2-run*.09-this.rec*.05,stance*1.05,s.ads?-.16:Math.sin(this.t*1.3)*.02);R.updateMatrixWorld(true);
    // legs
    const M=R.matrixWorld,scale=hy/.9;for(const[k,sg,o]of[['L',1,0],['R',-1,Math.PI]]){const p=this.ph+o,sw=Math.sin(p),lift=Math.max(0,Math.cos(p));const st=(v>.3?.09+Math.min(v,6.5)*.055:0)*scale,dx=v>.01?-this.mv.x/v:0,dz=v>.01?this.mv.y/v:0;
      a.set(r['upperLeg'+k].x*1.12+dx*sw*st+(v>.3?0:0),.085+lift*.17*run*scale+this.air*.16,(sg>0?.09:-.09)*(1-run)*stance*2+dz*sw*st-this.air*(sg>0?-.08:.16)+this.cr*(sg>0?.14:-.12));a.applyMatrix4(M);c.set(r['upperLeg'+k].x*.8+sg*this.cr*.5,.1,1).transformDirection(M);this.limb('upperLeg'+k,'lowerLeg'+k,'foot'+k,V().copy(a),V().copy(c));
      B['foot'+k].parent.getWorldQuaternion(q1);R.getWorldQuaternion(q2);B['foot'+k].quaternion.copy(q1.invert()).multiply(q2).multiply(q1.setFromAxisAngle(X,(v>.3?-Math.min(0,sw)*0+(sw<0?-sw*.6*lift:0):0)+this.air*.5));}
    // weapon + arms
    const pist=WEAPONS[this.gid].pistol,sh=r.chest.y+r.spine.y+hy*(1-drop*.95)+r.upperArmL.y-this.cr*.03,fat=this.id=='hutch';const g=this.gun;
    if(s.cheer){const up=Math.sin(this.t*7)*.07;g.position.set(-.33,sh+.42+up,.12);g.rotation.set(-1.25,0,.1);g.updateMatrixWorld(true);a.set(-.33,sh+.38+up,.1).applyMatrix4(M);c.set(-1,-.2,-.3).transformDirection(M);this.limb('upperArmR','lowerArmR','handR',V().copy(a),V().copy(c));a.set(.4,sh+.36-up,.08).applyMatrix4(M);c.set(1,-.2,-.3).transformDirection(M);this.limb('upperArmL','lowerArmL','handL',V().copy(a),V().copy(c));return;}
    const rl=s.reload?Math.sin(Math.min(1,s.reload)*Math.PI):0;const sp=s.sprint&&!s.reload?1:0;this.spd=damp(this.spd,sp,10,dt);
    g.position.set((pist?-.05:-.115)+this.spd*.05,sh+(pist?.03:-.075)+(s.ads?.05:0)-this.spd*.1-rl*.06+P*.1,(pist?.36:fat?.36:.2)-this.rec*.06-this.spd*.03);g.rotation.set(-P+this.rec*-.07+this.spd*.45+rl*-.25,this.spd*.75,rl*.55);g.updateMatrixWorld(true);
    a.set(.012,-.05,-.035).applyMatrix4(g.matrixWorld);c.set(-.8,-1,-.35).transformDirection(M);this.limb('upperArmR','lowerArmR','handR',V().copy(a),V().copy(c));
    const H=HOLD[this.gid];a.set(-H[0]+.02,H[1]-.03-rl*.12,-H[2]-.04-rl*.12);a.applyMatrix4(g.matrixWorld);c.set(.75,-1,-.1).transformDirection(M);this.limb('upperArmL','lowerArmL','handL',V().copy(a),V().copy(c));}
  muzzle(v,m){v.set(-m[0],m[1],-m[2]);this.gun.updateWorldMatrix(true,false);return v.applyMatrix4(this.gun.matrixWorld);}
  // lighter mesh for anyone far away
  lod(far){if(far==!!this.far)return;this.far=far;this.mesh.geometry=this.line.geometry=far?tpl[this.id].lo:tpl[this.id].geo;}
  dispose(){this.root.removeFromParent();this.mat.dispose();this.line.material.dispose();this.mesh.skeleton.dispose();}
}
