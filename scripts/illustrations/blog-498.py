"""Render the content-specific diagrams for #498 with the shared editorial palette."""
import argparse
import json
from math import atan2, cos, sin
from pathlib import Path
import runpy

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PILOT = runpy.run_path(str(HERE / "blog-497-pilot.py"))
font, wraps = PILOT["font"], PILOT["wraps"]
INK, PAPER, WHITE = (PILOT[k] for k in ("INK", "PAPER", "WHITE"))
BLUE, TEAL, RED, GOLD = "#315E82", "#28685B", "#914E4A", "#805A21"
PALE = {BLUE: "#E8F0F5", TEAL: "#E6F0E8", RED: "#F6E7E6", GOLD: "#F8ECD4"}
BORDER = "#E5CDA9"
DIMS = {240: (320, 50), 288: (292, 50), 560: (220, 65)}
SHARED = runpy.run_path(str(HERE / "blog-diagram-style.py"))
SERVICES = SHARED["SERVICE_STYLES"]
draw_icon = SHARED["drawicon"]
render_billing_units = runpy.run_path(str(HERE / "blog-603-billing-units.py"))["render"]


class Canvas:
    def __init__(self, width, height, locale, title):
        self.m = width < 560
        self.locale = locale
        self.image = Image.new("RGB", (width * 2, height * 2), PAPER)
        self.d = ImageDraw.Draw(self.image)
        self.rect(1, 1, width - 2, height - 2, PAPER, BORDER, 11)
        title_size = 22 if not self.m else 20
        tf = font(locale, title_size * 2, True)
        parts = wraps(self.d, title, tf, (width - 28) * 2, locale)
        assert len(parts) <= 2, (locale, title, parts)
        for i, part in enumerate(parts):
            self.d.text(self.p(14, 12 + i * 25), part, font=tf, fill=INK)
        self.left = 14
        self.top = 46 + (len(parts) - 1) * 25
        self.w = width - 28
        self.h = height - self.top - 14

    @staticmethod
    def p(*values):
        return tuple(round(x * 2) for x in values)

    def rect(self, x, y, w, h, fill=WHITE, edge=BORDER, r=8):
        self.d.rounded_rectangle(self.p(x, y, x + w, y + h), radius=r * 2,
                                 fill=fill, outline=edge, width=2)

    def trace(self, points, color=INK, weight=2):
        self.d.line([self.p(*point) for point in points], color, weight * 2, joint="curve")

    def dot(self, x, y, r, fill):
        self.d.ellipse(self.p(x - r, y - r, x + r, y + r), fill=fill)

    def point(self, x, y):
        return self.left + x * self.w, self.top + y * self.h

    def line(self, points, color=INK, weight=2):
        self.trace([self.point(*p) for p in points], color, weight)

    def arrow(self, points, color=INK):
        pts = [self.point(*p) for p in points]
        self.trace(pts, color)
        x, y = pts[-1]
        a, b = pts[-2]
        t = atan2(y - b, x - a)
        self.trace([(x - 7*cos(t+.45), y - 7*sin(t+.45)), (x,y),
                    (x - 7*cos(t-.45), y - 7*sin(t-.45))], color)

    def text(self, x, y, s, width, size=15, color=INK, bold=False, max_lines=2):
        f = font(self.locale, size * 2, bold)
        lines = wraps(self.d, s, f, width * 2, self.locale)
        if len(lines) > max_lines:
            raise ValueError((self.locale, s, width, lines))
        for i, line in enumerate(lines):
            self.d.text(self.p(x, y + (i-(len(lines)-1)/2)*(size+3)), line, font=f,
                        fill=color, anchor="mm")

    def label(self, x, y, s, width=.38, size=15, color=INK, bold=False, max_lines=2):
        self.text(*self.point(x,y), s, self.w * width, size, color, bold, max_lines)

    def block(self, x, y, w, h, color=BLUE, fill=None):
        left, top = self.point(x,y)
        self.rect(left, top, self.w*w, self.h*h, fill or PALE[color], color)

    def node(self, x, y, w, h, name, color=BLUE, size=15, max_lines=2):
        self.block(x,y,w,h,color)
        self.label(x+w/2,y+h/2,name,w-.022,size,color,True,max_lines)

    def service(self, x, y, w, h, name, size=14, show_icon=True):
        color, fill, symbol = SERVICES[name]
        self.block(x,y,w,h,color,fill)
        if not show_icon:
            self.label(x+w/2,y+h/2,name,w-.022,size,color,True)
            return
        u,v=self.point(x+w/2,y+h*.27)
        draw_icon(self.d, *self.p(u-12,v-12), 48, symbol, color)
        self.label(x+w/2,y+h*.73,name,w-.022,size,color,True)



