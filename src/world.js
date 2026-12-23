import * as T from 'three'
import { modeling } from './model'
import { materials } from './materials'
import { grounds } from './grounds'
import { buildings } from './buildings'
import { athletics } from './sports'
import { naiwa } from './naiwa'
import { launcher } from './launcher'
import { destruction } from './damage'
import { explosions } from './explosions'

export async function world(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.15,5500)
  const mobile=matchMedia('(pointer:coarse)').matches
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const sky=new T.HemisphereLight(0xdbeaff,0xffeacc,1.53)
  const sun=new T.DirectionalLight(0xffedd1,2.72)
  sun.position.set(-486,654,319)
  sun.castShadow=true
  const size=Math.min(renderer.capabilities.maxTextureSize,mobile?2048:4096)
  sun.shadow.mapSize.set(size,size)
  const frustum=sun.shadow.camera
  Object.assign(frustum,{left:-550,right:550,top:520,bottom:-520,near:2,far:1860})
  frustum.updateProjectionMatrix()
  sun.shadow.normalBias=.11
  sun.shadow.bias=-.00009
  scene.add(sun,sky,sun.target)
  const m=modeling(scene)
  const surfaces=materials(m.rand)
  const updateGate=await buildings(scene,m,surfaces)
  const ground=grounds(scene,m,surfaces,mobile)
  athletics(m)
  m.finish()
  const player=await naiwa(scene)
  const damage=destruction(scene,m.obstacles,ground)
  const effects=explosions(scene,surfaces.grit)
  const weapon=launcher(scene,camera,player.avatar,(point,hit)=>{
    effects.blast(point,hit.normal,hit.type)
    if(damage.impact(point,hit))renderer.shadowMap.needsUpdate=true
  })
  const dome=new T.Mesh(new T.SphereGeometry(4500,30,19),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{night:surfaces.time,grit:{value:surfaces.grit}},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float night;
    uniform sampler2D grit;
    varying vec3 v;
    float noise(vec2 p) {
      vec2 i=floor(p),f=fract(p);
      return texture2D(grit,(i+f*f*(3.-2.*f)+.5)/512.).r;
    }
    void main() {
      vec3 ray=normalize(v);
      float horizon=smoothstep(-.08,.55,ray.y);
      vec3 sky=mix(vec3(.87,.91,.93),vec3(.134,.387,.7),horizon);
      vec2 uv=ray.xz/max(.08,ray.y+.04)*2.;
      float cloud=noise(uv)*.5+noise(uv*2.)*.25+noise(uv*4.)*.125+noise(uv*8.)*.0625+noise(uv*16.)*.03125;
      sky=mix(sky,vec3(.97,.954,.91),smoothstep(.42,.66,cloud)*smoothstep(.015,.28,ray.y)*.89);
      float sun=max(0.,dot(ray,normalize(vec3(-486.,654.,319.))));
      sky+=vec3(1.,.9,.73)*(.38*pow(sun,24.)+.46*pow(sun,140.)+pow(sun,1700.));
      gl_FragColor=vec4(mix(sky,mix(vec3(.059,.091,.15),vec3(.003,.009,.029),horizon),night),1.);
      #include <colorspace_fragment>
    }`
  }))
  scene.add(dome)
  scene.fog=new T.Fog(0xdce8ed,210,670)
  function lighting(night) {
    surfaces.time.value=night?1:0
    scene.fog.color.set(night?0x435776:0xe1ebef)
    sky.color.set(night?0x849ccf:0xd7e6ff)
    sky.groundColor.set(night?0x707ba5:0xf7e5ce)
    sky.intensity=night?.54:1.51
    sun.color.set(night?0xa9c6ff:0xffe7c5)
    sun.intensity=night?.6:2.7
    m.illumination(night?1:0)
  }
  lighting(false)
  function resize() {
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.35:1.65))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  let localShadow=false
  function render(redrawShadow,distance) {
    const close=distance<25
    const pos=player.avatar.position
    if(close!==localShadow || close && sun.target.position.distanceTo(pos)>48) {
      localShadow=close
      const span=close?104:550
      Object.assign(frustum,{left:-span,right:span,top:span,bottom:-span})
      frustum.updateProjectionMatrix()
      sun.target.position.set(close?pos.x:0,0,close?pos.z:0)
      sun.position.set(-486,654,319).add(sun.target.position)
      sun.shadow.normalBias=close?.034:.18
      sun.shadow.bias=close?-.000022:-.00009
      redrawShadow=true
    }
    scene.fog.near=Math.max(86,distance-Math.min(115,distance*.13))
    scene.fog.far=scene.fog.near+(close?462:681)
    dome.position.copy(camera.position)
    if(redrawShadow) renderer.shadowMap.needsUpdate=true
    renderer.render(scene,camera)
  }
  function guest() {
    const frog=player.create()
    return {...frog,weapon:launcher(scene,null,frog.avatar)}
  }
  return {...player,scene,guest,weapon,damage,effects,updateGate,camera,lighting,render,resize,obstacles:m.obstacles}
}
