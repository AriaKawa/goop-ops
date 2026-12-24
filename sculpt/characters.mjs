// The seven characters, drawn after the BurntPeanut animated videos. Feet at y=0, facing +Z, metres.
// Solids are lofts/tubes; faces are 2D outlines projected on with patch() and stroke(). Usage: node sculpt/characters.mjs <id>
import{Figure,INK,loft,tube,ball,clay,mirror,move,patch,stroke,slab,seam,curve,oval,dome,surf,front,back,side,wrap}from'./kit.mjs';
import{ell,cone,U,sphere,sub}from'./sdf.mjs';
const{sin,cos,abs,min,max,hypot,PI}=Math,two=f=>[f(1),f(-1)];
const MAW='#4a0f12',TONGUE='#f0a3a6',WHITE='#ffffff';

/* Shared body. Joint positions, arms, hands, sleeves, legs and shoes; returns helpers for the head. */
function person(id,o){
  const H=o.hip??.78,T=o.top??1.36,yc=o.head??1.62,sh=o.sh??.175,ar=o.arm??.034,lg=o.leg??.062,lx=o.legx??.088,N=p=>[-p[0],p[1],p[2]];
  const S=[sh,T-.088,0],E=[sh+.17,T-.265,-.01],W=[sh+.33,T-.435,.02],D=[sh+.38,T-.49,.03],L=[lx,H-.03,0],K=[lx+.012,H*.53,.014],A=[lx+.016,.1,-.005],F=[lx+.03,.04,.13];
  const hips=[0,H,0],spine=[0,H+(T-H)*.3,0],chest=[0,H+(T-H)*.6,0],neck=[0,T-.01,0],eye=[0,yc+(o.eyeY??.04),0],mouth=[0,yc+(o.mouthY??-.11),.05];
  const J=[['root','',[0,0,0]],['hips','root',hips,spine],['spine','hips',spine,chest],['chest','spine',chest,neck],['head','chest',neck,[0,yc,0]],['mouth','head',mouth],['lids','head',eye]];
  for(const[s,f]of[['L',p=>p],['R',N]])J.push(['upperArm'+s,'chest',f(S),f(E)],['lowerArm'+s,'upperArm'+s,f(E),f(W)],['hand'+s,'lowerArm'+s,f(W),f(D)],['upperLeg'+s,'hips',f(L),f(K)],['lowerLeg'+s,'upperLeg'+s,f(K),f(A)],['foot'+s,'lowerLeg'+s,f(A),f(F)]);
  const f=new Figure(id,J,{height:yc+.3,headY:yc,headR:.17}),skin=o.skin,body=['hips','spine','chest'];
  // shirt
  const w=o.wide??1,torso=o.torso??loft([[H-.045,.152*w,.1],[H+.1,.15*w,.1],[H+.3,.16*w,.105],[T-.17,.172*w,.1],[T-.085,.166*w,.09],[T-.04,.13*w,.078],[T-.012,.08*w,.064]],{lo:.006,hi:.016,sq:2.7});
  f.add(o.shirt,torso,body);
  const neckM=tube([[0,T-.06,-.012],[0,T+.05,-.008],[0,yc-.1,0]],o.neck??.05,{n:18});f.add(o.neckSkin??skin,neckM,['chest','head']);f.add(INK,seam(neckM,torso),'chest');
  const at=t=>[S[0]+(E[0]-S[0])*t,S[1]+(E[1]-S[1])*t,-.002],sl=o.sleeve??[.066,.076,.078],sg=o.sleeveTo??.72;
  const SL=tube([S,at(.2),at(sg*.62),at(sg)],[sl[0],sl[0]*1.08,sl[1],sl[2]],{n:24,flat:1,flat0:0,sub:5}),near=p=>hypot(abs(p[0])-S[0],p[1]-S[1],p[2])<sl[0]*1.5;
  const arm=tube([at(.2),E,[(E[0]+W[0])/2+.004,(E[1]+W[1])/2+.003,.006],W,D],[ar*1.1,ar*1.02,ar*1.02,ar*.86,ar*.9],{n:16,sub:5});
  // hand: closed fist, four fingers and a thumb
  const d=[.68,-.72,.1],h=o.hand??1.08,hp=(a,b,c)=>[W[0]+(d[0]*a+.72*b)*h,W[1]+(d[1]*a+.68*b)*h,W[2]+(d[2]*a+c)*h],hand=[tube([hp(.0,0,0),hp(.035,.004,0),hp(.062,.002,0)],[[ar*.9,ar*.8],[.04*h,.024*h],[.043*h,.024*h]],{n:16,up:[0,0,1]})];
  for(let i=0;i<4;i++){const z=(i-1.5)*.0215,l=[.044,.052,.05,.04][i];hand.push(tube([hp(.05,.006,z),hp(.054+l*.6,.002,z),hp(.056+l*.72,-.028,z),hp(.05+l*.3,-.042,z)],[.0135,.0135,.013,.0115].map(v=>v*h),{n:9,sub:3}));}
  hand.push(tube([hp(.012,-.006,.026),hp(.036,-.02,.05),hp(.062,-.036,.044)],[.0145,.0135,.012].map(v=>v*h),{n:9,sub:3}));
  for(const s of['L','R']){const g=s=='L'?x=>x:mirror,a=g(SL);f.add(o.shirt,a,'upperArm'+s);f.add(INK,seam(a,torso,.0034,near),'chest');const b=g(arm);f.add(o.armSkin??skin,b,['upperArm'+s,'lowerArm'+s,'hand'+s]);f.add(INK,seam(b,a),'upperArm'+s);
    hand.forEach((q,i)=>{const m=g(q);f.add(o.armSkin??skin,m,'hand'+s);if(i>1)f.add(INK,seam(m,g(hand[i-1]),.0014),'hand'+s);});}
  // trousers and shoes
  const pel=o.pelvis??loft([[H-.13,.128*w,.088],[H-.06,.142*w,.095],[H+.05,.14*w,.092]],{lo:.05,hi:.01,sq:2.6});f.add(o.pants,pel,'hips');
  const leg=tube([[L[0]-.012,H-.05,0],[L[0],H-.2,.004],K,[A[0],.25,-.004],[A[0],.065,-.004]],[[lg*1.12,lg*1.25],[lg*1.08,lg*1.15],lg*.96,lg*.92,lg*1.02],{n:20,sub:5,flat:1});
  const shoe=move(loft([[0,.052,.098,-.098,2.2],[.035,.058,.1,-.1,2.2],[.07,.05,.075,-.088,2],[.1,.035,.03,-.07,2]],{lo:.002,hi:.015,n:24}),([x,y,z])=>[x+F[0]-.004,y,z*1.22+.052]);
  for(const s of['L','R']){const g=s=='L'?x=>x:mirror,a=g(leg);f.add(o.pants,a,['upperLeg'+s,'lowerLeg'+s]);const b=g(shoe);f.add(o.shoe??'#26262b',b,'foot'+s);f.add(INK,seam(b,a),'foot'+s);}
  if(!o.pelvis){f.add(INK,stroke([[.004,H-.06],[.006,H-.12],[0,H-.172]],[pel,leg,mirror(leg)],{w:.007}),'hips');for(const s of[1,-1])f.add(INK,stroke(curve([[s*.128,H-.075],[s*.106,H-.1],[s*.075,H-.092]],0),[pel,leg,mirror(leg)],{w:.006}),'hips');}
  // soft creases on the shirt
  for(const q of o.creases??[[[.142,H+.02],[.118,H+.05],[.106,H+.1]],[[-.146,H+.0],[-.12,H+.02],[-.112,H+.06]],[[.125,T-.2],[.1,T-.215],[.082,T-.25]],[[-.125,T-.2],[-.1,T-.215],[-.082,T-.25]]])f.add(INK,stroke(curve(q,0),[torso],{w:.0065}),body);
  return{f,torso,yc,T,H,skin,S,E,W};}

