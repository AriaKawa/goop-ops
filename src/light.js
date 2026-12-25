// Baked light: a coarse 3D grid over the map holding sky light, sun bounce, lamps and corner darkening.
// Every surface, prop, gun and character reads from it, so rooms are dim, walls pick up colour from what's next to them, and corners darken.
import*as THREE from'three';
const S=.5,TOP=9;
const one=new THREE.Data3DTexture(new Uint8Array([110,110,110,0]),1,1,1);one.needsUpdate=true;
// a 32-cube of random values: soft noise for one texture read
const n3=(()=>{let q=5;const t=new THREE.Data3DTexture(new Uint8Array(32768).map(()=>(q=(q*16807)%2147483647)>>8&255),32,32,32);t.format=THREE.RedFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;})();export const uN3={value:n3};
export const uVol={uN3,uVol:{value:one},uV0:{value:new THREE.Vector3()},uV1:{value:new THREE.Vector3(1,1,1)},uSunDir:{value:new THREE.Vector3(.4,.8,.4).normalize()}};
// shared GLSL. ambient(p,n) gives the baked light arriving at a point
export const NOISE=`uniform mediump sampler3D uN3;
float vnoise(vec3 p){p=vec3(.8*p.x+.36*p.y-.48*p.z,-.6*p.x+.48*p.y-.64*p.z,.8*p.y+.6*p.z);vec3 i=floor(p),f=p-i;return texture(uN3,(i+f*f*(3.-2.*f)+.5)/32.).r;}`;
export const VOL=`uniform mediump sampler3D uVol;uniform vec3 uV0,uV1,uSunDir;
vec3 ambient(vec3 p,vec3 n){vec3 q=(p+n*.42-uV0)*uV1;vec4 v=texture(uVol,clamp(q,0.,1.));vec4 f=texture(uVol,clamp((p+n*.8-uV0)*uV1,0.,1.));float ao=1.-.72*smoothstep(.1,.64,min(v.a,f.a+.14));return mix(v.rgb,f.rgb,.35)*ao*(.86+.14*n.y);}
`+NOISE;
const lin=new THREE.Color();
export class LightVol{
  // o: size, sun dir, sky / sunCol colours, lamps [{x,y,z,r,c,i}]
  constructor(w,o){const[x0,z0,x1,z1]=o.size;this.x0=x0-1;this.y0=-.5;this.z0=z0-1;const nx=this.nx=Math.ceil((x1+1-this.x0)/S),ny=this.ny=Math.ceil((TOP-this.y0)/S),nz=this.nz=Math.ceil((z1+1-this.z0)/S),N=nx*ny*nz,id=(i,j,k)=>i+nx*(j+ny*k);this.id=id;
    const cov=new Float32Array(N),alb=new Uint8Array(N),cols=[[.55,.52,.5]],ci={};
    for(const b of w.b){if(b.nl)continue;let c=0;if(b.col){if(!(b.col in ci)){lin.set(b.col);ci[b.col]=cols.push([lin.r,lin.g,lin.b])-1;}c=ci[b.col];}
      const r=(a,b2,o0,n)=>[Math.max(0,Math.floor((a-o0)/S+.001)),Math.min(n-1,Math.ceil((b2-o0)/S-.001)-1)],[i0,i1]=r(b.x0,b.x1,this.x0,nx),[j0,j1]=r(b.y0,b.y1,this.y0,ny),[k0,k1]=r(b.z0,b.z1,this.z0,nz),fr=(a,b2,o0,i)=>Math.max(0,Math.min(b2,o0+(i+1)*S)-Math.max(a,o0+i*S))/S;
      for(let k=k0;k<=k1;k++){const fz=fr(b.z0,b.z1,this.z0,k);for(let j=j0;j<=j1;j++){const fy=fr(b.y0,b.y1,this.y0,j);for(let i=i0;i<=i1;i++){const fx=fr(b.x0,b.x1,this.x0,i),v=Math.max(fx*fy*(fz>.08),fx*fz*(fy>.08),fy*fz*(fx>.08)),q=id(i,j,k);if(v>cov[q]){cov[q]=v;alb[q]=c;}}}}}
    const solid=this.solid=new Uint8Array(N);for(let q=0;q<N;q++)solid[q]=cov[q]>.45?1:0;
    // sky: sweep the grid along each direction, so a cell sees the sky if the next cell up that way does
    const sky=new Float32Array(N),vis=new Float32Array(N);let tw=0;const D=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)D.push([a,1,b]);D.push([2,1,0],[-2,1,0],[0,1,2],[0,1,-2]);
    for(const[a,,b]of D){const l=Math.hypot(a,1,b),wt=(1/l)**.7;tw+=wt;for(let j=ny-1;j>=0;j--)for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){const q=id(i,j,k);if(solid[q]){vis[q]=0;continue;}let v=1;if(j<ny-1){const i2=i+a,k2=k+b;if(i2<0||k2<0||i2>=nx||k2>=nz)v=1;else{v=vis[id(i2,j+1,k2)];if(Math.abs(a)==2||Math.abs(b)==2)v*=1-solid[id(i+a/2,j,k+b/2)];}}vis[q]=v;sky[q]+=v*wt;}}
    for(let q=0;q<N;q++)sky[q]/=tw;
    // sun: march toward it through the grid, then throw the colour of each lit surface back into the air beside it
    const s=new THREE.Vector3(...o.sun).normalize(),L=[0,1,2].map(()=>new Float32Array(N)),st=.45/S,clear=(i,j,k,dx,dy,dz,n)=>{for(let t=1;t<=n;t++){const a=Math.floor(i+.5+dx*t),b=Math.floor(j+.5+dy*t),c=Math.floor(k+.5+dz*t);if(b>=ny||a<0||c<0||a>=nx||c>=nz)return 1;if(b<0||solid[id(a,b,c)])return 0;}return 1;};
    const sc=lin.set(o.sunCol).toArray(),nb=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=id(i,j,k);if(solid[q])continue;let sun=-1;for(const[a,b,c]of nb){const d=-(a*s.x+b*s.y+c*s.z);if(d<=.05)continue;const u=i+a,v=j+b,x=k+c;if(u<0||v<0||x<0||u>=nx||v>=ny||x>=nz)continue;const p=id(u,v,x);if(!solid[p])continue;if(sun<0)sun=clear(i,j,k,s.x*st,s.y*st,s.z*st,60);if(!sun)break;const A=cols[alb[p]];for(let m=0;m<3;m++)L[m][q]+=A[m]*sc[m]*d*.62;}}
    for(const l of o.lamps??[]){lin.set(l.c);const c=lin.toArray(),I=(l.x-this.x0)/S,J=(l.y-this.y0)/S,K=(l.z-this.z0)/S,R=l.r/S;for(let k=Math.max(0,K-R|0);k<Math.min(nz,K+R);k++)for(let j=Math.max(0,J-R|0);j<Math.min(ny,J+R);j++)for(let i=Math.max(0,I-R|0);i<Math.min(nx,I+R);i++){const q=id(i,j,k);if(solid[q])continue;const dx=I-i-.5,dy=J-j-.5,dz=K-k-.5,d=Math.hypot(dx,dy,dz);if(d>=R)continue;const n=Math.max(1,Math.floor(d)-1);if(!clear(i,j,k,dx/d,dy/d,dz/d,n))continue;const f=(1-(d/R)**2)**2*l.i;for(let m=0;m<3;m++)L[m][q]+=c[m]*f*.5;}}
    for(let m=0;m<3;m++){const inj=L[m];let cur=inj.slice(),nx2=new Float32Array(N);const Y=nx,Z=nx*ny;for(let it=0;it<9;it++){for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const q=id(i,j,k);if(!solid[q])nx2[q]=inj[q]*.45+.152*(cur[q-1]+cur[q+1]+cur[q-Y]+cur[q+Y]+cur[q-Z]+cur[q+Z]);}[cur,nx2]=[nx2,cur];}L[m]=cur;}
    const kc=lin.set(o.sky).toArray(),out=[0,1,2].map(m=>{const a=new Float32Array(N);for(let q=0;q<N;q++)a[q]=o.floor[m]+kc[m]*sky[q]**.85*o.skyK+L[m][q]*o.bounce;return a;});
    // carry open-air light a few cells into solid ones, so a surface that sits a little inside its collider isn't black
    const done=new Uint8Array(N);for(let q=0;q<N;q++)done[q]=1-solid[q];const nbr=[1,-1,nx,-nx,nx*ny,-nx*ny];for(let it=0;it<4;it++){const L2=[];for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const q=id(i,j,k);if(done[q])continue;let n=0,v=[0,0,0];for(const e of nbr)if(done[q+e]){n++;for(let m=0;m<3;m++)v[m]+=out[m][q+e];}if(n)L2.push([q,v[0]/n,v[1]/n,v[2]/n]);}for(const[q,a,b,c]of L2){done[q]=1;out[0][q]=a;out[1][q]=b;out[2][q]=c;}}
    let oc=cov;const ax=(src,step,lim)=>{const d=new Float32Array(N);for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=id(i,j,k),p=step==1?i:step==nx?j:k;d[q]=src[q]*.5+(p>0?src[q-step]:src[q])*.25+(p<lim-1?src[q+step]:src[q])*.25;}return d;};oc=ax(ax(ax(oc,1,nx),nx,ny),nx*ny,nz);
    const T=new Uint8Array(N*4);for(let q=0;q<N;q++){for(let m=0;m<3;m++)T[q*4+m]=Math.min(255,out[m][q]*255);T[q*4+3]=Math.min(255,oc[q]*255);}
    this.T=T;const t=this.tex=new THREE.Data3DTexture(T,nx,ny,nz);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;
    uVol.uVol.value=t;uVol.uV0.value.set(this.x0,this.y0,this.z0);uVol.uV1.value.set(1/(nx*S),1/(ny*S),1/(nz*S));uVol.uSunDir.value.copy(s);this.sun=s;this.open=[0,1,2].map(m=>o.floor[m]+kc[m]*o.skyK);}
  // light at a point, on the CPU, for characters and the gun in your hands
  at(p,o){const c=(v,n)=>v<0?0:v>=n?n-1:v,q=this.id(c(Math.floor((p.x-this.x0)/S),this.nx),c(Math.floor((p.y-this.y0)/S),this.ny),c(Math.floor((p.z-this.z0)/S),this.nz))*4;return o.setRGB(this.T[q]/255,this.T[q+1]/255,this.T[q+2]/255);}
  dispose(){this.tex.dispose();}
}
