import { $ } from './ui'
import { surface as baseSurface,local } from './site'
import { Vector3 } from 'three'

export function navigation(obstacles,damage) {
  const surface=(x,z,previous)=>damage.heightAtPoint(x,z,baseSurface(x,z,previous))
  const props=obstacles.filter(b=>!b.structure)
  function occupied(x,z,y,r=.34,items=obstacles) {
    if(x< -454 || x>452 || z< -224 || z>270) return true
    for(const b of items) {
      let dx=Math.abs(x-b.x),dz=Math.abs(z-b.z)
      if(dx>b.w+b.d+r || dz>b.w+b.d+r) continue
      if(b.angle) [dx,dz]=local(b,x,z).map(Math.abs)
      if(y>=b.h || y<b.base || dx>b.w+r || dz>b.d+r) continue
      if(b.structure && damage.open(x,y,z,r+.12))continue
      if(!b.round || dx*dx+dz*dz < (b.w+r)**2) return true
    }
    return false
  }
  function move(pos,dx,dz,lift) {
    const n=Math.ceil(Math.hypot(dx,dz)/.18)
    let floor=surface(pos.x,pos.z,pos.y)
    const clear=(x,z)=>{
      const next=surface(x,z,floor)
      if(Math.abs(next-floor)>=.38 || occupied(x,z,next-.075+lift+.12)) return false
      floor=next
      return true
    }
    for(let i=0;i<n;i++) {
      if(clear(pos.x+dx/n,pos.z)) pos.x+=dx/n
      if(clear(pos.x,pos.z+dz/n)) pos.z+=dz/n
    }
    pos.y=floor+lift
  }
  function clearance(eye,v,limit) {
    for(let d=.35;d<limit;d+=.22) {
      const x=eye.x+v.x*d, z=eye.z+v.z*d
      const y=eye.y+v.y*d
      if(occupied(x,z,y,.16) || y<surface(x,z,y)+.12) return Math.max(.28,d-.28)
    }
    return limit
  }
  // Use real triangles for facades; sample terrain and moving obstacles only
  // up to the nearest intact face, including shots through an earlier hole.
  function trace(start,dir,limit) {
    const wall=damage.trace(start,dir,limit)
    for(let d=0;d<(wall?.distance??limit);d+=.12) {
      const x=start.x+dir.x*d,y=start.y+dir.y*d,z=start.z+dir.z*d
      if(y<=surface(x,z,y))return {type:'ground',distance:d,normal:new Vector3(0,1,0)}
      if(occupied(x,z,y,.08,props))return {type:'prop',distance:Math.max(0,d-.06),normal:dir.clone().negate()}
    }
    return wall ?? {distance:limit}
  }
  // Preserve the intended entrance when possible. Nearby walls, trees or short
  // gaps between buildings can otherwise put the camera inside another mesh.
  function landing(place,fallback) {
    const [u,v]=place.entry
    const [tx,,tz]=place.anchor
    for(let radius=0;radius<=25;radius++) {
      const samples=Math.max(1,radius*6)
      for(let i=0;i<samples;i++) {
        const x=u+radius*Math.cos(i*2*Math.PI/samples)
        const z=v+radius*Math.sin(i*2*Math.PI/samples)
        const ground=surface(x,z)
        if(occupied(x,z,ground,.82)) continue
        const yaw=radius?Math.atan2(x-tx,z-tz):place.yaw
        const eye={x,z,y:ground+1.4}
        if(clearance(eye,{x:Math.sin(yaw),z:Math.cos(yaw),y:.095},5.65)<5.65) continue
        if(occupied(x-1.2*Math.sin(yaw),z-1.2*Math.cos(yaw),ground)) continue
        return {entry:[x,z],yaw}
      }
    }
    if(fallback)return fallback
    throw new Error('未找到可站立位置：'+place.name)
  }
  return {surface,move,clearance,occupied,landing,trace}
}

