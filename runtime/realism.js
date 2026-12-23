import {profileFor} from './profiles.js'
import {pelt} from './jaguar.js'
import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {anatomy} from './anatomy.js'

const {sin,cos,PI,floor,abs}=Math
const fract=x=>x-floor(x)
const maps=new Map()

// O padrão é periódico nas duas direções. Cada espécie compartilha um único
// mapa linear de cor e relevo entre todas as instâncias e peças do corpo.
function pattern(kind) {
  if(maps.has(kind)) return maps.get(kind)
  const size=512, pixels=new Uint8Array(size*size*4)
  let seed=127
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<size*size;i++){
    const x=(i%size)/size, y=floor(i/size)/size
    const a=2*PI*x, b=2*PI*y
    const grain=random()-.5
    const cloud=sin(3*a+cos(4*b))+cos(5*b+sin(2*a))+.6*sin(9*a+6*b)
    let v
    if(kind==='pena'){
      const u=fract(9*x+floor(9*y)*.5)-.5
      const w=fract(y*9-.8*u*u)
      v=.85+.09*w-.34*w**10-.17*abs(u)+.07*cos(68*w-45*abs(u))+.07*grain
    } else if(kind==='pelo'){
      const strand=sin(114*b+2.2*sin(3*a+sin(b*7))+.62*cos(21*a+4*b))
      v=.89+.04*strand+.15*grain+.024*cloud
    } else if(kind==='cetaceo'){
      v=.925+.021*cloud+.056*grain+.014*cos(7*b+sin(a))
    } else if(kind==='asa'){
      const vein=abs(sin(11*a+1.4*sin(b*2)))
      v=.91-.34*(vein<.1)+.11*grain+.05*cos(84*b+sin(3*a))
    } else if(kind==='lagarto'||kind==='peixe'){
      const u=fract(16*x+floor(16*y)*.5)-.5
      const w=fract(16*y-u*u)
      v=.87+.11*w-.28*w**9+.055*grain+.025*cloud
    } else if(kind==='escama'){
      const u=fract(18*x+floor(14*y)*.5)-.5
      const w=fract(14*y-.92*u*u)
      v=.78+.13*cloud-.28*w**9+.07*grain
      if(sin(16*a+cloud)*sin(12*b+.7*cloud)>.73) v*=.28
    } else if(kind==='casco'){
      const u=fract(x*3+.5*floor(4*y))-.5, w=fract(y*4)-.5
      const edge=Math.max(abs(u),.83*abs(w)+.4*abs(u))
      v=.79+.09*cloud+.095*sin(21*Math.atan2(w,u)+cloud)-.42*(edge>.46)+.06*grain
    } else if(kind==='pele'){
      v=.84+.061*cloud+.21*grain
      if(cloud>1.45 && sin(19*a+cloud)*sin(18*b)>.2) v*=.44
    } else {
      v=.77+.11*cloud+.24*grain+.045*sin(47*a+cos(16*b))
    }
    pixels.fill(Math.round(255*Math.max(0,Math.min(1,v))),i*4,i*4+3)
    pixels[i*4+3]=255
  }
  const map=new DataTexture(pixels,size,size)
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.needsUpdate=true
  maps.set(kind,map)
  return map
}

const spotted=new Set(['gato_maracaja','gato_do_mato_grande','gato_do_mato_guttulus','gato_do_mato_tigrinus'])