def study(c,a):
    for i,t in enumerate(a):
        if c.m:
            x,y,w,h=.04+i*.12,.04+i*.30,.69,.23
        else:
            x,y,w,h=.02+i*.33,.49-i*.18,.29,.36
        c.node(x,y,w,h,t,[BLUE,TEAL,GOLD][i],15)
        if i<2:
            if c.m: c.arrow([(x+w*.78,y+h),(x+w*.78,y+.29)],BLUE)
            else: c.arrow([(x+w,y+.18),(x+.31,y+.18),(x+.31,y),(x+.33,y)],BLUE)


def practice(c,a):
    coords = [(.03,.05),(.47,.35),(.03,.68)] if c.m else [(.05,.18),(.58,.18),(.31,.66)]
    w,h=(.48,.19) if c.m else (.37,.24)
    centers=[(x+w/2,y+h/2) for x,y in coords]
    p,q,r=centers
    if c.m:
        c.arrow([(p[0],p[1]+.10),(p[0],q[1]),(q[0]-.25,q[1])],TEAL)
        c.arrow([(q[0],q[1]+.10),(q[0],r[1]),(r[0]+.24,r[1])],TEAL)
        c.arrow([(.03,r[1]),(.005,r[1]),(.005,p[1]),(.03,p[1])],BLUE)
    else:
        c.arrow([(p[0]+w/2,p[1]),(q[0]-w/2,p[1])],TEAL)
        c.arrow([(q[0],q[1]+h/2),(q[0],r[1]),(r[0]+w/2,r[1])],TEAL)
        c.arrow([(r[0]-w/2,r[1]),(p[0],r[1]),(p[0],p[1]+h/2)],BLUE)
    for i,(x,y) in enumerate(coords):
        c.node(x,y,w,h,a[i],[BLUE,TEAL,GOLD][i],14)


def checklist(c,a):
    for i,t in enumerate(a):
        y=.05+i*.30
        c.block(.03,y,.94,.23,[BLUE,TEAL,GOLD][i],WHITE)
        x,yy=c.point(.13,y+.115)
        c.dot(x,yy,12,[BLUE,TEAL,GOLD][i])
        c.trace([(x-5,yy),(x-1,yy+4),(x+6,yy-4)],"white")
        c.label(.55,y+.115,t,.69,16,bold=True)


def portfolio(c,a):
    if c.m:
        c.node(.23,.02,.54,.13,a[0],BLUE)
        c.label(.23,.244,a[1],.44,14,TEAL,True)
        c.label(.75,.244,a[2],.44,14,RED,True)
        c.line([(.5,.15),(.5,.177),(.23,.177),(.23,.196)],TEAL)
        c.line([(.5,.177),(.75,.177),(.75,.196)],RED)
        for x,seq,col in [(.012,("CloudFront","S3"),TEAL),(.52,("API Gateway","Lambda","DynamoDB"),RED)]:
            for i,n in enumerate(seq):
                y=.29+i*.24
                c.service(x,y,.46,.18,n,13)
                if i+1<len(seq): c.arrow([(x+.23,y+.18),(x+.23,y+.24)],col)
    else:
        c.node(.01,.35,.17,.23,a[0],BLUE)
        for y,col,ls,title in [(.06,TEAL,("CloudFront","S3"),a[1]),(.57,RED,("API Gateway","Lambda","DynamoDB"),a[2])]:
            c.label(.19,y+.09,title,.19,13,col,True)
            c.arrow([(.19,.46),(.28,.46),(.28,y+.20),(.34,y+.20)],col)
            for i,n in enumerate(ls):
                x=.34+i*.225
                c.service(x,y,.205,.39,n)
                if i+1<len(ls): c.arrow([(x+.205,y+.20),(x+.225,y+.20)],col)


def region(c,a):
    if c.m:
        c.block(.023,.024,.954,.52,BLUE)
        c.label(.50,.12,a[0],.8,18,BLUE,True)
        for x,n in [(.10,"AZ A"),(.53,"AZ B")]:
            c.node(x,.22,.37,.23,n,BLUE)
        c.node(.08,.73,.42,.17,a[1],TEAL,14)
        c.node(.65,.73,.28,.17,a[2],BLUE,14)
        c.arrow([(.65,.815),(.50,.815)],TEAL)
    else:
        c.block(.03,.07,.49,.79,BLUE)
        c.label(.275,.22,a[0],.40,20,BLUE,True)
        for x,n in [(.07,"AZ A"),(.295,"AZ B")]:
            c.node(x,.36,.185,.34,n,BLUE,18)
        c.node(.58,.34,.19,.28,a[1],TEAL,14)
        c.node(.86,.34,.12,.28,a[2],BLUE,13)
        c.arrow([(.86,.48),(.77,.48)],TEAL)


