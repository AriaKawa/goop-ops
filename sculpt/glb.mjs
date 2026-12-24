// Minimal skinned .glb writer (one mesh, vertex colours, joints/weights).
import fs from 'fs';
export function writeGLB(file,name,joints,m,extras){
  const n=m.P.length/3,P=new Float32Array(m.P.map(v=>Math.round(v*16384)/16384)),N=new Int16Array(n*4),C=new Uint16Array(n*4),J=new Uint8Array(m.J),W=new Uint8Array(m.W);
  for(let i=0;i<n;i++){for(let c=0;c<3;c++)C[i*4+c]=Math.round(m.C[i*3+c]*65535);C[i*4+3]=65535;for(let c=0;c<3;c++)N[i*4+c]=Math.round(m.N[i*3+c]*127)*258;}
  const I=n>65535?new Uint32Array(m.I):new Uint16Array(m.I),idx=Object.fromEntries(joints.map((j,i)=>[j[0],i]));
  const ib=new Float32Array(joints.length*16);joints.forEach((j,i)=>{ib.set([1,0,0,0,0,1,0,0,0,0,1,0,-j[2][0],-j[2][1],-j[2][2],1],i*16);});
  const bufs=[P,N,C,J,W,I,ib];let o=0;const views=[],chunks=[];
  bufs.forEach((b,i)=>{const u=Buffer.from(b.buffer),p=(4-u.length%4)%4;views.push({buffer:0,byteOffset:o,byteLength:u.length,...(i==1?{byteStride:8,target:34962}:i<5?{target:34962}:i==5?{target:34963}:{})});chunks.push(u,Buffer.alloc(p));o+=u.length+p;});
  const mn=[9e9,9e9,9e9],mx=[-9e9,-9e9,-9e9];for(let i=0;i<P.length;i++){mn[i%3]=Math.min(mn[i%3],P[i]);mx[i%3]=Math.max(mx[i%3],P[i]);}
  const nodes=joints.map((j,i)=>{const p=j[1]?joints[idx[j[1]]][2]:[0,0,0],ch=joints.map((k,q)=>k[1]==j[0]?q:-1).filter(q=>q>=0);
    return{name:j[0],translation:j[2].map((v,a)=>v-p[a]),...(ch.length?{children:ch}:{})};});
  nodes.push({name,mesh:0,skin:0,extras});
  const g={asset:{version:'2.0',generator:'goop-ops sculptor'},scene:0,scenes:[{nodes:[0,nodes.length-1]}],nodes,
    skins:[{joints:joints.map((_,i)=>i),inverseBindMatrices:6,skeleton:0}],
    materials:[{name:'toon',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:1}}],
    meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2,JOINTS_0:3,WEIGHTS_0:4},indices:5,material:0}]}],
    accessors:[{bufferView:0,componentType:5126,count:n,type:'VEC3',min:mn,max:mx},{bufferView:1,componentType:5122,normalized:true,count:n,type:'VEC3'},
      {bufferView:2,componentType:5123,normalized:true,count:n,type:'VEC4'},{bufferView:3,componentType:5121,count:n,type:'VEC4'},
      {bufferView:4,componentType:5121,normalized:true,count:n,type:'VEC4'},{bufferView:5,componentType:I instanceof Uint32Array?5125:5123,count:I.length,type:'SCALAR'},
      {bufferView:6,componentType:5126,count:joints.length,type:'MAT4'}],bufferViews:views,buffers:[{byteLength:o}]};
  let js=Buffer.from(JSON.stringify(g));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const bin=Buffer.concat(chunks);
  const h=Buffer.alloc(20);h.writeUInt32LE(0x46546C67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+bin.length,8);h.writeUInt32LE(js.length,12);h.writeUInt32LE(0x4E4F534A,16);
  const h2=Buffer.alloc(8);h2.writeUInt32LE(bin.length,0);h2.writeUInt32LE(0x004E4942,4);
  fs.writeFileSync(file,Buffer.concat([h,js,h2,bin]));return n;}
