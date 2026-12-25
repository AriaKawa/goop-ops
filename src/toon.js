// Characters (body, ink), cel shaded effects (toon), and the worn look of the map (surf, leafy, world).
import * as THREE from 'three';import{uVol,uN3,VOL,NOISE}from'./light.js';import{surfaces,SURF,BODY}from'./surface.js';
const strip=a=>{const t=new THREE.DataTexture(new Uint8Array(a),a.length,1,THREE.RedFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t;};
const ramp=strip([120,120,120,190,190,255,255,255]);
export const uRes={value:new THREE.Vector2(1280,720)};
// light where a character stands: tint of the whole figure, and how much sun reaches it
// uAmb is the ambient light on characters and guns, uFire a nearby muzzle flash
export const mkEnv=()=>({uAmb:{value:new THREE.Color(.55,.56,.62)},uSunK:{value:1},uFire:{value:0}});export const viewEnv=mkEnv();
const flash=(m,s)=>{s.uniforms.uFlash=m.userData.flash;s.uniforms.uFlashCol=m.userData.flashCol;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float uFlash;uniform vec3 uFlashCol;\nvoid main() {');};
const wpos=(s,obj)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');};
export function toon(p={},rim=.35){
  const m=new THREE.MeshToonMaterial({gradientMap:ramp,...p});m.userData.flash={value:0};m.userData.flashCol={value:new THREE.Color('#fff')};
  m.onBeforeCompile=s=>{flash(m,s);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${rim?`float rimv=1.-max(0.,dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*smoothstep(.68,.72,rimv)*${rim.toFixed(2)}*max(0.,normal.y*.7+.4);`:''}
      outgoingLight=mix(outgoingLight,uFlashCol,uFlash);\n#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'toon'+rim;return m;}
// ---- characters: real cloth, skin and hair over the sculpted figure. aX = material, how open the spot is, stubble
const FIT=[.165,1.19,.735,.41];
// fit: where the cloth hangs from: armpit x and y, shirt hem y, knee y
const F1=n=>Number.isInteger(n)?n+'.':''+n;
export function body(p={},env=mkEnv(),fit=FIT){const T=surfaces(),m=new THREE.MeshLambertMaterial({vertexColors:true,...p}),u={uBC:{value:T.bcol},uBN:{value:T.bnrm},uN3,uFit:{value:new THREE.Vector4(...fit)}};m.userData={env,flash:{value:0},flashCol:{value:new THREE.Color('#fff')}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,env,u);flash(m,s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aX;varying vec3 vOP,vON,vX;').replace('#include <project_vertex>','#include <project_vertex>\nvOP=position;vON=normal;vX=aX;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform mediump sampler2DArray uBC,uBN;uniform vec3 uAmb;uniform vec4 uFit;uniform float uSunK,uFire;varying vec3 vOP,vON,vX;const float SZ[${BODY.length}]=float[${BODY.length}](${BODY.map(F1).join(',')});
      float rdg(float x){float s=.5+.5*sin(x);return s*s*(1.5-.5*s);}
      // creases in cloth: dragged from the armpits, sagging over the hem, bunched on sleeves, knees and ankles. x = height, y = stitching
      vec2 folds(vec3 p,int L,float arm){vec3 w=vec3(sin(p.y*17.+p.z*11.+1.),sin(p.x*19.+p.z*13.+p.y*7.),sin(p.y*23.-p.x*15.+2.));float bk=clamp(p.z/.07,-1.,1.),sd=1.7*smoothstep(.07,-.07,p.x),st=0.,h;
        if(L==1){if(arm>.5){float a=(abs(p.x)-uFit.x)*.69-(p.y-uFit.y-.08)*.72;h=.6*rdg(a*105.+w.y*1.3+w.z*.8+p.z*24.+sd)*smoothstep(-.03,.05,a)+.35*rdg(a*62.-p.z*40.+w.x+sd);return vec2(h,0.);}
          vec2 d=vec2(uFit.x-abs(p.x),uFit.y-p.y)+w.xy*.008;float r=length(d+vec2(.02,0.)),q=atan(d.y+.03,d.x+.03);
          float k=(1.-smoothstep(.1,.34,r));h=k*rdg(q*8.5+w.z*.9+sd-bk);
          float dg=p.x*bk;h=max(h,.8*rdg((p.y*1.5+dg)*27.+w.x*.9+w.z*.7)*smoothstep(-.25,.6,sin(p.y*13.+p.x*9.+w.y*.8+sd))*(1.-k*.7));
          float y=p.y-uFit.z;float sag=1.-smoothstep(.04,.26,y);h=mix(h,h+.8*rdg(y*62.+abs(p.x)*34.*sin(sd+1.3)+w.x*1.1+w.y*.9),sag*(.45+.55*smoothstep(.02,.13,abs(p.x))));
          h+=.2*rdg((p.x+p.y*.4)*30.+w.y*1.6+w.x)*(1.-k);st=smoothstep(.0022,.0008,abs(y-.021))*step(.35,fract((p.x+p.z)*95.))+.6*smoothstep(.003,.0,abs(y-.0265));return vec2(h,st);}
        float kn=exp(-pow((p.y-uFit.w)/.1,2.)),an=1.-smoothstep(.08,.24,p.y),hp=smoothstep(uFit.w+.12,uFit.w+.32,p.y);float x=abs(p.x);
float az=atan(p.z,x-.1),m1=smoothstep(-.35,.7,sin(az*1.+p.y*19.+sd*2.+w.y)),m2=smoothstep(-.5,.6,sin(az*2.-p.y*31.+sd*3.+w.x));
        h=.85*kn*m1*rdg(p.y*66.+az*1.6*bk+w.x*1.7+w.z*1.3+sd)+.95*an*m2*rdg(p.y*84.+az*1.+w.y*2.1+sd*2.)+.6*hp*rdg(p.y*50.-x*62.+w.z+sd)*m1+.3*rdg(x*46.+p.y*13.+w.x*1.7+w.z);return vec2(h,0.);}
`+NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
      int L=int(vX.x+.5);vec3 pc=diffuseColor.rgb;pc=mix(vec3(dot(pc,vec3(.3,.6,.1))),pc,.86);vec3 ca=pc,go=vec3(0.);float gl=.3,ht=.5;
      float d1=vnoise(vOP*8.+vec3(3.)),d2=vnoise(vOP*27.),d3=vnoise(vOP*90.);
      if(L<${BODY.length}){vec3 w=pow(abs(normalize(vON)),vec3(5.));w/=w.x+w.y+w.z;vec3 q=vOP/SZ[L];float l=float(L);
        vec4 a=texture(uBC,vec3(q.zy,l)),b=texture(uBC,vec3(q.xz,l)),c=texture(uBC,vec3(q.xy,l)),x=texture(uBN,vec3(q.zy,l)),y=texture(uBN,vec3(q.xz,l)),z=texture(uBN,vec3(q.xy,l));
        vec4 t=a*w.x+b*w.y+c*w.z,n=x*w.x+y*w.y+z*w.z;ca=t.rgb*1.25*mix(vec3(1.),pc,t.a);gl=n.b;ht=n.a;x=x*2.-1.;y=y*2.-1.;z=z*2.-1.;go=-(w.x*vec3(0.,x.y,x.x)+w.y*vec3(y.x,0.,y.y)+w.z*vec3(z.xy,0.));}
      bool sk=L==0;float fh=0.;
      if(L==1||L==2){vec2 f=folds(vOP,L,vX.z);fh=f.x*.02;ca*=.66+.46*smoothstep(0.,.75,f.x);ca=mix(ca,ca*1.7+.02,f.y*.5);}
      if(sk){ca*=mix(vec3(1.),vec3(1.05,.84,.78),smoothstep(.35,.8,d1*.6+d2*.4)*.6);float st=smoothstep(.35,.7,vnoise(vOP*430.))*.6+smoothstep(.3,.7,vnoise(vOP*210.))*.4;ca=mix(ca,vec3(.075,.058,.05),vX.z*(.26+.5*st));
        float sm=smoothstep(.49,.7,vnoise(vOP*vec3(9.,17.,9.)+vec3(7.))*.6+d2*.4);ca=mix(ca,vec3(.07,.045,.032),sm*(.4+.32*d3));}
      if(L==10){float v=abs(vnoise(vOP*vec3(70.,110.,70.))-.5)*2.;ca=vec3(.71,.67,.6)*(.86+.2*d2);ca=mix(ca,vec3(.5,.13,.1),smoothstep(.1,.0,v)*smoothstep(.42,.75,d1*.4+d2*.6)*.6);gl=.95;} // tired eyes
      if(L==11){ca=vec3(.017,.013,.012);gl=.4;}
      if(L==12){ca*=.8;gl=.85;}
      if(L==14){ca=vec3(.63,.55,.39)*(.75+.35*d2);ca=mix(ca,vec3(.24,.15,.08),smoothstep(.5,.8,d3*.5+d2*.5)*.45);gl=.8;}
      // grime: grease and soot everywhere, more where it is sheltered, mud splashed up from the ground, dust on what faces up
      if(L<10){bool cl=L==1||L==2||L==9;float hid=1.-vX.y,k=sk?.42:cl?.62:.72;float mk=cl?smoothstep(.37,.74,vnoise(vOP*vec3(5.,3.2,5.)+vec3(5.))*.62+d1*.25+d3*.13+hid*.15-fh*5.):smoothstep(.5,.74,d1*.5+d2*.32+d3*.18+hid*.12);ca=mix(ca,vec3(.045,.033,.025)*(.7+.6*d3),mk*k*.8);
        float mud=(1.-smoothstep(.0,.52,vOP.y+(d1-.5)*.34))*smoothstep(.3,.62,d2*.55+d3*.45);ca=mix(ca,vec3(.13,.092,.058)*(.6+.8*d3),mud*(L==6?.5:.72));
        ca=mix(ca,vec3(.25,.2,.145),smoothstep(.35,.95,normalize(vON).y)*smoothstep(.45,.8,d2*.6+d1*.4)*(sk?.1:.3));gl*=1.-max(mk*k,mud)*.8;}
      diffuseColor.rgb=ca;`)
    .replace('#include <normal_fragment_maps>',`{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec2 dh=vec2(dot(go,dFdx(vOP))+dFdx(fh),dot(go,dFdy(vOP))+dFdy(fh));vec3 r1=cross(Y,normal),r2=cross(normal,X);float dt=dot(X,r1)*(gl_FrontFacing?1.:-1.);normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`)
    .replace(LIT,`vec3 vd=normalize(vViewPosition),up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,ld=directionalLights[0].direction;float ny=dot(normal,up),ndl=dot(normal,ld);
      vec3 sunc=directionalLights[0].color*.318*uSunK;float ao=mix(.3,1.,vX.y)*(.72+.45*ht);
      vec3 am=uAmb*(.8+.34*ny)*ao;vec3 outgoingLight=reflectedLight.directDiffuse*uSunK*mix(1.,ao,.45)+diffuseColor.rgb*am;
      if(sk)outgoingLight+=diffuseColor.rgb*sunc*vec3(.3,.075,.04)*smoothstep(-.4,.1,ndl)*(1.-smoothstep(.1,.5,ndl)); // light bleeding through skin
      float fr=pow(1.-clamp(dot(normal,vd),0.,1.),4.),sh=smoothstep(.0,.15,dot(reflectedLight.directDiffuse,vec3(1.))/max(.001,dot(diffuseColor.rgb,vec3(1.))));
      vec3 hv=normalize(ld+vd);outgoingLight+=sunc*pow(max(dot(normal,hv),0.),mix(7.,190.,gl*gl))*gl*gl*mix(.45,1.4,gl)*sh*ao;
      outgoingLight+=am*fr*(.16+.7*gl)*smoothstep(-.5,.6,ny)+am*gl*gl*.09*smoothstep(-.1,.7,ny);
      outgoingLight+=diffuseColor.rgb*vec3(1.3,.8,.3)*uFire*(.4+.6*max(0.,normal.y));outgoingLight=mix(outgoingLight,uFlashCol,uFlash);`);};
  m.customProgramCacheKey=()=>'body';return m;}
// ---- the map itself is not cel shaded: worn, bumpy surfaces under one sun and baked light
export const uSky={uCloud:{value:null},uSkyA:{value:new THREE.Color()},uSkyB:{value:new THREE.Color()},uSpin:{value:0},uTime:{value:0},uWet:{value:.5}};
export const SKY=`uniform sampler2D uCloud;uniform vec3 uSkyA,uSkyB;uniform float uSpin;
vec4 cloudAt(vec3 d){float el=asin(clamp(d.y,0.,1.))*.63662;return texture2D(uCloud,vec2(atan(d.z,d.x)*.159155+.5+uSpin,.002+el*.996));}
vec3 skyAt(vec3 d){return mix(uSkyB,uSkyA,pow(clamp(d.y*1.05,0.,1.),.55));}`;
const LIT='vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;';
const DIRT=`float g1=vnoise(vWP*.55),g2=vnoise(vWP*2.6+5.),g3=vnoise(vWP*7.+2.);`;
// scenery built from surface textures (see surface.js). Needs colour, uv and aM (which texture) on every corner.
export function surf(p={}){const T=surfaces(),m=new THREE.MeshLambertMaterial({vertexColors:true,...p}),u={uCol:{value:T.col},uNrm:{value:T.nrm}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uVol,uSky,u);wpos(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aM;varying vec2 vS;varying float vM;').replace('#include <project_vertex>','#include <project_vertex>\nvS=uv;vM=aM;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;uniform float uWet;\n'+SURF+VOL+SKY)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float L=floor(vM+.5);vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.);vec4 tc=texture(uCol,vec3(vS,L)),tn=texture(uNrm,vec3(vS,L));${DIRT}
      float near=1.-smoothstep(3.,11.,distance(cameraPosition,vWP));vec4 fd=texture(uNrm,vec3(vS*vec2(5.3,6.1)+.37,2.));
      vec3 pc=diffuseColor.rgb;pc=mix(vec3(dot(pc,vec3(.3,.6,.1))),pc,.8);vec3 ca=tc.rgb*1.25*mix(vec3(1.),pc,tc.a);float gl=tn.b;vec2 sl=tn.rg*2.-1.;if(L<12.5||L>13.5){ca*=1.+(fd.a-.52)*.5*near;sl+=(fd.rg*2.-1.)*.32*near;} // fine grain up close
      // the same dirt never lands twice: big soft stains over everything, splash-back near the ground, muck in corners
      ca*=.8+.44*g1*(.55+.9*g2);
      float ground=step(.5,L)*step(L,3.5)*smoothstep(.8,.95,wn.y),wall=1.-smoothstep(.25,.6,abs(wn.y));
      float occ=texture(uVol,clamp((vWP+wn*.3-uV0)*uV1,0.,1.)).a;float muck=smoothstep(.22,.75,occ+(g2-.5)*.35)*(.3+.5*g3)*(L>12.5&&L<13.5?.25:1.);
      float splash=wall*(1.-smoothstep(.0,.35+.75*g2,vWP.y))*(.35+.65*g3);
      if(L<.5&&wn.y>.9&&vWP.y<.05){float wr=smoothstep(.5,.62,g3*.5+g2*.3+fd.a*.3);ca=mix(ca,vec3(.085,.083,.085)*(.6+.8*fd.a),wr*.92);} // road paint rubbed away by tyres
      vec3 mud=vec3(.085,.062,.042)*(.6+.8*g3);ca=mix(ca,mud,clamp(muck*.55+splash*.62,0.,.82));gl*=1.-clamp(muck+splash,0.,1.)*.8;
      if(L<1.5&&L>.5){float bare=smoothstep(.6,.74,vnoise(vWP*.33+9.)*.75+g2*.25);ca=mix(ca,vec3(.17,.118,.07)*(.55+.9*tn.a+.3*g3),bare*.8);ca*=mix(vec3(1.),vec3(1.28,1.05,.7),smoothstep(.35,.8,vnoise(vWP*.19+3.)));}
      float pud=0.;if(ground>.5&&L>1.5){pud=smoothstep(.0,.035,vnoise(vec3(vWP.xz*.27,3.))*.7+vnoise(vec3(vWP.xz*.9,8.))*.16+(.5-tn.a)*.12-(1.02-uWet*.5));float damp=smoothstep(-.12,.02,vnoise(vec3(vWP.xz*.27,3.))*.7+vnoise(vec3(vWP.xz*.9,8.))*.16-(1.02-uWet*.5));ca*=1.-.42*damp;gl=mix(gl,.55,damp*.6);gl=mix(gl,1.,pud);sl*=1.-pud;ca*=1.-.45*pud;}
      diffuseColor.rgb=ca;
      vec3 q1=dFdx(vWP),q2=dFdy(vWP);vec2 s1=dFdx(vS),s2=dFdy(vS);float dt=s1.x*s2.y-s2.x*s1.y;vec3 tT=q1*s2.y-q2*s1.y,tB=q2*s1.x-q1*s2.x;float tl=max(dot(tT,tT),dot(tB,tB));
      vec3 bn=wn;if(tl>1e-20){float iv=sign(dt)*inversesqrt(tl);bn=normalize(wn+(tT*sl.x+tB*sl.y)*iv*.95);}`)
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(bn,0.)).xyz);')
    .replace(LIT,`vec3 am=ambient(vWP,normalize(mix(wn,bn,.6)));vec3 vd=normalize(cameraPosition-vWP),rd=reflect(-vd,bn);
      vec3 sunc=directionalLights[0].color*.318;float lit=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/max(.0002,dot(diffuseColor.rgb*sunc,vec3(1.))),0.,1.);
      float fr=pow(1.-clamp(dot(bn,vd),0.,1.),4.),aml=dot(am,vec3(.4,.45,.15));
      vec3 outgoingLight=reflectedLight.directDiffuse+diffuseColor.rgb*am*(.82+.36*tn.a);
      vec3 sky=skyAt(vec3(rd.x,abs(rd.y),rd.z));if(gl>.6){vec4 cl=cloudAt(vec3(rd.x,abs(rd.y),rd.z));sky=mix(sky,cl.rgb*cl.rgb,cl.a);}
      outgoingLight=mix(outgoingLight,sky*min(1.,aml*1.9),gl*(.05+.75*fr)+pud*.22);
      outgoingLight+=sunc*pow(max(dot(rd,uSunDir),0.),mix(10.,220.,gl*gl))*gl*gl*mix(.25,1.5,gl)*smoothstep(.02,.2,lit);`);};
  m.customProgramCacheKey=()=>'surf';return m;}
// leaves and grass: cut-out cards that let some light through. sway bends the tops in the wind
export function leafy(p={},sway=.03){const m=new THREE.MeshLambertMaterial({vertexColors:true,alphaTest:.42,side:THREE.DoubleSide,...p});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uVol,uSky);wpos(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;').replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.xz+=${sway.toFixed(3)}*uv.y*vec2(sin(uTime*1.7+position.x*1.3+position.z*.8),cos(uTime*1.3+position.z*1.1));`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+VOL).replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.7+.6*vnoise(vWP*.8);')
    .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(normalize(vWN),0.)).xyz);')
    .replace(LIT,`vec3 outgoingLight=reflectedLight.directDiffuse+diffuseColor.rgb*ambient(vWP,normalize(vWN)*.6+vec3(0.,.3,0.))*1.05;`);};
  m.customProgramCacheKey=()=>'leafy'+sway;return m;}
