"""Render the owner-approved anonymous-access check for blog-003 (#521).

The artwork maintains the approved responsive geometry and separates the
build artifact pipeline from the two anonymous GET checks. This script
renders only the second figure; it never changes the first figure.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import argparse
import json
import math

INK='#1B2E39'; PAPER='#FFFAF0'; FRAME='#E5D4B3'; LINE='#526472'; BLUE='#315B83'; TEAL='#246751'; RED='#8B4941'; TINTBLUE='#E7EFF8'; TINTTEAL='#E0F1E8'; TINTRED='#F7E9E5'; WHITE='#FFFDF8'
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-'
def font(l,size,bold=False):return ImageFont.truetype(FONT+('Bold' if bold else 'Regular')+'.ttc',int(size),index={'zh':3,'ja':0,'en':0}[l])
class Canvas:
 def __init__(self,w,h,l): self.w=w;self.h=h;self.l=l;self.im=Image.new('RGB',(2*w,2*h),PAPER);self.d=ImageDraw.Draw(self.im)
 def q(self,p):return tuple(round(x*2) for x in p)
 def box(self,p,fill,edge,r=8,width=1.3):self.d.rounded_rectangle(self.q(p),radius=round(r*2),fill=fill,outline=edge,width=round(width*2))
 def line(self,points,c=LINE,width=1.8):self.d.line([self.q(p) for p in points],fill=c,width=round(width*2),joint='curve')
 def arrow(self,start,end,c=LINE):
  self.line([start,end],c); x,y=end;a=math.atan2(y-start[1],x-start[0]);self.line([(x-6*math.cos(a-.5),y-6*math.sin(a-.5)),(x,y),(x-6*math.cos(a+.5),y-6*math.sin(a+.5))],c)
 def text(self,x,y,msg,size=16,bold=False,color=INK,maxw=None):
  f=font(self.l,size*2,bold); b=self.d.textbbox((0,0),msg,font=f,anchor='mm'); w=self.d.textlength(msg,font=f)/2
  assert maxw is None or w<=maxw+0.1,(self.l,self.w,msg,w,maxw)
  self.d.text(self.q((x,y)),msg,font=f,fill=color,anchor='mm',stroke_width=0)
 def browser(self,x,y,w=20,h=17,c=BLUE):
  self.box((x-w/2,y-h/2,x+w/2,y+h/2),WHITE,c,2,1.4);self.line([(x-w/2+1,y-h/2+5),(x+w/2-1,y-h/2+5)],c,1.3);self.d.ellipse(self.q((x-w/2+3,y-h/2+2,x-w/2+5,y-h/2+4)),fill=c)
 def lock(self,x,y,c=TEAL):
  self.d.arc(self.q((x-4,y-9,x+4,y-1)),180,360,fill=c,width=3);self.box((x-6,y-4,x+6,y+5),TINTTEAL,c,1.6,1.4)
 def status(self,x,y,num,good):
  c=TEAL if good else RED; fill=WHITE
  self.box((x-26,y-15,x+26,y+15),fill,c,6,1.3)
  # Status encoded by number and shape as well as color.
  if good:self.line([(x-19,y),(x-16,y+3),(x-11,y-4)],c,1.8)
  else:self.line([(x-19,y-4),(x-11,y+4)],c,1.5);self.line([(x-11,y-4),(x-19,y+4)],c,1.5)
  self.text(x+7,y,num,16,True,c,maxw=29)
 def pipeline_chip(self,p,label,private=False,compact=False):
  self.box(p,TINTTEAL if private else WHITE,TEAL if private else LINE,7,1.2)
  x=(p[0]+p[2])/2;y=(p[1]+p[3])/2
  if private:
   if compact:self.lock(x-12,y,TEAL);self.text(x+8,y,'S3',16,True,TEAL,maxw=26)
   else:self.lock(p[0]+13,y,TEAL);self.text(x+6,y,label,16,True,TEAL,maxw=p[2]-p[0]-32)
  else:self.text(x,y,label,16,True,INK,maxw=p[2]-p[0]-8)
 def row(self,p,destination,good):
  x1,y1,x2,y2=p; y=(y1+y2)/2; width=x2-x1; c=TEAL if good else RED; tint=TINTTEAL if good else TINTRED
  self.box(p,tint,c,9,1.2)
  if width<270:
   browser=x1+17; dest=x1+(width-47)/2+11; badge=x2-31
   self.browser(browser,y,17,15,BLUE)
   # Destination text remains fully readable at 240 CSS px.
   self.arrow((browser+11,y),(x1+42,y),c)
   self.text(dest,y,destination,16,True,c,maxw=width-111)
   self.status(badge,y,'200' if good else '403',good)
  else:
   browser=x1+33;dest=x1+163;badge=x2-37
   self.browser(browser,y,27,21,BLUE);self.arrow((browser+17,y),(x1+96,y),c)
   self.text(dest,y,destination,18,True,c,maxw=125);self.arrow((x1+234,y),(badge-32,y),c);self.status(badge,y,'200' if good else '403',good)

def render(l,w,h,record):
 c=Canvas(w,h,l);t={"title":record["title"], **record["renderLabels"]};c.box((1,1,w-1,h-1),PAPER,FRAME,17,1.15)
 c.text(w/2,25,t['title'],20 if w<500 else 22,True,INK,maxw=w-20)
 if w==560:
  c.text(79,55,t['export'],16,True,LINE,maxw=128)
  for i,(label,private) in enumerate([('Next.js',False),('out/',False),(t['private'],True)]):
   y=69+i*47;c.pipeline_chip((16,y,143,y+33),label,private,False)
   if i<2:c.arrow((79.5,y+33),(79.5,y+46),LINE)
  c.text(354,55,t['check'],17,True,BLUE,maxw=380)
  c.row((158,72,546,127),'CloudFront',True)
  c.row((158,139,546,194),t['direct'],False)
 else:
  # The stacked lanes stay independent; at the narrow width, shorten the pipeline chips, not the labels.
  gap=13;left=10;chip=(w-2*left-2*gap)/3;y=52
  for i,(label,pr) in enumerate([('Next.js',False),('out/',False),(t['private'],True)]):
   x=left+i*(chip+gap);c.pipeline_chip((x,y,x+chip,y+39),label,pr,True)
   if i<2:c.arrow((x+chip+2,y+19.5),(x+chip+gap-2,y+19.5),LINE)
  c.text(w/2,110,t['export'],16,False,LINE,maxw=w-24)
  c.text(w/2,137,t['check'],16,True,BLUE,maxw=w-24)
  if w==240:
   c.row((12,155,w-12,216),'CloudFront',True);c.row((12,230,w-12,291),t['direct'],False)
  else:
   c.row((12,155,w-12,207),'CloudFront',True);c.row((12,218,w-12,270),t['direct'],False)
 return c.im


DIMS = {240: 320, 288: 292, 560: 220}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, required=True, help="Directory for the nine approved figure variants")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    design = json.loads(Path(__file__).with_name("blog-501-design.json").read_text())
    figure = next(p for p in design if p["id"] == "blog-003")["figures"][1]
    assert figure["key"] == "static-export-check"
    for locale, record in figure["locales"].items():
        for width, height in DIMS.items():
            image = render(locale, width, height, record)
            target = args.output / f"static-export-check.{locale}-{width}.jpg"
            image.save(target, quality=79, subsampling=0, optimize=True, progressive=True)
            assert target.stat().st_size <= (65 if width == 560 else 50) * 1024
            with Image.open(target) as jpeg:
                assert jpeg.size == (width * 2, height * 2) and jpeg.info.get("progressive")
                jpeg.verify()

if __name__ == "__main__":
    main()
