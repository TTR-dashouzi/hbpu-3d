import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import WebSocket from 'ws'
import {startRoom} from '../room.mjs'
import {worldPoint,field,layout,types,fits,moveInField,nearest,buildings} from '../src/hideField.js'

async function fixture(t,huntTimes) {
  const room=await startRoom({page:new URL('../package.json',import.meta.url),bind:'127.0.0.1',port:0,quiet:true,huntTimes})
  t.after(room.stop)
  async function join(name,opts={}) {
    const socket=new WebSocket(room.base.replace('http:','ws:')+'/room')
    await once(socket,'open')
    const inbox=[]
    socket.on('message',data=>inbox.push(JSON.parse(data)))
    const send=m=>socket.send(JSON.stringify(m))
    const next=async type=>{
      const until=Date.now()+3000
      while(!inbox.some(m=>!type||m.t===type)) {
        if(Date.now()>until)assert.fail(`No ${type} for ${name}: ${JSON.stringify(inbox)}`)
        await delay(5)
      }
      return inbox.splice(inbox.findIndex(m=>!type||m.t===type),1)[0]
    }
    send({t:'join',v:4,code:room.code,name,...opts})
    const reply=await next()
    return {socket,send,next,reply,inbox}
  }
  return {...room,join,owner:()=>join('房主',{key:room.key,code:''})}
}
const state={p:[0,0,0],yaw:0,pitch:0,speed:5.7,air:false,armed:true,walk:true}
const shot={t:'shot',epoch:1,from:[0,1,0],to:[0,0,1],type:'ground',normal:[0,1,0]}

test('room admission, owner controls, reserved seat and reconnect',async t=>{
  const room=await fixture(t)
  assert.match((await room.join('游客',{code:'000000'})).reply.msg,/房间码/)
  const first=await room.join('小蛙')
  assert.deepEqual(first.reply.invites,[])
  assert.match((await room.join('小蛙')).reply.msg,/昵称/)
  for(let i=2;i<=7;i++)assert.equal((await room.join('蛙'+i)).reply.t,'welcome')
  assert.match((await room.join('第八只')).reply.msg,/已满/)
  const owner=await room.owner()
  assert.equal(owner.reply.peers.length,7)
  assert.equal(owner.reply.self.host,true)
  assert.ok(owner.reply.invites.every(url=>url.endsWith('#room='+room.code)&&!url.includes(room.key)))
  assert.match((await room.join('第九只')).reply.msg,/已满/)
  first.send({t:'settings',play:true,night:true,repair:true})
  first.send({t:'state',state})
  assert.deepEqual((await owner.next('state')).state,state)
  owner.send({t:'settings',night:true})
  assert.deepEqual(await first.next('settings'),{t:'settings',epoch:0,night:true,play:false,repair:false,round:false,pk:false,winner:null,fighters:[]})
  owner.socket.close()
  assert.equal((await first.next('leave')).id,owner.reply.self.id)
  const again=await room.owner()
  assert.ok(again.reply.self.host&&again.reply.night)
  assert.equal(again.reply.peers.length,7)
})

test('hits are ordered by arrival, shared with late joiners, and cancelled on repair',async t=>{
  const room=await fixture(t),owner=await room.owner(),other=await room.join('绿蛙')
  owner.send({t:'settings',play:true})
  assert.equal((await other.next('settings')).epoch,1)
  owner.send({t:'state',state});other.send({t:'state',state})
  owner.send({...shot,type:'wall',to:[0,1,25],normal:[0,0,-1]})
  await other.next('shot')
  other.send(shot)
  await owner.next('shot')
  const a=await owner.next('impact'),b=await owner.next('impact')
  assert.ok(a.changed&&b.changed)
  assert.deepEqual([a.hit.type,b.hit.type],['ground','wall'])
  assert.deepEqual((await other.next('impact')).hit,a.hit)
  const late=await room.join('迟到')
  assert.deepEqual(late.reply.damage,[a.hit,b.hit])
  late.send({t:'state',state});late.send({...shot,to:[0,0,15]})
  assert.equal((await owner.next('shot')).id,late.reply.self.id)
  owner.send({t:'settings',repair:true})
  assert.equal((await late.next('settings')).epoch,2)
  owner.send(shot)
  await delay(320)
  assert.equal(late.inbox.some(m=>m.t==='impact'||m.t==='shot'),false)
  assert.deepEqual((await room.join('新玩家')).reply.damage,[])
})


