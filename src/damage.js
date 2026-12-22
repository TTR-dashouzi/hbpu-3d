import * as T from 'three'
import {local} from './site'

// Each 10 m cell points to its own short list of cuts. A distant impact adds
// no per-fragment work here, even when two buildings share a single draw call.
const width=128,rows=96
const cell=(x,z)=>Math.floor(x/10)+width/2+(Math.floor(z/10)+rows/2)*width
const damageGLSL=`
  varying vec3 damagePoint;
  uniform highp sampler2D damageMap;
  uniform bool hasDamage;
  vec4 damageEntry(int n){return texelFetch(damageMap,ivec2(n%128,n/128),0);}
  float scar(vec3 p){
    if(!hasDamage)return 1.;
    ivec2 id=ivec2(floor(p.xz*.1))+ivec2(64,48);
    vec2 span=damageEntry(id.x+id.y*128).xy;
    float edge=1.;
    for(int j=0;j<int(span.y);j++){
      vec4 c=damageEntry(int(span.x)+j);
      vec3 q=p-c.xyz;
      if(c.w<0.){
        if(abs(q.y)<.26 && length(q.xz)<-c.w)discard;
        continue;
      }
      float d=length(q)-c.w;
      if(d>1.6)continue;
      float chip=.17*sin(dot(q,vec3(3.2,5.1,2.4)))*cos(dot(q,vec3(4.3,-2.,3.8)))
                 +.085*sin(dot(q,vec3(11.9,8.2,14.6)));
      if(d<chip)discard;
      edge=min(edge,smoothstep(0.,1.24,d-chip));
    }
    return edge;
  }
`

