import site from './site.json'
import barriers from './barriers.json'
import routes from './routes.json'

export const {origin,scale,courts,wisdomPlaza,westGate}=site
export const X=u=>(u-origin[0])*scale
export const Z=v=>(v-origin[1])*scale
export const px=x=>x/scale+origin[0]
export const py=z=>z/scale+origin[1]
export const rad=a=>a*Math.PI/180
export const roads=routes.map(([width,type,pts])=>({width,type,pts:pts.map(([u,v])=>[X(u),Z(v)])}))
export const fields=site.fields.map(([u,v,a,s])=>({x:X(u),z:Z(v),angle:rad(a),s}))
export const blocks=site.buildings.map(([type,u,v,a,label])=>{
  const [w,d]=site.footprints[type]
  const plan=site.teaching[type]
  const parts=[]
  if(plan) {
    for(const key of ['spine','wing','stair','return']) {
      if(!plan[key]) continue
      const [cx,cv,pw,pd]=plan[key]
      parts.push([cx*plan.mirror,cv,pw,pd,false])
    }
    if(plan.drum) {
      const [cx,cv,r]=plan.drum
      parts.push([cx*plan.mirror,cv,r*2,r*2,true])
    }
  }
  const survey=site.survey[type]
  const volumes=barriers[type]
  return {type,u,v,x:X(u),z:Z(v),angle:-rad(a),label,w,d,plan,parts,survey,volumes,bridge:site.bridges[type]}
})
export const west=blocks.find(b=>b.type==='gate')
export const bridge=blocks.find(b=>b.type==='bridge')
export const clinicBridge=blocks.find(b=>b.type==='clinicBridge')
const bridges=blocks.filter(b=>b.bridge)
// Project each exported tread or sloping slab onto the map. Cache the plane
// coefficients once; walking only tests triangles around the current footstep.
for(const b of bridges) {
  b.walkMesh=[]
  for(const p of b.volumes.panels) {
    const points=Array.from({length:4},(_,i)=>p.slice(i*3,i*3+3))
    for(const [i,j,k] of [[0,1,2],[0,2,3]]) {
      const [a,q,c]=[points[i],points[j],points[k]]
      const dx=q[0]-a[0],dz=q[1]-a[1],ex=c[0]-a[0],ez=c[1]-a[1]
      const inv=1/(dx*ez-dz*ex)
      b.walkMesh.push({x:a[0],z:a[1],h:a[2],
        ax:ez*inv,az:-ex*inv,bx:-dz*inv,bz:dx*inv,
        dh:q[2]-a[2],dk:c[2]-a[2]})
    }
  }
}
export function nearBridge(x,z,r=0) {
  return bridges.some(b=>{
    const [u,v]=local(b,x,z)
    return Math.abs(u)<b.w/2+(b.bridge.rampRun||12)+r && Math.abs(v)<24+r
  })
}
function bridgeHeight(x,z) {
  for(const b of bridges) {
    if(Math.abs(x-b.x)>50||Math.abs(z-b.z)>38) continue
    const [u,v]=local(b,x,z)
    for(const t of b.walkMesh) {
      const dx=u-t.x,dz=v-t.z
      const a=dx*t.ax+dz*t.az
      if(a<-.000001||a>1.000001) continue
      const k=dx*t.bx+dz*t.bz
      if(k>=-.000001&&a+k<=1.000001) return t.h+a*t.dh+k*t.dk
    }
  }
  return 0
}
export function local(b,x,z) {
  const c=Math.cos(b.angle),s=Math.sin(b.angle)
  return [(x-b.x)*c-(z-b.z)*s,(x-b.x)*s+(z-b.z)*c]
}
export function offset(b,dx,dz) {
  const c=Math.cos(b.angle),s=Math.sin(b.angle)
  return [b.x+dx*c+dz*s,b.z-dx*s+dz*c]
}
export function hill(x,z) {
  const mound=(u,v,w,d,h)=>h*Math.max(0,1-((x-X(u))/w)**2-((z-Z(v))/d)**2)**2
  const inside=mound(1192,753,82,81,22)+mound(1343,943,126,102,36)+
    mound(1849,1047,240,90,43)+mound(1374,1303,105,91,37)+mound(2185,239,24,46,12)
  const edge=Math.min(1,Math.max(0,(Math.abs(x)-457)/123,(Math.abs(z-16)-266)/112))
  return inside+edge*edge*(62+23*Math.sin(x*.037+z*.018)+15*Math.cos(z*.041-x*.026)+9*Math.sin(x*.063-z*.03))
}
export const wisdom=blocks.find(b=>b.type==='wisdom')
// Distances are measured outwards from the tower centre, towards the east gate.
function plazaHeight(x,z) {
  const p=wisdomPlaza,u=Math.abs(x-wisdom.x),v=wisdom.z-z
  if(v<p.rear || v>p.front || u>p.width/2) return 0
  const inset=Math.min(p.front-v,p.width/2-u)
  const level=Math.min(p.tiers,1+Math.floor(inset/p.tread))
  const steps=u<p.doorWidth/2?Math.max(0,p.doorSteps-Math.floor((v-p.rear)/p.doorTread)):0
  return level*p.rise+steps*p.doorRise
}
export function surface(x,z,previous=Infinity) {
  const plaza=plazaHeight(x,z)
  if(plaza) return .075+plaza
  const deck=bridgeHeight(x,z)
  if(deck && deck-previous<2.5) return .075+deck
  if(Math.abs(x-X(1147))<15.5 && Math.abs(z-Z(227))<33) return .145
  for(const f of fields) {
    const [a,b]=local(f,x,z)
    if(Math.hypot(a,Math.max(0,Math.abs(b)-19*f.s))<18.4*f.s) return .18
  }
  return hill(x,z)+.075
}
