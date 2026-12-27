// Original Silverhaven Novice vector masters. Units are half the atlas pixels.
// Run from the repository root with Inkscape 1.4 on PATH.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const colors = {
  skin: ['#ffdbab','#fff0ce','#f6a679'], iris: ['#181633','#12788a','#5fffe8'],
  locks: ['#ffbd5e','#dc6027','#77263a'], amber: ['#fff5af','#f9af3b','#ae4828'],
  blue: ['#4396bb','#215184','#182248'], cloth: ['#ff7851','#db2638','#771c43'],
  hide: ['#c16a39','#713433','#361e38'], ice: ['#fffef3','#9ce7f8','#4b72bc'],
  steel: ['#fffef0','#c6e2fd','#7880ab'], jewel: ['#daffff','#05ded7','#1671b9'],
}
const ink = '#281934'
const fill = c => colors[c] ? 'url(#'+c+')' : c
const path = (d,c,stroke = ink,width = 2.3) =>
  `<path d="${d}" fill="${fill(c)}" stroke="${stroke}" stroke-width="${width}"/>`
const shade = (d,c) => path(d,c,'none')
const line = (d,c=ink,w=1.6) => path(d,'none',c,w)
const oval = (x,y,rx,ry,c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill(c)}"/>`
const group = (transform,body) => `<g transform="${transform}">${body}</g>`
const parts = {}
let art = ''
// Automatically shelf-pack the pieces with two source units of clear gutter.
let left = 2, top = 2, row = 0
function part(name,w,h,ax,ay,content) {
  if (left + w > 510) { top += row + 4; left = 2; row = 0 }
  parts[name] = [left*2,top*2,w*2,h*2,ax*2,ay*2]
  art += group(`translate(${left+ax} ${top+ay})`, content)
  left += w + 4
  row = Math.max(row,h)
}

function eye(x,y,s) {
  return group(`translate(${x} ${y}) scale(${s} 1)`,
    shade('M-9 1Q-2 -6 8 0Q10 15 0 16Q-9 16 -9 1','#fffdf4') +
    oval(0,7,6.8,9,ink) + oval(0,7,5.7,8,'iris') + oval(0,5,3.4,5,'#171833') +
    oval(-2.5,2.8,2.5,2.5,'white')+oval(3,10,1,1,'white')+
    shade('M-10 5Q-9 -3 0 -3Q8 -3 11 2L12 -1Q13 5 8 6Q6 -1 -1 0Q-7 0 -10 5',ink)+
    line('M-8 -7Q0 -12 8 -9','#702537',2))
}
const ear = path('M-30 7Q-45 -1 -40 13Q-37 21 -28 19','skin')+line('M-37 10l5 4','#c66451',2)
const face = path('M-35 -1Q-35 -35 0 -33Q36 -34 35 1L32 19Q27 32 1 37Q-12 36 -27 27Q-35 21 -35 -1Z','skin')
for (let view=0; view<=3; view++) {
  const side = view===2, angle = view===1
  const mouth = side ? 29 : angle ? 13 : 0
  const base = side ? path('M-32 6Q-39 -31 0 -33Q36 -32 33 6L37 15L33 17Q33 34 17 35L-12 30Q-27 28 -32 6','skin') : face
  const details = view===3 ? '' :
    shade('M-34 4Q-4 -2 1 3L13 -3L24 5L33 3L31 -16H-32Z','#e88c67')+
    (side ? eye(22,3,.72) : angle ? eye(-3,3,1)+eye(26,2,.64) : eye(-15,3,1)+eye(15,3,1))+
    oval(side?13:angle?-11:-22,20,6,2.3,'#ffa089')+
    (side?'':oval(angle?27:22,19,4.7,2.1,'#ffa089'))+
    group(`translate(${mouth} 24)`,line(side?'M-4 1Q-1 2 2 0':'M-5 0Q0 4 5 -1','#79313a',1.7)+
      (side?'':shade('M-1 -5l2 -2l1 3','#cc7354')))
  part('face'+view,88,80,44,40,base+details+(side?group('translate(22 0)',ear):ear)+
    (view===0 || view===3 ? group('scale(-1 1)',ear):''))
}

