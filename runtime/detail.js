import {BufferGeometry, Float32BufferAttribute, Vector3, Box3} from 'three'

import {focusMesh} from './profiles.js'
import {canReal} from './anatomy.js'
import {realistic} from './realism.js'
import {finish} from './coat.js'

// Partilha normais entre vértices duplicados pelo sombreamento plano do GLB.
const key = p => [p.x,p.y,p.z].map(v=>Math.round(v*1e6)).join(',')
function refineTern(high,mesh) {
  // Na peça preta do tronco ficam as pernas e os pés. O tarso ganha
  // comprimento, preservando o apoio dos dedos e a união com o ventre.
  const legs=mesh.parent.name==='rig_corpo' && mesh.material.name==='preto'
  const position=high.attributes.position
  for(let i=0;i<position.count;i++) {
    const y=position.getY(i)
    const factor=legs ? Math.max(0,Math.min(1,(y-.018)/.055)) : 1
    position.setY(i,y+.079*factor)
  }
  high.computeVertexNormals()
}

function surface(geometry, rigid, round, levels=2, isolate=false) {
  const {position} = geometry.attributes
  const points = [], normals = new Map(), ids = [], source = []
  for (let i=0; i<position.count; i++) {
    const p = new Vector3().fromBufferAttribute(position,i)
    const k = key(p)
    if (!normals.has(k)) {
      normals.set(k,points.length)
      points.push(p)
      source.push(i)
    }
    ids.push(normals.get(k))
  }
  const morphs = (geometry.morphAttributes.position || []).map(attr =>
    source.map(i=>new Vector3().fromBufferAttribute(attr,i)))
  let faces = Array.from(geometry.index.array,i=>ids[i])
  const bounds = new Box3().setFromPoints(points)
  // Nas novas variantes uma malha pode reunir tronco, patas, antenas e
  // manchas. Limite a curvatura de cada parte aos seus próprios extremos.
  const boxes=[]
  if(isolate){
    const parent=points.map((_,i)=>i)
    function root(i){
      while(i!==parent[i]) i=parent[i]=parent[parent[i]]
      return i
    }
    for(let i=0;i<faces.length;i+=3){
      const first=root(faces[i])
      parent[root(faces[i+1])]=first
      parent[root(faces[i+2])]=first
    }
    const parts=new Map()
    points.forEach((point,i)=>{
      const id=root(i)
      if(!parts.has(id)) parts.set(id,new Box3())
      boxes.push(parts.get(id).expandByPoint(point))
    })
    if(isolate==='spots'){
      const kept=[]
      for(let i=0;i<faces.length;i+=3){
        const b=boxes[faces[i]]
        if(b.max.z<-.22 || b.min.z>.19) kept.push(faces[i],faces[i+1],faces[i+2])
      }
      faces=kept
    }
  }
  for (let level=0;level<levels;level++) {
    const ns = points.map(()=>new Vector3())
    for (let i=0;i<faces.length;i+=3) {
      const a=faces[i], b=faces[i+1], c=faces[i+2]
      const n=points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a])).normalize()
      ns[a].add(n); ns[b].add(n); ns[c].add(n)
    }
    ns.forEach(n=>n.normalize())
    const edges = new Map(), next = []
    function mid(a,b) {
      const k = Math.min(a,b)+':'+Math.max(a,b)
      if (edges.has(k)) return edges.get(k)
      const p = points[a].clone().lerp(points[b],.5)
      const d = points[b].clone().sub(points[a])
      // Limita a curvatura para preservar quinas e detalhes finos.
      if (!rigid && ns[a].dot(ns[b]) > (round ? -.05 : .24)) {
        const strength=round ? .115 : .046
        p.addScaledVector(ns[a],-strength*d.dot(ns[a])).addScaledVector(ns[b],strength*d.dot(ns[b]))
      }
      const box=boxes[a] || bounds
      const index=points.push(p.clamp(box.min,box.max))-1
      if(isolate) boxes.push(box)
      for (const target of morphs) target.push(target[a].clone().lerp(target[b],.5))
      edges.set(k,index)
      return index
    }
    for (let i=0;i<faces.length;i+=3) {
      const a=faces[i], b=faces[i+1], c=faces[i+2]
      const x=mid(a,b), y=mid(b,c), z=mid(c,a)
      next.push(a,x,z, x,b,y, z,y,c, x,y,z)
    }
    faces=next
  }
  function attribute(list) {
    const result=new Float32BufferAttribute(list.length*3,3)
    for (let i=0;i<list.length;i++) list[i].toArray(result.array,i*3)
    return result
  }
  const result=new BufferGeometry()
  result.setAttribute('position',attribute(points))
  result.setIndex(faces)
  result.morphTargetsRelative=geometry.morphTargetsRelative
  if (morphs.length) result.morphAttributes.position=morphs.map(attribute)
  result.computeVertexNormals()
  return result
}

const variants = new WeakMap()
export function detail(scene, enabled) {
  const entry=scene.userData.entry
  const real=enabled==='real' && canReal(entry?.id)
  const focus=real && focusMesh(scene,o=>variants.get(o)?.base ?? o)
  let count=0
  scene.traverse(o=>{
    if (!o.isMesh) return
    if (enabled && !variants.has(o)) {
      variants.set(o,{base:{geometry:o.geometry,material:o.material,castShadow:o.castShadow,receiveShadow:o.receiveShadow}})
    }
    const cache=variants.get(o)
    if (cache) {
      const {geometry,material}=cache.base
      if (real && !cache.real) cache.real=realistic(entry.id,o,geometry,material,surface,o===focus)
      if (enabled && !real && !cache.high) {
        const rigid=/olho|bico|garra|unha|focinho|galho|pedra|perna/.test(material.name)
        const round=/^(gato_|onca_|lobo_|cachorro_|raposa_)/.test(entry?.id)
        const high=surface(geometry,rigid,round)
        if (entry?.id==='garajau_real') refineTern(high,o)
        cache.high={geometry:high,material:finish(entry,high,material)}
      }
      Object.assign(o,cache.base,real ? cache.real : enabled ? cache.high : {})
      if(real) o.castShadow=o.receiveShadow=true
    }
    count+=o.geometry.index.count/3
  })
  return count
}

export function releaseDetail(scene) {
  scene.traverse(o=>{
    const cache=variants.get(o)
    if (cache) {
      Object.assign(o,cache.base)
      for(const variant of [cache.high,cache.real]) if(variant){
        variant.material.dispose()
        variant.geometry.dispose()
      }
      variants.delete(o)
    }
  })
}
