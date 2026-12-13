import * as THREE from 'three';
import {teachingRole} from './teaching.js';
import {createSectionFillMaterial} from './sections.js';

// One neutral head surface; internal articulators retain vibrant studio teaching colours.
export const PALETTES={
  human:{skin:'#ffdcbd',bone:'#ffffff',muscle:'#8fb8e6',organ:'#ff9e92',eye:'#ffdcbd',tongue:'#f47791',palate:'#845ef7',trachea:'#14b8a6',active:'#fbbf24',background:'#e9f1fa'},
};
// Internal anatomy shares the cropped bust's base, just inside its closing face.
const bustPlane=new THREE.Plane(new THREE.Vector3(0,1,0),.111);
export function createTeachingMaterial(meta,palette,childMode=false){
  if(meta.solidVolume){
    const result=createTeachingMaterial({...meta,solidVolume:false,color:PALETTES[palette][meta.layer]||PALETTES[palette].skin},palette,childMode);
    Object.assign(result.material,{polygonOffset:true,polygonOffsetFactor:4,polygonOffsetUnits:4});
    if(childMode&&palette==='human'){
      const original=result.material;result.material=createSectionFillMaterial(original,false,true);original.dispose();
    }
    return result;
  }
  const p=PALETTES[palette],name=meta.anatomyName;
  const role=teachingRole(meta);
  const childColor=childMode&&palette==='human'?{tongue:p.tongue,teeth:p.bone,'hard-palate':'#f9b87a',palate:p.palate,gum:'#ff9f94',airway:p.trachea,voice:'#f59e0b'}[role]:null;
  const color=['skin','eye'].includes(meta.layer)?p.skin:childColor||meta.color|| (name==='Tongue'?p.tongue:/Soft palate|Uvula of palate/.test(name)?p.palate:name==='Trachea'?p.trachea:p[meta.layer]);
  const character=meta.variant&&meta.variant!=='human';
  let material;
  if(character){
    material=new THREE.MeshStandardMaterial({color,roughness:.78,metalness:0,side:THREE.DoubleSide});
  }else if(role==='teeth'){
    material=new THREE.MeshPhysicalMaterial({color,roughness:.22,metalness:0,clearcoat:.45,clearcoatRoughness:.2,side:THREE.DoubleSide});
  }else if(role==='tongue'||role==='palate'||role==='hard-palate'){
    material=new THREE.MeshPhysicalMaterial({color,roughness:.36,metalness:0,clearcoat:.32,clearcoatRoughness:.3,side:THREE.DoubleSide});
  }else if(role==='airway'||role==='voice'){
    material=new THREE.MeshStandardMaterial({color,roughness:.44,metalness:.04,side:THREE.DoubleSide});
  }else{
    material=new THREE.MeshStandardMaterial({color,roughness:.66,metalness:0,side:THREE.DoubleSide});
  }
  material.forceSinglePass=true;
  if(meta.layer!=='skin'){
    material.clippingPlanes=[bustPlane];
    // MSAA edge samples must clip inside the triangle, not extrapolate past it.
    material.onBeforeCompile=shader=>{
      for(const stage of ['vertex','fragment']){
        const chunk='clipping_planes_pars_'+stage;
        shader[stage+'Shader']=shader[stage+'Shader'].replace('#include <'+chunk+'>',THREE.ShaderChunk[chunk].replace('varying vec3 vClipPosition;','centroid varying vec3 vClipPosition;'));
      }
    };
  }
  // A translucent skin shell should not blend its own back faces over the face.
  // The cutaway has dedicated double-sided closing surfaces.
  if(meta.layer==='skin'&&!meta.solidVolume){
    material.side=THREE.FrontSide;
    material.userData.surfaceDepth=true;
  }
  // Subtle unlit lift keeps interior teaching colours vivid without flattening 3D form.
  if(childMode&&!character){
    material.emissive.set(color);
    material.emissiveIntensity=meta.layer==='skin'||meta.layer==='eye'?.14:role==='tongue'?.34:.22;
    material.toneMapped=false;
  }
  return {color,material};
}
