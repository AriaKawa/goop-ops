// The gun in your hands: springs for recoil and sway, key frames for handling, light taken from where you stand.
import*as THREE from'three';import{WEAPONS,viewGun,HOLD,MUZZLE,SIGHT}from'./weapons.js';import{fpHand}from'./chars.js';import{viewEnv}from'./toon.js';import{audio}from'./audio.js';
import{damp,cl,ez,kf,spring,push,RIG,PORT,rest,rack,cycle,reloadPose,inspect}from'./anim.js';
// shove per shot: back, up, pitch, yaw, roll
const KICK={roaster:[1.75,.16,2.5,.8,1.7],crackler:[1.3,.12,1.9,1,1.9],goober:[2.2,.24,2.5,1.2,2.4],longshell:[3.8,.55,7.6,.9,3],shaker:[3.7,.5,7,1,2.8],tapper:[2.6,.3,4.4,.7,2.1],pocket:[1.6,.26,5.6,.8,2]};
const X0=new THREE.Vector3(0,0,1);const LO=[-.018,-.052,.052],RO=[.012,-.018,.05],Q=new THREE.Quaternion(),V=new THREE.Vector3(),E=new THREE.Euler();
export class ViewModel{
  constructor(sc){this.sc=sc;this.root=new THREE.Group();sc.add(this.root);this.light=new THREE.DirectionalLight('#fff3dc',2.4);this.light.position.set(-1.5,3,1.5);sc.add(this.light);
    this.z=spring(430,25);this.y=spring(380,21);this.rx=spring(310,17);this.ry=spring(260,14);this.rz=spring(250,13);this.sx=spring(190,17);this.sy=spring(190,17);this.fy=spring(150,13);this.lean=spring(90,13);this.ch=spring(120,4);this.cx=spring(120,4);
    // camera punch
    this.cp=spring(420,22);this.cr=spring(300,17);this.cf=spring(260,20);this.t=0;this.last=9;this.bob=0;this.n=0;this.sp=0;this.env=1;this.smoke=0;}
  drop(o){if(!o)return;o.g.removeFromParent();o.gun.free();}
  clear(){this.drop(this.cur);this.drop(this.old);this.cur=this.old=null;this.root.clear();}
  set(a,first){if(this.old)this.drop(this.old);this.old=this.cur;if(this.old){this.old.t=0;if(first){this.drop(this.old);this.old=null;}}
    const g=new THREE.Group(),id=a.gun.id,gun=viewGun(id,a.camo,viewEnv);g.add(gun);const o=this.cur={g,gun,id,t:0,first};this.root.add(g);const R=fpHand(a.id,'R'),L=fpHand(a.id,'L');
    if(R){R.position.set(.012,-.045,.068);R.rotation.set(.42,.2,0,'YXZ');g.add(R);const h=HOLD[id];L.position.set(h[0]+LO[0],h[1]+LO[1],h[2]+LO[2]);L.quaternion.setFromEuler(new THREE.Euler(.5,-.62,0,'YXZ')).multiply(Q.setFromAxisAngle(V.set(0,0,1),Math.PI/2));o.L=L;o.R=R;o.l0=L.position.clone();o.q0=L.quaternion.clone();o.r0=R.position.clone();g.add(L);}
    this.ins=0;this.last=9;this.cyc=-1;this.rk=first?0:-1;this.n=0;}
  get muzzleReady(){return this.cur;}
  fire(a,W){const k=KICK[a.gun.id],A=1-a.ads*.3,c=a.crouch?.85:1,s=()=>Math.random()<.5?-1:1,r=()=>.75+Math.random()*.5;this.z.v+=k[0]*A*r();this.y.v+=k[1]*A*c;this.rx.v+=k[2]*(1-a.ads*.72)*c*r();this.ry.v+=k[3]*s()*(1-a.ads*.6)*r();this.rz.v+=k[4]*s()*(1-a.ads*.35)*r();
    const h=W.scope==1||W.pellets?1:W.auto?.42:.62;this.cp.v+=.17*h;this.cr.v+=.38*h*s();this.cf.v+=h*26;this.ch.v+=2.4*s()*h+1.5*h;this.cx.v+=2*h;this.last=0;this.ins=0;this.cyc=W.scope==1||W.pellets?0:-1;this.ej=0;this.rk=-1;this.n++;this.smoke=Math.min(1,this.smoke+(W.auto?.13:.5));viewEnv.uFire.value=1;this.vf=.05;}
  look(dx,dy){this.lx=cl((this.lx||0)+dx*.00045,-.06,.06);this.ly=cl((this.ly||0)+dy*.00045,-.06,.06);}
  jump(){this.fy.v-=.55;this.rx.v-=.7;}
  land(v){this.fy.v-=cl(v*.11,.1,1.5);this.rx.v-=cl(v*.16,.1,1.7);this.cr.v+=(Math.random()-.5)*.2;}
  hurt(){this.cr.v+=(Math.random()<.5?-1:1)*.55;this.cp.v+=.12;this.rz.v+=(Math.random()-.5)*1.6;}
  // view-space point on the gun to world space, allowing for the two cameras' different fields of view
  world(p,o,G){if(!this.cur)return o.copy(G.cam.position);this.cur.g.updateWorldMatrix(true,false);o.set(...p).applyMatrix4(this.cur.g.matrixWorld);const k=Math.tan(G.cam.fov*Math.PI/360)/Math.tan(G.vc.fov*Math.PI/360);o.x*=k;o.y*=k;return o.applyMatrix4(G.cam.matrixWorld);}
  shade(G,dt){const e=viewEnv,k=1-Math.exp(-9*dt);G.lv.light(G.cam.position,e,k);V.copy(G.lv.vol.sun).applyQuaternion(Q.copy(G.cam.quaternion).invert());this.light.position.set(V.x,V.y+.35,V.z+.45);this.light.color.copy(G.sun.color);e.uFire.value*=Math.exp(-26*dt);}
  update(G,dt){const a=G.me,c=this.cur;if(!c)return;const W=a.W,id=c.id,D=a.ads,A=D*D*(3-2*D);this.t+=dt;c.t+=dt;this.last+=dt;this.shade(G,dt);
    for(const s of[this.z,this.y,this.rx,this.ry,this.rz])push(s,dt);this.lx=(this.lx||0)*Math.exp(-9*dt);this.ly=(this.ly||0)*Math.exp(-9*dt);push(this.sx,dt,this.lx);push(this.sy,dt,this.ly);push(this.fy,dt,a.p.g?0:cl(-a.v.y*.004,-.03,.03));push(this.lean,dt,cl(a.lvx||0,-7,7));
    this.sp=damp(this.sp,a.sprint?1:0,a.sprint?9:13,dt);this.sl=damp(this.sl||0,a.slide>0?1:0,11,dt);
    // handling
    let o=rest();const rl=a.rl>0?1-a.rl/a.rlT:0;
    if(rl>0){o=reloadPose(id,rl,a.rlE,a.rlN);this.ins=0;this.rk=-1;}else{
      if(this.cyc>=0){const t0=id=='shaker'?.13:.3,T=id=='shaker'?.44:.78,p=this.cyc;this.cyc+=dt;const u=(this.cyc-t0)/T;if(u>0&&u<1)cycle(o,id,u);if(p<t0+T*.42&&this.cyc>=t0+T*.42){this.shell(G,W);audio.rack(0);}if(p<t0+T*.72&&this.cyc>=t0+T*.72)audio.rack(1);if(u>=1)this.cyc=-1;}
      else if(!this.ej&&this.last<.1){this.ej=1;this.shell(G,W);}
      if(this.rk>=0){const p=this.rk;this.rk+=dt;const u=(this.rk-.42)/.62;if(u>0){if(id=='shaker'||id=='longshell')u<1&&cycle(o,id,u);else rack(o,id,Math.min(1,u));}if(p<.79&&this.rk>=.79)audio.rack(0);if(p<.92&&this.rk>=.92)audio.rack(1);if(u>=1)this.rk=-1;}
      if(this.ins>0){this.ins+=dt/2.9;if(this.ins>=1||D>.05||a.sprint||a.swap>0||a.mel>0)this.ins=0;else inspect(o,id,this.ins);}
      if(!WEAPONS[id].pellets&&W.scope!=1&&a.gun.id==id){const f=this.last;o.bolt=Math.max(o.bolt,a.gun.mag==0&&a.gun.res>=0?1:f<.018?f/.018:Math.max(0,1-(f-.018)/.055));}}
    const P=c.gun.p,G0=RIG[id];if(P.mag){P.mag.position.set(...o.mag);P.mag.visible=o.mag[1]>-.44;}if(P.bolt){P.bolt.position.z=o.bolt*G0.bt;if(id=='longshell'){P.bolt.rotation.z=o.turn*.95;const s=Math.sin(o.turn*.95),k=Math.cos(o.turn*.95);P.bolt.position.x=.062*s;P.bolt.position.y=.062*(1-k);}}if(P.pump)P.pump.position.z=o.pump*G0.bt;if(P.shell){P.shell.visible=!!o.shell;if(o.shell)P.shell.position.set(...o.shell);}if(P.trig)P.trig.rotation.x=0,P.trig.position.z=this.last<.07?.004:0;
    const thr=G.throwT>0?1-G.throwT/.42:0;if(c.L){let lw=o.lw,T=o.L;/* keep the forearm coming from below however the gun is rolled */c.L.quaternion.copy(c.q0).premultiply(Q.setFromAxisAngle(X0,-(o.r[2])*.85));c.L.position.copy(c.l0);if(lw>0)c.L.position.lerp(V.set(T[0]+LO[0],T[1]+LO[1],T[2]+LO[2]),lw);if(thr>0){const q=kf(thr,[[0,0,0,0],[.3,-.12,.02,.2],[.55,-.05,.3,-.28],[1,0,0,0]]);c.L.position.x+=q[0];c.L.position.y+=q[1];c.L.position.z+=q[2];}c.R.position.copy(c.r0);if(o.rw>0)c.R.position.lerp(V.set(o.R[0]+RO[0],o.R[1]+RO[1],o.R[2]+RO[2]),o.rw);}
    // body movement
    const mv=a.p.g&&!(a.slide>0)?Math.min(1,Math.hypot(a.v.x,a.v.z)/4.5):0;this.mv=damp(this.mv||0,mv,10,dt);const S=this.sp*(1-A)*(rl>0?0:1),h=1-A,b=G.bob,bk=this.mv*(1-A*.88)*(1+S*1.3),bx=Math.sin(b)*.012*bk,by=-Math.cos(b*2)*.0075*bk,dr=c.t<.42&&!(c.first&&c.t<.05&&0)?kf(c.t,[[0,1],[this.old?.12:0,1],[.34,-.07],[.42,0]])[0]:0;
    const me=a.mel>0?1-a.mel/.62:0,mp=me?kf(me,[[0,0,0,0,0,0,0],[.12,.05,.03,.07,.15,-.35,.2],[.3,-.2,.03,-.24,.1,1.05,-.75],[.45,-.22,-.01,-.18,.05,1.15,-.8],[1,0,0,0,0,0,0]]):[0,0,0,0,0,0];
    const pn=a.id=='peanut'?1:0,br=Math.sin(this.t*1.7),hx=W.pistol?.13:.15,hy=W.pistol?-.17:-.2,hz=W.pistol?-.46:-.45,ay=-SIGHT[id],az=W.scope==1?-.26:W.pistol?-.42:-.36,arc=Math.sin(A*Math.PI),g=c.g,q=1-A*.6;
    g.position.set(hx*h+bx-this.sx.x*q*1.1+o.p[0]-S*.035-this.sl*.03*h+mp[0]-this.lean.x*.0012*h,
      hy+(ay-hy)*A+by-Math.abs(this.sx.x)*.1*h+this.sy.x*q+this.y.x*(1-A*.7)+this.fy.x*(1-A*.6)+o.p[1]-S*.02-dr*.3-a.cr*.012*h+br*.0022*(1-A*.8)+pn*Math.sin(this.t*2.4)*.006*h+mp[1]-arc*.012-thr*(1-thr)*.2,
      hz+(az-hz)*A+this.z.x*(1-A*.25)+o.p[2]+S*.03+mp[2]);
    g.rotation.set(this.rx.x-S*(W.pistol?-.35:.3)+S*Math.cos(b*2)*.035-dr*1.05+this.sy.x*1.5*h+this.fy.x*1.6*h+o.r[0]+mp[3]+br*.004*h+by*1.2*h,
      this.ry.x+this.sx.x*1.7*h+S*(W.pistol?.15:.68)+S*Math.sin(b)*.07+o.r[1]+mp[4]+bx*1.5*h,
      this.rz.x-this.sx.x*2.4*h+S*.16+this.sl*.35*h+o.r[2]+mp[5]-this.lean.x*.011*h+arc*.06+bx*2.2*h-dr*.2,'YXZ');
    if(this.old){const u=this.old,k=(u.t+=dt)/.12;if(k>=1){this.drop(u);this.old=null;}else{u.g.position.y-=dt*2.6;u.g.rotation.x-=dt*6;}}g.visible=!this.old||c.t>.1;
    // the charm swings with everything
    push(this.ch,dt,cl(-this.sx.v*.35-bx*18-this.lean.x*.05,-.9,.9));push(this.cx,dt,cl(this.z.v*.25+by*14,-.7,.9));const C=c.gun.charm;C.rotation.set(this.cx.x-g.rotation.x,-1.2,this.ch.x-g.rotation.z*.8);
    // muzzle star
    if(!this.star){const s=G.fx.fl[0].clone();s.children.forEach(m=>m.material=m.material.clone());s.visible=true;this.star=s;}this.vf=(this.vf||0)-dt;const on=this.vf>0;if(on){if(this.star.parent!=g)g.add(this.star);if(!this.von){this.star.position.set(...MUZZLE[id]);this.star.scale.setScalar(.66*(1-A*.5)*(W.pellets||W.scope==1?1.8:1)*(.8+Math.random()*.4));this.star.rotation.z=Math.random()*6;}}this.von=on;this.star.visible=on;
    // smoke curls off a hot barrel once you stop
    this.smoke=Math.max(0,this.smoke-dt*.42);if(this.smoke>.3&&this.last>.12&&A<.5&&(this.sm=(this.sm||0)-dt)<0){this.sm=.07;this.world(MUZZLE[id],V,G);G.fx.puff(V.x,V.y,V.z,'#d9d5dc',{s:.006+.008*this.smoke,gr:2.4,l:.55,vy:.42,vx:Math.sin(this.t*5)*.05});}
  }
  shell(G,W){const a=G.me,p=this.world(PORT[this.cur.id],new THREE.Vector3(),G),y=a.yaw,r=.9+Math.random()*.9;if(W.scope&&a.ads>.9)return;G.fx.casing(p,{x:Math.cos(y)*r+a.v.x+Math.sin(y)*.4,y:1.5+Math.random()*.9+a.v.y*.5,z:-Math.sin(y)*r+a.v.z+Math.cos(y)*.4},W.pellets?2:W.scope==1?1:0,G.lv.w.floor(p.x,p.z,p.y,.02),1);}
}
