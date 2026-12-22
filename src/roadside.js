import barriers from './barriers.json'

// The same pier centres place the linked meshes in Blender and the instances here.
const {bay,rows}=barriers.roadside
const panels=[],piers=[]
for(const {points,skipFirst,skipLast} of rows) {
  const last=points.length-1
  for(const [i,[x,z]] of points.entries()) {
    const [a,b]=points[Math.max(0,i-1)]
    const [c,d]=points[Math.min(last,i+1)]
    if(i) {
      const length=Math.hypot(x-a,z-b)
      panels.push({x:(x+a)/2,z:(z+b)/2,angle:Math.atan2(b-z,x-a),length,scale:length/bay})
    }
    if((i===0&&skipFirst)||(i===last&&skipLast)) continue
    piers.push({x,z,angle:Math.atan2(b-d,c-a),scale:1})
  }
}
export const roadside={'roadside-panel':panels,'roadside-pier':piers}

export function nearWall(x,z,r) {
  return panels.some(p=>{
    const dx=x-p.x,dz=z-p.z
    if(Math.abs(dx)>r+2||Math.abs(dz)>r+2) return false
    const c=Math.cos(p.angle),s=Math.sin(p.angle)
    return Math.abs(dx*c-dz*s)<p.length/2+r && Math.abs(dx*s+dz*c)<r
  })
}
