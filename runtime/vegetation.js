import {Color, Object3D, Vector3} from 'three'

const up=new Vector3(0,1,0)
const tau=2*Math.PI

// Cada ponto tem seu próprio gerador. Aumentar a densidade preserva as
// plantas que já estavam na cena, mesmo quando o número de ramos muda.
function stream(seed){
  let state=seed%2147483647 || 1
  return ()=> (state=state*16807%2147483647)/2147483647
}

const forests={
  amazonia:{height:3.3, bark:0x5a4736, light:0x659941, spread:.53},
  mata:{height:2.45, bark:0x634538, light:0x75a956, spread:.57},
  pantanal:{height:1.95, bark:0x76523e, light:0x96a944, spread:.62},
  cerrado:{height:1.32, bark:0x654532, light:0xb2b050, spread:.61},
  caatinga:{height:1.15, bark:0x85593e, light:0xc6aa50, spread:.47}
}

export function populate(type,leaf,seed,density,place){
  const forest=forests[type]
  const water=type==='rio'||type==='mar'
  const count=Math.min(150,Math.max(0,Math.round(density)))
  const offset=stream(seed*48271)()*tau
  for(let i=0;i<Math.max(50,count);i++){
    const random=stream(seed*7919+i*104729)
    const angle=offset+i*2.39996+random()*.22
    const radius=water && i%4===1 ? .79+random()*.47 : .86+random()*3.65
    const x=Math.cos(angle)*radius, z=Math.sin(angle)*radius
    if(type==='costa' && x>0) continue
    const near=radius<3.25
    const base=new Vector3(x,0,z)
    const size=.065+random()*.105
    const phase=x*1.9+z*.72
    const plant={phase,flex:water ? .22:.15,visible:true}
    const still={phase,flex:0,visible:true}
    const obj=new Object3D()
    function piece(shape,color,center,w,h,d,owner=plant,direction){
      obj.position.copy(center)
      obj.scale.set(w,h,d)
      if(direction) obj.quaternion.setFromUnitVectors(up,direction.normalize())
      else obj.rotation.set(0,random()*tau,0)
      obj.updateMatrix()
      place(shape,color,obj.matrix.clone(),owner)
    }
    function segment(start,end,width,color,owner,shape='branch'){
      const dir=end.clone().sub(start)
      piece(shape,color,start.clone().lerp(end,.5),width,dir.length(),width,owner,dir)
    }
    function point(from,a,r,h){
      return new Vector3(from.x+r*Math.cos(a),from.y+h,from.z+r*Math.sin(a))
    }
    const stone=water ? 0x667e7a : type==='caatinga'?0xa86c46:0x8e8069
    if(water || i%3!==1){
      piece('stone',stone,base,size,size*.60,size*.86,still)
      if(near) piece('stone',water?0xa3a38a:0xb59c80,point(base,angle,.14,0),size*.54,size*.29,size*.41,still)
    }
    if(i>=count) continue
    const tuft=point(base,angle,.09,0)
    const grass=type==='pampa'||type==='cerrado'?0xc4b25c:water?0x549b86:0x9ab959
    const blades=near?6:3
    for(let j=0;j<blades;j++){
      const h=size*(.9+random()*1.7)*(water?1.35:1)
      const tip=point(tuft,angle+j*2.4,h*(.18+random()*.66),h)
      segment(tuft,tip,water ? .036:.022,j%2?leaf:grass,plant,'blade')
    }
    if(type==='pampa' && near && i%3===0){
      const tip=point(tuft,angle,.09,.36)
      segment(tuft,tip,.008,leaf,plant)
      segment(tip,point(tip,angle,.042,.14),.029,0xf1dca0,plant,'blade')
    }
    if(water && near && i%3===2){
      // Frondes flexíveis com folhas opostas e comprimentos diferentes.
      const color=type==='mar' ? (i%2 ? 0x387e65 : 0x9b8340) : 0x609652
      for(let j=-1;j<=1;j++){
        const h=(.26+random()*.42)*(j===0?1:.77)
        let stem=base
        for(let k=1;k<=4;k++){
          const next=point(base,angle,j*k*.034+.036*Math.sin(phase+k),h*k/4)
          segment(stem,next,.011,color,plant)
          const tip=point(next,angle+k*2.4,.085,.07)
          segment(next,tip,.037,k%2?color:grass,plant,'blade')
          stem=next
        }
      }
    }
    if(radius<1.45) continue
    if(water && i%4===0){
      const coral=type==='mar'
      const color=coral?(i%8?0xe37857:0xc25761):0x316c57
      const root=point(base,angle,0,.02)
      const owner=coral?still:plant
      for(let j=-2;j<=2;j++){
        const joint=point(root,angle,j*.095,.2+random()*.13)
        segment(root,joint,.031,color,owner)
        const tip=point(joint,angle,j*.03,.08+random()*.20)
        segment(joint,tip,.023,color,owner)
        if(near){
          segment(joint,point(joint,angle+.45,.09,.10),.018,color,owner)
          piece('stone',coral?0xffb881:0x91b749,tip,.033,.05,.033,owner)
        }
      }
    }
    if(!forest || radius<2.18 || i%2 || (type==='pantanal' && x>.48)) continue
    const tree={phase,flex:.023,visible:true}
    const h=forest.height*(.63+random()*.65)
    if(type==='caatinga' && i%4===0){
      const tip=point(base,0,0,h)
      segment(base,tip,.083,leaf,still)
      for(const side of [-1,1]){
        const joint=point(base,angle,side*.17,h*.43)
        segment(point(base,0,0,h*.3),joint,.052,leaf,still)
        segment(joint,point(joint,0,0,h*(.19+random()*.18)),.05,leaf,still)
      }
      continue
    }
    const {bark,light,spread}=forest
    const crooked=type==='cerrado'||type==='caatinga'
    const knee=point(base,angle,crooked ? .18:.06,h*.33)
    const fork=point(knee,angle+2.6,crooked ? .22:.12,h*.28)
    const girth=.047+.023*h
    segment(base,knee,girth,bark,tree)
    segment(knee,fork,girth*.72,bark,tree)
    if(near && !crooked){
      for(let j=0;j<3;j++)
        segment(base.clone().lerp(knee,.48),point(base,angle+j*tau/3,.29,.01),girth*.67,bark,tree)
    }
    const branches=near?4:3
    for(let j=0;j<branches;j++){
      const a=angle+j*tau/branches
      const elbow=point(fork,a,spread*.48,h*(.04+random()*.15))
      const end=point(elbow,a+.36,spread*.43,h*(.10+random()*.14))
      segment(fork,elbow,girth*.56,bark,tree)
      segment(elbow,end,girth*.36,bark,tree)
      const color=new Color(leaf).lerp(new Color(light),random()*.68)
      const width=spread*(.67+random()*.42)
      piece('stone',color,end,width,width*(crooked ? .42:.78),width*.93,tree)
      if(near){
        const twig=point(elbow,a+1.3,.24,.18)
        segment(elbow,twig,girth*.24,bark,tree)
        piece('stone',light,twig,width*.57,width*.38,width*.61,tree)
      }
    }
  }
}
