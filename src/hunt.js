import {$} from './ui'
import {field,floorAt,walls,buildings,rules,worldPoint,moveInField,nearest,types} from './hideField'
import {propScene} from './props'

const roles={seek:'搜查者',hide:'躲藏者',caught:'已被找到',watch:'观战'}
const groups=[
  ['车辆',[0,1,10,7,8,9]],['设施',[2,3,4,6,11,12]],
  ['道路',[5,13,14,15,16,17]],['生活',[18,19,20,21,22,23]]
]
const order=groups.flatMap(([,ids])=>ids)
function fieldMap(canvas) {
  const ctx=canvas.getContext('2d'),base=document.createElement('canvas')
  base.width=canvas.width;base.height=canvas.height
  const g=base.getContext('2d'),cx=base.width/2,cz=base.height/2,scale=3
  g.translate(cx,cz);g.scale(scale,scale)
  g.fillStyle='#113f40ed';g.fillRect(-72,-57,144,114)
  g.fillStyle='#386a60';g.fillRect(-field.w,-field.d,2*field.w,2*field.d)
  g.fillStyle='#73958a';g.fillRect(-15.5,-33,31,66);g.fillRect(-65,-4,130,6)
  g.fillStyle='#234f49';g.fillRect(-3,-29,6,4)
  g.fillStyle='#d6e3ce'
  for(const {x,z,w,d,round} of walls) {
    if(round){g.beginPath();g.arc(x,z,w,0,Math.PI*2);g.fill()}
    else g.fillRect(x-w,z-d,w*2,d*2)
  }
  g.textAlign='center';g.textBaseline='middle';g.font='bold 10px sans-serif';g.fillStyle='#12383c'
  for(const {x,z,label} of buildings)g.fillText(label,x,z+(z>0?-8.6:10.4))
  g.font='bold 8px sans-serif';g.fillStyle='white';g.fillText('广场',0,.5)
  g.strokeStyle='#ffce69';g.lineWidth=1.55;g.strokeRect(-field.w,-field.d,field.w*2,field.d*2)
  let x,z,angle
  return (p,yaw)=>{
    if(x===p.x&&z===p.z&&angle===yaw)return
    x=p.x;z=p.z;angle=yaw
    ctx.drawImage(base,0,0);ctx.save();ctx.translate(cx+x*scale,cz+z*scale);ctx.rotate(-yaw)
    ctx.fillStyle='#ffce49';ctx.strokeStyle='#102b34';ctx.lineWidth=4;ctx.lineJoin='round'
    ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(14,14);ctx.lineTo(0,8);ctx.lineTo(-14,14);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  }
}
export function huntPanel(game,actions,command) {
  let view,data,mine,deadline=0,cooldown=0,target=null,lastTime='',lastHint='',roleMap=new Map()
  const screen=$('huntScreen'),banner=$('huntBanner'),choices=$('huntChoices'),act=$('huntAct')
  const map=$('huntMap'),drawMap=fieldMap(map),group=$('huntGroup')
  let page=0
  const select=Array.from({length:6},(_,i)=>{
    const b=document.createElement('button')
    b.onclick=()=>interact(i);$('huntItems').append(b);return b
  })
  function turnPage(delta) {
    if(data?.role!=='hide'||blocked()||$('lobby').open)return
    page=(page+delta+groups.length)%groups.length;refreshChoices()
  }
  $('huntPrev').onclick=()=>turnPage(-1)
  $('huntNext').onclick=()=>turnPage(1)
  function blocked(){return !mine||data.phase==='over'||data.phase==='prep'&&data.role==='seek'}
  function interact(type) {
    if(!data||blocked()||performance.now()<cooldown||$('lobby').open)return
    if(data.role==='seek'&&!target)return actions.message('靠近物品，转向它再搜查')
    if(data.role==='hide')type=type===undefined?order[(order.indexOf(mine.type)+1)%order.length]:groups[page][1][type]
    command({t:'interact',round:data.round,type})
  }
  act.onclick=()=>interact()
  function updateControls(host,count,pk) {
    $('huntControls').hidden=pk
    $('pkControls').hidden=!!data
    $('huntStart').hidden=!host||!!data&&data.phase!=='over'
    $('huntStart').disabled=count<2
    $('huntStart').textContent=data?'换人再来':'开始躲猫猫'
    $('huntEnd').hidden=!host||!data
    $('huntTitle').textContent=data?data.phase==='over'?'本局结束':'躲猫猫进行中':'躲猫猫'
    $('huntRules').textContent=count<2?'还需要一位好友，邀请朋友加入吧。':'2–8 人 · J1–J4 和中心广场。'+rules.prep+' 秒藏好，搜查 '+rules.search/60+' 分钟。'
  }
  function place() {
    if(!mine)return
    const [x,z]=worldPoint(mine.x,mine.z)
    game.avatar.position.set(x,floorAt(mine),z)
  }
  function display(next) {
    const fresh=data?.round!==next.round,oldRole=data?.role
    const starting=fresh||oldRole!==next.role||data?.phase==='prep'&&next.phase==='search'&&next.role==='seek'
    data=next;roleMap=new Map(next.roles);deadline=performance.now()+next.remaining
    if(fresh)cooldown=0
    lastTime=lastHint='';target=null
    screen.hidden=false;document.body.classList.add('hunting')
    const blind=next.role==='seek'&&next.phase==='prep',over=next.phase==='over'
    document.body.classList.toggle('blind',blind)
    mine=next.props.find(p=>p.slot===next.mine)
    if(!view)view=propScene(game)
    if(starting) {
      $('lobby').close();actions.beginHunt(next.role)
    }
    map.hidden=blocked()
    view.rebuild(next.props)
    place()
    $('huntRole').textContent=roles[next.role]
    $('huntLeft').textContent=`剩余 ${next.alive} 人`
    $('huntKeys').hidden=blocked()
    choices.hidden=blocked()||next.role!=='hide'
    document.body.classList.toggle('huntStill',blocked())
    banner.hidden=!(blind||over||next.role==='caught'||next.role==='watch')
    banner.classList.toggle('watching',!blind&&!over)
    banner.querySelector('strong').textContent=over?(next.winner==='seek'?'搜查者获胜':'躲藏者获胜'):blind?'你是搜查者':next.role==='caught'?'你被找到了':'本局观战中'
    banner.querySelector('span').textContent=over?'打开联机面板，房主可换人再来或结束':blind?'等大家藏好，靠近物品按 E 搜查':'下局即可加入'
    if(over)actions.pauseInput()
    if(next.role==='hide'&&mine)refreshChoices(true)
    actions.redraw()
  }
  function refreshChoices(follow=false){
    if(follow)page=groups.findIndex(([,ids])=>ids.includes(mine.type))
    const [title,ids]=groups[page]
    group.textContent=title+' '+(page+1)+'/'+groups.length
    group.title='按 Q 切换分类'
    select.forEach((el,i)=>{
      const type=ids[i],name=types[type].name
      el.textContent=name;el.dataset.key=i+1;el.title=(i+1)+' · '+name
      el.setAttribute('aria-pressed',type===mine.type)
    })
    act.disabled=false;act.textContent='变身 · E'
  }
  function piece(m) {
    if(!data||m.round!==data.round)return
    const p=data.props.find(p=>p.slot===m.slot)
    if(!p)return
    if(m.type!==undefined)p.type=m.type
    if(m.type===undefined||p!==mine){p.x=m.x;p.z=m.z}
    if(m.yaw!==undefined)p.yaw=m.yaw
    if(p===mine) {place();if(p.type>=0&&m.type!==undefined)refreshChoices(true)}
    view.paint(p);actions.redraw()
  }
  function checked(m) {
    cooldown=performance.now()+m.wait
    actions.message(m.found?'找到一位躲藏者！':'这是真道具，再找找')
  }
  function move(dx,dz) {
    if(blocked())return
    const c=Math.cos(field.yaw),s=Math.sin(field.yaw)
    const pace=data.role==='hide'?.68:1
    moveInField(mine,(c*dx-s*dz)*pace,(s*dx+c*dz)*pace,data.props)
    place();view.paint(mine)
  }
  function update(now,yaw) {
    const sec=Math.max(0,Math.ceil((deadline-now)/1000))
    const time=data.phase==='over'?'已结束':(data.phase==='prep'?'准备 ':'搜查 ')+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
    if(lastTime!==time){$('huntTime').textContent=time;lastTime=time}
    if(blocked())return false
    drawMap(mine,yaw)
    let hint,changed=false
    if(data.role==='seek') {
      if(mine.yaw!==yaw){mine.yaw=yaw;view.paint(mine);changed=true}
      const focus=nearest(mine,data.props,yaw)
      if(focus!==target){target=focus;changed=true}
      view.highlight(target)
      const gap=Math.max(0,cooldown-now)
      act.disabled=gap>0||!target
      const label=gap?`${(gap/1000).toFixed(1)} 秒`:'搜查 · E'
      if(act.textContent!==label)act.textContent=label
      hint=target?'搜查 · '+types[target.type].name:'靠近物品，转向它再搜查'
    }else hint='当前伪装 · '+types[mine.type].name
    if(hint!==lastHint){$('huntTip').textContent=hint;lastHint=hint}
    return changed
  }
  function clear(damage=[]) {
    if(!data)return
    view.dispose();view=data=mine=target=null;roleMap.clear()
    screen.hidden=true
    document.body.classList.remove('hunting','blind','huntStill')
    actions.endHunt(damage)
  }
  return {display,piece,checked,clear,move,interact,turnPage,update,updateControls,
    label:id=>data?roles[roleMap.get(id)||'watch']:'',
    get active(){return !!data},get blocked(){return !!data&&blocked()}}
}
