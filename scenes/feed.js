// 推荐流的输入以一次独立点按为单位，滑走、长按和取消都不产生笔触。
import { bench } from '../workshop.js'
export function createScene(){
  let app, press, layout
  function cancelPress(){ press = null; bench.stop() }
  function place(){
    cancelPress()
    layout = bench.fit(app.box, 0.96, 1.0)
  }
  return {
    mount(host){app=host;place()},
    unmount:cancelPress,cancelPress,onLayout:place,
    onPointer(type,p,e){
      if(!layout || e.isPrimary===false) return
      const hit=bench.inside(p,layout)
      if(type==='pointerdown'){
        press=hit ? {p,id:e.pointerId,t:performance.now()} : null
        return
      }
      if(!press || e.pointerId!==press.id) return
      if(!hit || type==='pointercancel'||Math.hypot(press.p.x-p.x,press.p.y-p.y)>22*720/window.innerWidth){press=null;return}
      if(type==='pointerup'){
        const ok=performance.now()-press.t<700
        press=null
        if(ok)bench.tap(app,layout,p,118)
      }
    },
    update:dt=>bench.tick(dt),
    render(ctx){
      const action=['点按锈斑，刷亮扳手','点按铜锈，擦亮铜铃','点按空位，装上齿轮']
      bench.show(ctx,app,layout,action[bench.level])
    }
  }
}
