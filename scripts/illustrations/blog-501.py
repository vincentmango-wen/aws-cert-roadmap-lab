from pathlib import Path
import sys,json,math
from PIL import Image,ImageDraw
# Content-specific layouts; see docs/seo/blog-illustration-designs/issue-501.md.
import runpy
ROOT=Path(__file__).resolve().parents[2]
HERE=Path(__file__).resolve().parent
pilot=runpy.run_path(str(HERE/'blog-497-pilot.py'))
shared=runpy.run_path(str(HERE/'blog-diagram-style.py'))
font,wraps=pilot['font'],pilot['wraps']
draw_icon=shared['drawicon']
O=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'frontend/public/images/blog'
A=json.loads(Path(__file__).with_name('blog-501-design.json').read_text())
INK='#1b2e39'; LINE='#526472'; TEAL='#246751'; BLUE='#315b83'; RED='#8b4941'; PURPLE='#594d88'; GOLD='#75561d'
BG={TEAL:'#e0f1e8', BLUE:'#e7eff8', RED:'#f7e9e5', PURPLE:'#eee8f9', GOLD:'#f9efd9', LINE:'#eef0ee'}
STYLES={
    **shared['SERVICE_STYLES'],
    'Browser':(BLUE,'#e7eff8','monitor'),
    'Next.js':(LINE,'#eef0ee','document'),
    'GitHub Actions':(LINE,'#eef0ee','trail'),
}
L={'CloudFront':'#e0edf8','S3':'#deefe3','STS':'#f6e6e5','IAM':'#f6e6e5','API Gateway':'#f6e2ed','Lambda':'#fcebd6','DynamoDB':'#eae5fa','CloudWatch':'#faeaf1'}
L={
'Browser':'瀏覽器|ブラウザー|Browser','Hit':'命中|ヒット|Hit','Miss':'未命中|ミス|Miss','Cache':'快取|キャッシュ|Cache',
'Private':'私有來源|非公開オリジン|Private origin','Allowed':'可存取|許可|Allowed','Denied':'拒絕|拒否|Denied',
'Export':'靜態匯出|静的出力|Static export','Check':'兩條測試|２経路の検証|Two checks',
'API role':'入口和路由|受付とルーティング|Entry & routing','Lambda role':'執行程式|コードを実行|Run logic',
'Frontend':'前端來源|フロントのオリジン|Frontend origin','API origin':'API 來源|API のオリジン|API origin','Different':'不同來源|別オリジン|Cross-origin',
'Read response':'可讀回應|応答を読み取れる|Response readable','Blocked':'瀏覽器擋下|ブラウザーが遮断|Browser blocks',
'Learn':'讀取網站|サイトを読む|Read site','Contact':'送出表單|フォーム送信|Submit form',
'Entry':'入口|入口|Entry','Handling':'處理與儲存|処理と保存|Handling','Ops':'營運|運用|Operations',
'Caching':'快取與 CORS|キャッシュと CORS|Cache & CORS','Keys':'IAM 與資料鍵|IAM とデータキー|IAM & data keys','Cost':'日誌與費用|ログとコスト|Logs & cost',
'Token':'OIDC 權杖|OIDC トークン|OIDC token','Trust':'核對角色信任|ロール信頼を検証|Verify role trust',
'Temp creds':'短效憑證|一時認証情報|Temporary credentials','Review':'審查 PR 與提交|PR とコミットを確認|Review PR & commit',
'Manual':'手動啟動|手動実行|Manual dispatch','Update':'建置並更新|ビルドと更新|Build & update',
'Inactive':'每週排程：尚未上線|週次実行：未公開|Weekly schedule: not live',
'Validate':'驗證與蜜罐|入力とハニーポットを検証|Validate & honeypot','Pass':'通過|通過|Pass','Fail':'不通過|不通過|Fail',
'Reject':'不寫入|保存しない|Do not save','Success':'回傳成功|成功を返す|Return success',
'Contact data':'聯絡紀錄與訊息|問い合わせの記録・本文|Contact record & message','Log data':'識別碼與錯誤類型|識別子とエラー種別|IDs & error type',
'Keep':'保留|記録する|Keep','Omit':'不記錄|記録しない|Omit','Outcome':'結果、錯誤類型|結果・エラー種別|Outcome, error type','Private data':'訊息、完整信箱、憑證|本文・完全なアドレス・認証情報|Message, full email, credentials',
'Status':'先看狀態碼|まずステータスを確認|Check status code','Find':'搜尋相同識別碼|同じ ID で検索|Search by same ID',
'Type':'聚焦錯誤類型|エラー種別を絞る|Narrow by error type',
'Accept':'API 是否允許此前端來源？|API はフロントのオリジンを許可？|Does the API allow this origin?', 'Yes':'是|はい|Yes','No':'否|いいえ|No','Legend':'圖為簡化示意|図は簡略化した例|Simplified diagram',
}
LANGS=('zh','ja','en')
OUTPUT_HEIGHTS={240:320,288:292,560:220}
PAPER_COLOR='#fffbf2'
FRAME_COLOR='#e5d4b3'
def tr(s,l):return L.get(s,s).split('|')[LANGS.index(l)] if s in L else s
class Scene:
 def __init__(self,width,l,title):
  self.width=width; self.l=l; self.s=2; self.m=width<500
  self.H=290 if self.m else 205
  self.i=Image.new('RGB',(width*2,self.H*2),PAPER_COLOR);self.d=ImageDraw.Draw(self.i)
  self.text(width/2,26,title,16 if self.m else 22,INK,True,w=width-25,h=36)
 @property
 def w(self):return self.width
 def text(self,x,y,t,n=12,c=INK,b=False,w=200,h=38):
  t=tr(t,self.l)
  def calc(sz):
   f=font(self.l,sz*2,b)
   lines=wraps(self.d,t,f,w*2,self.l)
   return f,lines
  f,lines=calc(n)
  while n>8 and (len(lines)*(n+2)>h or any(self.d.textlength(z,font=f)>w*2 for z in lines)):
   n-=1;f,lines=calc(n)
  assert all(self.d.textlength(z,font=f)<=w*2+1 for z in lines),(self.l,t,w,n,lines)
  assert len(lines)*(n+2)<=h,(self.l,t,w,h,n,lines)
  for j,z in enumerate(lines):
   self.d.text((round(x*2),round((y+(j-(len(lines)-1)/2)*(n+2))*2)),z,font=f,fill=c,anchor='mm')
 def box(self,x,y,w,h,fill='#fffdf8',edge='#b19b7b',r=9,lw=1):
  self.d.rounded_rectangle((round(x*2),round(y*2),round((x+w)*2),round((y+h)*2)),r*2,fill=fill,outline=edge,width=lw*2)
 def line(self,ps,c=LINE,dash=False):
  if dash:
   for (x,y),(a,b) in zip(ps,ps[1:]):
    n=math.hypot(a-x,b-y)
    if not n:continue
    for j in range(0,round(n),8):
     k=min(j+4,n);self.line([(x+(a-x)*j/n,y+(b-y)*j/n),(x+(a-x)*k/n,y+(b-y)*k/n)],c)
   return
  self.d.line([(round(x*2),round(y*2)) for x,y in ps],fill=c,width=3,joint='curve')
 def arrow(self,ps,c=LINE,dash=False):
  self.line(ps,c,dash);(x,y),(a,b)=ps[-2:];t=math.atan2(b-y,a-x)
  self.line([(a-6*math.cos(t-.5),b-6*math.sin(t-.5)),(a,b),(a-6*math.cos(t+.5),b-6*math.sin(t+.5))],c)
 def node(self,x,y,w,h,s,c=LINE,icon=True):
  co,fill,i=STYLES.get(s,(c,BG.get(c,'#f8f2e7'),None))
  self.box(x,y,w,h,fill,co,8)
  if i and icon and w>=58:
   draw_icon(self.d,round((x+w/2-9)*2),round((y+2)*2),36,i,co)
   self.text(x+w/2,y+h*.72,s,12,co,True,w=w-8,h=h*.52)
  else:self.text(x+w/2,y+h/2,s,13,co,True,w=w-8,h=h-6)
 def note(self,t,y=None,c=INK):
  self.text(self.w/2,y or self.H-16,t,12,c,w=self.w-22,h=26)
