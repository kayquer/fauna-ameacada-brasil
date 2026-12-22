import {biomes, references} from '../runtime/biomes.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { animal, catalog } from '../runtime/fauna.js'

import {detail} from '../runtime/detail.js'
import {habitatFor, habitats, landscape} from '../runtime/habitat.js'
import {person, comparison} from '../runtime/scale.js'

const $ = s => document.querySelector(s)
const stage = $('#stage')
const params=new URLSearchParams(location.search)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const defaults={seed:172,density:100,wind:reduced?0:35,day:85,rain:0}
function applyOptions(values){
  for(const [name,fallback] of Object.entries(defaults)){
    const input=$('#'+name)
    const value=String(values[name]??fallback)
    input.value=value
    if(!input.value || !input.validity.valid || input.value!==value) input.value=fallback
  }
}
applyOptions(Object.fromEntries(params))
const scene = new T.Scene()
import {software} from '../runtime/canvas.js'
function createRenderer(){
  if (!new URLSearchParams(location.search).has('cpu')) {
    try { return new T.WebGLRenderer({antialias:true,alpha:true}) }
    catch (error) {console.warn('WebGL indisponível',error)}
  }
  return software(document.createElement('canvas'))
}
const renderer=createRenderer()
renderer.setPixelRatio(Math.min(2, devicePixelRatio))
stage.append(renderer.domElement)
const camera = new T.PerspectiveCamera(32, 1, .01, 40)
const controls = new OrbitControls(camera, renderer.domElement)
controls.enablePan = false
controls.maxPolarAngle = Math.PI * .495
controls.minDistance = .45
controls.maxDistance = 6
controls.autoRotateSpeed = 1.5
const light = new T.DirectionalLight(0xfff4d9, 2.15)
light.position.set(-3, 5, -3)
const skyLight=new T.HemisphereLight(0xffffff,0xdfdecd,1.9)
scene.add(light,skyLight)
function lighting(){
  const daylight=Number($('#day').value)/85
  light.intensity=2.15*daylight
  skyLight.intensity=.55+1.35*daylight
  renderer.domElement.style.filter='brightness(' + (.55+.45*daylight) + ')'
}
function weather(){
  lighting()
  stage.style.setProperty('--rain',Number($('#rain').value)/150)
}
weather()
$('#day').oninput=lighting
$('#rain').oninput=weather
const ambience=new Audio()
ambience.loop=true
ambience.volume=.38
$('#sound').onclick=async()=>{
  if(ambience.paused){
    ambience.src='./playground/ambiente.wav'
    await ambience.play()
  }else ambience.pause()
  $('#sound').setAttribute('aria-pressed',!ambience.paused)
}
const grid = new T.GridHelper(10,60,0x829481,0x829481)
grid.material.transparent = true
grid.material.opacity = .14
scene.add(grid)
scene.fog = new T.Fog(0xe6ece0,2.5,5)
const shade = document.createElement('canvas')
shade.width = shade.height = 128
const ctx = shade.getContext('2d')
const glow = ctx.createRadialGradient(64,64,0,64,64,64)
glow.addColorStop(0,'#173c2d55')
glow.addColorStop(1,'#173c2d00')
ctx.fillStyle = glow
ctx.fillRect(0,0,128,128)
const shadow = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
shadow.rotation.x = -Math.PI/2
shadow.position.y = .001
scene.add(shadow)

const reference = person()
scene.add(reference)
reference.visible=false
let entryShown, terrain, parallel, detailed=params.get('mesh')!=='low', comparing=false
let landscapeTime=0
const studioFog=scene.fog
for (const [key,[label]] of Object.entries(habitats)) $('#habitat').add(new Option(label,key))
if(params.has('habitat') && [...$('#habitat').options].some(o=>o.value===params.get('habitat')))
  $('#habitat').value=params.get('habitat')

