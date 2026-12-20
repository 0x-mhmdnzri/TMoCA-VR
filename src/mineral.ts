import * as T from 'three'

// One 32 cm repeat. R,G encode surface slopes, B encodes cavity depth.
// Wrap deposits at both boundaries before differentiating.
export function mineralDetail(){
 const n=512,field=new Float32Array(n*n),data=new Uint8Array(4*n*n)
 let seed=9501
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647}
 const index=(x:number,y:number)=>(x&511)+n*(y&511)
 for(let i=0;i<field.length;i++)field[i]=random()*.085
 for(let k=0;k<1850;k++){
  const cx=random()*n,cy=random()*n,r=.45+random()**5*4
  for(let x=Math.floor(cx-r);x<=cx+r;x++)for(let y=Math.floor(cy-r);y<=cy+r;y++){
   const q=((x-cx)**2+(y-cy)**2)/(r*r)
   if(q<1)field[index(x,y)]+=Math.min(.9,r*.24)*(1-q)
  }
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=index(x,y)
  data.set([field[index(x+1,y)]-field[index(x-1,y)],field[index(x,y+1)]-field[index(x,y-1)]]
   .map(s=>128+Math.round(115*T.MathUtils.clamp(s,-1,1))),4*i)
  data[4*i+2]=Math.min(255,255*field[i]);data[4*i+3]=255
 }
 const t=new T.DataTexture(data,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 return t
}
