import sys
from PIL import Image
fs=sys.argv[2:];w=780;ims=[Image.open(f).convert('RGB') for f in fs];ims=[i.resize((w,int(i.height*w/i.width))) for i in ims]
rows=[ims[i:i+2] for i in range(0,len(ims),2)];H=sum(max(i.height for i in r)+8 for r in rows);o=Image.new('RGB',(2*w+8,H),'#888');y=0
for r in rows:
    for k,i in enumerate(r):o.paste(i,(k*(w+8),y))
    y+=max(i.height for i in r)+8
o.save(sys.argv[1])
