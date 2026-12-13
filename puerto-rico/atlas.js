// Local vector atlas. Coordinates are deltas in Web Mercator degrees × 100,000.
const streetAtlas = (() => {
  const projection = L.Projection.SphericalMercator
  const unit = Math.PI * projection.R / 180 / 100000
  const zero = projection.project(L.latLng(18,-66))
  const features = streets.map(record => {
    const [kind, label] = record
    let x=0,y=0,left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    const points=[]
    for(let i=2;i<record.length;i+=2){
      x+=record[i]; y-=record[i+1]
      points.push(x,y)
      left=Math.min(left,x);top=Math.min(top,y)
      right=Math.max(right,x);bottom=Math.max(bottom,y)
    }
    return {kind,label,points,left,top,right,bottom}
  })
  // Keep the loaded map data lightweight on mobile.
  streets.length=0
  const cities=[
    [18.465,-66.117,'Viejo San Juan',13,16],[18.455,-66.073,'Condado',13,16],
    [18.448,-66.08,'Santurce',12,15],[18.452,-66.055,'Ocean Park',14,16],
    [18.22,-66.58,'PUERTO RICO',6,10],[18.455,-66.08,'San Juan',7,12],
    [18.01,-66.61,'Ponce',7,12],[18.2,-67.14,'Mayagüez',7,12],
    [18.4,-66.75,'Arecibo',7,13],[18.33,-65.65,'Fajardo',8,13],
    [18.28,-65.8,'El Yunque',9,14],[18.445,-66.012,'Isla Verde',11,15],
    [18.13,-65.4,'VIEQUES',8,13],[18.32,-65.29,'CULEBRA',9,13],
    [18.15,-65.44,'Isabel II',12,16],[18.1,-65.47,'Esperanza',12,16],
    [18.306,-65.30,'Dewey',13,16],[18.405,-65.95,'Carolina',10,12],
    [18.39,-65.725,'Luquillo',10,13],[18.266,-65.65,'Ceiba',10,13],
    [18.206,-65.84,'Naguabo',10,13]
  ]
  function paint(map,canvas,pins){
    const size=map.getSize()
    const w=size.x,h=size.y,d=Math.min(2,window.devicePixelRatio||1)
    if(!w||!h)return
    const z=map.getZoom(), center=projection.project(map.getCenter())
    const scale=map.options.crs.scale(z)/36000000
    const tx=w/2-(center.x-zero.x)/unit*scale, ty=h/2+(center.y-zero.y)/unit*scale
    canvas.width=w*d;canvas.height=h*d
    canvas.style.width=w+'px';canvas.style.height=h+'px'
    L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([0,0]))
    const ctx=canvas.getContext('2d')
    ctx.scale(d,d)
    ctx.lineJoin='round';ctx.lineCap='round'
    const parts=Array.from({length:9},()=>[])
    for (const f of features) {
      if(f.left*scale+tx>w+10||f.right*scale+tx< -10||f.top*scale+ty>h+10||f.bottom*scale+ty< -10)continue
      parts[f.kind].push(f)
    }
    const path=({points})=>{
      ctx.moveTo(tx+points[0]*scale,ty+points[1]*scale)
      for(let i=2;i<points.length;i+=2)ctx.lineTo(tx+points[i]*scale,ty+points[i+1]*scale)
    }
    function land(k,color,edge){
      ctx.fillStyle=color
      for(const shape of parts[k]){
        ctx.beginPath();path(shape);ctx.closePath()
        if(edge){ctx.lineWidth=5;ctx.strokeStyle='#fffdf2';ctx.stroke()}
        ctx.fill()
        if(edge){ctx.lineWidth=1.2;ctx.strokeStyle=edge;ctx.stroke()}
      }
    }
    land(0,'#faeed7','#98c6ad')
    land(6,'#b9dfac')
    land(7,'#ffe197')
    land(5,'#a5dfef')
    if(z>=16)land(8,'#f2d8bd')
    // Black ink is reserved for text and marker numbers.
    const labels=[]
    for(const [k,threshold,color,outline,base] of [
      [4,16,'#fffaf2','#e4ceb4',2],[3,13,'#fffefa','#e2cbb2',4],
      [2,9,'#ffe09b','#dfbd83',5],[1,6,'#ffb882','#e99b76',6]
    ]){
      if(z<threshold)continue
      const width=base*Math.min(2.8,Math.max(.2,2**((z-15)/2)))
      ctx.beginPath()
      for(const r of parts[k]){
        path(r)
        if(r.label && z>=threshold+1)labels.push(r)
      }
      if(z>=13){ctx.strokeStyle=outline;ctx.lineWidth=width+1.4;ctx.stroke()}
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
    }
    const used=[]
    for (const p of pins){
      const {x,y}=map.latLngToContainerPoint(p)
      if(!used.some(([l,t])=>Math.hypot(l+23-x,t+23-y)<46))used.push([x-23,y-23,x+24,y+24])
    }
    used.push([5,5,43,74])
    function labelAt(label,x,y,angle,font,color,limit=Infinity){
      ctx.font=font
      const length=ctx.measureText(label).width
      if(length>limit)return false
      const a=Math.abs(Math.cos(angle))*length/2+7,b=Math.abs(Math.sin(angle))*length/2+7
      if(x-a<3||x+a>w-3||y-b<4||y+b>h-14||used.some(([l,t,r,u])=>l<x+a+2&&r>x-a-2&&t<y+b+2&&u>y-b-2))return false
      used.push([x-a,y-b,x+a,y+b])
      ctx.save();ctx.translate(x,y);ctx.rotate(angle)
      ctx.textBaseline='middle';ctx.textAlign='center'
      ctx.strokeStyle='#fffdf5';ctx.lineWidth=3.7;ctx.fillStyle=color
      ctx.strokeText(label,0,0);ctx.fillText(label,0,0);ctx.restore()
      return true
    }
    for(const [lat,lng,name,min,max] of cities){
      if(z<min||z>max)continue
      const {x,y}=map.latLngToContainerPoint([lat,lng])
      labelAt(name,x,y,0,'bold 13px Helvetica, Arial','#364e43')
    }
    const seen=new Set()
    const bounds=L.bounds([0,0],[w,h])
    labels.sort((a,b)=>(b.right-b.left+b.bottom-b.top)-(a.right-a.left+a.bottom-a.top))
    for(const {label,points} of labels){
      if(seen.has(label))continue
      const text=label.replace(/^Avenida /,'Av. ').replace(/^Calle /,'C. ')
      if(text.length>34)continue
      let start=null, best=0, target
      for(let i=2;i<points.length;i+=2){
        const end=L.point(points[i]*scale+tx,points[i+1]*scale+ty)
        const prev=L.point(points[i-2]*scale+tx,points[i-1]*scale+ty)
        const seg=L.LineUtil.clipSegment(prev,end,bounds,false)
        if(!seg){start=null;continue}
        const [a,b]=seg
        if(!start)start=a
        // Accumulate straight runs, never span a sharp turn.
        if((b.x-start.x)*(b.x-a.x)+(b.y-start.y)*(b.y-a.y)<0.93*start.distanceTo(b)*a.distanceTo(b))start=a
        const length=start.distanceTo(b)
        if(length<=best)continue
        best=length
        let angle=Math.atan2(b.y-start.y,b.x-start.x)
        if(Math.abs(angle)>Math.PI/2)angle+=Math.PI
        target=[(b.x+start.x)/2,(b.y+start.y)/2,angle]
        if(length>180)start=b
      }
      if(!target||best<24)continue
      const [x,y,angle]=target
      const font='500 11px Arial'
      ctx.font=font
      const space=(best-ctx.measureText(text).width)/2
      if(space< -5)continue
      for(const shift of [0,.55,-.55,1,-1]){
        const off=shift*space
        if(labelAt(text,x+off*Math.cos(angle),y+off*Math.sin(angle),angle,font,'#674d39')){
          seen.add(label)
          break
        }
      }
    }
  }
  return (map,pins)=>{
    const canvas=L.DomUtil.create('canvas','paper-streets',map.getPane('tilePane'))
    let frame
    const redraw=()=>{
      frame=null
      if(canvas.isConnected && map.getPane('mapPane'))paint(map,canvas,pins)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(redraw)}
    map.on('move resize viewreset',schedule)
    map.once('unload',()=>{
      map.off('move resize viewreset',schedule)
      cancelAnimationFrame(frame)
    })
    redraw()
  }
})()