/* Head tools. Everything is measured from the head centre (x, y). */
function face(b,head,o={}){const{f,yc}=b,add=(c,g,k='head')=>f.add(c,g,k),Y=p=>p.map(([x,y,c])=>[x,y+yc,c]);const base=[head];
  const k={add,Y,base,head,
  eyes(list,{lid='#c9a487',z=.03}={}){k.E=[];for(const e of list){const[x,y,rx,ry=rx]=e.at,c=[x,yc+y,e.z],m=ball(c,[rx,ry,z],{n:30});add(INK,ball([x,yc+y,e.z-.004],[rx+.0042,ry+.0042,z*.6],{n:30}));add(e.col??WHITE,m);k.E.push(m);base.push(m);
      add(INK,patch(oval(x+(e.px??0),yc+y+(e.py??0),e.r??.0135,(e.r??.0135)*1.12),[m],{lift:.0022}));
      const cut=(t,up)=>{const n=16,s=up?1:-1,l=t+(e.tilt??0)*(up?1:0),r=t-(e.tilt??0)*(up?1:0),p=[],h=v=>max(-.96,min(.96,v));const a0=Math.asin(h(r)),a1=PI-Math.asin(h(l));if(up)for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([x+rx*.985*cos(a),yc+y+ry*.985*sin(a)]);}else for(let i=0;i<=n;i++){const a=a1+(2*PI+a0-a1)*i/n;p.push([x+rx*.985*cos(a),yc+y+ry*.985*sin(a)]);}
        add(e.lid??lid,patch(p,[m],{lift:.004}));add(INK,stroke([p[0],p.at(-1)],[m],{w:.0075,blunt:1,lift:.0055}));};
      if(e.top!=null)cut(e.top,1);if(e.low!=null)cut(e.low,0);
      add(lid,ball([x,yc+y,e.z],[rx*1.03,ry*1.03,z*1.16],{n:26}),'lids');add(INK,stroke([[x-rx*.95,yc+y-.004],[x,yc+y-ry*.22],[x+rx*.95,yc+y-.004]],[ball([x,yc+y,e.z],[rx*1.03,ry*1.03,z*1.16])],{w:.0085}),'lids');}},
  line(p,w=.0075,x={}){add(INK,stroke(curve(Y(p),0),x.base??base,{w,...x}),x.bone);},
  ticks(list,w=.0045){for(const[x,y,dx,dy]of list)add(INK,stroke(Y([[x-dx/2,y-dy/2],[x+dx/2,y+dy/2]]),base,{w,step:.006}));},
  mouth(lip,{teeth=[],tongue,on=base,w=.0072,col=MAW,lines=[]}){const o=curve(Y(lip));add(col,patch(o,on,{lift:.003}),'mouth');if(tongue)add(TONGUE,patch(curve(Y(tongue)),on,{lift:.0045}),'mouth');for(const t of teeth){const q=curve(Y(t));add(WHITE,patch(q,on,{lift:.006}),'mouth');add(INK,stroke(q,on,{w:.0055,closed:1,lift:.0072}),'mouth');}for(const l of lines)add(INK,stroke(curve(Y(l),0),on,{w:.0055,lift:.0075}),'mouth');add(INK,stroke(o,on,{w,closed:1,lift:.0085}),'mouth');},
  ears(x,{y=-.015,z=-.012,r=[.02,.05,.034],col=b.skin}={}){for(const s of[1,-1]){const m=ball([s*x,yc+y,z],r,{n:18,m:12});add(col,m);add(INK,seam(m,head));add(INK,stroke(curve([[s*(x+.004),yc+y+.028],[s*(x+.0135),yc+y+.012],[s*(x+.007),yc+y-.008],[s*(x+.001),yc+y+.002]],0),[m],{w:.005}));}},
  nose(p,r,lineP){const m=tube(p.map(([x,y,z])=>[x,yc+y,z]),r,{n:14});add(o.nose??b.skin,m);base.push(m);if(lineP)k.line(lineP,.0075);},
  decal(c,outline,x={}){const o=curve(Y(outline)),on=x.base??base,l=x.lift??.003;add(c,patch(o,on,{proj:x.proj,lift:l,c:x.c,step:.016}),x.bone);add(INK,stroke(o,on,{proj:x.proj,closed:1,w:x.w??.006,lift:l+.0025}),x.bone);},
  hair(c,outline,x={}){const m=slab(curve(Y(outline)),x.base??base,x);add(c,m);return m;}};return k;}

