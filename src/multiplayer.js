import {huntPanel} from './hunt'
import {battlePanel} from './battle'
import {Vector3} from 'three'
import {$} from './ui'
import {colors} from './naiwa'
import {px,py} from './site'

// Each peer owns its animation rig; only the server decides when a hit changes the map.
function remote(game,player,play) {
  const rig=game.guest(),{avatar,footShadow,weapon}=rig
  rig.tint(player.color)
  avatar.visible=footShadow.visible=false
  weapon.setMode(play)
  function label(parent,style) {
    const el=document.createElement('span')
    el.className=style
    el.textContent=player.name
    el.style.setProperty('--frog',colors[player.color])
    el.hidden=true
    parent.append(el)
    return el
  }
  const tag=label($('ui'),'peerName'),pin=label(document.querySelector('.paper'),'peerMap')
  const target=new Vector3(),screen=new Vector3()
  let state,changed=true
  function receive(next) {
    target.fromArray(next.p)
    if(!state?.walk || target.distanceToSquared(avatar.position)>100) {
      avatar.position.copy(target)
      avatar.rotation.y=next.yaw
    }
    state=next
    avatar.visible=state.walk
    footShadow.visible=state.walk&&!state.air
    pin.hidden=!state.walk
    pin.style.left=px(target.x)/2369*100+'%'
    pin.style.top=py(target.z)/1280*100+'%'
    changed=true
  }
  function update(dt) {
    if(!state)return false
    const busy=weapon.busy
    if(!changed&&!busy)return false
    changed=false
    if(state.walk) {
      const a=1-Math.exp(-dt*16),diff=state.yaw-avatar.rotation.y
      avatar.position.lerp(target,a)
      const delta=Math.atan2(Math.sin(diff),Math.cos(diff))
      avatar.rotation.y+=delta*a
      changed=!!state.speed||Math.abs(delta)>.002||avatar.position.distanceToSquared(target)>.00001
      footShadow.position.copy(avatar.position)
      footShadow.position.y+=.035
      rig.pose(dt,state.speed,state.air)
      if(state.armed)rig.grip(state.pitch)
    }
    weapon.follow(dt,state.pitch,state.walk&&state.armed)
    return true
  }
  function project(walking) {
    const {camera}=game
    screen.copy(avatar.position)
    screen.y+=2.22
    const far=walking&&camera.position.distanceToSquared(screen)>150*150
    screen.project(camera)
    tag.hidden=!avatar.visible||far||screen.z>1||screen.z< -1||Math.abs(screen.x)>1||Math.abs(screen.y)>1
    if(!tag.hidden)tag.style.transform=`translate(${Math.round((1+screen.x)*innerWidth/2)}px,${Math.round((1-screen.y)*innerHeight/2)}px) translate(-50%,-100%)`
  }
  function health(f) {
    tag.style.setProperty('--hp',(f?.hp??100)/100)
    tag.style.setProperty('--hpColor',f?.shield?'#76d4ff':f?.hp<=40?'#ff785e':'#45e2a8')
    if(f?.hp===0&&state)receive({...state,walk:false})
  }
  function dispose() {
    tag.remove();pin.remove();weapon.dispose();rig.dispose()
  }
  if(player.state)receive(player.state)
  return {player,avatar,health,receive,update,project,dispose,weapon,reset(on){weapon.setMode(on);changed=true}}
}

