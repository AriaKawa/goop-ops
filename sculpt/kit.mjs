// Modelling kit: smooth lofted solids plus "drawn" shapes (flat patches and ink strokes) projected onto them.
import*as THREE from'three';import{mesh as nets,autoBounds}from'./sdf.mjs';import{writeGLB}from'./glb.mjs';import{MeshoptSimplifier as MS}from'meshoptimizer';await MS.ready;
const{sin,cos,abs,min,max,hypot,PI,sign}=Math;
export const INK='#0e0b10';const FINE=.62; // drawn lines are this much of their written width
const V=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dif=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const cat=(a,b,c,d,t)=>{const m=(c-a)/2,n=(d-b)/2,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*b+(t3-2*t2+t)*m+(-2*t3+3*t2)*c+(t3-t2)*n;};
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.substr(i,2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});

// ---- solids: {P:[[x,y,z]],I:[[a,b,c]],N}
const solid=(P,I)=>{let v=0;for(const[a,b,c]of I)v+=dot(P[a],cr(P[b],P[c]));if(v<0)I=I.map(([a,b,c])=>[a,c,b]);const N=P.map(()=>[0,0,0]);
  for(const[a,b,c]of I){const n=cr(dif(P[b],P[a]),dif(P[c],P[a]));for(const k of[a,b,c])for(let q=0;q<3;q++)N[k][q]+=n[q];}return{P,I,N:N.map(nrm)};};
const rings=R=>{const n=R[0].length,P=R.flat(),I=[];for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;I.push([a,b,b+n],[a,b+n,a+n]);}
  for(const[k,s]of[[0,0],[R.length-1,1]]){const c=R[k].reduce((a,p)=>V(a,p,1/n),[0,0,0]);P.push(c);for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;I.push(s?[a,b,P.length-1]:[b,a,P.length-1]);}}return solid(P,I);};
/* Vertical loft. keys: [y, halfWidth, front z, back z, squareness], bottom to top. lo/hi: height of the rounded ends. */
export function loft(keys,{n=32,sub=4,lo=.02,hi=.02,sq=2.4,x=0}={}){const K=keys.map(k=>[k[0],k[1],k[2],k[3]??-k[2],k[4]??sq]),Q=[];
  for(let i=0;i<K.length-1;i++)for(let s=0;s<sub+(i==K.length-2);s++){const t=s/sub,a=K[max(0,i-1)],b=K[i],c=K[i+1],d=K[min(K.length-1,i+2)];Q.push(b.map((_,q)=>cat(a[q],b[q],c[q],d[q],t)));}
  const end=(k,h,s)=>[.2,.45,.68,.86,.97].map(t=>{const f=Math.sqrt(1-t*t),c=(k[2]+k[3])/2,z=(k[2]-k[3])/2;return[k[0]+s*h*t,k[1]*f,c+z*f,c-z*f,k[4]];});
  const all=[...end(Q[0],lo,-1).reverse(),...Q,...end(Q.at(-1),hi,1)];
  return rings(all.map(([y,w,zf,zb,e])=>Array.from({length:n},(_,j)=>{const a=j/n*2*PI,c=cos(a),s=sin(a),zc=(zf+zb)/2,zr=(zf-zb)/2;return[x+w*sign(c)*abs(c)**(2/e),y,zc+zr*sign(s)*abs(s)**(2/e)];})));}
