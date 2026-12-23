import {Vector3, Matrix4, Color} from 'three'

// Renderização de compatibilidade. Projeta a malha animada na tela sem WebGL.
export function software(canvas) {
  const ctx=canvas.getContext('2d')
  const light=new Vector3(-.6,1,-.4).normalize()
  const color=new Color(),normal=new Vector3(),edge=new Vector3()
  const view=new Matrix4(), matrix=new Matrix4()
  const a=new Vector3(),b=new Vector3(),c=new Vector3()
  let screen, depth, pixels
  function raster(a,b,c,rgb) {
    const w=canvas.width, h=canvas.height
    const x=(a.x+1)*w/2, y=(1-a.y)*h/2
    const u=(b.x+1)*w/2, v=(1-b.y)*h/2
    const r=(c.x+1)*w/2, s=(1-c.y)*h/2
    const x0=Math.max(0,Math.floor(Math.min(x,u,r)))
    const x1=Math.min(w-1,Math.ceil(Math.max(x,u,r)))
    const y0=Math.max(0,Math.floor(Math.min(y,v,s)))
    const y1=Math.min(h-1,Math.ceil(Math.max(y,v,s)))
    const det=(u-x)*(s-y)-(r-x)*(v-y)
    if (Math.abs(det)<1e-7) return
    const rgba=0xff000000 | (rgb>>16) | (rgb&0xff00) | ((rgb&255)<<16)
    for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++){
      const l=((i+.5-x)*(s-y)-(j+.5-y)*(r-x))/det
      const m=((j+.5-y)*(u-x)-(i+.5-x)*(v-y))/det
      if(l<0 || m<0 || l+m>1) continue
      const z=a.z+l*(b.z-a.z)+m*(c.z-a.z)
      const index=j*w+i
      if (z>=depth[index]) continue
      pixels[index]=rgba
      depth[index]=z
    }
  }
  function draw(mesh,world,tint) {
    const g=mesh.geometry
    const m=mesh.material
    if (!g.index || !m.color || m.transparent) return
    const pos=g.attributes.position
    const pts=[]
    for(let i=0;i<pos.count;i++) {
      const p=mesh.getVertexPosition(i,new Vector3()).applyMatrix4(world)
      pts.push(p)
    }
    for(let j=0;j<g.index.count;j+=3) {
      a.copy(pts[g.index.getX(j)])
      b.copy(pts[g.index.getX(j+1)])
      c.copy(pts[g.index.getX(j+2)])
      normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize()
      a.applyMatrix4(view); b.applyMatrix4(view); c.applyMatrix4(view)
      if (a.z>1 || b.z>1 || c.z>1 || a.z< -1 || b.z< -1 || c.z< -1) continue
      if (Math.min(a.x,b.x,c.x)>1 || Math.max(a.x,b.x,c.x)<-1 ||
          Math.min(a.y,b.y,c.y)>1 || Math.max(a.y,b.y,c.y)<-1) continue
      if ((b.x-a.x)*(c.y-a.y)<(b.y-a.y)*(c.x-a.x) && m.side===0) continue
      color.copy(m.color)
      if(m.vertexColors && g.attributes.color) color.fromBufferAttribute(g.attributes.color,g.index.getX(j))
      if (tint) color.multiply(tint)
      color.multiplyScalar(.62+.65*Math.max(0,normal.dot(light)))
      raster(a,b,c,color.getHex())
    }
  }
  return {
    domElement:canvas,
    setPixelRatio(){},
    setSize(w,h){canvas.width=w;canvas.height=h},
    setAnimationLoop(fn) {
      let last=-100
      function tick(now) {
        if(now-last>50){fn(now);last=now}
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    },
    render(scene,camera) {
      const w=canvas.width,h=canvas.height
      scene.updateMatrixWorld()
      camera.updateMatrixWorld()
      view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      if (!w || !h) return
      if (!screen || screen.width!==w || screen.height!==h) {
        screen=ctx.createImageData(w,h)
        depth=new Float32Array(w*h)
        pixels=new Uint32Array(screen.data.buffer)
      }
      depth.fill(1)
      const bg=scene.background?.getHex()
      pixels.fill(bg===undefined?0:0xff000000 | (bg>>16) | (bg&0xff00) | ((bg&255)<<16))
      scene.traverseVisible(o=>{
        if (!o.isMesh) return
        if (!o.isInstancedMesh) return draw(o,o.matrixWorld)
        const tint=new Color()
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix)
          o.getColorAt(i,tint)
          draw(o,matrix.premultiply(o.matrixWorld),tint)
        }
      })
      ctx.putImageData(screen,0,0)
    }
  }
}
