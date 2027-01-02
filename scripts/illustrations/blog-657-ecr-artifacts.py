from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import argparse

# Approved blog-033 diagrams; the original CSS-sized panels are preserved.
ROOT=Path(__file__).resolve().parents[2]
INK='#243649'; BG='#fffaf0'; GREEN='#247266'; PALE='#e1f1e8'; BLUE='#426e9d'; BLUEL='#e6eef9'; ORANGE='#a34d26'; ORANGEL='#f9e9d8'; GRAY='#eef0ef'
D={
 'zh':('已驗證成品與標籤','測試通過','測試後改指向','依摘要部署','保留再清理','正式運行','回復版本','待清除','預覽後確認'),
 'ja':('検証済みイメージとタグ','テスト合格','テスト後に付け替え','ダイジェストで配布','保持してから整理','稼働中','ロールバック','削除候補','プレビューで確認'),
 'en':('Tested image and tag','Tests passed','Retagged later','Deploy by digest','Retain before cleanup','Running','Rollback','Expire candidates','Confirm preview')}
fontdir=Path('/usr/share/fonts/opentype/noto')
def font(n,l,b=False):return ImageFont.truetype(str(fontdir/('NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc')),n,index=3 if l=='zh' else 0)
class ScaledDraw:
 def __init__(self, image, scale):
  self.draw=ImageDraw.Draw(image);self.scale=scale
 def coords(self, xy): return tuple(round(v*self.scale) for v in xy)
 def rounded_rectangle(self, xy, radius, fill, outline, width): self.draw.rounded_rectangle(self.coords(xy),radius=radius*self.scale,fill=fill,outline=outline,width=width*self.scale)
 def line(self, xy, fill, width): self.draw.line(self.coords(xy),fill=fill,width=width*self.scale)
 def textbbox(self, xy, s, font, anchor): return tuple(v/self.scale for v in self.draw.textbbox(self.coords(xy),s,font=font,anchor=anchor))
 def text(self, xy, s, font, anchor, fill): self.draw.text(self.coords(xy),s,font=font,anchor=anchor,fill=fill)

def panel(w,l,k,scale=1):
 h=296 if w<560 else 220;im=Image.new('RGB',(w*scale,h*scale),BG);d=ImageDraw.Draw(im) if scale==1 else ScaledDraw(im,scale)
 def txt(x,y,s,n=15,c=INK,b=False,a='mm'):
  f=font(n*scale,l,b);bb=d.textbbox((x,y),s,font=f,anchor=a);assert 2<=bb[0]<=bb[2]<=w-2 and 2<=bb[1]<=bb[3]<=h-2,(w,l,k,s,bb);d.text((x,y),s,font=f,fill=c,anchor=a)
 def box(x,y,x2,y2,fill,c=INK):d.rounded_rectangle((x,y,x2,y2),radius=8,fill=fill,outline=c,width=2)
 def arrow(x,y,x2,y2,c=INK):
  d.line((x,y,x2,y2),fill=c,width=2);import math;ang=math.atan2(y2-y,x2-x)
  for a in [ang+.65,ang-.65]:d.line((x2,y2,x2-7*math.cos(a),y2-7*math.sin(a)),fill=c,width=2)
 def disk(x,y,label,c=GREEN):
  d.rounded_rectangle((x-27,y-17,x+27,y+17),radius=5,fill='white',outline=c,width=2);d.line((x-20,y-7,x+20,y-7),fill=c,width=2);txt(x,y+5,label,12,c,True)
 a=D[l];txt(w//2,20,a[0 if k==1 else 4],18,INK,True)
 if k==1:
  if w==560:
   box(12,47,172,164,PALE,GREEN);disk(92,79,'A');txt(92,111,a[1],16,GREEN,True);txt(92,138,'sha256:A',14)
   box(205,47,365,164,ORANGEL,ORANGE);disk(285,79,'B',ORANGE);txt(285,111,a[2],15,ORANGE,True);txt(285,138,'candidate → B',14)
   box(398,47,548,164,BLUEL,BLUE);disk(473,79,'A',BLUE);txt(473,111,a[3],15,BLUE,True);txt(473,138,'@sha256:A',14)
   arrow(172,86,202,86,ORANGE);d.line((92,165,92,189,473,189),fill=GREEN,width=2);arrow(473,189,473,166,GREEN)
  else:
   bw=w-20;box(10,43,w-10,111,PALE,GREEN);disk(46,77,'A');txt(80,64,a[1],15,GREEN,True,'lm');txt(80,89,'sha256:A',14,INK,False,'lm')
   box(10,123,w-10,191,ORANGEL,ORANGE);disk(46,157,'B',ORANGE);txt(80,144,a[2],14,ORANGE,True,'lm');txt(80,169,'candidate → B',14,INK,False,'lm')
   box(10,203,w-10,271,BLUEL,BLUE);disk(46,237,'A',BLUE);txt(80,224,a[3],14,BLUE,True,'lm');txt(80,249,'@sha256:A',14,INK,False,'lm');arrow(w-20,111,w-20,122,ORANGE);d.line((12,77,4,77,4,237),fill=GREEN,width=2);arrow(4,237,10,237,GREEN)
 else:
  if w==560:
   box(12,47,273,170,PALE,GREEN);txt(142,66,a[5]+' / '+a[6],16,GREEN,True);disk(80,107,'A');disk(202,107,'R0');txt(80,145,'release-v1',14);txt(202,145,'release-v0',14)
   box(289,47,548,170,ORANGEL,ORANGE);txt(418,66,a[7],16,ORANGE,True);disk(356,107,'C1',ORANGE);disk(480,107,'C2',ORANGE);txt(418,145,'untagged',14);txt(280,195,a[8],16,INK,True)
  else:
   box(10,43,w-10,143,PALE,GREEN);txt(w//2,62,a[5]+' / '+a[6],14,GREEN,True);disk(w//4+10,99,'A');disk(3*w//4-10,99,'R0');txt(w//4+10,127,'release-v1',12);txt(3*w//4-10,127,'release-v0',12)
   box(10,153,w-10,248,ORANGEL,ORANGE);txt(w//2,171,a[7],15,ORANGE,True);disk(w//4+10,208,'C1',ORANGE);disk(3*w//4-10,208,'C2',ORANGE);txt(w//2,235,'untagged',13);txt(w//2,273,a[8],16,INK,True)
 return im
def main():
 parser=argparse.ArgumentParser(description="Render the owner-approved ECR release and retention figures.")
 parser.add_argument("--output",type=Path,default=ROOT/"frontend/public/images/blog/ecr-image-tags-digests-lifecycle")
 out=parser.parse_args().output;out.mkdir(parents=True,exist_ok=True)
 for k,figure in [(1,"digest"),(2,"retention")]:
  for locale in D:
   for width in (240,288,560):
    image=panel(width,locale,k,scale=2)
    target=out/f"{figure}.{locale}-{width}.jpg"
    cap=(65 if width==560 else 50)*1024
    for quality in range(79,54,-2):
     image.save(target,quality=quality,subsampling=0,optimize=True,progressive=True)
     if target.stat().st_size<=cap: break
    assert target.stat().st_size<=cap,(target.name,target.stat().st_size,cap)
    print(target.name,image.size,target.stat().st_size)

if __name__=="__main__": main()