/* Tube along points; r per point is a number or [side, depth]. flat: blunt ends. */
export function tube(pts,rs,{n=16,sub=4,flat=0,flat0=flat,up=[0,0,1]}={}){const Q=[],R=[],rr=pts.map((_,i)=>{const r=Array.isArray(rs)?rs[i]:rs;return Array.isArray(r)?r:[r,r];}),L=pts.length;
  for(let i=0;i<L-1;i++)for(let s=0;s<sub+(i==L-2);s++){const t=s/sub,g=(a,q)=>cat(a[max(0,i-1)][q],a[i][q],a[i+1][q],a[min(L-1,i+2)][q],t);Q.push([g(pts,0),g(pts,1),g(pts,2)]);R.push([max(.0008,g(rr,0)),max(.0008,g(rr,1))]);}
  const T=Q.map((_,i)=>nrm(dif(Q[min(Q.length-1,i+1)],Q[max(0,i-1)]))),O=[];const ring=(c,t,r)=>{const a=nrm(cr(abs(dot(t,up))>.95?[0,1,.2]:up,t)),b=nrm(cr(t,a));O.push(Array.from({length:n},(_,j)=>{const q=j/n*2*PI;return V(V(c,a,cos(q)*r[0]),b,sin(q)*r[1]);}));};
  const cap=(c,t,r,s)=>{const F=s<0?flat0:flat,h=F?.004:min(r[0],r[1]);const l=[.25,.55,.8,.95].map(k=>[V(c,t,s*h*k),r.map(v=>v*Math.sqrt(1-(F?k*.3:k)**2))]);return s<0?l.reverse():l;};
  for(const[c,r]of cap(Q[0],T[0],R[0],-1))ring(c,T[0],r);Q.forEach((q,i)=>ring(q,T[i],R[i]));for(const[c,r]of cap(Q.at(-1),T.at(-1),R.at(-1),1))ring(c,T.at(-1),r);return rings(O);}
export function ball(c,r,{n=24,m=14}={}){r=Array.isArray(r)?r:[r,r,r];const O=[];for(let i=1;i<m;i++){const a=i/m*PI;O.push(Array.from({length:n},(_,j)=>{const q=j/n*2*PI;return[c[0]+r[0]*sin(a)*cos(q),c[1]+r[1]*cos(a),c[2]+r[2]*sin(a)*sin(q)];}));}
  const g=rings(O);g.P[g.P.length-2]=[c[0],c[1]+r[1],c[2]];g.P[g.P.length-1]=[c[0],c[1]-r[1],c[2]];return solid(g.P,g.I);}
export function clay(f,s=.01,B){const b=B??autoBounds(f),g=nets(f,b[0],b[1],s),P=[],I=[],N=[];for(let i=0;i<g.P.length;i+=3){P.push(g.P.slice(i,i+3));N.push(g.N.slice(i,i+3));}const[ix]=MS.simplify(new Uint32Array(g.I),new Float32Array(g.P),3,Math.round(g.I.length*.3/3)*3,.004,[]),re=new Map(),o={P:[],I:[],N:[]};for(let i=0;i<ix.length;i+=3)o.I.push([0,1,2].map(k=>{const v=ix[i+k];if(!re.has(v)){re.set(v,o.P.length);o.P.push(P[v]);o.N.push(N[v]);}return re.get(v);}));return o;}
export const move=(g,f)=>solid(g.P.map(f),g.I);
export const mirror=g=>solid(g.P.map(p=>[-p[0],p[1],p[2]]),g.I.map(([a,b,c])=>[a,c,b]));

// ---- drawing: closed outlines and strokes in 2D, projected onto solids
/* closed smooth outline; a point [x,y,1] is a sharp corner */
export const curve=(p,closed=1,sub=7)=>{const o=[],n=p.length,L=closed?n:n-1;for(let i=0;i<L;i++){const g=k=>closed?p[(k+n)%n]:p[max(0,min(n-1,k))],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),k=.5;
    const m=[0,1].map(q=>b[2]?(c[q]-b[q])*1:(c[q]-a[q])*k),e=[0,1].map(q=>c[2]?(c[q]-b[q])*1:(d[q]-b[q])*k);for(let s=0;s<sub;s++){const t=s/sub,t2=t*t,t3=t2*t;o.push([0,1].map(q=>(2*t3-3*t2+1)*b[q]+(t3-2*t2+t)*m[q]+(-2*t3+3*t2)*c[q]+(t3-t2)*e[q]));}}
  if(!closed)o.push(p[n-1].slice(0,2));return o;};
export const oval=(x,y,rx,ry=rx,n=22)=>Array.from({length:n},(_,i)=>[x+rx*cos(i/n*2*PI),y+ry*sin(i/n*2*PI)]);
/* projections: how a 2D point becomes a ray */
export const front=(x,y)=>[[x,y,3],[0,0,-1]],back=(x,y)=>[[x,y,-3],[0,0,1]],side=s=>(z,y)=>[[s*3,y,z],[-s,0,0]],
  wrap=(cz=0,R=.15)=>(u,y)=>{const a=u/R;return[[sin(a)*3,y,cz+cos(a)*3],[-sin(a),0,-cos(a)]];},top=(x,z)=>[[x,4,z],[0,-1,0]];
