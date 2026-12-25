"""Render the approved #528 S3 Tables graphic-first illustrations."""
import argparse
from functools import lru_cache
from pathlib import Path
from math import atan2, sin, cos
from PIL import Image, ImageDraw, ImageFont

PAPER='#fffaf0'; OUT='#edece4'; INK='#1b2e39'; DIM='#50616a'; HAIR='#abb8b6'
TEAL='#14615a'; TG='#e5f2e9'; BLUE='#285478'; BG='#eaf2f8'; RED='#883740'; RG='#f9e8df'
LABEL={
'zh':[
 ('指標在哪裡？','來源區域','目的區域','來源帳號','目的帳號','失敗','延遲','待複寫','複寫'),
 ('三個訊號，讀法不同','延遲','待複寫','失敗','300 s 目標','未收到'),
 ('告警後怎麼查？','告警','帳號／區域','貯體 → 空間 → 表','複寫失敗？','是','否','重看積壓','範例，非實測')],
'ja':[
 ('メトリクスはどこ？','送信元リージョン','送信先リージョン','送信元アカウント','送信先アカウント','失敗','遅延','保留','複製'),
 ('三つのシグナルを読む','遅延','保留','失敗','300 s の目標','未受信'),
 ('アラーム後の確認','アラーム','アカウント／リージョン','バケット → 名前空間 → 表','複製失敗？','はい','いいえ','滞留を再確認','想定例・実測なし')],
'en':[
 ('Where metrics appear','Source Region','Destination Region','Source account','Destination account','Failed','Latency','Pending','Replication'),
 ('Three signals over time','Latency','Pending','Failed','300 s target','No data'),
 ('After an alarm','Alarm','Account / Region','Bucket → namespace → table','Failed?','Yes','No','Recheck backlog','Illustrative only')],
}
@lru_cache
def font(locale,size,bold=False,mono=False):
 if mono or locale=='en':
  n='DejaVuSansMono' if mono else 'DejaVuSans'
  return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{n}{'-Bold' if bold else ''}.ttf",size)
 return ImageFont.truetype(f"/usr/share/fonts/opentype/noto/NotoSansCJK-{'Bold' if bold else 'Regular'}.ttc",size,index=0 if locale=='ja' else 3)

