import {courts,fields, X, Z, offset, local, rad} from './site'

const pitches=courts.map(([u,v,a])=>({x:X(u),z:Z(v),angle:rad(a),w:26,d:14}))
export function nearCourt(x,z,margin=0) {
  return pitches.some(b=>{
    const [u,v]=local(b,x,z)
    return Math.abs(u)<b.w/2+margin && Math.abs(v)<b.d/2+margin
  })
}

export function athletics(m) {
  const white='#e6e3d4'
  for(const f of fields) {
    const point=(u,v)=>offset(f,u*f.s,v*f.s)
    const box=(u,v,w,d,y,h,c)=>{
      const [x,z]=point(u,v)
      m.box(x,y,z,w*f.s,h,d*f.s,c,f.angle)
    }
    const stadium=(r,y,c)=>{
      box(0,0,r*2,38,y,.024,c)
      for(const j of [-19,19]) {
        const [x,z]=point(0,j)
        m.disc(x,y,z,r*2*f.s,.024,c)
      }
    }
    stadium(19.2,.083,'#c3b39c')
    stadium(18.4,.106,'#a04d3b')
    stadium(14,.135,'#427b42')
    for(let i=0;i<=6;i++) {
      const r=14.07+i*.68
      for(const s of [-1,1]) {
        const start=(s>0?0:-Math.PI)-f.angle
        const [x,z]=point(0,s*19)
        m.ring(x,z,r*f.s,.127,white,.061,start,start+Math.PI)
        box(s*r,0,.07,38,.132,.019,white)
      }
    }
    for(let i=-1;i<=2;i++) box(16.1,13+i*.93,4.1,.12,.128,.02,white)
    for(let j=0;j<14;j++) box(0,(j-6.5)*3.6,23,3.6,.155,.016,j%2?'#60934c':'#56904a')
    box(0,0,22,.12,.17,.016,white)
    m.ring(f.x,f.z,3.84*f.s,.161,white,.11)
    for(const s of [-1,1]) {
      box(11*s,0,.14,50,.172,.018,white)
      box(0,s*25,22,.14,.172,.018,white)
      for(const [w,h] of [[13,6],[7,2.6]]) {
        box(0,s*(25-h),w,.12,.172,.018,white)
        for(const k of [-1,1]) box(k*w/2,s*(25-h/2),.12,h,.172,.018,white)
      }
      for(const k of [-1,1]) {
        box(k*2.3,s*25,.14,.14,1.1,2,white)
        const [x,z]=point(k*19.6,s*18)
        m.cylinder(x,7.5,z,.26,15,'#717a7d')
        box(k*19.6,s*18,3.23,.45,15.45,1.74,'#485059')
        for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
          const [lx,lz]=point(k*19.6+i*.76-1.13,s*18+.25)
          m.add('light',lx,15.09+j*.74,lz,.55,.53,.23,'#e4e5db',f.angle)
        }
      }
      box(0,s*25,4.76,.14,2.11,.14,white)
    }
    for(let k=0;k<9;k++) {
      const h=.42+k*.29
      box(-19.9-k*.71,0,.73,32,h/2,h,'#a6a498')
      for(let j=-2;j<=2;j++) box(-19.9-k*.71,j*6.35,.44,5.48,h+.11,.18,j%2?'#647b8e':'#8e493d')
    }
    for(let j=-2;j<=2;j++) box(-25.54,j*7,.3,.3,3.62,7.24,'#464f57')
    box(-22.81,0,7.25,34,7.13,.25,'#d5d3c8')
    m.block(...point(-22.6,0),6.64*f.s,32*f.s,7.3,false,f.angle)
  }
  for(const b of pitches) {
    function rect(cx,cz,w,d,y,color) {
      const [x,z]=offset(b,cx,cz)
      m.box(x,y,z,w,.024,d,color,b.angle)
    }
    rect(0,0,b.w,b.d,.079,'#43786b')
    rect(0,0,23,12,.104,'#b2604e')
    rect(0,0,.11,12,.13,white)
    m.ring(b.x,b.z,1.68,.132,white,.1)
    for(const k of [-1,1]) {
      rect(0,k*5.7,22,.12,.13,white)
      rect(11*k,0,.11,11.5,.13,white)
      rect(k*8.76,0,4.3,4,.132,'#476e6a')
      m.ring(...offset(b,k*6.63,0),1.78,.15,white,.085)
      m.cylinder(...pole(offset(b,k*11.7,0)),.11,3.44,'#565f65')
    }
  }
}
function pole([x,z]) {return [x,1.72,z]}
