import {blocks,fields,offset,rad,X,Z,wisdom,wisdomPlaza,py,bridge,clinicBridge,westGate} from './site'

const types={
  post:['#19704c','校园服务'],bank:['#135e9d','校园服务'],
  book:['#215685','图书阅览'],school:['#236d84','教学科研'],home:['#956048','学生公寓'],
  gate:['#9e4236','交通出入口'],lab:['#495d94','实验实训'],ball:['#b84c30','体育运动'],
  map:['#197860','公共空间'],food:['#a36017','校园餐饮']
}
const places=[]
function location(id,name,icon,u,v,h,x,z,yaw,detail,priority=1,view=128) {
  const [color,type]=types[icon]
  places.push({id,name,icon,u,v,color,type,anchor:[X(u),h,Z(v)],entry:[x,z],yaw,text:detail,priority,view})
}
function byBuilding(id,name,label,icon,info,priority=1) {
  const b=blocks.find(o=>o.label===label)
  const gate=b.type.endsWith('gate')
  if(b.survey || b.type==='wisdom') {
    const row=approaches[b.type] || [0,b.d/2+10,0,.2,118]
    const [dx,dz,facing,orbit,range]=row
    const roof={gate:3.7,westbank:4.8,westpost:4.8,eastgate:5,fountain:7,meiyuan:17,yingyuan:11,innovation:30,library:22,reading:16,wisdom:37,westarena:12,artcourt:21,southhome:23}[b.type]||20
    location(id,name,icon,b.u,b.v,roof,...offset(b,dx,dz),b.angle+facing,info,priority,range)
    Object.assign(places.at(-1),{bearing:b.angle+orbit,level:roof*.39})
    return
  }
  if(b.plan) {
    const {mirror,drum}=b.plan
    const dz=drum?-4:-2
    location(id,name,icon,b.u,b.v,21,...offset(b,mirror*33,dz),mirror*(drum?1.52:1.17),info,priority,104)
    return
  }
  const [dx,dz]=({
    'east-dorm':[-26,4],
    '体育馆':[0,18],
    '校医院':[0,13],
  })[id]||[0,b.d/2+(gate?11:15)]
  const entry=offset(b,dx,dz)
  location(id,name,icon,b.u,b.v,gate?8:b.type==='dorm'?23:20,...entry,b.angle+Math.atan2(dx,dz),info,priority,gate?105:128)
}
// Local standing point, walking yaw, aerial yaw and viewing distance.
const approaches={
  gate:[westGate.pedestrian,10,0,.27,52],
  westbank:[1.43,8.8,0,-.34,48], westpost:[-1.6,8.8,0,.3,50],
  eastgate:[-3.67,14.65,-.072,.055,126], fountain:[-10,-17,-2.69,-3.1,147],
  meiyuan:[0,30,0,-.23,101], yingyuan:[0,24,0,.23,93],
  innovation:[4,29,0,-.25,133], library:[-1,17,0,-1.14,107], reading:[2,18,0,.46,99],
  auditorium:[0,18,0,-.38,122], artcourt:[0,16,0,-.37,118], studios:[0,20,0,-.29,112], administration:[0,16,0,.47,116],
  economics:[0,17,0,-.36,113], mechanical:[0,20,0,.47,103], civil:[0,14,0,.6,103],
  electric:[0,-15,Math.PI,-.49,102], materials:[0,-17,Math.PI,.43,104],
  environment:[0,-17,Math.PI,.46,102], chemistry:[0,-17,Math.PI,-.51,106],
  medicine:[0,17.8,0,0,228], lakeside:[5,-16,Math.PI,-2.77,106], language:[-5,-16,Math.PI,.46,106],
  wisdom:[0,54,0,-.27,172], westarena:[1,21,0,.37,107],
  westhome:[-17,6,-1.24,.48,132], southhome:[1,15,0,-.4,132], greenhome:[0,15,0,.42,112]
}
byBuilding('library','图书馆','图书馆 T1','book','T1 和 T2 位于教学区西侧。沿玻璃连廊下方的小路向东走，经过 J3、J1 即可到达中心广场。',0)
location('square','中心广场','map',1147,227,2,X(1147),Z(283),0,'圆形拼花广场连接四栋教学楼。沿旗杆方向走，两座玻璃圆厅之间就是通往中门的路。',0,153)
fields.forEach((f,i)=>{
  const east=!i
  location(east?'east-track':'west-track',east?'东门体育场':'西门体育场','ball',east?1667:696,east?584:834,3,
    ...offset(f,0,29*f.s),f.angle,east?'跑道东侧是三块篮球场。沿艺术学院方向过来的车道绕过跑道北端，穿过看台和体育馆之间，再绕到体育馆外侧。':'从西门直行到医学院前的十字路口，右转走到路尽头就是跑道。旁边有三块篮球场。',0,157)
  if(east) Object.assign(places.at(-1),{bearing:f.angle-Math.PI,pitch:1.26,view:216})
})
byBuilding('gate','中门','中门','gate','中门连接理工大道和中心教学区。穿过门廊，沿正前方的步道可到中心广场。',0)
byBuilding('east','东门','东门','gate','过岗亭到喷泉圆盘。左转去毓秀公寓，右侧近路口走理工大道，右前方去行政楼。直行沿绿化带到智慧大楼。',0)
byBuilding('west','西门','西门','gate','岗亭在闸机左侧，出闸正对邮局。沿伸缩门前的路直行，过工程实践创新中心到十字路口，左转去土建学院，右转到西门体育场。继续直行再右拐去毓真公寓。',0)
byBuilding('x4','行政楼','X4 行政楼','school','X4 行政楼与经管学院、艺术学院相邻，沿东侧的路可通往东门。',0)
byBuilding('yi','逸夫创业大楼','逸夫创业大楼','lab','图书馆南侧的折角楼，浅色墙面上有连续的深色横窗，两翼围出内院。',0)
byBuilding('south','毓真公寓','三区 6','home','图中南侧的四个宿舍组团，附近有校医院和津园食堂。',0)
byBuilding('west-dorm','毓成公寓','毓成 5','home','公寓与西门体育场隔路相望，沿天桥过街即可到达。',0)
byBuilding('east-dorm','毓秀公寓','毓秀 A','home','位于东门以东的学生生活区，沿路可回到东区教学楼。',0)
location('bridge','西门天桥','map',bridge.u,bridge.v,7,
  ...offset(bridge,(bridge.w+bridge.d)/2,bridge.d/2+bridge.bridge.stairRun+3),bridge.angle,
  '工程实践创新中心对面，南北两侧的楼梯通往同一平台。过桥后沿直坡下行，顺着步道就能到毓成公寓和梅园食堂。',1,101)
