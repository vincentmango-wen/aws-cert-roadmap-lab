"""Render the three approved visual-first illustrations for issue #610."""
from pathlib import Path
import argparse, math, runpy
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parent
SRC=ROOT
P=runpy.run_path(str(SRC/'blog-497-pilot.py'))
S=runpy.run_path(str(SRC/'blog-diagram-style.py'))
FONT=P['font']
PAPER=P['PAPER']; INK=P['INK']; TEAL='#116C63'; BLUE='#234D78'; RED=S['SERVICE_STYLES']['STS'][0]
MINT='#E1F2EA'; SKY='#EAF2F9'; PINK='#F6E6E5'; WHITE='#FFFDF8'; AMBER='#8A5622'; SAND='#F9EBD4'; MUTED='#526875'
DIMS={240:320,288:292,560:220}
L={
'zh':dict(timeline='兩個獨立時鐘', signin='AWS Sign-In', sts='STS 憑證', expired='已到期', start='登入', issued='核發', paths='部署與請求流向', deploy='建置與部署', request='HTTPS 請求', zip='Maven ZIP', build='CodeBuild', ecr='ECR', pods='EKS Pods', client='測試端', alb='內部 ALB', checks='三個獨立驗收點', digest='映像摘要', ready='副本就緒', trace='回應與追蹤'),
'ja':dict(timeline='二つの独立した期限', signin='AWS Sign-In', sts='STS 認証情報', expired='期限切れ', start='サインイン', issued='発行', paths='デプロイと通信経路', deploy='ビルド・デプロイ', request='HTTPS リクエスト', zip='Maven ZIP', build='CodeBuild', ecr='ECR', pods='EKS Pods', client='端末', alb='内部 ALB', checks='独立した三つの確認点', digest='ダイジェスト', ready='準備状態', trace='応答・トレース'),
'en':dict(timeline='Two independent clocks', signin='AWS Sign-In', sts='STS credentials', expired='Expired', start='Sign in', issued='Issued', paths='Deploy vs. request', deploy='Build & deploy', request='HTTPS requests', zip='Maven ZIP', build='CodeBuild', ecr='ECR', pods='EKS Pods', client='Client', alb='Internal ALB', checks='Three independent checks', digest='Image digest', ready='Pod readiness', trace='Response & trace')}
class Canvas:
    def __init__(self,w,h,l):
        self.w=w; self.h=h;self.l=l;self.im=Image.new('RGB',(2*w,2*h),PAPER);self.d=ImageDraw.Draw(self.im)
    def xy(self,seq):return tuple(round(v*2) for v in seq)
    def rect(self,b,fill=WHITE,outline=INK,r=5,n=1.5):self.d.rounded_rectangle(self.xy(b),radius=round(r*2),fill=fill,outline=outline,width=round(n*2))
    def line(self,pts,c=INK,n=1.5):self.d.line([self.xy(t) for t in pts],fill=c,width=round(2*n),joint='curve')
    def dot(self,x,y,r,fill,outline=None):self.d.ellipse(self.xy((x-r,y-r,x+r,y+r)),fill=fill,outline=outline,width=3)
    def text(self,x,y,s,n=16,c=INK,b=False,anchor='mm',maxw=None):
        f=FONT(self.l,n*2,b)
        if maxw is not None:
            assert self.d.textlength(s,font=f)<=maxw*2,(self.l,self.w,s,n,maxw,self.d.textlength(s,font=f)/2)
        box=self.d.textbbox(self.xy((x,y)),s,font=f,anchor=anchor)
        assert box[0]>=0 and box[1]>=0 and box[2]<=self.im.width and box[3]<=self.im.height,(s,box,self.im.size)
        self.d.text(self.xy((x,y)),s,font=f,fill=c,anchor=anchor)
    def arrow(self,a,b,c=INK,n=2):
        self.line([a,b],c,n);x,y=b;t=math.atan2(y-a[1],x-a[0]);self.line([(x-5*math.cos(t+.55),y-5*math.sin(t+.55)),b,(x-5*math.cos(t-.55),y-5*math.sin(t-.55))],c,n)
    def dash(self,a,b,c=MUTED):
        x,y=a;u,v=b;length=math.hypot(u-x,v-y)
        for q in range(0,int(length),10):
            r=min(length,q+5);self.line([(x+(u-x)*q/length,y+(v-y)*q/length),(x+(u-x)*r/length,y+(v-y)*r/length)],c,1.4)
    def check(self,x,y,c=TEAL):self.line([(x-5,y),(x-1,y+4),(x+7,y-5)],c,2)
    def cross(self,x,y,c=RED):self.line([(x-4,y-4),(x+4,y+4)],c,2);self.line([(x-4,y+4),(x+4,y-4)],c,2)
    def title(self,s):self.text(self.w/2,20,s,18 if self.w==560 else 16,b=True,maxw=self.w-18)
    def icon(self,k,x,y,s=42,c=TEAL):
        # Local coordinates, shared palette. Distinct silhouettes for artefact, compute, registry, pods and network.
        z=s/44
        def q(a,b):return x+a*z,y+b*z
        def ll(p,cl=c,n=1.6):self.line([q(*v) for v in p],cl,n)
        def rr(a,b,d,e,fill=WHITE,r=3):self.rect((*q(a,b),*q(d,e)),fill,c,r,1.6)
        def dd(a,b,r,fill=c):self.dot(*q(a,b),r*z,fill)
        if k=='zip':
            rr(-16,-19,16,19,SAND);ll([(7,-19),(16,-10),(7,-10),(7,-19)])
            for i in range(-12,13,4):ll([(-6,i),(-1,i)],AMBER)
            rr(-8,10,1,16,WHITE)
        elif k=='build':
            rr(-17,-17,17,17,MINT);rr(-10,-10,10,10,WHITE)
            for u in (-9,0,9):ll([(u,-21),(u,-17)]);ll([(u,17),(u,21)]);ll([(-21,u),(-17,u)]);ll([(17,u),(21,u)])
            ll([(-6,-3),(-1,2),(-6,7)]);ll([(2,7),(7,7)])
        elif k=='registry':
            rr(-19,-17,19,18,MINT)
            for i in (-10,1,12):
                ll([(-13,i),(13,i)]);rr(-9,i-6,9,i-1,WHITE,1)
        elif k=='pods':
            for u,v in ((0,-9),(-12,10),(12,10)):
                pts=[q(u-9,v),q(u-5,v-7),q(u+5,v-7),q(u+9,v),q(u+5,v+7),q(u-5,v+7)]
                self.d.polygon([self.xy(p) for p in pts],fill=SKY,outline=c,width=3)
                dd(u,v,2.3)
        elif k=='client':
            rr(-18,-15,18,9,SKY);ll([(-8,15),(8,15)]);ll([(0,9),(0,15)])
        elif k=='alb':
            dd(-16,0,4);dd(13,-11,4);dd(13,11,4);rr(-5,-7,5,7,SKY,2);ll([(-12,0),(-5,0)]);ll([(5,0),(9,0),(9,-11),(9,-11)]);ll([(9,0),(9,11)])
        elif k=='digest':
            rr(-23,-14,-1,13,SAND);ll([(-20,-7),(-4,-7)],AMBER);ll([(-12,-13),(-12,-7)],AMBER)
            # Compare artifact to digest fingerprint
            self.arrow(q(2,0),q(12,0),c,1.5)
            rr(14,-14,32,13,WHITE);ll([(17,-6),(29,-6)]);ll([(17,0),(29,0)]);ll([(21,-10),(19,5)]);ll([(27,-10),(25,5)])
            self.check(*q(25,18))
        elif k=='ready':
            for u,v in ((-19,-8),(5,-8),(-7,13)):
                rr(u-9,v-8,u+9,v+8,MINT,3);self.check(*q(u,v))
        elif k=='response':
            rr(-28,-15,-1,16,SKY)
            self.text(*q(-14,-2),'200',11,c,True)
            self.text(*q(-14,9),'v2',9,c,True)
            # Separate trace graph, no causal arrow from 200
            for a,b in [((8,-1),(19,-10)),((19,-10),(32,-2)),((19,-10),(27,12))]:ll([a,b],c)
            for u,v in [(8,-1),(19,-10),(32,-2),(27,12)]:dd(u,v,3)
            self.check(*q(19,20),TEAL)

