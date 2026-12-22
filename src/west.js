import {local,offset,west,westGate,X,Z} from './site'

// Actuate the same hinged leaves and sliding lattice that are in the Blender file.
export function westEntrance(library,scene,m) {
  const {pedestrian:ped,gateHalf:half,gateFolded:folded}=westGate
  const moving=(name,u,v=0)=>{
    const part=library.getObjectByName(name).clone()
    const [x,z]=offset(west,u,v)
    part.position.set(x,.075,z)
    part.rotation.y=west.angle
    part.traverse(mesh=>{if(mesh.isMesh)mesh.receiveShadow=true})
    scene.add(part)
    return part
  }
  const fence=moving('west-fold',half),drive=moving('west-drive',-half)
  const wings=[-1,1].map(side=>moving('west-wing',ped+side*.81))
  // Keep a mutable collision rectangle for the fence and each moving wing.
  function barrier(){
    const box={round:false}
    m.obstacles.push(box)
    return (u,v,w,d,h,a=0)=>{
      const [x,z]=offset(west,u,v)
      Object.assign(box,{x,z,w:w/2,d:d/2,h,angle:west.angle+a})
    }
  }
  const fenceBlock=barrier(),leaves=[barrier(),barrier()]
  let foot=0,vehicle=0
  function position(){
    const length=2*half-vehicle*(2*half-folded)
    fence.scale.x=length/(2*half)
    const [x,z]=offset(west,half-length,0)
    drive.position.set(x,.075,z)
    fenceBlock(half-length/2-.1,0,length+.23,.66,1.7)
    for(const [i,side] of [-1,1].entries()){
      const turn=(i?Math.PI:0)+side*foot*Math.PI/2
      const [x,z]=offset(west,ped+side*.81,0)
      wings[i].position.set(x,.075,z)
      wings[i].rotation.y=west.angle+turn
      leaves[i](ped+side*.81+.4*Math.cos(turn),-.4*Math.sin(turn),.8,.085,.97,turn)
    }
  }
  position()
  return function updateGate(player,dt){
    const [u,v]=player?local(west,player.x,player.z):[Infinity,Infinity]
    const advance=(value,open,seconds)=>Math.max(0,Math.min(1,value+(open?1:-1)*dt/seconds))
    const nextFoot=advance(foot,Math.abs(u-ped)<1.75 && Math.abs(v)<4.8,.31)
    const nextVehicle=advance(vehicle,Math.abs(u)<half+.45 && Math.abs(v)<8.6,1.05)
    if(foot===nextFoot && vehicle===nextVehicle)return false
    foot=nextFoot;vehicle=nextVehicle
    position()
    return true
  }
}

export function westDetails(m){
  const sign=(text,u,h,v,w,d,ink='#ffffff',bg='',back=false)=>{
    const [x,z]=offset(west,u,v)
    m.sign(text,x,h,z,w,d,ink,bg,west.angle+(back?Math.PI:0))
  }
  const {booth}=westGate
  sign('湖北理工学院 · 西门',booth,2.65,1.38,2.38,.34)
  sign('西门值班室',booth,.66,1.29,1.65,.37)
  sign('校园公告',-8.8,2.11,.5,1.38,.26)
  sign('西门',booth,2.65,-2.06,1,.34,'#ffffff','',true)
  for(const s of [-1,1]){
    sign('进校',westGate.pedestrian+s*.99,.58,.89,.29,.17)
    sign('出校',westGate.pedestrian+s*.99,.58,-.89,.29,.17,'#ffffff','',true)
  }
  for(const v of [-1.6,2.2,5.7]) {
    const [x,z]=offset(west,westGate.pedestrian,v)
    m.add('light',x,2.59,z,.8,.04,.12,'#f9f4e2',west.angle)
    m.add('pool',x,.096,z,4,1,4,0xffdc9b)
  }
}

export function westGround(ctx){
  // Keep the yellow keep-clear box outside; the two zebra crossings align
  // with the post office doors and the campus stair landing, respectively.
  ctx.save()
  ctx.translate(west.x,west.z)
  ctx.rotate(-west.angle)
  ctx.fillStyle='#747779'
  ctx.fillRect(-4.45,0,8.9,7.5)
  ctx.fillStyle='#c9bdab'
  ctx.fillRect(westGate.pedestrian-1.83,-7,3.66,17)
  ctx.save()
  ctx.beginPath();ctx.rect(-4.3,.3,8.6,6.75);ctx.clip()
  ctx.strokeStyle='#f2c45d';ctx.lineWidth=.18
  ctx.strokeRect(-4.21,.39,8.42,6.57)
  ctx.beginPath()
  for(let i=-12;i<13;i+=2.4)for(const side of [-1,1]){
    ctx.moveTo(i,0);ctx.lineTo(i+side*7.2,7.2)
  }
  ctx.stroke();ctx.restore()
  ctx.fillStyle='#fff7df'
  ctx.fillRect(-3.8,-5.55,7.6,.34)
  for(const side of [-1,1])ctx.fillRect(side*3.65-.09,-5.4,.18,5.4)
  ctx.fillStyle='#f2c45d'
  ctx.fillRect(-.08,-4.8,.16,3.4)
  ctx.restore()
  for(const [u,v] of [[500,632.58],[502,750],[503,865]]){
    ctx.save();ctx.translate(X(u),Z(v));ctx.fillStyle='#f2eddd'
    for(let i=-6;i<=6;i++)ctx.fillRect(i*.82-.225,-1.82,.45,3.64)
    ctx.restore()
  }
}
