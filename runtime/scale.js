import * as T from 'three'

export const height=1.75
export function person() {
  const figure=new T.Group()
  const colors=[0x25404a,0xd8843d,0xa56342,0x292b31]
  const materials=colors.map(color=>new T.MeshStandardMaterial({color,flatShading:true}))
  function piece(geometry,color,x,y,z) {
    const mesh=new T.Mesh(geometry,materials[color])
    mesh.position.set(x,y,z)
    figure.add(mesh)
    return mesh
  }
  function oval(x,y,z,w,h,d,c) {
    piece(new T.SphereGeometry(1,14,12),c,x,y,z).scale.set(w,h,d)
  }
  function limb(from,to,r1,r2,c) {
    const a=new T.Vector3(...from), b=new T.Vector3(...to)
    const m=piece(new T.CylinderGeometry(r1,r2,a.distanceTo(b),12),c,...a.clone().lerp(b,.5).toArray())
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.sub(b).normalize())
  }
  oval(0,.91,0,.18,.13,.122,0)
  limb([0,1.36,0],[0,.94,0],.21,.162,1)
  figure.children.at(-1).scale.z=.64
  oval(0,1.36,0,.226,.092,.128,1)
  limb([0,1.56,0],[0,1.4,0],.064,.078,2)
  oval(0,1.615,0,.091,.128,.105,2)
  oval(0,1.676,-.015,.095,.074,.104,3)
  oval(0,1.602,.101,.018,.023,.019,2)
  for (const s of [-1,1]) {
    limb([s*.09,.91,0],[s*.107,.5,.018],.09,.062,0)
    limb([s*.107,.52,.018],[s*.119,.08,0],.067,.043,0)
    oval(s*.119,.056,.052,.065,.056,.13,3)
    limb([s*.185,1.37,0],[s*.242,1.17,0],.075,.056,1)
    limb([s*.24,1.19,0],[s*.267,.86,.04],.051,.034,2)
    oval(s*.267,.815,.044,.039,.078,.042,2)
  }
  figure.rotation.y=-Math.PI/2
  return figure
}

// Uma unidade é um metro. A câmera olha do lado -X e a direita da tela é +Z.
export function comparison(model, reference, length, aspect) {
  model.scale.setScalar(length)
  model.position.set(0,0,0)
  const bounds=new T.Box3().setFromObject(model,true)
  reference.position.set(0,0,bounds.max.z+.48)
  const union=bounds.union(new T.Box3().setFromObject(reference,true))
  const size=union.getSize(new T.Vector3())
  const center=union.getCenter(new T.Vector3())
  const span=Math.max(size.y*1.65,size.z*1.18/aspect)
  const camera=new T.OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.01,200)
  center.y+=span*.045
  camera.position.copy(center).add(new T.Vector3(-60,0,0))
  camera.lookAt(center)
  return camera
}
