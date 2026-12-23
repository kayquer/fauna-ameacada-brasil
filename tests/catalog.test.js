import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { catalog, animal } from '../runtime/fauna.js'

const readJSON = async url => JSON.parse(await readFile(url, 'utf8'))
const base = new URL('../', import.meta.url)
const loader = new GLTFLoader()
async function loadLocal(url) {
  const bytes = await readFile(new URL(url))
  return loader.parseAsync(Uint8Array.from(bytes).buffer, '')
}

test('catálogo local, escala, clipes e prévias JPEG', async t => {
  const entries = await catalog(base, readJSON)
  assert.ok(entries.length > 0)
  const pilots = await readJSON(new URL('animated/index.json', base))
  assert.equal(entries.filter(e => e.action).length, Object.keys(pilots).length)
  for (const entry of entries) {
    const model = await animal(entry, false, loadLocal)
    try {
      assert.deepEqual(model.clips, entry.action ? ['Repouso', entry.action] : [], entry.key)
      const box = new Box3().setFromObject(model.scene, true)
      const size = Math.max(...box.getSize(new Vector3()).toArray())
      assert.ok(Math.abs(size - 1) < .0001, entry.key + ' dimensão ' + size)
      const jpg = await readFile(new URL(entry.preview))
      assert.equal(jpg.readUInt16BE(0), 0xffd8, entry.key)
      assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9, entry.key)
    } finally {
      model.dispose()
    }
  }
  t.diagnostic(entries.length + ' GLBs e prévias')
})

test('apoio das patas durante dois ciclos de caminhada', async () => {
  const entries = await catalog(base, readJSON)
  const walkers = entries.filter(e => e.action === 'Caminhar')
  assert.ok(walkers.length >= 2)
  for (const entry of [...walkers,...walkers.filter(e=>canReal(e.id)).map(e=>({...e,real:true}))]) {
    const model = await animal(entry, false, loadLocal)
    try {
      if(entry.real) detail(model.scene,'real')
      const feet = model.scene.children.filter(o => /^rig_(frente|tras)/.test(o.name))
      assert.equal(feet.length, 4)
      model.update(.3)
      for (let i = 0; i < 128; i++) {
        model.update(1.1 / 64)
        const heights = feet.map(o => new Box3().setFromObject(o, true).min.y)
        assert.ok(Math.min(...heights) > -.001 && heights.filter(y => y < .001).length >= 2,
          entry.key + ' quadro ' + i + ' alturas ' + heights)
      }
    } finally {
      model.dispose()
    }
  }
})
import {detail} from '../runtime/detail.js'
import {canReal} from '../runtime/anatomy.js'

test('onça realista mantém focinho, pescoço e base da cauda alinhados',async ()=>{
  const entry=(await catalog(base,readJSON)).find(e=>e.id==='onca_pintada')
  const model=await animal(entry,false,loadLocal)
  const {scene}=model
  try {
    detail(scene,'real')
    const part=(bone,name)=>scene.getObjectByName(bone).children.find(o=>o.material.name===name)
    const head=part('rig_cabeca','fulvo'), body=part('rig_corpo','fulvo')
    const tail=part('rig_cauda','fulvo'), eyes=part('rig_cabeca','olho')
    const nose=part('rig_cabeca','focinho')
    const bounds=o=>new Box3().setFromObject(o,true)
    assert.notEqual(head.material.map,body.material.map)
    assert.ok(bounds(eyes).min.z-bounds(nose).min.z>.035)
    assert.ok(bounds(body).getSize(new Vector3()).y>.25)
    for(const clip of model.clips){
      model.play(clip)
      for(let i=0;i<24;i++){
        model.update(.1)
        scene.updateMatrixWorld()
        const trunk=bounds(body)
        assert.ok(bounds(head).max.z-trunk.min.z>.05,clip+' · pescoço')
        assert.ok(trunk.max.z-bounds(tail).min.z>.025,clip+' · cauda')
        assert.ok(bounds(head).intersectsBox(bounds(eyes)),clip+' · olhos')
      }
    }
  } finally {
    model.dispose()
  }
})

