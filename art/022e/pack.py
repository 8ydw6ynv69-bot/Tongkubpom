"""Run from repo root with path to extracted ART-022 source directory."""
from pathlib import Path
from PIL import Image, ImageOps
import sys,json
root=Path(sys.argv[1])
sheet=Image.open(next(root.glob('022D*')))
terrain=Image.open(next(root.glob('022B*')))
page=Image.new('RGBA',(1536,1024))
frames={}
x=y=row=0
def pack(name,im):
    global x,y,row
    w,h=im.size
    if x+w+8>page.width:
        x=0
        y+=row
        row=0
    assert y+h+8<=page.height
    page.paste(im,(x+4,y+4))
    frames[name]=[x+2,y+2,w+4,h+4]
    x+=w+8
    row=max(row,h+8)
for name,box in dict(boss=(2,0,197,152),ruins=(197,0,377,138),cave=(378,0,544,137),
    camp=(544,0,768,141),tree=(81,153,155,227),pine=(296,140,351,227),
    cliff=(576,223,679,280),bridge=(4,336,109,401),stone=(111,336,220,401),
    white=(336,403,374,437),pink=(449,401,503,438),bush=(616,399,670,437),
    grassTuft=(455,439,490,474)).items():
    im=sheet.crop(tuple(v*2 for v in box))
    im.putalpha(im.getchannel('A').point(lambda a:max(0,min(255,(a-18)*255/217))))
    if name=="cave": im.paste((0,0,0,0),(308,0,332,114))
    pack(name,im)
for name,im in [('grass',terrain.crop((186,26,290,130))),('sand',terrain.crop((139,195,169,225))),('water',sheet.crop((1376,692,1432,748)))]:
    im=im.convert('RGB')
    w,h=im.size
    tile=Image.new('RGB',(2*w,2*h))
    for i in range(2):
        for j in range(2):
            part=ImageOps.mirror(im) if i else im
            tile.paste(ImageOps.flip(part) if j else part,(i*w,j*h))
    assert tile.crop((0,0,1,2*h)).tobytes()==tile.crop((2*w-1,0,2*w,2*h)).tobytes()
    assert tile.crop((0,0,2*w,1)).tobytes()==tile.crop((0,2*h-1,2*w,2*h)).tobytes()
    pack(name,tile)
page.crop((0,0,page.width,y+row)).save('public/world/greenleaf_022e.webp',quality=95)
Path('src/view/meadowFrames.json').write_text(json.dumps(frames,indent=2)+'\n')
