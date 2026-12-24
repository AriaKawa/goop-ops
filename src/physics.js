// Axis-aligned world: rays, capsule-ish movement, and an auto-built walk graph for bots.
import * as THREE from 'three';
export class World{
  constructor(){this.b=[];this.cell=4;this.g=new Map();this.stamp=0;}
  add(x0,y0,z0,x1,y1,z1,o={}){const k={x0,y0,z0,x1,y1,z1,s:0,...o};this.b.push(k);for(let i=Math.floor(x0/4);i<=Math.floor(x1/4);i++)for(let j=Math.floor(z0/4);j<=Math.floor(z1/4);j++){const q=i*1000+j;(this.g.get(q)??this.g.set(q,[]).get(q)).push(k);}return k;}
  near(x,z,r,f){const s=++this.stamp;for(let i=Math.floor((x-r)/4);i<=Math.floor((x+r)/4);i++)for(let j=Math.floor((z-r)/4);j<=Math.floor((z+r)/4);j++){const l=this.g.get(i*1000+j);if(l)for(const k of l)if(k.s!=s){k.s=s;f(k);}}}
  ray(ox,oy,oz,dx,dy,dz,mx,see){ // returns {t,n,b} or null. see: skip boxes flagged seeThrough
    let bt=mx,hit=null,ax=0,sg=0;const s=++this.stamp,ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);
    let ci=Math.floor(ox/4),cj=Math.floor(oz/4);const si=dx>0?1:-1,sj=dz>0?1:-1;let ti=((ci+(dx>0?1:0))*4-ox)*ix,tj=((cj+(dz>0?1:0))*4-oz)*iz;const di=Math.abs(4*ix),dj=Math.abs(4*iz);let t0=0;
    for(let n=0;n<90&&t0<=bt;n++){const l=this.g.get(ci*1000+cj);if(l)for(const k of l){if(k.s==s)continue;k.s=s;if(see&&k.see||see==2&&k.nl)continue;
        let a=(k.x0-ox)*ix,b=(k.x1-ox)*ix,q=0;if(a>b)[a,b]=[b,a];let lo=a,hi=b;
        a=(k.y0-oy)*iy;b=(k.y1-oy)*iy;if(a>b)[a,b]=[b,a];if(a>lo){lo=a;q=1;}if(b<hi)hi=b;
        a=(k.z0-oz)*iz;b=(k.z1-oz)*iz;if(a>b)[a,b]=[b,a];if(a>lo){lo=a;q=2;}if(b<hi)hi=b;
        if(lo<=hi&&lo>=0&&lo<bt){bt=lo;hit=k;ax=q;sg=q==0?-Math.sign(dx):q==1?-Math.sign(dy):-Math.sign(dz);}}
      if(ti<tj){t0=ti;ti+=di;ci+=si;}else{t0=tj;tj+=dj;cj+=sj;}}
    return hit&&{t:bt,b:hit,n:new THREE.Vector3(ax==0?sg:0,ax==1?sg:0,ax==2?sg:0)};}
  los(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);return l<.01||!this.ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l,1);}
  floor(x,z,y,r=.28){let h=-99;this.near(x,z,r,k=>{if(x+r>k.x0&&x-r<k.x1&&z+r>k.z0&&z-r<k.z1&&k.y1<=y+.001&&k.y1>h)h=k.y1;});return h;}
  blocked(x,y,z,r,h){let q=null;this.near(x,z,r,k=>{if(!q&&x+r>k.x0&&x-r<k.x1&&z+r>k.z0&&z-r<k.z1&&y+h>k.y0&&y<k.y1)q=k;});return q;}
  move(p,v,dt,r,h,step=.48){ // p: feet. Slides on walls, climbs small steps. Returns grounded.
    for(const a of['x','z']){const d=v[a]*dt;if(!d)continue;const old=p[a];p[a]+=d;let k=this.blocked(p.x,p.y+.02,p.z,r,h-.04);
      if(k){let ok=0;/* from the side of a staircase two steps can be in the way at once: take the higher one */for(let n=0;n<4&&k&&k.y1-p.y<=step&&v.y<=.5;n++){const y=k.y1;k=this.blocked(p.x,y+.02,p.z,r,h-.04);if(!k){p.y=y;ok=1;}else if(k.y1<=y)break;}if(!ok){p[a]=old;v[a]=0;}}}
    const dy=v.y*dt;p.y+=dy;let g=false;
    if(v.y<=0){const f=this.floor(p.x,p.z,p.y-dy+.05,r-.02);if(p.y<=f+.001||(p.y-f<.32&&v.y>-1.5&&v.y<=0&&p.g)){p.y=f;v.y=0;g=true;}}
    else{const k=this.blocked(p.x,p.y,p.z,r-.02,h);if(k){p.y=Math.min(p.y,k.y0-h-.001);v.y=0;}}
    p.g=g;return g;}
  buildNav(x0,z0,x1,z1,s=1){ // every standable surface becomes a node; steps, stairs and drops link up
    this.ns=s;this.nodes=[];const col=new Map(),key=(i,j)=>i*4096+j;const nx=Math.round((x1-x0)/s),nz=Math.round((z1-z0)/s);
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=x0+i*s,z=z0+j*s,ys=new Set();this.near(x,z,.05,k=>{if(x>=k.x0&&x<=k.x1&&z>=k.z0&&z<=k.z1&&!k.nonav)ys.add(+k.y1.toFixed(3));});
      const l=[];for(const y of ys)if(y<6.5&&!this.blocked(x,y+.5,z,.33,1.35)&&!this.blocked(x,y+.3,z,.05,1.45)){const n={x,y,z,i:this.nodes.length,l:[],c:0};this.nodes.push(n);l.push(n);}if(l.length)col.set(key(i,j),l);}
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)for(const a of col.get(key(i,j))??[])for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]])for(const b of col.get(key(i+di,j+dj))??[]){
      const dy=b.y-a.y;if(dy>1.02||dy<-3.6)continue;const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
      if(Math.abs(dy)<=.98){const hi=Math.max(a.y,b.y);if(this.blocked(mx,hi+.5,mz,.3,1.3))continue;if(Math.abs(dy)>.05&&dy>-.5&&!this.walkable(a,b))continue;if(di&&dj&&(this.blocked(b.x,hi+.5,a.z,.25,1.2)||this.blocked(a.x,hi+.5,b.z,.25,1.2)))continue;
        let mf=this.floor(mx,mz,hi+.1,.1);if(mf<Math.min(a.y,b.y)-.6)continue;}
      else if(di&&dj||this.blocked(mx,a.y+.1,mz,.3,1.5)||this.blocked(b.x,b.y+.5,b.z,.3,a.y-b.y+1))continue;
      a.l.push([b.i,Math.hypot(di,dj)*s+Math.max(0,dy)*1.5+(dy<-1?2:0)]);}
    // keep the largest mutually reachable region
    const seen=new Uint8Array(this.nodes.length);let best=[];for(const n of this.nodes){if(seen[n.i])continue;const q=[n],o=[];seen[n.i]=1;while(q.length){const c=q.pop();o.push(c);for(const[b]of c.l)if(!seen[b]){seen[b]=1;q.push(this.nodes[b]);}}if(o.length>best.length)best=o;}
    this.good=new Uint8Array(this.nodes.length);for(const n of best)this.good[n.i]=1;
    this.nb=new Map();for(const n of best){const k=Math.floor(n.x/2)*1000+Math.floor(n.z/2);(this.nb.get(k)??this.nb.set(k,[]).get(k)).push(n);}this.reach=best;this.high=best.filter(n=>n.y>2);
    this.G=new Float32Array(this.nodes.length);this.From=new Int32Array(this.nodes.length);this.St=new Int32Array(this.nodes.length);this.run=0;}
  walkable(a,b){const T=Math.max(a.y,b.y)+.6;let y=a.y;for(let t=0;t<=1.001;t+=.125){const f=this.floor(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,T,.28);if(f-y>.46)return false;y=f;}return true;} // whole body width, so nobody tries to climb stairs from the side
  closest(p){let bd=1e9,bn=null;const ci=Math.floor(p.x/2),cj=Math.floor(p.z/2);for(let r=1;r<4&&!bn;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const n of this.nb.get((ci+i)*1000+cj+j)??[]){const d=(n.x-p.x)**2+(n.z-p.z)**2+(n.y-p.y)**2*6;if(d<bd){bd=d;bn=n;}}return bn;}
  path(p,q){const s=this.closest(p),e=this.closest(q);if(!s||!e)return null;const run=++this.run,{G,From,St,nodes}=this,heap=[[0,s.i]];G[s.i]=0;From[s.i]=-1;St[s.i]=run;let n=0;
    const push=v=>{heap.push(v);let i=heap.length-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p;}};
    const pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c;}}return t;};
    while(heap.length&&n++<9000){const[f,c]=pop();if(c==e.i){const o=[];for(let k=c;k>=0;k=From[k])o.push(nodes[k]);return o.reverse();}
      const h0=Math.hypot(nodes[c].x-e.x,nodes[c].z-e.z);if(f>G[c]+h0+.01)continue;
      for(const[b,w]of nodes[c].l){const g=G[c]+w+nodes[b].c;if(St[b]!=run||g<G[b]-1e-4){St[b]=run;G[b]=g;From[b]=c;push([g+Math.hypot(nodes[b].x-e.x,nodes[b].z-e.z),b]);}}}
    return null;}
}
