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

export function landscape(type) {
  const [,sky,soil,leaf] = habitats[type]
  const group = new T.Group()
  const water=type==='mar'||type==='rio'
  group.userData.sky=sky
  group.userData.lift=water ? .34 : 0
  let seed=172
  const random=()=> (seed=seed*16807%2147483647)/2147483647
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
  function add(shape,color,x,y,z,w,h,d,tilt=0) {
    const obj=new T.Object3D()
    obj.position.set(x,y,z)
    obj.scale.set(w,h,d)
    obj.rotation.set(0,shape==='ground'?0:random()*6.28,tilt)
    obj.updateMatrix()
    if (!batches.has(shape)) batches.set(shape,[])
    batches.get(shape).push([obj.matrix,new T.Color(color)])
  }
  add('ground',soil,0,-.075,0,7,.15,7)
  if (type==='costa') add('ground',0x479eac,3,.004,0,2.5,.008,6.4)
  if (type==='pantanal') add('ground',0x689d9c,2,.002,-.3,1.54,.009,3.4)
  for (let i=0;i<115;i++) {
    const angle=random()*Math.PI*2, r=.87+random()*3.5
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r
    if (type==='costa' && x>0) continue
    const s=.055+random()*.13
    add('stone',water?0x7a968a:0x978573,x,0,z,s,s*.58,s*.82)
    if (type==='costa') {
      if (r>1.4 && i%3===0) {
        for (let j=-2;j<=2;j++) {
          add('blade',leaf,x+j*.018,.055,z,.014,.14,.02,j*.22)
        }
      }
      continue
    }
    for (let j=0;j<5;j++) {
      const h=s*(.6+random()*1.6)
      add('blade',j%2?leaf:water?0x549b86:0x99ac51,x+j*.022,h*.42,z+.05,.019,h,.024,random()-.5)
    }
    if (r<2.35 || i%2 || type==='pampa') continue
    const h=(.65+random()*1.6)*(type==='amazonia'?1.55:1)
    if (water) {
      for(let j=0;j<5;j++) {
        const a=(j-2)*.38
        add('branch',type==='mar'?0xe07c58:0x614e3b,x+.22*Math.sin(a),.16,z,.047,.36+random()*.22,.046,a)
      }
    } else if (type==='cerrado') {
      add('branch',0x654532,x,.32,z,.085,.72,.09,.23)
      for (const side of [-1,1]) {
        add('branch',0x654532,x+side*.17,.73,z,.06,.55,.064,side*.72)
        add('stone',leaf,x+side*.31,.97,z,.42,.21,.4)
      }
    } else if (type==='caatinga') {
      add('branch',leaf,x,h*.24,z,.075,h*.5,.075)
      for (const side of [-1,1]) {
        add('branch',leaf,x+side*.085,h*.18,z,.047,.22,.047,side*1.3)
        add('branch',leaf,x+side*.17,h*.25,z,.05,h*.22,.05)
      }
      add('stone',0xb77549,x+.4,.16,z+.2,.48,.48,.42)
    } else {
      add('branch',0x745539,x,h*.5,z,.1,h,.1)
      for (let j=0;j<4;j++) {
        add('stone',j%2?leaf:0x65904c,x+random()*.62-.31,h+random()*.45,z+random()*.5-.25,.55,.48,.59)
      }
    }
  }
  const material = new T.MeshStandardMaterial({flatShading:true})
  const scenery=[]
  for (const [shape,items] of batches) {
    const mesh=new T.InstancedMesh(shapes[shape],material,items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    group.add(mesh)
    if (shape!=='ground') {
      mesh.frustumCulled=false
      scenery.push({mesh,items})
    }
  }
  // Reserve a faixa de visão entre a câmera e a silhueta. Reutilize as
  // matrizes originais para restaurar a vegetação ao completar a órbita.
  let lastX=Infinity,lastZ=Infinity
  group.userData.clearView=position=>{
    const radius=Math.hypot(position.x,position.z)
    const x=radius ? position.x/radius : 0, z=radius ? position.z/radius : 0
    if(Math.abs(lastX-x)+Math.abs(lastZ-z)<.003) return
    lastX=x
    lastZ=z
    for(const {mesh,items} of scenery){
      let count=0
      for(const [matrix,color] of items){
        const px=matrix.elements[12], pz=matrix.elements[14]
        if(px*x+pz*z>0 && Math.abs(px*z-pz*x)<1.42) continue
        mesh.setMatrixAt(count,matrix)
        mesh.setColorAt(count++,color)
      }
      mesh.count=count
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
  }
  group.userData.release=()=>{
    group.children.forEach(m=>m.dispose())
    Object.values(shapes).forEach(g=>g.dispose())
    material.dispose()
  }
  return group
}
