import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {field,types,worldPoint,shape,floorAt} from './hideField'

// Bake each coloured prop into one mesh. Players and scenery use the same templates.
function template(type) {
  const parts=[]
  function part(g,color,x,y,z,rx=0,ry=0,rz=0) {
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const rgb=new T.Color(color),count=g.attributes.position.count,data=new Float32Array(count*3)
    for(let i=0;i<count;i++)rgb.toArray(data,i*3)
    g.setAttribute('color',new T.BufferAttribute(data,3));parts.push(g)
  }
  const box=(x,y,z,w,h,d,color,...angles)=>part(new T.BoxGeometry(w,h,d),color,x,y,z,...angles)
  const cyl=(x,y,z,r,R,h,color,...angles)=>part(new T.CylinderGeometry(r,R,h,16),color,x,y,z,...angles)
  const dark=0x213242,metal=0x97aeb3,white=0xf5f3e6,orange=0xff6b24,glass=0x254d63
  if(type<2||type===10) {
    const van=type===1,paint=type===10?0xffbd24:van?0xf3eee1:0x327fd0,w=van?1.9:1.8,d=van?4.28:4.02
    box(0,.6,0,w,.68,d,paint)
    box(0,.36,0,w+.02,.15,d+.03,dark)
    const h=van?1.94:1.41,roof=van?3.46:2.14,mid=van?.32:.1
    box(0,(h+.9)/2,mid,w-.13,h-.9,roof,glass)
    box(0,h,mid,w-.09,.115,roof+.05,paint)
    if(!van) {
      box(0,1.15,-1.16,1.63,.67,.09,glass,.69)
      box(0,1.15,1.36,1.63,.66,.09,glass,-.69)
    }else {
      box(0,1.41,1.48,w-.08,1.04,1.20,paint)
      box(0,1.52,2.09,1.48,.55,.04,glass)
      box(0,1.05,2.12,.045,1.68,.03,metal)
    }
    for(const side of [-1,1]) {
      box(side*(w/2-.06),(h+.88)/2,mid,.09,h-.86,.12,paint)
      box(side*(w/2+.01),1,-1.02,.15,.12,.22,dark)
      box(side*(w/2-.28),.74,-d/2,.39,.16,.06,0xffefac)
      box(side*(w/2-.26),.75,d/2,.36,.23,.06,0xe63f36)
      for(const k of [-1,1]) {
        const z=k*(van?1.36:1.25)
        cyl(side*(w/2-.05),.345,z,.345,.345,.19,0x17242b,0,0,Math.PI/2)
        cyl(side*(w/2+.05),.345,z,.19,.19,.027,metal,0,0,Math.PI/2)
        cyl(side*(w/2+.07),.345,z,.09,.09,.03,dark,0,0,Math.PI/2)
        box(side*(w/2+.01),.83,k*.64,.04,.05,.21,metal)
        box(side*(w/2-.076),(h+.9)/2,mid+k*(roof/2-.05),.085,h-.9,.095,paint)
      }
      box(0,.53,side*d/2,.47,.14,.08,0x28659c)
    }
    box(0,.76,-d/2,.72,.16,.07,dark)
    box(0,.77,-d/2-.04,.11,.09,.025,white)
    if(type===10) {
      box(0,1.57,.1,.68,.21,.32,white);box(0,1.57,-.07,.48,.1,.02,0x099c7a)
      for(const k of [-1,1])for(let i=-4;i<=4;i++)box(.91*k,.72,i*.21,.035,.15,.21,i%2?white:dark)
    }
  }else if(type===2) {
    for(let i=0;i<4;i++)box(0,.46,-.21+i*.14,2.08,.08,.12,0xc98948)
    for(let i=0;i<3;i++)box(0,.61+i*.145,.27,2.08,.118,.07,0xaa6036)
    for(const x of [-.83,.83]) {
      for(const z of [-.21,.23])box(x,.23,z,.088,.46,.088,dark)
      box(x,.65,.27,.075,.58,.07,dark);box(x,.39,0,.11,.09,.6,dark)
    }
  }else if(type===3) {
    box(0,.27,0,1.4,.53,.72,0xa95b41);box(0,.53,0,1.52,.13,.81,0xe9be8e)
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*.206
      part(new T.SphereGeometry(.269,8,6),i%2?0x3a9259:0x5d9e48,x,.77,0)
      for(const z of [-.12,.12])part(new T.SphereGeometry(.083,6,4),i%2?0xffb648:0xff6c6a,x,.97,z)
    }
  }else if(type===4) {
    box(0,.52,0,.69,1,.65,0x098b75);box(0,1.045,0,.78,.16,.74,0x145457)
    for(const k of [-1,1]) {
      box(0,.82,k*.331,.49,.155,.02,dark)
      box(0,.47,k*.337,.23,.23,.025,white,0,0,.785)
      box(0,.47,k*.355,.113,.113,.025,0x168f75,0,0,.785)
    }
  }else if(type===5) {
    box(0,.06,0,.68,.12,.68,dark)
    cyl(0,.475,0,.063,.285,.74,orange)
    cyl(0,.5,0,.148,.195,.147,white)
  }else if(type===6) {
    box(0,.97,0,1.15,1.94,.89,0xda413b)
    box(-.088,1.29,-.453,.83,1.04,.035,glass)
    for(let j=0;j<3;j++) {
      for(let k=0;k<5;k++)cyl(-.395+k*.151,.99+j*.306,-.49,.049,.049,.194,[0xffcd53,0x32a8b9,white,0x8ed28d][(k+j)%4])
      box(-.088,.865+j*.306,-.485,.832,.038,.07,white)
    }
    box(.426,1.18,-.464,.18,.35,.057,dark);box(.426,1.26,-.50,.115,.082,.03,0x75ecc8)
    box(0,.34,-.455,.81,.26,.066,dark);box(0,.49,-.48,.89,.04,.08,metal)
    for(const k of [-1,1])box(k*.58,1.12,0,.021,.23,.89,white,0,0,0)
  }else if(type===7||type===8||type===9) {
    const bike=type===7,cargo=type===9,paint=bike?0xf8b829:cargo?0x147d69:0x3bbdd0
    const wheel=(x,z,r)=>{
      part(new T.TorusGeometry(r-.044,.044,6,16),dark,x,r,z,0,Math.PI/2)
      cyl(x,r,z,.075,.075,.15,metal,0,0,Math.PI/2)
      for(let i=0;i<5;i++)box(x,r,z,.03,.024,r*1.75,metal,i*Math.PI/5)
    }
    wheel(0,cargo?-1.07:-.6,.3)
    if(cargo){
      for(const k of [-1,1])wheel(.56*k,.74,.32)
      box(0,.55,.57,1.41,.24,1.6,dark);box(0,1.23,.57,1.36,1.1,1.56,paint)
      for(const k of [-1,1]) {
        box(.684*k,1.23,.57,.02,.33,1.55,white);box(.31*k,1.23,1.36,.03,1.05,.02,metal)
        box(.54*k,.57,1.37,.18,.11,.02,orange)
      }
    }else wheel(0,.6,.3)
    const front=cargo?-.96:-.5,back=cargo?-.45:.32
    box(0,.7,front,.07,.86,.08,dark,.22);box(0,1.09,front+.09,.7,.065,.08,dark)
    box(0,.65,back,.08,.56,.08,paint,.22);box(0,.92,back+.04,bike?.23:.4,.1,bike?.29:.49,dark)
    if(bike){
      box(0,.58,-.23,.07,.07,.92,paint,.72);box(0,.75,-.03,.065,.065,.7,paint,.15)
      box(0,.35,.42,.055,.06,.44,paint,.19);box(0,.96,-.69,.41,.22,.33,metal)
      box(0,.3,.23,.44,.04,.08,dark)
    }else{
      box(0,.42,(front+back)/2,.43,.15,back-front+.21,paint)
      box(0,.64,back,.4,.46,.41,paint);box(0,.74,front,.43,.65,.23,paint,.18)
      box(0,.99,front-.09,.25,.14,.08,0xfff1af)
    }
  }else if(type===11) {
    box(0,1.02,0,2.6,2.04,.75,0x136374)
    for(let i=-2;i<=2;i++)for(let j=0;j<5;j++) {
      const y=.26+j*.38
      box(.51*i,y,-.38,.48,.35,.03,i?0x65c5c0:j===3?dark:white)
      box(.51*i+.14,y+.06,-.4,.1,.035,.02,metal)
    }
  }else if(type===12) {
    for(const k of [-1,1]) {
      box(k*.95,1,0,.09,2,.09,dark);box(k*.95,.055,0,.29,.11,.57,dark)
      box(0,1.43,k*.08,2,.99,.04,white)
      for(let i=-1;i<=1;i++) {
        box(.61*i,1.45,k*.11,.51,.68,.02,[0x8cb5cb,0xffb569,0x55ad9b][i+1])
        for(let j=0;j<3;j++)box(.61*i,1.31+j*.09,k*.13,.34,.025,.02,white)
      }
    }
    box(0,2.05,0,2.34,.2,.55,0x19776a)
  }else if(type===13) {
    const red=0xd63532
    cyl(0,.39,0,.17,.19,.78,red);cyl(0,.075,0,.27,.27,.15,dark)
    cyl(0,.76,0,.235,.235,.1,white);cyl(0,.86,0,.085,.22,.16,red)
    cyl(0,.49,0,.12,.12,.7,red,0,0,Math.PI/2)
    for(const k of [-1,1])cyl(k*.34,.49,0,.14,.14,.09,metal,0,0,Math.PI/2)
  }else if(type===14) {
    for(const k of [-1,1]) {
      box(.77*k,.54,0,.09,1.06,.09,dark);box(.77*k,.06,0,.22,.12,.7,dark)
    }
    box(0,.78,0,1.98,.47,.13,white)
    for(let i=-3;i<=3;i++)box(i*.26,.78,0,.135,.47,.15,orange,0,0,-.41)
  }else if(type===15||type===17) {
    const barrel=type===17,r=barrel?.39:.133,h=barrel?1:.83
    cyl(0,h/2,0,r,r,h,barrel?0x2471ac:dark)
    cyl(0,.055,0,barrel?.41:.25,barrel?.41:.25,.11,dark)
    for(const f of [.48,.77,.97])cyl(0,h*f,0,r+.018,r+.018,barrel?.05:.085,barrel?metal:0xffbf35)
  }else if(type===16) {
    cyl(0,1.1,0,.055,.055,2.2,metal);cyl(0,.08,0,.25,.26,.16,dark)
    for(const k of [-1,1]) {
      const h=1.81+k*.264
      box(0,h,0,1.42,.34,.13,k<0?0x188875:0x3368ac)
      box(0,h,0,.83,.068,.15,white)
      for(const j of [-1,1])box(k*.41,h+j*.058,0,.19,.065,.16,white,0,0,-j*k*.69)
    }
  }else if(type===18||type===19) {
    const desk=type===18,w=desk?1.4:.57,d=desk?.8:.55,h=desk?.76:.45
    box(0,h,0,w,.1,d,desk?0xd9a168:0x418f90)
    for(const k of [-1,1])for(const j of [-1,1])box(k*(w/2-.07),h/2,j*(d/2-.07),.05,h,.05,dark)
    if(desk)box(0,.59,.31,1.3,.28,.07,0xa56b3a)
    else box(0,.72,.24,.56,.44,.08,0x418f90)
  }else if(type===20) {
    box(0,.33,0,.92,.66,.76,0xc8894b);box(0,.34,0,.16,.66,.77,0xeac080)
    box(.245,.36,-.39,.24,.15,.014,white)
    for(let i=0;i<5;i++)box(.18+i*.028,.36,-.399,.015,.1,.008,dark)
  }else if(type===21) {
    box(0,.45,0,.61,.74,.43,0xb54553)
    for(const k of [-1,1]) {
      box(k*.115,.94,0,.037,.34,.033,metal)
      for(const j of [-1,1])cyl(.23*k,.075,.15*j,.074,.074,.075,dark,0,0,Math.PI/2)
      for(let i=-2;i<=2;i++)box(i*.11,.45,.218*k,.035,.6,.025,0xde6b6d)
    }
    box(0,1.1,0,.3,.068,.075,dark)
  }else if(type===22) {
    cyl(0,.07,0,.3,.37,.14,dark);cyl(0,1.25,0,.043,.043,2.5,white)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      part(new T.CylinderGeometry(.035,1.24,.47,3,1,true,a,Math.PI/6),i%2?white:0xf08139,0,2.26,0)
    }
  }else if(type===23) {
    cyl(0,.3,0,.39,.25,.6,0xb56042);cyl(0,.57,0,.42,.42,.12,0xe2aa7e)
    cyl(0,.8,0,.074,.095,.62,0x694d36)
    for(let i=0;i<4;i++)part(new T.SphereGeometry(.35,10,7),i%2?0x3c8747:0x72a74f,Math.cos(i*2)*.2,1+i*.075,Math.sin(i*2)*.2)
  }
  const merged=mergeGeometries(parts)
  for(const g of parts)g.dispose()
  return merged
}

