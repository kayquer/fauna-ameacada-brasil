import * as T from 'three'
import {releaseDetail} from './detail.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

async function readJSON(url) {
  const res = await fetch(url)
  if (!res.ok) throw Error(url.href)
  return res.json()
}

export async function catalog(base = new URL('../', import.meta.url), read = readJSON) {
  const [models, clips] = await Promise.all([read(new URL('models/catalogo.json', base)), read(new URL('animated/index.json', base))])
  return Object.entries(models).map(([key, data]) => ({
    ...data, key, action: clips[key],
    url: new URL((clips[key] ? 'animated/' : 'models/') + key + '.glb', base).href,
    preview: new URL('previews/' + key + '.jpg', base).href
  })).sort((a,b) => Number(!!b.action)-Number(!!a.action) || a.nome.localeCompare(b.nome,'pt'))
}

export async function animal(entry, realSize = false, load = url => new GLTFLoader().loadAsync(url)) {
  const { scene, animations } = await load(entry.url)
  scene.userData.entry = entry
  const mixer = new T.AnimationMixer(scene)
  const actions = new Map(animations.map(c => [c.name, mixer.clipAction(c)]))
  if (realSize) scene.scale.setScalar(entry.tamanho_real_m)
  let current, elapsed = 0
  function play(name) {
    const next = actions.get(name)
    if (!next || current === next) return
    current?.fadeOut(.25)
    next.reset().fadeIn(.25).play()
    current = next
  }
  play(entry.action)
  return {
    scene, play, clips: [...actions.keys()],
    update(dt, auto = false) {
      if (!current || !scene.visible) return
      elapsed += dt
      if (auto) play(elapsed % 12 < 7 ? entry.action : 'Repouso')
      mixer.update(dt)
    },
    dispose() {
      releaseDetail(scene)
      mixer.stopAllAction()
      mixer.uncacheRoot(scene)
      scene.traverse(o => {
        o.geometry?.dispose()
        if (o.material) for (const m of [].concat(o.material)) m.dispose()
      })
    }
  }
}
