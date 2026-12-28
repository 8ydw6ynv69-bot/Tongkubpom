import type { Facing } from '../simulation/facing.ts'
import { gear,type Gear,type Loadout } from '../simulation/equipment.ts'

type Style=NonNullable<Gear['attachment']>
type Anchor='upperBack'|'rearHip'|'neck'
const anchors={upperBack:-113,rearHip:-68,neck:-126}
type View={x:number,y:number,scale:number,angle:number,visible:boolean,mirror:boolean,depth:'back'|'surface'}
function view(x=0,y=0,scale=1,angle=0,depth:View['depth']='back',visible=true):View {
  return {x,y,scale,angle,depth,visible,mirror:false}
}
// Only the symmetric placeholder art opts into reflection about its local pivot.
function symmetric(S:View,SE:View,E:View,NE:View,N:View):Record<Facing,View>{
  const flip=(v:View)=>({...v,x:-v.x,angle:-v.angle,mirror:true})
  return {S,SE,E,NE,N,NW:flip(NE),W:flip(E),SW:flip(SE)}
}
const profiles:Record<Style,{anchor:Anchor,views:Record<Facing,View>}>={
  bat:{anchor:'upperBack',views:symmetric(view(),view(-18,1,.95,.1),view(-39,2,.78,.18),
    view(-17,3,.94,.09,'surface'),view(0,4,1,0,'surface'))},
  fox:{anchor:'rearHip',views:symmetric(view(-18),view(-24,-1),view(-27,-2,1,.13),
    view(-18,0,1,-.1,'surface'),view(0,0,1,-.18,'surface'))},
  ninja:{anchor:'neck',views:symmetric(view(0,0,1,0,'surface'),view(13,0,.88,-.09,'surface'),
    view(23,1,.61,-.2,'surface'),view(0,0,1,0,'back',false),view(0,0,1,0,'back',false))},
}

export function accessory(worn:Loadout,hidden=false){
  return !hidden && worn.wings ? gear[worn.wings.id]?.attachment : undefined
}

export function placementFor(style:Style,facing:Facing,lift=0,motion=0){
  const {anchor,views}=profiles[style],v=views[facing]
  const sign=v.mirror?-1:1
  return {...v,y:anchors[anchor]+v.y-lift,angle:v.angle+(style==='fox'?sign*.14*motion:0),
    sx:sign*v.scale,sy:v.scale*(style==='bat'?1+.24*motion:1)}
}

// Original temporary silhouettes. Rasterize once per equipped style, never per frame.
export function paint(ctx:CanvasRenderingContext2D,style:Style){
  ctx.save()
  ctx.translate(128,80)
  ctx.lineJoin='round'
  ctx.lineWidth=5
  ctx.strokeStyle='#291d43'
  function shape(path:string,color:string){
    const outline=new Path2D(path)
    ctx.fillStyle=color
    ctx.fill(outline)
    ctx.stroke(outline)
  }
  if(style==='bat'){
    for(const sign of [1,-1]){
      ctx.save()
      ctx.scale(sign,1)
      shape('M0 0 Q38 -50 76 -56 L70 -43 Q99 -37 116 10 Q84 -10 74 24 Q43 4 29 32 Z','#67418f')
      ctx.stroke(new Path2D('M29 32 Q38 -14 70 -43 L74 24'))
      ctx.strokeStyle='#bc94ed'
      ctx.stroke(new Path2D('M14 -6 Q41 -36 65 -44'))
      ctx.restore()
    }
  }else if(style==='fox'){
    shape('M5 0 Q-19 48 -66 24 Q-96 9 -90 -43 Q-74 -19 -43 -16 Q-22 -14 -19 0 Z','#ed854f')
    shape('M-90 -43 Q-74 -19 -45 -16 L-60 -5 L-56 5 L-73 0 L-82 12 Q-95 -6 -90 -43 Z','#fff3da')
  }else{
    ctx.strokeStyle='#ffd577'
    ctx.stroke(new Path2D('M-21 -6 L0 9 L21 -6'))
    shape('M0 4 L10 14 L0 26 L-10 14 Z','#442a68')
  }
  ctx.restore()
}
