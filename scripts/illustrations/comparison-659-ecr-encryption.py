"""Generate the three-locale, owner-approved #659 key-control diagram.
Pillow and Noto Sans CJK; only nine responsive JPEGs are written."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

PAPER = '#FFFAF0'
INK = '#1B2E39'
COLORS = ('#317A70', '#3C6C97', '#A05D36')
FILLS = ('#e7f4e8', '#e6f0fa', '#f6e7d6')
LABELS = {
    'zh': ('ECR 靜態加密', 'S3 管理', 'AWS 管理', '客戶管理'),
    'ja': ('ECR 保管時の暗号化', 'S3 管理', 'AWS 管理', 'カスタマー管理'),
    'en': ('ECR encryption at rest', 'S3 managed', 'AWS managed', 'Customer managed'),
}
MODES = ('AES256', 'KMS · aws/ecr', 'KMS · CMK')
SIZES = ((240, 320), (288, 292), (560, 220))
FONTS = Path('/usr/share/fonts/opentype/noto')

def font(size, lang, bold=False):
    return ImageFont.truetype(str(FONTS / ('NotoSansCJK-' + ('Bold' if bold else 'Regular') + '.ttc')), size * 2, index=3 if lang == 'zh' else 0)

def panel(w, h, lang):
    im = Image.new('RGB', (w * 2, h * 2), PAPER)
    d = ImageDraw.Draw(im)

    def pts(p):
        return [(round(x * 2), round(y * 2)) for x, y in p]

    def box(p):
        return tuple(round(v * 2) for v in p)

    def rect(x, y, x2, y2, fill, outline=None, width=1, r=8):
        d.rounded_rectangle(box((x, y, x2, y2)), radius=round(r * 2), fill=fill, outline=outline, width=width * 2)

    def line(p, fill, width=2):
        d.line(pts(p), fill=fill, width=width * 2)

    def ellipse(x, y, x2, y2, fill=None, outline=None, width=1):
        d.ellipse(box((x, y, x2, y2)), fill=fill, outline=outline, width=width * 2)

    def txt(x, y, s, sz=16, b=False, c=INK, anchor='lm'):
        f = font(sz, lang, b)
        px, py = round(x * 2), round(y * 2)
        bounds = d.textbbox((px, py), s, font=f, anchor=anchor)
        assert 0 <= bounds[0] <= bounds[2] <= w * 2 and 0 <= bounds[1] <= bounds[3] <= h * 2, (lang, w, s, bounds)
        d.text((px, py), s, font=f, fill=c, anchor=anchor)

    # Distinguish key ownership with shape as well as color.
    def owner(x, y, i, s=1):
        c = COLORS[i]
        if i == 0:
            rect(x, y-14*s, x+34*s, y+14*s, 'white', c, 1, 5*s)
            ellipse(x, y-20*s, x+34*s, y-10*s, 'white', c)
            line([(x, y+4*s), (x+34*s, y+4*s)], c, 1)
        elif i == 1:
            d.polygon(pts([(x+17*s,y-20*s),(x+33*s,y-12*s),(x+31*s,y+9*s),(x+17*s,y+18*s),(x+3*s,y+9*s),(x+1*s,y-12*s)]),fill='white',outline=c,width=2)
        else:
            rect(x,y-18*s,x+34*s,y+17*s,'white',c,1,5*s)
            ellipse(x+12*s,y-14*s,x+22*s,y-4*s,outline=c,width=1)
        ellipse(x+4*s,y,x+14*s,y+10*s,outline=c,width=1)
        line([(x+14*s,y+5*s),(x+30*s,y+5*s),(x+30*s,y+9*s)],c,1)
        line([(x+24*s,y+5*s),(x+24*s,y+9*s)],c,1)

    def repo(x, y, c, s=1):
        rect(x,y,x+45*s,y+40*s,'white',c,1,5*s)
        for yy in (8,17,26):
            rect(x+8*s,y+yy*s,x+37*s,y+(yy+4)*s,c,None,1,2*s)
        rect(x+31*s,y+26*s,x+49*s,y+44*s,PAPER,c,1,3*s)
        d.arc(box((x+34*s,y+20*s,x+46*s,y+34*s)),180,360,fill=c,width=2)

    def arrow(x,y,x2,c):
        line([(x,y),(x2,y)],c,1)
        line([(x2-5,y-4),(x2,y),(x2-5,y+4)],c,1)

    title, *ls = LABELS[lang]
    txt(w/2,22,title,18,True,anchor='mm')
    if w == 560:
        for i in range(3):
            x=12+i*181
            rect(x,48,x+174,199,FILLS[i],COLORS[i],1)
            owner(x+20,82,i)
            arrow(x+57,83,x+110,COLORS[i])
            repo(x+112,63,COLORS[i])
            txt(x+87,138,MODES[i],16,True,anchor='mm')
            txt(x+87,165,ls[i],16,anchor='mm')
    else:
        rowh=(h-49)/3
        for i in range(3):
            y=41+i*rowh
            rect(8,y,w-8,y+rowh-5,FILLS[i],COLORS[i],1)
            txt(18,y+12,MODES[i],16,True)
            txt(18,y+31,ls[i],16)
            gy=y+rowh-22
            owner(18,gy,i,.59)
            arrow(42,gy,w-49,COLORS[i])
            repo(w-44,gy-13,COLORS[i],.59)
    return im

def main():
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=root / 'frontend/public/images/comparisons/ecr-encryption-aes256-vs-kms')
    out = parser.parse_args().output
    out.mkdir(parents=True, exist_ok=True)
    for locale in LABELS:
        for w, h in SIZES:
            target = out / f'key-control.{locale}-{w}.jpg'
            limit = (65 if w == 560 else 50) * 1024
            im = panel(w, h, locale)
            for quality in range(79, 54, -2):
                im.save(target, quality=quality, subsampling=0, optimize=True, progressive=True)
                if target.stat().st_size <= limit:
                    break
            assert target.stat().st_size <= limit, (target.name, target.stat().st_size, limit)
            print(target.name, im.size, target.stat().st_size)

if __name__ == '__main__':
    main()