export function destruction(scene,obstacles,ground) {
  const cells=new Map(),walls=[],liners=[],patched=new Set()
  const map={value:null},active={value:false}
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const rock=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
  function patch(mat) {
    if(patched.has(mat))return
    patched.add(mat)
    const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-damage'
    mat.onBeforeCompile=(shader,renderer)=>{
      compile.call(mat,shader,renderer)
      shader.uniforms.damageMap=map
      shader.uniforms.hasDamage=active
      shader.vertexShader='varying vec3 damagePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec4 rawPoint=vec4(position,1.);
        #ifdef USE_INSTANCING
          rawPoint=instanceMatrix*rawPoint;
        #endif
        damagePoint=(modelMatrix*rawPoint).xyz;
      `)
      shader.fragmentShader=damageGLSL+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        float intact=scar(damagePoint);
      `).replace('#include <opaque_fragment>',`
        outgoingLight=mix(outgoingLight*vec3(.07,.049,.036),outgoingLight,intact);
        #include <opaque_fragment>
      `)
    }
  }
  patch(depth)
  patch(rock)
  for(const mesh of scene.children) {
    if(!mesh.userData.structure && !mesh.userData.trim)continue
    if(mesh.userData.structure)walls.push(mesh)
    patch(mesh.material)
    if(mesh.castShadow)mesh.customDepthMaterial=depth
  }
  function upload() {
    let length=width*rows
    for(const entries of cells.values())length+=entries.length
    if(!map.value || map.value.image.data.length<length*4) {
      map.value?.dispose()
      const height=T.MathUtils.ceilPowerOfTwo(Math.ceil(length/width))
      map.value=new T.DataTexture(new Float32Array(4*width*height),width,height,T.RGBAFormat,T.FloatType)
    }
    const data=map.value.image.data
    data.fill(0,0,width*rows*4)
    let n=width*rows
    for(const [id,entries] of cells) {
      data[id*4]=n
      data[id*4+1]=entries.length
      for(const entry of entries)entry.toArray(data,n++*4)
    }
    map.value.needsUpdate=true
    active.value=cells.size>0
  }
  function register(point,r) {
    // Repeated shots deepen the terrain mesh without duplicating its paving cut.
    if(r<0 && cells.get(cell(point.x,point.z))?.some(c=>c.w<0 &&
      Math.hypot(c.x-point.x,c.z-point.z)<.22))return
    const entry=new T.Vector4(point.x,point.y,point.z,r)
    const reach=Math.abs(r)+1.6
    for(let i=Math.floor((point.x-reach)/10);i<=Math.floor((point.x+reach)/10);i++)
      for(let j=Math.floor((point.z-reach)/10);j<=Math.floor((point.z+reach)/10);j++){
        const id=cell(i*10,j*10)
        if(!cells.has(id))cells.set(id,[])
        cells.get(id).push(entry)
      }
    upload()
  }
  function open(x,y,z,margin=0) {
    if(!active.value)return false
    const entries=cells.get(cell(x,z))
    if(!entries)return false
    for(const c of entries) {
      if(c.w<0)continue
      const a=x-c.x,b=y-c.y,d=z-c.z
      const dist=Math.sqrt(a*a+b*b+d*d)+margin-c.w
      if(dist<-.26 || dist<.26 && dist<.17*Math.sin(a*3.2+b*5.1+d*2.4)*Math.cos(a*4.3-b*2+d*3.8)
        +.085*Math.sin(a*11.9+b*8.2+d*14.6))return true
    }
    return false
  }
  // Only keep the part of the jagged cavity that lies inside a solid. Thin
  // walls get a through-hole, while a thick building gets a recessed back.
  function lineCavity(point,normal,radius) {
    const solids=obstacles.filter(b=>b.structure &&
      Math.hypot(point.x-b.x,point.z-b.z)<radius+1+b.w+b.d && b.h>point.y-radius-1)
    const shell=new T.IcosahedronGeometry(radius,11)
    const pos=shell.attributes.position,v=new T.Vector3(),mid=new T.Vector3()
    const vertices=[],colors=[]
    for(let i=0;i<pos.count;i+=3) {
      mid.set(0,0,0)
      for(let j=i;j<i+3;j++) {
        v.fromBufferAttribute(pos,j)
        const k=.38+.1*Math.sin(5*v.x+2*v.y)*Math.cos(7*v.z-v.y)
        v.multiplyScalar(1+k/radius).add(point)
        pos.setXYZ(j,v.x,v.y,v.z)
        mid.addScaledVector(v,1/3)
      }
      if(mid.y<0 || !solids.some(b=>{
        if(mid.y>b.h+.1)return false
        const [u,w]=local(b,mid.x,mid.z)
        return b.round?Math.hypot(u,w)<b.w:Math.abs(u)<b.w && Math.abs(w)<b.d
      }))continue
      // Shade down into the cavity, leaving fractured masonry visible at the lip.
      const depth=-mid.sub(point).dot(normal)/radius
      const lip=1-T.MathUtils.smoothstep(depth,0,.92)
      const shade=.0025+lip*lip*(.032+Math.random()**2*.154)
      for(let j=i;j<i+3;j++) {
        vertices.push(pos.getX(j),pos.getY(j),pos.getZ(j))
        colors.push(shade,shade*.82,shade*.68)
      }
    }
    shell.dispose()
    if(!vertices.length)return
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    const liner=new T.Mesh(geometry,rock)
    liner.receiveShadow=true
    scene.add(liner)
    liners.push(liner)
  }
  const ray=new T.Raycaster(),matrix=new T.Matrix4(),normalMatrix=new T.Matrix3()
  function trace(start,dir,limit) {
    ray.set(start,dir)
    ray.far=limit
    const hits=ray.intersectObjects(walls,false)
    ray.intersectObjects(liners,false,hits)
    for(const {point:p,distance,face,object,instanceId} of hits) {
      if(open(p.x,p.y,p.z))continue
      if(object.isInstancedMesh)object.getMatrixAt(instanceId,matrix)
      else matrix.identity()
      matrix.premultiply(object.matrixWorld)
      const normal=face.normal.clone().applyNormalMatrix(normalMatrix.getNormalMatrix(matrix))
      if(normal.dot(dir)>0)normal.negate()
      return {distance,normal,type:'wall'}
    }
    return null
  }
  function impact(point,{type,normal}) {
    if(type==='wall') {
      register(point,3.35)
      lineCavity(point,normal,3.35)
    } else if(type==='ground' && ground.dig(point.x,point.z)) {
      register(point,-4.55)
    } else return false
    return true
  }
  function restore() {
    ground.restore()
    cells.clear()
    active.value=false
    for(const liner of liners) {
      liner.removeFromParent()
      liner.geometry.dispose()
    }
    liners.length=0
  }
  return {trace,impact,restore,open,heightAtPoint:ground.heightAtPoint,get changed(){return active.value}}
}
