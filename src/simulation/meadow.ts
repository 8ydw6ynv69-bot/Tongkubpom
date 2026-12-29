export const meadowBounds={x:-480,y:-460,width:1600,height:920}
export const bridges=[-234,14,258]
// Keep bridge approaches straight. The same short bank sections drive paint and collision.
export function riverCenter(y:number){
  const d=Math.min(...bridges.map(b=>Math.abs(y-b)))
  return 518+Math.round(Math.min(1,Math.max(0,(d-28)/90))*Math.sin((y-14)/79)*35)
}
export const river=bridges.concat(485).flatMap((end,i)=>{
  const start=i===0?-460:bridges[i-1]!+25
  const count=Math.ceil((end-25-start)/18)
  const edge=(j:number)=>start+Math.round((end-25-start)*j/count)
  return Array.from({length:count},(_,j)=>{
    const y=edge(j),height=edge(j+1)-y
    return {x:riverCenter(y+height/2)-42,y,width:84,height}
  })
})
function landmark(key:string,x:number,y:number,w:number,width:number,height:number){
  return {key,x,y,w,kind:'banner' as const,id:key+':'+x+','+y,
    base:{x:x-width/2,y:y-height*.8,width,height}}
}
export const landmarks=[
  landmark('boss',873,-298,242,158,65),
  landmark('camp',120,-309,207,175,74),
  landmark('cave',-153,-331,169,148,59),
  landmark('ruins',776,334,174,152,62),
  ...[[-315,317],[-234,317],[-275,-338],[-42,-340],[660,-82],[743,-82],
    [992,155],[1074,155],[136,396],[219,396],[302,396]].map(([x,y])=>landmark('cliff',x!,y!,92,84,37)),
]