test('Realista preserva escala, clipes e malhas de origem nas 106 espécies',async t=>{
  const entries=await catalog(base, readJSON)
  const pilots=entries.filter(e=>canReal(e.id))
  assert.equal(pilots.length,106)
  const expansion=pilots.filter(e=>profileFor(e.id))
  assert.equal(expansion.length,100)
  assert.ok(expansion.every(e=>['CR','EN','VU'].includes(e.ameaca)))
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(expansion,e=>e.categoria)).map(([key,list])=>[key,list.length])),
    {aves:24,mamiferos:20,peixes:18,repteis:14,anfibios:12,invertebrados:12})
  assert.equal(new Set(pilots.map(e=>e.categoria)).size,6)
  for(const entry of [...pilots,entries.find(e=>!canReal(e.id))]){
    const model=await animal(entry,false,loadLocal)
    const {scene}=model
    const original=[]
    scene.traverse(o=>{if(o.isMesh) original.push([o,o.geometry,o.material])})
    const count=detail(scene,false)
    let disposed=0
    try {
      const real=detail(scene,'real')
      if(!canReal(entry.id)){
        assert.equal(real,count*16)
        continue
      }
      t.diagnostic(entry.id+' · '+real+' triângulos')
      assert.ok(real>=30000 && real<=80000,entry.id)
      const box=new Box3().setFromObject(scene,true)
      assert.ok(Math.abs(Math.max(...box.getSize(new Vector3()).toArray())-1)<.0001,entry.id)
      assert.ok(Math.abs(box.min.y)<.0001,entry.id)
      const meshes=original.map(([o,base])=>{
        const g=o.geometry
        g.addEventListener('dispose',()=>disposed++)
        o.material.addEventListener('dispose',()=>disposed++)
        assert.ok(o.castShadow && o.receiveShadow)
        for(const attr of Object.values(g.attributes)){
          assert.equal(attr.count,g.attributes.position.count)
          assert.ok(attr.array.every(Number.isFinite))
        }
        if(o.material.map) assert.ok(g.attributes.uv)
        assert.equal(g.morphAttributes.position?.length,base.morphAttributes.position?.length)
        for(const attr of g.morphAttributes.position || []){
          assert.equal(attr.count,g.attributes.position.count)
          assert.ok(attr.array.every(Number.isFinite))
        }
        return g
      })
      const eye=original.find(([o])=>o.material.name==='olho')[0]
      assert.ok(eye.material.vertexColors && eye.geometry.attributes.color)
      model.update(.4)
      const animated=new Box3().setFromObject(scene,true)
      assert.ok(!animated.equals(box),entry.id)
      assert.equal(detail(scene,true),count*16)
      assert.equal(detail(scene,'real'),real)
      original.forEach(([o],index)=>assert.equal(o.geometry,meshes[index]))
      assert.deepEqual(new Box3().setFromObject(scene,true),animated)
      assert.equal(detail(scene,false),count)
      for(const [o,g,m] of original){
        assert.equal(o.geometry,g)
        assert.equal(o.material,m)
        assert.equal(o.castShadow,false)
      }
    } finally {
      model.dispose()
    }
    assert.equal(disposed,original.length*2)
  }
})
import {comparison, person} from '../runtime/scale.js'
import {habitats, habitatFor, landscape} from '../runtime/habitat.js'

test('cenários, seleção automática e retorno ao estúdio', async t => {
  const entries = await catalog(base, readJSON)
  assert.ok(entries.every(e=>habitats[habitatFor(e.id)]))
  t.diagnostic(entries.filter(e=>habitatFor(e.id)).length+' habitats automáticos')
  assert.equal(habitatFor('onca_pintada'),'pantanal')
  assert.equal(habitatFor('desconhecido'),'')
  for (const key of Object.keys(habitats)) {
    assert.ok(entries.some(e=>habitatFor(e.id)===key))
    const group=landscape(key)
    assert.ok(group.children.length>=3)
    for (const mesh of group.children) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    group.userData.release()
  }
})

