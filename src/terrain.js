import * as T from 'three'
import {hill,surface} from './site'

// PlaneGeometry splits each quad along its bottom-left to top-right diagonal.
// Sample the same two triangles for tile borders, footsteps and rocket hits.
function heightAt(position,stride,u,v,component=1) {
  const col=Math.floor(u),row=Math.floor(v),i=row*stride+col
  const x=u-col,z=v-row
  const sample=n=>position.array[n*position.itemSize+component]
  const a=sample(i+1),b=sample(i+stride)
  return x+z<=1 ? sample(i)*(1-x-z)+a*x+b*z :
    sample(i+stride+1)*(x+z-1)+a*(1-z)+b*(1-x)
}

export function destructibleGround(ground) {
  const {index,attributes,parameters}=ground.geometry
  const {width,height,widthSegments:cols}=parameters
  const cells=3,size=cells*width/cols,steps=24,radius=5.4
  const tiles=new Map()
  const key=(i,j)=>j*(cols/cells)+i
  const tileX=x=>Math.floor((x+width/2)/size),tileZ=z=>Math.floor((z+height/2)/size)
  function create(i,j) {
    const left=i*size-width/2,top=j*size-height/2
    const geo=new T.PlaneGeometry(size,size,steps,steps)
    const {position,uv}=geo.attributes
    const cut=new T.BufferAttribute(new Float32Array(position.count),1)
    geo.setAttribute('cut',cut)
    const soil=new T.BufferAttribute(new Float32Array(position.count),1)
    geo.setAttribute('soil',soil)
    for(let n=0;n<position.count;n++) {
      const u=(n%(steps+1))/steps,v=Math.floor(n/(steps+1))/steps
      const x=left+u*size,z=top+v*size
      const y=heightAt(attributes.position,cols+1,(i+u)*cells,(j+v)*cells)
      position.setXYZ(n,x,y,z)
      uv.setXY(n,x/width+.5,.5-z/height)
    }
    const mesh=new T.Mesh(geo,ground.material)
    mesh.receiveShadow=true
    ground.add(mesh)
    // Replace just these triangles with a finer patch. Keep their exact indices for undo.
    const rows=[]
    for(let k=0;k<cells;k++) {
      const start=((j*cells+k)*cols+i*cells)*6,end=start+cells*6
      rows.push({start,data:index.array.slice(start,end)})
      index.array.fill(0,start,end)
      index.addUpdateRange(start,end-start)
    }
    index.needsUpdate=true
    const tile={left,top,mesh,rows,position,cut,soil}
    tiles.set(key(i,j),tile)
    return tile
  }
  function heightAtPoint(x,z,base) {
    if(!tiles.size)return base
    const tile=tiles.get(key(tileX(x),tileZ(z)))
    if(!tile || base>hill(x,z)+.19)return base
    const u=(x-tile.left)*steps/size,v=(z-tile.top)*steps/size
    const y=heightAt(tile.position,steps+1,u,v)+.075
    return base===hill(x,z)+.075 || heightAt(tile.cut,steps+1,u,v,0)>0 ? y : Math.max(base,y)
  }
  function dig(x,z) {
    // Leave elevated bridge decks and raised stair landings in place.
    if(surface(x,z)>hill(x,z)+.19)return false
    const depth=Math.min(3.1,2.1+hill(x,z)+.075-heightAtPoint(x,z,surface(x,z)))
    for(let j=tileZ(z-radius);j<=tileZ(z+radius);j++) {
      for(let i=tileX(x-radius);i<=tileX(x+radius);i++) {
        const tile=tiles.get(key(i,j))||create(i,j)
        const {position,cut,soil,mesh}=tile
        for(let n=0;n<position.count;n++) {
          const px=position.getX(n),pz=position.getZ(n)
          const d=Math.hypot(px-x,pz-z)/radius
          if(d>=1)continue
          const rough=Math.sin(px*4.2+pz*1.7)*Math.cos(pz*5.7-px*1.3)
          const rim=Math.max(0,1-Math.abs(d-.8)/.2)
          const bowl=1-T.MathUtils.smoothstep(d,.09,.83)
          const next=bowl*depth-rim*(.25+.095*rough)
          const old=cut.getX(n)
          const value=next>0?Math.max(next,old):old>0?old:Math.min(old,next)
          position.setY(n,position.getY(n)+old-value)
          cut.setX(n,value)
          soil.setX(n,Math.max(soil.getX(n),1-d))
        }
        position.needsUpdate=cut.needsUpdate=soil.needsUpdate=true
        mesh.geometry.computeVertexNormals()
        mesh.geometry.computeBoundingSphere()
      }
    }
    return true
  }
  function restore() {
    for(const {mesh,rows} of tiles.values()) {
      for(const {start,data} of rows) {
        index.array.set(data,start)
        index.addUpdateRange(start,data.length)
      }
      mesh.removeFromParent()
      mesh.geometry.dispose()
    }
    index.needsUpdate=true
    tiles.clear()
  }
  return {dig,restore,heightAtPoint}
}
