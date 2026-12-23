import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import bytes from './naiwa.glb'
import {clone} from 'three/addons/utils/SkeletonUtils.js'

export const colors=['#e6ae18','#20b886','#4c9cef','#f27795','#ab7be7','#f5803c','#52ccdb','#a1c735']

export async function naiwa(scene) {
  const {scene:template}=await new GLTFLoader().parseAsync(bytes.buffer,'')
  const create=()=>rig(scene,clone(template))
  return {...create(),create}
}

function rig(scene,avatar) {
  const skins=[]
  scene.add(avatar)
  avatar.traverse(obj=>{
    if(!obj.isMesh)return
    if(obj.material.name==='Skin') {
      obj.material=obj.material.clone()
      skins.push([obj.material,obj.material.color.clone()])
    }
    obj.receiveShadow=true
    obj.material.roughness=obj.material.name==='Skin'?.83:.48
  })
  const bone=name=>avatar.getObjectByName(name)
  const core=bone('Core'),head=bone('Head'),rest=core.position.y
  const limbs=['L','R'].map((side,i)=>({
    sign:i?1:-1,arm:bone('Shoulder'+side),elbow:bone('Elbow'+side),
    hip:bone('Hip'+side),knee:bone('Knee'+side),ankle:bone('Ankle'+side)
  }))
  function grip(pitch) {
    const {arm,elbow}=limbs[1]
    arm.rotation.set(.68-T.MathUtils.clamp(pitch,-.57,.53)*.85,0,0)
    elbow.rotation.x=1.32
  }
  let phase=0
  function pose(dt,speed,airborne) {
    const running=Math.min(1,speed/10.6)
    if(speed && !airborne) phase+=dt*(7+speed*.74)
    else phase=0
    const swing=Math.sin(phase)
    core.position.y=rest-.055*swing*swing
    core.rotation.y=swing*.085
    head.rotation.y=-core.rotation.y*.72
    head.rotation.x=airborne?.09:0
    for(const {sign,arm,elbow,hip,knee,ankle} of limbs) {
      const step=sign*swing
      const flex=airborne?1.05:Math.max(0,sign*Math.cos(phase))*running*.81
      hip.rotation.x=airborne?.52:step*(.4+running*.26)+flex*.48
      knee.rotation.x=-flex
      ankle.rotation.x=airborne?-.21:-hip.rotation.x+flex*.73
      arm.rotation.x=airborne?.34:-step*(.34+running*.25)
      arm.rotation.z=sign*(airborne?.62:Math.abs(step)*.085)
      elbow.rotation.x=airborne?.26:running*.27
    }
  }
  const disk=document.createElement('canvas')
  disk.width=disk.height=64
  const brush=disk.getContext('2d')
  const radial=brush.createRadialGradient(32,32,0,32,32,32)
  radial.addColorStop(0,'#1e1912dd')
  radial.addColorStop(1,'#19191100')
  brush.fillStyle=radial
  brush.fillRect(0,0,64,64)
  const footShadow=new T.Mesh(new T.PlaneGeometry(1.45,1.12).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false}))
  scene.add(footShadow)
  function tint(index) {
    for(const [mat,base] of skins) {
      if(!index)mat.color.copy(base)
      else mat.color.set(colors[index])
    }
  }
  function dispose() {
    avatar.removeFromParent()
    footShadow.removeFromParent()
    footShadow.geometry.dispose()
    footShadow.material.map.dispose()
    footShadow.material.dispose()
    for(const [mat] of skins)mat.dispose()
    avatar.traverse(obj=>obj.skeleton?.dispose())
  }
  return {avatar,pose,grip,footShadow,tint,dispose}
}