function quality(value) {
  $('#notice').hidden=true
  detailed=value
  $('#low').setAttribute('aria-pressed',!value)
  $('#high').setAttribute('aria-pressed',value)
  if (!active) return
  const count=detail(active.scene,value)
  $('#tris').textContent=count.toLocaleString('pt-BR')+' triângulos'
}
function arrange(preserveView=false) {
  if (!active) return
  $('#notice').hidden=true
  if (terrain) {
    scene.remove(terrain)
    terrain.userData.release()
    terrain=null
  }
  const choice=$('#habitat').value
  const automatic=choice==='auto'
  const type=automatic ? habitatFor(entryShown.id) : choice
  $('#vegetation').disabled=!type || comparing
  $('#wind').disabled=$('#density').value==='0'
  $('#flow').textContent=['mar','rio'].includes(type)?'Correnteza':'Vento'
  grid.visible=!type && !comparing
  shadow.visible=!comparing
  reference.visible=comparing
  $('#habitat').disabled=comparing
  $('#compare').setAttribute('aria-pressed',comparing)
  controls.object=camera
  controls.maxDistance=6
  scene.background=null
  scene.fog=comparing ? null : studioFog
  active.scene.position.set(0,0,0)
  active.scene.scale.setScalar(1)
  let caption=automatic ? 'Estúdio · habitat sem registro' : 'Estúdio'
  if (comparing) {
    caption='Maior dimensão do conjunto · pessoa de 1,75 m'
  } else if (type) {
    terrain=landscape(type,{seed:Number($('#seed').value),density:Number($('#density').value)})
    scene.add(terrain)
    const sky=terrain.userData.sky
    scene.background=new T.Color(sky)
    scene.fog=new T.Fog(sky,2.3,7.3)
    active.scene.position.y=entryShown.id.startsWith('egla_') ? 0 : terrain.userData.lift
    caption=habitats[type][0]+(automatic ? (biomes[entryShown.id]?.includes(type) ? ' · SALVE' : ' · cenário ilustrativo') : ' · cenário manual')
  }
  $('#context').textContent=caption
  if(!preserveView) reset()
}
$('#compare').onclick=()=>{ comparing=!comparing; arrange() }
$('#habitat').onchange=()=>arrange()
function validSeed(){
  const input=$('#seed')
  if(!input.value || !input.validity.valid) input.value=defaults.seed
  return input.value
}
$('#seed').onchange=()=>{validSeed();arrange(true)}
$('#density').onchange=()=>arrange(true)
$('#shuffle').onclick=()=>{
  $('#seed').value=1+(Number(validSeed())+Math.floor(Math.random()*999998))%999999
  arrange(true)
}
$('#defaults').onclick=()=>{
  applyOptions(defaults)
  weather()
  arrange(!comparing)
}
$('#share').onclick=async()=>{
  const url=new URL(location.href)
  url.search=''
  validSeed()
  for(const name of Object.keys(defaults)) url.searchParams.set(name,$('#'+name).value)
  url.searchParams.set('habitat',$('#habitat').value)
  if(!detailed) url.searchParams.set('mesh','low')
  const notice=$('#notice')
  try {
    await navigator.clipboard.writeText(url.href)
    notice.textContent='Link do cenário copiado'
  } catch {
    notice.textContent=url.href
  }
  notice.hidden=false
}
$('#settings').oninput=()=>$('#notice').hidden=true
$('#low').onclick=()=>quality(false)
$('#high').onclick=()=>quality(true)
let active, selected, paused = false, generation = 0
function reset() {
  if (!active) return
  if (comparing) {
    parallel=comparison(active.scene,reference,entryShown.tamanho_real_m,camera.aspect)
    controls.object=parallel
    controls.maxDistance=120
    controls.minZoom=.2
    controls.maxZoom=60
    controls.target.copy(parallel.position)
    controls.target.x+=60
    controls.update()
    return
  }
  const size = new T.Box3().setFromObject(active.scene,true).getSize(new T.Vector3())
  const distance = Math.max(1.85, size.y*3.1, 2.25/camera.aspect)
  controls.target.set(0,size.y*.54+active.scene.position.y,0)
  camera.position.copy(controls.target).addScaledVector(new T.Vector3(-1,entryShown.id.startsWith('egla_') ? 1.05 : entryShown.categoria==='aves' ? .18 : .32,-.53).normalize(),distance)
  shadow.scale.set(Math.max(.35,size.x*1.6),Math.max(.4,size.z*1.35),1)
  controls.update()
}
new ResizeObserver(() => {
  renderer.setSize(stage.clientWidth, stage.clientHeight)
  camera.aspect = stage.clientWidth/stage.clientHeight
  camera.updateProjectionMatrix()
  reset()
}).observe(stage)
$('#reset').onclick = reset
$('#spin').onclick = () => $('#spin').setAttribute('aria-pressed',controls.autoRotate = !controls.autoRotate)
function pause(value) {
  paused = value
  $('#pause').textContent = paused ? 'Reproduzir' : 'Pausar'
}
$('#pause').onclick = () => pause(!paused)
$('#clip').onchange = () => { active.play($('#clip').value); pause(false) }
let last = performance.now()
renderer.setAnimationLoop(now => {
  const dt = Math.min(.08, (now-last)/1000)
  last = now
  if (!paused) active?.update(dt*Number($('#speed').value), $('#clip').value==='Automático')
  controls.update(dt)
  if(terrain){
    if(!paused) landscapeTime+=dt
    terrain.userData.clearView(camera.position,landscapeTime,Number($('#wind').value)/100)
    // O animal deve continuar legível mesmo quando a câmera se afasta.
    scene.fog.near=camera.position.distanceTo(controls.target)+.35
    scene.fog.far=scene.fog.near+4.6
  }
  renderer.render(scene,comparing && parallel ? parallel : camera)
})