def cache(c,a):
    if c.m:
        c.node(.15,.01,.70,.16,a[0],BLUE)
        c.arrow([(.50,.17),(.50,.25)],BLUE)
        c.node(.10,.25,.80,.22,a[1],BLUE)
        c.arrow([(.23,.47),(.23,.65)],TEAL)
        c.arrow([(.74,.47),(.74,.65)],GOLD)
        c.node(.02,.65,.44,.22,a[3],TEAL,14)
        c.node(.54,.65,.44,.22,a[4],GOLD,14)
        c.label(.76,.94,a[2],.42,14,GOLD,True)
    else:
        c.node(.02,.30,.14,.31,a[0],BLUE)
        c.arrow([(.16,.45),(.24,.45)],BLUE)
        c.node(.24,.29,.25,.33,a[1],BLUE)
        c.arrow([(.49,.42),(.58,.42),(.58,.23),(.66,.23)],TEAL)
        c.arrow([(.49,.50),(.58,.50),(.58,.71),(.66,.71)],GOLD)
        c.node(.66,.10,.16,.26,a[3],TEAL,14)
        c.node(.66,.58,.16,.26,a[4],GOLD,14)
        c.arrow([(.82,.71),(.85,.71)],GOLD)
        c.node(.85,.58,.14,.26,a[2],GOLD,14)


def idle(c,a):
    c.block(.02,.06,.43,.30,BLUE)
    c.block(.47,.06,.51,.30,GOLD)
    c.label(.235,.21,a[0],.40,16,BLUE,True)
    c.label(.725,.21,a[1],.45,16,GOLD,True)
    c.arrow([(.02,.51),(.98,.51)],INK)
    for q in (.04,.45,.92):
        c.dot(*c.point(q,.51),5,INK)
    c.line([(.04,.58),(.04,.66),(.92,.66),(.92,.58)],RED)
    c.label(.48,.77,a[3],.91,14,RED,True)
    c.label(.50,.91,a[2],.90,15)


def identity(c,a):
    if c.m:
        gx,gy,gw,gh=.03,.02,.94,.48
        ax,ay,aw,ah=.08,.64,.84,.27
    else:
        gx,gy,gw,gh=.025,.15,.49,.69
        ax,ay,aw,ah=.59,.22,.38,.55
    c.block(gx,gy,gw,gh,BLUE)
    c.label(gx+gw/2,gy+gh*.25,a[0],gw-.05,17,BLUE,True)
    for x,t in [(gx+gw*.06,a[1]),(gx+gw*.52,a[2])]:
        c.node(x,gy+gh*.48,gw*.42,gh*.39,t,BLUE,14)
    c.block(ax,ay,aw,ah,TEAL)
    c.label(ax+aw/2,ay+ah*.33,a[3],aw-.04,15,TEAL,True)
    c.label(ax+aw/2,ay+ah*.70,a[4],aw-.04,14)


def permissions(c,a):
    if c.m:
        c.service(.27,.00,.46,.13,"Lambda",14,False)
        c.arrow([(.50,.13),(.50,.21)],BLUE)
        c.node(.18,.21,.64,.16,a[0],RED)
        c.arrow([(.50,.37),(.50,.49),(.23,.49),(.23,.56)],TEAL)
        c.arrow([(.50,.49),(.75,.49),(.75,.56)],RED)
        c.node(.01,.56,.46,.17,a[1],TEAL,13)
        c.node(.51,.56,.48,.17,a[3],RED,13)
        c.label(.24,.81,a[2],.45,14,TEAL,True)
    else:
        c.service(.02,.30,.16,.29,"Lambda",14,False)
        c.arrow([(.18,.44),(.24,.44)],BLUE)
        c.node(.24,.28,.26,.33,a[0],RED)
        c.arrow([(.50,.45),(.56,.45),(.56,.25),(.64,.25)],TEAL)
        c.arrow([(.56,.45),(.56,.73),(.64,.73)],RED)
        c.block(.64,.08,.34,.35,TEAL)
        c.label(.81,.195,a[1],.31,15,TEAL,True)
        c.label(.81,.32,a[2],.32,14,TEAL)
        c.node(.64,.57,.34,.32,a[3],RED,15)


