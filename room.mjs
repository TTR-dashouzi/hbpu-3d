import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {randomInt,randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {execFile} from 'node:child_process'
import {WebSocketServer,WebSocket} from 'ws'
import {hideGame} from './hunt.mjs'
import {arena} from './arena.mjs'

// One room per running copy. Only the game page is served, never the project directory.
export function startRoom({page,port=5174,bind='0.0.0.0',open=false,quiet=false,huntTimes}={}) {
  const html=readFileSync(page), compressed=gzipSync(html,{level:5})
  const code=String(randomInt(100000,1000000)), key=randomUUID()
  const peers=new Map(),shots=new Set(),damage=[],attempts=new Map()
  let invites=[]
  let night=false,play=false,epoch=0,host=null,nextId=1
  const http=createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)||!['/','/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404).end();return
    }
    const gzip=/\bgzip\b/.test(req.headers['accept-encoding']||'')
    const data=gzip?compressed:html
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY',
      'Content-Length':data.length,Vary:'Accept-Encoding',...(gzip?{'Content-Encoding':'gzip'}:{})})
    res.end(req.method==='HEAD'?undefined:data)
  })
  const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false})
  http.on('upgrade',(req,socket,head)=>{
    const origin=req.headers.origin
    if(req.url!=='/room'||wss.clients.size>=24 || (origin && origin!=='null' &&
      origin!=='http://'+req.headers.host && origin!=='https://'+req.headers.host))return socket.destroy()
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))
  })
  const send=(ws,data)=>{
    if(ws.readyState!==WebSocket.OPEN)return
    if(ws.bufferedAmount>262144)return ws.terminate()
    ws.send(JSON.stringify(data))
  }
  const broadcast=(data,except)=>{for(const ws of peers.keys())if(ws!==except)send(ws,data)}
  const battle=arena(peers,broadcast),hunt=hideGame(peers,send,huntTimes)
  function invalidate(){
    epoch++
    for(const timer of shots)clearTimeout(timer)
    shots.clear()
  }
  function launch(ws,player,{from,to,normal,type},length) {
    const pk=battle.enabled,rocket=play||pk,id=player.id
    const duration=Math.round(1000*length/(rocket?74:47))
    const dir=to.map((n,i)=>(n-from[i])/(length||1))
    battle.fire(id)
    broadcast({t:'shot',from,to,duration,play:rocket,id},ws)
    if(!pk&&rocket&&type==='miss')return
    const start=performance.now()
    let last=0,timer
    function schedule(ms) {
      timer=setTimeout(advance,ms)
      shots.add(timer)
    }
    function advance() {
      shots.delete(timer)
      if(pk&&battle.finished)return
      const elapsed=performance.now()-start
      const end=elapsed>=duration?length:Math.min(length,elapsed*.074)
      const target=pk&&battle.intercept(id,from,dir,last,end)
      if(pk&&!target&&end<length) {
        last=end
        return schedule(Math.min(25,duration-elapsed))
      }
      if(rocket&&!target&&type==='miss')return
      const hit=target?{to:from.map((n,i)=>n+dir[i]*target.distance),normal:dir.map(n=>-n),type:'player'}:{to,normal,type}
      const full=damage.length>=256
      const surface=play&&(hit.type==='ground'||hit.type==='wall')
      const changed=surface&&!full
      if(changed)damage.push(hit)
      broadcast({t:'impact',hit,changed,play:rocket,full:surface&&full,id})
      if(pk)battle.hit(player,hit.to,target?.id)
    }
    schedule(pk?Math.min(duration,25):duration)
  }
  const vec=(v,max)=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=max)
  function state(v){
    if(!v||!vec(v.p,500)||Math.abs(v.p[0])>455||v.p[2]<-225||v.p[2]>271||v.p[1]<-6||v.p[1]>115||
      ![v.yaw,v.pitch,v.speed].every(Number.isFinite)||Math.abs(v.pitch)>1.6||v.speed<0||v.speed>12)return
    return {p:v.p,yaw:v.yaw%(2*Math.PI),pitch:v.pitch,speed:v.speed,air:!!v.air,armed:!!v.armed,walk:!!v.walk}
  }
  wss.on('connection',(ws,req)=>{
    const ip=req.socket.remoteAddress
    let player,alive=true,windowStart=Date.now(),messages=0,lastShot=0
    const deadline=setTimeout(()=>ws.close(4001,'timeout'),9000)
    ws.on('error',()=>ws.terminate())
    ws.on('pong',()=>alive=true)
    ws.check=()=>{if(!alive)return ws.terminate();alive=false;ws.ping()}
    ws.on('close',()=>{
      clearTimeout(deadline)
      if(!peers.delete(ws))return
      battle.leave(player.id)
      hunt.leave(player.id)
      if(host===ws)host=null
      broadcast({t:'leave',id:player.id})
    })
    ws.on('message',(raw,binary)=>{
      const now=Date.now()
      if(now-windowStart>=1000){windowStart=now;messages=0}
      if(binary||++messages>48)return ws.close(4002,'bad messages')
      let m
      try{m=JSON.parse(raw.toString())}catch{return ws.close(4002,'bad json')}
      if(!m||typeof m.t!=='string')return
      if(!player){
        if(ws.readyState!==WebSocket.OPEN)return
        const reject=msg=>{send(ws,{t:'error',msg});ws.close(4003,'rejected')}
        if(m.t!=='join'||m.v!==4)return reject('游戏版本不一致，请用房主发来的链接打开')
        const isHost=m.key===key
        const fails=attempts.get(ip)||0
        if(!isHost&&fails>=10)return reject('尝试次数过多，请稍后重试')
        if(!isHost&&m.code!==code){attempts.set(ip,fails+1);return reject('房间码不正确，请向房主确认')}
        if(isHost&&host&&host.readyState===WebSocket.OPEN)return reject('房主已在线，请用邀请链接加入')
        if(peers.size>=8 || !isHost&&!host&&peers.size>=7)return reject('房间已满，最多 8 人')
        const name=typeof m.name==='string'?[...m.name.replace(/[\u0000-\u001f\u007f<>\u202a-\u202e]/g,'').trim()].slice(0,12).join(''):''
        if(!name)return reject('请填写昵称')
        if([...peers.values()].some(p=>p.name===name))return reject('昵称已被使用，请换一个')
        clearTimeout(deadline)
        if(isHost)host=ws
        const color=[0,1,2,3,4,5,6,7].find(i=>![...peers.values()].some(p=>p.color===i))
        player={id:nextId++,name,host:isHost,color,state:null}
        battle.join(player)
        send(ws,{t:'welcome',...battle.snapshot(),self:player,hunt:hunt.snapshot(player.id),peers:[...peers.values()].map(p=>hunt.active?{...p,state:null}:p),code,play,night,epoch,damage,invites:isHost?invites:[]})
        broadcast({t:'enter',player,...battle.snapshot()})
        peers.set(ws,player)
        return
      }
      if(m.t==='hunt'&&ws===host) {
        if(battle.enabled)return send(ws,{t:'notice',msg:'请先结束 PK'})
        if(m.start===true) {
          if(!hunt.start())return send(ws,{t:'notice',msg:'至少需要 2 人才能开始躲猫猫'})
          invalidate();hunt.sync(epoch,damage)
        }else if(m.start===false&&hunt.active) {
          hunt.stop();invalidate()
          for(const p of peers.values())p.state=null
          broadcast({t:'hunt',hunt:null,epoch,damage})
        }
        return
      }
      if(hunt.active) {
        if(m.epoch!==epoch)return
        if(m.t==='interact')hunt.interact(ws,player,m,now)
        if(m.t==='state') {
          const v=state(m.state)
          if(v)hunt.move(ws,player,v,now)
        }
        return
      }
      if(m.t==='state'){
        const v=state(m.state)
        if(!v||battle.down(player.id))return
        player.state=v
        broadcast({t:'state',id:player.id,state:v},ws)
      }else if(m.t==='settings'&&ws===host){
        if(typeof m.night==='boolean')night=m.night
        const changePlay=typeof m.play==='boolean'&&play!==m.play
        const round=typeof m.pk==='boolean'&&(m.pk!==battle.enabled||m.pk&&m.restart===true)
        if(round) {
          battle.reset(m.pk)
          for(const p of peers.values())p.state=null
        }
        if(changePlay)play=m.play
        if(m.repair===true)damage.length=0
        if(changePlay||round||m.repair===true)invalidate()
        broadcast({t:'settings',play,night,epoch,repair:m.repair===true,round,...battle.snapshot()})
      }else if(m.t==='shot'&&player.state?.walk&&m.epoch===epoch&&battle.mayShoot(player)&&now-lastShot>=(battle.enabled?680:450)){
        const {from,to,normal,type}=m
        if(!vec(from,510)||!vec(to,610)||!vec(normal,1.01)||!['ground','wall','prop','miss'].includes(type))return
        const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
        const length=dist(from,to)
        if(length>(play||battle.enabled?146:76)||dist(from,player.state.p)>(battle.enabled?3:9)||Math.abs(to[0])>593||Math.abs(to[2])>393)return
        if(type!=='miss'&&(Math.abs(to[0])>456||to[2]<-226||to[2]>272||to[1]<-6||to[1]>116))return
        if(type==='wall'&&Math.abs(Math.hypot(...normal)-1)>.02)return
        lastShot=now
        launch(ws,player,m,length)
      }
    })
  })
  const tick=setInterval(()=>{for(const ws of wss.clients)if(ws.readyState===WebSocket.OPEN)ws.check()},15000)
  const resetAttempts=setInterval(()=>attempts.clear(),60000)
  tick.unref();resetAttempts.unref()
  http.once('close',()=>{clearInterval(tick);clearInterval(resetAttempts);invalidate();battle.reset(false);hunt.stop()})
  const stop=()=>{for(const ws of wss.clients)ws.terminate();wss.close();http.close()}
  return new Promise((resolve,reject)=>{
    http.once('error',reject)
    http.listen(port,bind,()=>{
      const actual=http.address().port
      const base=`http://127.0.0.1:${actual}`
      const owner=base+'/#host='+key
      invites=Object.values(networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal&&!n.address.startsWith('169.254.'))
        .filter(n=>bind==='0.0.0.0'||n.address===bind)
        .map(n=>`http://${n.address}:${actual}/#room=${code}`)
      if(!invites.length)invites=[base+'/#room='+code]
      if(!quiet){
        console.log('\n  hbpu-3d   奶蛙联机房间  |  最多 8 人\n')
        console.log('  房主专用（请勿转发）\n  '+owner+'\n')
        console.log('  房间码：'+code+'    好友邀请链接（选双方能访问的网络）')
        for(const url of invites)console.log('  '+url)
        console.log('\n  开服时请保持本窗口开启。按 Ctrl+C 关服，房间进度随之清空。')
        console.log('  异地请使用虚拟局域网地址，或将已有穿透服务指向 '+base+'。\n')
      }
      if(open&&process.platform==='win32')execFile('rundll32.exe',['url.dll,FileProtocolHandler',owner],{windowsHide:true},err=>{if(err)console.log('请手动打开房主专用链接')})
      resolve({owner,base,code,key,stop})
    })
  })
}