def timeline(w,h,l):
    C=Canvas(w,h,l);t=L[l];C.title(t['timeline']);wide=w==560
    # Common origin and distinct end markers; axis break makes non-proportional scale explicit.
    x0=92 if wide else 25;xe=w-26;xs=round(x0+(xe-x0)*.34);xb=round(x0+(xe-x0)*.66)
    ya,yb=(83,155) if wide else (100,h-94)
    C.dash((x0,ya-13),(x0,yb+13));C.text(x0,ya-31,t['signin'],16,TEAL,True,'lm',w-x0-10)
    C.text(x0,yb-31,t['sts'],16,RED,True,'lm',w-x0-10)
    C.line([(x0,ya),(xb-8,ya)],TEAL,4);C.line([(xb+8,ya),(xe,ya)],TEAL,4)
    C.line([(xb-5,ya+7),(xb,ya-7)],TEAL,2);C.line([(xb+1,ya+7),(xb+6,ya-7)],TEAL,2)
    C.line([(x0,yb),(xs,yb)],RED,4);C.dash((xs+7,yb),(xe,yb),RED)
    C.dot(x0,ya,5,TEAL);C.dot(x0,yb,5,RED)
    for x in [round(x0+(xs-x0)/2),xs]:C.line([(x,ya-6),(x,ya+6)],TEAL,1.5)
    C.rect((xe-5,ya-7,xe+5,ya+7),PAPER,TEAL,1,2)
    C.rect((xs-5,yb-7,xs+5,yb+7),PAPER,RED,1,2);C.cross(xs,yb)
    # faded post-expiry segment; not shared refresh.
    C.text(xs+8,yb+25,t['expired'],15,RED,True,'lm',w-xs-10)
    return C.im
