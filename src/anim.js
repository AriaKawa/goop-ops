// Key-framed gun handling, shared by the first-person view and the characters: reloads, bolt and pump cycles, inspect.
import{WEAPONS}from'./weapons.js';
export const damp=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-k*dt)),cl=(v,a,b)=>v<a?a:v>b?b:v,ez=x=>{x=cl(x,0,1);return x*x*(3-2*x);};
// kf(t,[[time,...values],...]): eased blend between keys
export function kf(t,K){if(t<=K[0][0])return K[0].slice(1);for(let i=1;i<K.length;i++)if(t<K[i][0]){const a=K[i-1],b=K[i],u=ez((t-a[0])/(b[0]-a[0]));return b.slice(1).map((v,j)=>a[j+1]+(v-a[j+1])*u);}return K[K.length-1].slice(1);}
export const spring=(k,c)=>({x:0,v:0,k,c}),push=(s,dt,to=0)=>{const n=Math.ceil(dt/.007),h=dt/n;for(let i=0;i<n;i++){s.v+=(s.k*(to-s.x)-s.c*s.v)*h;s.x+=s.v*h;}return s.x;};
// where the off hand takes the magazine, which way it leaves, and where the bolt is worked. bt: travel, br: worked by the right hand
export const RIG={roaster:{m:[0,-.13,-.17],d:[0,-1,-.28],b:[-.012,.085,.1],bt:.05},crackler:{m:[0,-.165,-.113],d:[0,-1,.02],b:[-.045,.075,-.12],bt:.06},goober:{m:[-.02,-.1,-.13],d:[-.45,-.9,.1],b:[.056,.058,.01],bt:.075,br:1},longshell:{m:[0,-.055,-.1],d:[0,-1,.08],b:[.068,.05,.055],bt:.095,br:1},shaker:{m:[0,-.02,-.1],d:[0,-1,0],b:[0,.034,-.33],bt:.095},tapper:{m:[0,-.1,-.124],d:[0,-1,.12],b:[-.036,.066,-.02],bt:.05},pocket:{m:[0,-.1,.036],d:[0,-1,.32],b:[-.012,.066,.02],bt:.036}};
export const PORT={roaster:[.03,.066,-.055],crackler:[.028,.06,-.04],goober:[.038,.058,-.03],longshell:[.022,.07,-.05],shaker:[.028,.054,-.065],tapper:[.028,.062,-.05],pocket:[.012,.076,-.075]};
const lerp3=(a,b,u)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],add=(a,d,k)=>[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k];
// Result: p,r gun offset; mag [x,y,z] or null when out of view; L,R hand targets on the gun; bolt 0..1; turn (bolt lift); pump 0..1; shell position
export const rest=()=>({p:[0,0,0],r:[0,0,0],mag:[0,0,0],L:null,R:null,lw:0,rw:0,bolt:0,turn:0,pump:0,shell:null});
export function rack(o,id,u,k=1){ // u 0..1: reach, pull, let go
  const G=RIG[id],b=kf(u,[[0,0],[.34,0],[.6,1],[.72,1],[.8,0],[1,0]])[0],w=kf(u,[[0,0],[.3,1],[.72,1],[1,0]])[0]*k,T=add(G.b,[0,0,1],b*G.bt);o.bolt=Math.max(o.bolt,b*k);if(G.br){o.R=T;o.rw=w;}else{o.L=o.lw>.01?lerp3(o.L,T,w):T;o.lw=Math.max(o.lw,w);}
  o.r[2]+=(G.br?-.28:.26)*w;o.r[0]+=.1*w-b*.05*k;o.p[2]+=b*.018*k;o.p[0]-=.03*w;return o;}
export function cycle(o,id,u){ // manual action after a shot
  const G=RIG[id];if(id=='shaker'){const b=kf(u,[[0,0],[.4,1],[.5,1],[.9,0],[1,0]])[0];o.pump=b;o.L=add(G.b,[0,0,1],b*G.bt);o.lw=1;o.r[0]+=b*.09;o.r[2]-=b*.12;o.p[1]-=b*.012;o.p[2]+=b*.02;return o;}
  const t=kf(u,[[0,0],[.12,0],[.28,1],[.72,1],[.88,0],[1,0]])[0],b=kf(u,[[0,0],[.26,0],[.48,1],[.54,1],[.74,0],[1,0]])[0],w=kf(u,[[0,0],[.14,1],[.86,1],[1,0]])[0];o.turn=t;o.bolt=b;o.R=[G.b[0]-t*.012,G.b[1]+t*.035,G.b[2]+b*G.bt];o.rw=w;o.r[2]-=w*.16;o.r[0]+=w*.05-b*.05;o.p[2]+=b*.025;o.p[1]-=w*.01;return o;}
