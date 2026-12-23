// As trilhas do Flora Brasil são ambientes ilustrativos, não gravações
// das espécies da ficha. As camadas procedurais complementam água e impactos.
const land={
  amazonia:['amazonia-dia',.89,.5,.87],
  mata:['mata-dia',.82,.49,1],
  cerrado:['cerrado-dia',.71,.73,.54],
  caatinga:['cerrado-dia',.42,.93,.23],
  pampa:['campo-dia',.72,1,.47],
  pantanal:['pantanal-dia',.78,.64,.54],
  costa:[null,0,.86,.21]
}
export const trackURL=name=>new URL('./flora/'+name+'.ogg',import.meta.url)
const clamp=x=>Math.max(0,Math.min(1,x))

export function mix({type,wind=0,day=.85,rain=0,density=1}){
  const [ambience,level,air,leaves]=land[type] ?? [null,0,.14,0]
  const underwater=type==='mar'||type==='rio'
  const plants=Math.sqrt(density)
  const daylight=clamp(day), calm=1-.79*rain
  const downpour=clamp((rain-.58)/.42)
  const steady=clamp((rain-.12)/.37)
  const weather=underwater ? .48 : 1
  const gains={
    noite:ambience ? .62*(1-daylight)*calm : 0,
    'vento-leve':underwater ? 0 : air*(.1+.54*wind)*(1-.7*wind),
    'vento-forte':underwater ? 0 : air*(.58*clamp((wind-.39)/.61)+.31*downpour),
    folhas:leaves*plants*wind*.54,
    ondas:type==='costa' ? .19+.17*wind : 0,
    agua:type==='rio' ? .49+.48*wind : type==='pantanal' ? .14+.21*wind : 0,
    fundo:underwater ? (type==='mar' ? .24 : .12)+.12*wind+.1*rain : 0,
    bolhas:underwater ? .105+.14*wind : 0,
    gotas:underwater ? 0 : .34*Math.sqrt(rain)*(1-.68*rain),
    garoa:weather*.57*clamp(rain/.21)*(1-steady),
    chuva:weather*.82*steady*(1-downpour),
    temporal:weather*1.06*downpour,
    grave:.35*downpour**2
  }
  if(ambience) gains[ambience]=level*calm*daylight*(.71+.29*plants)
  return gains
}

const rate=24000, tau=Math.PI*2
const seconds={ondas:14.3,fundo:10.8,bolhas:8.1,gotas:7.7,grave:13.8}

function synth(context,name){
  let seed=1000*(seconds[name]||6.4)
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647
  const length=Math.round((seconds[name]||6.4)*rate)
  const buffer=context.createBuffer(2,length,rate)
  const channels=[buffer.getChannelData(0),buffer.getChannelData(1)]
  if(name==='bolhas'||name==='gotas'){
    const bubble=name==='bolhas'
    for(let i=0;i<seconds[name]*(bubble?4:11);i++){
      const hz=bubble ? 210+600*rnd() : 510+2700*rnd()
      const count=Math.ceil((bubble ? .125 : .048)*(.62+rnd())*rate)
      const start=Math.floor(rnd()*length), pan=rnd(), strength=.21+.79*rnd()
      let phase=0, hiss=0
      for(let j=0;j<count;j++){
        const f=j/count
        phase+=tau*hz*(1+f*(bubble ? .73 : -.32))/rate
        hiss=.4*hiss+.6*(rnd()-.5)
        const v=bubble ? Math.sin(phase) : .44*Math.sin(phase)+3.7*hiss
        const sample=v*strength*Math.min(1,j/13)*Math.exp(-7*f)
        channels[0][(start+j)%length]+=sample*(1-pan)
        channels[1][(start+j)%length]+=sample*pan
      }
    }
  }else{
    for(const samples of channels){
      let low=0,mid=0,slow=0
      const offset=rnd()*.35
      const overlap=1200
      for(let i=-overlap;i<length;i++){
        const t=i/rate, white=2*rnd()-1
        low+=.046*(white-low)
        mid+=.38*(white-mid)
        slow+=.012*(low-slow)
        let v
        if(name==='ondas'){
          const crest=Math.max(0,Math.sin(t*.96+offset+.43*Math.sin(t*1.74)))
          v=low*(.47+crest)+(mid-low)*(.024+.27*crest**2)+slow*1.4
        }else if(name==='fundo') v=(slow+.09*low)*(.63+.24*Math.sin(1.14*t+offset)+.1*Math.sin(2.91*t))
        else if(name==='grave') v=(slow+.08*low)*(.34+.18*Math.sin(2.3*t)+1.2*Math.exp(-Math.abs(t-6.35)*1.32))
        else v=(low+.24*mid)*(.67+.25*Math.sin(3.2*t+offset))
        const pos=(i+length)%length
        const blend=clamp((i-length+overlap)/overlap)
        samples[pos]=v*(1-blend)+samples[pos]*blend
      }
    }
  }
  let peak=.001
  for(const data of channels) for(let i=0;i<length;i++) peak=Math.max(peak,Math.abs(data[i]))
  for(const data of channels) for(let i=0;i<length;i++) data[i]*=.78/peak
  return buffer
}

export function soundscape(context){
  const tracks=new Map()
  const filter=context.createBiquadFilter(), master=context.createGain()
  filter.type='lowpass'
  filter.Q.value=-3
  master.gain.value=.72
  filter.connect(master).connect(context.destination)
  async function buffer(name){
    if(seconds[name]) return synth(context,name)
    try{
      const response=await fetch(trackURL(name))
      if(!response.ok) throw Error(name)
      return await context.decodeAudioData(await response.arrayBuffer())
    }catch(error){
      console.warn('Faixa indisponível, usando áudio sintetizado',name,error)
      return synth(context,name==='agua'?'ondas':name==='temporal'?'grave':'vento')
    }
  }
  function start(name){
    const track={volume:0,speed:1}
    tracks.set(name,track)
    track.ready=buffer(name).then(data=>{
      if(tracks.get(name)!==track) return
      const source=context.createBufferSource(), gain=context.createGain()
      source.buffer=data
      source.loop=true
      gain.gain.value=0
      source.playbackRate.value=track.speed
      source.connect(gain).connect(filter)
      source.start()
      track.source=source
      track.gain=gain.gain
      track.gain.setTargetAtTime(track.volume,context.currentTime,.16)
    })
    return track
  }
  function update(settings){
    const levels=mix(settings)
    const frequency=settings.type==='mar' ? 820 : settings.type==='rio' ? 1560 : Math.min(19000,context.sampleRate*.46)
    filter.frequency.setTargetAtTime(frequency,context.currentTime,.21)
    for(const name of new Set([...tracks.keys(),...Object.keys(levels)])){
      const amount=levels[name]||0
      const track=tracks.get(name) || (amount>0 && start(name))
      if(!track) continue
      if(amount>0 && track.remove){
        clearTimeout(track.remove)
        track.remove=null
      }
      if(amount===0 && !track.remove){
        track.remove=setTimeout(()=>{
          track.source?.stop()
          tracks.delete(name)
        },1150)
      }
      track.volume=amount
      track.speed=['ondas','bolhas','agua','folhas'].includes(name) ? .78+.52*settings.wind :
        name==='gotas' ? .61+settings.rain : 1
      track.gain?.setTargetAtTime(amount,context.currentTime,.17)
      track.source?.playbackRate.setTargetAtTime(track.speed,context.currentTime,.21)
    }
    return Promise.all([...tracks.values()].map(t=>t.ready))
  }
  return {update}
}
