import * as T from 'three'
import {hill} from './site'

// A tree consists of branching crown cards, a horizontal crown for aerial views, and a solid bole.
function crown(random,top) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')
  const foliage=[]
  function branch(x,y,a,len,d) {
    const ex=x+Math.cos(a)*len,ey=y+Math.sin(a)*len
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo((x+ex)/2+random()*8-4,(y+ey)/2,ex,ey)
    c.strokeStyle='#65533f'
    c.lineCap='round'
    c.lineWidth=.9+d**1.74*.41
    c.stroke()
    if(d<3) foliage.push([ex,ey,random()*18+17])
    if(d===0) return
    for(let i=-1;i<=1;i+=2) {
      let next=a+i*(.26+.45*random())
      if(!top) next=next*.82-Math.PI*.09
      branch(ex,ey,next,len*(.59+.26*random()),d-1)
    }
  }
  if(top) {
    for(let i=0;i<11;i++) branch(256,256,2*Math.PI*i/11,63,4)
  } else {
    for(let i=0;i<11;i++) branch(256,387-i*5,-Math.PI*.5+(i-5)*.225,76+random()*36,4)
  }
  foliage.sort((a,b)=>b[1]-a[1])
  for(const [x,y,r] of foliage) {
    const tone=(top?.73:1.08-y*.00128)+random()*.25-.13
    for(let pass=0;pass<3;pass++) {
      const shade=Math.min(255,Math.floor((.55+pass*.23)*tone*242))
      c.fillStyle=`rgb(${shade},${shade},${shade})`
      c.beginPath()
      for(let j=0;j<36;j++) {
        const angle=random()*Math.PI*2
        const rad=Math.sqrt(random())*r
        const u=x+rad*Math.sin(angle),v=y+rad*Math.cos(angle)-pass*4
        const size=(1+random()*4)*(pass===0?1.45:1)
        c.moveTo(u+size,v)
        c.ellipse(u,v,size,size*.56,angle,0,Math.PI*2)
      }
      c.fill()
    }
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  return t
}

export function nursery(scene,m) {
  const {rand}=m
  const trees=[]
  const palette=['#6a873a','#577236','#72924b','#556f32','#849846','#486236','#537742','#748547','#557139']
  function add(x,z,h,gold) {
    const y=hill(x,z)
    const color=gold?(rand()>.45?'#d7a436':'#daa938'):palette[Math.floor(rand()*palette.length)]
    trees.push({x,y,z,h,color,rot:rand()*Math.PI,spread:h*(.62+rand()*.45)})
    if(y<.1) {
      m.shadow(x,z,.94*h,h,.11)
      m.block(x,z,h*.043,h*.043,2.84,true)
    }
  }
  function finish() {
    for(const top of [false,true]) {
      const mat=new T.MeshLambertMaterial({
        map:crown(rand,top),alphaTest:.38,side:T.DoubleSide,shadowSide:T.DoubleSide
      })
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal=normalize(mat3(viewMatrix)*vec3(0.04,1.,0.06));
        `)
      }
      const card=new T.PlaneGeometry(1,1)
      const group=new T.InstancedMesh(card,mat,trees.length*(top?1:3))
      const dummy=new T.Object3D()
      const tint=new T.Color()
      let i=0
      for(const {x,y,z,h,spread,rot,color} of trees) {
        tint.set(color)
        for(let k=0;k<(top?1:3);k++) {
          dummy.position.set(x,y+h*(top?.66:.53),z)
          dummy.rotation.set(top?-Math.PI*.5:.08,rot+k*Math.PI/3,0,'YXZ')
          dummy.scale.set(spread,top?spread:h,1)
          dummy.updateMatrix()
          group.setMatrixAt(i,dummy.matrix)
          group.setColorAt(i++,tint)
        }
      }
      group.name=top?'Canopy':'Branches'
      group.castShadow=true
      group.receiveShadow=false
      scene.add(group)
    }
    const trunk=new T.InstancedMesh(new T.CylinderGeometry(.106,.187,1,7),new T.MeshLambertMaterial({color:'#5b4e3e'}),trees.length)
    const matrix=new T.Matrix4()
    trees.forEach(({x,y,z,h},i)=>{
      trunk.setMatrixAt(i,matrix.makeScale(h/8,h*.56,h/8).setPosition(x,y+.215*h,z))
    })
    trunk.castShadow=true
    scene.add(trunk)
  }
  return {add,finish}
}
