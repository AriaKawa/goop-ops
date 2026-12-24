// Cel shading: stepped sun light, baked ambient light, and a thin constant-width ink line.
import * as THREE from 'three';import{uVol,VOL}from'./light.js';
const strip=a=>{const t=new THREE.DataTexture(new Uint8Array(a),a.length,1,THREE.RedFormat);t.magFilter=t.minFilter=THREE.NearestFilter;t.needsUpdate=true;return t;};
const ramp=strip([120,120,120,190,190,255,255,255]),two=strip([0,0,0,0,255,255,255,255]),soft=strip([0,0,0,0,0,0,0,0,70,120,165,200,228,244,255,255]);
export const uRes={value:new THREE.Vector2(1280,720)};
// light where a character stands: tint of the whole figure, and how much sun reaches it
// uEnv tints flat colours (1 = open air), uAmb is the raw ambient light the guns use, uFire a nearby muzzle flash
export const mkEnv=()=>({uEnv:{value:new THREE.Color(1,1,1)},uAmb:{value:new THREE.Color(.55,.56,.62)},uSunK:{value:1},uFire:{value:0}});export const viewEnv=mkEnv();
const flash=(m,s)=>{s.uniforms.uFlash=m.userData.flash;s.uniforms.uFlashCol=m.userData.flashCol;s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float uFlash;uniform vec3 uFlashCol;\nvoid main() {');};
const wpos=(s,obj)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');};
// Characters: flat colour with one soft-tinted shadow tone, like the drawings.
export function flat(p={},env=mkEnv()){const m=toon({...p,gradientMap:two},0),f=m.onBeforeCompile;m.userData.env=env;m.onBeforeCompile=s=>{f(s);Object.assign(s.uniforms,env);s.fragmentShader=s.fragmentShader.replace('void main() {','uniform vec3 uEnv;uniform float uSunK,uFire;\nvoid main() {').replace('outgoingLight=mix(outgoingLight,uFlashCol',`float lit=dot(reflectedLight.directDiffuse,vec3(.333))/max(.0001,dot(diffuseColor.rgb,vec3(.333)));
      float rimc=smoothstep(.74,.78,1.-max(0.,dot(normalize(normal),normalize(vViewPosition))))*smoothstep(-.1,.5,normal.y)*uSunK;
      outgoingLight=diffuseColor.rgb*uEnv*mix(vec3(.7,.66,.77),vec3(1.),smoothstep(.1,.2,lit)*mix(.35,1.,uSunK))*(1.+.16*rimc)+diffuseColor.rgb*vec3(.5,.3,.08)*uFire;outgoingLight=mix(outgoingLight,uFlashCol`);};m.customProgramCacheKey=()=>'flat2';return m;}
export function toon(p={},rim=.35){
  const m=new THREE.MeshToonMaterial({gradientMap:ramp,...p});m.userData.flash={value:0};m.userData.flashCol={value:new THREE.Color('#fff')};
  m.onBeforeCompile=s=>{flash(m,s);
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`${rim?`float rimv=1.-max(0.,dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*smoothstep(.68,.72,rimv)*${rim.toFixed(2)}*max(0.,normal.y*.7+.4);`:''}
      outgoingLight=mix(outgoingLight,uFlashCol,uFlash);\n#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'toon'+rim;return m;}
// The map: sun with real shadows, plus baked light for everything the sun misses.
export function world(p={}){const m=new THREE.MeshToonMaterial({gradientMap:soft,...p});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uVol);wpos(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\n'+VOL)
    .replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=.9+.2*vnoise(vWP*.45)*(.6+.8*vnoise(vWP*2.3+7.));`)
    .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`vec3 wn=normalize(vWN)*(gl_FrontFacing?1.:-1.);
      vec3 outgoingLight=reflectedLight.directDiffuse+diffuseColor.rgb*ambient(vWP,wn)+totalEmissiveRadiance;`);};
  m.customProgramCacheKey=()=>'world';return m;}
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