export function inputs(view,actions) {
  const fingers = new Map(),keys=new Set()
  const stick=$('stick')
  let joyX=0,joyY=0,joyId,previous,lastSpace=-Infinity,mouseSession=false
  function pair() {
    const [a,b]=Array.from(fingers.values())
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  view.oncontextmenu=e=>e.preventDefault()
  view.onpointerdown=e=>{
    document.activeElement?.blur()
    if(e.button===0 && e.pointerType==='mouse') actions.fire()
    if(e.pointerType==='mouse' && document.body.classList.contains('walk')) {
      if(e.button===0 && !mouseSession) {
        mouseSession=true
        actions.pointerLock?.()
        try {view.requestPointerLock?.()?.catch(()=>{})} catch {}
      }
      // Locked mouse motion is already handled by document.mousemove.
      if(mouseSession || document.pointerLockElement===view)return
    }
    view.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey,button:e.button})
    if(fingers.size===2) previous=pair()
  }
  view.onpointermove=e=>{
    if(document.pointerLockElement===view)return
    const p=fingers.get(e.pointerId)
    if(!p) {
      if(mouseSession&&e.pointerType==='mouse')actions.turn(e.movementX,e.movementY)
      return
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    p.x=e.clientX; p.y=e.clientY
    if(fingers.size===2) {
      const next=pair()
      if(next.d>2 && previous.d>2) actions.zoom(previous.d/next.d)
      actions.pan(next.x-previous.x,next.y-previous.y)
      previous=next
    } else if(fingers.size===1) {
      if(p.pan) actions.pan(dx,dy)
      else actions.turn(dx,dy)
    }
  }
  view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>fingers.delete(e.pointerId)
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===view)actions.turn(e.movementX,e.movementY)
  })
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement!==view) {
      mouseSession=false
      fingers.clear()
    }
  })
  view.onwheel=e=>{
    e.preventDefault()
    actions.zoom(Math.exp(Math.sign(e.deltaY)*Math.min(.24,Math.abs(e.deltaY)*(e.deltaMode?.05:.0016))))
  }
  function stickMove(e) {
    if(joyId!==e.pointerId) return
    const rect=stick.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const length=Math.max(32,Math.hypot(x,y))
    joyX=x/length;joyY=y/length
    stick.firstElementChild.style.transform=`translate(${joyX*32}px,${joyY*32}px)`
  }
  function resetStick(){
    joyId=null;joyX=joyY=0
    stick.firstElementChild.style.transform=''
  }
  stick.onpointerdown=e=>{
    joyId=e.pointerId
    stick.setPointerCapture(joyId)
    stickMove(e)
  }
  stick.onpointermove=stickMove
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=resetStick
  $('jump').onpointerdown=actions.jump
  function clear(){
    keys.clear();resetStick();fingers.clear();mouseSession=false;lastSpace=-Infinity
    if(document.pointerLockElement===view)document.exitPointerLock()
  }
  window.addEventListener('blur',clear)
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||$('lobby')?.open) return
    if(e.code==='Escape') {
      if(document.pointerLockElement===view||mouseSession) {
        if(document.pointerLockElement===view)document.exitPointerLock()
        mouseSession=false
        e.preventDefault()
        return
      }
      actions.cancel()
    }
    const walk=document.body.classList.contains('walk')
    if(e.ctrlKey) return
    if(walk&&!e.repeat&&e.code==='KeyE')actions.interact()
    if(walk&&!e.repeat&&['KeyQ','BracketLeft','BracketRight'].includes(e.code))actions.huntPage(e.code==='BracketLeft'?-1:1)
    if(walk&&!e.repeat&&/^Digit[1-6]$/.test(e.code))actions.interact(Number(e.code.at(-1))-1)
    if(walk && !e.repeat && e.code==='KeyR') actions.equip()
    if(walk && !e.repeat && e.code==='KeyF') actions.fire()
    if(e.code==='KeyV' && !e.repeat) actions.view()
    if(e.code==='Space') {
      if(!walk) return
      e.preventDefault()
      if(!e.repeat) {
        const now=performance.now()
        if(now-lastSpace<360) {
          lastSpace=-Infinity
          actions.flight()
        } else {
          lastSpace=now
          actions.jump()
        }
      }
    }
    if(e.code.startsWith('Arrow')) e.preventDefault()
    keys.add(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  const down = (...names)=>Number(names.some(k=>keys.has(k)))
  function movement() {
    const x=joyX+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')
    const z=joyY+down('KeyS','ArrowDown')-down('KeyW','ArrowUp')
    const speed=down('ShiftLeft','ShiftRight')?10.6:5.7
    const k=speed/Math.max(1,Math.hypot(x,z))
    return {x:x*k,z:z*k}
  }
  return {movement,vertical:()=>down('Space')-down('KeyC'),clear}
}