class Look:
 def __init__(self,l,w,h):
  self.im=Image.new('RGB',(w,h),PAPER);self.d=ImageDraw.Draw(self.im);self.l=l;self.w=w;self.h=h;self.small=w<800
 def tx(self,xy,s,n,b=False,c=INK,mid=False,m=False,limit=None):
  f=font(self.l,n,b,m)
  if limit:
   assert self.d.textlength(s,font=f)<=limit, (self.l,self.w,s,self.d.textlength(s,font=f),limit)
  self.d.text(xy,s,font=f,fill=c,anchor='mt' if mid else 'lt')
 def rr(self,bg,color=None,r=17,fill=PAPER,width=2):
  self.d.rounded_rectangle(bg,r,fill=fill,outline=color,width=width)
 def line(self,pts,color=HAIR,width=3):
  self.d.line(pts,fill=color,width=width,joint='curve')
 def dot(self,x,y,r,fill,edge=None,w=2):
  self.d.ellipse((x-r,y-r,x+r,y+r),fill=fill,outline=edge,width=w)
 def arr(self,pts,c=INK,wd=4):
  self.line(pts,c,wd)
  x,y=pts[-1];u,v=pts[-2];angle=atan2(y-v,x-u)
  for d in (-.6,.6): self.line([(x-13*cos(angle+d),y-13*sin(angle+d)),(x,y)],c,wd)
 def dash(self,x1,y1,x2,y2,c=HAIR):
  length=((x2-x1)**2+(y2-y1)**2)**.5
  for i in range(0,int(length),14):
   a=i/length;b=min(1,(i+7)/length)
   self.line([(x1+(x2-x1)*a,y1+(y2-y1)*a),(x1+(x2-x1)*b,y1+(y2-y1)*b)],c,2)
 def heading(self,index,title):
  self.rr((18,19,59,57),TEAL,9,TG)
  self.tx((38,28),f'0{index}',18,True,TEAL,True,True)
  self.tx((72,19),title,(26 if self.l=="en" else 31) if self.small else 39,True,limit=self.w-86)
 def icon(self,k,x,y,size,c=TEAL):
  r=size; w=max(2,round(r/10))
  if k=='danger':
   self.line([(x,y-r),(x-r,y+r*.72),(x+r,y+r*.72),(x,y-r)],c,w)
   self.line([(x,y-r*.43),(x,y+r*.1)],c,w)
   self.dot(x,y+r*.39,max(1,r/12),c)
  elif k=='clock':
   self.dot(x,y,r,None,c,w)
   self.line([(x,y-r*.6),(x,y),(x+r*.5,y+r*.22)],c,w)
  elif k=='stack':
   for dy in (-.75,-.18,.38):
    self.rr((x-r,y+r*dy,x+r,y+r*(dy+.35)),c,max(1,int(r*.12)),PAPER,w)
  elif k=='bucket':
   self.line([(x-r,y-r*.61),(x-r*.69,y+r*.85),(x+r*.69,y+r*.85),(x+r,y-r*.61)],c,w)
   self.d.ellipse((x-r,y-r,x+r,y-r*.25),fill=PAPER,outline=c,width=w)
  elif k=='bell':
   self.d.arc((x-r*.7,y-r,x+r*.7,y+r*.5),180,360,fill=c,width=w)
   self.line([(x-r*.7,y-r*.25),(x-r*.7,y+r*.4),(x-r,y+r*.68),(x+r,y+r*.68),(x+r*.7,y+r*.4),(x+r*.7,y-r*.25)],c,w)
   self.dot(x,y+r*.98,r*.12,c)
  elif k=='pin':
   self.dot(x,y-r*.25,r*.66,None,c,w)
   self.dot(x,y-r*.25,r*.17,c)
   self.line([(x-r*.55,y+r*.08),(x,y+r*.9),(x+r*.55,y+r*.08)],c,w)
  elif k=='zoom':
   self.dot(x-r*.25,y-r*.25,r*.65,None,c,w)
   self.line([(x+r*.22,y+r*.21),(x+r*.88,y+r*.85)],c,w+1)
  else: raise ValueError(k)

def locations(l,w,h):
 a=Look(l,w,h); s=a.small; d=a.d
 title,rs,rd,src,dst,failed,lag,pending,repl=LABEL[l][0]
 a.heading(1,title); cx=w//2; edge=22 if s else 37
 a.tx((cx*.5,76),rs,(18 if l=="en" else 21) if s else 26,True,TEAL,True,limit=cx-30)
 a.tx((cx*1.5,76),rd,(18 if l=="en" else 21) if s else 26,True,BLUE,True,limit=cx-30)
 a.dash(cx,113,cx,h-24)
 top=124 if s else 122; bottom=414 if s else 311
 a.rr((edge,top,w-edge,bottom),TEAL,19,TG)
 a.tx((edge+15,top+12),src,21 if s else 26,True,TEAL,limit=w-2*edge-30)
 a.dash(cx,top+57,cx,bottom-20,TEAL)
 cy=top+(110 if s else 93)
 x1=int(cx*.49);x2=int(cx*1.29);x3=int(cx*1.72)
 for label,x,k,c,tint in ((failed,x1,'danger',RED,RG),(lag,x2,'clock',BLUE,BG),(pending,x3,'stack',BLUE,BG)):
  a.dot(x,cy,29 if s else 30,PAPER,c,2);a.icon(k,x,cy,17 if s else 18,c)
  a.tx((x,cy+38),label,19 if s else 21,True,c,True,limit=cx*.43 if k!='danger' else cx-20)
 source_pos=(x1,bottom-(57 if s else 32))
 bx1=cx+11; bx2=w-edge; y0=bottom+17
 a.rr((bx1,y0,bx2,h-20),BLUE,17,BG)
 a.tx((bx1+15,y0+13),dst,(16 if l=="en" else 20) if s else 24,True,BLUE,limit=bx2-bx1-25)
 tx=int((bx1+bx2)*.5); ty=h-(65 if s else 44)
 a.icon('bucket',*source_pos,24 if s else 22,TEAL)
 a.icon('bucket',tx,ty,25 if s else 22,BLUE)
 xx=x1; yy=bottom+59
 a.arr([(xx,source_pos[1]+24),(xx,yy),(bx1-8,yy),(bx1-8,ty),(tx-(31 if s else 28),ty)],INK)
 a.tx((xx+11,yy+10),repl,17 if s else 19,False,DIM,limit=cx-xx-15)
 return a.im