const hit=(base,[o,d])=>{let bt=1e9,bn=null;for(const g of base){for(const[i,j,k]of g.I){const A=g.P[i],e1=dif(g.P[j],A),e2=dif(g.P[k],A),h=cr(d,e2),a=dot(e1,h);if(a<1e-14&&a>-1e-14)continue;const s=dif(o,A),u=dot(s,h)/a;if(u<-1e-6||u>1.000001)continue;const q=cr(s,e1),v=dot(d,q)/a;if(v<-1e-6||u+v>1.000001)continue;const t=dot(e2,q)/a;if(t>0&&t<bt){const n=nrm([0,1,2].map(c=>g.N[i][c]*(1-u-v)+g.N[j][c]*u+g.N[k][c]*v));if(dot(n,d)<.25){bt=t;bn=n;}}}}
  return bn&&{p:V(o,d,bt),n:bn};};
let miss=0;const cast=(base,proj,p,c)=>{for(let k=0;k<14;k++){const q=[p[0]+(c[0]-p[0])*k*.07,p[1]+(c[1]-p[1])*k*.07],h=hit(base,proj(...q));if(h)return h;}miss++;return{p:[0,0,0],n:[0,0,1]};};
export const surf=(base,x,y,proj=front)=>cast(base,proj,[x,y],[0,y]).p;
const flat=(tri,P2,step)=>{let P=P2.map(p=>[...p]),T=tri;for(let r=0;r<6;r++){const mid={},O=[];let any=0;const m=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(mid[k]!==undefined)return mid[k];if(hypot(P[a][0]-P[b][0],P[a][1]-P[b][1])<=step)return mid[k]=-1;any=1;P.push([(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2]);return mid[k]=P.length-1;};
    for(const[a,b,c]of T){const x=m(a,b),y=m(b,c),z=m(c,a);const n=(x>=0)+(y>=0)+(z>=0);if(!n)O.push([a,b,c]);else if(n==3)O.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]);else{let q=[a,x,b,y,c,z].filter(v=>v>=0);
        while(q.length>3){let bi=0,bv=-1;for(let i=0;i<q.length;i++){const A=P[q[(i+q.length-1)%q.length]],B=P[q[i]],C=P[q[(i+1)%q.length]];const ar=abs((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]));const l=hypot(A[0]-C[0],A[1]-C[1]),v=ar<1e-12?-1:ar/(l*l);if(v>bv){bv=v;bi=i;}}O.push([q[(bi+q.length-1)%q.length],q[bi],q[(bi+1)%q.length]]);q.splice(bi,1);}O.push(q);}}
    T=O;if(!any)break;}return{P,T};};
const drape=(P2,T,base,proj,lift,cen)=>{const h=P2.map((p,i)=>cast(base,proj,p,cen??p));let P=h.map(k=>V(k.p,k.n,lift)),I=T;const N=h.map(k=>k.n);let s=0;for(const[a,b,c]of I)s+=dot(cr(dif(P[b],P[a]),dif(P[c],P[a])),N[a]);if(s<0)I=I.map(([a,b,c])=>[a,c,b]);return{P,I,N,sheet:1};};
const cen=o=>o.reduce((a,p)=>[a[0]+p[0]/o.length,a[1]+p[1]/o.length],[0,0]);
/* flat colour shape */
export const patch=(outline,base,{proj=front,lift=.002,step=.02,c}={})=>{const{P,T}=flat(THREE.ShapeUtils.triangulateShape(outline.map(p=>new THREE.Vector2(...p)),[]),outline,step);return drape(P,T,base,proj,lift,c??cen(outline));};
/* ink line; w = width, tapered at open ends unless blunt */
export const stroke=(pts,base,{proj=front,lift=.0035,w=.008,closed=0,blunt=0,step=.014}={})=>{let q=[];for(let i=0;i<pts.length-(closed?0:1);i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/step)||1;for(let s=0;s<n;s++)q.push([a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n]);}if(!closed)q.push(pts.at(-1).slice(0,2));
  w*=FINE;const n=q.length,P=[],T=[];for(let i=0;i<n;i++){const a=q[closed?(i+n-1)%n:max(0,i-1)],b=q[closed?(i+1)%n:min(n-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,t=n>1?i/(n-1):0,k=w/2*(closed||blunt?1:max(.12,Math.min(1,Math.sqrt(sin(PI*t))*1.15))),nx=-(b[1]-a[1])/l*k,ny=(b[0]-a[0])/l*k;P.push([q[i][0]+nx,q[i][1]+ny],[q[i][0]-nx,q[i][1]-ny]);}
  for(let i=0;i<n-(closed?0:1);i++){const a=i*2,b=((i+1)%n)*2;T.push([a,b,b+1],[a,b+1,a+1]);}const g=drape(P,T,base,proj,lift,cen(q)),d=(a,b)=>hypot(...dif(g.P[a],g.P[b])),e=(a,b)=>hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);g.I=g.I.filter(([a,b,c])=>max(d(a,b),d(b,c),d(c,a))<2.6*max(e(a,b),e(b,c),e(c,a))+.003);return g;};