const groups = {mamiferos:'Mamíferos',aves:'Aves',repteis:'Répteis',anfibios:'Anfíbios',peixes:'Peixes',invertebrados:'Invertebrados'}
const risk = {CR:'Criticamente em perigo', EN:'Em perigo', VU:'Vulnerável', LC:'Menos preocupante', DD:'Dados insuficientes'}
for (const [key,label] of Object.entries(groups)) $('#group').add(new Option(label,key))
async function show(entry) {
  const id = ++generation
  $('output').hidden = false
  $('output').textContent = 'Carregando…'
  try {
    const model = await animal(entry)
    if (id !== generation) return model.dispose()
    if (active) { scene.remove(active.scene); active.dispose() }
    active = model
    selected = entry.key
    scene.add(model.scene)
    entryShown=entry
    quality(detailed)
    arrange()
    $('h1').textContent = entry.nome
    $('#species').textContent = entry.especie
    $('#family').textContent = groups[entry.categoria]
    $('#status').textContent = risk[entry.ameaca]+' ('+entry.ameaca+')'
    $('#desc').textContent = entry.descricao
    if (entry.id==='arapacu_beija_flor')
      $('#desc').textContent += ' A subespécie nominal C. t. trochilirostris foi avaliada separadamente como EN em 2018.'
    const records=biomes[entry.id]
    $('#records').textContent=records ? 'SALVE · '+records.map(id=>id==='mar'?'Sistema Costeiro-Marinho':id==='amazonia'?'Amazônia':habitats[id][0]).join(', ') : 'Cenário ilustrativo · ' + habitats[habitatFor(entry.id)][0]
    const source = references[entry.id]?.[1]
    $('#source').hidden = !source
    if (source) $('#source').href = source
    else $('#source').removeAttribute('href')
    $('#ref').href = entry.inaturalist
    $('#size').textContent = entry.tamanho_real_m.toLocaleString('pt-BR',{maximumFractionDigits:5})+' m'
    $('#download').href = entry.url
    $('#static').href = new URL('./models/'+entry.key+'.glb',location.href)
    $('#stage').dataset.habitat=habitatFor(entry.id)
    $('#player').hidden = !model.clips.length
    $('#clip').replaceChildren(...[...model.clips,'Automático'].map(n=>new Option(n,n)))
    $('#clip').value = entry.action || 'Automático'
    pause(false)
    $('output').hidden = true
    history.replaceState(null,'','#'+selected)
    for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-current',b.dataset.key===selected)
  } catch (error) {
    if (id===generation) $('output').textContent = 'Falha ao abrir o modelo.'
    console.error(error)
  }
}
const clean = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('-',' ')
const data = await catalog()
for (const name of [...new Set(data.map(e=>e.action))].sort()) $('#movement').add(new Option(name,name))
function filter() {
  const matches = data.filter(e =>
    (!$('#movement').value || e.action===$('#movement').value) &&
    (!$('#group').value || $('#group').value===e.categoria) &&
    (!$('#risk').value || ($('#risk').value==='threatened'
      ? ['CR','EN','VU'].includes(e.ameaca) : $('#risk').value===e.ameaca)) &&
    clean([e.nome,e.especie,e.nome_en].join(' ')).includes(clean($('#search').value.trim())))
  $('#count').textContent = matches.length
  $('nav').replaceChildren(...matches.map(e=>{
    const b = document.createElement('button')
    b.dataset.key = e.key
    b.setAttribute('aria-current',e.key===selected)
    const img = new Image()
    img.loading = 'lazy'
    img.alt = ''
    img.src = e.preview
    const name = document.createElement('b')
    name.textContent = e.nome
    const latin = document.createElement('i')
    latin.textContent = e.especie
    name.append(latin)
    b.append(img,name)
    if (e.action) {
      const badge = document.createElement('em')
      badge.textContent = '▶'
      badge.title = 'Com animação'
      b.append(badge)
    }
    b.onclick = () => { show(e); if (innerWidth<=850) scrollTo(0,0) }
    return b
  }))
  if (!matches.length) $('nav').textContent = 'Nenhuma espécie encontrada.'
  $('nav').scrollTop = 0
}
$('aside').oninput = filter
for(const [selector,step] of [['#previous',-1],['#next',1]]){
  $(selector).onclick=()=>{
    const cards=[...document.querySelectorAll('nav button')]
    if(!cards.length) return
    const current=cards.findIndex(b=>b.dataset.key===selected)
    const button=cards[current<0?0:(current+step+cards.length)%cards.length]
    button.click()
    if(innerWidth>850) button.scrollIntoView({block:'nearest'})
  }
}
$('#collection').onclick=()=>{
  if(innerWidth<=850){
    $('#collection').setAttribute('aria-expanded',true)
    $('aside').hidden=false
    $('aside').scrollIntoView()
    return
  }
  const hide=$('aside').hidden=!$('aside').hidden
  $('#collection').setAttribute('aria-expanded',!hide)
  $('main').classList.toggle('wide',hide)

}
$('#closeSettings').onclick=()=>{
  $('#environment').click()
  $('#environment').focus()
}
window.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !$('#settings').hidden) $('#closeSettings').click()
})
$('#environment').onclick=()=>{
  $('#notice').hidden=true
  $('#settings').hidden=!$('#settings').hidden
  $('#environment').setAttribute('aria-expanded',!$('#settings').hidden)
  if(!$('#settings').hidden) $('#closeSettings').focus({preventScroll:true})
}
window.addEventListener('hashchange',()=>{
  const entry=data.find(e=>e.key===location.hash.slice(1))
  if(entry && entry.key!==selected) show(entry)
})
filter()
await show(data.find(e=>e.key===location.hash.slice(1)) || data.find(e=>e.id==='egla_spinipalma'))
