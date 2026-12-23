import {field as huntField} from './hideField'
import * as T from 'three'
import { $, icon, drawUI, buttonState, panelContent } from './ui'
import { places } from './places'
import { inputs,navigation } from './motion'
import { multiplayer } from './multiplayer'
import { world } from './world'
import {X,Z,px,py,fields} from './site'

const view=$('view')
drawUI()
$('ui').insertAdjacentHTML('beforeend','<div id="loader">正在载入湖北理工学院…</div>')
world(view).then(game=>{
  start(game)
  requestAnimationFrame(()=>$('loader')?.remove())
}).catch(error=>{
  console.error(error)
  $('ui').innerHTML='<div class="glass" style="margin:15vh auto;padding:28px;max-width:420px;border-radius:18px"><h2>无法加载 3D 校园</h2><p>请使用开启了图形加速的 Chrome 或 Edge 打开，并刷新页面。</p></div>'
})

function start(game) {
  const {camera,avatar,weapon,damage,effects}=game
  let armed=false,firePending=false,play=false,pk=false
  const nav=navigation(game.obstacles,damage)
  for(const place of places) Object.assign(place,nav.landing(place))
  const clamp=T.MathUtils.clamp
  const direction=new T.Vector3(),target=new T.Vector3(),point=new T.Vector3()
  const desired={x:0,z:0,height:1.2,yaw:.32,pitch:.72,distance:240}
  let current={...desired}
  let walking=false,eyes=false,flight=false,selected=-1,mode='',night=false,showTags=true,nearest=-1
  let dirty=true,shadow=true,paused=false,lift=0,vy=0,last=0,toastTimer
  const message=text=>{
    $('toast').textContent=text
    $('toast').hidden=false
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>$('toast').hidden=true,2400)
  }
  function homeDistance() {
    return Math.max(825,Math.min(2160,1630/camera.aspect))
  }
  function equip(on) {
    armed=on
    firePending=false
    weapon.reset()
    document.body.classList.toggle('armed',on)
    $('equip').setAttribute('aria-pressed',String(on))
    $('equip').querySelector('span').textContent=on?'收起':'火箭筒'
    $('fire').disabled=false
    if(!on) {
      game.pose(0,0,lift>0)
      if(!eyes)desired.pitch=Math.max(desired.pitch,-.115)
    }
    dirty=true
  }
  function toggleWeapon() {
    if(walking && !room.hunt.active && !room.blocked && !$('reference').open) equip(!armed)
  }
  function setPlay(on) {
    play=on
    weapon.setMode(on||pk)
    $('play').setAttribute('aria-pressed',String(on))
    $('play').title=pk?'切换地形和建筑破坏':on?'关闭娱乐玩法，切回烟花火箭筒':'开启娱乐玩法，破坏地形和建筑'
    $('ammo').querySelector('span').textContent=on?'普通火箭筒':'烟花火箭筒'
    equip(walking && (on || pk || armed))
  }
  function restore(announce=true) {
    weapon.reset()
    firePending=false
    effects.clear()
    damage.restore()
    $('repair').hidden=true
    const pos=avatar.position
    pos.y=nav.surface(pos.x,pos.z,pos.y)+lift
    // A repaired wall may now cover the player. Move to the nearest free side.
    if(nav.occupied(pos.x,pos.z,pos.y+.045)) {
      const {entry:[x,z]}=nav.landing({entry:[pos.x,pos.z],anchor:pos.toArray(),yaw:current.yaw},places[4])
      pos.set(x,nav.surface(x,z),z)
      flight=false
      lift=vy=0
    }
    dirty=shadow=true
    if(announce)message('地面和建筑已恢复')
  }
  function fire() {
    if(armed && !room.blocked && !mode && !$('reference').open && weapon.ready)firePending=true
  }
  function panel(next='') {
    mode=next
    $('panel').hidden=!mode
    $('list').setAttribute('aria-expanded',mode==='list')
    $('panel').innerHTML=mode?panelContent(mode,selected,walking):''
    $('panel').scrollTop=0
    dirty=true
  }
  function overview() {
    selected=-1
    Object.assign(desired,{yaw:0,pitch:camera.aspect<1?1.23:1.02,distance:homeDistance(),x:0,z:2,height:1.2})
    panel()
  }
  function arrive(n) {
    weapon.reset()
    firePending=false
    const p=places[n]
    const [x,z]=p.entry
    flight=false
    avatar.position.set(x,nav.surface(x,z),z)
    avatar.rotation.y=p.yaw
    lift=vy=0
    const pitch={plum:-.105,智慧大楼:-.11,cherry:-.03,yi:-.11,east:0,'east-circle':-.038,west:.015}[p.id]
    Object.assign(desired,{x,z,yaw:p.yaw,pitch:eyes?-.055:(pitch??.095),distance:5.65})
    current={...desired}
    game.pose(0,0,false)
    shadow=true
    panel()
    $('toast').hidden=true
  }
  function switchMode(walk,n=4) {
    if(!walk){flight=false;lift=vy=0;if(play&&!room.connected)setPlay(false);equip(false)}
    walking=walk
    camera.fov=walk?(eyes?70:55):37
    camera.updateProjectionMatrix()
    avatar.visible=walk
    document.body.classList.toggle('walk',walk)
    $('walk').setAttribute('aria-pressed',walk)
    $('orbit').setAttribute('aria-pressed',!walk)
    $('tags').hidden=walk
    $('eyes').hidden=!walk
    $('plus').parentNode.hidden=walk && eyes
    $('hint').querySelector('span').textContent=walk?'WASD 移动 · 双击空格起飞 · 点击画面转向':'拖动旋转 · 滚轮缩放 · 右键平移'
    $('near').hidden=true
    $('toast').hidden=true
    controls.clear()
    nearest=-1
    shadow=true
    if(walk) {arrive(n);if(play||pk)equip(true)}
    else {
      overview()
      current={...desired}
    }
  }
  function focus(n) {
    selected=n
    if(walking) {arrive(n);return}
    const [x,,z]=places[n].anchor
    const wide=innerWidth>760
    const id=places[n].id
    const square=id==='square'
    const teaching=/^J[1-4]$/.test(id)
    const yaw=places[n].bearing ?? (square?-2.18:teaching?({J1:2.16,J2:-2.16,J3:1.14,J4:-1.14})[id]:id==='gate'?-2.92:.16)
    const services=id==='west'||id==='west-bank'||id==='west-post'
    const shift=wide?(services?4:id==='wisdom-plaza'?2:square?11:10):0
    const eastView=id==='east'||id==='east-circle'
    Object.assign(desired,{
      yaw,pitch:places[n].pitch??(id==='医学院'?1.04:id==='west'?.72:services?.43:id==='wisdom-plaza'?.76:eastView?(id==='east'?.44:.88):square?.79:teaching?.52:places[n].bearing!=null?.5:.62),height:places[n].level ?? (square?5:teaching?8:1.2),
      distance:Math.max(places[n].view,(services?43:square?155:teaching?80:115)/camera.aspect),
      x:x-shift*Math.cos(yaw)+(wide?0:-19*Math.sin(yaw))-(id==='医学院'?32:0),
      z:z+(id==='east'?24:0)+shift*Math.sin(yaw)+(wide?0:-19*Math.cos(yaw))
    })
    panel('detail')
  }
  function zoom(factor) {
    if(room.hunt.active&&room.hunt.blocked)return
    if(walking && eyes) return
    desired.distance=walking?clamp(desired.distance*factor,2.65,13):clamp(desired.distance*factor,42,Math.max(322,homeDistance()*1.2))
  }
  const controls=inputs(view,{
    zoom,fire,equip:toggleWeapon,
    interact(type){room.hunt.interact(type)},
    huntPage(delta){room.hunt.turnPage(delta)},
    view(){if(walking) $('eyes').click()},
    pan(dx,dy) {
      if(walking) return
      const s=.68*desired.distance/innerHeight,c=Math.cos(desired.yaw),a=Math.sin(desired.yaw)
      desired.x=clamp(desired.x-s*(dx*c+dy*a),-449,449)
      desired.z=clamp(desired.z-s*(-dx*a+dy*c),-222,265)
    },
    turn(dx,dy) {
      desired.yaw-=dx*.006
      desired.pitch=room.hunt.active?clamp(desired.pitch+dy*.004,.12,1.18):clamp(desired.pitch+dy*.004,walking?(eyes?-1.25:armed?-.54:-.115):.21,walking?1.15:1.5)
    },
    jump(){if(walking && !room.hunt.active && !room.blocked && !flight && !lift && !vy) vy=6.6},
    flight(){
      if(!walking||room.hunt.active||room.blocked)return
      flight=!flight
      vy=0
      if(flight)lift=Math.max(lift,.35)
      message(flight?'飞行中 · 空格上升 · C 下降':'已关闭飞行')
      dirty=shadow=true
    },
    pointerLock(){message('鼠标视角已启用 · 按 Esc 结束')},
    cancel(){if(room.hunt.active||$('reference').open) return;if(mode) panel();else if(walking) switchMode(false);else overview()}
  })
  const paper=$('reference').querySelector('img')
  paper.onclick=e=>{
    const r=paper.getBoundingClientRect()
    const x=X((e.clientX-r.left)/r.width*2369),z=Z((e.clientY-r.top)/r.height*1280)
    $('reference').close()
    if(walking) switchMode(false)
    panel()
    selected=-1
    Object.assign(desired,{x,z,height:1.2,distance:Math.max(162,125/camera.aspect),yaw:0,pitch:.94})
  }
  $('ui').addEventListener('click',async e=>{
    const b=e.target.closest('button')
    if(!b) return
    // Mouse clicks must not leave the previous control bound to the jump key.
    if(e.detail>0) b.blur()
    if(room.hunt.active&&['eyes','play','repair','list','map','orbit','walk','reset','day','visit','near','help'].includes(b.id))return
    if(b.dataset.focus!=null) return focus(+b.dataset.focus)
    switch(b.id) {
      case 'play':
        panel()
        if(room.settings({play:!play}))break
        setPlay(!play)
        message(play?'普通火箭筒 · 可破坏地面和建筑':'已切回烟花火箭筒')
        break
      case 'repair':if(!room.settings({repair:true}))restore();break
      case 'equip':toggleWeapon();break
      case 'fire':fire();break
      case 'list':case 'help':panel(mode===b.id?'':b.id);break
      case 'close':panel();break
      case 'map':{
        const {x,z}=walking?avatar.position:current
        const mark=$('you')
        mark.style.left=px(x)/2369*100+'%'
        mark.style.top=py(z)/1280*100+'%'
        $('reference').showModal()
        mark.scrollIntoView({block:'center',inline:'center'})
        break
      }
      case 'closeMap':$('reference').close();break
      case 'eyes':
        eyes=!eyes
        camera.fov=eyes?70:55
        camera.updateProjectionMatrix()
        desired.pitch=eyes?-.055:.095
        buttonState('eyes',eyes?'walk':'eye',eyes?'切换第三人称':'切换第一人称')
        $('plus').parentNode.hidden=eyes
        dirty=shadow=true
        break
      case 'orbit':walking?switchMode(false):overview();break
      case 'walk':if(!walking) switchMode(true,selected>=0?selected:4);break
      case 'visit':switchMode(true,selected);break
      case 'near':selected=nearest;panel('detail');break
      case 'plus':zoom(.8);break
      case 'minus':zoom(1.25);break
      case 'north':desired.yaw=0;break
      case 'reset':walking?arrive(4):overview();break
      case 'tags':
        showTags=!showTags
        buttonState('tags',showTags?'hide':'eye',showTags?'隐藏地标':'显示地标')
        dirty=true
        break
      case 'day':
        if(!room.settings({night:!night}))setNight(!night)
        break
      case 'fullscreen':
        try {
          if(document.fullscreenElement) await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
        } catch {message('当前浏览器不支持全屏')}
        break
    }
  })
  document.onfullscreenchange=()=>buttonState('fullscreen',document.fullscreenElement?'shrink':'full',document.fullscreenElement?'退出全屏':'全屏浏览')
  if(!document.fullscreenEnabled) $('fullscreen').hidden=true
  function resize() {
    const old=homeDistance()
    game.resize()
    if(!walking && selected===-1) {
      if(Math.abs(desired.distance-old)<.01) overview()
      else desired.distance=clamp(desired.distance*homeDistance()/old,42,Math.max(322,homeDistance()*1.2))
    }
    dirty=true
  }
  window.addEventListener('resize',resize)
  function setNight(on) {
    night=on
    game.lighting(night)
    buttonState('day',night?'sun':'moon',night?'切换日景':'切换夜景')
    dirty=true
  }
  function impact(hit,changed,live) {
    const point=new T.Vector3().fromArray(hit.to),normal=new T.Vector3().fromArray(hit.normal)
    if(live)effects.blast(point,normal,hit.type)
    if(changed&&damage.impact(point,{type:hit.type,normal}))shadow=true
    $('repair').hidden=!damage.changed&&!effects.busy
    dirty=true
  }
  let moveSpeed=0
  const room=multiplayer(game,{
    message,impact,
    redraw(){dirty=true},
    pauseInput(){controls.clear();firePending=false},
    state(){return {p:avatar.position.toArray(),yaw:armed||room.hunt.active?current.yaw:avatar.rotation.y,pitch:current.pitch,
      speed:walking?moveSpeed:0,air:lift>0,armed,walk:walking}},
    beginHunt(role) {
      if($('reference').open)$('reference').close()
      if(eyes){eyes=false;buttonState('eyes','eye','切换第一人称')}
      switchMode(true);equip(false);restore(false)
      const field=huntField,watch=role==='watch'||role==='caught'
      moveSpeed=0;moving=false
      avatar.position.set(field.x,watch?9:.145,field.z)
      Object.assign(desired,{x:field.x,z:field.z,yaw:field.yaw+(role==='hide'?Math.PI:0),pitch:watch?1.03:.36,distance:watch?66:8.5})
      current={...desired}
    },
    endHunt(hits) {
      controls.clear()
      restore(false)
      for(const hit of hits)impact(hit,true,false)
      switchMode(true);setPlay(play)
      message('已回到校园漫游')
    },
    spawn(slot,downs) {
      if($('reference').open)$('reference').close()
      switchMode(true)
      const field=fields[0],angle=field.angle+[0,4,2,6,1,5,3,7][slot]*Math.PI/4
      const radius=9.5+downs%2*1.5
      const x=field.x+Math.sin(angle)*radius,z=field.z+Math.cos(angle)*radius
      avatar.position.set(x,nav.surface(x,z),z)
      const shoulder=eyes?0:Math.min(1.32,Math.max(5.65,Math.min(7,2.52/camera.aspect))*camera.aspect*.305)
      const yaw=angle+Math.asin(shoulder/(radius*2))
      avatar.rotation.y=yaw
      Object.assign(desired,{x,z,yaw,pitch:Math.atan2(eyes?.54:.44,radius*2)})
      current={...desired}
      moveSpeed=0
      equip(true)
      message(downs?'已复活 · 开火会解除保护':'东门体育场 · 先得 5 分获胜')
    },
    enter({night,play,self,damage:hits,pk:active}) {
      pk=active
      restore(false)
      for(const hit of hits)impact(hit,true,false)
      setNight(night)
      if(!play)equip(false)
      switchMode(true)
      const slot=self.color,yaw=current.yaw
      const side=slot%2?1:-1
      const offset=side*Math.ceil(slot/2)*1.04
      nav.move(avatar.position,Math.cos(yaw)*offset,-Math.sin(yaw)*offset,0)
      setPlay(play)
      message('已加入房间 · 打开联机面板查看成员')
    },
    settings(m) {
      if(m.night!==night)setNight(m.night)
      if(m.play!==play||m.round) {
        pk=m.pk
        setPlay(m.play)
        if(m.round)message('PK 已结束')
        else if(pk)message(play?'地形破坏已开启':'地形破坏已关闭')
        else message(play?'普通火箭筒 · 可破坏地面和建筑':'已切回烟花火箭筒')
      }
      if(m.repair)restore()
    },
    offline(){
      if(pk){pk=false;setPlay(play)}
      weapon.reset();firePending=false
      dirty=shadow=true
    }
  })
  game.resize()
  switchMode(false)
  function markers() {
    $('markers').hidden=walking||!showTags
    $('north').style.transform=`rotate(${-current.yaw}rad)`
    if(walking) {
      const pos=avatar.position
      let best=-1,dist=9
      places.forEach((p,i)=>{
        const d=Math.hypot(p.entry[0]-pos.x,p.entry[1]-pos.z)
        if(d<dist) {best=i;dist=d}
      })
      if(nearest!==best) {
        nearest=best
        if(best>=0) $('near').innerHTML=`${icon('pin')}${places[best].name}${icon('arrow')}`
      }
      $('near').hidden=best<0||!!mode
      return
    }
    if(!showTags) return
    const occupied=[]
    const narrow=innerWidth<=760
    const order=[...places.keys()].sort((a,b)=>(b===selected)-(a===selected))
    for(const i of order) {
      const el=$('p'+i)
      point.set(...places[i].anchor).project(camera)
      let x=(1+point.x)*innerWidth/2
      const y=(1-point.y)*innerHeight/2-18
      const w=(narrow?38:52)+places[i].name.length*(narrow?12:14.5)
      if(narrow && x>19 && x<innerWidth-19) x=clamp(x,w/2+6,innerWidth-w/2-6)
      const top=narrow?95:82
      const outside=(places[i].priority && i!==selected && current.distance>510) || point.z>1 || x<w/2+3 || x>innerWidth-w/2-3 || y<46 || y>innerHeight-82 ||
        (y<top+30 && (x<innerWidth*.23+w/2 || x>innerWidth-193-w/2)) ||
        (x>innerWidth-80-w/2 && y>innerHeight-350) ||
        (mode==='detail' && i!==selected && Math.abs(current.distance-desired.distance)<15)
      el.hidden=outside || occupied.some(p=>Math.abs(p.x-x)<(w+p.w)/2+7 && Math.abs(p.y-y)<51)
      if(!el.hidden) {
        el.classList.toggle('active',i===selected)
        el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`
        occupied.push({x,y,w})
      }
    }
  }
  let moving=false
  function updatePlayer(dt) {
    const {x,z}=controls.movement()
    const vertical=flight?controls.vertical():0
    const speed=moveSpeed=Math.hypot(x,z)
    if(speed||vertical||moving||lift||vy) {
      const c=Math.cos(current.yaw),s=Math.sin(current.yaw)
      const dx=(c*x+s*z)*dt,dz=(c*z-s*x)*dt
      if(flight) {
        lift=clamp(lift+vertical*4.2*dt,0,28)
      } else if(lift||vy) {
        vy-=16*dt
        lift=Math.max(0,lift+vy*dt)
        if(!lift) vy=0
      }
      if(room.hunt.active)room.hunt.move(dx,dz)
      else nav.move(avatar.position,dx,dz,lift)
      if(speed && !armed) {
        const angle=Math.atan2(-dx,-dz)-avatar.rotation.y
        avatar.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*20))
      }
      moving=speed>0
      game.pose(dt,speed,lift>0)
      dirty=true
    }
  }
  function render(now) {
    requestAnimationFrame(render)
    const dt=Math.min(.08,(now-last)/1000)
    last=now
    if(paused) return
    for(const key in current) {
      let diff=desired[key]-current[key]
      if(key==='yaw') diff=Math.atan2(Math.sin(diff),Math.cos(diff))
      if(Math.abs(diff)<.0001) {current[key]=desired[key];continue}
      current[key]+=diff*(1-Math.exp(-dt*(walking?19:9)))
      dirty=true
    }
    if(game.updateGate(walking?avatar.position:null,dt)) dirty=true
    if(walking&&!room.blocked) updatePlayer(dt)
    if(room.update(now,dt,current.yaw))dirty=true
    if(effects.busy || armed && !room.blocked && (firePending||weapon.busy)) dirty=true
    if(!dirty) return
    const {yaw,pitch,distance,x,z}=current
    direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    let radius=distance
    if(walking) {
      target.copy(avatar.position)
      // Lower the focus at close zoom so the location button stays below the feet.
      target.y+=eyes?1.64:Math.min(1.4,distance*.285)
      if(armed) {
        avatar.rotation.y=yaw
        game.grip(pitch)
        if(!eyes) {
          // Keep the shoulder and reticle apart, even on a narrow portrait screen.
          radius=Math.max(distance,Math.min(7,2.52/camera.aspect))
          const offset=Math.min(1.32,radius*camera.aspect*.305)
          target.x+=Math.cos(yaw)*offset
          target.z-=Math.sin(yaw)*offset
          target.y+=.14
        }
      }
      game.footShadow.position.set(avatar.position.x,avatar.position.y-lift+.035,avatar.position.z)
      game.footShadow.material.opacity=walking && !eyes?Math.max(0,.74-lift*.31):0
      radius=eyes?.01:nav.clearance(target,direction,room.hunt.active?Math.max(5,radius):radius)
      avatar.visible=!room.hunt.active && !room.down && !eyes && radius>1.04
    } else target.set(x,current.height,z)
    game.footShadow.visible=walking && avatar.visible
    camera.position.copy(target).addScaledVector(direction,radius)
    const near=walking?.12:Math.max(1,radius*.085)
    if(camera.near!==near) {
      camera.near=near
      camera.updateProjectionMatrix()
    }
    camera.lookAt(target)
    camera.updateMatrixWorld()
    if(armed && !room.blocked) {
      weapon.update(dt,pitch,nav,target,firePending)
      firePending=false
      if($('fire').disabled===weapon.ready)$('fire').disabled=!weapon.ready
    }
    if(effects.busy) {
      effects.update(dt)
      $('repair').hidden=!damage.changed && !effects.busy
      if(walking && damage.changed)nav.move(avatar.position,0,0,lift)
    }
    game.render(shadow,radius)
    markers()
    room.project(walking)
    dirty=shadow=false
  }
  document.onvisibilitychange=()=>{
    paused=document.hidden
    controls.clear()
    dirty=true
  }
  requestAnimationFrame(render)
}
