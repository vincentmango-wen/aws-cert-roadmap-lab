"""Render the owner-approved service lanes for blog-008 (PR #603).

The three service boundaries are explicit even without color. Keep CSS-size
text and geometry identical to the approved desktop/mobile mock.
"""
from PIL import Image, ImageDraw, ImageFont
import math

fontbase='/usr/share/fonts/opentype/noto/NotoSansCJK-'
S=2
INK='#1B2E39'; PAPER='#FFFAF0'; LINE='#D4C3A5'
pal=[('#2f7651','#deefe3'),('#a45e1f','#fcebd6'),('#2d6091','#e0edf8')]
icons=[['storage','request'],['invoke','compute'],['transfer','request']]
def font(locale,size,bold=False):
    idx={'ja':0,'en':0,'zh':3}[locale]
    return ImageFont.truetype(fontbase+('Bold' if bold else 'Regular')+'.ttc',size*S,index=idx)
def xy(a): return tuple(int(round(x*S)) for x in a)
def rr(d,box,r,fill,outline=None,w=1):
    d.rounded_rectangle(xy(box),radius=r*S,fill=fill,outline=outline,width=max(1,round(w*S)))
def ln(d,ps,color,w=1):
    d.line([xy(p) for p in ps],fill=color,width=max(1,round(w*S)),joint='curve')
def el(d,box,fill=None,outline=None,w=1):
    d.ellipse(xy(box),fill=fill,outline=outline,width=max(1,round(w*S)))
def rect(d,box,fill=None,outline=None,w=1):
    d.rectangle(xy(box),fill=fill,outline=outline,width=max(1,round(w*S)))
def tx(d,locale,s,x,y,size=16,color=INK,bold=False,anchor='lm'):
    d.text(xy((x,y)),s,font=font(locale,size,bold),fill=color,anchor=anchor)
def tw(d,locale,s,size=16,bold=False): return d.textlength(s,font=font(locale,size,bold))/S
def lines(d,l,s,width,size=16,bold=False):
    if tw(d,l,s,size,bold)<=width:return [s]
    toks=s.split(' ') if l=='en' else list(s)
    sep=' ' if l=='en' else ''
    ret=[]; a=''
    for t in toks:
        p=a+sep+t if a else t
        if a and tw(d,l,p,size,bold)>width:ret.append(a);a=t
        else:a=p
    if a:ret.append(a)
    return ret
def icon(d,k,x,y,z,c):
    def p(a,b):return x+z*a,y+z*b
    def line(pp,w=1.6):ln(d,[p(*a) for a in pp],c,w)
    def oval(a,b,cc,e,fill=None):el(d,(*p(a,b),*p(cc,e)),fill,c,1.5)
    def box(a,b,cc,e,r=2):rr(d,(*p(a,b),*p(cc,e)),r,None,c,1.5)
    def arrow(a,b,cc,e):
        line([(a,b),(cc,e)]);angle=math.atan2(e-b,cc-a)
        line([(cc-.15*math.cos(angle-.6),e-.15*math.sin(angle-.6)),(cc,e),(cc-.15*math.cos(angle+.6),e-.15*math.sin(angle+.6))])
    if k=='storage':
        oval(.11,.1,.69,.33)
        line([(.11,.22),(.11,.76),(.20,.84),(.60,.84),(.69,.76),(.69,.22)])
        d.arc(xy((*p(.11,.40),*p(.69,.65))),0,180,fill=c,width=3)
        d.arc(xy((*p(.11,.63),*p(.69,.88))),0,180,fill=c,width=3)
        oval(.64,.50,.96,.82,PAPER);line([(.80,.56),(.80,.67),(.89,.67)],1.1)
    elif k=='request':
        box(.11,.20,.43,.64,2);line([(.19,.31),(.35,.31)],1.2);line([(.19,.42),(.35,.42)],1.2)
        box(.55,.38,.88,.80,2);line([(.63,.49),(.80,.49)],1.2);line([(.63,.60),(.80,.60)],1.2)
        arrow(.44,.19,.87,.19)
    elif k=='invoke':
        box(.13,.27,.49,.71,2);line([(.23,.37),(.35,.49),(.23,.61)])
        arrow(.52,.49,.88,.49);line([(.76,.72),(.85,.81),(.97,.64)])
    elif k=='compute':
        box(.08,.23,.47,.67,2);box(.18,.32,.36,.56,1)
        for y0 in [.29,.44,.59]:
            line([(.02,y0),(.08,y0)],1.1);line([(.47,y0),(.53,y0)],1.1)
        oval(.59,.27,.96,.64);line([(.775,.32),(.775,.46),(.88,.46)],1.3)
        line([(.51,.72),(.58,.79)],1.2);line([(.58,.72),(.51,.79)],1.2)
    elif k=='transfer':
        oval(.06,.18,.42,.54);line([(.24,.18),(.24,.54)],1);line([(.06,.36),(.42,.36)],1)
        arrow(.42,.50,.88,.50);oval(.78,.12,.96,.30);line([(.87,.31),(.87,.39)],1.2)
        box(.58,.65,.94,.87,2)
    elif k=='s3':
        oval(.15,.13,.85,.41);line([(.15,.27),(.26,.83),(.74,.83),(.85,.27)])
    elif k=='lambda':
        box(.14,.13,.86,.87,3);line([(.31,.31),(.44,.31),(.69,.72),(.77,.72)])
        line([(.44,.46),(.28,.73)])
    elif k=='cloudfront':
        oval(.16,.16,.84,.84);line([(.50,.16),(.50,.84)],1);line([(.16,.50),(.84,.50)],1);line([(.24,.30),(.76,.70)],1)
        for a,b in [(.5,.16),(.84,.5),(.5,.84),(.16,.5),(.5,.5)]:oval(a-.055,b-.055,a+.055,b+.055,PAPER)
