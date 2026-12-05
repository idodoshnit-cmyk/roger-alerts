# python3 grid.py in.jpg out.jpg [x0,y0,x1,y1] [step] [outW] -> crop with a labelled pixel grid (coordinates of the ORIGINAL image)
import sys
from PIL import Image, ImageDraw
im=Image.open(sys.argv[1]).convert('RGB');W,H=im.size
box=tuple(int(v) for v in sys.argv[3].split(',')) if len(sys.argv)>3 and sys.argv[3]!='-' else (0,0,W,H)
step=int(sys.argv[4]) if len(sys.argv)>4 else 100; outW=int(sys.argv[5]) if len(sys.argv)>5 else 800
c=im.crop(box);k=outW/c.width;c=c.resize((outW,int(c.height*k)),Image.LANCZOS);d=ImageDraw.Draw(c)
x=(box[0]//step+1)*step
while x<box[2]:
    X=(x-box[0])*k;d.line([(X,0),(X,c.height)],fill=(255,0,255) if x%(step*5)==0 else (0,255,255),width=1);d.text((X+2,2),str(x),fill=(255,255,0));x+=step
y=(box[1]//step+1)*step
while y<box[3]:
    Y=(y-box[1])*k;d.line([(0,Y),(c.width,Y)],fill=(255,0,255) if y%(step*5)==0 else (0,255,255),width=1);d.text((2,Y+2),str(y),fill=(255,255,0));y+=step
c.save(sys.argv[2],quality=85);print(sys.argv[2],c.size,'scale',k)
