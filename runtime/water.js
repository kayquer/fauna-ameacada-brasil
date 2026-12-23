import * as T from 'three'
import {overWater,seascape} from './flight.js'
import {grove} from './flora.js'

const shores={
  costa:[3,0,2.5,6.4],
  pantanal:[2,-.3,1.54,3.4]
}
const waves=`
  uniform float clock, storm, flow;
  varying vec3 world;
  float swell(vec2 p){
    float t=clock*(.48+flow);
    return sin(4.*p.x+1.6*p.y+t)+.45*cos(8.*p.y-t*1.31+sin(p.x*4.))
           +.22*sin(15.*p.x+11.*p.y+t*1.6);
  }
  float caustic(vec2 p){
    float t=clock*.53;
    p=mat2(.84,-.54,.54,.84)*p;
    p+=.31*sin(p.yx*2.4+t)+.21*sin(p.yx*4.2-t);
    float d=abs(sin(4.*p.x)+cos(5.*p.y)+.38*sin(p.x*6.+p.y*5.+t));
    return pow(max(0.,1.-d),6.);
  }
`
const vertex=`
  varying vec3 world;
  void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

function sheet(type,uniforms){
  const [x,z,w,d]=shores[type]
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:vertex,fragmentShader:waves+`
      uniform vec3 shallow, deep;
      void main(){
        vec2 p=world.xz;
        float wave=swell(p);
        float edge=1.-length((p-vec2(${x.toFixed(3)},${z.toFixed(3)}))/vec2(${w.toFixed(3)},${d.toFixed(3)}));
        float depth=edge+.009*wave;
        if(depth<0.) discard;
        float glint=smoothstep(1.08,1.5,swell(p*vec2(1.8,4.8))+.12*wave);
        float foam=1.-smoothstep(.0,.022,abs(depth-.027+.013*sin(53.*edge-clock*1.7)));
        vec3 col=mix(shallow,deep,smoothstep(.015,.44,depth));
        float fresnel=pow(1.-abs(normalize(cameraPosition-world).y),3.);
        col+=.024*wave+.045*caustic(p)+.15*fresnel;
        col=mix(col,vec3(.79,.96,.92),.38*glint+.78*foam);
        gl_FragColor=vec4(col*(1.-.22*storm),1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2.06*w,2.06*d),material)
  mesh.rotation.x=-Math.PI/2
  mesh.position.set(x,.017,z)
  mesh.name='espelho'
  return mesh
}