def signals(l,w,h):
 a=Look(l,w,h); s=a.small; title,lag,pending,failed,rpo,absent=LABEL[l][1]
 a.heading(2,title)
 a.tx((22,73),LABEL[l][2][-1],15,False,DIM)
 left=108 if s else 150; right=w-(34 if s else 82); span=right-left
 xs=[left+int(span*t) for t in (.08,.52,.91)]
 yy0=103; rh=(h-(134 if s else 145))//3; yys=[yy0+i*rh for i in range(3)]
 for yy,label,k,c,tint in zip(yys,[lag,pending,failed],['clock','stack','danger'],[TEAL,BLUE,RED],[TG,BG,RG]):
  a.rr((left-10,yy,right+12,yy+rh-10),None,12,tint)
  a.icon(k,49 if s else 63,yy+int(rh*.36),18 if s else 20,c)
  a.tx((51 if s else 60,yy+int(rh*.62)),label,18 if s else 22,True,c,True,limit=94 if s else 116)
 for x in xs:
  a.dash(x,yy0+10,x,yys[-1]+rh-16)
 for x,label in zip(xs,['t0','t1','t2']):
  a.tx((x,h-43),label,17 if s else 21,True,DIM,True)
 top=yys[0]; high=top+35; low=top+rh-38; threshold=high+int((low-high)*.34)
 a.dash(left,threshold,right,threshold,TEAL)
 a.tx((right-(122 if s else 158),threshold+9),rpo,13 if s else 18,True,TEAL,limit=145 if s else 180)
 a.line([(xs[0],low),(xs[1],high)],TEAL,5)
 a.dot(xs[0],low,7,TEAL);a.dot(xs[1],high,8,RED)
 a.tx((xs[0]+12,low-6),'180 s',17 if s else 22,True,TEAL)
 a.tx((xs[1]+12,high-20),'360 s',17 if s else 22,True,RED)
 top=yys[1]; baseline=top+rh-27
 for x,n in zip(xs[:2],[2,8]):
  height=int((rh-40)*(.22 if n==2 else .66)); a.rr((x-11,baseline-height,x+11,baseline),None,4,BLUE);a.tx((x+18,baseline-height-2),str(n),18 if s else 22,True,BLUE)
 top=yys[2]; z=top+int(rh*.59)
 a.dot(xs[0],z,10,PAPER,RED,3);a.tx((xs[0]+17,z-7),'0',18 if s else 22,True,RED)
 a.icon('danger',xs[1],z,13,RED);a.tx((xs[1]+18,z-7),'1',18 if s else 22,True,RED)
 for yy in yys:
  center=yy+int(rh*.58)
  a.dot(xs[2],center,10,PAPER,HAIR,2)
  a.line([(xs[2]-5,center),(xs[2]+5,center)],DIM,2)
 a.tx((xs[2],yys[2]+int(rh*.58)+16),absent,13 if s else 17,False,DIM,True,limit=98 if s else 160)
 return a.im

