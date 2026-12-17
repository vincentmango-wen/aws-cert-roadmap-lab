"""Shared service colors and symbols for content-led Pillow diagrams."""
SERVICE_PALETTE = [
 ('DynamoDB','#6153a1','#eae5fa','database'),('API Gateway','#953b69','#f6e2ed','gateway'),
 ('CloudFront','#2d6091','#e0edf8','cloud'),('Lambda','#a45e1f','#fcebd6','compute'),
 ('S3','#2f7651','#deefe3','bucket'),('RDS','#4d58a5','#e8ebfb','database'),
 ('CloudWatch','#7d3c5c','#faeaf1','monitor'),('CloudTrail','#397273','#dcf1ee','trail'),
 ('AWS Config','#405785','#e2eafa','document'),('IAM','#894c52','#f6e6e5','shield'),
 ('OIDC','#894c52','#f6e6e5','shield'),('STS','#894c52','#f6e6e5','shield'),
 ('VPC','#3a5774','#e5eef8','gateway'),('EBS','#2f7651','#deefe3','database'),
 ('EFS','#2f7651','#deefe3','document'),('EC2','#a45e1f','#fcebd6','compute'),
 ('AWS Budgets','#77551d','#fbefd4','cost'),('Cost Explorer','#77551d','#fbefd4','cost'),
]

SERVICE_STYLES = {name: (ink, fill, icon) for name, ink, fill, icon in SERVICE_PALETTE}

def drawicon(d,x,y,s,kind,line):
    def q(a,b):return (x+s*a,y+s*b)
    def stroke(points,w=3):d.line([q(*z) for z in points],fill=line,width=w,joint="curve")
    def rect(a,b,c,e,r=3):d.rounded_rectangle((*q(a,b),*q(c,e)),radius=r,outline=line,width=3)
    def oval(a,b,c,e):d.ellipse((*q(a,b),*q(c,e)),outline=line,width=3)
    if kind=='database':
        oval(.24,.18,.76,.38); stroke([(.24,.28),(.24,.75)]); stroke([(.76,.28),(.76,.75)])
        d.arc((*q(.24,.57),*q(.76,.84)),0,180,fill=line,width=3);d.arc((*q(.24,.42),*q(.76,.66)),0,180,fill=line,width=3)
    elif kind=='bucket':
        oval(.19,.18,.81,.41);stroke([(.19,.29),(.28,.78),(.72,.78),(.81,.29)])
    elif kind=='cloud':
        d.arc((*q(.14,.36),*q(.53,.71)),80,270,fill=line,width=3);d.arc((*q(.35,.17),*q(.79,.63)),177,342,fill=line,width=3);d.arc((*q(.61,.36),*q(.87,.72)),285,99,fill=line,width=3);stroke([(.33,.71),(.74,.71)])
    elif kind=='shield':
        stroke([(.5,.15),(.77,.28),(.74,.62),(.5,.85),(.26,.62),(.23,.28),(.5,.15)])
        stroke([(.38,.50),(.47,.60),(.64,.39)])
    elif kind=='gateway':
        rect(.16,.28,.84,.72);stroke([(.28,.5),(.70,.5),(.59,.35)]);stroke([(.70,.5),(.59,.65)])
    elif kind=='compute':
        rect(.23,.22,.77,.78);rect(.34,.33,.66,.67);stroke([(.11,.38),(.23,.38)]);stroke([(.77,.63),(.89,.63)])
    elif kind in ('monitor','cost'):
        stroke([(.19,.77),(.19,.25)]);stroke([(.19,.77),(.83,.77)]);stroke([(.26,.63),(.43,.47),(.53,.54),(.75,.29)])
    elif kind=='trail':
        stroke([(.26,.66),(.49,.36),(.73,.58)]);oval(.18,.58,.34,.74);oval(.41,.28,.57,.44);oval(.65,.50,.81,.66)
    else:
        rect(.25,.15,.76,.84);stroke([(.36,.36),(.63,.36)]);stroke([(.36,.52),(.63,.52)]);stroke([(.36,.67),(.56,.67)])