def figure(k,t,l,w):
 s=Scene(w,l,t); n=s.node;a=s.arrow;txt=s.text; b=s.box; m=s.m;W=s.w
 def path(seq,places,size=78,h=38,c=LINE):
  for j,(x,y) in enumerate(places):
   n(x-size/2,y-h/2,size,h,seq[j],c)
   if j:
    X,Y=places[j-1]
    if X==x:a([(X,Y+h/2),(x,y-h/2)],c)
    if Y==y:a([(X+size/2,Y),(x-size/2,y)],c)
 if k==0: # topology: hit loops back; only the miss crosses to private origin
  if m:
   path(['Browser','CloudFront','S3'],[(49,82),(49,147),(49,232)],68)
   n(123,130,W-136,34,'Hit',TEAL,False);a([(84,147),(123,147)],TEAL)
   txt(115,190,'Miss',10,BLUE,w=76);txt(181,222,'OAC',12,BLUE,True,w=75);txt(175,252,'Private',11,TEAL,w=102)
  else:
   path(['Browser','CloudFront'],[(76,116),(248,116)],100)
   n(402,113,111,44,'S3');a([(298,128),(401,128)],BLUE);txt(350,113,'Miss',11,BLUE,w=82);txt(350,147,'OAC',11,BLUE,w=72)
   a([(248,96),(248,68),(76,68),(76,95)],TEAL)
   txt(161,56,'Hit',11,TEAL,w=60);txt(457,171,'Private',12,TEAL,w=105)
 elif k==1: # release acceptance matrix
  n(18,54,76,42,'Next.js');a([(94,74),(119,74)],TEAL);n(119,54,84,42,'out/',TEAL,False)
  y=120 if m else 69
  if not m: txt(322,55,'Check',12,BLUE,True,w=134)
  for i,(source,result,c) in enumerate([('CloudFront','Allowed',TEAL),('S3','Denied',RED)]):
   x=15 if m else 238; y1=y+i*(69 if m else 54)
   b(x,y1,W-x-15,49 if m else 44,BG[c],c,9)
   txt(x+58,y1+24,source,12,c,True,w=104)
   txt(W-60,y1+24,result,11,c,True,w=92)
   a([(x+119,y1+24),(W-112,y1+24)],c)
  s.note('Export',111 if m else 117,GOLD)
 elif k==2: # two roles along a handoff
  path(['Browser','API Gateway','Lambda'],[(W/2,65),(W/2,142),(W/2,220)] if m else [(83,105),(280,105),(476,105)],78 if m else 122,43)
  if m:
   txt(W/2+64,99,'POST /contact',9,LINE,w=108)
   txt(W/2,176,'API role',11,PURPLE,w=115)
   s.note('Lambda role',260,GOLD)
  else:
   txt(182,82,'POST /contact',11,LINE,w=90)
   txt(281,159,'API role',13,PURPLE,w=175)
   txt(476,159,'Lambda role',13,GOLD,w=155)
 elif k==3: # split browser/API trust boundary, then result bifurcation
  if m:
   n(12,65,96,46,'Frontend',BLUE,False);n(W-109,65,96,46,'API origin',PURPLE,False)
   a([(108,88),(W-109,88)],BLUE);txt(W/2,129,'Different',11,LINE,w=170)
   n(40,157,W-80,39,'Accept',BLUE,False)
   a([(W/2,196),(W/2,215),(62,215),(62,228)],TEAL);a([(W/2,215),(W-62,215),(W-62,228)],RED)
   txt(48,216,'Yes',9,TEAL,w=30);txt(W-48,216,'No',9,RED,w=35)
   n(12,228,100,32,'Read response',TEAL,False);n(W-112,228,100,32,'Blocked',RED,False)
  else:
   n(23,88,133,49,'Frontend',BLUE,False);n(W-157,88,133,49,'API origin',PURPLE,False)
   a([(158,112),(W-158,112)],BLUE);txt(W/2,92,'Different',12,BLUE,w=178)
   txt(W/2,135,'Accept',12,LINE,w=220)
   n(131,155,135,30,tr('Yes',l)+' · '+tr('Read response',l),TEAL,False);n(290,155,140,30,tr('No',l)+' · '+tr('Blocked',l),RED,False)
 elif k==4: # rail map: distinct static read and dynamic write
  if m:
   b(10,55,W-20,76,BG[BLUE],BLUE);txt(59,69,'Learn',11,BLUE,True,w=93)
   x1=W*.29;x2=W*.72
   path(['CloudFront','S3'],[(x1,102),(x2,102)],78,39,BLUE)
   b(10,146,W-20,128,BG[TEAL],TEAL);txt(59,163,'Contact',11,TEAL,True,w=94)
   n(x1-40,180,80,39,'API Gateway');n(x2-40,180,80,39,'Lambda');a([(x1+40,200),(x2-40,200)],TEAL)
   n(x2-41,229,82,36,'DynamoDB');a([(x2,219),(x2,229)],TEAL)
  else:
   for y,heading,seq,c in [(52,'Learn',['CloudFront','S3'],BLUE),(120,'Contact',['API Gateway','Lambda','DynamoDB'],TEAL)]:
    b(15,y,W-30,59,BG[c],c);txt(79,y+30,heading,13,c,True,w=118)
    path(seq,[(x,y+30) for x in (211,345,479)][:len(seq)],104,40,c)
 elif k==5: # operational checklist, paired category / consequence, not a pipeline
  rows=[('Entry','Caching',BLUE),('Handling','Keys',PURPLE),('Ops','Cost',TEAL)]
  for i,(u,v,c) in enumerate(rows):
   y=60+i*(68 if m else 43);b(15,y,W-30,48 if m else 36,BG[c],c,10)
   txt(37,y+(24 if m else 18),'✓',14,c,True,w=24)
   txt(W*(.33 if m else .32),y+(24 if m else 18),u,12,c,True,w=W*(.32 if m else .34))
   txt(W*.72,y+(24 if m else 18),v,12,c,w=W*(.43 if m else .43))
 elif k==6: # two systems separated, credential returns explicitly
  if m:
   n(17,60,W-34,48,'GitHub Actions');n(17,164,W-34,50,'STS')
   a([(W*.33,108),(W*.33,164)],BLUE);txt(W*.27,132,'Token',11,BLUE,w=W*.45)
   a([(W*.73,164),(W*.73,108)],TEAL);txt(W*.73,134,'Temp creds',11,TEAL,w=W*.5)
   n(29,236,W-58,32,'Trust',RED,False);a([(W/2,214),(W/2,236)],RED)
  else:
   n(28,76,145,62,'GitHub Actions');n(385,76,141,62,'STS')
   a([(174,101),(385,101)],BLUE);txt(279,86,'Token',13,BLUE,w=170)
   a([(385,126),(174,126)],TEAL);txt(278,148,'Temp creds',13,TEAL,w=190)
   n(389,151,135,34,'Trust',RED,False);a([(455,138),(455,151)],RED)
 elif k==7: # pinned historical timeline vs future banner
  ps=[(40,76),(40,137),(40,200)] if m else [(114,110),(279,110),(445,110)]
  s.line(ps,BLUE)
  for i,(xy,t1,t2) in enumerate(zip(ps,['Review','Manual','Update'],['Release PR','master','S3 + CDN'])):
   x,y=xy;s.d.ellipse(((x-10)*2,(y-10)*2,(x+10)*2,(y+10)*2),fill=BLUE)
   txt(x,y,str(i+1),11,'white',True,w=18)
   if m:txt(W*.58,y-6,t1,12,INK,True,w=W*.61);txt(W*.58,y+15,t2,11,BLUE,w=W*.62)
   else: txt(x,75,t1,13,INK,True,w=145);txt(x,140,t2,12,BLUE,w=140)
  y=246 if m else 166;b(15,y,W-30,31,BG[GOLD],GOLD);txt(W/2,y+15,'Inactive',11,GOLD,True,w=W-39)
 elif k==8: # guard branch (not every request is saved)
  if m:
   n(15,57,W-30,37,'API Gateway');a([(W/2,94),(W/2,110)],BLUE)
   n(15,110,W-30,36,'Validate',GOLD,False)
   a([(W/2,146),(W/2,160),(64,160),(64,185)],TEAL);a([(W/2,160),(W-64,160),(W-64,185)],RED)
   txt(53,172,'Pass',10,TEAL,w=70);txt(W-53,172,'Fail',10,RED,w=70)
   n(12,185,104,34,'DynamoDB');n(W-116,185,104,34,'Reject',RED,False)
   a([(64,220),(64,235)],TEAL);n(12,236,104,33,'Success',TEAL,False)
  else:
   n(18,82,117,47,'API Gateway');a([(135,106),(156,106)],BLUE)
   n(156,82,139,47,'Validate',GOLD,False)
   a([(295,106),(317,106),(317,77),(342,77)],TEAL);a([(317,106),(317,145),(342,145)],RED)
   txt(319,62,'Pass',11,TEAL,w=48);txt(319,164,'Fail',11,RED,w=46)
   n(342,55,104,44,'DynamoDB');n(342,124,104,42,'Reject',RED,False)
   a([(447,77),(469,77)],TEAL);n(470,56,76,41,'Success',TEAL,False)
  if not m: txt(224,146,'Lambda',11,GOLD,w=100)
 elif k==9: # data outputs contrasted visually (only left contains PII)
  n(W/2-60,52,120,43,'Lambda')
  y=133 if m else 124;left=12;wid=(W-36)/2;right=W/2+6
  for x,c,title,phrase in [(left,TEAL,'DynamoDB','Contact data'),(right,PURPLE,'CloudWatch','Log data')]:
   a([(W/2,95),(W/2,110),(x+wid/2,110),(x+wid/2,y)],c)
   b(x,y,wid,101 if m else 64,BG[c],c,10)
   txt(x+wid/2,y+21,title,12,c,True,w=wid-12)
   txt(x+wid/2,y+(66 if m else 47),phrase,12,INK,w=wid-14,h=46)
 elif k==10: # green/red redacted record; no secrets drawn
  for i,(heading,c,items) in enumerate([('Keep',TEAL,['Outcome','requestId / contactId']),('Omit',RED,['Private data'])]):
   y=62+i*98 if m else 63;x=13 if m else 16+i*269;ww=W-26 if m else 259
   b(x,y,ww,(86 if m else 113),BG[c],c,10)
   txt(x+ww/2,y+18,heading,14,c,True,w=ww-20)
   for j,t1 in enumerate(items):txt(x+ww/2,y+43+j*24,t1,12,INK,w=ww-20)
   if i:s.line([(x+ww*.28,y+(70 if m else 81)),(x+ww*.72,y+(70 if m else 81))],c)
 elif k==11: # failure correlation ladder with same request ID
  if m:
   pos=[(W/2,82),(W/2,159),(W/2,233)]
   path(['Status','Find','Type'],pos,W-39,42,BLUE)
   txt(W*.72,120,'requestId',11,PURPLE,True,w=102)
   txt(W*.72,197,'CloudWatch',11,PURPLE,w=105)
  else:
   for i,(x,y,t1) in enumerate([(45,65,'Status'),(178,105,'Find'),(315,145,'Type')]):
    n(x,y,167,40,t1,BLUE,False)
    if i<2:a([(x+166,y+20),(x+195,y+20),(x+195,y+40)],BLUE)
   txt(365,72,'requestId',14,PURPLE,True,w=150);txt(434,113,'CloudWatch',12,PURPLE,w=128)
 # Center the approved artwork without rescaling labels or linework.
 width,height=w*2,OUTPUT_HEIGHTS[w]*2
 framed=Image.new('RGB',(width,height),PAPER_COLOR)
 framed.paste(s.i,(0,(height-s.i.height)//2))
 ImageDraw.Draw(framed).rounded_rectangle((2,2,width-2,height-2),radius=28,outline=FRAME_COLOR,width=2)
 return framed

def main():
 O.mkdir(parents=True,exist_ok=True)
 for ai,article in enumerate(A):
  folder=O/article['slug']
  folder.mkdir(exist_ok=True)
  total=0
  for j,record in enumerate(article['figures']):
   for locale in LANGS:
    for width in (240,288,560):
     target=folder/f"{record['key']}.{locale}-{width}.jpg"
     image=figure(ai*2+j,record['locales'][locale]['title'],locale,width)
     cap=(65 if width==560 else 50)*1024
     for quality in (83,81,79,77,75,73,71):
      image.save(target,quality=quality,optimize=True,progressive=True,subsampling=0)
      if target.stat().st_size<=cap:break
     assert target.stat().st_size<=cap,target
     with Image.open(target) as jpeg:
      assert jpeg.size==(width*2,OUTPUT_HEIGHTS[width]*2) and jpeg.info.get('progressive')
      jpeg.verify()
     total+=target.stat().st_size
  assert total<=int(1048576*.97)
  print(f"{article['slug']}: {total:,} bytes")

if __name__=='__main__':main()