def checks(l,w,h):
 a=Look(l,w,h);s=a.small
 title,alarm,scope,drill,failed,yes,no,back,note=LABEL[l][2]
 a.heading(3,title)
 if s:
  cx=w//2; queue=[(137,108),(137,200),(137,292)]; decision=(cx,405); le=(cx*.49,531); ri=(cx*1.53,531); radius=23
 else:
  queue=[(115,201),(335,201),(565,201)]; decision=(760,201); le=(960,131);ri=(960,266);radius=31
 seq=list(zip(queue,['bell','pin','zoom'],[alarm,scope,drill]))
 for (x,y),icon,cap in seq:
  a.dot(x,y,radius+10,TG,TEAL,2);a.icon(icon,x,y,radius-4,TEAL)
  if s: a.tx((x+47,y-9),cap,17,True,TEAL,limit=w-x-55)
  else: a.tx((x,y+radius+16),cap,18,True,TEAL,True,limit=310)
 for (x,y),(xx,yy) in zip(queue,queue[1:]):
  if s: a.arr([(x,y+radius+13),(xx,yy-radius-13)],INK,3)
  else: a.arr([(x+radius+15,y),(xx-radius-15,yy)],INK,4)
 x,y=decision; dims=(71,27) if s else (79,45)
 dx,dy=dims
 a.d.polygon([(x-dx,y),(x,y-dy),(x+dx,y),(x,y+dy)],fill=RG,outline=RED,width=2)
 a.tx((x,y-(8 if s else 10)),failed,17 if s else 19,True,RED,True,limit=2*dx-20)
 qx,qy=queue[-1]
 if s: a.arr([(qx,qy+radius+14),(qx,y-45),(x,y-45),(x,y-dy-3)],INK,3)
 else: a.arr([(qx+radius+15,qy),(x-dx-5,y)],INK,4)
 for (xx,yy),word,end,k in ((le,yes,'GetTableReplicationStatus','danger'),(ri,no,back,'stack')):
  color=RED if k=='danger' else BLUE; tint=RG if k=='danger' else BG
  if s:
   a.arr([(x,y+dy),(x,y+62),(xx,y+62),(xx,yy-28)],color,3)
   a.tx((xx+(15 if k=='danger' else -39),y+68),word,15,True,color)
  else:
   a.arr([(x+dx,y),(x+dx+27,y),(x+dx+27,yy),(xx-29,yy)],color,3)
   a.tx((x+dx+33,yy-20),word,16,True,color)
  a.dot(xx,yy,24,tint,color,2);a.icon(k,xx,yy,13,color)
  a.tx((xx,yy+30),end,14 if k=='danger' else (17 if s else 20),True,color,True,m=k=='danger',limit=212 if s else 290)
 a.tx((23,h-38),note,15,False,DIM)
 return a.im

def main():
 parser = argparse.ArgumentParser(description=__doc__)
 root = Path(__file__).resolve().parents[2]
 parser.add_argument("--output", type=Path, default=root / "frontend/public/images/blog/s3-tables-replication-cloudwatch-metrics")
 target = parser.parse_args().output
 target.mkdir(parents=True, exist_ok=True)
 total = 0
 for l in ("zh", "ja", "en"):
  for width, canvas in ((240,(480,640)), (288,(576,584)), (560,(1120,440))):
   for name, render in (("location",locations), ("signals",signals), ("triage",checks)):
    if width == 288:
     # Keep the 240 composition; reframe without stretching or cropping its glyphs.
     card = render(l,576,640)
     card.thumbnail(canvas, Image.Resampling.LANCZOS)
     art = Image.new("RGB",canvas,PAPER)
     art.paste(card, ((canvas[0]-card.width)//2, (canvas[1]-card.height)//2))
    else:
     art = render(l,*canvas)
    fname = target / f"{name}.{l}-{width}.jpg"
    limit = (65 if width == 560 else 50)*1024
    for q in range(75,54,-2):
     art.save(fname,quality=q,progressive=True,optimize=True,subsampling=0)
     if fname.stat().st_size <= limit:
      break
    amount = fname.stat().st_size
    if amount > limit:
     raise ValueError(f"{fname}: {amount} > {limit}")
    total += amount
    print(f"{fname.name}: {canvas[0]}×{canvas[1]}, {amount} bytes")
 if total > int(.97*1024*1024):
  raise ValueError(f"Article image budget exceeded: {total} bytes")
 print(f"Total: {total} bytes")

if __name__=="__main__":
 main()