def paths(w,h,l):
    C=Canvas(w,h,l);t=L[l];C.title(t['paths']);wide=w==560
    def node(k,cx,cy,key,clr,sz=44,label=None):
        C.icon(k,cx,cy,sz,clr)
        C.text(cx,cy+sz*.62,label or t[key],15 if w<560 else 16,INK,True,'mt', (w/3-6) if key in ('client','alb') else (w/2-10 if not wide else 128))
    if wide:
        C.text(18,47,t['deploy'],15,TEAL,True,'lm');C.text(18,139,t['request'],15,BLUE,True,'lm')
        a=[102,220,338,467]; y=81
        for x,k in zip(a,['zip','build','registry','pods']):node(k,x,y,{'registry':'ecr'}.get(k,k),TEAL,46)
        for x1,x2 in zip(a,a[1:]):C.arrow((x1+27,y),(x2-27,y),TEAL)
        C.line([(17,128),(w-17,128)],'#D7D0BF',1)
        b=[102,285,467];y=168
        # Pods represent same target group in both lanes; lanes do not connect.
        for x,k in zip(b,['client','alb','pods']):node(k,x,y,k,BLUE,44)
        for x1,x2 in zip(b,b[1:]):C.arrow((x1+28,y),(x2-28,y),BLUE)
    else:
        C.text(12,46,t['deploy'],15,TEAL,True,'lm')
        x1=w*.25;x2=w*.75; y1=79;y2=149 if w==240 else 138;sz=39
        node('zip',x1,y1,'zip',TEAL,sz);node('build',x2,y1,'build',TEAL,sz)
        node('registry',x2,y2,'ecr',TEAL,sz);node('pods',x1,y2,'pods',TEAL,sz)
        C.arrow((x1+25,y1),(x2-25,y1),TEAL)
        r=x2+47
        C.line([(x2+23,y1),(r,y1),(r,y2)],TEAL,1.7)
        C.arrow((r,y2),(x2+23,y2),TEAL,1.7)
        C.arrow((x2-25,y2),(x1+25,y2),TEAL)
        sep=199 if w==240 else 187;C.line([(12,sep),(w-12,sep)],'#D7D0BF',1)
        C.text(12,sep+17,t['request'],15,BLUE,True,'lm')
        y=sep+(57 if w==240 else 47);b=[w*.15,w*.50,w*.85]
        for x,k in zip(b,['client','alb','pods']):
            C.icon(k,x,y,36,BLUE)
            if k=='alb':
                s={'en':('Internal','ALB'),'ja':('内部','ALB'),'zh':('內部','ALB')}[l]
                for j,z in enumerate(s):C.text(x,y+25+j*16,z,15,INK,True,'mt',w/3)
            elif k=='pods':
                C.text(x,y+25,'EKS',15,INK,True,'mt',w/3);C.text(x,y+41,'Pods',15,INK,True,'mt',w/3)
            else:C.text(x,y+25,t[k],15,INK,True,'mt',w/3)
        for x3,x4 in zip(b,b[1:]):C.arrow((x3+21,y),(x4-22,y),BLUE)
    return C.im
