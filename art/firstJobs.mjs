import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

// Offline only. Run from the repository root with the three extracted package directories.
const roots=process.argv.slice(2)
if(roots.length!==3)throw Error('Expected ART-015, ART-016 and ART-017 directories')
for(const [index,job] of ['clown','cook','hunter'].entries()){
  const root=roots[index]
  const d=JSON.parse(readFileSync(root+'/metadata/frames.json'))
  if(d.task!=='ART-01'+(5+index))throw Error('Unexpected package '+d.task)
  const dest='public/characters/'+job+'-v1/'
  const data={}
  const hunter=job==='hunter'
  const copy=(name)=>copyFileSync(root+'/atlases/'+name+'.png',dest+name+'.png')
  copyFileSync(root+'/preview/portrait.png',dest+'portrait.png')
  const pieces=d.equipment.map(p=>({name:p.name,rect:p.atlas.rect,pivot:p.grip_pivot,axis:p.native_axis_clockwise_deg_from_up}))
  const original=hunter&&execFileSync('convert',[root+'/atlases/equipment.png','-depth','8','rgba:-'],{maxBuffer:2e6})
  const atlas=Buffer.alloc(1024*512*4)
  if(hunter)for(let y=0;y<256;y++)original.copy(atlas,y*4096,y*3072,(y+1)*3072)
  const equipment=hunter?pieces.slice(0,3):pieces
  for(const [prefix,group] of [['',d.body],['derived_',d.derived_prototype]])for(const [motion,rows] of Object.entries(group)){
    copy(prefix+motion)
    data[prefix+motion]=rows.map(r=>{
      const mirror=hunter?r.weapon_equipment_flip_x_hint:r.direction.endsWith('E')
      let degrees=r.weapon_rotation_clockwise_deg_from_up
      // Tilt the fork away from the face while retaining all authored release coordinates.
      if(hunter&&r.direction==='S'&&!r.projectile_release_event)degrees=r.phase==='draw'?20:32
      if(hunter&&['attack_SW_03','attack_SE_03'].includes(r.name))degrees=mirror?30:-30
      let name=hunter?r.weapon_asset:(job==='cook'?'pan_':'knife_')+r.weapon_view_hint
      if(hunter&&r.phase==='draw'){
        const dir=r.direction.replace('E','W')
        name='slingshot_drawn_'+dir
        if(!equipment.some(p=>p.name===name)){
          const p=pieces.find(p=>p.name===r.weapon_asset)
          equipment.push(drawPose(original,atlas,equipment.length,p,r,name,degrees,mirror))
        }
      }
      return {name:r.name,rect:r.atlas.rect,grip:r.primary_grip,weapon:r.weapon_visible===false?null:name,mirror,angle:degrees,back:r.depth_hint.weapon!=='front',support:r.support_hand??null,release:r.projectile_release_point??r.release_point??null}
    })
  }
  if(hunter)execFileSync('convert',['-size','1024x512','-depth','8','rgba:-','-strip','-define','png:exclude-chunks=date,time','PNG32:'+dest+'equipment.png'],{input:atlas})
  else copy('equipment')
  data.equipment=equipment
  writeFileSync('src/character/'+job+'.json','{\n'+Object.entries(data).map(([k,v])=>'  "'+k+'":[\n'+v.map(p=>'    '+JSON.stringify(p)).join(',\n')+'\n  ]').join(',\n')+'\n}\n')
}

// Invert the rigid grip transform to locate the drawing glove in equipment coordinates.
// The five poses share their texture with their reflected counterparts.
function drawPose(original,atlas,i,p,r,name,degrees,mirror){
  const [x,y]=r.primary_grip,[u,v]=r.support_hand,a=degrees*Math.PI/180
  const tx=p.pivot[0]+(mirror?-1:1)*((u-x)*Math.cos(a)+(v-y)*Math.sin(a))
  const ty=p.pivot[1]+(v-y)*Math.cos(a)-(u-x)*Math.sin(a)
  const rect=[i%4*256,Math.floor(i/4)*256,256,256]
  // Refit just the elastic and pouch with samples from the supplied drawn side view.
  const edge=p.name.endsWith('edge')
  const anchors=edge?[[117,101],[117,108]]:[[116,100],[149,100]]
  for(let j=0;j<256;j++)for(let k=0;k<256;k++){
    const to=((rect[1]+j)*1024+rect[0]+k)*4
    function sample(x,y,offset=512){
      const from=((256+Math.round(y))*768+offset+Math.round(x))*4
      if(original[from+3]>atlas[to+3])original.copy(atlas,to,from,from+4)
    }
    if(edge?k<=117:k>=110 && (j<106||k>=117) && (j<113||k>=120))sample(k,j,p.rect[0])
    for(const [ax,ay] of anchors){
      const dx=tx-ax,dy=ty-ay,len=Math.hypot(dx,dy)
      const t=((k-ax)*dx+(j-ay)*dy)/len
      const side=((j-ay)*dx-(k-ax)*dy)/len
      if(t>=0&&t<len&&Math.abs(side)<2)sample(126,106+side)
    }
    if(Math.abs(k-tx)<6 && Math.abs(j-ty)<7)sample(144+k-tx,120+j-ty)
  }
  return {name,rect,pivot:p.pivot,axis:0,contact:[tx,ty]}
}
