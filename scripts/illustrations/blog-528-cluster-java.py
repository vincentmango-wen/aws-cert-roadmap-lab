"""Render the approved two-path and three-check illustrations for issue #528."""
import argparse
import runpy
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
PILOT = runpy.run_path(str(HERE / 'blog-497-pilot.py'))
SHARED = runpy.run_path(str(HERE / 'blog-diagram-style.py'))
FONT = PILOT['font']
SLUG = 'elastic-beanstalk-cluster-mode-java'
SIZES = {240: (480, 640), 288: (576, 584), 560: (1120, 440)}
COLORS = (
    ('#19534c', '#eaf5f0'),
    ('#234d78', '#eaf2f9'),
    ('#724221', '#fbf1e5'),
)
LABELS = {
    'en': (
        'Java source and live traffic', 'Build and deploy', 'Internal HTTPS request',
        ('Maven source ZIP', 'pom.xml at root', 'CodeBuild', 'Selected Buildpack',
         'Amazon ECR', 'Image digest', 'Beanstalk → EKS', 'Deploy version v2',
         'VPC client', 'GET DEMO-001', 'Internal ALB', 'HTTPS · 443', 'Java replicas', '200 · version v2'),
        'Three separate checks', 'Expected evidence · not measured',
        ('Built image', 'PROCESSED + digest', 'FAILED: inspect build logs',
         'Environment ready', 'Health + replica readiness', 'Ready ≠ API verified',
         'Contract + trace', '200/v2 + sandbox 500', 'Enable Java OTel + backend'),
    ),
    'ja': (
        'Java ソースと実際の通信', 'ビルドとデプロイ', '内部 HTTPS リクエスト',
        ('Maven ソース ZIP', '直下に pom.xml', 'CodeBuild', '指定 Buildpack',
         'Amazon ECR', 'ダイジェスト', 'Beanstalk → EKS', 'v2 をデプロイ',
         'VPC 内の端末', 'GET DEMO-001', '内部 ALB', 'HTTPS · 443', 'Java レプリカ', '200 · バージョン v2'),
        '三つの異なる確認点', '想定する証拠・実測ではない',
        ('イメージ', 'PROCESSED とダイジェスト', 'FAILED：ビルドログを見る',
         '環境の準備', '環境ヘルスと readiness', '準備完了 ≠ API 検証済み',
         '応答とトレース', '200/v2 とサンドボックス 500', 'Java OTel と送信先を設定'),
    ),
    'zh': (
        'Java 原始碼與實際請求', '建置與部署', '內部 HTTPS 請求',
        ('Maven 原始碼 ZIP', '根目錄放 pom.xml', 'CodeBuild', '指定 Buildpack',
         'Amazon ECR', '映像摘要', 'Beanstalk → EKS', '部署 v2',
         'VPC 測試端', 'GET DEMO-001', '內部 ALB', 'HTTPS · 443', 'Java 副本', '200 · 版本 v2'),
        '三個獨立驗收點', '預期證據，非實測結果',
        ('映像建好', 'PROCESSED 與摘要', 'FAILED：查建置日誌',
         '環境就緒', '環境健康與副本就緒', '就緒不等於 API 已驗證',
         '回應與追蹤', '200/v2 與沙盒 500', '啟用 Java OTel 與追蹤後端'),
    ),
}


