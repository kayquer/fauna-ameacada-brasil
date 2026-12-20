import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Box3,Vector3,Color,OrthographicCamera,AnimationMixer} from 'three'
import {software} from '../runtime/canvas.js'
import {detail} from '../runtime/detail.js'
// Cada par mostra o mesmo GLB em dois ângulos e fases do segundo clipe.
mkdirSync('.auditoria', {recursive:true})
const catalog=JSON.parse(readFileSync('models/catalogo.json'))
const keys=Object.keys(catalog)
const selected=process.argv[2]
if (selected && !keys.includes(selected)) throw Error('Espécie ausente no catálogo: '+selected)
if (!selected) writeFileSync('.auditoria/ordem.txt',keys.join('\n'))
const n=selected?256:120,W=(selected?8:10)*n,H=(selected?4:15)*n
const pixels=Buffer.alloc(W*H*4)
let offset

// BMP de 32 bits com linhas de cima para baixo e canais BGRA.
function saveSheet(index) {
  const header=Buffer.alloc(54)
  header.write('BM')
  header.writeUInt32LE(54+pixels.length,2)
  header.writeUInt32LE(54,10)
  header.writeUInt32LE(40,14)
  header.writeInt32LE(W,18)
  header.writeInt32LE(-H,22)
  header.writeUInt16LE(1,26)
  header.writeUInt16LE(32,28)
  for(let i=0;i<pixels.length;i+=4){
    const red=pixels[i]
    pixels[i]=pixels[i+2]
    pixels[i+2]=red
  }
  writeFileSync(`.auditoria/prancha-${index}.bmp`,Buffer.concat([header,pixels]))
  pixels.fill(0)
}

const renderer=software({width:n,height:n,getContext:()=>({
  createImageData:(width,height)=>({width,height,data:new Uint8Array(width*height*4)}),
  putImageData:({data})=>{for(let y=0;y<n;y++) pixels.set(data.subarray(y*n*4,(y+1)*n*4),offset+y*W*4)}
})})
for(const [i,key] of (selected?[selected]:keys).entries()){
  const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync('animated/'+key+'.glb')).buffer,'')
  const mixer=new AnimationMixer(scene)
  const center=new Box3().setFromObject(scene,true).getCenter(new Vector3())
  const camera=new OrthographicCamera(-.61,.61,.61,-.61,.01,20)
  scene.background=new Color(i%2?0xdde5e8:0xebeef1)
  if (selected) {
    const item=catalog[key]
    scene.userData.entry=item
    for (const high of [false,true]) {
      detail(scene,high)
      for (const [index,clip] of animations.entries()) {
        mixer.clipAction(clip).play()
        for (let frame=0;frame<32;frame++) {
          const angle=2*Math.PI*frame/32
          camera.position.copy(center).add(new Vector3(3*Math.sin(angle),1,-3*Math.cos(angle)))
          camera.lookAt(center)
          offset=(Math.floor(frame/8)*n*W+frame%8*n)*4
          renderer.render(scene,camera)
          mixer.update(clip.duration/32)
        }
        saveSheet(item.id+'-'+(high?'detalhe':'base')+'-'+index)
        mixer.stopAllAction()
      }
    }
    continue
  }
  mixer.clipAction(animations[1]).play()
  for(let k=0;k<2;k++){
    // O fechamento simétrico das asas atinge a amplitude máxima em meio ciclo.
    const wings=animations[1].name==='Bater asas' && key.startsWith('invertebrados/')
    mixer.update(animations[1].duration * (k && !wings ? .5 : .25))
    camera.position.copy(center).add(new Vector3(-3,k?5:1,-1.6))
    camera.lookAt(center)
    offset=((Math.floor(i%75/5)*n)*W+(i%5*2+k)*n)*4
    renderer.render(scene,camera)
  }
  if(i%75===74||i===keys.length-1)saveSheet(1+Math.floor(i/75))
}
