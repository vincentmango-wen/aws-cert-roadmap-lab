from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
INK="#1b2e39"; LINE="#2d4151"; PAPER="#fffaf0"; CREAM="#fff0d4"; PINK="#f39a80"; RED="#b94239"; TEAL="#24817a"; MINT="#bde0c9"; GOLD="#f6ca70"; BLUE="#80a7c9"; WHITE="#fffdf8"
FP='/usr/share/fonts/opentype/noto/NotoSansCJK-'
def font(l,size,b=False): return ImageFont.truetype(FP+('Bold' if b else 'Regular')+'.ttc',int(size),index={'zh':3,'ja':0,'en':0}[l])
specs=[
('blog-026','retry-scenario','Lambda + SQS / Scenario',[
('同一筆訂單又來了', ['款項已扣，結果尚未存下。','訊息重送，不代表應再扣款。','沿用同一業務鍵查核結果。']),
('同じ注文が再び届く', ['決済済み、結果は未保存。','再配信でも二重請求しない。','同じ業務キーで結果を確認。']),
('The same order returns',['Charged, but the result was not saved.','Redelivery is not a reason to charge again.','Check the result using the same business key.'])]),
('blog-026','partial-batch','Lambda + SQS / Partial batch',[
('只重試失敗的訊息',['m1、m3 已成功。','啟用部分批次回應。','這一批只回傳失敗的 m2。']),
('失敗したメッセージだけ再試行',['m1・m3 は処理済み。','部分バッチ応答を有効にする。','失敗した m2 だけを返す。']),
('Retry only the failed message',['m1 and m3 succeeded.','Enable partial batch responses.','Return only failed m2 in this batch.'])]),
('blog-006','responsibility-split','Shared responsibility / Split',[
('雲端安全，誰負責？',['AWS 保護雲端基礎設施。','使用者保護資料並管控權限。','例如，S3 的存取由你設定。']),
('クラウドのセキュリティは誰が担う？',['AWS は基盤を守る。','利用者はデータと権限を管理。','S3 のアクセスは利用者が設定。']),
('Who secures what?',['AWS secures cloud infrastructure.','You protect data and manage permissions.','For example, you configure S3 access.'])]),
('blog-006','service-boundary','Shared responsibility / Service boundary',[
('換服務，分工也會變',['EC2：你管理客體作業系統。','Lambda：AWS 管理底層作業系統。','資料、權限和應用仍由你管。']),
('サービスで変わる分担',['EC2：ゲスト OS は利用者が管理。','Lambda：基盤の OS は AWS が管理。','データ・権限・アプリは利用者が管理。']),
('The service changes the split',['EC2: you manage the guest OS.','Lambda: AWS manages the underlying OS.','You still manage data, access and apps.'])]),
]
dims={240:320,288:292,560:220}
def art(im, box, kind, lang):
    d=ImageDraw.Draw(im)
    x,y,w,h=box
    scale=min(w/240,h/115)
    x+=(w-240*scale)/2; y+=(h-115*scale)/2
    def p(a,b):return(x+a*scale,y+b*scale)
    def bb(a,b,c,e): return (*p(a,b),*p(c,e))
    lw=max(2,round(2*scale))
    def line(pts,fill=LINE,weight=1): d.line([p(*i) for i in pts],fill,width=lw*weight,joint='curve')
    def rect(a,b,c,e,fill,r=7,stroke=LINE): d.rounded_rectangle(bb(a,b,c,e),radius=r*scale,fill=fill,outline=stroke,width=lw)
    def oval(a,b,c,e,fill,stroke=None):d.ellipse(bb(a,b,c,e),fill=fill,outline=stroke,width=lw)
    def txt(a,b,s,size=13,col=INK):d.text(p(a,b),s,font=font(lang,size*scale,True),fill=col,anchor='mm')
    def arrow(a,b,c,e,color=LINE):
        import math
        t=math.atan2(e-b,c-a)
        line([(a,b),(c,e)],color)
        line([(c-6*math.cos(t+.5),e-6*math.sin(t+.5)),(c,e),(c-6*math.cos(t-.5),e-6*math.sin(t-.5))],color)
    def ticket(a,b,fill,s,st=None):
        rect(a,b,a+52,b+58,fill)
        txt(a+26,b+19,s)
        if st=='ok':line([(a+18,b+36),(a+24,b+43),(a+36,b+30)],TEAL,2)
        elif st=='bad':
            line([(a+21,b+32),(a+31,b+42)],RED,2);line([(a+21,b+42),(a+31,b+32)],RED,2)
        else:line([(a+13,b+37),(a+39,b+37)]);line([(a+13,b+45),(a+30,b+45)])
    oval(9,11,234,103,CREAM)
    for a,b,c in [(21,20,3),(218,21,3),(216,95,3),(32,95,2),(193,14,2),(59,101,2)]:oval(a,b,a+c,b+c,BLUE)
    if kind==0:
        ticket(22,29,WHITE,'O-731'); ticket(166,29,MINT,'O-731')
        arrow(79,52,159,52); arrow(159,68,79,68)
        oval(109,19,129,39,PINK);txt(119,29,'!',15,INK)
        line([(24,92),(72,92)],BLUE);line([(168,92),(216,92)],TEAL)
    elif kind==1:
        ticket(26,19,MINT,'m1','ok'); ticket(94,19,PINK,'m2','bad'); ticket(162,19,MINT,'m3','ok')
        line([(120,79),(120,101),(93,101),(93,90)],RED)
        arrow(93,90,117,90,RED)
    elif kind==2:
        rect(22,25,100,89,BLUE); txt(61,42,'AWS')
        for yy in (57,66,75):
            rect(40,yy,84,yy+5,WHITE,2)
        rect(132,25,211,89,MINT)
        rect(155,42,188,66,WHITE)
        d.arc(bb(161,31,183,56),180,360,fill=LINE,width=lw)
        oval(168,50,175,57,GOLD,LINE); txt(171,77,'S3',11)
        line([(116,21),(116,93)],LINE)
    else:
        rect(24,19,107,91,BLUE);rect(131,19,214,91,MINT)
        txt(65,35,'EC2');txt(172,35,'Lambda')
        rect(36,49,95,64,WHITE,4);rect(36,69,95,82,CREAM,4)
        rect(143,49,202,64,WHITE,4);rect(143,69,202,82,CREAM,4)
        txt(65,56,'OS',9);txt(172,56,'AWS',9);txt(65,76,'APP',9);txt(172,76,'APP',9)