test('malha detalhada, animação, retorno ao modelo base e escala humana', async t => {
  const entries=await catalog(base, readJSON)
  assert.ok(entries.filter(e=>e.action).length===entries.length)
  const human=person()
  const bounds=new Box3().setFromObject(human,true)
  assert.ok(Math.abs(bounds.max.y-1.75)<1e-6 && Math.abs(bounds.min.y)<1e-6)
  for (const e of entries) {
    const model=await animal(e,false,loadLocal)
    try {
      const baseCount=detail(model.scene,false)
      assert.equal(detail(model.scene,true),baseCount*16,e.key)
      const camera=comparison(model.scene,human,e.tamanho_real_m,1.3)
      assert.ok(camera.isOrthographicCamera)
      const animalBounds=new Box3().setFromObject(model.scene,true)
      const extent=Math.max(...animalBounds.getSize(new Vector3()).toArray())
      assert.ok(Math.abs(extent/e.tamanho_real_m-1)<.0001,e.key)
      assert.ok(animalBounds.max.z<human.position.z-.28,e.key)
      model.update(.42)
      model.scene.traverse(o=>{
        if (!o.isMesh) return
        assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite),e.key)
        assert.equal(o.morphTargetInfluences?.length||0,o.geometry.morphAttributes.position?.length||0)
      })
      assert.equal(detail(model.scene,false),baseCount)
    } finally {
      model.dispose()
    }
  }
  t.diagnostic(entries.length+' variantes e comparações')
})



test('garajau-real mantém cabeça rígida e pés no chão ao observar',async ()=>{
  const entry=(await catalog(base,readJSON)).find(e=>e.id==='garajau_real')
  assert.equal(habitatFor(entry.id),'costa')
  const model=await animal(entry,false,loadLocal)
  try {
    detail(model.scene,true)
    const head=model.scene.getObjectByName('rig_cabeca')
    const feet=model.scene.getObjectByName('rig_corpo').children.find(o=>o.material.name==='preto')
    const beak=head.children.find(o=>o.material.name==='laranja_vivo')
    const eye=head.children.find(o=>o.material.name==='olho')
    function sample(mesh) {
      return mesh.getVertexPosition(0,new Vector3()).applyMatrix4(mesh.matrixWorld)
    }
    model.scene.updateMatrixWorld(true)
    const start=sample(beak), separation=start.distanceTo(sample(eye)), toe=sample(feet)
    let displacement=0
    for(let i=0;i<64;i++){
      model.update(3.1/64)
      model.scene.updateMatrixWorld(true)
      displacement=Math.max(displacement,start.distanceTo(sample(beak)))
      assert.ok(Math.abs(separation-sample(beak).distanceTo(sample(eye)))<1e-6)
      assert.ok(toe.distanceTo(sample(feet))<1e-6)
      assert.ok(Math.abs(new Box3().setFromObject(feet,true).min.y)<1e-5)
    }
    assert.ok(displacement>.015)
  } finally {model.dispose()}
})

test('comparador gira em torno da referência sem mudar a escala', async () => {
  const {OrbitControls}=await import('three/addons/controls/OrbitControls.js')
  const entry=(await catalog(base,readJSON)).find(e=>e.id==='garajau_real')
  const model=await animal(entry,false,loadLocal)
  const human=person()
  const camera=comparison(model.scene,human,entry.tamanho_real_m,1.6)
  const orbit=new OrbitControls(camera)
  orbit.target.copy(camera.position)
  orbit.target.x+=60
  const start=camera.position.clone()
  orbit.autoRotate=true
  for (let i=0;i<60;i++) orbit.update(1/60)
  assert.ok(start.distanceTo(camera.position)>1)
  assert.ok(Math.abs(camera.position.distanceTo(orbit.target)-60)<1e-6)
  assert.equal(camera.zoom,1)
  assert.equal(model.scene.scale.x,entry.tamanho_real_m)
  model.dispose()
})
import {biomes, references} from '../runtime/biomes.js'

test('cada cenário tem registro SALVE ou referência complementar', async () => {
  const entries = await catalog(base, readJSON)
  const ids = entries.map(e=>e.id).sort()
  assert.deepEqual([...Object.keys(biomes), ...Object.keys(references)].sort(), ids)
  for (const [id, [scene, url]] of Object.entries(references)) {
    assert.equal(habitatFor(id), scene, id)
    assert.equal(new URL(url).protocol, 'https:', id)
  }
  assert.equal(habitatFor('cuica'), 'mata')
  assert.equal(habitatFor('caramujo_contortuplicata'), 'costa')
})

