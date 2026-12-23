import {profileFor} from './profiles.js'
import {jaguar} from './jaguar.js'
import {BufferGeometry,Float32BufferAttribute,Vector3,Color,Box3} from 'three'

// Centros no espaço local do osso (ou da malha deformável), raio, ângulo e íris.
const eyes = {
  onca_pintada:[.034,.043,-.121,.0094,1.37,0xc49339],
  chaua:[.1118,.0907,-.091,.021,.36,0xf5aa48],
  mero:[.083,.3302,-.3768,.018,.36,0xb8a56a],
  tartaruga_verde:[.0392,.1083,-.3289,.015,.32,0x85502b],
  egla_spinipalma:[.0392,.134,-.0784,.013,.68,0x684126],
  perereca_de_alcatrazes:[.122,.331,-.288,.052,.39,0xe4b44c]
}
export const canReal = id=>Object.hasOwn(eyes,id) || !!profileFor(id)

const sides=[-1,1]
const {sin,cos,PI}=Math

// Superfícies fechadas com polos únicos e normais contínuas na emenda.
function shapes() {
  const points=[], faces=[], colors=[], uv=[]
  function globe(rows,cols,point) {
    let previous
    for(let i=0;i<=rows;i++){
      const ring=[]
      const pole=i===0 || i===rows
      for(let j=0;j<(pole?1:cols);j++){
        ring.push(points.length/3)
        const [p,c,tex]=point(i*PI/rows,j*2*PI/cols)
        points.push(...p)
        if(c) colors.push(...c.toArray())
        if(tex) uv.push(...tex)
      }
      if(i) for(let j=0;j<cols;j++){
        const k=(j+1)%cols
        if(i>1) faces.push(previous[j],ring[j]??ring[0],previous[k])
        if(!pole) faces.push(previous[k]??previous[0],ring[j],ring[k])
      }
      previous=ring
    }
  }
  function oval(x,y,z,w,h,d,n=16) {
    globe(n,n*2,(a,b)=>[[x+w*sin(a)*cos(b),y+h*cos(a),z-d*sin(a)*sin(b)]])
  }
  function build() {
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(points,3))
    if(colors.length) g.setAttribute('color',new Float32BufferAttribute(colors,3))
    if(uv.length) g.setAttribute('uv',new Float32BufferAttribute(uv,2))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }
  return {globe,oval,build}
}

// Medimos os olhos na pose neutra, sem incluir a expansão dos morph targets.
// Algumas cabeças são deslocadas do centro ou trazem dois pares sobrepostos.
function sockets(base,profile,id){
  const p=base.attributes.position
  const split=new Box3().setFromBufferAttribute(p).getCenter(new Vector3()).x
  const pair=sides.map(side=>{
    const b=new Box3()
    for(let i=0;i<p.count;i++) if((p.getX(i)-split)*side>0) b.expandByPoint(new Vector3().fromBufferAttribute(p,i))
    const center=b.getCenter(new Vector3()), size=b.getSize(new Vector3())
    const pupil=size.x<size.z*.55 && /^(ra|perereca)$/.test(profile.kind)
    let radius=Math.max(size.y,size.z)*.514
    if(pupil){
      center.x-=side*size.z*.64
      center.z+=size.z*.19
      radius=size.z*.89
    }else if(profile.kind==='felino'||profile.kind==='canideo'){
      center.x-=side*radius*.63
      center.z-=radius*.47
    }else if(id.startsWith('egla_')) center.y+=radius*.45
    if(id==='jandaia_amarela'||id==='apuim_de_cauda_amarela'||id==='beija_flor_de_gravata_vermelha'){
      center.x+=side*radius*1.06
      center.y+=radius*.12
    }
    if(id==='cachorro_do_mato_de_orelhas_curtas') center.z+=.014
    return {center,radius}
  })
  return {pair,split}
}

function gaze(id,base) {
  const profile=profileFor(id)
  const {pair,split}=profile ? sockets(base,profile,id) : {split:0}
  const [x,y,z,fixedRadius,angle,iris]=eyes[id] || [0,0,0,0,profile.angle,profile.iris]
  const model=shapes()
  for(const side of sides){
    const socket=pair?.[side===1?1:0]
    const center=socket?.center ?? new Vector3(side*x,y,z)
    const r=socket?.radius ?? fixedRadius
    const axis=new Vector3(side*cos(angle),0,-sin(angle))
    if(pair){
      const [left,right]=pair
      axis.applyAxisAngle(new Vector3(0,1,0),-Math.atan2(right.center.z-left.center.z,right.center.x-left.center.x))
    }
    const vertical=new Vector3(0,1,0)
    const horizontal=axis.clone().cross(vertical)
    model.globe(32,48,(a,b)=>{
      const u=sin(a)*sin(b), v=sin(a)*cos(b)
      const p=center.clone().addScaledVector(axis,r*cos(a))
        .addScaledVector(horizontal,r*u).addScaledVector(vertical,r*v)
      let pupil=Math.hypot(u,v)
      if(id==='perereca_de_alcatrazes'||profile?.coat==='pele') pupil=Math.hypot(u*.69,v*1.9)
      if(profile?.kind==='serpente'||id.startsWith('gato_')) pupil=Math.hypot(u*1.95,v*.61)
      const c=new Color(0x100d0b)
      if(a<.98 && pupil>.43) c.setHex(iris).multiplyScalar(.74+.18*sin(19*b)+.14*cos(11*b+a*4))
      if(id==='chaua' && a>1.16) c.setHex(0xe4dbbf)
      if(a<.75 && Math.hypot(u+.18*side,v-.28)<.115) c.setHex(0xffffff)
      return [p,c]
    })
  }
  const g=model.build()
  // Cada globo acompanha o deslocamento médio do olho original em cada pose.
  if(base.morphAttributes.position){
    g.morphTargetsRelative=base.morphTargetsRelative
    const source=base.attributes.position
    g.morphAttributes.position=base.morphAttributes.position.map(target=>{
      const values=[]
      for(const side of sides){
        const delta=new Vector3()
        let count=0
        for(let i=0;i<source.count;i++) if((source.getX(i)-split)*side>0){
          delta.add(new Vector3().fromBufferAttribute(target,i))
          count++
        }
        delta.divideScalar(count)
        for(let i=0;i<g.attributes.position.count/2;i++) values.push(...delta)
      }
      return new Float32BufferAttribute(values,3)
    })
  }
  return g
}

