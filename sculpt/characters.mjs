// The seven operators. Faces +Z, feet at y=0, metres. Every P(...) is one coloured part.
import{sphere,ell,cone,box,torus,chain,U,sub,and,off,plane,mir,rot,decal,oval,mesh,autoBounds,smin,sin,cos,abs,min,max,hypot,PI,atan2,floor}from'./sdf.mjs';
import{writeGLB}from'./glb.mjs';
import{MeshoptSimplifier}from'meshoptimizer';await MeshoptSimplifier.ready;
const slim=g=>{const n=g.I.length/3,t=Math.max(120,Math.round(n*.2))*3;if(g.I.length<=t)return g;const V=new Float32Array(g.P);
  const[I]=MeshoptSimplifier.simplify(new Uint32Array(g.I),V,3,t,.006,[]);const map=new Map(),o={P:[],N:[],I:[]};
  for(const i of I){if(!map.has(i)){map.set(i,o.P.length/3);for(let k=0;k<3;k++){o.P.push(g.P[i*3+k]);o.N.push(g.N[i*3+k]);}}o.I.push(map.get(i));}return o;};
const lin=h=>[1,3,5].map(i=>{const c=parseInt(h.substr(i,2),16)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
const SK='#f1cbb0';
function sculpt(id,joints,parts,extras){
  const J=Object.fromEntries(joints.map((j,i)=>[j[0],{i,p:j[2],par:j[1],kid:j[3]||j[2]}])),m={P:[],N:[],C:[],J:[],W:[],I:[]};
  for(const{c,f,b,s=.012,lo,hi}of parts){
    let B=lo?[lo,hi]:autoBounds(f);const g=slim(mesh(f,B[0],B[1],s)),base=m.P.length/3,col=lin(c);
    if(!g.P.length)console.log('EMPTY PART',id,c,b);
    for(let q=0;q<g.P.length;q+=3){const p=[g.P[q],g.P[q+1],g.P[q+2]];m.P.push(...p);m.N.push(g.N[q],g.N[q+1],g.N[q+2]);m.C.push(...col);
      let w;if(typeof b=='string')w=[[J[b].i,1]];else{w=b.map(n=>{const a=J[n].p,e=J[n].kid,d=[0,1,2].map(i=>e[i]-a[i]),l=d[0]**2+d[1]**2+d[2]**2||1e-9;
          let k=1;if(n.startsWith('upperArm')&&b.includes('chest')){const X=abs(a[0]),u=p[0]*Math.sign(a[0]);k=max(0,min(1,(u-X*.6)/(X*.4)))*max(0,min(1,(p[1]-(a[1]-.34))/.1));}
          const t=max(0,min(1,(p[0]-a[0])*d[0]/l+(p[1]-a[1])*d[1]/l+(p[2]-a[2])*d[2]/l));
          return[J[n].i,k/(hypot(p[0]-a[0]-d[0]*t,p[1]-a[1]-d[1]*t,p[2]-a[2]-d[2]*t)+.012)**6];}).sort((x,y)=>y[1]-x[1]).slice(0,4);}
      let S=w.reduce((a,x)=>a+x[1],0),L=255;const ww=w.map(x=>{const v=Math.round(x[1]/S*255);L-=v;return v;});ww[0]+=L;
      for(let i=0;i<4;i++){m.J.push(w[i]?.[0]??0);m.W.push(ww[i]??0);}}
    for(const i of g.I)m.I.push(i+base);}
  const n=writeGLB(`models/${id}.glb`,id,joints,m,extras);console.log(id,n,'verts',m.I.length/3|0,'tris');}

// ---------------------------------------------------------------- humans
function human(o){
  const w=o.w??1,sh=o.shoulder??.165,ar=o.arm??.036,lr=o.leg??.062,H=o.hip??.9,T=o.torso??.5,top=H+T,hc=top+(o.neck??.05)+o.head[1],[hx,hy,hz]=o.head,hz0=.015;
  const hip=[0,H,0],spine=[0,H+T*.28,0],chest=[0,H+T*.58,0],neck=[0,top,0],head=[0,top+.05,0];
  const S=[sh,top-.055,0],E=[sh+.17,top-.25,-.01],W=[sh+.33,top-.43,.02],HD=[sh+.38,top-.49,.03];
  const L=[o.legx??.085,H-.02,0],K=[(o.legx??.085)+.012,H*.52,.012],A=[(o.legx??.085)+.016,.085,-.005],TO=[(o.legx??.085)+.025,.04,.13];
  const ey=hc+(o.eyeY??.014),ex=o.eyeX??.056,er=o.eyeR??.06,ez=o.eyeZ??(hz0+hz*.83),mth=[0,hc+(o.mouthY??-.105),hz0+hz*.8];
  const N=(p)=>[-p[0],p[1],p[2]];
  const joints=[['root','',[0,0,0]],['hips','root',hip,spine],['spine','hips',spine,chest],['chest','spine',chest,neck],['head','chest',head,[0,hc,0]],['mouth','head',mth],['lids','head',[0,ey,ez]]];
  for(const[s,f]of[['L',p=>p],['R',N]])joints.push(['upperArm'+s,'chest',f(S),f(E)],['lowerArm'+s,'upperArm'+s,f(E),f(W)],['hand'+s,'lowerArm'+s,f(W),f(HD)],['upperLeg'+s,'hips',f(L),f(K)],['lowerLeg'+s,'upperLeg'+s,f(K),f(A)],['foot'+s,'lowerLeg'+s,f(A),f(TO)]);
  const P=[],add=(c,f,b,s,x)=>P.push({c,f,b,s,...x});
  const skin=o.skin??SK,limb=o.armSkin??skin;
  // head: egg skull + jaw
  const jaw=o.jaw??[hx*.78,hy*.62,hz*.8],face=o.face??U(.09,ell([0,hc+hy*.16,hz0],[hx,hy*.84,hz]),ell([0,hc-hy*.36,hz0+.012],jaw));
  add(o.headColor??skin,face,'head',.009);
  if(!o.noNeck)add(o.headColor?limb:skin,cone([0,top-.04,-.01],[0,top+.09,0],(o.neckR??.052)*1.08,o.neckR??.052),['chest','head'],.012);
  if(!o.noEars)add(skin,mir(sub(ell([hx*1.0,hc-.005,-.012],[.021,.047,.034]),ell([hx*1.0+.02,hc,.004],[.014,.028,.017]),.01)),'head',.007);
  if(!o.noNose)add(skin,o.nose??U(.03,cone([0,ey-.01,hz0+hz*.86],[0,ey-.062,hz0+hz+.022],.013,.021),ell([0,ey-.066,hz0+hz+.008],[.027,.017,.022])),'head',.007);
  // eyes, pupils, lids
  add(o.eyeCol??'#ffffff',mir(sphere([ex,ey,ez],er)),'head',.008);
  const px=o.px??.0,py=o.py??0;
  for(const s of[1,-1]){const q=[s*(ex-.006)+px,ey+py,ez],dz=Math.sqrt(max(0,er*er-(q[0]-s*ex)**2-py*py));add('#17131a',ell([q[0],q[1],ez+dz-.002],[.0155,.0155,.007]),'head',.0035);}
  add(o.lid??skin,mir(sub(and(sphere([ex,ey,ez],er+.0045),plane([0,-1,.12],-ey-er*(o.lidCut??.42)+ez*.12)),sphere([ex,ey,ez],er-.009))),'lids',.0055);
  const bc=o.brow??'#2a1c18',ba=o.browA??.012;
  if(!o.noBrow)add(bc,mir(chain([[ex-.045,ey+er+.012-ba,ez+er*.45],[ex,ey+er+.019,ez+er*.42],[ex+.045,ey+er+.006+ba*.5,ez+er*.05]],[.0065,.008,.005])),'head',.006);
  // mouth: interior, tongue, teeth, all hugging the face
  const mb=o.mouthBase??face,[mw,mh]=o.mouth??[.062,.03],my=mth[1];
  const M=o.mouthShape??((x,y,z)=>{const u=x/mw;return z<0?1:max(abs(x)-mw,(y-(my+mh*.55+u*u*mh*.5)),(my-mh*.75+u*u*mh*1.25)-y);});
  add('#1c0f12',decal(mb,(x,y,z)=>M(x,y,z)-.006,.005),'mouth',.0045);
  add('#5a1217',decal(mb,M,.0075),'mouth',.0045);
  add('#e58a90',decal(mb,(x,y,z)=>max(M(x,y,z)+.003,hypot((x)/1.5,(y-(my-mh*.95)))-mh*.62),.0095),'mouth',.0045);
  add('#fffdf6',decal(mb,(x,y,z)=>max(M(x,y,z)+.003,(my+mh*.12+(x/mw)**2*mh*.45)-y),.0105),'mouth',.0045);
  // torso + sleeves
  const tw=o.torsoShape??U(.12,ell([0,H+T*.72,0],[sh*1.03,T*.36,.105*w]),ell([0,H+T*.28,.005],[sh*.88,T*.42,.1*w]));
  const slE=[S[0]+(E[0]-S[0])*(o.sleeve??.72),S[1]+(E[1]-S[1])*(o.sleeve??.72),-.007];
  const shirt=U(o.shK??.05,tw,mir(cone(S,slE,(o.slR??.058),(o.slR2??.062))));
  const hem=o.hem??H-.015;
  add(o.shirt,and(shirt,plane([0,-1,0],-hem),.012),['hips','spine','chest','upperArmL','upperArmR'],.013);
  add(o.shirtDark,sub(and(off(shirt,.004),(x,y,z)=>abs(y-hem-.012)-.011),off(shirt,-.012)),['hips','spine'],.008);
  add(o.shirtDark,and(sub(off(mir(cone(S,slE,(o.slR??.058),(o.slR2??.062))),.0045),off(mir(cone(S,slE,(o.slR??.058),(o.slR2??.062))),-.014)),(x,y,z)=>{const t=((abs(x)-S[0])*(E[0]-S[0])+(y-S[1])*(E[1]-S[1]))/((E[0]-S[0])**2+(E[1]-S[1])**2);return max(abs(t-(o.sleeve??.72)-.12)*.25-.011,sh+.04-abs(x));}),['upperArmL','upperArmR'],.008);
  add(o.shirtDark,torus([0,top-.002,-.004],(o.neckR??.052)+.014,.009),'chest',.007);
  // arms + hands (gripping pose)
  add(limb,mir(U(.03,cone(S,E,ar*1.12,ar),cone(E,W,ar*1.05,ar*.78))),['upperArmL','upperArmR','lowerArmL','lowerArmR','handL','handR'],.011);
  const d=[.68,-.72,.1],hr=o.hand??1,hp=(a,b,c)=>[W[0]+d[0]*a+.72*b,W[1]+d[1]*a+.68*b,W[2]+c]; // along, outward, forward
  let fing=[cone(hp(-.01,0,0),hp(.045*hr,.0,0),.027*hr,.034*hr)];
  for(let i=0;i<4;i++){const z=(i-1.5)*.0205*hr,l=[.05,.057,.054,.043][i]*hr;fing.push(chain([hp(.05*hr,.004,z),hp(.05*hr+l*.55,-.004,z),hp(.052*hr+l*.62,-.034,z),hp(.052*hr+l*.2,-.045,z)],[.0125,.0118,.0112,.0105].map(v=>v*hr),.006));}
  fing.push(chain([hp(.015,-.005,.028*hr),hp(.04*hr,-.02,.05*hr),hp(.065*hr,-.036,.044*hr)],[.0145,.013,.011].map(v=>v*hr),.008));
  add(limb,mir(U(.012,...fing)),['handL','handR'],.0066);
  if(o.watch)add('#23232b',mir((x,y,z)=>x<0?1:max(cone(E,W,ar*1.05+.007,ar*.78+.007)(x,y,z),abs((x-W[0])*.68-(y-W[1])*.72+.03)-.011)),['lowerArmL'],.006);
  // trousers, belt, pouches, boots
  const pants=o.pantsShape??U(.05,ell([0,H-.005,0],[o.hipR??.135,.09,.095*w]),mir(cone(L,K,lr*1.15,lr*.95)),mir(cone(K,[A[0],A[1]+.02,A[2]],lr*.95,lr*.86)));
  add(o.pants,pants,['hips','upperLegL','upperLegR','lowerLegL','lowerLegR'],.013);
  if(!o.noBelt){const by=hem-.004;add('#3b2c22',and(sub(off(o.beltBase??tw,.009),off(o.beltBase??tw,-.02)),(x,y,z)=>abs(y-by)-.017),'hips',.009);
    add('#d8b24a',box([0,by,o.beltZ??.105*w+.006],[.022,.018,.008],.004),'hips',.006);}
  const pk=o.pouchX??.135;add('#5b5d43',U(0,box([pk,H-.06,.045],[.036,.05,.032],.012),box([-pk,H-.06,.045],[.036,.05,.032],.012)),'hips',.009);
  add('#45472f',U(0,box([pk,H-.032,.049],[.039,.022,.034],.01),box([-pk,H-.032,.049],[.039,.022,.034],.01)),'hips',.009);
  const shoe=U(.03,ell([TO[0],.055,.0],[.052,.055,.075]),ell([TO[0]+.003,.043,.085],[.054,.043,.088]));
  add(o.shoe??'#2b2a30',mir(and(shoe,plane([0,-1,0],-.018),.008)),['footL','footR'],.01);
  add(o.sole??'#e9e4da',mir((x,y,z)=>max(shoe(x,.045,z)-.006,abs(y-.013)-.013)),['footL','footR'],.008);
  o.extra?.({add,hc,hx,hy,hz,hz0,face,top,H,T,sh,ey,ex,ez,er,tw,shirt,S,E,W,mth});
  sculpt(o.id,joints,P,{height:hc+hy+.06,headY:hc,headR:max(hx,hy)});}

// caps ----------------------------------------------------------------
const cap=(a,{hc,hx,hy,hz,hz0},{col,brimCol=col,front,back,fwd=1,lift=.42,under='#1b1b20'})=>{
  const y0=hc+hy*(lift+(fwd>0?.14:.06))-.01,dome=and(ell([0,hc+hy*.38,hz0-.012],[hx+.02,hy*.84,hz+.022]),plane([0,-1,.1*fwd],-y0+.002),.012),f0=fwd;
  a(col,dome,'head',.009);
  if(front)a(front,and(decal(dome,(x,y,z)=>max(.012-z*fwd,abs(x)-hx*.78),.005,.012),plane([0,-1,0],-y0-.006)),'head',.007);
  a(brimCol,rot((x,y,z)=>{const zz=(z-hz0)*f0,r=hypot(x/(hx*.93),(zz-hz*.62)/(hz*.98));return max((r-1)*.09,abs(y-(y0+.014)+x*x*1.1)-.008,.03-zz);},[0,y0,hz0],'x',.05*f0),'head',.007);
  a(under,and(sub(off(dome,.004),off(dome,-.02)),(x,y,z)=>abs(y-y0-.012-.1*fwd*z)-.007),'head',.007);
  a(brimCol,ell([0,hc+hy*1.22,hz0-.012],[.014,.009,.014]),'head',.005);return{y0,dome};};
const stubble=(a,face,hc,hy,n,c='#5a4640')=>{const my=hc-hy*.56;
  a('#d3ab96',decal(face,(x,y,z)=>z<.0?1:max((y-(hc-hy*.4+abs(x)*.9+.0*z))*.7,.052-hypot(x*.8,(y-my)*1.15)),.0022),'head',.0065);
  const pts=[];for(let r=0;r<3;r++)for(let i=0;i<7;i++)pts.push([(i-3+(r&1)*.5)*.0165,hc-hy*(.86+r*.055)+abs(i-3)*.0035]);
  a(c,decal(face,(x,y,z)=>{let d=1;for(const p of pts)d=min(d,max(abs(x-p[0])-.0019,abs(y-p[1])-.0052));return z<.02?1:d;},.0045),'head',.0034);};
const pack=(a,top,c,c2,z=-.17,w=.11)=>{a(c,U(.02,box([0,top-.21,z],[w,.15,.06],.04),box([0,top-.27,z-.055],[w*.72,.075,.03],.02)),'chest',.012);
  a(c2,U(0,box([0,top-.09,z-.005],[w*1.03,.018,.064],.01),box([0,top-.215,z-.088],[w*.5,.008,.006],.004)),'chest',.008);
  };
const straps=(a,shirt,c,x0=.095)=>a(c,and(sub(off(shirt,.011),off(shirt,-.01)),(x,y,z)=>max(abs(abs(x)-x0)-.017,-z-.12)),['chest','spine'],.008);

const C={
cloakzy(){human({id:'cloakzy',head:[.118,.205,.128],neck:.03,shirt:'#4a5590',shirtDark:'#38416f',pants:'#2d2d35',px:.012,browA:.0,mouth:[.056,.032],mouthY:-.115,jaw:[.09,.125,.105],hip:.93,torso:.49,watch:1,
  extra(k){const{add,hc,hx,hy,hz,hz0,face}=k,hair='#1d1a20';cap(add,k,{col:'#232329',fwd:-1,lift:.44,under:'#131317'});
    add(hair,and(sub(off(face,.014),face),(x,y,z)=>max(z-.045+max(0,(hc-y))*.55,hc-.075-y,y-hc-hy*.6)),'head',.008);
    add(hair,U(.008,...[[[.03,.5,.93],[-.005,.36,1.02],[-.05,.27,1.0]],[[.05,.48,.86],[.03,.33,1.0],[.008,.25,1.02]],[[-.03,.5,.9],[-.06,.36,.92],[-.082,.28,.8]]].map(q=>chain(q.map(([x,a,b])=>[x,hc+hy*a,hz0+hz*b]),[.019,.014,.003]))),'head',.006);
    if(0)add(hair,U(.008,chain([[.03,hc+hy*.62,hz0+hz*.86],[-.005,hc+hy*.5,hz0+hz*1.0],[-.045,hc+hy*.4,hz0+hz*.98]],[.018,.014,.004]),chain([[.045,hc+hy*.6,hz0+hz*.8],[.03,hc+hy*.46,hz0+hz*.98],[.012,hc+hy*.38,hz0+hz*1.0]],[.018,.012,.003]),chain([[-.03,hc+hy*.62,hz0+hz*.84],[-.055,hc+hy*.5,hz0+hz*.88],[-.078,hc+hy*.42,hz0+hz*.76]],[.016,.012,.003])),'head',.006);
    stubble(add,face,hc,hy,22);}});},
summit(){human({id:'summit',noBrow:1,head:[.12,.19,.13],neck:.035,shirt:'#96969e',shirtDark:'#77777f',pants:'#453f58',lidCut:.1,mouth:[.05,.018],mouthY:-.105,px:-.01,hip:.9,torso:.5,jaw:[.1,.12,.11],shoe:'#38323f',
  extra(k){const{add,hc,hx,hy,hz,hz0,face,top,shirt}=k;const c=cap(add,k,{col:'#26252b',brimCol:'#d8232f',lift:.4});
    add('#2a1f20',and(sub(off(face,.011),face),(x,y,z)=>max(z-.03+max(0,(hc-y))*.6,hc-.05-y,y-hc-hy*.55)),'head',.008);
    add('#d8232f',decal(c.dome,(x,y,z)=>{if(z<0)return 1;const a=x,b=y-(hc+hy*.89),r=hypot(a,b),t=atan2(b,a);return max(abs(((r-.005*t/PI)%.021)-.0105)-.0048,r-.036);},.005),'head',.0045);
    pack(add,top,'#8a3a44','#5f2630');straps(add,shirt,'#5f2630');}});},
gimmick(){human({id:'gimmick',head:[.112,.195,.122],neck:.035,shirt:'#74608c',shirtDark:'#594a6d',pants:'#34343d',mouth:[.05,.035],mouthY:-.125,hip:.9,torso:.48,lidCut:.55,jaw:[.088,.115,.1],eyeR:.055,watch:1,
  extra(k){const{add,hc,hx,hy,hz,hz0,face,mth}=k,hair='#2b2023';cap(add,k,{col:'#2b3044',fwd:-1,lift:.42,under:'#1b1e2c'});
    add(hair,and(sub(off(face,.013),face),(x,y,z)=>max(z-.04+max(0,(hc-y))*.6,hc-.06-y,y-hc-hy*.55)),'head',.008);
    add(hair,U(.006,...[[[.05,.48,.88],[0,.36,1.02],[-.045,.25,1.02]],[[0,.5,.93],[-.045,.36,.95],[-.078,.28,.82]]].map(q=>chain(q.map(([x,a,b])=>[x,hc+hy*a,hz0+hz*b]),[.018,.014,.003]))),'head',.006);
    if(0)add(hair,U(.006,chain([[.05,hc+hy*.58,hz0+hz*.82],[.0,hc+hy*.5,hz0+hz*1.0],[-.04,hc+hy*.38,hz0+hz*1.0]],[.017,.014,.003]),chain([[.0,hc+hy*.6,hz0+hz*.86],[-.045,hc+hy*.48,hz0+hz*.9],[-.075,hc+hy*.4,hz0+hz*.78]],[.017,.012,.003])),'head',.006);
    const my=mth[1]+.044,z=hz0+hz*.97; // the moustache
    add('#332126',mir(chain([[0,my+.004,z+.006],[.035,my+.006,z],[.068,my-.012,z-.026],[.092,my-.006,z-.052],[.1,my+.012,z-.06]],[.015,.019,.0135,.007,.003],.012)),'head',.0055);
    stubble(add,face,hc,hy,10);}});},
gingy(){human({id:'gingy',head:[.116,.185,.122],neck:.03,shirt:'#9a72bd',shirtDark:'#7a579b',pants:'#2c2b33',shoulder:.135,arm:.029,leg:.054,hip:.86,torso:.44,slR:.048,slR2:.053,neckR:.04,hipR:.128,skin:'#f5d3bd',mouth:[.036,.017],mouthY:-.105,eyeR:.062,browA:.018,brow:'#a63e1d',jaw:[.082,.1,.098],pouchX:.128,
  torsoShape:U(.08,ell([0,1.19,0],[.128,.145,.09]),ell([0,1.18,.035],[.108,.065,.085]),ell([0,.95,0],[.128,.13,.088]),ell([0,1.06,0],[.1,.12,.078])),lid:'#eebfa6',
  extra(k){const{add,hc,hx,hy,hz,hz0,face,top,shirt}=k,h='#e8622d',h2='#c94c20';
    const y0=hc+hy*.36,dome=and(ell([0,hc+hy*.46,hz0-.014],[hx+.024,hy*.9,hz+.024]),plane([0,-1,.12],-y0),.02);
    add('#f58a9b',dome,'head',.009);
    add('#fa9fae',(x,y,z)=>max(abs(y-y0-.03-.12*z)-.032,hypot(x/(hx+.036),(z-hz0+.014)/(hz+.036))*.14-.14,.105-hypot(x/(hx+.036),(z-hz0+.014)/(hz+.036))*.14),'head',.008);
    add('#e2748a',(x,y,z)=>{const r=hypot(x/(hx+.036),(z-hz0+.014)/(hz+.036))*.14,a=atan2(x,z)*18/PI/2;return max(abs(y-y0-.03-.12*z)-.026,r-.1425,.137-r,.2-abs(((a%1)+1)%1-.5));},'head',.0065);
    const back=U(.05,ell([0,hc+.0,-.035],[hx+.028,hy*.8,.115]),ell([0,hc-.17,-.075],[.125,.17,.062]),ell([0,hc-.31,-.095],[.095,.12,.045]));
    add(h,sub(back,ell([0,hc-.02,.12],[hx*.99,hy*1.2,.14]),.01),['head','head'],.011);
    add(h,mir(U(.02,chain([[hx*.72,hc+hy*.42,.085],[hx+.012,hc+.02,.068],[hx+.02,hc-.12,.055],[hx+.03,hc-.235,.07],[hx+.012,hc-.31,.085]],[.032,.033,.033,.028,.006],.02),chain([[hx+.01,hc+.02,.02],[hx+.035,hc-.15,.02],[hx+.04,hc-.27,.03],[hx+.02,hc-.36,.045]],[.032,.034,.028,.005],.02))),'head',.009);
    add(h2,mir(chain([[hx+.018,hc+.04,.095],[hx+.036,hc-.1,.08],[hx+.05,hc-.22,.088]],[.004,.0055,.003])),'head',.0055);
    add('#5b2030',mir(chain([[k.ex+.05,k.ey+.03,k.ez+.032],[k.ex+.075,k.ey+.045,k.ez+.022]],[.006,.002])),'lids',.005);
    pack(add,top,'#3c5f93','#2a4469',-.15,.1);straps(add,shirt,'#2a4469',.08);}});},
coconut(){const hc=1.655,F=(x,y,z)=>{const t=(y-hc)/.2,r=.142+.012*t-.055*max(0,-t-.25)**1.6;return max(hypot(x,z-.01)*1-r,abs(y-hc)-.185)*.93;};
  const shell=and(U(.0,F),(x,y,z)=>-1,.03),round=(x,y,z)=>{const r=.147-.05*max(0,-(y-hc)/.2-.2)**1.5+.008*(y-hc)/.2,a=hypot(x,z-.01)-r+.04,b=abs(y-hc+.005)-.19+.04;return min(max(a,b),0)+hypot(max(a,0),max(b,0))-.04;};
  const bowl=sub(round,(x,y,z)=>max(hypot(x,z-.01)-.122,hc+.06-y),.004),flat=and(bowl,plane([0,1,0],hc+.165),.004);
  human({id:'coconut',head:[.147,.19,.147],neck:.03,face:flat,headColor:'#d08a48',armSkin:SK,shirt:'#7f3448',shirtDark:'#632638',pants:'#36363f',hip:.91,torso:.505,neckR:.06,noEars:1,noNose:1,lid:'#b9743a',lidCut:.3,eyeR:.057,eyeY:.055,eyeZ:.115,mouth:[.056,.04],mouthY:-.088,brow:'#3a2115',mouthBase:off(round,.014),watch:1,
  extra(k){const{add}=k;
    add('#faf5ea',(x,y,z)=>max(abs(hypot(x,z-.01)-.133)-.0125,abs(y-hc-.166)-.006),'head',.007);
    add('#f1e3c9',(x,y,z)=>max(hypot(x,z-.01)-.124,abs(y-hc-.075)-.012),'head',.012);
    add('#a96a33',(x,y,z)=>{const a=atan2(x,z-.01),r=hypot(x,z-.01);const v=abs(sin(a*7+sin(y*37)*.5))*.07;return max(round(x,y,z)-.003,-round(x,y,z)-.012,v-.0032,abs(y-hc-.09)-.055,z>.07?1:-1);},'head',.0055);
    const beard=(x,y,z)=>{const a=abs(atan2(x,z-.01)),lim=hc-.018+.05*max(0,a-.75)+(a>1.15?.115:0)*min(1,(a-1.15)*6)-(a<.5?.0:0);return max(y-lim,a-1.72);};
    add('#262227',sub(and(off(round,.014),beard,.012),off(round,-.02)),'head',.008);
    add('#262227',mir(chain([[0,hc-.043,.166],[.04,hc-.04,.16],[.078,hc-.066,.142],[.088,hc-.1,.13]],[.015,.018,.016,.01],.012)),'head',.007);
    add('#262227',U(.01,chain([[0,hc-.17,.13],[0,hc-.215,.125]],[.05,.014]),chain([[.04,hc-.17,.11],[.04,hc-.2,.11]],[.03,.01]),chain([[-.04,hc-.17,.11],[-.04,hc-.2,.11]],[.03,.01])),'head',.008);
    add('#5b7be0',chain([[-.05,hc+.05,-.04],[-.075,hc+.255,-.065],[-.125,hc+.29,-.068]],.0125),'head',.006);
    add('#8aa4f5',U(0,...[.1,.15,.2].map(q=>torus([-.05-.025*q*4.9+.012,hc+.05+q,-.04-.025*q*4.9+.012],.0115,.0042))),'head',.0045);}});},
hutch(){const H=.72,T=.72;
  const belly=U(.16,ell([0,H+T*.78,-.005],[.235,.2,.165]),ell([0,H+T*.34,.06],[.35,.3,.31]),ell([0,H+.06,.02],[.3,.17,.23]));
  human({id:'hutch',head:[.132,.185,.138],neck:.0,w:2,shirt:'#a2a2a6',shirtDark:'#85858a',pants:'#2b2b31',hip:H,torso:T,shoulder:.24,arm:.062,leg:.095,legx:.13,slR:.088,slR2:.092,shK:.09,neckR:.075,torsoShape:belly,hipR:.26,hem:H-.0,noBelt:1,noBrow:1,pouchX:.31,hand:1.18,sleeve:.78,mouth:[.058,.04],mouthY:-.1,browA:.0,brow:'#6e2f14',jaw:[.12,.12,.12],px:.0,
  pantsShape:U(.08,ell([0,H+.0,.01],[.285,.14,.215]),mir(cone([.13,H-.05,0],[.142,H*.52,.012],.125,.1)),mir(cone([.142,H*.52,.012],[.146,.11,-.005],.1,.085))),
  extra(k){const{add,hc,hx,hy,hz,hz0,face,mth}=k,b='#a24a1c',b2='#823813';
    cap(add,k,{col:'#26262b',front:'#f2f1ec',brimCol:'#26262b',lift:.4});
    add('#5b2a14',and(sub(off(face,.012),face),(x,y,z)=>max(z-.02,hc-.06-y,y-hc-hy*.55)),'head',.008);
    const my=mth[1],bd=U(.035,ell([0,hc-hy*.56,hz0+.032],[hx*1.0,hy*.56,hz*.92]),mir(ell([hx*.86,hc-.05,hz0+.012],[.032,.085,.055])),mir(cone([.05,hc-hy*1.0,.05],[.06,hc-hy*1.22,.055],.035,.008)),cone([0,hc-hy*1.05,.075],[0,hc-hy*1.36,.075],.045,.008));
    const hole=(x,y,z)=>z<.05?1:max(hypot(x/1.35,(y-my))-.049);
    add(b,sub(sub(bd,hole,.01),(x,y,z)=>z<.02?1:max(hc-.025-y,abs(x)-hx*.72),.012),'head',.0085);
    add(b,mir(chain([[0,my+.05,hz0+hz*.97],[.035,my+.054,hz0+hz*.96],[.07,my+.032,hz0+hz*.82],[.09,my-.0,hz0+hz*.66]],[.015,.02,.018,.01],.012)),'head',.007);
    add(b2,mir(U(0,chain([[.03,hc-hy*.84,.157],[.034,hc-hy*1.02,.128]],[.004,.002]),chain([[.075,hc-hy*.7,.128],[.078,hc-hy*.92,.108]],[.004,.002]),chain([[.006,hc-hy*.96,.142],[.004,hc-hy*1.16,.122]],[.004,.002]))),'head',.005);}});},

// ---------------------------------------------------------------- the man, the legume
peanut(){
  const joints=[['root','',[0,0,0]],['hips','root',[0,.16,0],[0,.42,0]],['spine','hips',[0,.42,0],[0,.72,0]],['chest','spine',[0,.72,0],[0,1.0,0]],['head','chest',[0,1.0,0],[0,1.3,0]],['mouth','head',[0,1.05,.12]],['lids','head',[0,1.335,.135]]];
  const P=[],add=(c,f,b,s,x)=>P.push({c,f,b,s,...x}),B=['hips','spine','chest','head'];
  const body=U(.16,ell([0,.29,0],[.245,.29,.225]),cone([0,.45,0],[0,.95,0],.155,.135),ell([0,1.25,-.01],[.2,.215,.185]));
  const lip=U(.07,ell([0,1.07,.11],[.315,.098,.13]),mir(ell([.255,1.085,.085],[.07,.085,.085])));
  const skin=U(.075,body,lip),cav=(x,y,z)=>{const u=x/.3,c=1.07+.028*u*u;return max(abs(y-c)-.062*Math.sqrt(max(0,1-u*u*.85)),abs(x)-.285,.06-z);};
  const outer=sub(skin,cav,.03);
  add('#fbb94f',outer,B,.0125);
  add('#5c1417',and(off(skin,-.045),(x,y,z)=>max(abs(y-1.075)-.11,abs(x)-.29,-z)),'head',.013);
  // waffle shell patches
  add('#eda33a',(x,y,z)=>{const b=skin(x,y,z);if(b>.02)return b;const row=floor((y-.03)/.135),v=(y-.03)/.135-row-.5,n=7,a=(atan2(x,z)/(2*PI)+.5)*n+(row&1)*.5+row*.13,cI=floor(a),u=a-cI-.5,h=sin(row*12.9+((cI%n+n)%n)*78.2)*.5;
    const r=hypot(x,z)*2*PI/n,q=max(abs(u)*r-r*(.29+.05*h),abs(v)*.135-.043-.007*h);
    const faceZ=z>0?max(.0,1)*min(1.0-0,1):0;const block=z>0?min(hypot(x/1.7,y-1.07)-.2,hypot(x/1.25,y-1.33)-.13):1;
    return max(b-.0042,-b-.012,q,-block);},B,.0085);
  // teeth & tongue
  const teeth=(y,h,n,w,z,c)=>{const f=[];for(let i=0;i<n;i++){const u=(i-(n-1)/2)/(n/2),X=u*w,Z=z-.07*u*u;f.push(box([X,y+.03*u*u,Z],[w/n*.96,h*(1-.25*u*u),.016],.011));}add(c,U(0,...f),'head',.0065);};
  teeth(1.108,.034,8,.255,.2,'#fffdf4');
  const lower=[];for(let i=0;i<7;i++){const u=(i-3)/3.5;lower.push(box([u*.24,1.03+.03*u*u,.186-.06*u*u],[.033,.025*(1-.2*u*u),.015],.01));}
  add('#fffdf4',U(0,...lower),'mouth',.0065);add('#e58a90',ell([0,1.045,.125],[.13,.028,.075]),'mouth',.009);
  // eyes
  const ey=1.335,ez=.135,e=[[.083,.09],[-.083,.084]];
  add('#ffffff',U(0,...e.map(([x,r])=>sphere([x,ey,ez],r))),'head',.009);
  for(const[x,r]of e){const px=x*.72;add('#17131a',ell([px,ey-.004,ez+Math.sqrt(r*r-(px-x)**2)-.002],[.021,.021,.008]),'head',.004);}
  add('#d99431',U(0,...e.map(([x,r])=>sub(and(sphere([x,ey,ez],r+.005),plane([0,-1,.12],-ey-r*.72+ez*.12)),sphere([x,ey,ez],r-.005)))),'lids',.008);
  add('#3a2416',U(0,chain([[.045,1.455,.17],[.09,1.475,.155],[.135,1.462,.12]],[.005,.007,.003]),chain([[-.045,1.445,.17],[-.09,1.458,.155],[-.13,1.44,.12]],[.005,.007,.003])),'head',.005);
  // pack + straps
  add('#4b7a4a',U(.02,box([0,.62,-.235],[.115,.165,.07],.045),box([0,.55,-.305],[.08,.08,.03],.02)),'spine',.012);
  add('#33573a',U(0,box([0,.735,-.24],[.12,.02,.074],.01),box([0,.6,-.336],[.055,.008,.006],.004)),'spine',.008);
  add('#33573a',and(sub(off(body,.014),off(body,-.01)),(x,y,z)=>min(abs(y-.5+z*.2)-.02,max(abs(abs(x)-.095)-.018,abs(y-.64)-.15))),['hips','spine','chest'],.0085);
  sculpt('peanut',joints,P,{height:1.52,headY:1.25,headR:.24});}
};
for(const k of process.argv.slice(2))C[k]();
