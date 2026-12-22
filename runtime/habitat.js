import {populate} from './vegetation.js'
import {biomes,references} from './biomes.js'
import * as T from 'three'

export const habitats = {
  pantanal: ['Pantanal',0xcde0cc,0x9aa763,0x426743],
  cerrado: ['Cerrado',0xf2dfb8,0xba854d,0x828338],
  amazonia: ['Floresta amazônica',0xbbd4be,0x527044,0x124634],
  mata: ['Mata Atlântica',0xc5dccc,0x708854,0x21583d],
  caatinga: ['Caatinga',0xffe2b3,0xd09a61,0x667346],
  costa: ['Litoral',0xc3e2eb,0xe5ce9e,0x79904a],
  mar: ['Marinho',0x78c8d4,0xc2bc93,0x167a77],
  pampa: ['Pampa',0xc2d8db,0xb1ab68,0x79904a],
  rio: ['Água doce',0x98c9b1,0x9c9166,0x3c7648]
}

// Um recorte ilustrativo por espécie. Não representa toda a distribuição.
const associations = {
  cervo_do_pantanal:'pantanal', cuica_amazonica:'amazonia',
  guigo_da_caatinga:'caatinga', morcego_vieirai:'caatinga', ourico_preto:'mata',
  morceguinho_do_cerrado:'cerrado', rato_do_chao_cerradensis:'cerrado',
  rato_do_chao_lasiotis:'cerrado', rato_do_mato_lamia:'cerrado',
  peixe_boi_da_amazonia:'rio', peixe_boi_marinho:'mar', bagre_branco:'mar',
  gurijuba:'mar', tartaruga_oliva:'mar',
  onca_pintada:'pantanal', mico_leao_dourado:'mata',
  arara_azul_de_lear:'caatinga', ararinha_azul:'caatinga',
  mero:'mar', tartaruga_cabecuda:'mar', boto_vermelho:'rio',
  baleia_azul:'mar', baleia_fin:'mar', baleia_sei:'mar', baleia_franca_austral:'mar'
}
export function habitatFor(id) {
  if (/^(garajau_|trinta_reis_|albatroz_|atoba_|grazina_|pardela_|tesourao_|rabo_de_palha|macarico_|pilrito_|freira_|caranguejo_amarelo|guaiamum)/.test(id)) return 'costa'
  if (associations[id]) return associations[id]
  if (/^(baleia_|toninha|cachalote|boto_cinza|tartaruga_|estrela_do_mar|coral_|albatroz_|grazina_|pardela_|tesourao_|atoba_|rabo_de_palha|trinta_reis_|garajau_)/.test(id)) return 'mar'
  if (/^(egla_|cascudo_|acari_|bagre_cego|bagrinho_|cambeva|pacama|pirapitinga_|piracanjuba|piabanha|tetra_|neon$|rivulo_|peixe_anual_|surubim_|acara$|perna_de_moca)/.test(id)) return 'rio'
  return biomes[id]?.[0] || references[id]?.[0] || ''
}

export function landscape(type,{seed=172,density=100}={}) {
  const [,sky,soil,leaf] = habitats[type]
  const group = new T.Group()
  const water=type==='mar'||type==='rio'
  group.userData.sky=sky
  group.userData.lift=water ? .34 : 0
  const shapes = {
    stone:new T.DodecahedronGeometry(1),
    branch:new T.CylinderGeometry(.68,1,1,7),
    blade:new T.ConeGeometry(1,1,5),
    ground:new T.RingGeometry(0,1,64,24)
  }
  // Anéis menores evitam que o chão atravesse o plano próximo inteiro.
  shapes.ground.rotateX(-Math.PI/2)
  shapes.ground.translate(0,.5,0)
  const batches = new Map()
  const owners=new Set()
  function place(shape,color,matrix,owner){
    if(!batches.has(shape)) batches.set(shape,[])
    batches.get(shape).push({matrix,color:new T.Color(color),owner})
    if(owner) owners.add(owner)
  }
  function ground(color,x,y,z,w,h,d){
    const obj=new T.Object3D()
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.updateMatrix()
    place('ground',color,obj.matrix)
  }
  ground(soil,0,-.075,0,7,.15,7)
  if(type==='costa') ground(0x479eac,3,.004,0,2.5,.008,6.4)
  if(type==='pantanal') ground(0x689d9c,2,.002,-.3,1.54,.009,3.4)
  populate(type,leaf,seed,density,place)
  const material = new T.MeshStandardMaterial({flatShading:true})
  const scenery=[]
  for (const [shape,items] of batches) {
    const mesh=new T.InstancedMesh(shapes[shape],material,items.length)
    mesh.name=shape
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    group.add(mesh)
    if (shape!=='ground') {
      // O subconjunto visível muda em cada órbita. Não use os limites
      // calculados pelo Three.js para o primeiro quadro.
      mesh.frustumCulled=false
      scenery.push({mesh,items})
    }
  }
  // Retire a planta inteira da linha de visão. Uma copa não deve aparecer
  // separada do tronco quando um dos galhos entra na faixa da câmera.
  let lastX=Infinity,lastZ=Infinity
  let time=0, strength=0
  const shifted=new T.Matrix4()
  function updateMatrices(rebuild){
    for(const owner of owners){
      owner.sway=owner.flex*strength*Math.sin(time*1.7+owner.phase)
    }
    for(const {mesh,items} of scenery){
      let count=0
      for(const {matrix,color,owner} of items){
        if(!owner.visible) continue
        // Cisalhamento em X proporcional à altura. As raízes ficam fixas.
        if(rebuild || owner.flex){
          shifted.copy(matrix)
          for(let k=0;k<16;k+=4) shifted.elements[k]+=owner.sway*matrix.elements[k+1]
          mesh.setMatrixAt(count,shifted)
        }
        if(rebuild) mesh.setColorAt(count,color)
        count++
      }
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
      if(rebuild) mesh.instanceColor.needsUpdate=true
    }
  }
  group.userData.clearView=(position,elapsed=0,wind=0)=>{
    const radius=Math.hypot(position.x,position.z)
    const x=radius ? position.x/radius : 0, z=radius ? position.z/radius : 0
    const rebuild=Math.abs(lastX-x)+Math.abs(lastZ-z)>=.003
    if(rebuild){
      lastX=x
      lastZ=z
      for(const owner of owners) owner.visible=true
      for(const {items} of scenery){
        for(const {matrix,owner} of items){
          const px=matrix.elements[12], pz=matrix.elements[14]
          if(px*x+pz*z>-.18 && Math.abs(px*z-pz*x)<1.6) owner.visible=false
        }
      }
    }
    if(!rebuild && strength===wind && (!wind || Math.abs(elapsed-time)<1/30)) return
    time=elapsed
    strength=wind
    updateMatrices(rebuild)
  }
  group.userData.release=()=>{
    group.children.forEach(m=>m.dispose())
    Object.values(shapes).forEach(g=>g.dispose())
    material.dispose()
  }
  return group
}