function parrot(name){
  const {oval,globe,build}=shapes()
  if(name==='cinza'){
    for(const side of sides){
      const x=side*.089
      oval(x,.172,-.054,.023,.071,.025)
      for(const j of [-1,0,1]){
        globe(22,12,(a,b)=>{
          const t=.47+2.25*a/PI, r=.012*sin(a)**.45
          return [[x+j*(.014+.019*a/PI)+r*cos(b),.0696+(.069+r*sin(b))*cos(t),.0184-(.075+r*sin(b))*sin(t)]]
        })
      }
    }
  } else if(name==='bico_claro'){
    oval(0,-.019,-.164,.047,.041,.044)
    globe(32,32,(a,b)=>{
      const t=(1-cos(a))/2
      const width=sin(a)*(1.32-.7*t)
      return [[.052*width*cos(b),.081-.154*t,-.145-.078*sin(t*1.98)-.033*width*sin(b)]]
    })
  } else return
  return build()
}

function grouper(base){
  const {oval,globe,build}=shapes()
  base.computeBoundingBox()
  for(const side of sides){
    oval(side*.058,base.boundingBox.min.y+.046,-.1014,.008,.046,.044)
    // As duas bordas da boca acompanham a curvatura da frente da cabeça.
    globe(40,20,(a,b)=>{
      const t=-cos(a), r=.012*sin(a)**.6
      return [[t*.093,.229-.021*t*t+side*.012+r*cos(b),base.boundingBox.min.z+.012+.082*t*t+r*sin(b)]]
    })
  }
  return build()
}

// Nos pequenos felinos os dois segmentos da perna usam a mesma cor.
// Nos canídeos mantemos a divisão e as cores da coxa e da canela.
function paws(mesh,base){
  const {globe,build}=shapes()
  const n=base.index.count/3, rear=(mesh.name+mesh.parent.name).includes('tras')
  const p=base.attributes.position
  const box=new Box3().setFromBufferAttribute(p)
  const floor=box.min.y, width=box.max.x-box.min.x
  const foot=new Box3()
  for(let i=0;i<p.count;i++) if(p.getY(i)<floor+.00001) foot.expandByPoint(new Vector3().fromBufferAttribute(p,i))
  const mid=foot.getCenter(new Vector3()).z, depth=foot.max.z-mid
  const w=n===16 ? width*.428 : (foot.max.x-foot.min.x)*.61
  const top=box.max.y+(n===28 ? w*.55 : w*1.75)
  const end=n===16 ? floor-w*.36 : floor+w*.69
  globe(n===44?42:24,28,(a,b)=>{
    const t=(1-cos(a))*.5
    const bend=n===16 ? t*.64 : n===28 ? .42+.58*t : t
    const r=w*Math.min(1,2.9*sin(a))*(.77+.72*Math.exp(-((bend-.29)**2)/.063))
    const rearZ=w*(1.08*Math.exp(-((bend-.75)**2)/.028)-.36*Math.sin(PI*bend))
    const z=rear ? rearZ : -w*.38*bend
    return [[r*sin(b),top+(end-top)*t,z+r*(rear?1.37:1.12)*cos(b)]]
  })
  if(n!==16) globe(18,32,(a,b)=>{
    const x=sin(a)*cos(b),z=sin(a)*sin(b)
    const groove=Math.max(z,0)*Math.cos(PI*x*2.5)**10
    return [[x*w*1.08,floor+w*Math.max(0,.52+.79*cos(a)-.08*groove),mid-depth*(1.318*z-.07*groove)]]
  })
  return build()
}

export function anatomy(id,mesh,base,name) {
  if(name==='olho') return gaze(id,base)
  if(id==='chaua') return parrot(name)
  const kind=profileFor(id)?.kind
  if((kind==='felino'||kind==='canideo') && /rig_(frente|tras)/.test(mesh.name+mesh.parent.name)) return paws(mesh,base)
  if(kind==='papagaio' && mesh.parent.name==='rig_cabeca' && base.index.count===60){
    const g=parrot('bico_claro')
    const box=new Box3().setFromBufferAttribute(base.attributes.position)
    g.computeBoundingBox()
    const size=box.getSize(new Vector3()).divide(g.boundingBox.getSize(new Vector3()))
    const offset=box.getCenter(new Vector3()).sub(g.boundingBox.getCenter(new Vector3()).multiply(size))
    return g.scale(...size).translate(...offset)
  }
  if(id==='mero' && name==='marrom_escuro') return grouper(base)
  if(id==='onca_pintada') return jaguar(mesh,name,base,shapes())
}