def metrics(c,a):
    for i,t in enumerate(a[:3]):
        x,y,w,h=(.02,.025+i*.324,.96,.285) if c.m else (.015+i*.33,.14,.31,.72)
        color=[RED,BLUE,GOLD][i]
        c.block(x,y,w,h,color,WHITE)
        if c.m: tx,ty=x+w*.66,y+h*.34; lx,ly=x+w*.66,y+h*.70; cx=x+w*.20; cy=y+h*.51
        else: tx,ty=x+w*.5,y+h*.20; lx,ly=x+w*.5,y+h*.82; cx=x+w*.50; cy=y+h*.52
        c.label(tx,ty,t,w*(.60 if c.m else .92),15,color,True)
        c.label(lx,ly,a[i+3],w*(.60 if c.m else .92),13)
        px,py=c.point(cx,cy)
        if i==0:
            c.trace([(px-21,py+8),(px-10,py+3),(px-2,py+5),(px+8,py-10),(px+20,py-6)],color,3)
        elif i==1:
            for j in range(3): c.trace([(px-17,py-8+j*8),(px+16-j*4,py-8+j*8)],color)
        else:
            c.dot(px,py,13,color)
            c.text(px,py,"!",17,15,"white",True)


def observability(c,a):
    for i,(t,n) in enumerate(zip(a,("CloudWatch","CloudTrail","AWS Config"))):
        y=.02+i*.325
        c.label(.275,y+.13,t,.50,14)
        c.arrow([(.56,y+.135),(.62,y+.135)],SERVICES[n][0])
        c.service(.65,y,.34,.27,n,12 if c.m else 14)


def budget(c,a):
    c.label(.23,.07,a[0],.44,14,TEAL,True)
    c.arrow([(.08,.70),(.98,.70)],INK)
    c.line([(.08,.70),(.08,.15)],INK)
    for i in range(15):
        x=.09+i*.057
        c.line([(x,.42),(x+.026,.42)],GOLD,1)
    c.line([(.09,.65),(.20,.62),(.35,.53),(.47,.52),(.57,.42),(.70,.36),(.81,.25),(.95,.23)],TEAL,3)
    c.dot(*c.point(.57,.42),5,RED)
    c.label(.73,.52,a[1],.45,14,GOLD,True)
    c.label(.86,.77,a[2],.17,13)
    c.node(.03,.81,.94,.18,a[3],GOLD,14)


def investigate(c,a):
    sizes=[(.98,.04,.24),(.81,.36,.24),(.64,.68,.25)] if c.m else [(.98,.04,.22),(.76,.36,.22),(.54,.68,.22)]
    for i,(w,y,h) in enumerate(sizes):
        if i: c.arrow([(.50,y-.08),(.50,y)],GOLD)
        c.node((1-w)/2,y,w,h,a[i],[GOLD,BLUE,TEAL][i],15)


FORMATS = {
    "study-path":study, "practice-loop":practice, "free-tier-check":checklist,
    "portfolio-flow":portfolio, "region-az-edge":region, "cloudfront-delivery":cache,
    "idle-cost-check":idle, "identity-types":identity,
    "narrow-permissions":permissions, "metrics-logs-alarms":metrics,
    "observability-boundaries":observability, "budget-thresholds":budget,
    "alert-to-investigation":investigate,
}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=HERE.parents[1]/"frontend/public/images/blog")
    args=parser.parse_args()
    content=json.loads((HERE/"blog-498-design.json").read_text())
    for post in content:
        folder=args.output/post["slug"]
        folder.mkdir(parents=True,exist_ok=True)
        total=0
        for fig in post["figures"]:
            for locale, t in fig["locales"].items():
                for width,(height,kib) in DIMS.items():
                    if fig["key"] == "billing-units":
                        image = render_billing_units(locale,width,height,t["title"],t["labels"])
                    else:
                        c=Canvas(width,height,locale,t["title"])
                        FORMATS[fig["key"]](c,t["labels"])
                        image = c.image
                    output=folder/f'{fig["key"]}.{locale}-{width}.jpg'
                    # The dense service lanes need 4:2:2 chroma for the same byte ceiling.
                    # Keep the original encoding of every other figure unchanged.
                    subsampling = 1 if fig["key"] == "billing-units" else 0
                    for q in range(79,68,-1):
                        image.save(output,format="JPEG",quality=q,subsampling=subsampling,optimize=True,progressive=True)
                        if output.stat().st_size <= kib*1024:
                            break
                    else:
                        raise ValueError(f"{output} is over {kib} KiB")
                    total += output.stat().st_size
        if total > int(.97*1024**2):
            raise ValueError(f"{post['slug']} is over the article limit: {total}")
        print(f"{post['id']}: {total} bytes")


if __name__=="__main__":
    main()
