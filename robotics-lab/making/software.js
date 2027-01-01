// Orthographic mesh renderer for devices without WebGL. Coordinates use Z up.
const bytes=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
export function software(item){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
  const meshes=[...item.look,...(item.object||[])].map(p=>{
    const pos=Float32Array.from(bytes(p.p,Int16Array),x=>x*p.scale)
    return {pos,verts:new Float32Array(pos.length),tri:bytes(p.i,p.wide?Uint32Array:Uint16Array),rgb:p.rgba.map(x=>.22+.78*x),base:7*(item.look.includes(p)?p.body:item.n-1)}
  })
  let span,center,image,depth
  return (ctx,v,w,h,angle)=>{
    const ratio=Math.min(1,460/Math.max(w,h)),W=Math.round(w*ratio),H=Math.round(h*ratio)
    if(!W||!H)return
    if(!image||canvas.width!==W||canvas.height!==H){
      canvas.width=W;canvas.height=H
      image=g.createImageData(W,H);depth=new Float32Array(W*H)
    }
    const pixels=image.data
    pixels.fill(0);depth.fill(-Infinity)
    const ca=Math.cos(angle),sa=Math.sin(angle),tilt=item.hand?.48:.2
    let lo=Infinity,hi=-Infinity,bottom=Infinity,top=-Infinity
    for(const {pos,verts,base:b} of meshes){
      const a=v[b+3]/32767,x=v[b+4]/32767,y=v[b+5]/32767,z=v[b+6]/32767
      const ox=(v[b]-v[0])*item.scale,oy=(v[b+1]-v[1])*item.scale,oz=(v[b+2]-v[2])*item.scale
      for(let j=0;j<pos.length;j+=3){
        const u=pos[j],l=pos[j+1],m=pos[j+2]
        const i=2*(y*m-z*l),k=2*(z*u-x*m),q=2*(x*l-y*u)
        const X=ox+u+a*i+y*q-z*k,Y=oy+l+a*k+z*i-x*q,Z=oz+m+a*q+x*k
        const d=ca*X+sa*Y,s=ca*Y-sa*X,t=tilt*d-Z
        verts[j]=s;verts[j+1]=t;verts[j+2]=d+tilt*Z
        if(!span){lo=Math.min(lo,s);hi=Math.max(hi,s);bottom=Math.min(bottom,t);top=Math.max(top,t)}
      }
    }
    if(!span){span=Math.max(hi-lo,top-bottom,.02);center=[(hi+lo)/2,(top+bottom)/2]}
    const scale=Math.min(W,H)*(item.study?.73:item.rolling?.66:.83)/span
    if(item.study){
      // Keep the floor at world Z = 0 even when the pelvis drops to the ground.
      const [x,y,z]=[v[0]*item.scale,v[1]*item.scale,v[2]*item.scale]
      center[1]=z-.72
      ctx.save()
      ctx.scale(w/W,h/H)
      ctx.strokeStyle='#8eb7c02e'
      ctx.lineWidth=.7
      ctx.beginPath()
      const point=(X,Y,first)=>{
        const a=W/2+scale*(ca*Y-sa*X-center[0]),b=H/2+scale*(tilt*(ca*X+sa*Y)+.72)
        if(first)ctx.moveTo(a,b)
        else ctx.lineTo(a,b)
      }
      for(let j=-18;j<=18;j++){
        const X=j*.2-x%0.2,Y=j*.2-y%0.2
        point(X,-3.6,true);point(X,3.6,false)
        point(-3.6,Y,true);point(3.6,Y,false)
      }
      ctx.stroke()
      ctx.restore()
    }
    for(const {verts:f,tri,rgb} of meshes){
      for(let j=0;j<f.length;j+=3){
        f[j]=(f[j]-center[0])*scale+W/2
        f[j+1]=(f[j+1]-center[1])*scale+H/2
        f[j+2]*=scale
      }
      for(let j=0;j<tri.length;j+=3){
        const a=tri[j]*3,b=tri[j+1]*3,c=tri[j+2]*3
        const x=f[a],y=f[a+1],z=f[a+2],u=f[b]-x,l=f[b+1]-y,m=f[b+2]-z,i=f[c]-x,k=f[c+1]-y,q=f[c+2]-z
        const det=u*k-l*i
        if(Math.abs(det)<.001)continue
        const left=Math.max(0,Math.ceil(x+Math.min(0,u,i))),right=Math.min(W-1,Math.floor(x+Math.max(0,u,i)))
        const low=Math.max(0,Math.ceil(y+Math.min(0,l,k))),high=Math.min(H-1,Math.floor(y+Math.max(0,l,k)))
        if(left>right||low>high)continue
        const nx=l*q-m*k,ny=m*i-u*q
        const light=110+165*Math.max(0,Math.sign(det)*(-.44*nx-.78*ny+.44*det)/Math.sqrt(nx*nx+ny*ny+det*det))
        for(let Y=low;Y<=high;Y++)for(let X=left;X<=right;X++){
          const s=((X-x)*k-(Y-y)*i)/det,t=((Y-y)*u-(X-x)*l)/det
          if(s<0||t<0||s+t>1)continue
          const o=Y*W+X,d=z+s*m+t*q
          if(depth[o]>=d)continue
          depth[o]=d
          pixels[4*o]=rgb[0]*light+12;pixels[4*o+1]=rgb[1]*light+18;pixels[4*o+2]=rgb[2]*light+22;pixels[4*o+3]=255
        }
      }
    }
    g.putImageData(image,0,0);ctx.drawImage(canvas,0,0,w,h)
  }
}