/* Baseball cap: crown plus curved bill. dir 1 = forwards, -1 = backwards */
function cap(k,yc,{rim=.085,w=.158,zf=.158,zb=.166,h=.2,col,bill=col,dir=1,L=.12,bw=.128,tilt=.05,droop=1.6,base=0}){
  const c=loft(dome(yc+rim,h,w,zf,zb,2.5,1.01),{lo:.006,hi:.012,sq:2.2,sub:2,n:40});k.add(col,c);
  const n=22,m=7,P=[],I=[],z0=dir>0?zf:zb;for(const t of[.0055,-.0055])for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const a=(j/n*2-1)*1.42,r=i/m,x0=w*.9*sin(a),za=z0*.9*cos(a),x1=bw*sin(a)*1.04,zz=(z0*.62+(z0*.38+L)*cos(a)**.72),x=x0+(x1-x0)*r,z=za+(zz-za)*r;P.push([x,yc+rim+.012+base+t-droop*x*x-tilt*r*(z-za>0?1:0)*1,dir*z]);}
  const q=n+1,o=(m+1)*q;for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*q+j;I.push([a,a+1,a+q+1],[a,a+q+1,a+q],[o+a,o+a+q+1,o+a+1],[o+a,o+a+q,o+a+q+1]);}for(let j=0;j<n;j++){const a=m*q+j;I.push([a,a+1,o+a+1],[a,o+a+1,o+a]);I.push([j,o+j+1,j+1],[j,o+j,o+j+1]);}
  for(let i=0;i<m;i++){const a=i*q,b2=a+n;I.push([a,a+q,o+a+q],[a,o+a+q,o+a],[b2,o+b2+q,b2+q],[b2,o+b2,o+b2+q]);}
  const b=move({P,I,N:P},p=>p);k.add(bill,b);k.add(INK,seam(b,c));k.add(col,ball([0,yc+rim+h*1.01,(zf-zb)/2],[.013,.009,.013],{n:12,m:8}));k.base.push(c);k.cap=c;k.bill=b;return c;}
const pack=(b,c,c2,{w=.12,h=.17,y=-.2,z=-.165,sw}={})=>{const{f,T,torso}=b,m=loft([[T+y-h,w*.92,-.07,z-.07,3.2],[T+y,w,-.07,z-.075,3.2],[T+y+h*.8,w*.86,-.07,z-.045,3]],{lo:.015,hi:.04,n:28});f.add(c,m,['spine','chest']);f.add(INK,seam(m,torso),['spine','chest']);
  const q=loft([[T+y-h*.82,w*.66,z-.06,z-.105,3.4],[T+y-h*.1,w*.66,z-.06,z-.108,3.4]],{lo:.012,hi:.012,n:24});f.add(c,q,'spine');f.add(INK,seam(q,m),'spine');f.add(INK,stroke([[-w*.62,T+y-h*.28],[w*.62,T+y-h*.28]],[q],{proj:back,w:.007}),'spine');f.add(INK,stroke(curve([[-w*.84,T+y+h*.42],[0,T+y+h*.36],[w*.84,T+y+h*.42]],0),[m],{proj:back,w:.007}),'chest');
  const X=sw??.085,F=(x,y)=>{const p=surf([torso],x,y);return[x,y,p[2]+.004];},st=tube([F(X+.026,T-.35),F(X+.014,T-.24),F(X+.004,T-.13),[X-.002,T-.03,.066],[X-.004,T-.008,0],[X,T-.05,-.08],[X,T-.14,-.1]],Array(7).fill([.007,.016]),{up:[1,0,0],n:12,sub:5});
  for(const g of[st,mirror(st)])f.add(c2,g,['spine','chest']);};

