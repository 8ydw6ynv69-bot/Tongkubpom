// A presentation profile can be shared by any pack with four cast cells.
export const spellcast={prepare:.26,release:.58,recover:.35}
export function castingProfile(job:string){
  return job==='mage'||job==='priest'?spellcast:undefined
}
// Hunter and Clown share the release clock, without spell charge effects.
export function releaseProfile(job:string){
  return job==='hunter'||job==='clown'?spellcast:castingProfile(job)
}
export function timedRecovery(job:string){
  return job==='craftsman'||job==='cook'||!!releaseProfile(job)
}
export function castFrame(elapsed:number,impact:number,recovery:number){
  if(elapsed<impact*spellcast.prepare)return 0
  if(elapsed<impact*spellcast.release)return 1
  return elapsed<impact+recovery*spellcast.recover?2:3
}
