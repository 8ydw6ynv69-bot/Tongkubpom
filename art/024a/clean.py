"""Run from repository root with the extracted ART-024A directory."""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
root=Path(sys.argv[1])
manifest=json.loads((root/'manifest.json').read_text())
frames=json.loads((root/'pipiyo.json').read_text())['frames']
sheet=Image.open(root/'pipiyo.png')
assert sheet.mode=='RGBA' and sheet.size==(1536,1024)
assert len(frames)==24 and set(frames)==set(sum(manifest['clips'].values(),[]))
output=Image.new('RGBA',sheet.size)
atlas={}
seen=set()
for name,cell in frames.items():
    frame=cell['frame']
    x,y,w,h=[frame[k] for k in ('x','y','w','h')]
    assert w==h==256 and not cell['rotated'] and not cell['trimmed']
    assert x in range(0,1536,256) and y in range(0,1024,256) and (x,y) not in seen
    seen.add((x,y))
    data=np.array(sheet.crop((x,y,x+w,y+h)))
    alpha=data[:,:,3]
    labels,n=ndimage.label(alpha>70)
    body=labels==np.argmax(np.bincount(labels.ravel())[1:])+1
    assert 5800<body.sum()<18000
    # Drop disconnected emotes, motion lines and fragments. Retain soft body edges.
    data[~ndimage.binary_dilation(body,iterations=1)]=0
    if name.startswith('death'):
        data[234:][data[234:,:,3]<190]=0
    im=Image.fromarray(data)
    l,t,r,b=im.getbbox()
    assert min(l,t,256-r,256-b)>=5
    output.paste(im,(x,y))
    atlas[name]={'frame':frame}
output.save('public/monsters/pipiyo_v1.png',optimize=True)
Path('src/view/pipiyo.json').write_text(json.dumps(dict(atlas={'frames':atlas},**manifest),indent=2)+'\n')
