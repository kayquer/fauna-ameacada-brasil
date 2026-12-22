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
  for (const entry of walkers) {
    const model = await animal(entry, false, loadLocal)
    try {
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
      for(const high of [false,true]){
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
