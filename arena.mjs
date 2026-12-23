// The room owns points, protection and respawns. Clients never report victims or scores.
export function arena(peers,broadcast) {
  const fighters=new Map(),timers=new Map()
  let enabled=false,winner=null
  const playing=()=>enabled&&!winner
  function snapshot() {
    return {pk:enabled,winner,fighters:[...fighters.values()]}
  }
  function notify(event={}) {broadcast({t:'battle',...snapshot(),...event})}
  function cancel(id) {
    clearTimeout(timers.get(id));timers.delete(id)
  }
  function protect(f) {
    cancel(f.id)
    f.shield=true
    timers.set(f.id,setTimeout(()=>{
      timers.delete(f.id)
      f.shield=false
      notify()
    },2000))
  }
  function join(p) {
    if(!enabled)return
    const f={id:p.id,hp:100,score:0,downs:0,shield:false}
    fighters.set(p.id,f)
    if(playing())protect(f)
  }
  function leave(id) {
    cancel(id);fighters.delete(id)
  }
  function reset(on) {
    for(const id of timers.keys())cancel(id)
    fighters.clear()
    enabled=on;winner=null
    if(on)for(const p of peers.values())join(p)
  }
  function mayShoot(p) {
    if(!enabled)return true
    const f=fighters.get(p.id)
    return playing()&&f?.hp>0&&p.state?.armed
  }
  function fire(id) {
    const f=fighters.get(id)
    if(f?.shield) {cancel(id);f.shield=false;notify()}
  }
  function vulnerable(p,shooter) {
    const f=fighters.get(p.id)
    return p.id!==shooter&&p.state?.walk&&f?.hp>0&&!f.shield
  }
  // Sweep each travelled segment against three overlapping spheres on the frog.
  // The endpoint is already clipped by the shooter's terrain and building trace.
  function intercept(id,from,dir,start,end) {
    let nearest=null
    for(const p of peers.values()) {
      if(!vulnerable(p,id))continue
      const [x,y,z]=p.state.p
      for(const h of [.46,1,1.53]) {
        const a=x-from[0],b=y+h-from[1],c=z-from[2]
        const along=a*dir[0]+b*dir[1]+c*dir[2]
        const d2=a*a+b*b+c*c-along*along
        if(d2>.65**2)continue
        const half=Math.sqrt(.65**2-d2),distance=Math.max(start,along-half)
        if(along+half<start||distance>end||nearest&&distance>=nearest.distance)continue
        nearest={id:p.id,distance}
      }
    }
    return nearest
  }
  function hit(shooter,point,direct) {
    const attacker=fighters.get(shooter.id)
    if(!playing()||!attacker)return
    const hits=[]
    for(const p of peers.values()) {
      if(!vulnerable(p,shooter.id))continue
      const f=fighters.get(p.id),[x,y,z]=p.state.p
      const distance=Math.hypot(x-point[0],y+1-point[1],z-point[2])
      const amount=p.id===direct?60:Math.min(50,Math.round((5.5-distance)*12))
      if(amount<=0)continue
      const loss=Math.min(f.hp,amount)
      f.hp-=loss
      hits.push({id:p.id,loss,down:!f.hp})
      if(f.hp)continue
      f.downs++;attacker.score++
      p.state=null
      timers.set(p.id,setTimeout(()=>{
        f.hp=100
        protect(f)
        notify({respawn:p.id})
      },3000))
    }
    if(attacker.score>=5) {
      winner={id:shooter.id,name:shooter.name}
      for(const id of timers.keys())cancel(id)
      for(const f of fighters.values())f.shield=false
    }
    if(hits.length)notify({attacker:shooter.id,hits})
  }
  return {join,leave,reset,snapshot,mayShoot,fire,intercept,hit,
    get enabled(){return enabled},get finished(){return !!winner},
    down:id=>fighters.get(id)?.hp===0}
}