// Separated bangs and swept crown, with a consistent overhead highlight.
const crown = 'M-38 11L-46 6L-40 1Q-46 -14 -34 -23L-43 -24Q-27 -27 -17 -36L-23 -41Q-10 -42 -4 -37Q-5 -44 5 -48L2 -38Q20 -44 30 -38L23 -34Q43 -29 40 -13L46 -7L40 -6Q46 10 32 21'
const fringe = [
  'L29 -1L24 6L16 -10Q14 -2 4 5L6 -7Q0 3 -11 6L-7 -9Q-14 0 -26 5L-25 -5L-32 20L-33 10Z',
  'L32 -4L26 3L24 -11Q21 -1 13 5L13 -7Q7 1 -6 5L-1 -11Q-8 0 -16 3L-19 -3L-23 18L-31 8L-35 25L-42 17Z',
  'L31 -2L18 4L21 -8L6 6L6 -1L-1 15L-10 6Q-20 2 -16 17L-10 23L-21 30L-22 22L-33 29L-32 19L-42 22Z',
  'L26 12L22 28L16 23L8 36L5 29L-5 38L-9 31L-22 35L-21 28L-35 28L-32 19L-43 22Z',
  'L29 12L29 26L21 22L18 33L11 28L6 38L1 31L-8 38L-12 29L-24 33L-23 25L-36 27L-32 17L-42 21Z',
]
const sheen = shade('M-39 -5Q-32 -21 -13 -27L-18 -21Q-9 -26 3 -28L-4 -20Q12 -29 26 -24L20 -20L34 -17Q28 -32 4 -33Q-21 -34 -39 -5','#ffad46')+
  shade('M-28 -15L-20 -21L-22 -17L-12 -21L-15 -16L-24 -13L-22 -16Z M-8 -20L0 -23L-3 -19Z','#ffe596')+
  line('M8 -34Q25 -35 34 -26','#ffce65',2)
fringe.forEach((edge,i)=>{
  const bang = i<3 ? [
    'M-31 -4Q-19 -5 -11 -22Q-14 -10 -23 0L-25 -5L-32 16Z M-8 3Q5 -10 6 -22Q7 -7 -8 3 M7 0Q18 -13 13 -22L22 -10L16 -13Z',
    'M-29 7Q-14 -6 -9 -24L-16 -1L-19 -5L-23 14Z M-3 3Q9 -8 11 -22Q12 -5 -3 3 M16 0L22 -17L22 -9Z',
    'M-34 23Q-17 1 -17 -19L-24 14L-30 17Z M-9 1Q6 -6 10 -22L4 1L2 -5L-1 11Z M11 -3L24 -17L19 -9Z',
  ][i] : 'M-33 14Q-19 20 -26 -7Q-9 6 -12 23L-6 15L0 30L8 15L11 22Q22 16 24 -4L27 11L36 2L31 21L23 16L19 25L13 20L4 32L0 26L-8 33L-12 24L-21 28L-20 22L-30 21Z'
  part('hair'+i,98,92,49,51,path(crown+edge,'locks')+shade(bang,'#923039')+
    shade('M-41 4Q-42 -13 -28 -19Q-37 -9 -31 3L-36 0L-36 9Z M33 -17L39 -9L37 3L34 -8Z','#b73f2a')+sheen+
    (i===1||i===2 ? line('M-30 -9L-21 -4M-32 -5L-23 0','#ffd96c',2.7):''))
})

const star = (x,y,s=1) => group(`translate(${x} ${y}) scale(${s})`,
  path('M0 -16L5 -5L14 0L5 5L0 16L-5 5L-14 0L-5 -5Z','amber','#713042',1.6)+
  path('M0 -8L5 0L0 8L-5 0Z','jewel','#fffbbd',1.4))
part('shirt',54,76,27,12,
  path('M-8 -9H8L10 1Q32 2 20 28L17 58H-17L-20 28Q-32 2 -10 1Z','steel'))
for (const back of [false,true]) {
  const lapels = back ? star(0,19,.9) : shade('M-15 1L0 31L15 1Z','#fff1cc')+
    line('M-20 3L-13 18L-17 20L-1 35L15 19L12 16L20 3','#ffcf61',2.5)+
    path('M-6 5H7L4 14L0 23L-5 15Z','cloth',ink,1)
  part(back?'back':'coat',76,92,38,10,
    path('M-27 7Q-11 -8 0 -3Q15 -7 27 7L20 37L34 72L12 79L0 61L-15 79L-34 72L-20 37Z','blue')+
    shade('M-25 9L-9 38L-26 67L-30 64L-20 37Z M25 9L10 36L25 65L28 60L20 37Z','#18244c')+
    line('M-31 68L-17 73L0 50L16 73L31 68','#ffd369',3)+lapels+
    path('M-21 32Q0 37 21 32L22 44Q1 49 -22 44Z','hide')+
    line('M-19 35L-4 37M6 37L19 35','#da9253')+
    path('M-8 34H8V46H-8Z','amber',ink,1.5)+path('M-4 37H4V43H-4Z','hide',ink,1)+
    star(0,40,.46)+path('M-23 39L-11 41L-12 54L-27 52Z','hide',ink,1.5)+oval(-18,46,2,2,'#ffd075'))
}
part('collar',66,32,33,10,
  path('M-27 -6Q-6 1 26 -7L23 3L29 8Q13 7 -4 19L-24 9L-30 0Z','cloth')+
  line('M-22 0Q-5 7 16 1L-6 11','#ffa15b',2.5)+star(14,7,.62))