def checks(w,h,l):
    C=Canvas(w,h,l);t=L[l];C.title(t['checks']);wide=w==560
    parts=[('digest','digest',AMBER,SAND),('ready','ready',TEAL,MINT),('response','trace',BLUE,SKY)]
    if wide:
        for j,(k,key,c,fill) in enumerate(parts):
            x=w*(j+.5)/3
            C.dot(x,111,52,fill)
            C.icon(k,x,108,66,c)
            C.text(x,181,t[key],16,INK,True,maxw=w/3-12)
            if j<2:C.line([(w*(j+1)/3,63),(w*(j+1)/3,192)],'#D7D0BF',1)
    else:
        start=47;pitch=(h-start-8)/3
        for j,(k,key,c,fill) in enumerate(parts):
            y=start+pitch*(j+.5)
            C.dot(49,y,35,fill)
            C.icon(k,47,y,43,c)
            # two-line label only when needed, no card or sequencing symbols.
            words={'en':{'trace':('Response','& trace')},'ja':{},'zh':{}}[l]
            lines=words.get(key,(t[key],))
            for q,s in enumerate(lines):C.text(96,y+(q-(len(lines)-1)/2)*18,s,16,INK,True,'lm',w-102)
            if j<2:C.line([(14,y+pitch/2),(w-14,y+pitch/2)],'#D7D0BF',1)
    return C.im
renderers={'timeline':timeline,'paths':paths,'checks':checks}
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, help='Render all variants into a separate directory')
    args = parser.parse_args()
    slugs = {'timeline': 'aws-login-sign-in-duration-vs-sts-session',
             'paths': 'elastic-beanstalk-cluster-mode-java',
             'checks': 'elastic-beanstalk-cluster-mode-java'}
    for kind, fn in renderers.items():
        output = args.output or ROOT.parents[1]/'frontend/public/images/blog'/slugs[kind]
        output.mkdir(parents=True, exist_ok=True)
        for locale in L:
            for width, height in DIMS.items():
                im = fn(width, height, locale)
                target = output/f'{kind}.{locale}-{width}.jpg'
                limit = (65 if width == 560 else 50)*1024
                for quality in range(79,54,-2):
                    im.save(target, quality=quality, optimize=True, progressive=True, subsampling=0)
                    if target.stat().st_size <= limit:
                        break
                assert target.stat().st_size <= limit, target

if __name__ == '__main__':
    main()
