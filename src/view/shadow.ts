import type Phaser from 'phaser'

// One cached gradient for the whole scene. Ground depth stays below targeting rings.
export function groundShadow(scene:Phaser.Scene,width=36) {
  const key='ground-shadow'
  if(!scene.textures.exists(key)){
    const texture=scene.textures.createCanvas(key,96,32)!
    const ctx=texture.getContext()
    ctx.scale(3,1)
    const fade=ctx.createRadialGradient(16,16,0,16,16,16)
    fade.addColorStop(0,'#22183180')
    fade.addColorStop(.52,'#22183158')
    fade.addColorStop(1,'#22183100')
    ctx.fillStyle=fade
    ctx.fillRect(0,0,32,32)
    texture.refresh()
  }
  return scene.add.image(0,0,key).setDisplaySize(width,width/3).setDepth(-700)
}
