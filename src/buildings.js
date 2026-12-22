import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from './landmarks.glb'
import {westEntrance,westDetails} from './west'
import {blocks, offset} from './site'
import {roadside} from './roadside'

function bridgeBarriers(b,m) {
  for(const [x,z,r,h] of b.volumes.piers)
    m.block(...offset(b,x,z),2*r,2*r,h-.24,true)
  for(const [x,z,h,u,v,k] of b.volumes.rails) {
    // Short sections follow the slope so a railing never blocks the road below.
    const count=Math.max(1,Math.ceil(Math.abs(k-h)/.35))
    for(let j=0;j<count;j++) {
      const t=(j+.5)/count
      const [cx,cz]=offset(b,x+t*(u-x),z+t*(v-z))
      const y=h+t*(k-h)
      m.obstacles.push({x:cx,z:cz,w:Math.hypot(u-x,v-z)/count/2,d:.055,
        base:y-.45,h:y+1.38,angle:b.angle-Math.atan2(v-z,u-x)})
    }
  }
}

export async function buildings(scene,m,materials) {
  const {scene:library}=await new GLTFLoader().parseAsync(bytes.buffer,'')
  for(const template of library.children) {
    if(template.name.startsWith('west-')) continue
    const plaza=template.name==='wisdom-plaza'
    const wall=roadside[template.name]
    const buildings=wall||blocks.filter(b=>b.type===(plaza?'wisdom':template.name))
    const bounds=new T.Box3().setFromObject(template)
    const H=bounds.max.y
    template.updateMatrixWorld()
    template.traverse(part=>{
      if(!part.isMesh) return
      const material=materials.facade(part.material)
      const instance=new T.InstancedMesh(part.geometry,material,buildings.length)
      instance.userData.structure=!plaza && !buildings[0]?.bridge
      instance.name=template.name+' / '+material.name
      instance.receiveShadow=true
      instance.castShadow=!['Window','Curtain glass','Steel'].includes(material.name)
      const matrix=new T.Matrix4()
      buildings.forEach((b,i)=>{
        matrix.makeRotationY(b.angle).setPosition(b.x,.075,b.z)
        if(wall) matrix.scale(new T.Vector3(b.scale,1,1))
        instance.setMatrixAt(i,matrix.multiply(part.matrixWorld))
        if(!wall) instance.setColorAt(i,new T.Color().setScalar(.92+m.rand()*.13))
      })
      scene.add(instance)
    })
    if(wall) {
      for(const p of wall) if(p.length) m.block(p.x,p.z,p.length+.46,.5,2.355,false,p.angle)
      continue
    }
    if(plaza) continue // The paving, stairs and beds use the tower anchor.
    for(const b of buildings) {
      const {type,x,z,w,d,label,angle}=b
      if(b.bridge) {
        const start=m.obstacles.length
        bridgeBarriers(b,m)
        for(const box of m.obstacles.slice(start))box.deck=true
        continue
      }
      if(type==='fountain') {
        m.block(x,z,16.45,16.45,1.12,true)
        m.block(x,z,6.85,6.85,2.09,true)
        continue
      }
      if(b.survey) {
        if(type==='westbank'||type==='westpost') {
          const panels=type==='westpost'
            ? [['中国邮政',-1.66,5.45],['邮政 ATM',4.91,2.78]]
            : [['一卡通',-2.77,2.25],['中国建设银行',1.43,4.89]]
          for(const [text,u,w] of panels)m.sign(text,...position(b,u,3.79,4.54),w,.85,'#ffffff','',angle)
          if(type==='westbank')for(const u of [.1,2.75])m.sign('ATM',...position(b,u,2.65,3.67),1.23,.48,'#ffffff','',angle)
          else m.sign('邮政',...position(b,-5.8,.82,4.88),.38,.15,'#125c38','',angle)
        }
        if(type==='eastgate') {
          m.sign('湖北理工学院',...position(b,12.6,1.83,1.25),10.66,1.49,'#ebcf8c','',angle)
          for(const u of [-5.76,5.76]){
            m.box(...position(b,u,2.04,2.72),.81,1.76,.1,'#246082',angle)
            for(const [i,t] of ['车辆',u<0?'入口':'出口'].entries())m.sign(t,...position(b,u,2.42-i*.66,2.79),.75,.57,'#ffffff','',angle)
            m.cylinder(...position(b,u,1,2.72),.094,2.3,'#768086')
          }
        }
        if(type==='yingyuan') {
          m.sign('園  櫻',...position(b,0,7.42,8.01),4.68,1.69,'#fff2df','',angle)
          m.sign('樱园食堂',...position(b,0,4.55,10.21),4.46,.53,'#ffffff','',angle)
        }
        for(const [u,v,width,depth,h,rotation] of b.volumes) {
          const [cx,cz]=offset(b,u,v)
          m.block(cx,cz,width+.24,depth+.24,h,false,angle-rotation)
          if(width>3 && depth>3) m.shadow(cx,cz,width+6,depth+6,.105)
        }
        if(b.survey.sign) {
          const [u,v,y,degrees,text]=b.survey.sign
          const turn=angle-degrees*Math.PI/180
          const length=Math.max(1.42,Math.min(13,text.length*1.27))
          const side=degrees===180?-1:1
          m.box(...position(b,u,y,v+side*.075),length+.58,1.26,.24,'#524438',turn)
          m.sign(text,...position(b,u,y,v+side*.209),length,1.02,'#fff1c9','',turn)
        }
        continue
      }
      if(b.plan) {
        for(const [u,v,w,d,round] of b.parts) {
          const [sx,sz]=offset(b,u,v)
          m.block(sx,sz,w+.4,d+.4,H,round,angle)
          m.shadow(sx,sz,w+7,d+7,.104)
        }
        const {mirror,stair,drum}=b.plan
        const door=stair[1]+(drum ? .36 : -.36)
        m.block(...offset(b,19.6*mirror,door),1.24,2.5,3.4,false,angle)
        const face=angle+mirror*Math.PI/2
        const entry=(y,v,dist)=>position(b,mirror*dist,y,v)
        m.box(...entry(4.99,door-1.61,19.08),.94,.68,.14,'#186854',face)
        m.sign(label,...entry(4.99,door-1.61,19.16),.8,.52,'#ffdda0','',face)
        if(type==='j4') {
          m.sign('格物',...entry(15.98,door-2.72,19.05),1.86,.96,'#9f382b','',face)
          m.sign('Gewu',...entry(15.31,door-2.72,19.05),1.39,.38,'#923a2d','',face)
        }
        continue
      }
      if(type==='midgate') {
        for(const [u,v,w,d] of [[-17.1,0,6.1,4.9],[7.95,0,1.4,5.65],[16,0,5.6,5.8],
          [8.86,0,.2,7.8],[12.94,0,.2,7.8]]) m.block(...offset(b,u,v),w,d,H,false,angle)
        m.box(...position(b,7.95,5.12,2.8),1.33,6.84,.2,'#b3bdc3',angle)
        for(const [i,c] of [...'湖北理工学院'].entries())
          m.sign(c,...position(b,7.95,7.82-i*1.08,2.92),1.02,1.06,'#805626','',angle)
        continue
      }
      m.block(x,z,w+.28,d+.24,H,type==='round',angle)
      if(type==='wisdom') {
        for(const side of [-1,1])m.block(...offset(b,side*14.8,20),12.9,2.5,H,false,angle)
      } else m.block(...offset(b,0,d/2+.9),7.55,2.2,3.7,false,angle)
      for(let i=-1;i<=1;i++) {
        const [sx,sz]=offset(b,i*w*.29,0)
        m.shadow(sx,sz,d*1.73,d*1.73,.155)
      }
      if(type==='dorm') continue
      if(type==='wisdom') continue
      const y=4.99
      const text=label.replace(/ T\d$/,'').replace(/ X5 X7$/,'')
      const length=Math.min(7.1,text.length*1.43)
      const ledge=type==='round'?9.98:d/2+.94
      m.box(...position(b,0,y,ledge),length+.82,1.32,.23,'#604f44',angle)
      m.sign(text,...position(b,0,y,ledge+.13),length,1.09,'#ffe5ae','',angle)
    }
  }
  // Keep the walkable bridge decks and moving gate leaves separate from solid walls.
  for(const b of m.obstacles) if(!b.deck)b.structure=true
  westDetails(m)
  return westEntrance(library,scene,m)
}
function position(b,u,y,v) {
  const [x,z]=offset(b,u,v)
  return [x,y,z]
}
