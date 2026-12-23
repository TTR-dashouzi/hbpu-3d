// The campus renderer and the room use identical footprints for the J buildings.
export function teachingParts(plan) {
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
  return parts
}
export const teachingGarden=plan=>plan.drum?[[-3,2,5.1],[2,-3.5,5.7],[12,2.7,4.2]]:
  [[-3,1,6.9],[2,11,7.8],[12,10,7.1],[-3,14,6.4],[13,1,5.8]]
