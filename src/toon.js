// Cel shading for characters and effects (toon, flat, ink), and the worn look of the map (surf, leafy, world).
import * as THREE from 'three';import{uVol,uN3,VOL,NOISE}from'./light.js';import{surfaces,SURF}from'./surface.js';
const strip=a=>{const t=new THREE.DataTexture(new Uint8Array(a),a.length,1,THREE.RedFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t;};
const ramp=strip([120,120,120,190,190,255,255,255]),two=strip([0,0,0,0,255,255,255,255]);
export const uRes={value:new THREE.Vector2(1280,720)};
// light where a character stands: tint of the whole figure, and how much sun reaches it
// uEnv tints flat colours (1 = open air), uAmb is the raw ambient light the guns use, uFire a nearby muzzle flash
export const mkEnv=()=>({uEnv:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.55,.56,.62)},uSunK:{value:1},uFire:{value:0}});export const viewEnv=mkEnv();
const flash=(m,s)=>{s.uniforms.uFlash=m.userData.flash;s.uniforms.uFlashCol=m.userData.flashCol;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float uFlash;uniform vec3 uFlashCol;\nvoid main() {');};
const wpos=(s,obj)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');};
// Characters: flat colour with one soft-tinted shadow tone, like the drawings.
// grit: 0 = clean drawing, 1 = soft shading and smears (the hands on screen)
export function flat(p={},env=mkEnv(),grit=.3){const m=toon({...p,gradientMap:two},0),f=m.onBeforeCompile;m.userData.env=env;m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,env,{uN3});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <project_vertex>','#include <project_vertex>\nvOP=position;');s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 uEnv;uniform float uSunK,uFire;varying vec3 vOP;\n'+NOISE+'\nvoid main() {').replace('outgoingLight=mix(outgoingLight,uFlashCol',`float lit=dot(reflectedLight.directDiffuse,vec3(.333))/max(.0001,dot(diffuseColor.rgb,vec3(.333)));
      float rimc=smoothstep(.74,.78,1.-max(0.,dot(normalize(normal),normalize(vViewPosition))))*smoothstep(-.1,.5,normal.y)*uSunK;
      outgoingLight=diffuseColor.rgb*uEnv*mix(vec3(.62,.59,.68),vec3(1.),smoothstep(.1,.2,lit)*mix(.35,1.,uSunK))*(1.+.16*rimc)+diffuseColor.rgb*vec3(.5,.3,.08)*uFire;{vec3 gp=vOP*${(grit>.6?34:9).toFixed(1)};float a1=vnoise(gp),a2=vnoise(gp*3.1+4.),a3=vnoise(gp*vec3(13.,9.,13.));
        float up=clamp(dot(normalize(normal),directionalLights[0].direction)*.5+.5,0.,1.);outgoingLight*=mix(1.,.56+.52*up,${(grit>.6?1:.42).toFixed(2)})*(1.+(a3-.5)*${(grit*.22).toFixed(3)});outgoingLight=mix(outgoingLight,outgoingLight*vec3(.46,.4,.36),smoothstep(.44,.8,a1*.6+a2*.4)*${(grit>.6?.5:grit*.85).toFixed(2)});}outgoingLight=mix(outgoingLight,uFlashCol`);};m.customProgramCacheKey=()=>'flat3'+grit;return m;}
export function toon(p={},rim=.35){
  const m=new THREE.MeshToonMaterial({gradientMap:ramp,...p});m.userData.flash={value:0};m.userData.flashCol={value:new THREE.Color('#fff')};
  m.onBeforeCompile=s=>{flash(m,s);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${rim?`float rimv=1.-max(0.,dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*smoothstep(.68,.72,rimv)*${rim.toFixed(2)}*max(0.,normal.y*.7+.4);`:''}
      outgoingLight=mix(outgoingLight,uFlashCol,uFlash);\n#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'toon'+rim;return m;}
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
