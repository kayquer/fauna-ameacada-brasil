import {Box3,Group,InstancedMesh,Matrix4,Object3D} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Flora Brasil, variante low poly v1. Créditos e licença em flora/LICENSE.txt.
// Alturas ilustrativas em relação ao animal normalizado no visualizador.
export const flora={
  amazonia:{acaiSolteiro:2.7,castanheira:3.6,cacaueiro:1.22,heliconia:.56},
  mata:{palmitoJucara:2.6,quaresmeira:2.2,bromeliaTanque:.35,heliconiaEreta:.7,begonia:.24},
  cerrado:{ipeAmarelo:1.94,capimBarbaDeBode:.29,canelaDeEma:.63,sempreViva:.28,buriti:2.4},
  caatinga:{mandacaru:1.36,coroaDeFrade:.19,macambira:.34,juazeiro:1.7},
  pantanal:{piuva:2.1,caranda:2.35,taboa:.55,aguape:.16},
  pampa:{campoNativo:.18,capimCaninha:.44,corticeira:1.56,macega:.38},
  costa:{capimCaninha:.34,macega:.32},
  rio:{vitoriaRegia:.28,aguape:.16}
}
const cache=new Map()
const loader=new GLTFLoader()
export const plantURL=id=>new URL('./flora/'+id+'_v1.glb',import.meta.url)
function plant(id){
  if(!cache.has(id)) cache.set(id,loader.loadAsync(plantURL(id).href).then(({scene})=>{
    const mesh=scene.children[0]
    const box=new Box3().setFromObject(mesh,true)
    return {mesh,height:box.max.y-box.min.y,base:box.min.y}
  }).catch(error=>{cache.delete(id);throw error}))
  return cache.get(id)
}

export function grove(type,seed,density,surface,load=plant){
  const group=new Group(), batches=[]
  group.name='flora-brasil'
  let disposed=false
  const transform=new Object3D(), shifted=new Matrix4()
  const ready=Promise.all(Object.entries(flora[type]||{}).map(async([id,h],index)=>{
    if(!density) return
    let state=seed*7919+index*257
    const random=()=> (state=state*16807%2147483647)/2147483647
    const count=Math.ceil((h>1?5:9)*density/100)
    const {mesh,height,base}=await load(id)
    if(disposed) return
    const batch=new InstancedMesh(mesh.geometry,mesh.material,count)
    batch.name=id
    batch.frustumCulled=false
    const plants=[]
    for(let i=0;i<count;i++){
      const a=2.4*i+index*1.39+random()*.8
      const r=(h>1 ? 2.4 : .95)+random()*2.1
      let x=r*Math.sin(a),z=r*Math.cos(a), y=0
      if(id==='aguape'||id==='vitoriaRegia'){
        x=type==='pantanal'?1.05+random()*1.45:Math.sin(a)*2.7
        z=type==='pantanal'?random()*3.6-2:Math.cos(a)*2.7
        y=surface
      }else if(id==='taboa'){
        z=random()*4-2
        x=2-1.54*Math.sqrt(1-((z+.3)/3.4)**2)-.06
      }else if(type==='pantanal'||type==='costa') x=-Math.abs(x)
      const scale=h*(.76+random()*.46)/height
      transform.position.set(x,y-base*scale,z)
      transform.rotation.y=random()*6.283
      transform.scale.setScalar(scale)
      transform.updateMatrix()
      plants.push({matrix:transform.matrix.clone(),x,z,phase:a,flex:h>1 ? .026 : .115})
    }
    batch.count=0
    group.add(batch)
    batches.push({batch,plants})
  }))
  function update(camera,t,wind){
    const distance=Math.hypot(camera.x,camera.z)||1
    const cx=camera.x/distance,cz=camera.z/distance
    for(const {batch,plants} of batches){
      let n=0
      for(const {x,z,matrix,phase,flex} of plants){
        if(x*cx+z*cz>-.2 && Math.abs(x*cz-z*cx)<1.75) continue
        shifted.copy(matrix)
        shifted.elements[4]+=wind*flex*matrix.elements[5]*Math.sin(1.7*t+phase)
        batch.setMatrixAt(n++,shifted)
      }
      batch.count=n
      batch.instanceMatrix.needsUpdate=true
    }
  }
  function release(){
    disposed=true
    // O cache possui as geometrias e os materiais, as instâncias são locais.
    for(const {batch} of batches) batch.dispose()
    group.clear()
    batches.length=0
  }
  return {group,ready,update,release}
}
