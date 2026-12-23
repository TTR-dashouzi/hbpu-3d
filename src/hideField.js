// All positions and half extents are in metres relative to the centre of the plaza.
import site from './site.json' with {type:'json'}
import {teachingParts,teachingGarden} from './teaching.js'
const u=1147,v=227
export const field={x:(u-site.origin[0])*site.scale,z:(v-site.origin[1])*site.scale,yaw:0,w:65,d:50}
export const worldPoint=(x,z)=>[field.x+x,field.z+z]
export const localPoint=(x,z)=>[x-field.x,z-field.z]
export const floorAt=({x,z})=>Math.abs(x)<15.5&&Math.abs(z)<33?.145:.075
export const rules={prep:40,search:240,cooldown:1.2}
export const types=[
  {name:'蓝色轿车',w:1,d:2.07,h:1.5},
  {name:'白色面包车',w:1.04,d:2.2,h:2.05},
  {name:'木长椅',w:1.05,d:.35,h:.95},
  {name:'花箱',w:.76,d:.41,h:1.05},
  {name:'回收桶',w:.39,d:.37,h:1.13},
  {name:'路锥',w:.34,d:.34,h:.86},
  {name:'自贩机',w:.6,d:.55,h:1.94},
  {name:'自行车',w:.37,d:.94,h:1.14},
  {name:'电动车',w:.42,d:.96,h:1.21},
  {name:'快递三轮',w:.72,d:1.39,h:1.81},
  {name:'出租车',w:1,d:2.07,h:1.72},
  {name:'快递柜',w:1.32,d:.4,h:2.06},
  {name:'公告栏',w:1.18,d:.32,h:2.21},
  {name:'消防栓',w:.39,d:.29,h:.94},
  {name:'施工栏',w:1,d:.36,h:1.12},
  {name:'警示柱',w:.26,d:.26,h:.84},
  {name:'指路牌',w:.74,d:.28,h:2.25},
  {name:'蓝铁桶',w:.42,d:.42,h:1.02},
  {name:'课桌',w:.72,d:.42,h:.81},
  {name:'椅子',w:.31,d:.31,h:.94},
  {name:'纸箱',w:.47,d:.39,h:.67},
  {name:'行李箱',w:.35,d:.24,h:1.14},
  {name:'遮阳伞',w:1.25,d:1.25,h:2.54},
  {name:'盆栽',w:.56,d:.56,h:1.58}
]
export const shape=p=>p.type<0?{w:.37,d:.37,h:2}:types[p.type]
export const reach=4.2
export const buildings=[],walls=[]
const obstacles=[]
function block(x,z,w,d,round=false){obstacles.push({x,z,w,d,round})}
for(const [type,a,b,,label] of site.buildings) {
  const plan=site.teaching[type]
  if(!plan)continue
  const x=(a-u)*site.scale,z=(b-v)*site.scale
  buildings.push({x,z,label})
  for(const [dx,dz,w,d,round] of teachingParts(plan))
    walls.push({x:x+dx,z:z+dz,w:w/2+.2,d:d/2+.2,round})
  walls.push({x:x+19.6*plan.mirror,z:z+plan.stair[1]+(plan.drum?.36:-.36),w:.62,d:1.25})
  for(const [dx,dz] of teachingGarden(plan))block(x+dx*plan.mirror,z+dz,.2,.2,true)
}
obstacles.push(...walls)
block(0,-27,2.375,1.775)
for(const sign of [-1,1]) {
  block(sign*15.67,25,.82,7.5)
  for(const i of [-4,-2,-1,2,3,4])block(sign*14.34,i*7.32,1.11,2.31)
}
// Roadside trunks from the campus planting layout, rounded to the nearest cm.
const roadside=[
  [-60.55,-35.31],[-7.48,-41.67],[16.66,-42.36],[24.68,-42.57],[32.69,-42.8],
  [40.73,-43.05],[48.78,-43.35],[56.86,-43.7],[64.96,-44.13],[-7.11,-41.02],
  [-58.63,34.79],[-10.39,35.94],[-2.38,36.09],[5.61,36.23],[13.6,36.37],
  [46.21,37.3],[53.13,37.72],[57.54,36.88],[60.24,28.88],[62.47,23.12],
  [63.04,17.24],[62.5,10.24],[61.5,2.48],[60.62,-5.01],[59.16,-12.58],
  [59.4,-31.55],[62.44,-40.02],[58.9,-36.48],[58.9,-30.54],[58.9,-24.6],
  [58.9,-18.66],[58.9,5.1],[62,8.07],[58.9,11.04],[62,14.01],
  [58.9,16.98],[58.9,22.92],[62,25.89]
]
for(const [x,z] of roadside)block(x,z,.31,.31,true)
function overlaps(b,x,z,w,d) {
  const a=Math.abs(b.x-x)-w,c=Math.abs(b.z-z)-d
  if(a>=b.w||c>=b.d)return false
  return !b.round||Math.max(0,a)**2+Math.max(0,c)**2<b.w*b.w
}
export function fits(p,props) {
  const {w,d}=shape(p)
  if(Math.abs(p.x)+w>field.w||Math.abs(p.z)+d>field.d)return false
  for(const b of obstacles)if(overlaps(b,p.x,p.z,w,d))return false
  for(const b of props) {
    if(b===p)continue
    const size=shape(b)
    if(Math.abs(b.x-p.x)<size.w+w+.08&&Math.abs(b.z-p.z)<size.d+d+.08)return false
  }
  return true
}
// A search cannot reach through a corner or the round halls.
function obscured(p,x,z) {
  const n=Math.ceil(Math.hypot(x,z)/.12)
  return walls.some(b=>{
    if(!overlaps(b,p.x+x/2,p.z+z/2,Math.abs(x/2),Math.abs(z/2)))return false
    for(let i=1;i<n;i++)if(overlaps(b,p.x+x*i/n,p.z+z*i/n,0,0))return true
    return false
  })
}
export function nearest(p,props,yaw) {
  const dx=-Math.sin(yaw-field.yaw),dz=-Math.cos(yaw-field.yaw)
  let best=null,score=Infinity
  for(const b of props) {
    if(b===p)continue
    const {w,d}=shape(b),x=b.x-p.x,z=b.z-p.z
    const dist=Math.hypot(Math.max(0,Math.abs(x)-w),Math.max(0,Math.abs(z)-d))
    if(dist>reach)continue
    const dot=(x*dx+z*dz)/Math.max(.01,Math.hypot(x,z))
    if(dot<.28&&dist>.85)continue
    const rank=dist+3*(1-dot)
    if(rank<score&&!obscured(p,x,z)){score=rank;best=b}
  }
  return best
}
export function moveInField(p,dx,dz,props) {
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16))
  for(let j=0;j<n;j++) {
    const x=p.x,z=p.z
    p.x+=dx/n
    if(!fits(p,props))p.x=x
    p.z+=dz/n
    if(!fits(p,props))p.z=z
  }
}

