import { Pixels } from './pixels.ts'

const colors: Record<string,string> = {
  '#':'#251e37', r:'#682e27', a:'#a34825', b:'#d36926', c:'#ffb742',
  t:'#e69763', s:'#ffdb9e', w:'#fff5df', g:'#ffbd38', R:'#be2935',
  D:'#27305a', B:'#325eae', C:'#50b5e9', f:'#ff5536',
}

const head = [
  '         ##     #       ',
  '      #  #b##  #b#      ',
  '     #b##bcbb##ab#  #   ',
  '     #abcbbbcbbab###b#  ',
  '    #abbbbbbbbbbbaab#   ',
  '  ##abccbbbccbbbbbaa#   ',
  ' #bbcbbcbccbbbccbbbab#  ',
  '  #abbbbbbbbbbbbbbaba#  ',
  ' #aabbbbabbbabbabbaaab# ',
  '#abbbbaabbbaabbaarbaa#  ',
  ' ##abaa#abart#bartrba#  ',
  '  #aartrratsssrasssra#  ',
  '  #ra#ssstssssssssstr#  ',
  '  #rt#ss##sssss##sst#   ',
  '  #tt#ssw#sssssw#sst#   ',
  '   #rtss##sssss##ss#    ',
  '    ##sttssssswsstt#    ',
  '      ##sssssssss##     ',
  '        ###ttt###       ',
]
const coat = [
  '   ######RRRRRRR##      ',
  '  #ffRRRRRfffffffR#     ',
  ' #RR##BC#RRRggRR#CB#    ',
  '#RR# #BBBD#gwg#DBBB#    ',
  ' ## #gBBCBD#g#DBCBg#    ',
  '    #gg#DBB#w#BBD#g#    ',
  '    #ts#DrrgggrrD#st#   ',
  '   #B##BDrrgwgrrDB##B#  ',
  '   #BDggCCB#w#BCCggDB#  ',
  '  #BDD##ggg#D#ggg##DDB# ',
  '  ####  ###   ###  #### ',
]

export function paintHero(p: Pixels, back: boolean, step: number) {
  function rows(data: string[], top: number) {
    data.forEach((row, j) => {
      for (let i=0; i<row.length; i++) {
        let key = row[i]!
        if (back && data === head && j>9 && key !== ' ' && key !== '#') {
          key = j < 14 && (i+j)%4 ? 'a' : 'r'
        }
        if (back && data === coat && j>2 && i>6 && i<18) key = j===9 ? 'g' : 'B'
        const color = colors[key]
        if (color) p.rect(i-12, top+j, 1, 1, color)
      }
    })
  }
  for (const side of [-1,1]) {
    const x=side*4-3, y=step===side ? -7 : -5
    p.rect(x,y,7,7,colors['#']!)
    p.rect(x+1,y+1,5,4,colors.r!)
    p.rect(x+1,y+1,5,1,colors.g!)
    p.rect(x+1,y+4,3,1,colors.a!)
  }
  const bob = step ? 1 : 0
  rows(head,-31-bob)
  rows(coat,-13-bob)
}