test('insetos articulados mantêm as patas no chão e movem as asas', async () => {
  const entries = await catalog(base, readJSON)
  const insects = entries.filter(e=>e.categoria==='invertebrados' && e.action==='Bater asas')
  assert.ok(insects.length)
  for (const entry of insects) {
    const model = await animal(entry, false, loadLocal)
    try {
      const body = model.scene.getObjectByName('rig_corpo')
      assert.ok(body, entry.key)
      const wings = model.scene.children.filter(o=>o!==body)
      assert.equal(wings.length, entry.id.startsWith('libelula_') ? 4 : 2)
      const start = wings.map(o=>o.quaternion.clone())
      model.update(.42)
      for (let i=0;i<32;i++) {
        if (!i) assert.ok(wings.every((o,j)=>o.quaternion.angleTo(start[j])>.2),entry.key)
        const bounds = new Box3().setFromObject(model.scene,true)
        assert.ok(Math.abs(bounds.min.y)<.0001,entry.key+' '+bounds.min.y)
        model.update(.84/32)
      }
    } finally {
      model.dispose()
    }
  }
})

test('categorias do Livro Vermelho coincidem nos dados e catálogo', async () => {
  const entries = await catalog(base, readJSON)
  const species = await readJSON(new URL('dados/especies.json', base))
  const byName = new Map(species.map(item=>[item.especie,item.categoria]))
  assert.equal(byName.size,species.length)
  assert.equal(entries.length,species.length)
  const revised = {
    arapacu_beija_flor:'LC', libelula_ancilla:'LC', libelula_lucia:'DD',
    libelula_machadoi:'LC', libelula_nehalennia:'DD', libelula_rosea:'LC',
    prea:'LC', rato_tomentosus:'DD', jararaca_pintada:'LC', jararacucu:'LC'
  }
  for (const entry of entries) {
    assert.equal(byName.get(entry.especie),entry.ameaca,entry.key)
    byName.delete(entry.especie)
    if (Object.hasOwn(revised,entry.id)) {
      assert.equal(entry.ameaca,revised[entry.id],entry.key)
      delete revised[entry.id]
    } else assert.ok(['CR','EN','VU'].includes(entry.ameaca),entry.key)
  }
  assert.deepEqual(revised,{})
})
test('vegetação libera a câmera em uma volta completa nos nove ambientes',()=>{
  for(const id of Object.keys(habitats)){
    const group=landscape(id)
    for(let step=0;step<36;step++){
      const angle=step*Math.PI/18
      const x=Math.sin(angle),z=Math.cos(angle)
      group.userData.clearView(new Vector3(x*3,.25,z*3))
      for(const mesh of group.children.slice(1)){
        assert.ok(mesh.count>0)
        const a=mesh.instanceMatrix.array
        for(let i=0;i<mesh.count;i++){
          const px=a[i*16+12],pz=a[i*16+14]
          assert.ok(px*x+pz*z<=.0001 || Math.abs(px*z-pz*x)>1.4,id)
        }
      }
    }
    group.userData.release()
  }
})

test('felinos e canídeos flexionam o tronco durante a caminhada',async()=>{
  const entries=await catalog(base,readJSON)
  for(const entry of entries.filter(e=>e.categoria==='mamiferos' && /^(gato_|cachorro_|lobo_|raposa_|onca_parda)/.test(e.id))){
    const model=await animal(entry,false,loadLocal)
    try{
      const body=model.scene.getObjectByName('rig_corpo')
      for(const high of [false,true,'real']){
        detail(model.scene,high)
        model.update(.3)
        const before=[]
        body.traverse(o=>{if(o.isMesh) before.push([o,o.getVertexPosition(0,new Vector3())])})
        model.update(.28)
        assert.ok(before.some(([o,p])=>o.getVertexPosition(0,new Vector3()).distanceTo(p)>.002),entry.key)
      }
    }finally{model.dispose()}
  }
})

