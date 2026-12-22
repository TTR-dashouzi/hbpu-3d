import * as T from 'three'

export function materials(rand) {
  const noise=document.createElement('canvas')
  noise.width=noise.height=512
  const ctx=noise.getContext('2d')
  const im=ctx.createImageData(512,512)
  for(let i=0;i<im.data.length;i+=4) {
    im.data[i]=rand()*255
    im.data[i+1]=rand()*255
    im.data[i+2]=rand()*255
    im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
  const grit=new T.CanvasTexture(noise)
  grit.wrapS=grit.wrapT=T.RepeatWrapping
  grit.anisotropy=4
  const time={value:0}
  const cache=new Map()
  function facade(src) {
    if(cache.has(src.name)) return cache.get(src.name)
    const smoked=src.name==='Smoked glass'
    const glass=src.name==='Curtain glass'||src.name==='Window'||smoked
    const brick=src.name==='Red brick'||src.name==='Terracotta'||src.name==='Campus brick'
    const tile=src.name==='Clay tiles'
    const roof=src.name==='Roof'||src.name==='Flat roof'
    const mat=new T.MeshLambertMaterial({name:src.name,color:src.color})
    cache.set(src.name,mat)
    mat.customProgramCacheKey=()=>src.name
    mat.onBeforeCompile=shader=>{
      shader.uniforms.grit={value:grit}
      shader.uniforms.night=time
      shader.vertexShader='varying vec3 vPoint,vWorld,vFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vPoint=position;
        vWorld=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        vFace=normal;
      `)
      shader.fragmentShader=`varying vec3 vPoint,vWorld,vFace;
        uniform sampler2D grit;
        uniform float night;\n`+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 coord=abs(vFace.y)>.68?vPoint.xz:vec2(abs(vFace.x)>.64?vPoint.z:vPoint.x,vPoint.y);
        float grain=texture2D(grit,coord/6.).r-.5;
        float band=1.-smoothstep(.02,.25,length(fwidth(coord)));
        diffuseColor.rgb*=.94+.14*grain+.09*texture2D(grit,coord/48.).b;
        ${brick?`
          vec2 brick=coord/vec2(.38,.136);
          brick.x+=mod(floor(brick.y),2.)*.5;
          vec2 mortar=step(fract(brick),vec2(.032,.062));
          float variation=texture2D(grit,(floor(brick)+.5)/512.).g;
          diffuseColor.rgb*=1.+band*((variation-.5)*.27+.39*max(mortar.x,mortar.y));
        `:''}
        ${tile?`
          diffuseColor.rgb*=.96+.16*cos(coord.x*36.)*band;
          diffuseColor.rgb*=1.-.34*step(fract(coord.y*4.),.12)*band;
        `:''}
        ${roof?`
          vec2 seam=step(fract(coord/2.7),vec2(.018));
          diffuseColor.rgb*=1.-.21*max(seam.x,seam.y)*band;
        `:''}
        ${glass?`
          vec3 eye=normalize(vWorld-cameraPosition);
          vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
          vec3 reflected=reflect(eye,n);
          vec2 id=floor(coord/vec2(2.95,3.52))+floor(vWorld.xz*.015);
          float light=texture2D(grit,(id+.5)/512.).r;
          float reflection=smoothstep(-.35,.19,reflected.y);
          vec3 sky=mix(vec3(.036,.06,.053),vec3(.39,.61,.79),reflection);
          float fr=pow(1.-abs(dot(n,eye)),3.);
          diffuseColor.rgb*=.26+light*.65;
          totalEmissiveRadiance+=sky*(.28+fr*.46)*(1.-night*.91);
          ${smoked?'totalEmissiveRadiance*=.34;':''}
          totalEmissiveRadiance+=night*vec3(.94,.61,.26)*smoothstep(.52,.7,light);
        `:`
          diffuseColor.rgb*=.68+.32*smoothstep(0.,2.65,vPoint.y);
        `}
      `)
    }
    return mat
  }
  return {facade,grit,time}
}
