import {mkdir,copyFile,cp,readFile,writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'
const copy=async (from,to=from)=>{
  await mkdir(dirname('dist/'+to),{recursive:true})
  await copyFile(from,'dist/'+to)
}
for(const path of ['animated','models','previews','runtime']) await cp(path,'dist/'+path,{recursive:true})
for(const file of ['app.js','style.css','ambiente.wav']) await copy('playground/'+file)
await copy('playground/index.html','index.html')
await copy('LICENSE')
const base='node_modules/three'
for(const path of ['LICENSE','build/three.core.js','build/three.module.js',
  ...['controls/OrbitControls','loaders/GLTFLoader','utils/BufferGeometryUtils','utils/SkeletonUtils'].map(s=>'examples/jsm/'+s+'.js')])
  await copy(base+'/'+path,'vendor/'+path)
const catalog=JSON.parse(await readFile('models/catalogo.json'))
const site='https://kayquer.github.io/fauna-ameacada-brasil/'
const entries=Object.entries(catalog)
await writeFile('dist/llms.txt',['# Fauna Ameaçada Brasil','Kayque Rotondo · CC0 1.0 · ICMBio 2018',
 ...entries.map(([key,e])=>e.nome+' ('+e.especie+', '+e.ameaca+') '+site+'#'+key)].join('\n'))
await writeFile('dist/catalogo.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Catálogo · Fauna Ameaçada Brasil</title><style>body{background:#132019;color:#fff;font:16px system-ui;max-width:1100px;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1em}a{color:#e2f2ac}img{display:block;width:100%;border-radius:12px}</style><a href="./">← Laboratório</a><h1>Catálogo da fauna brasileira</h1><main>'+entries.map(([key,e])=>'<a href="./#'+key+'"><img loading="lazy" alt="" src="previews/'+key+'.jpg">'+e.nome+' · '+e.ameaca+'<br><i>'+e.especie+'</i></a>').join('')+'</main></html>')
await writeFile('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n')
await writeFile('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+site+'</loc></url><url><loc>'+site+'catalogo.html</loc></url></urlset>')
