import {BufferGeometry, Float32BufferAttribute, Vector3, Box3} from 'three'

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

function surface(geometry, rigid, round) {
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
  for (let level=0;level<2;level++) {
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
      const index=points.push(p.clamp(bounds.min,bounds.max))-1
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
  const attribute = list=>new Float32BufferAttribute(list.flatMap(p=>p.toArray()),3)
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
  let count=0
  scene.traverse(o=>{
    if (!o.isMesh) return
    if (enabled && !variants.has(o)) {
      const rigid=/olho|bico|garra|unha|focinho|galho|pedra|perna/.test(o.material.name)
      const round=/^(gato_|onca_|lobo_|cachorro_|raposa_)/.test(scene.userData.entry?.id)
      const high=surface(o.geometry,rigid,round)
      if (scene.userData.entry?.id==='garajau_real') refineTern(high,o)
      variants.set(o,{base:o.geometry,high,original:o.material,finish:finish(scene.userData.entry,high,o.material)})
    }
    const pair=variants.get(o)
    if (pair) {
      o.geometry=enabled ? pair.high : pair.base
      o.material=enabled ? pair.finish : pair.original
    }
    count+=o.geometry.index.count/3
  })
  return count
}

export function releaseDetail(scene) {
  scene.traverse(o=>{
    const pair=variants.get(o)
    if (pair) {
      o.geometry=pair.base
      o.material=pair.original
      pair.finish.dispose()
      pair.high.dispose()
      variants.delete(o)
    }
  })
}