def render(locale, kind, canvas):
    w, h = canvas
    wide = w > 800
    pad = 28 if wide else 21
    background = PILOT['PAPER']
    ink = PILOT['INK']
    ecr_edge, _, _ = SHARED['SERVICE_STYLES']['ECR'] if 'ECR' in SHARED['SERVICE_STYLES'] else ('#19534c', '', '')
    picture = Image.new('RGB', canvas, background)
    draw = ImageDraw.Draw(picture)
    title, build, request, paths, check_title, check_note, checks = LABELS[locale]

    def text(x, y, content, size, bold=False, color=ink, right=None):
        face = FONT(locale, size, bold)
        assert right is None or draw.textlength(content, font=face) <= right-x, (locale, canvas, content, size, right-x)
        draw.text((x, y), content, fill=color, font=face, anchor='lt')

    def section(y, index, name, group):
        accent, pale = COLORS[group]
        draw.rounded_rectangle((pad, y, pad+37, y+32), radius=7, fill=pale, outline=accent)
        text(pad+7, y+5, index, 19, True, accent)
        text(pad+49, y+3, name, 26 if wide else 24, True, accent, w-pad)

    def card(box, group, head, detail, third=None, ecr=False):
        x, y, x2, y2 = box
        accent, pale = COLORS[group]
        draw.rounded_rectangle(box, radius=13, outline=ecr_edge if ecr else accent, fill=pale, width=2)
        text(x+12, y+11, head, 26 if wide else 21, True, accent, x2-8)
        text(x+12, y+45 if wide else y+39, detail, 23 if wide else 18, False, ink, x2-8)
        if third:
            text(x+12, y+81 if wide else y+67, third, 22 if wide else 18, False, ink, x2-8)

    def row(y, cols, height, group, pairs):
        gap = 23 if wide else 12
        col = (w-2*pad-(cols-1)*gap)//cols
        for i, pair in enumerate(pairs):
            x = pad+i*(col+gap)
            card((x, y, x+col, y+height), group, *pair, ecr=pair[0] == 'Amazon ECR')
            if group != 2 and i < cols-1:
                mid = y+height//2
                end = x+col+gap-2
                color = COLORS[group][0]
                draw.line((x+col+2, mid, end, mid), fill=color, width=2)
                draw.line((end-4, mid-4, end, mid, end-4, mid+4), fill=color, width=2)

    if kind == 'paths':
        text(pad, 20, title, 40 if wide else 31, True, right=w-pad)
        if wide:
            section(87, '01', build, 0)
            row(129, 4, 99, 0, list(zip(paths[:8:2], paths[1:8:2])))
            section(258, '02', request, 1)
            row(299, 3, 103, 1, list(zip(paths[8::2], paths[9::2])))
        else:
            section(80, '01', build, 0)
            row(121, 2, 79, 0, list(zip(paths[:4:2], paths[1:4:2])))
            row(215, 2, 79, 0, list(zip(paths[4:8:2], paths[5:8:2])))
            # Connect the wrapped first row to the next build stage.
            first = pad+(w-2*pad-12)//4
            second = w-first
            accent = COLORS[0][0]
            draw.line((second, 201, second, 207, first, 207, first, 214), fill=accent, width=2)
            draw.line((first-4, 210, first, 214, first+4, 210), fill=accent, width=2)
            section(323, '02', request, 1)
            for j, pair in enumerate(zip(paths[8::2], paths[9::2])):
                y = 361 + j*68
                accent, pale = COLORS[1]
                draw.rounded_rectangle((pad, y, w-pad, y+58), radius=11, fill=pale, outline=accent, width=2)
                text(pad+12, y+13, pair[0], 22, True, accent, w//2-3)
                text(w//2+3, y+16, pair[1], 18, False, ink, w-pad-8)
                if j < 2:
                    x = w//2
                    draw.line((x, y+59, x, y+66), fill=accent, width=2)
                    draw.line((x-4, y+62, x, y+66, x+4, y+62), fill=accent, width=2)
    else:
        section(22, '03', check_title, 2)
        text(pad, 72, check_note, 24, False, right=w-pad)
        triples = [(f'{j+1}  {checks[3*j]}', checks[3*j+1], checks[3*j+2]) for j in range(3)]
        if wide:
            row(130, 3, 149, 2, triples)
        else:
            for j, item in enumerate(triples):
                y = 115+j*145
                card((pad, y, w-pad, y+110), 2, *item)
    return picture


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--output', type=Path, default=HERE.parents[1] / 'frontend/public/images/blog' / SLUG)
    output = cli.parse_args().output
    output.mkdir(parents=True, exist_ok=True)
    total = 0
    for kind in ('paths', 'checks'):
        for locale in LABELS:
            for width, canvas in SIZES.items():
                target = output / f'{kind}.{locale}-{width}.jpg'
                im = render(locale, kind, canvas)
                limit = (65 if width == 560 else 50)*1024
                for quality in range(79, 54, -2):
                    im.save(target, quality=quality, progressive=True, optimize=True, subsampling=0)
                    if target.stat().st_size <= limit:
                        break
                count = target.stat().st_size
                if count > limit:
                    raise ValueError(f'{target.name}: {count} > {limit}')
                total += count
                print(f'{target.name}: {canvas[0]}×{canvas[1]} {count} bytes')
    if total > int(.97*1024*1024):
        raise ValueError(f'Article image budget exceeded: {total} bytes')
    print(f'Total: {total} bytes')


if __name__ == '__main__':
    main()
