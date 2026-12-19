"""Render the approved parallel-clock figure for issue #528."""
import argparse
import runpy
from PIL import Image, ImageDraw
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SLUG = 'aws-login-sign-in-duration-vs-sts-session'
PILOT = runpy.run_path(str(HERE / 'blog-497-pilot.py'))
SHARED = runpy.run_path(str(HERE / 'blog-diagram-style.py'))
bg=PILOT['PAPER']; ink=PILOT['INK']; muted='#3B5863'; teal='#116C63'
red, sts_fill, _ = SHARED['SERVICE_STYLES']['STS']
pale=['#E1F2EA', sts_fill]
rows={
'zh':('登入與憑證，各有到期時間','情境示意・時間軸不按比例','登入有效時可更新憑證','開始登入','24 小時（示例）','這組已核發的憑證不會續期','取得憑證','15 分鐘（示例）','登入仍有效，不代表 STS 憑證還能用。'),
'ja':('二つの異なる有効期限','模式図・時間軸は縮尺なし','サインイン中は認証情報を更新可','サインイン','24時間（例）','発行済み認証情報は更新不可','認証情報を取得','15分（例）','サインインが有効でも、STS 認証情報は失効します。'),
'en':('Two expiry times','Illustrative example · not to scale','Sign-in can refresh credentials','Sign in','24 h (example)','This set does not renew','Issued','15 min (example)','A valid sign-in does not extend these STS credentials.')}
sizes={'240':(480,640),'288':(576,584),'560':(1120,440)}
face = PILOT['font']

def draw(l,w,h):
    q=rows[l]; wide=w>800; im=Image.new('RGB',(w,h),bg); d=ImageDraw.Draw(im)
    def tx(x,y,s,n=30,b=False,c=ink,end=None):
        f=face(l,n,b)
        assert end is None or d.textlength(s,font=f)<=end-x,(l,w,s,d.textlength(s,font=f),end-x)
        d.text((x,y),s,font=f,fill=c,anchor='lt')
    p=26 if not wide else 34
    tx(p,22,q[0],32 if not wide else 43,True,end=w-p)
    tx(p,71 if not wide else 84,q[1],25 if not wide else 28,c=muted,end=w-p)
    top=115 if not wide else 127
    if wide:
        boxes=[(p,top,544,342),(576,top,w-p,342)]
    else:
        gap=16; bottom=h-61 if w==480 else h-54; ch=(bottom-top-gap)//2
        boxes=[(p,top,w-p,top+ch),(p,top+ch+gap,w-p,top+2*ch+gap)]
    for i,(x,y,x2,y2) in enumerate(boxes):
        c=[teal,red][i]; a=x+19; b=x2-19
        d.rounded_rectangle((x,y,x2,y2),radius=19,fill=pale[i],outline=c,width=2)
        tx(a,y+16,['01  AWS Sign-In','02  AWS STS AssumeRole'][i],32,True,c,end=b)
        tx(a,y+59,q[2 if i==0 else 5],26,c=ink,end=b)
        yy=y+109
        d.line((a+9,yy,b-9,yy),fill=c,width=4)
        d.ellipse((a+2,yy-7,a+16,yy+7),fill=c)
        d.rectangle((b-16,yy-7,b-2,yy+7),fill=c)
        start,finish=(q[3],q[4]) if i==0 else (q[6],q[7])
        size=25 if not wide else 29
        f=face(l,size,True); right=d.textlength(finish,font=f)
        tx(a,yy+19,start,size,c=muted,end=b-right-8)
        tx(b-right,yy+19,finish,size,True,c,end=b+1)
        if wide:
            d.line((a,y2-30,b,y2-30), fill=c, width=1)
    y_footer=(h-38 if not wide else 374)
    s=q[8]; n=22 if not wide else 31
    f=face(l,n,True)
    if not wide and d.textlength(s,font=f)>w-2*p:
        # manual semantic breaks keep the desktop/mobile wording identical.
        split={'zh':'登入仍有效，不代表\nSTS 憑證還能用。','ja':'サインインが有効でも、\nSTS 認証情報は失効します。','en':'A valid sign-in does not extend\nthese STS credentials.'}[l].split('\n')
        for i,part in enumerate(split):tx(p,y_footer-14+i*24,part,n,True,end=w-p)
    else:tx(p,y_footer,s,n,True,end=w-p)
    return im
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path,
                        default=ROOT / 'frontend/public/images/blog' / SLUG)
    output = parser.parse_args().output
    output.mkdir(parents=True, exist_ok=True)
    for locale in rows:
        for width, (w, h) in sizes.items():
            im = draw(locale, w, h)
            target = output / f'timeline.{locale}-{width}.jpg'
            byte_limit = (65 if width == '560' else 50) * 1024
            for quality in (79, 77, 75, 73, 71, 69, 67, 65):
                im.save(target, quality=quality, progressive=True, optimize=True, subsampling=0)
                if target.stat().st_size <= byte_limit:
                    break
            if target.stat().st_size > byte_limit:
                raise ValueError(f'{target} exceeds {byte_limit} bytes')
            print(f'{target.name}: {w}x{h}, {target.stat().st_size} bytes')


if __name__ == '__main__':
    main()