function underwater(group,uniforms){
  // Vista de baixo da superfície. Projetar na direção do olhar mantém a
  // linha d'água acima do animal mesmo ao subir a câmera para uma vista zenital.
  const dome=new T.Mesh(new T.SphereGeometry(16,32,16),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,vertexShader:vertex,
    fragmentShader:waves+`
      uniform vec3 deep,shallow;
      void main(){
        vec3 v=normalize(world-cameraPosition);
        float height=smoothstep(-.32,.31,v.y);
        vec2 uv=v.xz/(.24+max(v.y,.0));
        float light=.65+.35*sin(uv.x*2.+uv.y*3.+clock*.26);
        float mask=smoothstep(.015,.25,v.y);
        float net=caustic(uv*1.75);
        vec3 c=mix(deep,shallow,height);
        c+=mask*(.10*light+.33*net+.036*swell(uv*1.5));
        c+=storm*mask*vec3(.12)*caustic(uv*5.);
        gl_FragColor=vec4(c*(1.-.31*storm),1.);
        #include <colorspace_fragment>
      }`
  }))
  dome.name='superficie-submersa'
  dome.renderOrder=-2
  group.add(dome)
  const sand=new T.Mesh(new T.CircleGeometry(8.8,64),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,vertexShader:vertex,
    fragmentShader:waves+`
      uniform vec3 deep,shallow;
      void main(){
        vec2 p=world.xz;
        float glow=caustic(p*1.46)+.37*caustic(p*2.35+1.4);
        float farAway=smoothstep(.84,4.9,length(p));
        vec3 v=normalize(world-cameraPosition);
        vec3 horizon=mix(deep,shallow,smoothstep(-.32,.31,v.y))*(1.-.31*storm);
        vec3 c=mix(deep,vec3(.74,1.,.91),glow*.81);
        gl_FragColor=vec4(mix(c,horizon,farAway),mix(.35+.1*storm,1.,farAway));
        #include <colorspace_fragment>
      }`
  }))
  sand.name='luz-no-fundo'
  sand.rotation.x=-Math.PI/2
  sand.position.y=.002
  sand.renderOrder=-1
  group.add(sand)
  const mist=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 screen;
      void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 screen;uniform float clock,storm;
      void main(){
        float x=screen.x+.24*screen.y+.012*sin(clock*.43+screen.y);
        float shaft=max(0.,.55+.42*sin(x*23.+clock*.14)+.28*cos(x*42.)+.14*sin(x*131.));
        float a=(.055+.12*shaft*shaft*screen.y)*(1.-.52*storm);
        gl_FragColor=vec4(.64,.94,1.,a);
      }`
  }))
  mist.frustumCulled=false
  mist.name='fachos'
  mist.renderOrder=2
  group.add(mist)
  return dome
}

// Linha de queda, coroa de respingos e anel expansivo compartilham ponto
// de impacto e relógio. Os traços ficam no espaço 3D e respeitam a profundidade.
function rainfall(type,seed,below,flight){
  let state=seed
  const random=()=> (state=state*16807%2147483647)/2147483647
  const pool=shores[type]
  const drops=Array.from({length:below?310:1200},()=>{
    const angle=random()*Math.PI*2, r=Math.sqrt(random())*3.8
    const x=r*Math.sin(angle),z=r*Math.cos(angle)
    const wet=pool && Math.hypot((x-pool[0])/pool[2],(z-pool[1])/pool[3])<1
    return {x,z,wet,phase:random(),speed:.82+random()*.52}
  })
  const g=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(drops.length*6*14,3)
  g.setAttribute('position',pos)
  const material=new T.LineBasicMaterial({color:0xd1f4ff,transparent:true,opacity:below ? .4 : .63,depthWrite:false})
  const lines=new T.LineSegments(g,material)
  lines.name=below?'particulas':'chuva'
  lines.frustumCulled=false
  if(flight) lines.position.y=flight-1.7
  function update(time,rain,wind){
    let n=0
    const count=Math.floor(drops.length*(below?1:rain))
    lines.visible=count>0
    if(!count) return
    for(let i=0;i<count;i++){
      const {x,z,phase,speed,wet}=drops[i]
      const t=(time*speed*(below ? .086 : 1.22)+phase)%1
      if(below){
        const dx=x+.12*Math.sin(time*.7+phase*18)*wind
        const y=t*1.68
        pos.setXYZ(n++,dx,y,z)
        pos.setXYZ(n++,dx+.004,y+.006,z)
        continue
      }
      const base=wet ? .021 : .005
      if(t<.77){
        const y=(.77-t)*4.5
        pos.setXYZ(n++,x-wind*y*.26,base+y,z)
        pos.setXYZ(n++,x-wind*(y+.125)*.26,base+y+.125,z)
        continue
      }
      if(flight) continue
      const age=(t-.77)/.23
      if(wet){
        const radius=.015+.104*age
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5,b=(k+1)*Math.PI/5
          pos.setXYZ(n++,x+radius*Math.cos(a),base,z+radius*Math.sin(a))
          pos.setXYZ(n++,x+radius*Math.cos(b),base,z+radius*Math.sin(b))
        }
      }
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2+phase*6
        for(const q of [age,Math.max(0,age-.14)]){
          pos.setXYZ(n++,x+.07*q*Math.cos(a),base+.19*q*(1-q),z+.07*q*Math.sin(a))
        }
      }
    }
    g.setDrawRange(0,n)
    pos.needsUpdate=true
  }
  return {lines,update}
}

export function environment(type,{density,seed,flight=0}){
  const group=new T.Group()
  const aerialSea=flight>0 && overWater(type)
  const below=!flight && (type==='mar'||type==='rio')
  const salt=type==='mar'||type==='costa'
  const uniforms={clock:{value:0},storm:{value:0},flow:{value:0},
    shallow:{value:new T.Color(salt?0x60d6dc:0x73c6a2)},
    deep:{value:new T.Color(salt?0x115577:0x1f645e)}}
  const dome=below?underwater(group,uniforms):null
  const horizon=aerialSea ? seascape(type,seed,uniforms) : null
  if(horizon) group.add(horizon)
  else if(shores[type]) group.add(sheet(type,uniforms))
  let wet
  if(!below && !horizon){
    wet=new T.Mesh(new T.CircleGeometry(6,64),new T.ShaderMaterial({
      uniforms,vertexShader:vertex,transparent:true,depthWrite:false,
      fragmentShader:waves+`
        void main(){
          vec2 p=world.xz;
          float patches=sin(3.*p.x+.62*sin(7.*p.y))+cos(p.y*4.+.38*sin(8.*p.x));
          float puddle=smoothstep(1.65-storm,1.83-storm,patches);
          float shine=clamp(.24+.11*swell(p*3.),0.,.61);
          gl_FragColor=vec4(mix(vec3(.08,.14,.14),vec3(.52,.69,.73),puddle*shine),storm*(.24+.24*puddle));
          #include <colorspace_fragment>
        }`
    }))
    wet.rotation.x=-Math.PI/2
    wet.position.y=.0018
    wet.name='solo-molhado'
    wet.renderOrder=-1
    group.add(wet)
  }
  const rain=rainfall(type,seed,below,flight)
  group.add(rain.lines)
  const plants=grove(type,seed,aerialSea?0:density,below?1.3:.019)
  group.add(plants.group)
  plants.ready.catch(error=>console.warn('Falha ao carregar a flora',error))
  function update(camera,t,wind,amount,travel=t){
    if(horizon){
      horizon.position.copy(camera)
      horizon.material.uniforms.travel.value=travel
    }
    uniforms.clock.value=t
    uniforms.storm.value=amount
    uniforms.flow.value=wind
    if(dome) dome.position.copy(camera)
    if(wet) wet.visible=amount>0
    plants.update(camera,t,wind)
    rain.update(t,amount,wind)
  }
  function release(){
    plants.release()
    for(const mesh of group.children){
      mesh.geometry?.dispose()
      mesh.material?.dispose()
    }
    group.clear()
  }
  return {group,below,update,release,ready:plants.ready}
}