export function reloadPose(id,t,empty,n=5){const o=rest(),G=RIG[id];
  if(id=='shaker'){const w=kf(t,[[0,0],[.1,1],[.8,1],[.9,.35],[1,0]])[0];o.p=[-.055*w,.05*w,.05*w];o.r=[.42*w,.2*w,-.85*w];const u=cl((t-.1)/.7,0,.9999)*n,k=u-Math.floor(u);if(t>.1&&t<.8){const y=kf(k,[[0,-.2],[.5,-.004],[.62,.006],[1,.006]])[0],z=kf(k,[[0,-.03],[.5,-.085],[.8,-.15],[1,-.15]])[0];if(k<.8)o.shell=[0,y,z];const h=k<.8?[0,y-.05,z+.025]:lerp3([0,-.006,-.13],[0,-.212,-.01],ez((k-.8)/.2));o.L=h;o.lw=kf(t,[[.1,.2],[.16,1],[.77,1],[.8,.9]])[0];o.r[0]+=k>.5&&k<.8?.03*Math.sin((k-.5)/.3*Math.PI):0;}else if(t<=.1){o.L=[0,-.212,-.01];o.lw=ez(t/.1)*.2;}if(t>.82){const c=cycle(rest(),id,(t-.82)/.18);o.pump=c.pump;o.L=c.L;o.lw=1;o.r[0]+=c.r[0];o.r[2]+=c.r[2];}return o;}
  const e=empty?1:0,big=id=='goober'?.55:1,pi=id=='pocket';
  o.p=kf(t,[[0,0,0,0],[.12,-.05,.045,.03],[.4,-.055,.045,.03],[.545,-.05,.05,.03],[.575,-.05,.075,.025],[.64,-.045,.045,.03],[.8,-.02*e,.02*e,.02*e],[.93,-.02*e,.015*e,.02*e],[1,0,0,0]]);
  o.r=kf(t,[[0,0,0,0],[.13,.3,.14,-.52*big],[.4,.36,.2,-.6*big],[.545,.3,.14,-.52*big],[.575,.42,.12,-.48*big],[.66,.2,.1,-.3*big],[.8,.05*e,.06*e,0],[1,0,0,0]]);if(pi){o.r[0]+=.25*kf(t,[[0,0],[.12,1],[.6,1],[.75,0]])[0];}
  const off=t<.34?kf(t,[[.12,0],[.17,.03],[.27,.26],[.34,.5]])[0]:kf(t,[[.34,.5],[.47,.05],[.5,.045],[.55,0]])[0];o.mag=add([0,0,0],G.d,off);
  const m=add(G.m,G.d,off);o.L=m;o.lw=kf(t,[[0,0],[.11,1],[.575,1],[.72,0]])[0];if(empty){if(id=='longshell'){if(t>.6){const c=cycle(rest(),id,(t-.6)/.4);o.bolt=c.bolt;o.turn=c.turn;o.R=c.R;o.rw=c.rw;}}else{if(t<.86)o.bolt=pi?1:0;if(t>.6)rack(o,id,(t-.6)/.4);}}return o;}
export function inspect(o,id,u){const pi=WEAPONS[id].pistol?1.15:1;o.p=kf(u,[[0,0,0,0],[.16,-.1,.06,.02],[.42,-.11,.065,.03],[.58,-.07,.08,.02],[.82,-.08,.07,.03],[1,0,0,0]]);o.r=kf(u,[[0,0,0,0],[.16,.35,.75*pi,-.35],[.42,.28,.9*pi,-.5],[.58,.25,-.35,.7],[.82,.3,-.5*pi,.95],[1,0,0,0]]);o.L=[-.1,-.32,.05];o.lw=kf(u,[[0,0],[.14,1],[.84,1],[1,0]])[0];return o;}
