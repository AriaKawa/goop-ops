// Small signed-distance sculpting kit: shapes are functions (x,y,z) => distance.
export const {sin,cos,abs,min,max,sqrt,hypot,PI,atan2,floor,pow}=Math;
const cl=(v,a,b)=>v<a?a:v>b?b:v;
export const sphere=(c,r)=>(x,y,z)=>hypot(x-c[0],y-c[1],z-c[2])-r;
export const ell=(c,r)=>(x,y,z)=>{const a=x-c[0],b=y-c[1],d=z-c[2];
  const k0=sqrt((a/r[0])**2+(b/r[1])**2+(d/r[2])**2),k1=sqrt((a/r[0]**2)**2+(b/r[1]**2)**2+(d/r[2]**2)**2);
  return k1<1e-9?-min(r[0],r[1],r[2]):k0*(k0-1)/k1;};
export const cone=(a,b,ra,rb)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;
  return(x,y,z)=>{const t=cl(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/l,0,1);
  return hypot(x-a[0]-d[0]*t,y-a[1]-d[1]*t,z-a[2]-d[2]*t)-(ra+(rb-ra)*t);};};
export const box=(c,h,r=.01)=>(x,y,z)=>{const a=abs(x-c[0])-h[0]+r,b=abs(y-c[1])-h[1]+r,d=abs(z-c[2])-h[2]+r;
  return hypot(max(a,0),max(b,0),max(d,0))+min(max(a,b,d),0)-r;};
export const torus=(c,R,r,sx=1,sz=1)=>(x,y,z)=>hypot(hypot((x-c[0])/sx,(z-c[2])/sz)-R,y-c[1])-r;
export const chain=(pts,rs,k=0)=>U(k,...pts.slice(1).map((p,i)=>cone(pts[i],p,Array.isArray(rs)?rs[i]:rs,Array.isArray(rs)?rs[i+1]:rs)));
export const smin=(a,b,k)=>{if(k<=0)return min(a,b);const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
export const U=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=smin(d,f[i](x,y,z),k);return d;};
export const sub=(a,b,k=0)=>(x,y,z)=>-smin(-a(x,y,z),b(x,y,z),k);
export const and=(a,b,k=0)=>(x,y,z)=>-smin(-a(x,y,z),-b(x,y,z),k);
export const off=(a,o)=>(x,y,z)=>a(x,y,z)-o;
export const plane=(n,d)=>(x,y,z)=>x*n[0]+y*n[1]+z*n[2]-d;
export const mir=f=>(x,y,z)=>f(abs(x),y,z);
export const rot=(f,c,ax,a)=>{const C=cos(a),S=sin(a);return(x,y,z)=>{x-=c[0];y-=c[1];z-=c[2];let t;
  if(ax=='x'){t=y*C+z*S;z=-y*S+z*C;y=t;}else if(ax=='y'){t=x*C-z*S;z=x*S+z*C;x=t;}else{t=x*C+y*S;y=-x*S+y*C;x=t;}
  return f(x+c[0],y+c[1],z+c[2]);};};
// Paint-on patch: a thin raised layer that follows `base` where the 2D mask is negative.
export const decal=(base,mask,o=.004,depth=.02)=>(x,y,z)=>{const b=base(x,y,z);return max(b-o,-b-depth,mask(x,y,z));};
export const oval=(cx,cy,rx,ry)=>(x,y,z)=>{const a=(x-cx)/rx,b=(y-cy)/ry,k=hypot(a,b);return z<0?1:(k-1)*min(rx,ry);};

export function mesh(f,lo,hi,s){ // surface nets
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s)+2),[nx,ny,nz]=n,V=new Float32Array(nx*ny*nz);
  const id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[id(i,j,k)]=f(lo[0]+(i-.5)*s,lo[1]+(j-.5)*s,lo[2]+(k-.5)*s);
  const vi=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];
  const E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let m=0;const c=[];for(let q=0;q<8;q++){const v=V[id(i+(q&1),j+(q>>1&1),k+(q>>2))];c.push(v);if(v<0)m|=1<<q;}
    if(!m||m==255)continue;let X=0,Y=0,Z=0,N=0;
    for(const[a,b]of E)if((m>>a&1)!=(m>>b&1)){const t=c[a]/(c[a]-c[b]);
      X+=(a&1)+t*((b&1)-(a&1));Y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));Z+=(a>>2)+t*((b>>2)-(a>>2));N++;}
    vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i-.5+X/N)*s,lo[1]+(j-.5+Y/N)*s,lo[2]+(k-.5+Z/N)*s);}
  const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d);};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=V[id(i,j,k)]<0;
    if(a!=V[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],!a);
    if(a!=V[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],!a);
    if(a!=V[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],!a);}
  const N=[],e=s*.35;
  for(let q=0;q<P.length;q+=3){let x=P[q],y=P[q+1],z=P[q+2];
    for(let r=0;r<2;r++){const d=f(x,y,z);let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const l=hypot(a,b,c)||1;a/=l;b/=l;c/=l;
      if(!r){const m=cl(d,-s*.5,s*.5);x-=a*m;y-=b*m;z-=c*m;P[q]=x;P[q+1]=y;P[q+2]=z;}else N.push(a,b,c);}}
  return{P,N,I};}
export function autoBounds(f,lo=[-1,-.1,-.8],hi=[1,2.15,.8]){ // coarse scan, then pad
  const s=.03;let a=[9,9,9],b=[-9,-9,-9];
  for(let z=lo[2];z<=hi[2];z+=s)for(let y=lo[1];y<=hi[1];y+=s)for(let x=lo[0];x<=hi[0];x+=s)if(f(x,y,z)<s*.95){
    a=[min(a[0],x),min(a[1],y),min(a[2],z)];b=[max(b[0],x),max(b[1],y),max(b[2],z)];}
  return[a.map(v=>v-s),b.map(v=>v+s)];}
