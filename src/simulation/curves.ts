// Preserve legacy cumulative totals through Lv.10.
function curve(opening:number[],cap:number,step:number) {
  const costs=[...opening]
  while(costs.length<cap-1)costs.push(costs.at(-1)!+step)
  if(costs.length!==cap-1 || costs.some(n=>!Number.isSafeInteger(n)||n<=0))throw Error('Invalid EXP curve')
  return Object.freeze(costs)
}
export const baseCurve=curve([100,130,160,200,240,290,340,400,450],60,100)
export const jobCurve=curve([60,80,100,130,160,200,240,280,320],40,70)
export const advancedCurve=curve([...jobCurve],50,70)
