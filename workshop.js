import {surfaces} from './maps.js'
const pictures={}, sounds={}
const parts=['steel','brass','music'], stains=['rust','oxide']
const names=['老扳手','黄铜铃','八音盒']
const sockets=[[388,221,80],[441,343,68],[312,369,78]]
const tau=Math.PI*2
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const local=(p,l)=>({x:(p.x-l.x)/l.k,y:(p.y-l.y)/l.k})
const dist=(x,y,u,v)=>Math.hypot(x-u,y-v)
let layer,pen,opened,removed,since=-10,activeTool=null
let fx=[],gear=null,clock=0,finishedAt=0
let wakeUp=null, loading=false, bad=false
function cue(name){
  try{
    const a=sounds[name] || (sounds[name]=new Audio('assets/'+name+'.mp3'))
    a.currentTime=0
    const playing=a.play()
    if(playing&&playing.catch)playing.catch(()=>{})
  }catch(e){ /* The workshop also works with sound off. */ }
}
function ensureLayer(){
  if(!layer){
    layer=document.createElement('canvas')
    layer.width=layer.height=640
    pen=layer.getContext('2d')
  }
}
function reset(){
  const i=bench.level
  bench.done=false;bench.compare=false;bench.count=0;bench.ratio=0
  opened=new Uint8Array(i===2?0:surfaces[i].length);removed=0;gear=null;fx=[];activeTool=null
  if(i<2){
    ensureLayer()
    pen.globalCompositeOperation='source-over'
    pen.clearRect(0,0,640,640)
    pen.drawImage(pictures[stains[i]],0,0,640,640)
  }
}
export function loadArt(invalidate){
  if(loading||bench.ready)return
  wakeUp=invalidate;loading=true;bad=false
  const files=['desk','logo','steel','brass','music','gear','brush','cloth','oxide','rust','steelShade','brassShade','musicShade']
  let need=files.length
  for(const key of files){
    const img=new Image()
    const finish=()=>{
      if(--need)return
      loading=false
      if(!bad){reset();bench.ready=true}
      invalidate()
    }
    img.onload=()=>{pictures[key]=img;finish()}
    img.onerror=()=>{bad=true;finish()}
    img.src='assets/'+key+(key==='desk'?'.jpg':'.png')
  }
}