export function multiplayer(game,actions) {
  const lobby=$('lobby'),params=new URLSearchParams(location.hash.slice(1))
  const local=location.protocol==='file:',key=local?null:params.get('host')
  const players=new Map(),battle=battlePanel(players,actions)
  let socket,self,epoch,play=false,timeout,lastUpdate=0,lastState=''
  let beforeHunt=[]
  const hunt=huntPanel(game,actions,m=>{publish(performance.now(),true);send({...m,epoch})})
  const headline=key?'房主登录':'多人联机'
  $('roomTitle').textContent=headline
  $('roomIntro').textContent=local?'加入好友的房间，粘贴完整邀请链接即可。自己开服请双击「启动联机.cmd」。':key?'设置昵称进入校园，再复制好友邀请链接。请保留开服窗口。':'输入昵称，和朋友一起漫游校园。'
  $('addressRow').hidden=!local
  $('codeRow').hidden=local||!!key
  $('roomCode').value=local||key?'':params.get('room')||''
  $('nickname').value=key?'房主':''
  try { $('nickname').value=localStorage.getItem(key?'hbpu-host':'hbpu-name')||$('nickname').value }catch{}
  function status(text='') {
    $('roomStatus').hidden=!text
    $('roomStatus').textContent=text
  }
  function open() {
    actions.pauseInput()
    if(!lobby.open)lobby.showModal()
    if(!self)(local&&!$('address').value?$('address'):$('nickname')).focus()
  }
  function roster() {
    const list=$('roster'),n=players.size+1
    list.replaceChildren()
    hunt.updateControls(self.host,n,battle.active)
    $('occupancy').textContent=`${n} / 8 人`
    $('online').querySelector('span').textContent=`${n} 人`
    const all=[self,...Array.from(players.values(),r=>r.player)]
    const points=p=>battle.stats(p.id)?.score??0
    for(const p of all.sort((a,b)=>points(b)-points(a)||b.host-a.host||a.id-b.id)) {
      const item=document.createElement('li'),note=document.createElement('em')
      item.style.setProperty('--frog',colors[p.color])
      note.textContent=[p.host?'房主':'',p===self?'我':'',hunt.label(p.id)].filter(Boolean).join(' · ')
      const label=document.createElement('span')
      label.className='playerName';label.textContent=p.name
      item.append(label,note)
      const stats=battle.stats(p.id)
      if(stats) {
        const result=document.createElement('span')
        result.className='result'
        result.textContent=stats.score+' 分 · 倒地 '+stats.downs
        item.append(result)
      }
      list.append(item)
    }
  }
  function ready() {
    clearTimeout(timeout)
    $('connect').disabled=false
    $('connect').textContent=key?'进入房间':'加入房间'
  }
  function clear(reason='') {
    const old=socket,wasOnline=!!self
    socket=self=null
    old?.close()
    ready()
    status(reason)
    if(!wasOnline)return
    for(const peer of players.values())peer.dispose()
    players.clear()
    hunt.clear(beforeHunt)
    beforeHunt=[]
    battle.clear()
    game.tint(0)
    $('online').classList.remove('joined')
    $('online').querySelector('span').textContent='联机'
    $('joinForm').hidden=false
    $('members').hidden=true
    $('roomTitle').textContent=headline
    document.body.classList.remove('guest')
    actions.offline()
    if(reason)open()
    else {lobby.close();actions.message('已回到单机模式')}
  }
  function send(data) {
    if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))
  }
  function publish(now,force=false) {
    if(!self||hunt.blocked||battle.down||!force&&now-lastUpdate<70)return
    lastUpdate=now
    const packet=JSON.stringify({t:'state',epoch,state:actions.state()})
    if(packet!==lastState||force) {
      if(socket.readyState!==WebSocket.OPEN||socket.bufferedAmount>32768)return
      socket.send(packet)
      lastState=packet
    }
  }
  function welcome(m) {
    ready();status()
    self=m.self;epoch=m.epoch;play=m.play
    $('roomTitle').textContent='联机房间'
    $('online').classList.add('joined')
    document.body.classList.toggle('guest',!self.host)
    $('members').hidden=false
    $('joinForm').hidden=true
    $('codeLabel').textContent=m.code
    $('share').hidden=!self.host
    $('links').replaceChildren(...m.invites.map(url=>new Option(new URL(url).host,url)))
    $('links').hidden=m.invites.length<=1
    $('shareUrl').value=$('links').value
    try {localStorage.setItem(self.host?'hbpu-host':'hbpu-name',self.name)}catch{}
    for(const p of m.peers)players.set(p.id,remote(game,p,play||m.pk))
    game.tint(self.color)
    battle.display(m,self)
    actions.enter(m)
    if(m.pk&&!m.winner)actions.spawn(self.color,0)
    if(m.hunt){beforeHunt=m.damage;hunt.display(m.hunt)}
    publish(performance.now(),true)
    roster()
    if(self.host&&!m.pk&&!m.hunt) {
      $('shareHelp').textContent=m.invites.every(u=>new URL(u).hostname==='127.0.0.1')?'当前只有本机地址。连接局域网后请重新开服，生成朋友能访问的邀请链接。':'同一 Wi-Fi 选局域网地址，异地选双方已接入的虚拟局域网地址。'
      $('backGame').focus()
    }
    else lobby.close()
  }
  function receive(m) {
    if(m.t==='error')return clear(m.msg)
    if(!self) {
      if(m.t==='welcome')welcome(m)
      return
    }
    const peer=players.get(m.id)
    switch(m.t) {
      case 'notice':if(lobby.open)status(m.msg);else actions.message(m.msg);break
      case 'hunt':
        if(m.epoch!=null)epoch=m.epoch
        if(m.hunt) {
          if(!hunt.active)beforeHunt=m.damage||[]
          if(!hunt.active)for(const peer of players.values()) {
            peer.reset(play);peer.receive({p:[0,0,0],walk:false,speed:0,yaw:0,pitch:0})
          }
          hunt.display(m.hunt)
        }else {hunt.clear(m.damage);beforeHunt=[]}
        publish(performance.now(),true);roster();break
      case 'piece':hunt.piece(m);break
      case 'checked':hunt.checked(m);break
      case 'enter':
        players.set(m.player.id,remote(game,m.player,play||m.pk))
        battle.display(m,self)
        roster();actions.message(`${m.player.name} 加入了房间`);break
      case 'leave':
        if(!peer)return
        peer.dispose();players.delete(m.id);roster()
        actions.redraw();actions.message(`${peer.player.name} 离开了房间`);break
      case 'state':peer?.receive(m.state);break
      case 'settings':
        if(epoch!==m.epoch)for(const p of players.values())p.reset(m.play||m.pk)
        epoch=m.epoch;play=m.play
        battle.display(m,self)
        actions.settings(m)
        if(m.round) {
          if(m.pk){lobby.close();actions.spawn(self.color,0)}
          publish(performance.now(),true)
        }
        roster();break
      case 'battle':
        battle.display(m,self)
        if(battle.blocked)game.weapon.reset()
        if(m.respawn===self.id) {
          actions.spawn(self.color,battle.stats(self.id).downs)
          publish(performance.now(),true)
        }
        roster();break
      case 'shot':peer?.weapon.replay(m);break
      case 'impact':
        if(m.hit.type==='player') {
          const weapon=m.id===self.id?game.weapon:peer?.weapon
          weapon?.finish()
        }
        if(m.play)actions.impact(m.hit,m.changed,true)
        if(m.full)actions.message('破坏记录已满，请房主恢复场景')
        break
    }
  }
  $('joinForm').onsubmit=e=>{
    e.preventDefault()
    if(socket)return
    const name=$('nickname').value.trim()
    if(!name)return status('请填写昵称')
    let url,code=$('roomCode').value.trim()
    try {
      url=new URL(local?$('address').value:location.origin)
      if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error()
      if(local)code=new URLSearchParams(url.hash.slice(1)).get('room')||''
    }catch{return status('请粘贴完整的好友邀请链接')}
    if(!key&&!/^\d{6}$/.test(code))return status(local?'请使用含 6 位房间码的好友邀请链接':'请输入 6 位数字房间码')
    status()
    const endpoint=new URL('/room',url.origin)
    endpoint.protocol=url.protocol==='https:'?'wss:':'ws:'
    let ws
    try{ws=socket=new WebSocket(endpoint)}catch{return status('浏览器无法连接，请直接打开好友邀请链接')}
    $('connect').disabled=true
    $('connect').textContent='正在连接…'
    timeout=setTimeout(()=>clear('连接超时，请确认已开服，并接入同一局域网'),10000)
    ws.onopen=()=>{if(ws===socket)send({t:'join',v:4,name,code,key})}
    ws.onmessage=e=>{
      if(ws!==socket)return
      try{receive(JSON.parse(e.data))}catch(err){console.error(err);clear('房间数据异常，请重新加入')}
    }
    ws.onclose=()=>{if(ws===socket)clear(self?'与房间的连接已断开。可以重新加入，或关闭面板继续单机玩。':'无法连接房间，请确认电脑已开服，且双方网络互通')}
  }
  $('huntStart').onclick=()=>{if(self?.host)send({t:'hunt',start:true})}
  $('huntEnd').onclick=()=>{if(self?.host)send({t:'hunt',start:false})}
  $('pkToggle').onclick=()=>{if(self?.host)send({t:'settings',pk:!battle.active})}
  $('pkAgain').onclick=()=>{if(self?.host)send({t:'settings',pk:true,restart:true})}
  $('online').onclick=open
  $('hideLobby').onclick=$('backGame').onclick=()=>lobby.close()
  lobby.onclose=()=>{if(!self&&socket)clear()}
  $('leaveRoom').onclick=()=>clear()
  $('links').onchange=()=>{$('shareUrl').value=$('links').value;status()}
  $('copyUrl').onclick=async()=>{
    const field=$('shareUrl')
    try{await navigator.clipboard.writeText(field.value)}catch{
      field.select()
      if(!document.execCommand('copy'))return status('已选中链接，请手动复制')
    }
    $('copyUrl').textContent='已复制'
    setTimeout(()=>$('copyUrl').textContent='复制链接',1800)
  }
  // Converge the offset muzzle on the opponent under the reticle. The server
  // still checks actual positions as the projectile travels.
  const offset=new Vector3()
  game.weapon.onAim=(focus,dir,limit)=>{
    if(!battle.active)return limit
    for(const peer of players.values()) {
      if(!peer.avatar.visible||battle.stats(peer.player.id)?.shield)continue
      for(const height of [.46,1,1.53]) {
        offset.subVectors(peer.avatar.position,focus)
        offset.y+=height
        const d=offset.dot(dir)
        if(d>0&&d<limit&&offset.lengthSq()-d*d<=.65**2)limit=d
      }
    }
    return limit
  }
  game.weapon.onLaunch=shot=>{
    if(!self)return false
    publish(performance.now(),true)
    send({t:'shot',epoch,...shot})
    return true
  }
  ready()
  if(!local&&(key||params.has('room')))open()
  return {
    get connected(){return !!self},
    hunt,
    get blocked(){return battle.blocked||hunt.blocked},
    get down(){return battle.down},
    settings(changes) {
      if(!self)return false
      if(self.host)send({t:'settings',...changes})
      else actions.message('只有房主可以调整此项')
      return true
    },
    update(now,dt,yaw){
      if(!self)return false
      publish(now)
      if(hunt.active)return hunt.update(now,yaw)
      let changed=false
      for(const peer of players.values())if(peer.update(dt))changed=true
      return changed
    },
    project(walking){if(hunt.active)return;for(const peer of players.values())peer.project(walking)}
  }
}