test('semente reproduz os cenários e densidade preserva os primeiros grupos',()=>{
  for(const id of Object.keys(habitats)){
    const bare=landscape(id,{density:0})
    assert.ok(bare.getObjectByName('stone'))
    assert.equal(bare.getObjectByName('blade'),undefined)
    bare.userData.release()
    const sparse=landscape(id,{seed:811,density:50})
    const repeated=landscape(id,{seed:811,density:50})
    const dense=landscape(id,{seed:811,density:150})
    const other=landscape(id,{seed:812,density:50})
    try{
      for(const mesh of sparse.children){
        const same=repeated.getObjectByName(mesh.name)
        const more=dense.getObjectByName(mesh.name)
        for(const attr of ['instanceMatrix','instanceColor']){
          const original=mesh[attr].array
          assert.deepEqual(same[attr].array,original,id)
          assert.deepEqual(more[attr].array.subarray(0,original.length),original,id)
        }
      }
      assert.ok(dense.getObjectByName('blade').count>sparse.getObjectByName('blade').count)
      assert.notDeepEqual(other.getObjectByName('blade').instanceMatrix.array,sparse.getObjectByName('blade').instanceMatrix.array)
      assert.ok(dense.children.length<=4)
    }finally{
      for(const group of [sparse,repeated,dense,other]) group.userData.release()
    }
  }
})

test('vento e correnteza preservam o chão e voltam à pose inicial',()=>{
  for(const id of Object.keys(habitats)){
    const group=landscape(id)
    const camera=new Vector3(-2,1,0)
    const {clearView,release}=group.userData
    try{
      clearView(camera)
      const ground=group.getObjectByName('ground')
      const grass=group.getObjectByName('blade')
      const before=grass.instanceMatrix.array.slice()
      const floor=ground.instanceMatrix.array.slice()
      clearView(camera,1,1)
      for(const mesh of group.children) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite),id)
      assert.notDeepEqual(grass.instanceMatrix.array,before,id)
      assert.deepEqual(ground.instanceMatrix.array,floor,id)
      clearView(camera,2,0)
      assert.deepEqual(grass.instanceMatrix.array,before,id)
    }finally{release()}
  }
})

import {profileFor} from '../runtime/profiles.js'
import {flora,grove,plantURL} from '../runtime/flora.js'
import {mix,trackURL} from '../runtime/soundscape.js'
import {flightHeight,glide} from '../runtime/flight.js'
import {environment} from '../runtime/water.js'

test('flora local, semente e descarte durante uma troca rápida de cenário',async()=>{
  const ids=new Set(Object.values(flora).flatMap(Object.keys))
  assert.equal(ids.size,27)
  async function plant(id){
    const {scene}=await loadLocal(plantURL(id))
    const [mesh]=scene.children
    assert.ok(mesh.isMesh && mesh.geometry.attributes.color,id)
    const box=new Box3().setFromObject(mesh,true)
    return {mesh,base:box.min.y,height:box.max.y-box.min.y}
  }
  for(const type of Object.keys(flora)){
    const plants=grove(type,172,100,.02,plant)
    await plants.ready
    assert.equal(plants.group.children.length,Object.keys(flora[type]).length)
    for(let i=0;i<24;i++){
      const camera=new Vector3(Math.sin(i),.4,Math.cos(i))
      plants.update(camera,i,.65)
      for(const mesh of plants.group.children){
        const a=mesh.instanceMatrix.array
        assert.ok(a.every(Number.isFinite))
        for(let j=0;j<mesh.count;j++){
          const x=a[j*16+12],z=a[j*16+14]
          assert.ok(x*camera.x+z*camera.z<0 || Math.abs(x*camera.z-z*camera.x)>1.65)
        }
      }
    }
    plants.release()
    assert.equal(plants.group.children.length,0)
  }
  const old=grove('mata',172,100,0,plant)
  old.release()
  await old.ready
  assert.equal(old.group.children.length,0)
})

