import * as T from 'three'

// Barrel points down local -Z, like the avatar and camera.
function launcherModel() {
  const gun=new T.Group()
  const navy=0x203347,teal=0x17a58e,orange=0xff722c,white=0xfff0cc,dark=0x0b1626
  const materials=new Map()
  function part(geometry,color,z,y=0,x=0) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({
      color,roughness:.52,metalness:.12,emissive:color,emissiveIntensity:.13
    }))
    const mesh=new T.Mesh(geometry,materials.get(color))
    mesh.position.set(x,y,z)
    gun.add(mesh)
    return mesh
  }
  function tube(color,z,length,radius,back=radius) {
    return part(new T.CylinderGeometry(radius,back,length,32).rotateX(-Math.PI/2),color,z)
  }
  tube(teal,-.04,1.34,.144)
  tube(navy,-.73,.3,.162)
  tube(orange,-.88,.16,.205,.168)
  tube(white,-.936,.045,.207)
  tube(dark,-.962,.01,.163)
  tube(navy,.53,.21,.157,.21)
  tube(orange,.692,.126,.21,.228)
  tube(navy,.764,.03,.21)
  tube(dark,.782,.012,.159)
  tube(teal,.791,.011,.106)
  tube(dark,.799,.01,.077)
  for(const z of [-.54,.355]) {
    tube(white,z,.108,.152)
    tube(navy,z,.052,.157)
  }
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4
    part(new T.BoxGeometry(.035,.056,.014),white,.784,.185*Math.cos(a),.185*Math.sin(a)).rotation.z=-a
  }
  const block=(color,z,y,w,h,d)=>part(new T.BoxGeometry(w,h,d),color,z,y)
  block(navy,-.39,-.204,.105,.22,.11).rotation.x=.12
  block(orange,-.395,-.166,.116,.058,.12)
  block(navy,-.32,.161,.064,.1,.097)
  block(navy,-.32,.226,.103,.071,.165)
  block(orange,-.232,.226,.081,.05,.015)
  const stars=[]
  for(const side of [-1,1]) {
    const star=new T.Shape()
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5,r=i%2?.052:.111
      star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
    }
    star.closePath()
    const badge=part(new T.ExtrudeGeometry(star,{depth:.021,bevelEnabled:false}),white,-.07,0,side*.132)
    badge.rotation.y=side*Math.PI/2
    stars.push(badge)
  }
  const fittings=gun.children.length
  tube(0x53603b,-1.03,.22,.187,.117)
  tube(0x707649,-1.28,.29,.032,.187)
  tube(0x252928,-1.45,.055,.021,.036)
  block(dark,-.025,-.199,.089,.235,.093).rotation.x=.22
  for(let i=0;i<5;i++)tube(0x333830,.034+i*.058,.031,.15)
  const field=new Map([[navy,0x29302b],[teal,0x57613d],[orange,0x40473f],[white,0x97906d]])
  function switchModel(on) {
    stars.forEach(s=>s.visible=!on)
    gun.children.slice(fittings).forEach(s=>s.visible=on)
    for(const [color,mat] of materials) {
      mat.color.set(on?field.get(color)??color:color)
      mat.emissive.copy(mat.color)
      mat.emissiveIntensity=on?.035:.13
      mat.metalness=on?.35:.12
    }
  }
  return {gun,switchModel}
}

