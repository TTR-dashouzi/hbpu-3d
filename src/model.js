import * as T from 'three'

// Batch static geometry by shape. The avatar and moving gates remain separate.
export function modeling(scene) {
  let seed = 12467
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const shapes = {
    box: new T.BoxGeometry(), cylinder: new T.CylinderGeometry(.5,.5,1,20),
    leaf: new T.IcosahedronGeometry(.5,1), rock: new T.DodecahedronGeometry(.5,0),
    fir: new T.ConeGeometry(.5,1,9), disc: new T.CylinderGeometry(.5,.5,1,56),
    cloud: new T.SphereGeometry(.5,14,9), pane: new T.BoxGeometry(),
    light: new T.BoxGeometry(), shadow: new T.PlaneGeometry().rotateX(-Math.PI/2),
    pool: new T.PlaneGeometry().rotateX(-Math.PI/2),
    hill: new T.IcosahedronGeometry(.5,2), bush: new T.IcosahedronGeometry(.5,0)
  }
  const material = new T.MeshLambertMaterial({ flatShading: true })
  const glass = new T.MeshLambertMaterial()
  const light = new T.MeshLambertMaterial()
  const smooth = new T.MeshLambertMaterial()
  const soft = document.createElement('canvas')
  soft.width = soft.height = 64
  const ctx = soft.getContext('2d')
  const g = ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(255,255,255,0.48)')
  g.addColorStop(.5,'rgba(255,255,255,0.24)')
  g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0,0,64,64)
  const shade = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(soft), transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1
  })
  const pool = new T.MeshBasicMaterial({
    map:shade.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  })
  // Contact shadows and light pools share one radial mask.
  shade.color.setHex(0x213f54)
  const batches = new Map()
  const dummy = new T.Object3D()
  const colorCache = new Map()
  const obstacles = []
  function add(key,x,y,z,w,h,d,color,ry=0,rx=0,rz=0) {
    if (!batches.has(key)) batches.set(key, [])
    dummy.position.set(x,y,z)
    dummy.rotation.set(rx,ry,rz,'YXZ')
    dummy.scale.set(w,h,d)
    dummy.updateMatrix()
    if (!colorCache.has(color)) colorCache.set(color,new T.Color(color))
    batches.get(key).push([dummy.matrix.clone(),colorCache.get(color)])
  }
  const box = (...a) => add('box',...a)
  const pane = (...a) => add('pane',...a)
  const cylinder = (x,y,z,w,h,c,d=w,ry=0) => add('cylinder',x,y,z,w,h,d,c,ry)
  const disc = (x,y,z,w,h,c,d=w) => add('disc',x,y,z,w,h,d,c)
  const shadow = (x,z,w,d=w,y=.12) => add('shadow',x,y,z,w,1,d,0xffffff)
  function line(x,z,ex,ez,y,width,c,h=.04) {
    box((x+ex)/2,y,(z+ez)/2,Math.hypot(ex-x,ez-z)+.015,h,width,c,Math.atan2(z-ez,ex-x))
  }
  function ring(x,z,r,y,c,width=.1,start=0,end=2*Math.PI) {
    const n = Math.ceil(12*(end-start))
    for(let i=0;i<n;i++) {
      const a = start + (end-start)*i/n
      const b = start + (end-start)*(i+1)/n
      line(x+r*Math.cos(a),z+r*Math.sin(a),x+r*Math.cos(b),z+r*Math.sin(b),y,width,c)
    }
  }
  function block(x,z,w,d,h=20,round=false,angle=0) { obstacles.push({x,z,w:w/2,d:d/2,h,round,angle}) }
  function sign(text,x,y,z,w,h,ink,bg='',rot=0) {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = Math.floor(1024*h/w)
    const p = c.getContext('2d')
    if(bg) { p.fillStyle = bg; p.fillRect(0,0,c.width,c.height) }
    p.textAlign='center'
    p.textBaseline='middle'
    p.font = `bold ${Math.floor(Math.min(c.height*.83,950/text.length))}px "Microsoft YaHei",sans-serif`
    p.fillStyle=ink
    Array.from(text).forEach((char,i)=>p.fillText(char,(i+.5)*c.width/text.length,c.height*.51))
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const face = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true}))
    face.userData.trim=true
    face.position.set(x,y,z)
    face.rotation.y=rot
    scene.add(face)
  }
  function finish() {
    for (const [key,items] of batches) {
      const mat = ({pane:glass,light,shadow:shade,cloud:smooth,pool})[key] || material
      const group = new T.InstancedMesh(shapes[key],mat,items.length)
      items.forEach(([m,c],i)=>{ group.setMatrixAt(i,m); group.setColorAt(i,c) })
      group.castShadow = !['shadow','pane','light','hill','cloud','pool'].includes(key)
      group.receiveShadow = !['shadow','light','cloud','hill','pool'].includes(key)
      group.name=key
      group.userData.trim=true
      scene.add(group)
    }
    batches.clear()
    colorCache.clear()
  }
  return { add,box,pane,disc,cylinder,line,ring,shadow,rand,block,sign,finish,obstacles,
    illumination(t) {
      glass.emissive.setRGB(.006+t*.58,.04+t*.29,.055+t*.04)
      light.emissive.setRGB(.14+t*2,.12+t*1.26,.08+t*.34)
      shade.opacity = 1-.48*t
      pool.visible=!!t
      pool.opacity=.9*t
    } }
}