part('scarf',56,80,14,7,
  path('M-7 -3Q25 4 18 28Q15 43 38 50L26 54L31 68Q-4 59 2 28Q6 11 -10 6Z','cloth')+
  shade('M7 22Q1 50 23 57Q5 38 13 20Z','#ff9051')+line('M9 54L26 62','#ffd36d',2))
part('thigh',30,46,15,10,
  path('M-11 -3Q0 -14 11 -4L10 27Q0 37 -10 27Z','blue')+
  line('M-7 4L-6 19','#6491b8',2.5))
for(const side of [false,true]){
  part(side?'stride':'boot',44,48,16,6,
    path(side?'M-10 0H11V21Q26 25 25 35L-10 36Z':'M-10 0H10L12 31Q12 41 -12 37Z','hide')+
    path('M-13 -3Q0 1 12 -3L11 9L0 13L-12 9Z','amber')+
    line('M-9 14L9 19M-9 21L8 15','#f6c07a',2)+
    line(side?'M-9 33H24':'M-10 34Q0 37 11 33',ink,3)+
    shade(side?'M0 25Q15 23 20 30L0 29Z':'M-8 31Q-6 22 5 27Z','#ed9859'))
}
part('arm',34,44,17,12,
  path('M-9 -5Q0 -11 9 -5L8 26Q0 33 -8 26Z','steel')+
  path('M-14 11Q-15 -9 -1 -10Q14 -9 14 11L0 16Z','blue')+
  line('M-12 8L0 13L12 8','#ffcf66',3)+line('M-8 2Q-6 -6 2 -6','#8ee8ff',2))
part('bracer',28,34,14,6,
  path('M-10 -2Q0 2 10 -2L8 21Q0 28 -8 21Z','hide')+
  path('M-10 -3L0 1L10 -3L11 4L0 10L-11 4Z','amber',ink,1.6)+line('M-7 17L7 17','#ffa958',3))
part('glove',24,26,12,13,
  path('M-8 -6Q2 -14 9 -5L9 4Q6 13 -6 9Q-12 6 -8 -6Z','hide')+
  line('M-4 -5Q0 -7 5 -5','#ffaa5e',2))
part('sword',46,110,23,19,
  path('M-4 -11H4V20H-4Z','hide')+star(0,-10,.44)+
  path('M-9 15L9 15L7 70L0 87L-7 70Z','steel')+
  shade('M0 19L6 21L5 69L0 82Z','#4697d8')+line('M-6 23L-4 70','#fff',2.5)+
  path('M-20 7L-11 11H11L20 7L16 18L0 21L-16 18Z','amber')+star(0,16,.85))
part('shield',64,76,32,34,
  path('M0 -31Q13 -23 29 -21Q32 20 0 38Q-32 20 -29 -21Q-13 -23 0 -31','amber')+
  path('M0 -24L22 -16Q24 12 0 30Q-24 13 -22 -16Z','blue','#9a492c',1.8)+
  shade('M0 -21L-20 -14Q-21 12 0 28Z','#4679bc')+
  line('M-19 -9L0 0L19 -9M0 0V24','#ffce63',2)+star(0,0,1.32))
part('wing',108,118,9,83,
  path('M-5 6Q2 -28 41 -38Q76 -48 95 -79Q99 -54 77 -32L91 -38Q89 -20 65 -8L81 -11Q74 5 50 8L61 13Q44 24 22 16L24 28Q6 24 -5 6Z','ice','#24305b',2.5)+
  shade('M4 8Q9 -24 51 -34L88 -64Q63 -20 29 -17L70 -27Q50 -4 25 -5L57 -7Q46 6 20 5L35 14Z','#6cb7e9')+
  path('M0 12Q-4 -17 23 -24Q47 -25 63 -40Q56 -19 33 -16L44 -13Q36 -4 20 -6L28 -1Q15 3 0 12','steel','#406598',1.4)+
  line('M9 3Q14 -17 40 -18','#ffcd58',4)+star(7,3,1))
part('shadow',106,34,53,17,oval(0,0,51,15,'#261b3d').replace('<ellipse','<ellipse opacity=".31"'))
const height = top+row+2
const defs = Object.entries(colors).map(([id,stops]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${stops.map((c,i)=>`<stop offset="${i/2}" stop-color="${c}"/>`).join('')}</linearGradient>`
).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 ${height}" width="1024" height="${height*2}" stroke-linejoin="round" stroke-linecap="round"><defs>${defs}</defs>${art}</svg>`
execFileSync('inkscape',['--pipe','--export-type=png','--export-filename=public/characters/novice-v1.png'], {input:svg})
writeFileSync('src/character/atlas.json', JSON.stringify({width:1024,height:height*2,parts})+'\n')