// A single reusable shell and particle batch keep repeated launches bounded.
export function launcher(scene,camera,avatar,onImpact) {
  const {gun,switchModel}=launcherModel(),shell=new T.Group()
  const nose=new T.Mesh(new T.ConeGeometry(.102,.24,16).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xff5523}))
  const body=new T.Mesh(new T.CylinderGeometry(.098,.098,.31,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xfff4ad}))
  const flame=new T.Mesh(new T.ConeGeometry(.085,.51,12).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0xff9827}))
  nose.position.z=-.27
  flame.position.z=.39
  shell.add(body,nose,flame)
  const count=78,particles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),count)
  particles.frustumCulled=false
  particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(shell,particles)
  if(camera)scene.add(camera)
  const spark=new T.Object3D(),origin=new T.Vector3(),direction=new T.Vector3(),hit=new T.Vector3()
  const palette=[0xff7134,0xffef76,0x4cffda,0xff6297,0x70caff,0xfffbec]
  const rays=Array.from({length:count},(_,i)=>{
    const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=i*2.4
    return new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(.55+Math.random()*.55)
  })
  const axis=new T.Vector3(0,0,1)
  const rotations=rays.map(v=>new T.Quaternion().setFromUnitVectors(axis,v.clone().normalize()))
  let onLaunch,onAim,networkShot=false
  let traveled,range,burstTime,cooldown,kick,impact,destructive=false
  function reset() {
    gun.visible=shell.visible=particles.visible=false
    burstTime=cooldown=kick=0
  }
  function setMode(on) {
    reset()
    destructive=on
    switchModel(on)
    body.material.color.setHex(on?0x414838:0xfff4ad)
    nose.material.color.setHex(on?0x697149:0xff5523)
  }
  setMode(false)
  function aim(pitch) {
    const shoulder=avatar.visible,parent=shoulder?avatar:camera
    if(gun.parent!==parent)parent.add(gun)
    gun.visible=true
    if(shoulder) {
      gun.scale.setScalar(1)
      gun.position.set(.441,1.455,kick*.14)
      gun.rotation.set(T.MathUtils.clamp(-pitch,-.53,.57)+kick*.14,0,0)
    } else {
      gun.scale.setScalar(.6)
      gun.position.set(Math.min(.27,camera.aspect*.31),-.244,-.53+kick*.05)
      gun.rotation.set(.1+kick*.08,.12,0)
    }
  }
  function shoot(nav,focus) {
    // Aim through the reticle, then check the offset barrel's path for nearer cover.
    camera.getWorldDirection(direction)
    const sight=nav.trace(focus,direction,destructive?140:70)
    const aimDistance=onAim?.(focus,direction,sight.distance)??sight.distance
    hit.copy(focus).addScaledVector(direction,aimDistance)
    origin.copy(avatar.position)
    origin.y+=1.44
    const muzzle=gun.localToWorld(new T.Vector3(0,0,destructive?-1.49:-.98))
    direction.subVectors(muzzle,origin).normalize()
    const length=origin.distanceTo(muzzle)
    const reach=nav.trace(origin,direction,length)
    origin.addScaledVector(direction,reach.distance)
    if(reach.type) {
      range=0
      impact=reach
    } else {
      direction.subVectors(hit,origin).normalize()
      range=aimDistance<sight.distance?Math.min(140,origin.distanceTo(hit)+sight.distance-aimDistance):origin.distanceTo(hit)
      const path=nav.trace(origin,direction,range+.01)
      impact=path.type?path:aimDistance<sight.distance?{}:sight
      if(path.type)range=path.distance
    }
    networkShot=onLaunch?.({from:origin.toArray(),to:origin.clone().addScaledVector(direction,range).toArray(),
      normal:impact.normal?.toArray()??[0,1,0],type:impact.type??'miss'})??false
    launch()
  }
  function launch() {
    shell.position.copy(origin)
    shell.quaternion.setFromUnitVectors(new T.Vector3(0,0,-1),direction)
    traveled=burstTime=0
    cooldown=.72
    kick=1
    shell.visible=particles.visible=true
    for(let i=0;i<18;i++)particles.setColorAt(i,new T.Color(i<4?0xffbe41:destructive?0xc0bcb2:0xfff6df))
    particles.instanceColor.needsUpdate=true
  }
  function advance(dt) {
    traveled=Math.min(range,traveled+dt*(destructive?74:47))
    shell.position.copy(origin).addScaledVector(direction,traveled)
    if(traveled>=range) {
      shell.visible=false
      if(destructive) {
        particles.visible=false
        if(!networkShot && impact?.type)onImpact?.(shell.position,impact)
        return
      }
      burstTime=.92
      particles.count=count
      for(let i=0;i<count;i++)particles.setColorAt(i,new T.Color(palette[i%palette.length]))
      particles.instanceColor.needsUpdate=true
      return
    }
    particles.count=Math.min(18,Math.floor(traveled/.31)+1)
    spark.quaternion.identity()
    for(let i=0;i<particles.count;i++) {
      spark.position.copy(shell.position).addScaledVector(direction,-.21-i*.31)
      spark.position.y+=i*i*.0009
      spark.scale.setScalar(.145*(1-i/19))
      spark.updateMatrix()
      particles.setMatrixAt(i,spark.matrix)
    }
    particles.instanceMatrix.needsUpdate=true
  }
  function burst(dt) {
    burstTime=Math.max(0,burstTime-dt)
    const t=1-burstTime/.92,size=T.MathUtils.clamp((range+3)*.235,1.4,6.8)
    particles.visible=burstTime>0
    for(let i=0;i<count;i++) {
      spark.position.copy(shell.position).addScaledVector(rays[i],size*t*(2-t))
      spark.position.y+=size*(.15-.44*t)*t
      const radius=size*(.05+.016*Math.sin(i+19*t))*(1-t)
      spark.quaternion.copy(rotations[i])
      spark.scale.set(radius,radius,radius*(1+3.8*(1-t)))
      spark.updateMatrix()
      particles.setMatrixAt(i,spark.matrix)
    }
    particles.instanceMatrix.needsUpdate=true
  }
  function update(dt,pitch,nav,focus,fire) {
    cooldown=Math.max(0,cooldown-dt)
    kick=Math.max(0,kick-dt*4.4)
    aim(pitch)
    if(fire && !cooldown && !shell.visible)shoot(nav,focus)
    if(shell.visible)advance(dt)
    if(burstTime)burst(dt)
  }
  function replay({from,to,play}) {
    if(play!==destructive)setMode(play)
    origin.fromArray(from)
    direction.fromArray(to).sub(origin)
    range=direction.length()
    direction.normalize()
    networkShot=true
    launch()
  }
  function follow(dt,pitch,armed) {
    gun.visible=armed
    if(armed)aim(pitch)
    cooldown=Math.max(0,cooldown-dt)
    kick=Math.max(0,kick-4.4*dt)
    if(shell.visible)advance(dt)
    if(burstTime)burst(dt)
  }
  function dispose(){
    const materials=new Set()
    for(const root of [shell,particles,gun]) {
      root.removeFromParent()
      root.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material)}})
    }
    for(const m of materials)m.dispose()
    particles.dispose()
  }
  function finish(){shell.visible=particles.visible=false;burstTime=0}
  return {reset,setMode,update,replay,follow,finish,dispose,set onAim(fn){onAim=fn},set onLaunch(fn){onLaunch=fn},get busy(){return !!(cooldown||particles.visible)},get ready(){return !cooldown&&!shell.visible}}
}
