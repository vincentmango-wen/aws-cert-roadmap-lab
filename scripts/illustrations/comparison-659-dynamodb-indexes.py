"""Generate the owner-approved AWS Lab #659 comparison 2 diagram.
Requires Pillow and Noto Sans CJK from /usr/share/fonts/opentype/noto.
Writes only the nine site JPEG renditions; use --output for isolated verification.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import argparse
PAPER='#FFFAF0'; INK='#1B2E39'; TEAL='#0D766E'; BLUE='#1D5C9C'; RUST='#9A3412'; EDGE='#D6D0BC'
FONTS=Path('/usr/share/fonts/opentype/noto')
SIZES={240:(480,640),288:(576,584),560:(1120,440)}
COPY={
 'zh':('例：要依哪個鍵查詢？',('基礎資料表','LSI・相同 PK','GSI・不同 PK'),('可選強一致讀取','可選強一致讀取','僅最終一致')),
 'ja':('例：どのキーで検索？',('ベーステーブル','LSI・同じ PK','GSI・別の PK'),('強い読み取り可','強い読み取り可','結果整合性のみ')),
 'en':('Example: query keys',('Base table','LSI · Same PK','GSI · New PK'),('Strong read option','Strong read option','Eventual reads only')),
}
KEYS=(('LabId','SampleId'),('LabId','CollectedAt'),('ReviewBucket','ReviewDueAt'))
FILLS=('#DDF3EC','#E2EEF9','#FBE9DE')
COLORS=(TEAL,BLUE,RUST)

def draw(locale,wpx,hpx):
 w,h=wpx/2,hpx/2; im=Image.new('RGB',(wpx,hpx),PAPER); d=ImageDraw.Draw(im)
 title,headers,notes=COPY[locale]
 def font(size,bold=False):return ImageFont.truetype(str(FONTS/('NotoSansCJK-Bold.ttc' if bold else 'NotoSansCJK-Regular.ttc')),size*2,index=3 if locale=='zh' else 0)
 def p(*c):return tuple(round(v*2) for v in c)
 def text(x,y,copy,size=16,bold=False,color=INK,anchor='lt',maxw=None):
  f=font(size,bold)
  if maxw is not None:assert d.textlength(copy,font=f)<=maxw*2,(locale,w,copy,d.textlength(copy,font=f),maxw)
  d.text(p(x,y),copy,font=f,fill=color,anchor=anchor)
 def rect(x,y,x2,y2,r,fill,outline=EDGE):d.rounded_rectangle(p(x,y,x2,y2),radius=r*2,fill=fill,outline=outline,width=2)
 def line(*coords,color=TEAL):d.line(p(*coords),fill=color,width=4)
 def arrowright(x,y,color):d.polygon([p(x,y),p(x-5,y-4),p(x-5,y+4)],fill=color)
 def arrowdown(x,y,color):d.polygon([p(x,y),p(x-4,y-5),p(x+4,y-5)],fill=color)
 def card(i,b):
  x,y,x2,y2=b; c=COLORS[i]; rect(x,y,x2,y2,7,FILLS[i])
  text(x+8,y+5,headers[i],16,True,maxw=x2-x-16)
  # LabId uses the same teal strip for base and LSI; alternate GSI PK receives rust.
  for j,(k,v) in enumerate(zip(('PK','SK'),KEYS[i])):
   yy=y+(23 if w==288 else 26)+19*j
   d.rectangle(p(x+8,yy+2,x+11,yy+15),fill=TEAL if j==0 and i!=2 else c)
   text(x+16,yy,k+'  '+v,16,False,maxw=x2-x-23)
  text(x2-8,y2-(4 if w==288 else 7),notes[i],15,True,c,'rb',maxw=x2-x-16)
 text(w/2,16,title,17 if w<560 else 18,True,INK,'mm',maxw=w-12)
 if w==560:
  cards=[(118,35,442,111),(8,128,276,212),(284,128,552,212)]
  # One base table; branching arrows, not a sequential replication chain.
  line(280,111,280,119); line(142,119,418,119)
  line(142,119,142,126,color=BLUE); arrowdown(142,127,BLUE)
  line(418,119,418,126,color=RUST); arrowdown(418,127,RUST)
 else:
  # Same sibling relationship at mobile widths, reflowed to a trunk.
  x=21; x2=w-6; top=33; gap=7; ch=(h-top-6-gap*2)/3
  cards=[(x,top+i*(ch+gap),x2,top+i*(ch+gap)+ch) for i in range(3)]
  ybase=(cards[0][1]+cards[0][3])/2
  y1=(cards[1][1]+cards[1][3])/2; y2=(cards[2][1]+cards[2][3])/2
  line(x,ybase,10,ybase); line(10,ybase,10,y2)
  line(10,y1,x-2,y1,color=BLUE);arrowright(x,y1,BLUE)
  line(10,y2,x-2,y2,color=RUST);arrowright(x,y2,RUST)
 for i,b in enumerate(cards):card(i,b)
 return im

def main():
 pa=argparse.ArgumentParser(description=__doc__)
 root=Path(__file__).resolve().parents[2]
 pa.add_argument('--output',type=Path,default=root/'frontend/public/images/comparisons/dynamodb-base-table-vs-lsi-vs-gsi')
 out=pa.parse_args().output;out.mkdir(parents=True,exist_ok=True)
 for loc in COPY:
  for css,(w,h) in SIZES.items():
   im=draw(loc,w,h)
   target=out/f'query-keys.{loc}-{css}.jpg'
   cap=(65 if css==560 else 50)*1024
   for quality in range(79,54,-2):
    im.save(target,quality=quality,subsampling=0,optimize=True,progressive=True)
    if target.stat().st_size<=cap:break
   assert target.stat().st_size<=cap,(target.name,target.stat().st_size,cap)
   print(target.name,w,h,target.stat().st_size)

if __name__=='__main__':main()