const C={
cloakzy(){const b=person('cloakzy',{skin:'#efd5c0',shirt:'#4b568c',pants:'#38383b'}),{yc}=b;
  const h=loft([[yc-.205,.066,.108,-.02],[yc-.165,.098,.128,-.06],[yc-.08,.124,.134,-.108],[yc+.02,.137,.136,-.134],[yc+.12,.142,.132,-.145],[yc+.2,.115,.1,-.12]],{lo:.016,hi:.03});b.f.add(b.skin,h,'head');const k=face(b,h);
  k.ears(.142);k.decal('#2a1f1e',[[-.09,.1],[-.14,.12],[-.2,.1],[-.24,.08],[-.24,-.09],[-.12,-.12],[.12,-.12],[.24,-.09],[.24,.08],[.2,.1],[.14,.12],[.09,.1]],{proj:(u,y)=>wrap(0,.14)(u+.14*PI,y),lift:.003});
  for(const s of[1,-1])k.decal('#2a1f1e',[[s*.02,.1,1],[s*.062,.1,1],[s*.056,.04],[s*.036,-.028,1],[s*.03,.0,1],[s*.018,.012,1],[s*.024,.05]],{proj:side(s),lift:.003});
  k.eyes([{at:[.062,.036,.054],z:.127,px:-.008,py:-.004,top:.6,tilt:-.2},{at:[-.062,.036,.054],z:.127,px:.008,py:-.004,top:.6,tilt:.2}],{lid:'#efd5c0'});
  k.nose([[0,.02,.128],[0,-.02,.145],[0,-.05,.155]],[.008,.0125,.0175],[[-.012,.024],[-.02,-.03],[-.026,-.055],[-.006,-.071],[.014,-.066]]);
  cap(k,yc,{col:'#1b1b1e',dir:-1,L:.115,h:.2,rim:.088,tilt:.05});
  k.decal('#4a322b',[[-.075,.112],[-.082,.15,1],[-.058,.142],[-.03,.166],[.02,.172],[.052,.15],[.056,.11],[.04,.088,1],[.0,.094],[-.045,.086,1],[-.05,.1],[-.095,.086,1]],{lift:.003});
  k.line([[-.03,.15],[-.012,.135],[-.008,.115]],.005,{lift:.006});
  k.mouth([[-.064,-.098],[-.02,-.093],[.03,-.082],[.066,-.078],[.07,-.108],[.052,-.146],[.0,-.168],[-.046,-.158],[-.068,-.128]],{teeth:[[[-.062,-.099,1],[-.02,-.094],[.03,-.083],[.064,-.08,1],[.056,-.105],[.0,-.116],[-.05,-.12]]],tongue:[[-.02,-.158],[.012,-.136],[.048,-.13],[.05,-.144],[.02,-.162]]});
  k.ticks([[-.03,-.195,.002,.022],[-.015,-.199,.001,.024],[0,-.2,0,.025],[.015,-.199,-.001,.024],[.03,-.195,-.002,.022],[-.062,-.074,.012,.01],[-.048,-.076,.012,.01],[.05,-.06,.012,.008],[.064,-.058,.012,.008],[-.094,-.1,.004,.014],[-.086,-.118,.004,.014]]);b.f.save();},

summit(){const b=person('summit',{skin:'#f6cfb4',shirt:'#a6a4ac',pants:'#4c405d',neck:.045,head:1.63}),{yc}=b;
  const h=loft([[yc-.19,.07,.108,-.02],[yc-.15,.108,.132,-.07],[yc-.07,.136,.138,-.115],[yc+.02,.143,.136,-.136],[yc+.12,.144,.13,-.145],[yc+.2,.115,.1,-.12]],{lo:.02,hi:.03,sq:2.6});b.f.add(b.skin,h,'head');const k=face(b,h);
  k.ears(.148,{r:[.022,.055,.038]});
  k.decal('#35302f',[[-.24,.1],[-.24,-.05],[-.12,-.075],[.12,-.075],[.24,-.05],[.24,.1],[.12,.12],[-.12,.12]],{proj:(u,y)=>wrap(0,.14)(u+.14*PI,y),lift:.003});
  for(const s of[1,-1])k.decal('#35302f',[[s*.02,.1,1],[s*.06,.1,1],[s*.056,.02,1],[s*.02,.012,1]],{proj:side(s),lift:.003});
  k.eyes([{at:[.066,.03,.056,.047],z:.128,px:-.004,py:-.012,top:.3,low:-.62},{at:[-.066,.03,.056,.047],z:.128,px:-.004,py:-.012,top:.3,low:-.62}],{lid:'#cfa78c'});
  k.nose([[0,.02,.13],[0,-.02,.148],[0,-.046,.158]],[.008,.0125,.018],[[-.01,.02],[-.02,-.03],[-.026,-.05],[-.004,-.067],[.016,-.06]]);
  cap(k,yc,{col:'#1d1c1f',bill:'#d32a35',L:.125,h:.19,rim:.098,tilt:-.035,droop:2.1,bw:.14,base:.004});
  const red='#d32a35';k.decal(red,[[-.066,.182,1],[-.06,.203],[-.042,.203],[-.034,.221],[-.012,.229],[.008,.219],[.018,.227],[.038,.219],[.042,.202],[.06,.2],[.068,.182,1],[.0,.187]],{base:[k.cap],lift:.003});
  for(const x of[-.044,-.008,.034])k.line([[x-.008,.196],[x-.002,.209],[x+.009,.206],[x+.007,.197],[x,.199]],.0045,{base:[k.cap],lift:.0068});
  k.line([[-.1,.09],[-.066,.094],[-.035,.088]],.0065);k.line([[.035,.088],[.066,.094],[.1,.09]],.0065);
  k.mouth([[-.066,-.118],[-.03,-.112],[.02,-.1],[.072,-.072],[.08,-.082],[.066,-.118],[.03,-.142],[-.02,-.148],[-.056,-.138]],{teeth:[[[-.058,-.12,1],[-.02,-.111],[.02,-.101],[.07,-.075,1],[.06,-.1],[.02,-.119],[-.03,-.128]]],tongue:[[.0,-.142],[.03,-.126],[.052,-.12],[.042,-.132],[.02,-.143]]});
  k.line([[.084,-.06],[.094,-.076],[.09,-.092]],.006);
  pack(b,'#96494c','#77383d');b.f.save();},

gimmick(){const b=person('gimmick',{skin:'#f3bf9e',shirt:'#735e86',pants:'#4c4f5a',neck:.046,wide:.96,head:1.62}),{yc}=b;
  const h=loft([[yc-.215,.056,.1,-.02],[yc-.17,.086,.12,-.06],[yc-.08,.114,.13,-.105],[yc+.02,.13,.133,-.13],[yc+.12,.134,.128,-.14],[yc+.2,.11,.1,-.12]],{lo:.016,hi:.03});b.f.add(b.skin,h,'head');const k=face(b,h);
  k.ears(.136,{r:[.024,.052,.034]});
  k.decal('#33211d',[[-.23,.1],[-.23,-.06],[-.11,-.1],[.11,-.1],[.23,-.06],[.23,.1],[.11,.12],[-.11,.12]],{proj:(u,y)=>wrap(0,.13)(u+.13*PI,y),lift:.003});
  for(const s of[1,-1])k.decal('#33211d',[[s*.022,.1,1],[s*.056,.1,1],[s*.052,.0],[s*.046,-.05,1],[s*.03,-.046,1]],{proj:side(s),lift:.003});
  k.eyes([{at:[.053,.03,.047,.05],z:.126,r:.014},{at:[-.053,.03,.047,.05],z:.126,r:.014}],{lid:'#dba486'});
  k.nose([[0,.0,.13],[0,-.024,.148],[0,-.042,.156]],[.007,.012,.0165],[[-.01,.004],[-.017,-.032],[-.02,-.044],[-.002,-.056],[.014,-.05]]);
  cap(k,yc,{col:'#2b303c',dir:-1,L:.105,w:.15,zf:.152,zb:.16,h:.205,rim:.086});
  k.decal('#5a3522',[[-.05,.1,1],[-.054,.125],[-.02,.135],[.012,.158],[.034,.176,1],[.034,.15],[.046,.12],[.038,.082,1],[.022,.108],[-.012,.108]],{lift:.003});
  k.line([[-.092,.088],[-.066,.1],[-.036,.092]],.0065,{lift:.006});k.line([[.036,.092],[.066,.1],[.092,.088]],.0065,{lift:.006});
  k.mouth([[-.048,-.1],[.0,-.094],[.048,-.1],[.046,-.14],[.026,-.175],[.0,-.184],[-.026,-.175],[-.046,-.14]],{tongue:[[-.03,-.17],[-.018,-.15],[.0,-.146],[.018,-.15],[.03,-.17],[.0,-.182]]});
  const mo=[];for(const s of[1,-1]){mo.push(cone([0,yc-.076,.146],[s*.06,yc-.08,.132],.019,.022),cone([s*.06,yc-.08,.132],[s*.116,yc-.074,.1],.021,.008));for(const[x,z,d]of[[.016,.156,.02],[.046,.149,.024],[.076,.137,.02],[.1,.12,.012]])mo.push(cone([s*x,yc-.084,z-.008],[s*(x+.004),yc-.088-d,z],.018,.007));}
  const mu=clay(U(.005,...mo),.0055);k.add('#573321',mu);k.add(INK,seam(mu,h,.0022));for(const s of[1,-1])for(const x of[.03,.062])k.add(INK,stroke([[s*x,yc-.072],[s*(x+.004),yc-.094]],[mu],{w:.0045}));
  b.f.save();},

gingy(){const b=person('gingy',{skin:'#f1dccb',shirt:'#a27cbd',pants:'#444248',wide:.84,sh:.142,arm:.027,leg:.052,legx:.074,neck:.036,hand:.95,sleeve:[.058,.07,.06],sleeveTo:.6,head:1.585,top:1.33,hip:.78,
    creases:[[[.108,.83],[.088,.86],[.08,.9]],[[-.108,.83],[-.088,.86],[-.08,.9]]]}),{yc}=b;
  const h=loft([[yc-.2,.044,.098,-.01],[yc-.165,.074,.12,-.05],[yc-.08,.11,.13,-.1],[yc+.02,.13,.13,-.125],[yc+.12,.134,.124,-.135],[yc+.2,.11,.095,-.12]],{lo:.016,hi:.03});b.f.add(b.skin,h,'head');const k=face(b,h);
  const hair='#ee6a22',root='#c94a1a';
  // hair: a heavy curtain behind plus locks in front of the shoulders
  const cur=clay(sub(U(.05,ell([0,yc-.02,-.05],[.172,.2,.135]),ell([0,yc-.16,-.085],[.165,.14,.085]),ell([.125,yc-.17,-.03],[.055,.11,.06]),ell([-.125,yc-.17,-.03],[.055,.11,.06])),ell([0,yc-.09,.12],[.128,.32,.142]),.012),.011);k.add(hair,cur);
  const lock=(p,r)=>two(s=>{const m=tube(p.map(([x,y,z])=>[s*x,yc+y,z]),r,{n:14,sub:5});k.add(hair,m);k.add(INK,seam(m,cur,.0018));return m;});
  lock([[.122,.1,.06],[.142,.0,.062],[.138,-.09,.05],[.168,-.19,.06],[.15,-.26,.085],[.182,-.305,.095]],[[.03,.032],[.032,.04],[.034,.04],[.034,.036],[.022,.022],[.003,.003]]);
  lock([[.13,.1,.0],[.166,-.02,-.005],[.17,-.12,-.01],[.2,-.22,-.005],[.186,-.29,.01],[.232,-.335,.01]],[[.03,.04],[.038,.048],[.042,.048],[.04,.044],[.026,.028],[.003,.003]]);lock([[.06,.0,-.17],[.075,-.14,-.165],[.07,-.25,-.16],[.1,-.34,-.15]],[[.05,.03],[.06,.035],[.05,.03],[.003,.003]]);
  for(const s of[1,-1])for(const q of[[[.03,-.12],[.036,-.2],[.03,-.28]],[[.085,-.14],[.09,-.24],[.08,-.33]]])k.add(INK,stroke(curve(q.map(([x,y])=>[s*x,yc+y]),0),[cur],{proj:back,w:.006}));
  const lash=(x,y,rx,ry,s)=>{for(const a of[.35,.62,.9]){const c=cos(a),n=sin(a);k.add(INK,tube([[x+s*rx*c*.98,yc+y+ry*n*.98,.128],[x+s*(rx*c+.013),yc+y+ry*n+.01,.136],[x+s*(rx*c+.022),yc+y+ry*n+.022,.138]],[.0034,.003,.0012],{n:6,sub:2}));}};
  k.eyes([{at:[.06,.028,.057,.05],z:.121,px:-.006,py:-.004,top:.55,tilt:.16},{at:[-.06,.028,.057,.05],z:.121,px:.006,py:-.004,top:.55,tilt:-.16}],{lid:'#e9c6b2'});
  lash(.06,.028,.057,.05,1);lash(-.06,.028,.057,.05,-1);
  k.nose([[0,.01,.125],[0,-.022,.139],[0,-.044,.147]],[.006,.0095,.0135],[[-.006,.0],[-.014,-.038],[-.017,-.05],[-.002,-.06],[.011,-.055]]);
  // slouchy beanie with a thick folded cuff
  const bn=move(loft(dome(yc+.11,.255,.148,.144,.162,2.1,1.03),{lo:.01,hi:.01,sq:2.1,sub:2,n:36}),([x,y,z])=>{const t=max(0,(y-yc-.13)/.24);return[x-.02*t*t,y,z-.05*t*t];}),cuff=loft([[yc+.08,.162,.158,-.17,2.2],[yc+.12,.172,.168,-.18,2.2],[yc+.162,.164,.16,-.172,2.2]],{lo:.014,hi:.014,n:36});
  k.add('#fb93a1',bn);k.add('#fb93a1',cuff);k.add(INK,seam(bn,cuff));k.add(INK,stroke(curve([[-.05,yc+.265],[-.01,yc+.245],[.045,yc+.24]],0),[bn],{w:.007}));k.add(INK,stroke(curve([[.11,yc+.142],[.09,yc+.122],[.094,yc+.096]],0),[cuff],{w:.007}));
  k.mouth([[-.05,-.108],[-.02,-.096],[.02,-.096],[.05,-.108],[.052,-.13],[.02,-.124],[-.02,-.124],[-.052,-.13]],{teeth:[[[-.04,-.105],[-.02,-.098],[.02,-.098],[.04,-.105],[.041,-.122],[.02,-.121],[-.02,-.121],[-.041,-.122]]],lines:[[[-.038,-.114],[0,-.108],[.038,-.114]]],w:.008});
  pack(b,'#33587a','#6e5a49',{w:.105,h:.15,z:-.155,sw:.068});b.f.save();},

coconut(){const b=person('coconut',{skin:'#f4d5bd',shirt:'#8a3a4c',pants:'#3a3b41',neck:.055,wide:1.04,head:1.61}),{yc}=b;
  const top=.165,h=loft([[yc-.205,.085,.095,-.08,2.3],[yc-.16,.128,.134,-.12,2.3],[yc-.07,.153,.153,-.148,2.3],[yc+.04,.163,.16,-.16,2.3],[yc+top,.158,.155,-.157,2.3]],{lo:.02,hi:.0015,n:40});b.f.add('#e09a50',h,'head');const k=face(b,h,{nose:'#e09a50'});
  // open top: white flesh rim, milk inside, bendy straw
  const ringPts=(r,y)=>Array.from({length:40},(_,j)=>{const a=j/40*2*PI;return[r*sin(a),yc+y,r*cos(a)-.001];}),disc=(r,y,t)=>loft([[yc+y-t,r,r,-r,2.3],[yc+y,r,r,-r,2.3]],{lo:.001,hi:.001,n:40});
  k.add(INK,disc(.163,top+.003,.004));k.add(WHITE,disc(.1555,top+.0065,.004));k.add(INK,disc(.133,top+.009,.004));k.add('#a9713f',disc(.1275,top+.0115,.004));
  const straw=tube([[-.05,yc+.12,-.05],[-.066,yc+.3,-.066],[-.078,yc+.325,-.07],[-.145,yc+.352,-.074]],.0145,{n:14,flat:1,sub:5});k.add('#5f78d8',straw);for(const t of[.275,.29,.305])k.add(INK,tube([[-.0655-t*.02+.0055,yc+t-.002,-.066],[-.0655-t*.02+.0055,yc+t+.002,-.066]],.0158,{n:14,sub:1,flat:1}));k.add(INK,ball([-.1475,yc+.353,-.0742],[.003,.0095,.0095],{n:10,m:8}));
  // beard wraps the jaw and climbs the sides to the rim
  const bw=(u,y)=>wrap(0,.16)(u,y),pi=.16*PI,B=curve([[-.0,-.044],[.035,-.034],[.075,-.05],[.13,-.034],[.178,-.016],[.196,.05],[.2,.15,1],[.262,.155,1],[.262,-.02],[.25,-.11],[.2,-.17],[.1,-.215],[0,-.222],[-.1,-.215],[-.2,-.17],[-.25,-.11],[-.262,-.02],[-.262,.155,1],[-.2,.15,1],[-.196,.05],[-.178,-.016],[-.13,-.034],[-.075,-.05],[-.035,-.034]].map(([x,y,c])=>[x,yc+y,c]));
  const beard=patch(B,[h],{proj:bw,lift:.006,step:.014,c:[0,yc-.12]});k.add('#2b2725',beard);k.add('#2b2725',loft([[yc-.205,.09,.1,-.085,2.3],[yc-.165,.1325,.1385,-.1235,2.3],[yc-.125,.1475,.1505,-.139,2.3]],{lo:.024,hi:.002,n:40}));k.add(INK,stroke(B,[h],{proj:bw,lift:.0085,closed:1,w:.006}));
  for(const q of[[.36,.05,.09],[.43,-.05,.06],[.33,-.1,.05],[-.36,.03,.07],[-.43,.1,.05],[-.34,-.08,.06]])k.add('#b87533',stroke([[q[0],yc+q[1]],[q[0]+.005,yc+q[1]+q[2]]],[h],{proj:bw,w:.007}));
  k.eyes([{at:[.071,.045,.066,.044],z:.146,px:-.012,py:-.012,top:.42},{at:[-.071,.045,.066,.044],z:.146,px:-.012,py:-.012,top:.42}],{lid:'#c58243'});
  k.line([[-.125,.116],[-.08,.118],[-.02,.108]],.0075);k.line([[.02,.114],[.08,.13],[.128,.122]],.0075);
  k.mouth([[-.066,-.09],[-.02,-.082],[.03,-.08],[.068,-.088],[.064,-.13],[.03,-.158],[-.02,-.16],[-.056,-.138]],{on:[beard],teeth:[[[-.062,-.091,1],[-.02,-.083],[.03,-.081],[.066,-.089,1],[.058,-.108],[.02,-.112],[-.03,-.113],[-.058,-.108]]],tongue:[[-.03,-.155],[-.01,-.136],[.02,-.134],[.042,-.148],[.02,-.158]],w:.0075});
  b.f.save();},

hutch(){const T=1.33,H=.62,torso=loft([[.4,.3,.27,-.2],[.47,.385,.36,-.26],[.62,.415,.4,-.27],[.82,.375,.35,-.235],[1.02,.298,.25,-.185],[1.18,.226,.16,-.14],[1.29,.16,.1,-.1],[1.325,.11,.08,-.08]],{n:44,lo:.02,hi:.02,sq:2.25});
  const cr2=[];for(const[x,y,l,d]of[[-.33,.47,.1,-.03],[-.2,.44,.09,-.02],[-.06,.43,.24,-.02],[.06,.43,.09,-.005],[.2,.44,.1,.02],[.31,.465,.14,.04]])cr2.push([[x+d,y+l],[x+d*.2,y+l*.5],[x-d*.1,y+l*.18],[x+d*.5,y]]);
  const b=person('hutch',{skin:'#f1ceb9',shirt:'#b3b3b3',pants:'#3b3b3d',hip:H,top:T,sh:.225,arm:.056,leg:.12,legx:.15,neck:.07,hand:1.42,sleeve:[.098,.112,.116],head:1.56,torso,creases:cr2,pelvis:loft([[.36,.262,.17,-.16],[.43,.3,.25,-.2],[.5,.32,.28,-.22]],{lo:.06,hi:.02,n:32}),eyeZ:.12}),{yc}=b;
  const h=loft([[yc-.16,.1,.115,-.06],[yc-.1,.13,.138,-.1],[yc,.144,.142,-.132],[yc+.1,.146,.136,-.145],[yc+.18,.12,.105,-.12]],{lo:.03,hi:.03,sq:2.5});b.f.add(b.skin,h,'head');const k=face(b,h);
  k.ears(.15,{y:0,r:[.022,.045,.032]});
  k.decal('#5d2a14',[[-.24,.1],[-.24,-.06],[-.12,-.1],[.12,-.1],[.24,-.06],[.24,.1],[.12,.12],[-.12,.12]],{proj:(u,y)=>wrap(0,.145)(u+.145*PI,y),lift:.003});
  // beard: one big mass with a scalloped edge
  const bd=[ell([0,yc-.125,.05],[.152,.12,.125])];for(let i=0;i<9;i++){const a=(i-4)/4,x=a*.142;bd.push(sphere([x,yc-.2+.13*abs(a)**2.4-(i%2)*.012,.085-.075*a*a],.05-.008*abs(a)));}for(const s of[1,-1])bd.push(ell([s*.142,yc-.045,.02],[.022,.08,.05]));
  const beard=clay(sub(U(.018,...bd),ell([0,yc+.035,.21],[.112,.088,.12]),.02),.0085);k.add('#9b431c',beard);k.add(INK,seam(beard,h));
  k.base.unshift(beard);k.eyes([{at:[.064,.042,.06],z:.134,px:-.012,py:.006,top:.62,tilt:-.3},{at:[-.064,.042,.06],z:.134,px:.012,py:.006,top:.62,tilt:.3}],{lid:'#f1ceb9'});
  k.nose([[0,.01,.14],[0,-.012,.158],[0,-.03,.168]],[.009,.015,.022],[[-.014,-.002],[-.026,-.03],[-.018,-.046],[.004,-.05],[.024,-.04]]);
  for(const q of[[[-.07,-.215],[-.066,-.19],[-.056,-.175]],[[.0,-.225],[.004,-.2],[.012,-.186]],[[.075,-.205],[.07,-.185],[.06,-.172]],[[-.128,-.1],[-.12,-.075],[-.108,-.06]],[[.128,-.1],[.12,-.075],[.108,-.06]]])k.line(q,.006);
  cap(k,yc,{col:'#1b1b1e',w:.162,zf:.162,zb:.17,h:.175,rim:.092,L:.115,bw:.128,tilt:-.05,droop:1.7,base:.004});
  k.decal('#f4f3ee',[[-.088,.118,1],[-.08,.19],[-.056,.236],[0,.246],[.056,.236],[.08,.19],[.088,.118,1],[0,.112]],{base:[k.cap],lift:.003});
  k.mouth([[-.072,-.108],[-.03,-.09],[.03,-.09],[.072,-.108],[.078,-.14],[.05,-.158],[.0,-.152],[-.05,-.158],[-.078,-.14]],{teeth:[[[-.056,-.102],[-.026,-.092],[.026,-.092],[.056,-.102],[.06,-.138],[.03,-.148],[-.03,-.148],[-.06,-.138]]],lines:[[[-.056,-.12],[-.044,-.128],[-.036,-.12],[-.01,-.124],[.02,-.122]],[[.034,-.12],[.044,-.128],[.056,-.12]]]});
  b.f.save();},

peanut(){const J=[['root','',[0,0,0]],['hips','root',[0,.16,0],[0,.42,0]],['spine','hips',[0,.42,0],[0,.72,0]],['chest','spine',[0,.72,0],[0,1.0,0]],['head','chest',[0,1.0,0],[0,1.3,0]],['mouth','head',[0,1.055,.05]],['lids','head',[0,1.335,.06]]];
  const f=new Figure('peanut',J,{height:1.52,headY:1.25,headR:.24}),B=['hips','spine','chest','head'],add=(c,g,b='head')=>f.add(c,g,b);
  // shell: fat base, slim neck, domed head and a very wide smiling snout
  const lip=[];for(let i=0;i<=12;i++){const u=i/6-1;lip.push([u*.228,1.035+.082*u*u,.108-.05*u*u,.106-.003*u*u]);}
  const snout=(x,y,z)=>{let d=9;for(let i=0;i<12;i++){const a=lip[i],b=lip[i+1],v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],t=max(0,min(1,((x-a[0])*v[0]+(y-a[1])*v[1]+(z-a[2])*v[2])/(v[0]**2+v[1]**2+v[2]**2)));d=min(d,hypot(x-a[0]-v[0]*t,(y-a[1]-v[1]*t),(z-a[2]-v[2]*t)*1.05)-(a[3]+(b[3]-a[3])*t));}return d;};
  const shell=U(.13,ell([0,.255,0],[.225,.25,.205]),cone([0,.42,0],[0,.9,0],.135,.114),ell([0,1.24,-.02],[.172,.235,.165])),skin=clay(U(.055,shell,snout),.0125,[[-.45,-.05,-.3],[.45,1.6,.32]]);
  add('#f9be5c',skin,B);
  // soft waffle patches, row by row around the shell
  const cy=wrap(0,.18),R=.18;[[.06,.075,8,0],[.185,.1,9,.5],[.32,.1,9,0],[.45,.095,8,.5],[.575,.095,7,0],[.7,.095,7,.5],[.825,.09,7,0],[.95,.075,7,.5],[1.2,.09,8,0],[1.325,.09,7,.5],[1.42,.05,5,0]].forEach(([y,h,n,o],r)=>{for(let i=0;i<n;i++){const a=((i+o+r*.07)/n*2*PI+PI)%(2*PI)-PI,j=sin(r*7.3+i*4.1),w=2*PI*R/n*.33,u=a*R,hh=h*.42;if(abs(a)<1.32&&y>.9&&y<1.39)continue;
      const k=.012*j,o2=curve([[u-w,y-hh+k],[u-w*.2,y-hh-.004],[u+w*.95,y-hh+.006*j],[u+w,y+k],[u+w*.86,y+hh],[u,y+hh+.004],[u-w*.92,y+hh-.004*j],[u-w*1.04,y]],1,4);add('#eda94a',patch(o2,[skin],{proj:cy,lift:.0016,step:.03}),B);}});
  add('#eda94a',patch(curve([[-.045,1.43],[-.04,1.47],[0,1.478],[.04,1.468],[.05,1.42],[.03,1.385],[-.028,1.385]]),[skin],{lift:.0016}),'head');
  // the grin
  const on=[skin],top=u=>1.058+.088*u*u,bot=u=>.962+.118*u*u,arc=(g,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const u=a+(b-a)*i/n;return[u*.236,g(u)];});
  const E2=[...arc(top,-1,1),[.25,1.15],[.26,1.144],[.267,1.13],[.266,1.113],[.256,1.096],...arc(bot,1,-1),[-.256,1.096],[-.266,1.113],[-.267,1.13],[-.26,1.144],[-.25,1.15]];add(MAW,patch(E2,on,{lift:.003,c:[0,1.02]}),'mouth');
  const tooth=[...arc(top,-.84,.84),[.206,1.09],...arc(bot,.8,-.8),[-.206,1.09]];add(WHITE,patch(tooth,on,{lift:.0055,c:[0,1.01]}),'mouth');add(INK,stroke(tooth,on,{closed:1,w:.0075,lift:.007}),'mouth');
  const gum=u=>1.012+.1*u*u;add(INK,stroke([[-.19,1.105],[-.187,1.078],[-.176,1.092],...arc(gum,-.7,-.12,8)],on,{w:.0075,lift:.007}),'mouth');add(INK,stroke([...arc(gum,.12,.7,8),[.176,1.092],[.187,1.078],[.19,1.105]],on,{w:.0075,lift:.007}),'mouth');
  add(INK,stroke(E2,on,{closed:1,w:.0115,lift:.0085}),'mouth');
  for(const s of[1,-1]){add(INK,stroke(curve([[s*.19,1.2],[s*.165,1.182],[s*.138,1.176]],0),on,{w:.0085}));}
  // eyes ride high and wide
  for(const s of[1,-1]){const c=[s*.084,1.335,.125],m=ball(c,[.079,.092,.052],{n:34,m:18});add(INK,ball([c[0],c[1],c[2]-.004],[.0838,.0968,.032],{n:34,m:18}));add(WHITE,m);add(INK,patch(oval(c[0]-s*.012,1.33,.019,.021),[m],{lift:.0025}));
    const l=ball(c,[.0815,.0945,.059],{n:30,m:16});add('#dc9a3c',l,'lids');add(INK,stroke(curve([[c[0]-.078,1.33],[c[0],1.305],[c[0]+.078,1.33]],0),[l],{w:.0095}),'lids');
    add(INK,tube([[s*.045,1.446,.135],[s*.066,1.464,.133],[s*.092,1.469,.127],[s*.12,1.457,.115]],[.001,.0042,.0045,.001],{n:7}));}
  // backpack
  const p=loft([[.5,.115,-.1,-.27,3],[.62,.125,-.1,-.29,3],[.8,.112,-.1,-.27,3]],{lo:.035,hi:.045,n:30});add('#6472bd',p,['spine','chest']);add(INK,seam(p,skin),['spine','chest']);const q=loft([[.66,.129,-.1,-.295,3],[.71,.129,-.1,-.294,3]],{lo:.002,hi:.002,n:30});add('#4c5587',q,['spine','chest']);
  f.save();}
};
for(const k of process.argv.slice(2))C[k]();