serviceicons=['s3','lambda','cloudfront']
def lbl_center(d,l,s,x,y,maxw,size=16):
    ll=lines(d,l,s,maxw,size)
    assert len(ll)<=2,(l,s,maxw,ll)
    for n,k in enumerate(ll):tx(d,l,k,x,y+(n-(len(ll)-1)/2)*18,size,anchor='mm')
def base(l,w,h,title):
    im=Image.new('RGB',(w*S,h*S),PAPER);d=ImageDraw.Draw(im)
    rr(d,(.5,.5,w-.5,h-.5),9,PAPER,LINE)
    tx(d,l,title,12,15,18,INK,True)
    return im,d
def render(l,w,h,title,labels):
    im,d=base(l,w,h,title);wide=w==560
    services=['S3','Lambda (Event)','CloudFront']
    lanes=[labels[0:2], labels[2:4], labels[4:6]]
    for i,((c,f),service,labs,iks) in enumerate(zip(pal,services,lanes,icons)):
        x=10; top=32; gap=5 if wide else 7
        rh=(h-top-10-2*gap)/3
        y=top+i*(rh+gap)
        rr(d,(x,y,w-x,y+rh),8,f,c)
        if wide:
            icon(d,serviceicons[i],18,y+(rh-28)/2,28,c)
            tx(d,l,service,52,y+rh/2,16,c,True)
            # one same-color service lane branching to its distinct meters
            mid=193; ln(d,[(mid,y+rh*.24),(mid,y+rh*.76)],c,2);ln(d,[(mid,y+rh/2),(mid+12,y+rh/2)],c,2)
            slots=[(207,370),(378,548)]
            for (left,right),lab,ik in zip(slots,labs,iks):
                rr(d,(left,y+6,right,y+rh-6),6,'#FFFFFF',c)
                icon(d,ik,left+5,y+(rh-28)/2,28,c)
                lb=lines(d,l,lab,right-left-41,16)
                for j,ss in enumerate(lb):tx(d,l,ss,left+39,y+rh/2+(j-(len(lb)-1)/2)*18,16,INK)
        else:
            icon(d,serviceicons[i],15,y+5,20,c)
            tx(d,l,service,39,y+14,16,c,True)
            lft=18; right=w-18; mid=w/2
            ln(d,[(mid,y+26),(30,y+26)],c,1);ln(d,[(mid,y+26),(w-30,y+26)],c,1)
            for (a,b),lab,ik in zip([(lft,mid-3),(mid+3,right)],labs,iks):
                rr(d,(a,y+29,b,y+rh-4),5,'#FFFFFF',c)
                # one-line labels with icon left when fit; wrap onto two lines, not shrinking.
                avail=b-a-22
                lb=lines(d,l,lab,avail,16)
                if (tw(d,l,lab,16)<=b-a-5 and tw(d,l,lab,16)>avail) or any(tw(d,l,ss,16)>avail for ss in lb) or len(lb)>2:
                    # stack icon/label when long labels can't fit in a side-by-side cell
                    icon(d,ik,(a+b)/2-9,y+31,18,c)
                    lbl_center(d,l,lab,(a+b)/2,y+rh-18,b-a-4)
                else:
                    icon(d,ik,a+2,y+(29+rh-4)/2-9,18,c)
                    for j,ss in enumerate(lb):tx(d,l,ss,a+22,y+(29+rh-4)/2+(j-(len(lb)-1)/2)*18,16,INK)
    return im
