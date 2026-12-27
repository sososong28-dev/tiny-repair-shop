// 详情支持擦洗、拖放与按住对比。抖音右侧的侧滑和系统返回手势交还宿主。
import { bench } from '../workshop.js'
export function createScene(){
  let app, touch, layout
  function cancelGesture(){
    if(touch?.button)bench.compare=touch.original
    touch=null;bench.cancelDrag()
  }
  function cancelPress(){cancelGesture();bench.stop()}
  function place(){
    cancelGesture()
    layout=bench.fit(app.box,1,1.18)
  }
  return {
    mount(host){app=host;place()},
    onLayout:place,unmount:cancelPress,cancelPress,
    onPointer(type,p,e){
      if(!layout||e.isPrimary===false)return
      if(!bench.inside(p,layout)||type==='pointercancel'||p.x>=app.edge){cancelGesture();app.invalidate();return}
      if(type==='pointerdown'){
        touch={id:e.pointerId,p,button:bench.done,gear:bench.level===2,start:p,t:performance.now(),original:bench.compare}
        if(touch.button){
          if(bench.control(p,layout)===1)bench.compare=!touch.original
        }else if(touch.gear)bench.pick(p,layout)
        else bench.wipe(app,layout,p,p)
      }else if(touch&&touch.id===e.pointerId){
        if(touch.button){
          const start=bench.control(touch.start,layout)
          if(start!==bench.control(p,layout)){cancelGesture();app.invalidate();return}
          if(type==='pointerup'){
            if(start===1&&performance.now()-touch.t>280)bench.compare=touch.original
            if(start===2)bench.next()
          }
        }else if(touch.gear)bench.shiftGear(app,layout,p,type==='pointerup')
        else if(!bench.done)bench.wipe(app,layout,touch.p,p)
        touch.p=p
        if(type==='pointerup')touch=null
      }
      app.invalidate()
    },
    update:dt=>bench.tick(dt),
    render(ctx){
      const action=['来回刷掉铁锈','滑动软布，擦亮铜铃','把齿轮拖到发光的轴上']
      bench.show(ctx,app,layout,action[bench.level])
    }
  }
}
