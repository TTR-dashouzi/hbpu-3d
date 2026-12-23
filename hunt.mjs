import {layout,types,field,floorAt,rules,localPoint,worldPoint,nearest,fits,moveInField} from './src/hideField.js'

// Only the room knows which prop belongs to whom. The seeker receives anonymous
// scenery, and no view at all during the initial hiding phase.
export function hideGame(peers,send,{prep=rules.prep*1000,search=rules.search*1000}={}) {
  let round=0,phase='',until=0,timer,seeker,winner='',props=[],nextCheck=0
  const roles=new Map(),items=new Map(),moved=new Map()
  const role=id=>roles.get(id)||'watch'
  const alive=()=>[...roles.values()].filter(r=>r==='hide').length
  function snapshot(id) {
    if(!phase)return null
    const who=role(id)
    const blind=phase==='prep'&&who==='seek'
    const visible=blind?[]:props.map(({x,z,type,slot})=>({x,z,type,slot}))
    return {round,phase,remaining:Math.max(0,until-Date.now()),winner,seeker,alive:alive(),
      role:who,roles:[...roles],mine:items.get(id)?.slot,props:visible}
  }
  function sync(epoch,damage) {
    for(const [ws,p] of peers)send(ws,{t:'hunt',epoch,damage,hunt:snapshot(p.id)})
  }
  function finish(team) {
    clearTimeout(timer);phase='over';until=0;winner=team;sync()
  }
  function stop() {
    clearTimeout(timer);phase='';props=[];until=nextCheck=0;winner=''
    roles.clear();items.clear();moved.clear()
  }
  function start() {
    if(peers.size<2)return false
    const all=[...peers.values()]
    const index=all.findIndex(p=>p.id===seeker)
    seeker=all[(index+1)%all.length].id
    stop();round++;phase='prep';until=Date.now()+prep
    props=layout()
    let j=0
    for(const p of all) {
      const seek=p.id===seeker
      const x=[0,-4,4,-8,8,-6,6][j]
      const item=seek?{x:0,z:20,type:-1}:{x,z:j<5?-19.7:-13.1,type:[0,2,3,4,5,6,1][j++]}
      roles.set(p.id,seek?'seek':'hide');items.set(p.id,item);props.push(item)
      const [wx,wz]=worldPoint(item.x,item.z)
      p.state={p:[wx,floorAt(item),wz],yaw:seek?field.yaw:field.yaw+Math.PI,pitch:0,speed:0,walk:true,air:false,armed:false}
    }
    for(let i=props.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));[props[i],props[j]]=[props[j],props[i]]
    }
    props.forEach((item,i)=>item.slot=i)
    timer=setTimeout(()=>{
      phase='search';until=Date.now()+search;sync()
      timer=setTimeout(()=>finish('hide'),search)
    },prep)
    return true
  }
  function leave(id) {
    if(!phase)return
    const item=items.get(id)
    props=props.filter(p=>p!==item);items.delete(id);roles.delete(id);moved.delete(id)
    if(phase!=='over'&&(id===seeker||!alive()))finish(id===seeker?'hide':'seek')
    else sync()
  }
  function move(ws,p,v,now) {
    const item=items.get(p.id)
    if(!item||phase==='over'||role(p.id)==='seek'&&phase==='prep')return
    const [x,z]=localPoint(v.p[0],v.p[2])
    const elapsed=Math.max(0,now-(moved.get(p.id)??now-200))
    const max=Math.min(3,(elapsed+35)*(p.id===seeker?.011:.0075))
    let dx=x-item.x,dz=z-item.z
    const scale=Math.min(1,max/(Math.hypot(dx,dz)||1))
    const before=[item.x,item.z]
    moveInField(item,dx*scale,dz*scale,props)
    moved.set(p.id,now)
    const [wx,wz]=worldPoint(item.x,item.z)
    p.state={...v,p:[wx,floorAt(item),wz],walk:true,air:false,armed:false}
    const correct=Math.hypot(item.x-x,item.z-z)>.05
    if(before[0]===item.x&&before[1]===item.z&&!correct&&p.id!==seeker)return
    for(const [other,viewer] of peers) {
      if((other===ws&&!correct)||(phase==='prep'&&viewer.id===seeker))continue
      send(other,{t:'piece',round,slot:item.slot,x:item.x,z:item.z,...(p.id===seeker?{yaw:v.yaw,speed:v.speed}:{})})
    }
  }
  function interact(ws,p,m,now) {
    if(!phase||phase==='over'||m.round!==round)return
    const item=items.get(p.id)
    if(!item)return
    const tell=msg=>send(ws,{t:'notice',msg})
    if(p.id!==seeker) {
      const old=item.type
      const next=Number.isInteger(m.type)?m.type:(old+1)%types.length
      if(next<0||next>=types.length)return
      item.type=next
      if(!fits(item,props)) {item.type=old;return tell('这里放不下，换个空位再变身')}
      for(const [other,viewer] of peers) {
        if(phase==='prep'&&viewer.id===seeker)continue
        send(other,{t:'piece',round,slot:item.slot,x:item.x,z:item.z,type:next})
      }
      return
    }
    if(phase!=='search'||now<nextCheck)return
    const target=nearest(item,props,p.state.yaw)
    if(!target)return tell('靠近可疑物品，面向它再搜查')
    const found=[...items].find(([,piece])=>piece===target)
    nextCheck=now+rules.cooldown*1000
    send(ws,{t:'checked',found:!!found,wait:rules.cooldown*1000})
    if(!found)return
    const [id]=found
    roles.set(id,'caught');items.delete(id);props=props.filter(b=>b!==target)
    if(!alive())finish('seek')
    else sync()
  }
  return {start,stop,sync,snapshot,move,interact,leave,get active(){return !!phase}}
}
