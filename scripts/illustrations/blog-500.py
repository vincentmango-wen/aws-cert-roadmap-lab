"""Render the approved content-led #500 diagrams using the shared illustration palette."""
import argparse
import json
import math
from pathlib import Path
import runpy

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PILOT = runpy.run_path(str(HERE / "blog-497-pilot.py"))
font = PILOT["font"]
SHARED = runpy.run_path(str(HERE / "blog-diagram-style.py"))
SERVICES = SHARED["SERVICE_STYLES"]
draw_icon = SHARED["drawicon"]
PAPER = PILOT["PAPER"]
DIMS = {240: (320, 50), 288: (292, 50), 560: (220, 65)}

# Reuse the preview's neutral document symbol for services without a shared entry.
LEARNER_SERVICE_STYLE = ("#246a61", "#e0efe2", "document")

C={'mint':('#e1efe4','#28685b'),'blue':('#e6eef5','#315e82'),'gold':('#f7ecd6','#805a21'),'pink':('#f7e8e5','#914e4a'),'purple':('#ebe4f7','#58478b'),'neutral':('#fffaf0','#273c4b')}
labels={
'down':('服務中斷','サービス停止','Service down'),'ready':('另一區備援','別 AZ を用意','Standby in AZ B'),'azfail':('AZ A 故障','AZ A 障害','AZ A outage'),'single':('單區運作','単一 AZ','Single AZ'),'multi':('跨區配置','複数 AZ','Multi-AZ'),'req':('用戶請求','利用者の要求','Requests'),'scale':('調整容量','容量を調整','Adjust capacity'),'ok':('健康','正常','Healthy'),'bad':('不健康','異常','Unhealthy'),
'public':('公有子網路','パブリック SN','Public subnets'),'private':('私有子網路','プライベート SN','Private subnets'),'app':('應用程式','アプリ','App'),'out':('僅示意出站','例：外向き通信','Outbound path shown'),'nat':('公有 NAT','公開 NAT','Public NAT'),'igw':('網際網路閘道','インターネット GW','Internet GW'),
'viewer':('讀者','閲覧者','Viewer'),'signed':('OAC 簽章','OAC で署名','OAC signs'),'bucket':('私有 S3','非公開 S3','Private S3'),'allow':('允許指定分佈','指定配信を許可','Allow this distribution'),'block':('阻擋直接存取','直接アクセスを拒否','Block direct access'),'ifcache':('有有效快取？','有効なキャッシュ？','Valid cache?'),'hit':('命中｜直接回傳','ヒット｜直接返す','Hit: serve object'),'miss':('未命中｜S3 取件','ミス｜S3 から取得','Miss: fetch from S3'),
'dbchoose':('要做哪種查詢？','どんな読み出し？','What do you query?'),'join':('SQL 聯結','SQL の結合','SQL joins'),'key':('依鍵讀寫','キーで読み書き','Read/write by key'),'form':('表單','フォーム','Form'),'row':('新增一筆','１件を追加','One new item'),'body':('聯絡資料','連絡先データ','Contact data'),
'work':('工作者','ワーカー','Worker'),'subs':('訂閱者','購読先','Subscribers'),'rule':('相符規則','一致するルール','Matching rule'),'t1':('第一次投遞','最初の配信','First delivery'),'t2':('可能再次投遞','再配信の可能性','Possible redelivery'),'safe':('相同結果，不重做副作用','同じ処理結果、作用は一度だけ','Same effect, only once'),'side':('同一訊息','同じメッセージ','Same message'),
'proposal':('建議查詢','照会を提案','Propose lookup'),'auth':('先驗證歸屬','所有者を確認','Check ownership'),'run':('執行查詢','照会を実行','Run lookup'),'review':('檢查輸出','出力を審査','Inspect output'),'display':('顯示結果','結果を表示','Show result'),'notauth':('未授權則不執行','未許可なら実行しない','Denied: do not run'),'email':('偵測電子郵件','メールを検出','Email detected'),'result':('整份工具結果','ツール結果全体','Entire tool result'),'withheld':('整份不回傳','結果全体を遮断','Withhold all')}
def render(f,l,w):
 ix=['zh','ja','en'].index(l)
 def tr(s):return labels[s][ix] if s in labels else s
 # Keep the approved hierarchy and proportions across breakpoints.
 dscale=w*2/480
 im=Image.new('RGB',(w*2,round(330*dscale)),'#fffbf2');d=ImageDraw.Draw(im)
 def co(a):return tuple(round(v*dscale) for v in a)
 def rect(x,y,w,h,b='neutral',r=11,dashed=False):
  fill,line=C[b];d.rounded_rectangle(co((x,y,x+w,y+h)),radius=round(r*dscale),fill=fill,outline=line,width=max(1,round(dscale)))
 def line(pts,b='neutral',lw=2):d.line([co(t) for t in pts],fill=C[b][1],width=max(1,round(lw*dscale)),joint='curve')
 def text(x,y,s,n=19,b='neutral',anchor='mm',maxw=440,bold=True):
  s=tr(s)
  while n>11:
   ft=font(l,round(n*dscale),bold)
   if d.textlength(s,font=ft)<=maxw*dscale:break
   n-=1
  assert d.textlength(s,font=ft)<=maxw*dscale,(f['key'],s)
  d.text(co((x,y)),s,font=ft,fill=C[b][1],anchor=anchor)
 def arrow(x,y,u,v,b='neutral'):
  a=math.atan2(v-y,u-x)
  line([(x,y),(u,v)],b)
  line([(u-8*math.cos(a+.52),v-8*math.sin(a+.52)),(u,v),(u-8*math.cos(a-.52),v-8*math.sin(a-.52))],b)
 def box(x,y,w,h,s,b='neutral',n=20):rect(x,y,w,h,b);text(x+w/2,y+h/2,s,n,b,maxw=w-10)
 def service(x,y,w,h,s):
  edge,fill,icon=SERVICES.get(s, LEARNER_SERVICE_STYLE)
  d.rounded_rectangle(co((x,y,x+w,y+h)),radius=round(10*dscale),fill=fill,outline=edge,width=max(1,round(dscale)))
  draw_icon(d,*co((x+4,y+(h-25)/2)),round(25*dscale),icon,edge)
  text(x+w/2+11,y+h/2,s,19,maxw=w-35)
 def circle(x,y,r,b='mint'):
  fill,line2=C[b];d.ellipse(co((x-r,y-r,x+r,y+r)),fill=fill,outline=line2,width=max(1,round(dscale)))
 def title(s):text(22,30,s,24,anchor='lm',maxw=430)
 k=f['key'];title(f['locales'][l]['title'])
 if k=='az-failure':
  for x,mode in [(19,'single'),(246,'multi')]:rect(x,67,215,234);text(x+107,95,mode,22)
  box(46,126,162,50,'azfail','pink');arrow(127,177,127,204,'pink');box(46,208,162,54,'down','pink')
  box(274,126,157,50,'azfail','pink');arrow(353,177,353,204,'mint');box(274,208,157,54,'ready','mint')
 elif k=='alb-asg':
  text(239,78,'req');arrow(240,95,240,113)
  service(181,117,118,46,'ALB')
  line([(240,164),(240,180),(89,180)],'mint');line([(240,180),(255,180)],'pink');
  for xx in range(260,390,12):line([(xx,180),(xx+6,180)],'pink')
  for i,(x,b) in enumerate([(89,'mint'),(240,'mint'),(391,'pink')]):
   if i<2:arrow(x,180,x,198,b)
   else:
    line([(x,180),(x,187)],'pink');line([(x-5,188),(x+5,197)],'pink',2);line([(x+5,188),(x-5,197)],'pink',2)
   service(x-53,200,106,44,'EC2');text(x,252,'ok' if i<2 else 'bad',17,b)
   text(x,273,'AZ '+str(i+1),15)
  box(78,291,324,26,tr('Auto Scaling')+' · '+tr('scale'),'blue',16)
 elif k=='subnet-layout':
  box(149,60,182,38,'Internet','neutral');arrow(240,99,240,126,'blue')
  rect(25,110,430,197,'blue');text(40,126,'VPC',17,'blue',anchor='lm')
  rect(43,142,394,63,'gold');text(55,173,'public',17,'gold',anchor='lm',maxw=132);service(182,150,120,42,'ALB')
  arrow(242,193,242,237)
  rect(43,220,394,64,'mint');text(55,251,'private',17,'mint',anchor='lm',maxw=128)
  service(182,232,120,42,'EC2');text(323,253,'app',17,'mint',anchor='lm',maxw=102)
 elif k=='private-egress':
  rect(22,67,436,62,'mint');text(35,94,'private',17,'mint',anchor='lm',maxw=165);service(227,78,115,42,'EC2')
  arrow(284,129,284,154,'blue')
  rect(22,155,436,62,'gold');text(35,184,'public',17,'gold',anchor='lm',maxw=165);box(215,165,142,42,'nat','gold')
  box(119,245,139,40,'igw','blue',17);box(306,245,132,40,'Internet','blue',17)
  line([(284,218),(284,231),(188,231)],'blue');arrow(188,231,188,244,'blue');arrow(260,265,304,265,'blue')
  text(26,304,'out',15,anchor='lm')
 elif k=='private-origin':
  box(32,72,117,46,'viewer');arrow(149,95,181,95,'blue');service(185,71,194,49,'CloudFront')
  arrow(281,122,281,166,'blue');text(298,148,'signed',17,'blue',anchor='lm',maxw=138)
  rect(179,172,250,126,'mint');service(240,185,130,44,'S3')
  text(305,248,'bucket',19,'mint');text(305,276,'allow',18,'mint')
  line([(89,120),(89,225),(146,225)],'pink')
  line([(148,218),(161,232)],'pink',3);line([(161,218),(148,232)],'pink',3);text(27,255,'block',15,'pink',anchor='lm',maxw=146)
 elif k=='cache-branches':
  service(151,58,178,43,'CloudFront');arrow(240,102,240,125)
  d.polygon([co(t) for t in [(240,125),(389,170),(240,215),(91,170)]],fill=C['blue'][0],outline=C['blue'][1],width=max(1,round(dscale)))
  text(240,170,'ifcache',21,'blue',maxw=220)
  line([(91,171),(70,171),(70,231),(125,231)],'mint');arrow(125,231,125,253,'mint')
  line([(389,171),(410,171),(410,231),(355,231)],'gold');arrow(355,231,355,253,'gold')
  box(23,255,205,49,'hit','mint',18);box(252,255,205,49,'miss','gold',18)
 elif k=='database-fork':
  text(240,84,'dbchoose',25)
  line([(240,105),(240,130),(123,130)],'blue');line([(240,130),(357,130)],'purple')
  for x,rule,name,b in [(123,'join','RDS','blue'),(357,'key','DynamoDB','purple')]:
   arrow(x,130,x,157,b);rect(x-100,162,200,135,b)
   text(x,191,rule,22,b);service(x-76,224,152,52,name)
 elif k=='form-write':
  rect(43,72,196,228,'blue');text(141,103,'form',22,'blue')
  for y in [133,169,205]:
   rect(61,y,160,22,'neutral');line([(74,y+11),(149,y+11)],'blue',1)
  text(141,267,'body',17,'blue')
  arrow(243,135,285,135,'gold');service(290,110,149,50,'Lambda')
  arrow(364,161,364,220,'gold');text(357,191,'PutItem',17,'gold','rm')
  rect(281,221,177,78,'mint');text(369,245,'ContactsTable',19,'mint',maxw=166);text(369,272,'row',17,'mint')
 elif k=='service-roles':
  for y,n,b in [(63,'SQS','blue'),(149,'SNS','purple'),(235,'EventBridge','gold')]:
   rect(21,y,438,68,b);service(33,y+11,149,46,n)
  for x in [229,250,271]:rect(x,82,14,28,'blue',3)
  arrow(291,97,325,97,'blue');text(383,97,'work',17,'blue',maxw=118)
  for v in (164,183,202):
   arrow(224,183,279,v,'purple');circle(301,v,6,'purple')
  text(383,183,'subs',17,'purple',maxw=118)
  for v,b in [(254,'mint'),(285,'pink')]:
   arrow(224,270,286,v,b);circle(301,v,7,b)
  text(383,269,'rule',17,'gold',maxw=118)
 elif k=='sqs-duplicate':
  box(133,59,214,37,'side','blue');line([(240,97),(240,123),(123,123)],'blue');line([(240,123),(357,123)],'blue')
  arrow(123,123,123,148,'blue');arrow(357,123,357,148,'pink')
  box(25,151,195,41,'t1','blue',17);box(260,151,195,41,'t2','pink',17)
  line([(123,193),(123,221),(240,221)],'blue');line([(357,193),(357,221),(240,221)],'pink');arrow(240,222,240,249,'mint')
  box(45,254,390,48,'safe','mint',19)
 elif k=='two-checks':
  box(24,68,168,45,'proposal','neutral');arrow(193,90,226,90,'blue');box(229,65,226,50,'auth','blue')
  arrow(341,116,341,142,'blue');box(230,146,225,43,'run','mint')
  line([(229,101),(207,101),(207,160)],'pink');arrow(207,160,180,160,'pink');box(24,142,154,38,'notauth','pink',14)
  arrow(341,190,341,211,'mint');box(230,214,225,41,'review','gold')
  arrow(341,256,341,276);box(230,278,225,30,'display','neutral',16)
 elif k=='suppress-output':
  box(50,65,380,40,'run','mint');arrow(240,105,240,126,'mint')
  rect(54,130,372,74,'blue');text(240,149,'result',20,'blue');text(240,179,'email',18,'pink')
  arrow(240,205,240,229,'pink');line([(25,232),(455,232)],'pink',4)
  text(240,257,'withheld',24,'pink');text(240,293,'suppressOutput',17,'pink')
 # Pad rather than stretch or crop the approved arrangement to fit the existing slots.
 h, _ = DIMS[w]
 fit = im.copy()
 fit.thumbnail((w * 2, h * 2), Image.Resampling.LANCZOS)
 surface = Image.new("RGB", (w * 2, h * 2), "#fffbf2")
 surface.paste(fit, ((surface.width - fit.width) // 2, (surface.height - fit.height) // 2))
 return surface


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=HERE.parent.parent / "frontend/public/images/blog")
    args = parser.parse_args()
    data = json.loads((HERE / "blog-500-design.json").read_text())
    for article in data:
        directory = args.output / article["slug"]
        directory.mkdir(parents=True, exist_ok=True)
        total = 0
        for figure in article["figures"]:
            for locale in ("zh", "ja", "en"):
                for width, (_, cap) in DIMS.items():
                    output = directory / f"{figure['key']}.{locale}-{width}.jpg"
                    image = render(figure, locale, width)
                    for quality in (83, 81, 79, 77, 75, 73, 71, 68):
                        image.save(output, quality=quality, optimize=True,
                                   progressive=True, subsampling=0)
                        if output.stat().st_size <= cap * 1024:
                            break
                    size = output.stat().st_size
                    if size > cap * 1024:
                        raise ValueError(f"{output} exceeds {cap} KiB")
                    total += size
        print(article["id"], f"{total:,} bytes")


if __name__ == "__main__":
    main()
