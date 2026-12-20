import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3, AnimationMixer} from 'three'

const index = JSON.parse(await readFile('animated/index.json'))
async function load(file) {
  const bytes = await readFile(file)
  return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
}
function vertices(scene) {
  scene.updateMatrixWorld()
  const points = []
  scene.traverse(o => {
    if (!o.isMesh) return
    const g = o.geometry
    for (let i=0;i<g.index.count;i++)
      points.push(o.getVertexPosition(g.index.getX(i),new Vector3()).applyMatrix4(o.matrixWorld))
  })
  return points
}
for (const [key,name] of Object.entries(index)) test(key, async () => {
  const original = vertices((await load('models/'+key+'.glb')).scene)
  const {scene,animations} = await load('animated/'+key+'.glb')
  const rest = vertices(scene)
  assert.equal(original.length,rest.length)
  for (const p of rest) assert.ok(original.some(q => p.distanceToSquared(q)<1e-10),p.toArray().join(','))
  assert.deepEqual(animations.map(c=>c.name),['Repouso',name])
  for (const clip of animations) {
    for (const t of clip.tracks) {
      assert.deepEqual(t.values.slice(0,t.getValueSize()),t.values.slice(-t.getValueSize()))
      assert.ok(t.values.every(Number.isFinite))
    }
    const mixer = new AnimationMixer(scene)
    mixer.clipAction(clip).play()
    const point = new Vector3()
    let moved = false
    for (let frame=1; frame<=32; frame++) {
      mixer.update(clip.duration/32)
      scene.updateMatrixWorld(true)
      let minY = Infinity
      scene.traverse(mesh => {
        if (!mesh.isMesh) return
        for (let i=0; i<mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld)
          if (!Number.isFinite(point.lengthSq())) assert.fail(key+' '+clip.name+' quadro '+frame)
          minY = Math.min(minY,point.y)
        }
      })
      if (name==='Caminhar' || name==='Observar')
        assert.ok(Math.abs(minY)<.001,key+' '+clip.name+' quadro '+frame+' base '+minY)
      if (frame%8===0 && !moved)
        moved = vertices(scene).some((p,i)=>p.distanceTo(rest[i])>.001)
    }
    assert.ok(moved,clip.name)
    mixer.stopAllAction()
  }
})