test('PK works independently of destruction, enforces shields, and restores control after a knockout',async t=>{
  const room=await fixture(t),a=await room.owner(),b=await room.join('对手')
  const victim=b.reply.self.id
  b.send({t:'settings',pk:true})
  b.send({t:'state',state:{...state,p:[0,0,9]}})
  await a.next('state')
  assert.ok(!a.inbox.some(m=>m.t==='settings'))
  a.send({t:'state',state})
  a.send({t:'settings',pk:true})
  const start=await b.next('settings')
  assert.ok(start.pk&&!start.play&&start.fighters.every(f=>f.shield))
  a.send({t:'state',state})
  b.send({t:'state',state:{...state,p:[0,0,9]}})
  await a.next('state')
  const rocket={...shot,type:'miss',to:[0,1,22]}
  a.send(rocket)
  await b.next('shot')
  await delay(400)
  assert.equal(a.inbox.some(m=>m.t==='impact'),false)
  b.send({...shot,type:'miss',from:[0,1,9],to:[12,1,9]})
  await a.next('shot')
  await delay(320)
  for(const hp of [40,0]) {
    a.send(rocket)
    const impact=await a.next('impact')
    assert.equal(impact.hit.type,'player')
    assert.equal(impact.changed,false)
    let update
    do {update=await a.next('battle')} while(!update.hits)
    assert.equal(update.fighters.find(f=>f.id===victim).hp,hp)
    if(hp)await delay(720)
    else assert.equal(update.fighters.find(f=>f.id===a.reply.self.id).score,1)
  }
  const late=await room.join('观众')
  assert.equal(late.reply.fighters.find(f=>f.id===victim).hp,0)
  assert.equal(late.reply.damage.length,0)
  b.send({t:'state',state});b.send(rocket)
  let revived
  do {revived=await late.next('battle')} while(!revived.respawn)
  assert.equal(revived.respawn,victim)
  assert.equal(late.inbox.some(m=>m.t==='shot'||m.t==='state'&&m.id===victim),false)
  assert.ok(revived.fighters.some(f=>f.id===victim&&f.hp===100&&f.shield))
  a.send({t:'settings',pk:false})
  assert.equal((await late.next('settings')).pk,false)
})


test('hide-and-seek protects prep, anonymizes props, rotates seekers, times out and restores normal play',async t=>{
  const room=await fixture(t,{prep:360,search:420}),a=await room.owner()
  a.send({t:'hunt',start:true})
  assert.match((await a.next('notice')).msg,/2 人/)
  const b=await room.join('小蛙')
  b.send({t:'hunt',start:true});b.send({t:'state',state});await a.next('state')
  assert.ok(!a.inbox.some(m=>m.t==='hunt'))
  a.send({t:'hunt',start:true})
  const {hunt:blind,epoch}=await a.next('hunt'),{hunt:hider}=await b.next('hunt')
  assert.equal(blind.phase,'prep');assert.equal(blind.role,'seek');assert.deepEqual(blind.props,[])
  assert.equal(hider.role,'hide');assert.equal(hider.props.find(p=>p.slot===hider.mine).type,0)
  b.send({t:'interact',epoch,round:hider.round,type:5})
  assert.equal((await b.next('piece')).type,5)
  const obs=await room.join('第三人')
  assert.equal(obs.reply.hunt.role,'watch');assert.ok(obs.reply.peers.every(p=>p.state===null))
  assert.ok(!a.inbox.some(m=>m.t==='piece'))
  const reveal=(await a.next('hunt')).hunt
  assert.equal(reveal.phase,'search');assert.ok(reveal.props.length===352)
  for(const p of reveal.props)assert.deepEqual(Object.keys(p).sort(),['slot','type','x','z'])
  a.send({t:'interact',epoch,round:reveal.round})
  const end=(await a.next('hunt')).hunt
  assert.equal(end.winner,'hide')
  a.send({t:'hunt',start:true});const again=(await a.next('hunt')).hunt
  assert.equal(again.seeker,b.reply.self.id);assert.equal(again.alive,2)
  a.send({t:'hunt',start:false});assert.equal((await a.next('hunt')).hunt,null)
  a.send({t:'settings',pk:true});assert.equal((await a.next('settings')).pk,true)
})