function burst(x,y,n,shine){
  for(let i=0;i<n;i++){
    const a=Math.random()*tau,r=60+Math.random()*(shine?295:170)
    fx.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-65,s:3+Math.random()*(shine?16:6),life:shine?.78:.43,t:0,
      color:shine?(i%3?'#fffbe0':'#ffca48'):bench.level?['#b5f0d5','#5dad88','#f7cf75'][i%3]:['#eb7c26','#ffc470','#813817'][i%3],shine})
  }
  if(fx.length>78)fx.splice(0,fx.length-78)
}
function win(app){
  if(bench.done)return
  bench.done=true;bench.ratio=1;finishedAt=clock;activeTool=null;gear=null
  app.store.finish(bench.level+1)
  app.vibrate()
  cue(['shine','ring','tune'][bench.level])
  for(let i=0;i<6;i++)burst(120+Math.random()*400,100+Math.random()*390,7,true)
}
// A stroke erases an irregular swath only where it crosses the remaining surface.
// Scoring uses pre-sampled opaque points, so neither a hole nor an old stroke counts twice.
function stroke(app,a,b,r){
  if(!bench.ready||bench.level>1||bench.done)return
  const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy
  const area=surfaces[bench.level]
  let found=0,sx=0,sy=0
  for(let i=0;i<area.length;i++){
    if(opened[i])continue
    const x=area[i]%640,y=Math.floor(area[i]/640)
    const h=d2?clamp(((x-a.x)*dx+(y-a.y)*dy)/d2,0,1):0
    if((x-a.x-h*dx)**2+(y-a.y-h*dy)**2>r*r)continue
    opened[i]=1;found++;sx+=x;sy+=y
  }
  activeTool={x:b.x,y:b.y,t:clock}
  if(found<1)return
  removed+=found
  pen.globalCompositeOperation='destination-out'
  pen.fillStyle='#000';pen.strokeStyle='#000';pen.lineCap='round'
  pen.lineWidth=2*r
  pen.beginPath();pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y);pen.stroke()
  pen.beginPath();pen.arc(b.x,b.y,r,0,tau);pen.fill()
  for(let i=0;i<19;i++){
    const f=Math.random()*tau,px=b.x+Math.cos(f)*r,py=b.y+Math.sin(f)*r
    pen.beginPath();pen.moveTo(px-6,py+6);pen.lineTo(px+8,py-8);pen.lineWidth=1+Math.random()*4;pen.stroke()
  }
  pen.globalCompositeOperation='source-over'
  burst(sx/found,sy/found,Math.min(16,found+1),false)
  const old=bench.ratio
  // At the last few specks the finishing pass buffs the entire surface.
  bench.ratio=Math.min(1,removed/(area.length*.89))
  if(bench.ratio>=1){win(app);return}
  if(Math.floor(old*10)!==Math.floor(bench.ratio*10))app.vibrate()
  if(clock-since>.145){cue(bench.level?'silk':'scrub');since=clock}
}
function install(app,i){
  if(i!==bench.count||bench.done)return
  const [x,y]=sockets[i]
  bench.count++;bench.ratio=bench.count/3;gear=null
  burst(x,y,13,true);cue('lock');app.vibrate()
  if(bench.count===3)win(app)
}
function line(g,x,y,u,v,w,color){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.stroke()
}
function circle(g,x,y,r,fill,edge,w){
  g.beginPath();g.arc(x,y,r,0,tau)
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
}
function sparkle(g,x,y,r,color){
  g.beginPath();g.moveTo(x,y-r*1.4)
  g.quadraticCurveTo(x+.15*r,y-.15*r,x+r,y)
  g.quadraticCurveTo(x+.15*r,y+.15*r,x,y+1.4*r)
  g.quadraticCurveTo(x-.15*r,y+.15*r,x-r,y)
  g.quadraticCurveTo(x-.15*r,y-.15*r,x,y-r*1.4)
  g.fillStyle=color;g.fill()
}
function label(g,app,str,x,y,size,color='#fff7d9',weight='bold'){
  g.font=weight+' '+Math.round(size)+'px '+app.font
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#052e2b';g.fillText(str,x+1,y+3)
  g.fillStyle=color;g.fillText(str,x,y)
}
function roundBar(g,x,y,w,h,r,c){
  r=Math.min(r,w/2,h/2)
  g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r)
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fillStyle=c;g.fill()
}
function cog(g,x,y,r,a){
  g.save();g.translate(x,y);g.rotate(a);g.drawImage(pictures.gear,-r,-r,2*r,2*r);g.restore()
}
function paintObject(g,app){
  const index=bench.level
  const complete=bench.done&&!bench.compare
  const name=parts[index]
  g.save()
  if(complete&&index===1){
    let t=clock-finishedAt
    g.translate(266,90);g.rotate(Math.sin(t*16)*Math.exp(-t*2)*.25);g.translate(-266,-90)
  }
  g.drawImage(pictures[name+'Shade'],-40,-40,720,720)
  g.drawImage(pictures[name],0,0,640,640)
  if(index<2){
    if(!complete)g.drawImage(bench.compare?pictures[stains[index]]:layer,0,0,640,640)
    else if(clock-finishedAt<.28){
      g.save();g.globalAlpha=1-(clock-finishedAt)/.28;g.drawImage(layer,0,0,640,640);g.restore()
    }
    if(!bench.done&&bench.ratio>.74&&clock-(activeTool?.t||0)>1){
      const u=surfaces[index][opened.indexOf(0)]
      if(u!==undefined)circle(g,u%640,Math.floor(u/640),34+7*Math.sin(clock*4),null,'#ffe494ad',3)
    }
  }else if(!bench.compare){
    for(let i=0;i<bench.count;i++){
      const [x,y,r]=sockets[i]
      cog(g,x,y,r,complete?(clock-finishedAt)*(i===1?-1.65:1.37):0)
    }
    if(!complete){
      const [x,y,r]=sockets[bench.count]
      circle(g,x,y,r-6,'#ffd65028','#ffe675',5)
      circle(g,x,y,r+Math.sin(clock*5)*6+4,null,'#fff6aa98',3)
      const gx=gear?gear.x:320,gy=gear?gear.y:612
      if(!gear){
        circle(g,gx,gy,88,'#0c3030ae','#65a190',2)
        for(let j=1;j<6;j++)circle(g,gx+(x-gx)*j/6,gy+(y-gy)*j/6,4,'#ffe38c')
      }
      cog(g,gx,gy,r,.06*Math.sin(clock*4))
    }
  }
  g.restore()
  if(index<2&&!bench.done){
    const brush=activeTool&&clock-activeTool.t<.29
    if(bench.ratio===0||brush){
      const x=brush?clamp(activeTool.x,54,523):324+Math.sin(clock*3)*17
      const y=brush?clamp(activeTool.y,116,590):(index?351:324)-Math.sin(clock*3)*16
      g.save()
      if(brush)g.globalAlpha=clamp(2.9-(clock-activeTool.t)*10,0,1)*.84
      if(index===0)g.drawImage(pictures.brush,x-70,y-117,224,166)
      else g.drawImage(pictures.cloth,x-74,y-66,164,131)
      g.restore()
    }
  }
  if(complete){
    const glints=index===0?[[104,454],[421,90],[341,329],[166,556],[585,164]]:index===1?[[156,398],[302,352],[493,325],[388,121],[205,493]]:[[120,87],[535,421],[285,204],[418,339]]
    glints.forEach(([x,y],i)=>sparkle(g,x,y,4+Math.pow((1+Math.cos(clock*4+i*2))*.5,3)*26,'#fffce1'))
    if(index===2)for(let i=0;i<3;i++){
      const t=(clock*.41+i/3)%1
      g.save();g.globalAlpha=Math.sin(t*Math.PI)
      const x=355+i*61+Math.sin(t*7)*14,y=170-t*186
      circle(g,x,y,12,'#ffdf7b');line(g,x+9,y,x+9,y-43,6,'#ffdf7b');line(g,x+9,y-43,x+25,y-35,6,'#ffdf7b')
      g.restore()
    }
  }
  for(const p of fx){
    g.save();g.globalAlpha=Math.min(1,(1-p.t/p.life)*2)
    if(p.shine)sparkle(g,p.x,p.y,p.s*Math.sin(Math.PI*p.t/p.life),p.color)
    else {g.translate(p.x,p.y);g.rotate(p.t*11);g.fillStyle=p.color;g.fillRect(-p.s,-p.s*.5,p.s*1.8,p.s)}
    g.restore()
  }
}
function progress(g,app,action){
  const v=bench.ratio
  if(bench.done){
    const text=bench.compare?'修复前':(bench.level===2?'三件都修好了！':['扳手焕然一新！','听，铜铃又响了！'][bench.level])
    label(g,app,text,320,707,43,'#ffe893')
    for(let i=0;i<2;i++){
      const x=i?337:39
      roundBar(g,x,764,264,108,43,'#092d2b')
      roundBar(g,x,755,264,106,43,i?'#bd671c':'#37756c')
      roundBar(g,x,754,264,98,42,i?'#ffcb59':'#295d57')
      roundBar(g,x+24,760,215,3,2,i?'#ffe49d':'#57958a')
      if(i){
        g.font='bold 40px '+app.font;g.fillStyle='#412610';g.fillText(bench.level===2?'再玩一次':'下一件  ›',x+132,804)
      }else label(g,app,bench.compare?'看成品':'看原样',x+132,805,38,'#f9f3d4')
    }
    return
  }
  const hint=bench.level===2? action : v>.73?'再擦掉剩下的锈斑':action
  label(g,app,hint,320,759,42)
  const x=77,y=836,w=368
  roundBar(g,x-4,y-16,w+8,36,16,'#4b8e7f')
  roundBar(g,x-4,y-19,w+8,36,16,'#092e2d')
  roundBar(g,x,y-14,w,26,13,'#173c36')
  if(v>0){
    roundBar(g,x,y-14,w*v,26,13,'#f9ac2a')
    roundBar(g,x,y-14,w*v,13,7,'#ffe17b')
    sparkle(g,x+w*v,y,10,'#fffcde')
  }
  label(g,app,bench.level===2?bench.count+' / 3':Math.floor(v*100)+'%',515,y,40,'#ffda70')
}
function background(g,app){
  const w=app.canvas.width,h=app.canvas.height
  g.setTransform(1,0,0,1,0,0)
  if(!pictures.desk){g.fillStyle='#144740';g.fillRect(0,0,w,h);return}
  const s=Math.max(w/720,h/1560)
  g.drawImage(pictures.desk,(w-720*s)/2,(h-1560*s)/2,720*s,1560*s)
}
function fit(box,scale,stretch){
  if(!box)return null
  const h=box.bottom-box.top,w=box.right-box.left
  const k=Math.min((w-8)*scale/640,(h-12)/1110,1.12)
  const spread=clamp((h/k-1110)*.28,0,110*stretch)
  return {box,k,x:(box.left+box.right)/2-320*k,y:(box.top+box.bottom)/2-333*k,spread}
}
export const bench={
  level:0,ready:false,ratio:0,count:0,done:false,compare:false,fit,
  inside(p,l){const b=l.box;return p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom},
  control(p,l){
    const {x,y}=local(p,l)
    if(y<736+l.spread||y>884+l.spread)return 0
    return x>26&&x<315?1:x>326&&x<617?2:0
  },
  next(){this.level=(this.level+1)%3;reset();cue('lock')},
  tap(app,l,p,r){
    if(!this.ready){if(bad)loadArt(wakeUp);return}
    const a=local(p,l)
    if(this.done){
      const hit=this.control(p,l)
      if(hit===1)this.compare=!this.compare
      if(hit===2)this.next()
    }else if(this.level<2)stroke(app,a,a,r)
    else{
      const [x,y]=sockets[this.count]
      if(dist(x,y,a.x,a.y)<106||dist(a.x,a.y,320,612)<105)install(app,this.count)
    }
  },
  wipe(app,l,p,q){
    if(!this.ready){if(bad)loadArt(wakeUp);return}
    const a=local(p,l),b=local(q,l)
    if(b.y < -40||b.y>680)return
    stroke(app,a,b,this.level===0?81:86)
  },
  pick(p,l){
    const a=local(p,l)
    if(dist(a.x,a.y,320,612)<117)gear=a
    else{
      const [x,y]=sockets[this.count]
      if(dist(a.x,a.y,x,y)<98)gear={...a,atSocket:true}
    }
  },
  shiftGear(app,l,p,end){
    if(!gear)return
    const a=local(p,l),[x,y]=sockets[this.count]
    if(!gear.atSocket)gear=a
    if(end){
      if(dist(a.x,a.y,x,y)<107)install(app,this.count)
      gear=null
    }
  },
  cancelDrag(){gear=null;activeTool=null},
  stop(){gear=null;this.compare=false;activeTool=null
    for(const key of Object.keys(sounds))try{sounds[key].pause()}catch(e){}
  },
  tick(dt){
    clock+=dt
    for(let i=fx.length-1;i>=0;i--){
      const b=fx[i];b.t+=dt;b.x+=dt*b.vx;b.y+=dt*b.vy;b.vy+=dt*451
      if(b.t>b.life)fx.splice(i,1)
    }
    return this.ready&&(fx.length>0||this.done||this.level===2||this.ratio===0||this.ratio>.74||!!activeTool&&clock-activeTool.t<.4)
  },
  show(g,app,l,action){
    background(g,app)
    if(!l)return
    g.save();app.applyDesignTransform(g);g.translate(l.x,l.y);g.scale(l.k,l.k)
    if(!this.ready){label(g,app,bad?'点按重新加载':'正在整理工作台',320,320,38);g.restore();return}
    g.drawImage(pictures.logo,20,-212-l.spread,600,134)
    const base=-37-l.spread*.62
    line(g,95,base,160,base,2,'#9bccae');line(g,480,base,545,base,2,'#9bccae')
    sparkle(g,172,base,7,'#ffce62');sparkle(g,468,base,7,'#ffce62')
    label(g,app,'0'+(this.level+1)+' / 03   '+names[this.level],320,base,35)
    if(app.store.completed>this.level){
      circle(g,506,base,20,'#ffda77','#304137',3)
      line(g,496,base,503,base+7,5,'#174138')
      line(g,503,base+7,517,base-8,5,'#174138')
    }
    g.save()
    circle(g,320,329,287,'#1b74693b','#a3e3b948',2)
    for(let i=0;i<72;i++){
      const a=i*tau/72,n=i%6===0?18:8
      line(g,320+Math.cos(a)*294,329+Math.sin(a)*294,320+Math.cos(a)*(294+n),329+Math.sin(a)*(294+n),2,'#c5f4da6b')
    }
    g.restore()
    paintObject(g,app)
    g.translate(0,l.spread)
    progress(g,app,action)
    g.restore()
  }
}