export function propScene(game) {
  const root=new T.Group(),models=types.map((_,i)=>template(i)),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,side:T.DoubleSide})
  const mask=document.createElement('canvas')
  mask.width=mask.height=64
  const ctx=mask.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#fff');fade.addColorStop(.54,'#ffffffbb');fade.addColorStop(1,'#ffffff00')
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64)
  const ground=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),color:0x162b28,transparent:true,opacity:.32,depthWrite:false})
  const shadow=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const lineMat=new T.MeshBasicMaterial({color:0xffe495}),lineGeo=new T.BoxGeometry(1,.032,1)
  const ringMat=new T.MeshBasicMaterial({color:0xffdc55,depthTest:false,transparent:true,opacity:.93})
  const ring=new T.Mesh(new T.RingGeometry(.94,1,48).rotateX(-Math.PI/2),ringMat)
  ring.renderOrder=5;ring.visible=false;root.add(ring)
  const marker=new T.Mesh(new T.ConeGeometry(.17,.32,6).rotateX(Math.PI),ringMat)
  marker.renderOrder=5;marker.visible=false;root.add(marker)
  const frog=game.guest();frog.avatar.visible=frog.footShadow.visible=false
  // Each type has one draw call. Slot indices stay private to the renderer.
  const batches=[],instances=new Map(),transform=new T.Matrix4()
  const veil=new T.MeshBasicMaterial({color:0xffc441,transparent:true,opacity:.15,depthWrite:false})
  root.position.set(field.x,0,field.z);root.rotation.y=field.yaw
  game.scene.add(root)
  for(const k of [-1,1])for(const edge of [0,1]) {
    for(const panel of [false,true]) {
      const m=new T.Mesh(lineGeo,panel?veil:lineMat)
      m.position.set(edge?0:field.w*k,panel?.83:.13,edge?field.d*k:0)
      m.scale.set(edge?field.w*2:.18,panel?48:3,edge?.18:field.d*2);root.add(m)
    }
  }
  function allocate(geometry,material,count) {
    const batch=new T.InstancedMesh(geometry,material,count)
    batch.count=0;batch.frustumCulled=false
    root.add(batch);return batch
  }
  let bases
  function paint(p) {
    const y=floorAt(p)
    if(p.type<0) {
      const [x,z]=worldPoint(p.x,p.z)
      frog.avatar.position.set(x,y,z);frog.footShadow.position.set(x,y+.037,z)
      frog.avatar.rotation.y=p.yaw??field.yaw
      frog.avatar.visible=frog.footShadow.visible=true
      return
    }
    let slot=instances.get(p.slot)
    if(!slot){slot={base:bases.count++};instances.set(p.slot,slot)}
    if(slot.type!==p.type) {
      // A transformation frees the previous index for reuse by swapping in the last instance.
      if(slot.type!==undefined) {
        const old=batches[slot.type],last=--old.count
        if(slot.index!==last) {
          const other=old.userData.slots[last]
          old.getMatrixAt(last,transform);old.setMatrixAt(slot.index,transform)
          old.userData.slots[slot.index]=other;other.index=slot.index;old.instanceMatrix.needsUpdate=true
        }
        old.userData.slots.pop()
      }
      const batch=batches[p.type]
      slot.type=p.type;slot.index=batch.count++;batch.userData.slots.push(slot)
    }
    const batch=batches[p.type]
    batch.setMatrixAt(slot.index,transform.makeTranslation(p.x,y,p.z));batch.instanceMatrix.needsUpdate=true
    bases.setMatrixAt(slot.base,transform.makeScale(shape(p).w*2.5,1,shape(p).d*2.5).setPosition(p.x,y+.022,p.z))
    bases.instanceMatrix.needsUpdate=true
  }
  function reset() {
    for(const mesh of [...batches,bases])if(mesh){root.remove(mesh);mesh.dispose()}
    batches.length=0;instances.clear();bases=null
    frog.avatar.visible=frog.footShadow.visible=false
  }
  function rebuild(props) {
    reset();highlight(null)
    if(!props.length)return
    const counts=types.map(()=>0)
    for(const p of props)if(p.type>=0)counts[p.type]++
    for(const [i,g] of models.entries()) {
      const batch=allocate(g,mat,counts[i]+7)
      batch.receiveShadow=true;batch.userData.slots=[];batches.push(batch)
    }
    bases=allocate(shadow,ground,props.length)
    props.forEach(paint)
  }
  function highlight(p) {
    ring.visible=marker.visible=!!p
    if(!p)return
    const {w,d,h}=shape(p)
    ring.position.set(p.x,floorAt(p)+.06,p.z);ring.scale.set(w+.23,1,d+.23)
    marker.position.set(p.x,floorAt(p)+h+.47,p.z)
  }
  function dispose() {
    reset();veil.dispose();root.removeFromParent();frog.weapon.dispose();frog.dispose()
    for(const g of [...models,mat,ground.map,ground,shadow,lineMat,lineGeo,ringMat,ring.geometry,marker.geometry])g.dispose()
  }
  return {rebuild,paint,highlight,dispose,frog}
}