// Clusters leave the middle of the plaza and the east–west crossing open.
// Random choices share a footprint budget, so even the largest mix fits.
export function layout(random=Math.random) {
  const props=[]
  for(const sign of [-1,1]) {
    const put=(x,z,...pool)=>props.push({x:x*sign,z,type:pool[Math.floor(random()*pool.length)%pool.length]})
    const bikes=(x,z,n)=>{for(let i=0;i<n;i++)put(x+i*1.32,z,...(i<2?[7+i]:[7,8]))}
    const seat=(x,z)=>{put(x,z,2);put(x+2,z,3,4,23)}
    const cafe=(x,z)=>{
      put(x,z,22);put(x+2.5,z,18);put(x+2.5,z-1.1,19);put(x+2.5,z+1.1,19);put(x+3.9,z,21,20)
    }
    const parcels=(x,z)=>{put(x,z,11);put(x+2.25,z,6);put(x+3.8,z,20);put(x+4.95,z,20,21)}
    // Plaza seating, information boards, and stalls, clear of the spawn rows.
    for(const z of [-29,-8,7,26]) {
      seat(6.8,z);put(11,z,12,16,6);put(10.6,z+1.6,4,23,3)
    }
    cafe(6,3.15);cafe(6.6,13)
    put(10.9,-22,16);put(11,-18.4,13);put(10.5,-14,23)
    put(5.5,32,12);put(8.1,32,3);put(10,32,4)
    // J1/J2 courtyards and the covered cycle racks.
    bikes(18.3,21,5);bikes(18.3,31,4)
    parcels(26,16);put(33.5,16.8,9);put(36.1,16,4);put(42,16,12)
    cafe(28,24);cafe(37,25)
    seat(26,31);seat(35,32.5);seat(40,21)
    put(43,28,23);put(43,31,13);put(23,24.5,16);put(21,27,4)
    // J3/J4 recessed gardens between the round hall and the teaching wing.
    bikes(26,-19.1,5);parcels(36.5,-25.9)
    seat(25,-25);seat(30,-25.6);seat(35,-19.1)
    put(43.6,-24,13);put(42.8,-19.5,23);put(20,-24,12);put(20,-20.5,4)
    // Keep two clear walking lanes along the crossing between the buildings.
    for(const x of [19,32,46]) {
      put(x,-3.3,16,6,12);put(x+1.7,-3.3,4,5);seat(x+3.45,-3.3)
      put(x+1,.3,15);put(x+3,.3,15);put(x+5,.3,15)
    }
    // Parking bays with a service aisle on each side of campus.
    for(const z of [-46.5,43.5]) {
      for(const [i,x] of [12,15.3,18.6,27,30.3,33.6,42,45.3,48.6,52,55.3].entries())
        put(x,z,...(i<4?[[0],[1],[10],[9]][i]:[0,1,9,10]))
      for(const x of [8,22,38,58]){put(x,z,5);put(x+1.55,z,14,17)}
      put(25.35,z,17);put(4,z,16)
    }
    for(const z of [-35,-26,-15,-6,3,12,21,30]) {
      put(57.2,z,13,4,5,17);put(57.2,z+1.7,15,5)
    }
    for(const z of [-30,-19,-10,0,33])put(63.4,z,0,1,9,10)
    put(60.5,-48.4,14);put(62.5,-48.4,17);put(61.2,45,14);put(63,45,5)
  }
  return props
}
