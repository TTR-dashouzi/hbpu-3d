import * as T from 'three'
import {blocks, X, Z, wisdom as tower, wisdomPlaza as plaza} from './site'

const circle=blocks.find(b=>b.type==='fountain')

// Road paint ends before the roundabout, leaving an uninterrupted circulating lane.
export function eastGround(ctx) {
  const {x,z}=circle
  function disk(r,c){
    ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
  }
  disk(17.61,'#63696a')
  disk(9.79,'#eeeece')
  disk(9.58,'#adac9f')
  ctx.save()
  ctx.beginPath();ctx.arc(x,z,13.38,0,Math.PI*2)
  ctx.strokeStyle='#f5efd8';ctx.lineWidth=.16;ctx.setLineDash([2.1,3.15]);ctx.stroke()
  ctx.setLineDash([])
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.28
    ctx.save();ctx.translate(x+13.34*Math.cos(a),z+13.34*Math.sin(a));ctx.rotate(a)
    ctx.fillStyle='#e5e6cf';ctx.beginPath();ctx.moveTo(0,-1.2);ctx.lineTo(.56,.36);ctx.lineTo(0,.08);ctx.lineTo(-.56,.36);ctx.fill()
    ctx.restore()
  }
  ctx.restore()
  // Keep trees and verge paint clear of the stepped forecourt.
  ctx.fillStyle='#c8c1b5'
  ctx.fillRect(tower.x-plaza.width/2-1,tower.z-plaza.front-1,plaza.width+2,plaza.front-plaza.rear+1)
  // Long lawn separating the two approaches to the tower.
  ctx.beginPath();ctx.moveTo(X(2003),Z(200));ctx.bezierCurveTo(X(1996),Z(222),X(1998),Z(370),X(2012),Z(442))
  ctx.bezierCurveTo(X(2016),Z(458),X(2016),Z(246),X(2003),Z(200));ctx.fillStyle='#688645';ctx.fill()
  ctx.fillStyle='#c7bbab';ctx.fillRect(X(2238),Z(401),18,17)
  ctx.fillStyle='#d9be6d'
  ctx.save();ctx.translate(X(2267),Z(443));ctx.rotate(.7854)
  for(let i=-2;i<=2;i++){
    ctx.fillRect(i*1.02,-2.4,.09,4.8);ctx.fillRect(-2.4,i*1.02,4.8,.09)
  }
  ctx.restore()
}

export function eastGarden(scene,m,plant){
  const {x,z}=circle
  // Thin falling jets in a single transparent mesh, including the central plume.
  const water=[],foam=[]
  function arc(angle,start,end,base,peak,landing,n,spread){
    let prev
    for(let i=0;i<=n;i++){
      const t=i/n,r=start+(end-start)*t
      const pt=[x+r*Math.sin(angle),base+(landing-base)*t+4*t*(1-t)*peak,z+r*Math.cos(angle)]
      if(prev)water.push(...prev,...pt)
      if(i>2&&i<n)foam.push(pt[0]+spread*(m.rand()-.5),pt[1]+spread*(m.rand()-.5),pt[2]+spread*(m.rand()-.5))
      prev=pt
    }
  }
  for(let i=0;i<52;i++)arc(i*2.4,.08,.34+.79*m.rand(),1.9,3.9+1.65*m.rand(),1.9,24,.44)
  for(let i=0;i<32;i++)arc(i*Math.PI/16,1.88,3.04,1.9,1.42+.28*Math.cos(i*.8),1.08,18,.12)
  for(const [verts,mat,ctor] of [[water,new T.LineBasicMaterial({color:0xcfeeff,transparent:true,opacity:.43,depthWrite:false}),T.LineSegments],[foam,new T.PointsMaterial({color:0xe9f6ff,transparent:true,opacity:.49,size:.103,depthWrite:false}),T.Points]]){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));const obj=new ctor(g,mat);obj.name='东门喷泉';scene.add(obj)
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5+.32,cx=x+Math.cos(a)*5.34,cz=z+Math.sin(a)*5.34
    for(let k=0;k<29;k++){
      const b=k*2.4,r=2.35*Math.sqrt(k/29)
      m.add('bush',cx+r*Math.cos(b),1.05+.18*m.rand(),cz+r*Math.sin(b),1.45,1.02,1.46,r>1.95?'#91a943':i%2?'#844e3e':'#673e38')
    }
    m.add('light',x+2.44*Math.cos(a),1.16,z+2.44*Math.sin(a),.17,.08,.17,'#c7edff')
  }
  m.ring(x,z,8.62,.17,'#b2a58d',.24)
  // Small roundabout sign, offset from the central sight line.
  m.cylinder(x-6.25,.89,z-6.17,.075,1.77,'#c4c5bf')
  m.add('cylinder',x-6.25,1.92,z-6.17,.94,.08,.94,'#186b98',.37,Math.PI/2)
  m.sign('↺',x-6.27,1.92,z-6.24,.88,.88,'#f7f7ef','',-Math.PI+.37)
  for(let i=0;i<19;i++){
    const t=i/18,u=2004+9*t*t,v=221+218*t
    for(const k of [-1,0,1]){
      const col=k===0?'#80483d':i%4?'#526533':'#88a143'
      m.add('bush',X(u)+k*1.09,.74,Z(v),2.17,k===0?1.49:1.01,3.42,col)
    }
  }
  for(const side of [-1,1])for(let j=0;j<12;j++){
    const v=207+j*20
    plant(X((side>0?2046:1965)+j*.65),Z(v),8.6+2.9*m.rand())
  }
  const sx=tower.x,sz=tower.z-plaza.stone,deck=plaza.tiers*plaza.rise+.075
  m.sign('湖北理工学院',sx,deck+1.64,sz-1.16,7.52,1.13,'#6f2824','',Math.PI)
  m.block(sx,sz,11.6,2.9,deck+3.1)
  for(const side of [-1,1])m.block(sx+side*(plaza.doorWidth/2+.48),tower.z-plaza.rear-1.6,1,3.2,deck+1.43)
  for(const side of [-1,1])for(const dist of plaza.beds){
    const bx=sx+side*plaza.bedX,bz=tower.z-dist
    m.block(bx,bz,3.1,6.5,deck+.59)
    for(let i=-3;i<=3;i++)for(const k of [-1,1]){
      m.add('bush',bx+k*.65,deck+.75,bz+i*.87,1.73,1.16+(i%2)*.1,1.72,(i+k)%3?'#536e34':'#748843')
    }
    plant(bx,bz,9.3+(dist===plaza.beds[0]?1.6:0))
  }
  for(let i=0;i<=12;i++){
    const bx=X(2147+i*6),bz=Z(447)
    m.cylinder(bx,1.68,bz,.084,3.36,'#245349')
    for(let j=0;j<=6;j++)m.box(bx+.62,1.61,bz+j*.003,.018,3.18,.018,'#416358',0,0,(j-3)*.21)
  }
  for(let j=0;j<11;j++)m.line(X(2147),Z(447),X(2219),Z(447),.17+j*.31,.034,'#315b4b',.03)
}
