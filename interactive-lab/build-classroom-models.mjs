import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {teachingRole} from './src/lib/teaching.js';
import {teachingTongueGeometry} from './src/lib/teaching-tongue.js';
import {childToothGeometry} from './src/lib/child-teeth.js';

function softenChildToothCusps(geometry, upper, name){
 // Gently round pointed canine/premolar/molar tips for elementary students
 // while keeping flat incisor edges exact for labiodental/dental articulation.
 const isCanine=/canine/i.test(name),isPremolar=/premolar|molar/i.test(name);
 if(!isCanine&&!isPremolar)return geometry;
 const pos=geometry.attributes.position;
 let edge=upper?Infinity:-Infinity;
 for(let i=0;i<pos.count;i++)edge=upper?Math.min(edge,pos.getY(i)):Math.max(edge,pos.getY(i));
 const dir=upper?1:-1;
 const zone=isCanine?.0018:.0012;
 const trim=isCanine?.00065:.00032;
 const roundY=y=>{
  const d=dir*(y-edge);
  if(d>=zone)return y;
  const t=1-Math.max(0,d)/zone;
  return y+dir*trim*t*t*(3-2*t);
 };
 for(let i=0;i<pos.count;i++)pos.setY(i,roundY(pos.getY(i)));
 geometry.computeVertexNormals();
 const baseNorm=geometry.attributes.normal;
 if(geometry.morphAttributes.position?.length){
  geometry.morphAttributes.normal=geometry.morphAttributes.position.map(morph=>{
   const target=pos.clone();
   for(let i=0;i<pos.count;i++){
    const tx=geometry.morphTargetsRelative?pos.getX(i)+morph.getX(i):morph.getX(i);
    const ty=geometry.morphTargetsRelative?pos.getY(i)+morph.getY(i):morph.getY(i);
    const tz=geometry.morphTargetsRelative?pos.getZ(i)+morph.getZ(i):morph.getZ(i);
    target.setXYZ(i,tx,ty,tz);
   }
   const g=geometry.clone();g.morphAttributes={};g.setAttribute('position',target);g.computeVertexNormals();
   const out=g.attributes.normal.clone();
   if(geometry.morphTargetsRelative)for(let i=0;i<pos.count;i++)out.setXYZ(i,out.getX(i)-baseNorm.getX(i),out.getY(i)-baseNorm.getY(i),out.getZ(i)-baseNorm.getZ(i));
   g.dispose();return out;
  });
 }
 geometry.computeBoundingBox();geometry.computeBoundingSphere();
 return geometry;
}

function smoothSagittalSeamNormals(mesh){
 const g=mesh.geometry.clone(),pos=g.attributes.position,norm=g.attributes.normal;
 if(!pos||!norm)return mesh.geometry;
 const wp=new Vector3(),wn=new Vector3();
 const nMat=mesh.matrixWorld.clone().setPosition(0,0,0),invNMat=nMat.clone().invert();
 let touched=false;
 for(let i=0;i<pos.count;i++){
  wp.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
  if(Math.abs(wp.x)<1e-5){
   wn.fromBufferAttribute(norm,i).applyMatrix4(nMat);
   if(Math.abs(wn.x)>1e-5){
    wn.x=0;
    if(wn.lengthSq()>1e-12){wn.normalize().applyMatrix4(invNMat).normalize();norm.setXYZ(i,wn.x,wn.y,wn.z);touched=true;}
   }
   for(const mn of g.morphAttributes.normal||[]){
    wn.fromBufferAttribute(mn,i).applyMatrix4(nMat);
    if(Math.abs(wn.x)>1e-5){wn.x=0;wn.applyMatrix4(invNMat);mn.setXYZ(i,wn.x,wn.y,wn.z);touched=true;}
   }
  }
 }
 return touched?g:mesh.geometry;
}

// GLTFExporter only needs Blob -> ArrayBuffer in this texture-free Node build.
globalThis.FileReader=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(value=>{this.result=value;this.onloadend();});}};
const assets=new URL('./public/assets/',import.meta.url);
const inputs=['phonetic-head.glb','smooth-articulators.glb','teaching-palate.glb'];
const signature=createHash('sha256');
for(const name of inputs)signature.update(await readFile(new URL(name,assets)));
for(const path of ['./build-classroom-models.mjs','./src/lib/teaching-tongue.js','./src/lib/teaching.js','./src/lib/tongue-airflow.js','./src/lib/child-teeth.js'])signature.update(await readFile(new URL(path,import.meta.url)));
const sourceHash=signature.digest('hex'),reportURL=new URL('classroom-model-report.json',assets);
try{
 const report=JSON.parse(await readFile(reportURL,'utf8'));
 if(report.sourceHash===sourceHash){
  for(const [name,hash]of Object.entries(report.sha256))assert.equal(createHash('sha256').update(await readFile(new URL(name,assets))).digest('hex'),hash);
  console.log('Classroom models are current');process.exit(0);
 }
}catch{}
const loader=new GLTFLoader();
const sources=await Promise.all(inputs.map(async name=>{
 const bytes=await readFile(new URL(name,assets));const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 gltf.scene.updateMatrixWorld(true);const meshes=[];gltf.scene.traverse(m=>{if(m.isMesh){m.morphTargetInfluences?.fill(0);meshes.push(m);}});return meshes;
}));
const [atlas,articulators,roof]=sources;
const classroom=new Group(),details=new Group();
const replaced=new Set(articulators.map(m=>m.userData.anatomyName));
const teachingNames=new Set(roof.map(m=>m.userData.anatomyName));
function add(source,target,metadata={}){
 const copy=source.clone();copy.userData={...source.userData,...metadata};
 source.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);
 if(target===classroom&&(copy.userData.side==='left'||copy.userData.side==='right'))copy.geometry=smoothSagittalSeamNormals(source);
 target.add(copy);return copy;
}
for(const source of [...atlas,...articulators]){
 const meta=source.userData;
 if(meta.layer==='skin'||atlas.includes(source)&&replaced.has(meta.anatomyName))continue;
 const role=teachingRole(meta);
 const detail=teachingNames.has(meta.anatomyName)||['surface','detail','gum','tongue'].includes(role);
 if(detail)add(source,details,{teacherOnly:true});
 else if(role==='teeth'){
  const upper=meta.anatomyName.startsWith('Upper ');
  const copy=add(source,classroom,{childTeethBaked:true});
  copy.geometry=softenChildToothCusps(childToothGeometry(source.geometry,upper),upper,meta.anatomyName);
  copy.updateMorphTargets();
 }else add(source,classroom);
}
for(const source of roof)add(source,classroom,{teachingOnly:true});
for(const source of articulators.filter(m=>m.userData.anatomyName==='Tongue')){
 const {geometry,dictionary}=teachingTongueGeometry(source,roof);
 const copy=add(source,classroom,{teachingOnly:true,teachingTongue:true});
 copy.geometry=geometry;copy.updateMorphTargets();copy.morphTargetDictionary=dictionary;
}
assert.equal(classroom.children.filter(m=>m.userData.teachingTongue).length,2);
assert(details.children.length>100);assert(classroom.children.length<100);
const report={sourceHash,sha256:{},bundles:{}};
for(const [name,group]of [['classroom.glb',classroom],['anatomy-details.glb',details]]){
 const bytes=Buffer.from(await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:false}));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);
 await writeFile(new URL(name,assets),bytes);
 report.sha256[name]=createHash('sha256').update(bytes).digest('hex');
 report.bundles[name]={bytes:bytes.length,meshes:group.children.length};
}
await writeFile(reportURL,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report.bundles));
