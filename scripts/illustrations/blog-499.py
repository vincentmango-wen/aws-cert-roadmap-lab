"""Render the approved #499 service-introduction diagrams using the shared Pillow helpers."""
import argparse
import json
import math
import runpy
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PILOT = runpy.run_path(str(HERE / "blog-497-pilot.py"))
font, wraps = PILOT["font"], PILOT["wraps"]
SHARED = runpy.run_path(str(HERE / "blog-diagram-style.py"))
tokens, drawicon = SHARED["SERVICE_STYLES"], SHARED["drawicon"]

INK="#1b2e39"; SUB="#465963"; BG="#fffaf0"; WHITE="#fffdf8"; BORDER="#d9c8a8"; TEAL="#28685b"; RED="#914e4a"; BLUE="#315e82"; GOLD="#825a25"; GENTLE="#f6ecd9"
def figure(i,l,data,width):
    h={240:200,288:200,560:200}[width]
    k=2.13 if width==560 else width*2/350
    def px(x):return round(x*k)
    def pts(p):return [(px(x),px(y)) for x,y in p]
    im=Image.new('RGB',(px(350),px(h)),BG);d=ImageDraw.Draw(im)
    def box(x,y,w,hh,fill=WHITE,line=BORDER,r=8,sw=1):
        d.rounded_rectangle(tuple(px(v) for v in (x,y,x+w,y+hh)),radius=px(r),fill=fill,outline=line,width=max(1,px(sw)))
    def txt(x,y,s,n=13,c=INK,b=False,anchor='mm',limit=None):
        ff=font(l,px(n),b)
        while limit and d.textlength(s,font=ff)>px(limit) and n>10.75:
            n-=.25;ff=font(l,px(n),b)
        if limit:
            assert d.textlength(s,font=ff)<=px(limit),(i,l,width,s,limit)
        d.text((px(x),px(y)),s,font=ff,fill=c,anchor=anchor)
    def line(p,c=SUB,w=1.5):d.line(pts(p),fill=c,width=max(1,px(w)),joint='curve')
    def trace(p,c=SUB,w=1.5):
        line(p,c,w); (x,y),(a,b)=p[-2:]; t=math.atan2(b-y,a-x)
        for e in [-.55,.55]:line([(a,b),(a-6*math.cos(t+e),b-6*math.sin(t+e))],c,w)
    def arrow(x,y,a,b,c=SUB):trace([(x,y),(a,b)],c)
    def dot(x,y,r,c):d.ellipse((px(x-r),px(y-r),px(x+r),px(y+r)),fill=c)
    def icon(name,x,y,s):
        c,f,j=tokens[name]; box(x,y,s,s,f,c,6)
        drawicon(d,px(x),px(y),px(s),j,c)
    def svc(name,x,y,w=100,hh=32):
        c,f,j=tokens[name];box(x,y,w,hh,f,c)
        drawicon(d,px(x+5),px(y+3),px(hh-6),j,c)
        txt(x+hh+2,y+hh/2,name,13,c,True,'lm',w-hh-5)
    def tag(x,y,w,s,c=BLUE,fill='#edf2f7'):
        box(x,y,w,25,fill,c,6)
        txt(x+w/2,y+12.5,s,13,c,True,limit=w-6)
    def mast():
        box(2,2,346,196,BG,BORDER,12)
        txt(14,20,data['title'],19,INK,True,'lm',321)
        line([(14,36),(336,36)],BORDER,1)
    mast();u=data['labels']
    if i==0:
        for x,name in [(13,'DynamoDB'),(179,'RDS')]:
            box(x,48,157,135);svc(name,x+9,55,139,30)
        tag(31,101,120,'contactId',tokens['DynamoDB'][0],tokens['DynamoDB'][1])
        arrow(91,128,91,142,tokens['DynamoDB'][0]);box(63,144,56,12,'#eae5fa','#6153a1',4)
        for xx in [197,275]:
            box(xx,103,44,42,'#e8ebfb','#4d58a5',4)
            for yy in (112,121,130):line([(xx+5,yy),(xx+39,yy)],'#4d58a5')
        line([(241,123),(275,123)],'#4d58a5');dot(257,123,4,'#4d58a5')
        txt(91,168,u[0],13,limit=145);txt(257,168,u[1],13,limit=145)
    elif i==1:
        box(23,56,148,99,WHITE,BORDER,10);txt(39,72,u[0],15,INK,True,'lm',115)
        for yy in [95,110,125]:
            dot(40,yy,3,GOLD);line([(52,yy),(138,yy)],BORDER,2)
        trace([(170,109),(196,109),(196,94),(221,94)],TEAL)
        svc('DynamoDB',224,79,110,30)
        arrow(279,110,279,124,TEAL)
        tag(224,126,110,u[1],tokens['DynamoDB'][0],tokens['DynamoDB'][1])
        txt(175,174,u[2],15,TEAL,True,limit=190)
    elif i==2:
        box(28,46,294,142,'#e1efe7','#2f7651',12,2);svc('S3',40,53,67,28)
        box(54,87,242,85,WHITE,'#2f7651',9)
        txt(68,102,u[0],14,TEAL,True,'lm',88);txt(174,102,'assets/map.png',14,INK,True,'lm',112)
        line([(65,116),(285,116)],'#b6d6c2')
        tag(66,126,102,u[1],TEAL,'#e7f3ec');tag(180,126,102,u[2],TEAL,'#e7f3ec')
    elif i==3:
        for yy in range(44,169,9):line([(226,yy),(226,yy+5)],TEAL,1)
        dot(46,91,8,BLUE);d.arc((px(32),px(102),px(60),px(124)),180,360,fill=BLUE,width=px(2))
        txt(46,134,u[0],14,BLUE,True,limit=75)
        arrow(68,95,100,95,BLUE);svc('CloudFront',102,79,104,31)
        trace([(206,94),(240,94),(240,75),(266,75)],TEAL)
        svc('S3',268,60,60,28)
        txt(279,119,u[2],12,TEAL,True,limit=109)
        txt(220,154,u[1],13,TEAL,True,limit=120)
    elif i==4:
        txt(75,76,u[0],14,BLUE,True,limit=95)
        line([(19,111),(44,111),(54,94),(68,125),(82,105),(100,111)],BLUE,2)
        trace([(102,111),(133,111)],BLUE);txt(72,143,u[1],12,BLUE,limit=129)
        box(145,53,185,114,'#fff1d8','#a45e1f',13,2);svc('Lambda',154,60,90,29)
        box(157,99,159,53,WHITE,BORDER,6)
        txt(237,123,u[2],14,GOLD,True,limit=147)
    elif i==5:
        svc('API Gateway',16,53,108,30)
        txt(69,95,u[0],12,BLUE,True,limit=71)
        trace([(125,68),(144,68),(144,111),(166,111)])
        d.polygon(pts([(207,77),(254,111),(207,145),(160,111)]),fill='#ffedce',outline='#a45e1f',width=px(2))
        txt(207,108,u[1],12,GOLD,True,limit=90);txt(207,124,'Lambda',12,GOLD,True)
        trace([(254,111),(289,111),(289,88)],TEAL);txt(307,100,u[2],12,TEAL,True)
        svc('DynamoDB',240,56,104,30)
        trace([(207,146),(207,163),(234,163)],RED)
        tag(235,151,99,u[4],RED,'#f6e7e6');txt(189,176,u[3],12,RED,True)
    elif i==6:
        txt(19,57,u[0],14,BLUE,True,'lm',105);tag(18,70,121,'POST /contact')
        arrow(74,96,74,117,BLUE)
        box(29,118,292,61,'#f6e8f1','#953b69',10)
        svc('API Gateway',38,129,105,31);txt(88,169,u[1],12,'#774465',True,limit=99)
        arrow(147,145,183,145,'#953b69');txt(202,169,u[2],12,GOLD,True,limit=86)
        svc('Lambda',186,128,90,30);txt(273,105,'contact-submit',12,INK,True,limit=111)
    elif i==7:
        tag(99,49,152,u[0],GOLD,'#fff1d8')
        trace([(175,75),(175,89),(88,89),(88,106)],BLUE);trace([(175,75),(175,89),(262,89),(262,106)],GOLD)
        for x,t,a,b in [(16,'HTTP API',u[1],u[3]),(190,'REST API',u[2],u[4])]:
            box(x,108,143,72)
            c,f,_=tokens['API Gateway'];icon('API Gateway',x+8,115,19)
            txt(x+33,125,t,15,c,True,'lm',104)
            txt(x+71,146,a,13,INK,True,limit=132);txt(x+71,167,b,12,SUB,limit=132)
    elif i==8:
        for j,(x,y,w,t) in enumerate([(19,51,138,u[0]),(76,97,150,u[1]),(151,143,178,u[2])]):
            box(x,y,w,31,['#edf2f7','#faecd0','#eae5fa'][j],[BLUE,GOLD,tokens['DynamoDB'][0]][j])
            dot(x+15,y+15.5,9,[BLUE,GOLD,tokens['DynamoDB'][0]][j]);txt(x+15,y+15.5,str(j+1),12,WHITE,True)
            txt(x+31,y+15.5,t,13,INK,True,'lm',w-35)
            if j<2:trace([(x+w-3,y+31),(x+w-3,y+39),(x+w+12,y+39),(x+w+12,y+45)],SUB)
    elif i==9:
        svc('DynamoDB',20,48,107,30);txt(325,63,u[2],13,tokens['DynamoDB'][0],True,'rm',150)
        for j,(v,key) in enumerate(zip(u,['contactId','userId'])):
            y=85+j*43;box(21,y,307,34,WHITE,BORDER,5)
            txt(32,y+17,v,13,INK,True,'lm',160)
            arrow(196,y+17,215,y+17,tokens['DynamoDB'][0]);tag(218,y+4,100,key,tokens['DynamoDB'][0],tokens['DynamoDB'][1])
    elif i==10:
        tag(18,105,66,u[0],BLUE,'#edf2f7');svc('CloudFront',116,102,107,31);tag(271,105,63,u[3],GOLD,'#fff1d8')
        arrow(85,119,112,119,BLUE)
        trace([(165,101),(165,75),(49,75),(49,102)],TEAL)
        txt(119,60,u[1],13,TEAL,True,limit=222)
        trace([(220,122),(246,122),(246,158),(301,158),(301,132)],GOLD)
        txt(203,177,u[2],13,GOLD,True,limit=246)
    else:
        line([(31,73),(322,73)],BLUE,1)
        for xx,j,name,content in [(46,0,'S3','v2'),(173,1,'CloudFront','v1'),(294,2,'CloudFront','/index.html')]:
            dot(xx,73,10,[TEAL,GOLD,BLUE][j]);txt(xx,73,str(j+1),12,WHITE,True)
            icon(name,xx-13,91,26)
            txt(xx,129,content,13,[TEAL,GOLD,BLUE][j],True,limit=100)
            text=u[j]
            if l=='en':
                lines=[['Origin','updated'],['Old cache','may remain'],['Invalidate','this path']][j]
            else:
                seg=math.ceil(len(text)/2);lines=[text[:seg],text[seg:]]
            for z,s in enumerate(lines):txt(xx,146+z*15,s,13,limit=103)
    dims={240:320,288:292,560:220}
    full=Image.new("RGB",(width*2,dims[width]*2),BG)
    full.paste(im,(0,0))
    db=ImageDraw.Draw(full)
    if width==560:
        x=765; y=71; tw=331
        db.rounded_rectangle((749,45,1109,397),radius=18,fill=WHITE,outline=BORDER,width=2)
    else:
        x=25; y=im.height+26; tw=full.width-50
        db.line((22,im.height+8,full.width-22,im.height+8),fill=BORDER,width=2)
    alt_font=font(l,31,False)
    lines=wraps(db,data["alt"],alt_font,tw,l)
    for s in lines:
        db.text((x,y),s,font=alt_font,fill=INK)
        y+=42
    assert y<full.height-4,(i,l,width,lines,y,full.height)
    return full

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=HERE.parents[1] / "frontend/public/images/blog")
    out = parser.parse_args().output
    articles = json.loads((HERE / "blog-499-design.json").read_text())
    index = 0
    for article in articles:
        directory = out / article["slug"]
        directory.mkdir(parents=True, exist_ok=True)
        total = 0
        for design in article["figures"]:
            for locale, data in design["locales"].items():
                for width, height in ((240, 320), (288, 292), (560, 220)):
                    path = directory / f'{design["key"]}.{locale}-{width}.jpg'
                    image = figure(index, locale, data, width)
                    cap = (65 if width == 560 else 50) * 1024
                    for quality in (82, 78, 74, 70, 66):
                        image.save(path, quality=quality, optimize=True, progressive=True, subsampling=0)
                        if path.stat().st_size <= cap:
                            break
                    assert path.stat().st_size <= cap, path
                    with Image.open(path) as encoded:
                        assert encoded.size == (width * 2, height * 2), path
                        encoded.verify()
                    total += path.stat().st_size
            index += 1
        assert total <= int(.97 * 1048576), article["slug"]
        print(f"{article['id']} {article['slug']} {total:,} bytes")


if __name__ == "__main__":
    main()