test('all disguises fit at the main spawn; the field stays playable for a full room',async t=>{
  const room=await fixture(t,{prep:3000}),a=await room.owner(),players=[]
  for(let n=0;n<7;n++)players.push(await room.join('玩家'+n))
  a.send({t:'hunt',start:true})
  const {hunt,epoch}=await players[0].next('hunt')
  assert.equal(hunt.alive,7)
  for(const p of hunt.props)assert.ok(fits(p,hunt.props),JSON.stringify(p))
  for(const type of types.keys()) {
    players[0].send({t:'interact',round:hunt.round,epoch,type})
    assert.equal((await players[0].next('piece')).type,type)
  }
  for(const seed of [0,.33,.5,.75,.999]) {
    const all=layout(()=>seed)
    assert.equal(new Set(all.map(p=>p.type)).size,types.length)
    for(const p of all)assert.ok(fits(p,all),JSON.stringify(p))
  }
})

test('seeker must approach the correct object to find a disguised player and win',async t=>{
  const room=await fixture(t,{prep:100,search:10000}),a=await room.owner(),b=await room.join('伪装者')
  a.send({t:'hunt',start:true})
  const {epoch,hunt}=await a.next('hunt')
  const {hunt:reveal}=await a.next('hunt')
  assert.equal(reveal.phase,'search')
  const check={t:'interact',round:hunt.round,epoch}
  a.send(check)
  assert.match((await a.next('notice')).msg,/靠近/)
  for(let z=18;z>=-14;z-=2) {
    const [x,wz]=worldPoint(0,z)
    a.send({t:'state',epoch,state:{...state,p:[x,.18,wz],yaw:field.yaw,armed:false}})
    const moved=await b.next('piece')
    assert.ok(Math.abs(moved.z-z)<.01)
    if(z>-14)await delay(160)
  }
  a.send(check)
  assert.equal((await a.next('checked')).found,true)
  const {hunt:end}=await a.next('hunt')
  assert.equal(end.phase,'over');assert.equal(end.winner,'seek');assert.equal(end.alive,0)
  assert.ok(end.roles.some(([id,r])=>id===b.reply.self.id&&r==='caught'))
})

test('J campus allows access to the courtyards, but blocks walls, corners and out-of-bounds moves',()=>{
  assert.deepEqual(buildings.map(b=>b.label),['J1','J2','J3','J4'])
  const props=layout(()=>.45)
  for(const sign of [-1,1]) {
    const seeker={type:-1,x:0,z:-1.5}
    moveInField(seeker,sign*100,0,props)
    assert.ok(Math.abs(seeker.x)>60&&Math.abs(seeker.x)<field.w)
    for(const z of [-21.8,28])assert.ok(fits({type:-1,x:sign*31,z},props))
    const car={type:0,x:sign*30,z:20}
    moveInField(car,0,-15,[])
    assert.ok(car.z>16&&car.z<16.4)
    assert.equal(fits({type:1,x:sign*64,z:0},[]),false)
  }
  const a={type:-1,x:44.7,z:3},b={type:5,x:46.7,z:.9}
  assert.ok(fits(a,[])&&fits(b,[]))
  const face=()=>Math.atan2(a.x-b.x,a.z-b.z)
  assert.equal(nearest(a,[a,b],face()),null)
  a.z=.9
  assert.equal(nearest(a,[a,b],face()),b)
})
