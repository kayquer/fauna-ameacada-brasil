import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const mime={js:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',json:'application/json',jpg:'image/jpeg',wav:'audio/wav',ogg:'audio/ogg',txt:'text/plain'}
const root=new URL('../dist/',import.meta.url)
export const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname
    const file=path==='/'?'index.html':path.slice(1)
    const type=mime[file.split('.').pop()]
    if(!type||!/^[\w./-]+$/.test(file)||file.includes('..')) throw Error()
    const body=await readFile(new URL(file,root))
    res.writeHead(200,{'Content-Type':type}).end(body)
  }catch{res.writeHead(404).end()}
})
if(process.argv[1]?.endsWith('server.js')){
  const port=Number(process.env.PORT||4174)
  server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
}
