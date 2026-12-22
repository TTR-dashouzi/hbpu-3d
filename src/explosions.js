import * as T from 'three'

// Camera-facing clouds and opaque fragments share two bounded instance batches.
const capacity=9,life=8,cloudCount=34,chipCount=56
export function explosions(scene,grit) {
  const slots=[],dummy=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0)
  const quad=new T.PlaneGeometry()
  const alpha=new T.InstancedBufferAttribute(new Float32Array(capacity*cloudCount*2),2)
  quad.setAttribute('density',alpha)
  const smoke=new T.InstancedMesh(quad,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{grit:{value:grit}},
    vertexShader:`
      attribute vec2 density;
      varying vec2 st,fade;
      varying vec3 tint;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        center.xy+=mat2(instanceMatrix)*position.xy;
        st=uv; fade=density; tint=instanceColor;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform sampler2D grit;
      varying vec2 st,fade;
      varying vec3 tint;
      float noise(vec2 p){
        vec2 f=fract(p);
        return textureLod(grit,(floor(p)+f*f*(3.-2.*f)+.5)/512.,0.).r;
      }
      void main(){
        vec2 p=st*4.+vec2(73.,29.);
        float n=noise(p)*.44+noise(p*2.1)*.26+noise(p*4.4)*.17+noise(p*9.)*.09+noise(p*19.)*.04;
        float d=1.-length(st-.5)*2.;
        float a=smoothstep(.01,.65,d+(n-.54)*.98)*smoothstep(0.,.26,d);
        vec3 fire=mix(vec3(1.,.056,.002),vec3(1.,.96,.54),smoothstep(.2,.93,d+n-.52));
        gl_FragColor=vec4(mix(tint*(.27+1.62*n),fire,fade.y),a*fade.x);
        #include <colorspace_fragment>
      }`
  }),capacity*cloudCount)
  const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),capacity*chipCount)
  const flash=new T.PointLight(0xff9a43,0,16,1.55)
  for(const batch of [smoke,chips]) {
    batch.visible=batch.frustumCulled=false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.setColorAt(0,color)
    batch.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  scene.add(smoke,chips,flash)
  function blast(point,normal,type) {
    if(slots.length===capacity)slots.shift()
    const center=point.clone().addScaledVector(normal,.34)
    const clouds=Array.from({length:cloudCount},(_,i)=>{
      const angle=Math.random()*Math.PI*2
      return {angle,x:Math.sin(angle),z:Math.cos(angle),k:.62+.68*Math.random(),
        delay:i<22?(i/22)**1.55*4.7:Math.random()*.06}
    })
    const fragments=Array.from({length:chipCount},(_,i)=>{
      const spark=i<25
      const v=new T.Vector3().randomDirection()
      if(v.dot(normal)<0)v.reflect(normal)
      v.multiplyScalar((spark?22:14)*(.31+Math.random()*.69))
      v.y+=3.8
      return {v,spark,size:spark?.023:.05+Math.random()**2*.23,
        color:new T.Color(spark?0xff9124:type==='ground'?0x67432a:0x81766b).multiplyScalar(.47+Math.random())}
    })
    slots.push({center,normal,clouds,fragments,t:0})
    flash.position.copy(center).addScaledVector(normal,1.1)
  }
  function clear() {
    slots.length=0
    smoke.visible=chips.visible=false
    flash.intensity=0
  }
  function update(dt) {
    let c=0,f=0
    flash.intensity=0
    for(const slot of slots) {
      const {center,normal,clouds,fragments}=slot
      const t=slot.t+=dt
      flash.intensity=Math.max(flash.intensity,285*Math.max(0,1-t/.36)**3)
      if(t<1.65)for(const {v,spark,size,color} of fragments) {
        const remaining=1-t/(spark?.45:1.65)
        if(remaining<=0)continue
        dummy.position.copy(center).addScaledVector(v,t/(1+t*.47))
        dummy.position.y-=10*t*t
        const r=size*Math.min(1,remaining*3.2)
        if(spark) {
          dummy.quaternion.setFromUnitVectors(up,v.clone().normalize())
          dummy.scale.set(r,r*16,r)
        } else {
          dummy.rotation.set(t*v.z,t*7,t*v.x)
          dummy.scale.set(r,r*.59,r*1.35)
        }
        dummy.updateMatrix()
        chips.setMatrixAt(f,dummy.matrix)
        chips.setColorAt(f++,color)
      }
      for(const [i,p] of clouds.entries()) {
        const age=t-p.delay,fire=i>=27,dust=i>=22 && !fire
        const u=age/(fire?.52:dust?1.41:3.28)
        if(u<=0 || u>=1)continue
        let scale,opacity
        dummy.position.copy(center)
        if(fire || dust) {
          const spread=(fire?2.45:5.7)*p.k*(1-(1-u)**3)
          dummy.position.addScaledVector(normal,spread*.41)
          dummy.position.x+=spread*p.x
          dummy.position.z+=spread*p.z
          dummy.position.y+=fire?u*1.52:age*.48
          scale=(fire?4.65:5.3)*p.k*(.46+Math.sin(u*2.3))
          opacity=(fire?1:.55)*(1-u*u)
          color.setHex(0x9d8168)
        } else {
          const strength=1-.53*(p.delay/4.7)
          const drift=.27+age*.72
          dummy.position.addScaledVector(normal,.38+u*.88)
          dummy.position.x+=p.x*drift+age*.76
          dummy.position.z+=p.z*drift
          dummy.position.y+=age*(1.75+p.k*.55)
          scale=(2.65+3.68*Math.sqrt(u))*p.k*strength
          opacity=.92*strength*Math.min(1,age*5)*(1-u*u)
          color.setScalar(.006+.053*u*u+.005*p.k)
        }
        dummy.rotation.set(0,0,p.angle+age*.42)
        dummy.scale.setScalar(scale)
        dummy.updateMatrix()
        smoke.setMatrixAt(c,dummy.matrix)
        smoke.setColorAt(c,color)
        alpha.setXY(c++,opacity,fire?1:0)
      }
    }
    while(slots.length && slots[0].t>=life)slots.shift()
    smoke.count=c
    chips.count=f
    alpha.needsUpdate=true
    for(const batch of [smoke,chips]) {
      batch.visible=batch.count>0
      batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
    }
  }
  return {blast,clear,update,get busy(){return slots.length>0}}
}
