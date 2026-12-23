import {Color,DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'

const {sin,cos,PI,abs,hypot,exp}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const coat=new Color(0xe59b45), cream=new Color(0xffefd0), black=new Color(0x211710)
const fur=(light=0)=>coat.clone().lerp(cream,clamp(light))
const maps=new Map()

// As rosetas são grupos de marcas irregulares que envolvem uma ou duas
// pintas menores. A cabeça e a parte inferior das pernas têm pintas simples.
export function pelt(kind) {
  if(maps.has(kind)) return maps.get(kind)
  const rings=kind==='rosetas', size=rings ? 1024 : 512
  let seed=484
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pixels=new Uint8Array(size*size*4).fill(255)
  function mark(x,y,w,h,angle,shade) {
    const c=cos(angle),s=sin(angle), r=Math.ceil(Math.max(w,h)*1.15)
    for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){
      const u=(c*i+s*j)/w, v=(c*j-s*i)/h
      const d=u*u+v*v+.13*sin(6*u+3*v)+.19*(random()-.5)
      const offset=4*(((Math.round(x)+i+size)%size)+size*((Math.round(y)+j+size)%size))
      const value=Math.min(pixels[offset],shade+(255-shade)*clamp((d-.74)*2.2))
      pixels.fill(value,offset,offset+3)
    }
  }
  const n=rings ? 13 : 10, gap=size/n
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const x=gap*(i+.46*(j%2)+.34*random()), y=gap*(j+.38*random())
    const r=gap*(.22+.117*random()), start=2*PI*random()
    if(kind==='face' && (y<size*.29 || y>size*.92)) continue
    if(rings){
      mark(x,y,r*1.12,r,start,168)
      const count=5+Math.floor(4*random())
      for(let k=0;k<count;k++){
        const a=start+2*PI*(k+.4*random())/count
        mark(x+r*cos(a),y+r*.88*sin(a),r*(.22+.18*random()),r*(.38+.34*random()),a+.4*random(),5)
      }
      if(random()>.35) mark(x-r*.24,y+r*.17,r*.17,r*.24,start,7)
    }
    if(rings) mark(x+r*.18,y-r*.1,r*.24,r*.3,start,6)
    else mark(x,y,r*(.56+.3*random()),r*(.72+.42*random()),start,5)
    if(random()>.42) mark(x+gap*.45,y+gap*.28,gap*.065,gap*.092,start,7)
  }
  for(let i=0;i<pixels.length;i+=4){
    const value=Math.round(pixels[i]*(.83+.17*random()))
    pixels.fill(value,i,i+3)
  }
  const map=new DataTexture(pixels,size,size)
  map.wrapS=map.wrapT=RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.needsUpdate=true
  maps.set(kind,map)
  return map
}

// Interpola seções transversais do corpo no espaço local de cada articulação.
// Medidas em milésimos da dimensão máxima do animal.
function profile(rows,t){
  const u=t*(rows.length-1), i=Math.min(Math.floor(u),rows.length-2), f=u-i
  const a=rows[Math.max(i-1,0)], b=rows[i], c=rows[i+1], d=rows[Math.min(i+2,rows.length-1)]
  return b.map((v,k)=>v+.5*f*((c[k]-a[k])+f*((2*a[k]-5*v+4*c[k]-d[k])+f*(3*(v-c[k])+d[k]-a[k]))))
}
const xyz=(x,y,z)=>[x*.001,y*.001,z*.001]
const angle=b=>Math.min(b,2*PI-b)
const bell=x=>exp(-x*x)
const sides=[-1,1]

function torso({globe}){
  // Eixo longitudinal, largura de cada lado, altura do dorso e do ventre.
  const rows=[
    [-365,0,375,375],[-332,65,437,307],[-285,76,445,267],
    [-224,94,459,206],[-165,102,461,185],[-80,100,450,191],
    [20,91,444,206],[107,83,451,220],[178,93,463,219],
    [243,96,457,213],[296,76,424,234],[322,43,385,277],[330,0,340,340]
  ]
  globe(70,64,(a,b)=>{
    const [z,w,top,bottom]=profile(rows,a/PI)
    const x=w*sin(b), y=(top+bottom+(top-bottom)*cos(b))*.5
    const white=(angle(b)-2.05)*2.5+.42*bell((z+315)/66)
    return [xyz(x,y,z),fur(white),[z/567+.017*sin(b*4+z*.01),angle(b)*.19+.034*sin(z*.014)+.01*cos(z*.043)]]
  })
}

