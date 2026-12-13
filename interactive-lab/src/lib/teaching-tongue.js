import {Mesh, MeshBasicMaterial, DoubleSide, Vector3} from 'three';

import {posedSurfaceHeight} from './tongue-airflow.js';

const smooth = (a,b,x) => {const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const pairCache = new WeakMap();

function getPairState(source) {
  let root = source;
  while (root.parent) root = root.parent;
  if (root !== source && pairCache.has(root)) return pairCache.get(root);
  const sources = [];
  root.traverse?.(m => { if (m.isMesh && m.userData?.anatomyName === 'Tongue') sources.push(m); });
  if (!sources.length) sources.push(source);
  const rawProbes = sources.map(m => {
    const snap = new Mesh(m.geometry.clone(), new MeshBasicMaterial({side: DoubleSide}));
    snap.matrixAutoUpdate = false;
    snap.matrixWorld.copy(m.matrixWorld);
    snap.morphTargetDictionary = {...m.morphTargetDictionary};
    snap.morphTargetInfluences = new Array(m.geometry.morphAttributes.position?.length || 0).fill(0);
    snap.userData = {...m.userData};
    return snap;
  });
  const midDorsal = new Map();
  const getMidTop = z => {
    const qz = Math.round(z * 1e6) / 1e6;
    if (!midDorsal.has(qz)) {
      const sideTops = rawProbes.map(sp => {
        const s = sp.userData.side === 'left' ? 1 : -1;
        const samples = [0,.004,.008,.012,.016,.020].map(x => posedSurfaceHeight([sp], x * s, qz, true)).filter(y => y !== null);
        return samples.length ? Math.max(...samples) : posedSurfaceHeight([sp], 0, qz, true);
      }).filter(y => y !== null);
      midDorsal.set(qz, sideTops.length ? Math.min(...sideTops) : null);
    }
    return midDorsal.get(qz);
  };
  const liftedProbes = rawProbes.map(sp => {
    const g = sp.geometry.clone(), b = g.attributes.position;
    const inv = sp.matrixWorld.clone().invert();
    const dorsal = new Map(), side = sp.userData.side === 'left' ? 1 : -1;
    const v = new Vector3();
    for (let i = 0; i < b.count; i++) {
      const rest = new Vector3().fromBufferAttribute(b, i).applyMatrix4(sp.matrixWorld);
      if (!dorsal.has(rest.z)) {
        const samples = [0,.004,.008,.012,.016,.020].map(x => posedSurfaceHeight([sp], x * side, rest.z, true)).filter(y => y !== null);
        dorsal.set(rest.z, samples.length ? Math.max(...samples) : null);
      }
      const sideTop = dorsal.get(rest.z) ?? posedSurfaceHeight([sp], rest.x, rest.z, true);
      if (sideTop === null || sideTop - rest.y <= .003) continue;
      const onMid = Math.abs(rest.x) < 1e-5;
      const zKey = onMid ? Math.round(rest.z * 1e6) / 1e6 : rest.z;
      const midTop = rawProbes.length > 1 ? getMidTop(zKey) : sideTop;
      const midW = rawProbes.length > 1 ? 1 - smooth(.0002, .0035, Math.abs(rest.x)) : 0;
      const top = midTop !== null ? (onMid ? midTop : sideTop * (1 - midW) + Math.min(sideTop, midTop) * midW) : sideTop;
      const yVal = onMid ? Math.round(rest.y * 1e7) / 1e7 : rest.y;
      const depth = top - yVal;
      const limit = .028 - .012 * smooth(.018, .048, zKey) - .009 * smooth(.068, .092, zKey);
      if (depth <= .003) continue;
      const lift = depth - .003 - (limit - .003) * (1 - Math.exp(-(depth - .003) / (limit - .003)));
      v.copy(rest);
      v.y = yVal + lift;
      v.applyMatrix4(inv);
      b.setXYZ(i, v.x, v.y, v.z);
    }
    const lp = new Mesh(g, sp.material);
    lp.matrixAutoUpdate = false;
    lp.matrixWorld.copy(sp.matrixWorld);
    lp.morphTargetDictionary = {...sp.morphTargetDictionary};
    lp.morphTargetInfluences = new Array(g.morphAttributes.position?.length || 0).fill(0);
    lp.userData = {...sp.userData};
    return lp;
  });
  const state = {rawProbes, liftedProbes};
  if (root !== source) pairCache.set(root, state);
  return state;
}

function projectMidlineNormals(normalAttr, baseAttr, matrixWorld) {
  const wp = new Vector3(), wn = new Vector3();
  const normalMat = matrixWorld.clone().setPosition(0, 0, 0);
  const invNormalMat = normalMat.clone().invert();
  for (let i = 0; i < baseAttr.count; i++) {
    wp.fromBufferAttribute(baseAttr, i).applyMatrix4(matrixWorld);
    if (Math.abs(wp.x) < 1e-5) {
      wn.fromBufferAttribute(normalAttr, i).applyMatrix4(normalMat);
      wn.x = 0;
      if (wn.lengthSq() > 1e-12) {
        wn.normalize().applyMatrix4(invNormalMat).normalize();
        normalAttr.setXYZ(i, wn.x, wn.y, wn.z);
      }
    }
  }
}

// Keep the dorsal contact surface; narrow the teaching underside so the deep
// atlas root is not mistaken for a tongue extending into the chin.
export function teachingTongueGeometry(source, palateMeshes) {
  const state = getPairState(source);
  const matched = state.liftedProbes.find(lp => lp.userData.side === source.userData.side) || state.liftedProbes[0];
  const geometry = matched.geometry.clone(), base = geometry.attributes.position;
  const dictionary = {...source.morphTargetDictionary};
  const p = new Vector3(), local = new Vector3(), restWorld = new Vector3();
  const lowered = palateMeshes.map(mesh => {
    const copy = mesh.clone(); copy.matrixWorld.copy(mesh.matrixWorld);
    const index = copy.morphTargetDictionary?.VelumLower;
    if (index !== undefined) copy.morphTargetInfluences[index] = 1;
    return copy;
  });
  const inverse = source.matrixWorld.clone().invert();
  let palMinZ = Infinity, palMaxZ = -Infinity;
  for (let sz = .018; sz <= .090; sz += .0005) {
    if (posedSurfaceHeight(palateMeshes, 0, sz) !== null) {
      palMinZ = Math.min(palMinZ, sz);
      palMaxZ = Math.max(palMaxZ, sz);
    }
  }
  const widthCache = new Map();
  const palateHalfWidth = z => {
    const bz = Math.round(z / .0005) * .0005;
    const k = bz.toFixed(4);
    if (!widthCache.has(k)) {
      let wl = 0, wr = 0;
      for (let wx = .001; wx <= .028; wx += .0005) {
        if (posedSurfaceHeight(palateMeshes, wx, bz) !== null) wl = wx;
        if (posedSurfaceHeight(palateMeshes, -wx, bz) !== null) wr = wx;
      }
      widthCache.set(k, Math.min(wl || wr, wr || wl));
    }
    return widthCache.get(k);
  };
  const extra = [];
  for (const [key, front] of [['TipAlveolar', true], ['BackSeal', false]]) {
    const index = dictionary[key], original = geometry.morphAttributes.position[index];
    if (index === undefined) continue;
    for (const lp of state.liftedProbes) {
      lp.morphTargetInfluences.fill(0);
      lp.morphTargetInfluences[index] = 1;
    }
    const cache = new Map();
    const sample = (x, z) => {
      // Sample the actual location within valid roof bounds and taper smoothly outside
      // so palate boundaries never tear vertical cliffs into the tongue mesh.
      const onMid = Math.abs(x) < 1e-5;
      const sx = onMid ? 0 : x, sz = onMid ? Math.round(z * 1e6) / 1e6 : z;
      const qz = Number.isFinite(palMinZ) ? Math.max(palMinZ + .0006, Math.min(palMaxZ - .0006, sz)) : sz;
      const mw = palateHalfWidth(qz);
      const qx = onMid ? 0 : (sx >= 0 ? 1 : -1) * Math.min(Math.abs(sx), Math.max(0, mw - .0006));
      const k = `${sx.toFixed(6)},${sz.toFixed(6)}`;
      if (!cache.has(k)) {
        let top;
        if (Math.abs(sx) < .0008) {
          const near = [-.0004, 0, .0004].map(dx => posedSurfaceHeight(state.liftedProbes, dx, sz, true)).filter(v => v !== null);
          top = near.length ? Math.max(...near) : posedSurfaceHeight(state.liftedProbes, qx, qz, true);
        } else {
          top = posedSurfaceHeight(state.liftedProbes, sx, sz, true) ?? posedSurfaceHeight(state.liftedProbes, qx, qz, true);
        }
        const roof = posedSurfaceHeight(palateMeshes, sx, sz) ?? posedSurfaceHeight(palateMeshes, qx, qz);
        const low = front ? roof : (posedSurfaceHeight(lowered, sx, sz) ?? posedSurfaceHeight(lowered, qx, qz));
        cache.set(k, top !== null && roof !== null ? {top, roof, low, mw} : null);
      }
      return cache.get(k);
    };
    const compensation = base.clone(), velumCompensation = base.clone();
    const jaw = geometry.morphAttributes.position[dictionary.JawOpen];
    for (let i = 0; i < base.count; i++) {
      p.fromBufferAttribute(base, i);
      restWorld.copy(p).applyMatrix4(source.matrixWorld);
      const onMid = Math.abs(restWorld.x) < 1e-5;
      local.fromBufferAttribute(original, i);
      if (geometry.morphTargetsRelative) p.add(local); else p.copy(local);
      p.applyMatrix4(source.matrixWorld);
      if (onMid) {
        p.x = 0;
        p.y = Math.round(p.y * 1e7) / 1e7;
        p.z = Math.round(p.z * 1e6) / 1e6;
      }
      const region = front ? smooth(.060, .074, p.z) : (smooth(.026, .041, p.z) * (1 - smooth(.050, .064, p.z)));
      const s = region > .001 ? sample(p.x, p.z) : null;
      const dorsal = s ? 1 - smooth(.003, .018, Math.max(0, s.top - p.y)) : 0;
      const latTaper = s && s.mw > 0 ? 1 - smooth(Math.max(.0122, s.mw - .0015), s.mw + .0045, Math.abs(p.x)) : 1;
      const antTaper = front && Number.isFinite(palMaxZ) ? 1 - smooth(palMaxZ - .0012, palMaxZ + .0045, p.z) : 1;
      const amount = region * dorsal * latTaper * antTaper;
      if (s) {
        // Leave a small teaching seam instead of intersecting the roof; the full
        // closure target is at the upper teeth's alveolar region / back roof.
        p.y += (s.roof - .0008 - s.top) * amount;
        if (onMid) p.x = 0;
        p.applyMatrix4(inverse);
        if (geometry.morphTargetsRelative) p.sub(new Vector3().fromBufferAttribute(base, i));
        if (onMid && geometry.morphTargetsRelative) p.x = 0;
        original.setXYZ(i, p.x, p.y, p.z);
      }
      compensation.setXYZ(i, onMid ? 0 : -jaw.getX(i) * amount, -jaw.getY(i) * amount, -jaw.getZ(i) * amount);
      velumCompensation.setXYZ(i, 0, s && s.low !== null ? Math.min(0, s.low - s.roof) * amount : 0, 0);
    }
    const name = front ? 'TipJawCompensation' : 'BackJawCompensation';
    compensation.name = name; extra.push(compensation); dictionary[name] = geometry.morphAttributes.position.length + extra.length - 1;
    if (!front) { velumCompensation.name = "BackVelumCompensation"; extra.push(velumCompensation); dictionary.BackVelumCompensation = geometry.morphAttributes.position.length + extra.length - 1; }
  }
  // Ensure existing morph targets also keep exact x=0 symmetry on midline vertices
  for (const morph of geometry.morphAttributes.position) {
    for (let i = 0; i < base.count; i++) {
      restWorld.fromBufferAttribute(base, i).applyMatrix4(source.matrixWorld);
      if (Math.abs(restWorld.x) < 1e-5 && geometry.morphTargetsRelative) {
        morph.setX(i, 0);
      }
    }
  }
  geometry.morphAttributes.position.push(...extra);
  // Geometry is modified only during loading; recompute matching normals for
  // every target so the upper surface does not carry the old pose's lighting,
  // and project sagittal midline normals so left/right halves shade seamlessly.
  geometry.computeVertexNormals();
  projectMidlineNormals(geometry.attributes.normal, base, source.matrixWorld);
  const normalBase = geometry.attributes.normal;
  geometry.morphAttributes.normal = geometry.morphAttributes.position.map(morph => {
    const target = base.clone();
    for (let i = 0; i < base.count; i++) target.setXYZ(i, base.getX(i) + morph.getX(i), base.getY(i) + morph.getY(i), base.getZ(i) + morph.getZ(i));
    const g = geometry.clone(); g.morphAttributes = {}; g.setAttribute('position', target); g.computeVertexNormals();
    projectMidlineNormals(g.attributes.normal, base, source.matrixWorld);
    const normals = g.attributes.normal.clone();
    for (let i = 0; i < base.count; i++) normals.setXYZ(i, normals.getX(i) - normalBase.getX(i), normals.getY(i) - normalBase.getY(i), normals.getZ(i) - normalBase.getZ(i));
    g.dispose(); return normals;
  });
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return {geometry, dictionary};
}

export function teachingTongueWeights(weights) {
  // /l/ reaches the same tip contact as /t,d,n/, while the lateral target
  // separately lowers the sides. Jaw movement must not pull a sealed tip away.
  const fricative=smooth(.35,.9,weights.TongueGroove||0)*smooth(.35,.65,weights.TipAlveolar||0);
  const lateral=smooth(0,1,weights.TongueLateral||0);
  const tip=Math.min(1,(weights.TipAlveolar||0)*(1+lateral*(1/.9-1)+fricative*(1/.68-1)));
  const back=weights.BackSeal||0;
  return {...weights,TipAlveolar:tip,TongueGroove:(weights.TongueGroove||0)*(1-fricative*.6),TongueCenter:(weights.TongueCenter||0)*(1-smooth(.65,1,tip)),
    TipJawCompensation:tip*(weights.JawOpen||0),BackJawCompensation:back*(weights.JawOpen||0),BackVelumCompensation:back*(weights.VelumLower||0)};
}