test('impactos de chuva nas margens e iluminação submersa sem gotas no fundo',async()=>{
  for(const type of Object.keys(habitats)){
    const scene=environment(type,{seed:1024,density:0})
    const camera=new Vector3(-1,.2,.44)
    await scene.ready
    scene.update(camera,.63,.27,0)
    const lines=scene.group.getObjectByName(scene.below?'particulas':'chuva')
    assert.equal(lines.visible,scene.below)
    if(scene.below){
      assert.ok(scene.group.getObjectByName('superficie-submersa'))
      assert.ok(scene.group.getObjectByName('luz-no-fundo'))
      assert.equal(scene.group.getObjectByName('chuva'),undefined)
    }
    scene.update(camera,.75,.27,1)
    const g=lines.geometry, pos=g.attributes.position
    assert.ok(g.drawRange.count>0 && g.drawRange.count<=pos.count)
    assert.ok(pos.array.every(Number.isFinite))
    if(type==='pantanal'||type==='costa'){
      assert.ok(scene.group.getObjectByName('espelho'))
      let rings=0
      for(let i=0;i<g.drawRange.count;i+=2){
        if(Math.abs(pos.getY(i)-.021)<1e-5 && pos.getY(i)===pos.getY(i+1)) rings++
      }
      assert.ok(rings>0)
    }
    const freeze=pos.array.slice()
    scene.update(camera,.75,.27,1)
    assert.deepEqual(freeze,pos.array)
    scene.release()
    assert.equal(scene.group.children.length,0)
  }
})

test('som varia por habitat, luz, vento, vegetação, correnteza e intensidade da chuva',async()=>{
  const settings={type:'mata',wind:.5,density:1,day:.85}
  const dry=mix(settings), mist=mix({...settings,rain:.13}), normal=mix({...settings,rain:.55}), storm=mix({...settings,rain:1})
  assert.equal(dry.gotas+dry.garoa+dry.chuva+dry.temporal,0)
  assert.ok(mist.garoa>mist.chuva && normal.chuva>normal.garoa && storm.temporal>storm.chuva)
  assert.ok(storm.grave>0 && storm['mata-dia']<dry['mata-dia'])
  assert.ok(mix({...settings,day:0}).noite>dry.noite)
  assert.equal(mix({...settings,density:0}).folhas,0)
  assert.ok(mix({...settings,wind:1})['vento-forte']>dry['vento-forte'])
  assert.ok(mix({type:'rio',wind:1}).agua>mix({type:'rio',wind:0}).agua)
  assert.equal(mix({type:'mar',rain:1}).gotas,0)
  const mixes=Object.keys(habitats).map(type=>mix({...settings,type}))
  assert.equal(new Set(mixes.map(m=>JSON.stringify(m))).size,9)
  for(const name of new Set(mixes.flatMap(m=>Object.keys(m)))){
    if(['ondas','fundo','bolhas','gotas','grave'].includes(name)) continue
    const bytes=await readFile(trackURL(name))
    assert.equal(bytes.subarray(0,4).toString(),'OggS',name)
  }
})

test('aves em voo mantêm as asas acima do mar sem deslocar aves pousadas ou insetos',async()=>{
  const entries=await catalog(base,readJSON)
  const flyers=entries.filter(e=>flightHeight(e,habitatFor(e.id))>0)
  assert.ok(flyers.some(e=>e.id==='albatroz_real'))
  assert.deepEqual(flyers,entries.filter(e=>e.categoria==='aves' && e.action==='Bater asas'))
  for(const entry of flyers){
    const type=habitatFor(entry.id)
    assert.equal(flightHeight(entry,type,true),0)
    const height=flightHeight(entry,type)
    const model=await animal(entry,false,loadLocal)
    try{
      for(let i=0;i<48;i++){
        model.update(.25,true)
        glide(model.scene,height,i*.25)
        const box=new Box3().setFromObject(model.scene,true)
        assert.ok(box.min.y>1.8 && box.max.y<height+.5,entry.key)
      }
    }finally{model.dispose()}
  }
})

test('horizonte acompanha a câmera de voo acima da água, sem efeitos submersos',async()=>{
  for(const type of ['costa','mar','rio']){
    const scene=environment(type,{seed:172,density:100,flight:2.4})
    await scene.ready
    assert.equal(scene.below,false)
    const horizon=scene.group.getObjectByName('horizonte')
    const camera=new Vector3(.3,2.6,-1)
    scene.update(camera,4,.32,.6,2)
    assert.deepEqual(horizon.position,camera)
    assert.equal(horizon.material.uniforms.travel.value,2)
    assert.equal(horizon.material.uniforms.storm.value,.6)
    assert.equal(scene.group.getObjectByName('superficie-submersa'),undefined)
    assert.equal(scene.group.getObjectByName('solo-molhado'),undefined)
    assert.ok(scene.group.getObjectByName('chuva').visible)
    scene.release()
    assert.equal(scene.group.children.length,0)
  }
})