function limb({globe},mesh,base){
  const rear=mesh.name.startsWith('rig_tras')
  base.computeBoundingBox()
  const floor=base.boundingBox.min.y*1000, foot=rear ? 10.1 : -30.2
  // Altura, eixo frente/trás, meia largura e profundidade. O joelho
  // avança e o jarrete recua. O carpo dianteiro fica quase vertical.
  const rows=rear ? [
    [108,15,0,0],[85,15,36,55],[34,10,52,83],[-26,0,57,86],
    [-86,-15,51,70],[-120,-9,42,56],[-160,19,31,42],
    [-192,38,28,32],[-222,36,24,28],[-267,22,24,26],
    [floor+25,17,29,30],[floor+11,15,0,0]
  ] : [
    [100,-4,0,0],[78,13,27,42],[28,5,43,60],[-29,-1,48,60],
    [-81,1,42,51],[-122,3,38,43],[-169,-5,34,38],
    [-217,-14,28,31],[-253,-17,26,28],[floor+26,-21,29,30],[floor+11,-24,0,0]
  ]
  globe(46,36,(a,b)=>{
    const [y,z,w,d]=profile(rows,a/PI)
    return [xyz(w*sin(b),y,z+d*cos(b)),fur((-y-212)/230),[angle(b)*.17+y*.0005,y/325+.37*rear]]
  })
  // As extremidades da sola mantêm o contato previsto pelo clipe de caminhada.
  globe(22,56,(a,b)=>{
    const x=35*sin(a)*cos(b), depth=sin(a)*sin(b)
    const front=clamp((depth-.36)*2)
    const crease=bell(x/2)+bell((abs(x)-15)/2)
    const z=40*depth-front*(3*crease+.004*x*x)
    const y=Math.max(0,17+24*cos(a)-front*crease*2)
    const color=fur(.23+.36*front).multiplyScalar(1-.4*crease*front)
    return [xyz(x,floor+y,foot-z),color,[.046,.046]]
  })
}

function tail({globe},name){
  if(name==='preto'){
    globe(16,24,(a,b)=>[xyz(-15+18*sin(a)*cos(b),-244+28*cos(a),167+8*cos(a)-18*sin(a)*sin(b)),black])
    return
  }
  const rows=[[0,50,-42,0],[0,49,-12,32],[0,36,44,29],[-3,4,116,26],
    [-6,-50,171,24],[-9,-108,196,22.593],[-11,-170,190,21],[-13,-213,177,19],[-15,-244,166,16],[-15,-253,164,0]]
  globe(54,32,(a,b)=>{
    const [x,y,z,r]=profile(rows,a/PI)
    const tilt=clamp((a/PI-.16)*2.6)*PI/2
    const band=clamp((-112-y)/10)*clamp(1+2*cos(.15*y+.35*sin(4*b)))
    const color=fur(.16).lerp(black,band)
    return [xyz(x+r*sin(b),y+r*cos(b)*cos(tilt),Math.min(218.593,z+r*cos(b)*sin(tilt))),color,[angle(b)*.118,a*.49]]
  })
}

// A testa desce até a ponte nasal. As faces se alargam sob os olhos.
function skull({globe}){
  const rows=[
    [-168,0,-9,-9],[-164,29,9,-32],[-154,43,19,-46],
    [-132,53,30,-54],[-119,64,48,-55],[-104,79,66,-59],
    [-86,89,78,-62],[-62,89,82,-60],[-30,81,77,-55],
    [0,69,60,-45],[23,0,9,9]
  ]
  globe(74,80,(a,b)=>{
    const [z,w,top,bottom]=profile(rows,a/PI)
    const x=w*sin(b), y=.5*(top+bottom+(top-bottom)*cos(b))
    const ax=abs(x), front=clamp((-z-65)/45)
    const brow=bell((ax-36)/16)*bell((y-42)/7)
    const socket=bell((ax-34)/14)*bell((y-27)/9)
    const bridge=bell(x/18)*bell((y-8)/22)
    const white=clamp((-y-4)/24)+front*(brow+.94*bell((y-18)/6)*bell((ax-35)/22))
    const color=fur(Math.max(white,front*clamp((6-y)/12)*.9))
    const streak=bell((y-10+.45*(ax-30))/3.5)*bell((ax-46)/18)
    color.lerp(black,clamp(front*(streak+socket)))
    const mask=bell((angle(b)-1.1)/.45)*bell((a-1.19)/.66)
    return [xyz(x,y,z+front*(6*socket-4*brow-2*bridge)),color,
      [angle(b)*.342,a*.292-.14*mask]]
  })
}