Object.assign(places.at(-1),{bearing:bridge.angle+2.65,level:3.5})
location('clinic-bridge','校医院天桥','map',clinicBridge.u,clinicBridge.v,9,
  ...offset(clinicBridge,17,-1.35),clinicBridge.angle+rad(100),
  '校医院与毓贤公寓之间的 S 形天桥。蓝色步道接楼梯，红色骑行道接回转坡道。沿桥走到对面就是毓贤公寓。',1,103)
Object.assign(places.at(-1),{bearing:clinicBridge.angle+2.8,level:4})
for(const [label,name,icon,info] of [
  ['豁度楼','豁度楼','school','东门体育场西侧的圆形楼体。'],
  ['静园食堂','静园食堂','food','静园公寓旁的就餐区，西侧可通往中心广场。'],
  ['绿竹公寓 1','绿竹公寓','home','位于中心教学区以南，靠近食堂和林间步道。'],
  ['体育馆','体育馆','ball','与东门体育场看台隔路相望。沿馆外的弯道走，可前往豁度楼。'],
  ['新体育馆','新体育馆','ball','位于西门体育场旁，沿路向南是毓真公寓。'],
  ['医学院','医学院','school','医学馆正门朝向通往西门体育场的路，与工程实践创新中心隔路相望。楼旁的步道通往篮球场。'],
  ['机电学院','机电学院','lab','从西门沿校内道路向北走，经过材料和电气学院就是机电学院，旁边是土建学院。'],
  ['材料学院','材料学院','lab','位于西门内侧，北面是电气学院。'],
  ['化工学院','化工学院','lab','西区院系楼群南端，隔路可前往西门体育场。'],
  ['智慧大楼','智慧大楼','school','沿临街台阶上行，绕过校名石，穿过广场就是大楼正门。面朝大楼左转，沿球场边的路走到樱园食堂。'],
  ['校医院','校医院','map','在毓真公寓一区附近，沿门前步道向西可到校医院天桥，过桥前往毓贤公寓。'],
  ['J1','J1 教学楼','school','广场西南侧，白色弧肋覆盖红砖教室翼楼，向西可到图书馆。'],
  ['J2','J2 教学楼','school','广场东南侧，两段楼体围出一片绿地，隔着广场与 J1 相望。'],
  ['J3','J3 教学楼','school','中门内西侧，沿玻璃圆厅旁的小路可以走进内院。'],
  ['J4','J4 教学楼','school','中门内东侧，靠广场的白色楼梯间上写着「格物」，北侧是环形玻璃大厅。']
]) byBuilding(label,name,label,icon,info)
for(const [id,name,label,icon,info] of [
  ['innovation','工程实践创新中心','工程实践创新中心','lab','从西门直行，十字路口前是工程实践创新中心，过街就是医学馆。面向天桥的红色楼梯塔旁有通道可进内院。'],
  ['art','艺术学院','艺术学院 X5 X7','school','靠近东区体育场的一侧是弧形连廊，两端分别是玻璃楼梯间与红砖教学楼。'],
  ['t2','图书馆 T2','图书馆 T2','book','与北面的 T1 由一条架空连廊相连，向东是 J1 教学楼。'],
  ['x3','经管学院','X3 经管学院','school','白色框架连接两翼，向西是行政楼。'],
  ['x6','艺术学院 X6','艺术学院 X6','school','从两侧的教室楼之间可以走进小院。'],
  ['x1','X1 办公楼','X1 办公楼','school','理工大道南侧的临路楼群，靠近东门。'],
  ['x2','外语学院','X2 外语学院','school','理工大道南侧，向东可达 X1 办公楼。'],
  ['civil','土建学院','土建学院','school','与机电学院并排，面向电气学院和电气实验楼，往东过路就是图书馆。'],
  ['electric','电气学院','电气学院','school','西区的院系楼，沿西侧道路可到材料学院。'],
  ['environment','环境学院','环境学院','school','材料学院东侧，南邻化工学院。']
]) byBuilding(id,name,label,icon,info,id==='innovation'?0:1)
byBuilding('east-circle','东门圆盘','东门圆盘','map','站在东门面向校内，左边去毓秀公寓，右边两条路分别去中门和行政楼。沿绿化带直行到智慧大楼前的路口，再向右斜转去艺术学院。',0)
byBuilding('plum','梅园食堂','梅园食堂','food','毓成公寓里，过西门天桥，沿着楼群中央的广场向前走。')
byBuilding('cherry','樱园食堂','樱园食堂','food','从东门圆盘直行，在智慧大楼前左转，沿球场走到蓝灰色雨棚下。')
const plazaZ=wisdom.z-(wisdomPlaza.stone+wisdomPlaza.rear)/2
location('wisdom-plaza','智慧大楼前广场','map',wisdom.u,py(plazaZ),1.4,
  wisdom.x-9,wisdom.z-wisdomPlaza.stone+3,Math.PI+.53,'从校名石两旁走上广场，正前方是智慧大楼入口，身后是通往东门圆盘的林荫路。',1,78)
Object.assign(places.at(-1),{bearing:Math.PI-.42,level:4})
byBuilding('west-bank','建行 ATM','建行 ATM','bank','穿过西门闸机，面朝邮局往左走，建行 ATM 就在一卡通窗口旁。')
byBuilding('west-post','西门邮局','西门邮局','post','西门人行闸机正对面的绿色门面。门口有邮筒，旁边是邮政 ATM。沿门前道路向南可到工程实践创新中心和天桥。')
export {places}
