import {readFileSync} from 'node:fs'
import {CatmullRomCurve3,Vector3} from 'three'

const read=file=>JSON.parse(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'))
const {buildings,origin,scale,westGate}=read('site.json')
const [width,,controls]=read('routes.json')[0]
const curve=new CatmullRomCurve3(controls.map(([x,z])=>new Vector3(x,0,z)))
const count=Math.ceil(curve.getLength()*scale/.7)
const center=curve.getSpacedPoints(count)
const verge=side=>center.map((p,i)=>{
  const a=center[Math.max(0,i-1)],b=center[Math.min(count,i+1)]
  const dx=b.x-a.x,dz=b.z-a.z
  const n=side*(width/2+3.65)/scale/Math.hypot(dx,dz)
  return [p.x-n*dz,p.z+n*dx]
})
const campus=verge(1),dorms=verge(-1)
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
function clip(points,measure,lo,hi) {
  const out=[]
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],u=measure(a),v=measure(b)
    const start=Math.max(0,Math.min((lo-u)/(v-u),(hi-u)/(v-u)))
    const end=Math.min(1,Math.max((lo-u)/(v-u),(hi-u)/(v-u)))
    if(u===v) {
      if(u<lo||u>hi) continue
      if(!out.length) out.push(a)
      out.push(b)
    } else if(end>start) {
      if(!out.length) out.push(lerp(a,b,start))
      out.push(lerp(a,b,end))
    }
  }
  return out
}
const byZ=(points,south,north)=>clip(points,([,z])=>z,north,south)
const byX=(points,west,east)=>clip(points,([x])=>x,west,east)
const anchor=type=>buildings.find(b=>b[0]===type).slice(1)
const [bx,bz,ba]=anchor('bridge')
const [wx,wz,wa]=anchor('gate')
const rad=deg=>deg*Math.PI/180
const acrossBridge=([x,z])=>scale*((z-bz)*Math.cos(rad(ba))-(x-bx)*Math.sin(rad(ba)))
const southOfBridge=points=>clip(points,acrossBridge,5.1,Infinity)
const northOfBridge=points=>clip(points,acrossBridge,-Infinity,-5.1)
const westPier=u=>[wx+u*Math.cos(rad(wa))/scale,wz+u*Math.sin(rad(wa))/scale]

// Walk south to north, then east along the red route. Returns meet the gate
// structures while the vehicle, pedestrian and footbridge openings stay clear.
const spans=[
  ['campus-south',southOfBridge(byZ(campus,1300,740))],
  ['west-south',[...northOfBridge(byZ(campus,820,730)),westPier(westGate.wallEnds[1])],false,true],
  ['west-to-middle',[westPier(westGate.wallEnds[0]),...byX(byZ(campus,563,-150),0,1068),[1086,28],[1101.7,49]],true],
  ['middle-to-east',[[1201.5,49],[1215,27],...byX(campus,1233,1905),[1924,23],[1935.5,37.5]]],
  ['east-frontage',[[2032.8,45],[2043,19],...byX(campus,2060,2200)]],
  ['yuxian',byZ(dorms,1255,1118)],
  ['yucheng-south',southOfBridge(byZ(dorms,1045,740))],
  ['yucheng-north',northOfBridge(byZ(dorms,830,567))],
]
const bay=3.48
function spaced(points) {
  const dist=[0]
  for(let i=1;i<points.length;i++) dist.push(dist[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const length=dist.at(-1)
  const n=Math.max(1,Math.round(length*scale/bay))
  let j=1
  return Array.from({length:n+1},(_,i)=>{
    const s=i/n*length
    while(j<dist.length-1 && dist[j]<s) j++
    return lerp(points[j-1],points[j],(s-dist[j-1])/(dist[j]-dist[j-1]))
  })
}
const world=point=>point.map((v,i)=>Number(((v-origin[i])*scale).toFixed(4)))
const rows=spans.map(([id,points,skipFirst=false,skipLast=false])=>({
  id,skipFirst,skipLast,points:spaced(points).map(world)
}))
const road=curve.getSpacedPoints(Math.ceil(curve.getLength()*scale/4)).map(({x,z})=>world([x,z]))
console.log(JSON.stringify({bay,rows,road}))