function face({globe}){
  const oval=(x,y,z,w,h,d,color,n=14)=>globe(n,n*2,(a,b)=>
    [xyz(x+w*sin(a)*cos(b),y+h*cos(a),z-d*sin(a)*sin(b)),color])
  const ivory=new Color(0xffefd5)
  oval(0,-38,-139,39,16,24,ivory)
  globe(16,40,(a,b)=>{
    const u=sin(a)*cos(b)
    return [xyz(43*u,-32+8*cos(a)+5*u*u+4*bell(u/.23),-142-24*sin(a)*sin(b)),black]
  })
  for(const s of sides){
    // Músculos do focinho com fileiras de pontos de inserção das vibrissas.
    globe(28,40,(a,b)=>{
      const u=sin(a)*cos(b), v=cos(a)
      const x=20*s+28*u, y=-14+20*v+2*s*u, z=-144-26*sin(a)*sin(b)+8*s*u
      const color=fur(.98-.8*clamp(2*v-.65))
      for(let row=0;row<3;row++) for(let j=0;j<4;j++){
        if(z < -148 && hypot(abs(x)-12-7*j-row*2,y+10+5*row-1.25*j)<1.45)color.copy(black)
      }
      return [xyz(x,y,z),color]
    })
    // Orelhas arredondadas voltadas para a frente, com a concha rebaixada.
    globe(26,40,(a,b)=>{
      const u=sin(a)*cos(b), v=cos(a), t=sin(a)*sin(b)
      const x=64*s+27*u+10*s*v, y=65+28*v
      const z=-48-17*t+14*s*u+10*v+17*clamp(t-.48)
      const color=t<0 ? (t<-.84 ? ivory : black) :
        fur(.12).lerp(black,clamp(8*(t-.32))).lerp(new Color(0x856452).lerp(ivory,clamp(-v+.06)),clamp((t-.55)*7))
      return [xyz(x,y,z),color]
    })
  }
}

function features({globe},base){
  base.computeBoundingBox()
  const tip=base.boundingBox.min.z*1000
  globe(24,40,(a,b)=>{
    const v=cos(a),u=sin(a)*cos(b),w=sin(a)*sin(b)
    const color=new Color(0x55332a)
    if(v<-.58 || hypot(abs(u)-.6,v+.08)<.26) color.copy(black)
    return [xyz((20+6*v)*u,-1+10*v,tip+10-10*w),color]
  })
  globe(12,16,(a,b)=>[xyz(1.45*sin(a)*cos(b),-17+12*cos(a),-167-2*sin(a)*sin(b)),black])
  for(const s of sides){
    // Leve inclinação das pálpebras, acompanhando a direção do olhar.
    globe(20,32,(a,b)=>{
      const u=sin(a)*cos(b),v=cos(a)
      return [xyz(s*34+14*u,27+9.8*v+3*s*u,-120+6*s*u-7*sin(a)*sin(b)),black]
    })
    for(let i=0;i<5;i++){
      globe(12,6,(a,b)=>{
        const t=a/PI, r=.46*sin(a)**.5
        return [xyz(s*(24+76*t),-11-i*3+(8-i*4)*t-11*t*t+r*cos(b),-161-28*t+46*t*t+2*i+r*s*sin(b)),cream]
      })
    }
  }
}

export function jaguar(mesh,name,base,model){
  const parent=mesh.parent.name
  if(parent==='rig_corpo'){
    // O ventre e as antigas pintas salientes já fazem parte da pele contínua.
    if(name==='fulvo') torso(model)
  } else if(parent==='rig_cabeca'){
    if(name==='fulvo') skull(model)
    if(name==='creme_ventre') face(model)
    if(name==='focinho') features(model,base)
  } else if(parent==='rig_cauda') tail(model,name)
  else limb(model,mesh,base)
  const g=model.build()
  if(g.attributes.uv) g.userData.pelt=parent==='rig_corpo' ? 'rosetas' : parent==='rig_cabeca' ? 'face' : 'pintas'
  if(parent==='rig_cabeca') g.translate(0,.016,0)
  return g
}