/* raised shape with rounded edge: hair, moustache, straps */
export const slab=(outline,base,{proj=front,h=.012,sink=.012,step=.02,c}={})=>{const n=outline.length,C=c??cen(outline);let ar=0;outline.forEach((p,i)=>{const q=outline[(i+1)%n];ar+=p[0]*q[1]-q[0]*p[1];});const ins=k=>outline.map((p,i)=>{const a=outline[(i+n-1)%n],b=outline[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1,s=ar>0?1:-1;return[p[0]-(b[1]-a[1])/l*s*k,p[1]+(b[0]-a[0])/l*s*k];});
  const inner=ins(h*.35),{P,T}=flat(THREE.ShapeUtils.triangulateShape(inner.map(p=>new THREE.Vector2(...p)),[]),inner,step),t=drape(P,T,base,proj,h,C);
  const a=outline.map(p=>cast(base,proj,p,C)),o=t.P.length,Q=[...t.P,...a.map(k=>V(k.p,k.n,h*.55)),...a.map(k=>V(k.p,k.n,-sink))],I=[...t.I];const s=ar>0?1:0,r=(x,y)=>{for(let i=0;i<n;i++){const j=(i+1)%n;I.push([x+i,x+j,y+j],[x+i,y+j,y+i]);}};
  r(o,0);r(o+n,o);
  // orient every wall outward by comparing with the sheet
  const E={};for(const[x,y,z]of t.I)for(const[u,v]of[[x,y],[y,z],[z,x]])E[u+'_'+v]=1;const flip=E['0_1'];const W=I.slice(t.I.length).map(([x,y,z])=>flip?[x,z,y]:[x,y,z]);
  const N=Q.map(()=>[0,0,0]),F=[...t.I,...W];for(const[x,y,z]of F){const m=cr(dif(Q[y],Q[x]),dif(Q[z],Q[x]));for(const k of[x,y,z])for(let q=0;q<3;q++)N[k][q]+=m[q];}return{P:Q,I:F,N:N.map(nrm)};};
/* ink along the line where two solids meet */
export function seam(A,B,r=.003,keep){r*=FINE;const box=(g,t)=>{const p=t.map(i=>g.P[i]);return[0,1,2].map(q=>[min(p[0][q],p[1][q],p[2][q]),max(p[0][q],p[1][q],p[2][q])]);};const bb=g=>g.I.reduce((a,t)=>{const b=box(g,t);return a.map((v,q)=>[min(v[0],b[q][0]),max(v[1],b[q][1])]);},[[9,-9],[9,-9],[9,-9]]);const ba=bb(A),bB=bb(B),ov=(a,b)=>a.every((v,q)=>v[0]<=b[q][1]&&v[1]>=b[q][0]);
  const ta=A.I.map(t=>[t,box(A,t)]).filter(t=>ov(t[1],bB)),tb=B.I.map(t=>[t,box(B,t)]).filter(t=>ov(t[1],ba)),P=[],I=[],N=[];
  const cut=(p,q,g,t)=>{const a=g.P[t[0]],e1=dif(g.P[t[1]],a),e2=dif(g.P[t[2]],a),d=dif(q,p),h=cr(d,e2),k=dot(e1,h);if(abs(k)<1e-15)return;const s=dif(p,a),u=dot(s,h)/k;if(u<0||u>1)return;const w=cr(s,e1),v=dot(d,w)/k;if(v<0||u+v>1)return;const m=dot(e2,w)/k;if(m>=0&&m<=1)return V(p,d,m);};
  for(const[x,bx]of ta)for(const[y,by]of tb)if(ov(bx,by)){const h=[];for(const[g,t,o,u]of[[A,x,B,y],[B,y,A,x]])for(let e=0;e<3;e++){const c=cut(g.P[t[e]],g.P[t[(e+1)%3]],o,u);if(c)h.push(c);}if(h.length<2)continue;let a=h[0],b=h[1];for(const c of h)if(hypot(...dif(c,a))>hypot(...dif(b,a)))b=c;const l=hypot(...dif(b,a));if(l<1e-5||keep&&!keep(a))continue;
    const d=nrm(dif(b,a)),n=nrm(V(A.N[x[0]],B.N[y[0]])),s=nrm(cr(d,n)),m=P.length;a=V(a,d,-r*.5);b=V(b,d,r*.5);for(const p of[a,b])for(const[i,j]of[[0,1],[-.9,-.4],[.9,-.4]]){const v=V([0,0,0],V([i*s[0],i*s[1],i*s[2]],n,j));P.push(V(p,v,r));N.push(nrm(v));}
    for(let e=0;e<3;e++){const f=(e+1)%3;const q=[[m+e,m+f,m+3+f],[m+e,m+3+f,m+3+e]];for(const t of q){const c=cr(dif(P[t[1]],P[t[0]]),dif(P[t[2]],P[t[0]]));I.push(dot(c,N[t[0]])+dot(c,N[t[1]])+dot(c,N[t[2]])<0?[t[0],t[2],t[1]]:t);}}}
  return{P,I,N};}

// drop vertices that a rigid part doesn't need (joints that bend keep every ring)
const lean=g=>{const[ix]=MS.simplify(new Uint32Array(g.I.flat()),new Float32Array(g.P.flat()),3,0,.00035,['ErrorAbsolute']),re=new Map(),o={P:[],I:[],N:[]};for(let i=0;i<ix.length;i+=3)o.I.push([0,1,2].map(k=>{const v=ix[i+k];if(!re.has(v)){re.set(v,o.P.length);o.P.push(g.P[v]);o.N.push(g.N[v]);}return re.get(v);}));return o;};
// ---- a rigged figure collecting coloured parts
export class Figure{
  constructor(id,joints,extras){this.id=id;this.j=joints;this.x=extras;this.J=Object.fromEntries(joints.map((j,i)=>[j[0],{i,p:j[2],kid:j[3]||j[2]}]));this.m={P:[],N:[],C:[],J:[],W:[],I:[]};}
  add(c,g,b){if(typeof b=='string'&&!g.sheet)g=lean(g);const m=this.m,J=this.J,base=m.P.length/3,col=lin(c);g.P.forEach((p,i)=>{m.P.push(...p);m.N.push(...g.N[i]);m.C.push(...col);let w;
      if(typeof b=='string')w=[[J[b].i,1]];else w=b.map(n=>{const a=J[n].p,d=dif(J[n].kid,a),l=dot(d,d)||1e-9,q=dif(p,a),t=max(0,min(1,dot(q,d)/l));return[J[n].i,1/(hypot(...V(q,d,-t))+.012)**6];}).sort((x,y)=>y[1]-x[1]).slice(0,4);
      const S=w.reduce((a,x)=>a+x[1],0);let L=255;const ww=w.map(x=>{const v=Math.round(x[1]/S*255);L-=v;return v;});ww[0]+=L;for(let k=0;k<4;k++){m.J.push(w[k]?.[0]??0);m.W.push(ww[k]??0);}});
    for(const t of g.I)m.I.push(...t.map(i=>i+base));return g;}
  save(){if(miss)console.log(this.id,'missed rays',miss);miss=0;const n=writeGLB(`models/${this.id}.glb`,this.id,this.j,this.m,this.x);console.log(this.id,n,'verts',this.m.I.length/3,'tris');}}
/* dome profile for loft(): keys from y0 up by h, closing in along a superellipse */
export const dome=(y0,h,w,zf,zb,p=2.3,flare=1)=>[0,.15,.3,.45,.6,.72,.82,.9,.955].map(t=>{const k=(1-t**p)**(1/p)*(t<.3?1+(flare-1)*t/.3:flare);return[y0+h*t,w*k,zf*k,-zb*k];});
