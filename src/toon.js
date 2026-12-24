// Cel shading: 3-step ramp + rim light, and a thin constant-width ink line.
import * as THREE from 'three';
const ramp=new THREE.DataTexture(new Uint8Array([120,120,120,190,190,255,255,255]).slice(0,8),8,1,THREE.RedFormat);
ramp.magFilter=ramp.minFilter=THREE.NearestFilter;ramp.needsUpdate=true;
const two=new THREE.DataTexture(new Uint8Array([0,0,0,0,255,255,255,255]),8,1,THREE.RedFormat);two.magFilter=two.minFilter=THREE.NearestFilter;two.needsUpdate=true;
export const uRes={value:new THREE.Vector2(1280,720)};
// Characters: flat colour with one soft-tinted shadow tone, like the drawings.
export function flat(p={}){const m=toon({...p,gradientMap:two},0),f=m.onBeforeCompile;m.onBeforeCompile=s=>{f(s);s.fragmentShader=s.fragmentShader.replace('outgoingLight=mix(outgoingLight,uFlashCol',`float lit=dot(reflectedLight.directDiffuse,vec3(.333))/max(.0001,dot(diffuseColor.rgb,vec3(.333)));
      outgoingLight=diffuseColor.rgb*mix(vec3(.74,.7,.79),vec3(1.),smoothstep(.1,.2,lit));outgoingLight=mix(outgoingLight,uFlashCol`);};m.customProgramCacheKey=()=>'flat';return m;}
export function toon(p={},rim=.35){
  const m=new THREE.MeshToonMaterial({gradientMap:ramp,...p});m.userData.flash={value:0};m.userData.flashCol={value:new THREE.Color('#fff')};
  m.onBeforeCompile=s=>{s.uniforms.uFlash=m.userData.flash;s.uniforms.uFlashCol=m.userData.flashCol;
    s.fragmentShader=s.fragmentShader.replace('void main() {','uniform float uFlash;uniform vec3 uFlashCol;\nvoid main() {')
      .replace('#include <opaque_fragment>',`${rim?`float rimv=1.-max(0.,dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*smoothstep(.68,.72,rimv)*${rim.toFixed(2)}*max(0.,normal.y*.7+.4);`:''}
      outgoingLight=mix(outgoingLight,uFlashCol,uFlash);\n#include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'toon'+rim;return m;}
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