// anything else that sits in the map's light: signs, thrown and moving things
export function world(p={}){const m=new THREE.MeshLambertMaterial(p);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uVol);wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+VOL)
    .replace('#include <color_fragment>',`#include <color_fragment>
      ${DIRT}diffuseColor.rgb*=.72+.4*g1*(.6+.8*g2);${p.map?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.065,.045),smoothstep(.5,.78,g1*.45+g2*.3+g3*.25)*.7);':''}`)
    .replace(LIT,`vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.);
      vec3 outgoingLight=reflectedLight.directDiffuse+diffuseColor.rgb*ambient(vWP,wn)+totalEmissiveRadiance;`);};
  m.customProgramCacheKey=()=>'world'+(p.map?1:0);return m;}
export function ink(px=1.6,color='#17121a',maxW=.012){ // inverted hull; px = screen width of the line
  const m=new THREE.MeshBasicMaterial({color,side:THREE.BackSide});
  m.onBeforeCompile=s=>{s.uniforms.uRes=uRes;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uRes;')
    .replace('#include <project_vertex>',`#ifdef USE_SKINNING
      vec3 inkN=-normalize(transformedNormal); // three flips it for BackSide
      #else
      vec3 inkN=normalize(normalMatrix*normal);
      #endif
      #include <project_vertex>
      { float w=min(${px.toFixed(2)}*uRes.y/1080.*2.*-mvPosition.z/(projectionMatrix[1][1]*uRes.y),${maxW.toFixed(4)});
        mvPosition.xyz+=inkN*w; gl_Position=projectionMatrix*mvPosition; }`);};
  m.customProgramCacheKey=()=>'ink'+px+maxW;return m;}
