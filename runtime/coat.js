import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter,Float32BufferAttribute} from 'three'

// Padronagens geradas localmente em tons de cinza. A cor vem do GLB.
const maps = new Map()
function pattern(kind) {
  if (maps.has(kind)) return maps.get(kind)
  const size=256, pixels=new Uint8Array(size*size*4)
  let seed=917
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const fract=x=>x-Math.floor(x)
  const fur=kind==='pelagem'
  const feather=kind==='plumagem'
  const strands=Array.from({length:256},random)
  for(let i=0;i<size*size;i++) {
    const u=(i%size)/size, v=Math.floor(i/size)/size
    const row=Math.floor(u*8)
    const s=fract(v*(feather?8:12)+.5*(row%2))-.5
    const t=fract(u*8+1.6*s*s)
    let value=1
    if (fur) {
      const a=2*Math.PI*u
      const fiber=Math.floor(fract(v+.009*Math.sin(a*2+v*6.283)+.004*Math.sin(a*6))*256)
      value=.7+.23*strands[fiber]+.07*random()
    } else if (feather) {
      value=.93-.18*Math.pow(t,9)-.085*Math.abs(Math.sin((t+Math.abs(s))*24))+.055*random()
      if (Math.abs(s)<.025) value=1
    } else {
      value=.97-.29*Math.pow(t,10)-.07*Math.abs(s)+.025*random()
    }
    pixels.fill(Math.round(value*255),4*i,4*i+3)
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

export function finish(entry,geometry,material) {
  const m=material.clone()
  const id=entry?.id || ''
  const category=entry?.categoria
  const bare=/olho|bico|garra|unha|focinho|galho|madeira|pedra|pata|perna/i.test(m.name)
  const smooth=/^(boto_|baleia_|cachalote|peixe_boi|toninha|tubarao_|cacao_|raia_|arraia_|viola|tartaruga_)/
  m.metalness=0
  m.roughness=/olho/.test(m.name) ? .22 : .88
  if (bare || (id==='garajau_real' && (m.name==='laranja_vivo'||m.name==='preto'))) return m
  if (smooth.test(id) || category==='anfibios') {
    m.roughness=.51
    return m
  }
  const kind={aves:'plumagem',mamiferos:'pelagem',peixes:'escamas',repteis:'escamas'}[category]
  if (!kind) return m
  const p=geometry.attributes.position
  const uv=[]
  for (let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
    const scale=kind==='plumagem'?3:5
    uv.push(scale*(z-.42*y),scale*(y+.73*x))
  }
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  m.map=m.bumpMap=pattern(kind)
  m.bumpScale=kind==='pelagem' ? .00045:.001
  m.roughness=kind==='escamas' ? .64:.94
  return m
}