function material(id,mesh,g,original) {
  const m=original.clone(), name=m.name
  m.flatShading=false
  m.metalness=0
  m.roughness=.52
  if(name==='olho'){
    m.vertexColors=true
    m.color.set(0xffffff)
    m.roughness=.16
    return m
  }
  if(id==='onca_pintada'){
    m.color.set(0xffffff)
    m.vertexColors=!!g.attributes.color
    m.roughness=name==='focinho' ? .57 : .94
    if(g.attributes.uv) m.map=pelt(g.userData.pelt)
    return m
  }
  const profile=profileFor(id)
  if(!profile && /bico|focinho|madeira|cinza|creme|plastrao/.test(name)) return m
  let kind,scale
  if(profile){
    kind=profile.coat
    m.roughness=profile.roughness
    const leg=/rig_(frente|tras)/.test(mesh.name+mesh.parent.name)
    const mainCoat=/fulvo|geoffroyi/.test(name)||(name==='caramelo'&&id==='gato_do_mato_guttulus')
    if(spotted.has(id) && mainCoat){
      const p=g.attributes.position, uv=[]
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        uv.push(z*2.55+.52*x,(leg?3.45:2.55)*(y+.57*x))
      }
      g.setAttribute('uv',new Float32BufferAttribute(uv,2))
      m.map=pelt(leg||id==='gato_do_mato_grande'?'pintas':'rosetas')
      return m
    }
    const head=mesh.parent.name==='rig_cabeca'
    const wing=mesh.parent.name.startsWith('rig_asa')
    if(/madeira|bico|garra|focinho|pele_rosa|plastrao|fenda/.test(name)){
      m.roughness=/madeira/.test(name) ? .94 : .42
      return m
    }
    if(profile.kind==='quelonio' && /casco|escudo|cabecuda|oliva|pente/.test(name) && !name.includes('pele')) kind='casco'
    if(kind==='asa' && !wing) kind='quitina'
    if(kind==='asa') m.metalness=.15
    if(name==='anfibios_iris') m.color.set(0x926d3b)
    scale={pena:head ? 5.1 : 2.95,pelo:3.7,pele:2.3,asa:2.2,lagarto:4,peixe:3.5,escama:3.9,casco:2.6,cetaceo:1.8,quitina:3.6}[kind]
    m.color.multiplyScalar(1.09)
  } else if(id==='chaua'){
    kind='pena'
    scale=mesh.parent.name==='rig_cabeca'?5.3:2.6
    m.roughness=.83
  } else if(id==='tartaruga_verde'){
    kind=/casco|escudo/.test(name)?'casco':'escama'
    scale=kind==='casco'?2.4:3.4
    m.roughness=.39
  } else if(id==='mero'){
    if(name==='marrom_escuro') return m
    kind='escama'
    scale=3
    m.color.multiplyScalar(1.5)
    m.roughness=.32
  } else if(id==='perereca_de_alcatrazes'){
    if(name==='anfibios_iris') m.color.set(0xa78b65)
    kind='pele'
    scale=2
    m.roughness=.3
  } else {
    kind='quitina'
    scale=3.5
    m.color.multiplyScalar(1.9)
    m.roughness=.37
  }
  const uv=[], p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(kind==='casco'||kind==='quitina'||kind==='pele'||kind==='asa'||profile?.kind==='raia') uv.push(scale*(x+.29*y),scale*(z+.5*y))
    else if(kind==='pena') uv.push(scale*(z+.78*x),scale*(y-.21*z))
    else uv.push(scale*(z+.48*x),scale*(y+.72*x))
  }
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  m.bumpMap=m.map=pattern(kind)
  m.bumpScale=profile && /cetaceo|pelo|asa/.test(kind) ? .00024 : .0007
  return m
}

export function realistic(id,mesh,base,original,surface,focus) {
  const name=original.name
  const profile=profileFor(id)
  const levels=profile ? (focus?4:3) : /^(repteis_casco_verde|oliva_escuro|fulvo)$/.test(name)?4:3
  const spots=spotted.has(id) && mesh.parent.name==='rig_corpo' &&
    (name==='preto'||name==='marrom_medio'||(name==='caramelo'&&id!=='gato_do_mato_guttulus'))
  const rigid=profile ? /madeira|garra|fenda|pinta/.test(name) || profile.kind==='borboleta'
    : /madeira|garra|preto|raio_claro/.test(name)
  const g=anatomy(id,mesh,base,name) ?? surface(base,rigid,!['crustaceo','borboleta'].includes(profile?.kind),levels,spots?'spots':!!profile)
  // Assenta as placas sobre a curvatura suavizada do casco.
  if(name==='repteis_escudo_verde'){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)-.004-.006*abs(p.getX(i))/.16)
    g.computeVertexNormals()
  }
  return {geometry:g,material:material(id,mesh,g,original)}
}
