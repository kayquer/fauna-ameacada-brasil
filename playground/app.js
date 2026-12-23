import {soundscape} from '../runtime/soundscape.js'
import {biomes, references} from '../runtime/biomes.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { animal, catalog } from '../runtime/fauna.js'

import {flyingBird,flightHeight,glide,overWater} from '../runtime/flight.js'
import {environment} from '../runtime/water.js'
import {canReal} from '../runtime/anatomy.js'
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
const rim=new T.DirectionalLight(0xc4e3ff,0)
rim.position.set(2,3,4)
scene.add(light,skyLight,rim)
let isReal=false
Object.assign(light.shadow.camera,{left:-1.15,right:1.15,top:1.15,bottom:-1.15,near:.1,far:12})
light.shadow.camera.updateProjectionMatrix()
light.shadow.mapSize.set(1024,1024)
light.shadow.normalBias=.002
light.shadow.bias=-.00012
if(renderer.shadowMap) renderer.shadowMap.type=T.PCFShadowMap
function lighting(){
  const daylight=Number($('#day').value)/85
  light.intensity=2.15*daylight
  skyLight.intensity=.55+(isReal ? 1.05 : 1.35)*daylight
  rim.intensity=isReal ? 1.22*daylight : 0
  renderer.domElement.style.filter='brightness(' + (.55+.45*daylight) + ')'
}
function weather(){
  lighting()
  stage.style.setProperty('--rain',renderer.isWebGLRenderer ? 0 : Number($('#rain').value)/150)
}
weather()
$('#day').oninput=lighting
$('#rain').oninput=weather
let audioContext, ambience, soundHabitat=''
function mixSound(){
  if(!ambience || audioContext.state==='suspended') return
  return ambience.update({
    type:soundHabitat,day:Number($('#day').value)/100,
    density:Number($('#density').value)/100,wind:Number($('#wind').value)/100,rain:Number($('#rain').value)/100
  })
}
$('#sound').onclick=async()=>{
  const button=$('#sound'), enabled=button.getAttribute('aria-pressed')!=='true'
  button.disabled=true
  try{
    if(enabled){
      audioContext??=new AudioContext()
      await audioContext.resume()
      ambience??=soundscape(audioContext)
      await mixSound()
    }else await audioContext.suspend()
    button.setAttribute('aria-pressed',enabled)
    button.textContent=enabled?'Desligar som':'Som ambiente'
  }catch(error){
    console.warn('Áudio indisponível',error)
    const notice=$('#notice')
    notice.textContent='Não foi possível iniciar o som neste navegador.'
    notice.hidden=false
  }finally{button.disabled=false}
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
let entryShown, terrain, effects, parallel, detailed=params.get('mesh')==='real' ? 'real' : params.get('mesh')!=='low', comparing=false
let landscapeTime=0, altitude=0, flightTime=0
const studioFog=scene.fog
for (const [key,[label]] of Object.entries(habitats)) $('#habitat').add(new Option(label,key))
if(params.has('habitat') && [...$('#habitat').options].some(o=>o.value===params.get('habitat')))
  $('#habitat').value=params.get('habitat')

function shadows(){
  if(!renderer.shadowMap) return
  const enabled=isReal && !comparing && !altitude
  renderer.shadowMap.enabled=light.castShadow=enabled
  const ground=terrain?.getObjectByName('ground')
  if(ground) ground.receiveShadow=enabled
}

function quality(value) {
  $('#notice').hidden=true
  detailed=value
  if (!active) return
  const available=canReal(entryShown.id)
  isReal=value==='real' && available
  $('#real').disabled=!available
  $('#real').setAttribute('aria-pressed',isReal)
  $('#low').setAttribute('aria-pressed',!value)
  $('#high').setAttribute('aria-pressed',!!value && !isReal)
  const count=detail(active.scene,value)
  lighting()
  shadows()
  $('#tris').textContent=count.toLocaleString('pt-BR')+' triângulos'
}
function arrange(preserveView=false) {
  if (!active) return
  $('#notice').hidden=true
  if(effects){
    scene.remove(effects.group)
    effects.release()
    effects=null
  }
  if (terrain) {
    scene.remove(terrain)
    terrain.userData.release()
    terrain=null
  }
  const choice=$('#habitat').value
  const automatic=choice==='auto'
  const type=automatic ? habitatFor(entryShown.id) : choice
  altitude=flightHeight(entryShown,type,comparing)
  const aerialSea=altitude>0 && overWater(type)
  $('#density').disabled=aerialSea
  $('#vegetation').disabled=!type || comparing
  $('#wind').disabled=!aerialSea && $('#density').value==='0'
  $('#flow').textContent=!altitude && ['mar','rio'].includes(type)?'Correnteza':'Vento'
  grid.visible=!type && !comparing
  shadow.visible=!comparing && !altitude
  reference.visible=comparing
  $('#habitat').disabled=comparing
  $('#compare').setAttribute('aria-pressed',comparing)
  controls.object=camera
  controls.maxPolarAngle=altitude && type ? Math.PI*.60 : Math.PI*.495
  controls.maxDistance=6
  scene.background=null
  scene.fog=comparing ? null : studioFog
  active.scene.position.set(0,0,0)
  active.scene.rotation.set(0,0,0)
  active.scene.scale.setScalar(1)
  let caption=automatic ? 'Estúdio · habitat sem registro' : 'Estúdio'
  if (comparing) {
    caption='Maior dimensão do conjunto · pessoa de 1,75 m'
  } else if (type) {
    const options={seed:Number($('#seed').value),density:Number($('#density').value),flight:altitude}
    if(renderer.isWebGLRenderer){
      effects=environment(type,options)
      scene.add(effects.group)
    }
    if(!aerialSea){
      terrain=landscape(type,options)
      scene.add(terrain)
      active.scene.position.y=entryShown.id.startsWith('egla_') ? 0 : terrain.userData.lift
    }
    const sky=aerialSea ? 0x98cce9 : effects?.below ? (type==='mar'?0x297d90:0x378476) : terrain.userData.sky
    scene.background=new T.Color(sky)
    scene.fog=new T.Fog(sky,2.3,7.3)
    caption=habitats[type][0]+(automatic ? (biomes[entryShown.id]?.includes(type) ? ' · SALVE' : ' · cenário ilustrativo') : ' · cenário manual')
  }
  if(altitude){
    glide(active.scene,altitude,flightTime)
    caption+=' · Em voo'
  }
  shadows()
  soundHabitat=comparing ? '' : aerialSea ? (type==='rio' ? 'pantanal' : 'costa') : type
  mixSound()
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
  if(isReal) url.searchParams.set('mesh','real')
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
$('#settings').oninput=()=>{ $('#notice').hidden=true; mixSound() }
$('#low').onclick=()=>quality(false)
$('#high').onclick=()=>quality(true)
$('#real').onclick=()=>quality('real')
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
  if(altitude){
    controls.target.set(0,altitude+.045,0)
    const distance=Math.max(1.24,2.25/camera.aspect)
    camera.position.copy(controls.target).addScaledVector(new T.Vector3(-.52,-.035,-1).normalize(),distance)
    controls.update()
    return
  }
  const size = new T.Box3().setFromObject(active.scene,true).getSize(new T.Vector3())
  const distance = Math.max(1.85, size.y*3.1, 2.25/camera.aspect)
  controls.target.set(0,size.y*.54+active.scene.position.y,0)
  camera.position.copy(controls.target).addScaledVector(new T.Vector3(-1,entryShown.id.startsWith('egla_') ? .77 : entryShown.action==='Bater asas' ? 1.16 : effects?.below ? .065 : entryShown.categoria==='aves' ? .18 : .32,-.53).normalize(),distance)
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
  if (!paused && active) {
    const delta=dt*Number($('#speed').value)
    active.update(delta, $('#clip').value==='Automático')
    if(altitude){
      flightTime+=delta
      glide(active.scene,altitude,flightTime)
    }
  }
  controls.update(dt)
  if(terrain || effects){
    if(!paused) landscapeTime+=dt
    const wind=Number($('#wind').value)/100
    terrain?.userData.clearView(camera.position,landscapeTime,wind)
    effects?.update(camera.position,landscapeTime,wind,Number($('#rain').value)/100,flightTime)
    // O animal deve continuar legível mesmo quando a câmera se afasta.
    scene.fog.near=camera.position.distanceTo(controls.target)+.35
    scene.fog.far=scene.fog.near+(effects?.below?3.3:4.6)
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
    flightTime=0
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
    const flying=flyingBird(entry)
    $('#clip').replaceChildren(...[...model.clips,'Automático'].map(n=>
      new Option(flying && n==='Repouso' ? 'Planar' : n,n)))
    $('#clip').value = flying ? 'Automático' : entry.action || 'Automático'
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
const realCount=data.filter(e=>canReal(e.id)).length
$('#real').title='Disponível para '+realCount+' espécies'
$('#realCount').textContent=realCount
for (const name of [...new Set(data.map(e=>e.action))].sort()) $('#movement').add(new Option(name,name))
function filter() {
  const matches = data.filter(e =>
    (!$('#pilots').checked || canReal(e.id)) &&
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