def wraps(d,text,f,maxw,l):
    import re
    toks = text.split(' ') if l=='en' else re.findall(r'[A-Za-z0-9][A-Za-z0-9-]*|.',text)
    join=' ' if l=='en' else ''
    result=[]; cur=''
    for g in toks:
        trial=(cur+join+g).lstrip()
        if cur and d.textlength(trial,font=f)>maxw:
            if g in '、。，。）」！？：' and l!='en':cur+=g; continue
            result.append(cur.rstrip());cur=g.lstrip()
        else:cur=trial
    if cur:result.append(cur)
    return result
def render(kind,w,l,title,bullets):
    im=Image.new('RGB',(2*w,2*dims[w]),PAPER)
    d=ImageDraw.Draw(im); screen=w>=560
    d.rounded_rectangle((2,2,im.width-3,im.height-3),radius=22,outline="#e5cda9",width=2)
    if screen: art(im,(22,40,390,330),kind,l)
    else: art(im,(25,20,im.width-50,172 if w==240 else 148),kind,l)
    x=443 if screen else 33; y=52 if screen else (207 if w==240 else 175)
    fg=font(l,47 if screen else 40,True)
    f=font(l,32)
    # Keep 16 CSS px body, as in blog-028.
    lines=wraps(d,title,fg,im.width-x-32,l)
    for s in lines:d.text((x,y),s,font=fg,fill=INK);y+=54 if screen else 48
    y+=28 if screen else 18
    for phrase in bullets:
        d.ellipse((x+2,y+23,x+12,y+33),fill=TEAL if kind>=2 else RED)
        for s in wraps(d,phrase,f,im.width-x-56,l):
            d.text((x+24,y),s,font=f,fill=INK);y+=43
        y+=10 if screen else 6
    assert y < im.height-10,(kind,w,l,y)
    return im

SLUGS = {
    "blog-026": "lambda-sqs-safe-retries-idempotency",
    "blog-006": "clf-shared-responsibility-model",
}


def main():
    import argparse

    parser = argparse.ArgumentParser(description="Render the responsive JPEG illustrations approved in issue #497.")
    parser.add_argument(
        "--output", type=Path, default=Path(__file__).resolve().parents[2] / "frontend/public/images/blog",
        help="blog illustration directory; use a separate path to preview outputs",
    )
    args = parser.parse_args()
    for kind, (post, key, _label, localized) in enumerate(specs):
        folder = args.output / SLUGS[post]
        folder.mkdir(parents=True, exist_ok=True)
        for locale, (title, bullets) in zip(("zh", "ja", "en"), localized):
            for width in dims:
                image = render(kind, width, locale, title, bullets)
                target = folder / f"{key}.{locale}-{width}.jpg"
                image.save(target, format="JPEG", quality=79, subsampling=0, optimize=True, progressive=True)
                limit_bytes = (65 if width == 560 else 50) * 1024
                if target.stat().st_size > limit_bytes:
                    raise ValueError(f"{target} exceeds the {limit_bytes}-byte budget")


if __name__ == "__main__":
    main()
