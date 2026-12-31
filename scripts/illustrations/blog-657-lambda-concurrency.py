"""Rebuild the approved #657 mock layouts as bounded progressive 4:4:4 JPEGs."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'frontend/public/images/blog/lambda-concurrency-reserved-provisioned-sqs'
FONTS = Path('/usr/share/fonts/opentype/noto')
PAPER = '#FFFAF0'
INK = '#1B2E39'
TEAL = '#12695F'
GREEN = '#DDF3EC'
BLUE = '#1D5C9C'
PALE = '#E2EEF9'
RUST = '#9A3412'
PINK = '#FBE9DE'
EDGE = '#CFC6B0'
SIZES = {240: (480, 640), 288: (576, 584), 560: (1120, 440)}
COPY = {
    'zh': {
        'status': 'StatusApi（例）', 'reserved': '保留並行 24',
        'ready': '預先初始化 20', 'room': '按需空間 4',
        'overflow': '第 25 個並行請求', 'throttle': '限流',
        'worker_title': '兩條佇列，共用一個上限', 'q1': '標準佇列 A', 'q2': '標準佇列 B',
        'max1': '上限 12', 'max2': '上限 8', 'worker': 'OrderWorker',
        'worker_limit': '保留並行 20', 'api': '合作方 API', 'api_limit': '同時呼叫 ≤ 20',
        'waiting': '其餘訊息等待',
    },
    'ja': {
        'status': 'StatusApi（例）', 'reserved': '予約済み同時実行 24',
        'ready': '初期化済み 20', 'room': 'オンデマンド枠 4',
        'overflow': '25 件目の同時リクエスト', 'throttle': 'スロットリング',
        'worker_title': '2 つのキュー、共通の上限', 'q1': '標準キュー A', 'q2': '標準キュー B',
        'max1': '上限 12', 'max2': '上限 8', 'worker': 'OrderWorker',
        'worker_limit': '予約済み同時実行 20', 'api': '連携先 API', 'api_limit': '同時呼び出し ≤ 20',
        'waiting': '残りはキューで待機',
    },
    'en': {
        'status': 'StatusApi (example)', 'reserved': 'Reserved: 24',
        'ready': 'Pre-initialized: 20', 'room': 'On-demand room: 4',
        'overflow': '25th in-flight request', 'throttle': 'Throttle',
        'worker_title': 'Two queues, one ceiling', 'q1': 'Queue A', 'q2': 'Queue B',
        'max1': 'Max 12', 'max2': 'Max 8', 'worker': 'OrderWorker',
        'worker_limit': 'Reserved: 20', 'api': 'Partner API', 'api_limit': '≤ 20 in flight',
        'waiting': 'Other messages wait',
    },
}


def render(fig, loc, wpx, hpx):
    """Draw at 2× effective CSS dimensions; coordinates use CSS pixels."""
    w, h = wpx / 2, hpx / 2
    img = Image.new('RGB', (wpx, hpx), PAPER)
    d = ImageDraw.Draw(img)
    c = COPY[loc]

    def p(*coords):
        return tuple(round(x * 2) for x in coords)

    def font(size, bold=False):
        return ImageFont.truetype(str(FONTS / ('NotoSansCJK-Bold.ttc' if bold else 'NotoSansCJK-Regular.ttc')), size * 2, index=3 if loc == 'zh' else 0)

    def txt(x, y, s, size=16, bold=False, color=INK, anchor='mm', maxw=None):
        f = font(size, bold)
        if maxw is not None:
            assert d.textlength(s, font=f) <= maxw * 2, (fig, loc, w, s, d.textlength(s, font=f) / 2, maxw)
        d.text(p(x, y), s, font=f, fill=color, anchor=anchor)

    def rect(x, y, x2, y2, fill, outline=EDGE, r=7, stroke=1):
        d.rounded_rectangle(p(x, y, x2, y2), radius=r * 2, fill=fill, outline=outline, width=stroke * 2)

    def line(*coords, color=INK, width=2):
        d.line(p(*coords), fill=color, width=width * 2)

    def arrowright(x, y, color=TEAL):
        d.polygon([p(x, y), p(x - 6, y - 5), p(x - 6, y + 5)], fill=color)

    def arrowdown(x, y, color=TEAL):
        d.polygon([p(x, y), p(x - 5, y - 6), p(x + 5, y - 6)], fill=color)

    def slot(x, y, z, ready):
        if ready:
            rect(x, y, x + z, y + z, GREEN, TEAL, r=3, stroke=1)
            line(x + z * .22, y + z * .52, x + z * .4, y + z * .69, x + z * .78, y + z * .30, color=TEAL, width=2)
        else:
            rect(x, y, x + z, y + z, PAPER, BLUE, r=3)
            for a, b, e, f in [(x + 4, y, x + z - 4, y), (x + 4, y + z, x + z - 4, y + z)]:
                for at in range(round(a), round(e), 5):
                    line(at, b, min(at + 2, e), f, color=BLUE, width=2)
            line(x + z * .27, y + z * .5, x + z * .73, y + z * .5, color=BLUE)

    def qicon(x, y, z=9, n=4):
        for j in range(n):
            xx = x + j * (z + 3)
            rect(xx, y, xx + z, y + z, PALE, BLUE, r=2)

    if fig == 'capacity':
        txt(w / 2, 18, c['status'], 18, True, maxw=w - 14)
        if w == 560:
            x, y, x2, y2 = 16, 39, 334, 204
            rect(x, y, x2, y2, '#F7F2E5', TEAL, stroke=2)
            txt((x + x2) / 2, 54, c['reserved'], 16, True, TEAL, maxw=x2 - x - 16)
            z, gap = 23, 6
            gx, gy = (x + x2 - (8 * z + 7 * gap)) / 2, 70
            for i in range(24):
                slot(gx + (i % 8) * (z + gap), gy + (i // 8) * (z + gap), z, i < 20)
            txt(x + 15, 174, c['ready'], 16, False, TEAL, 'lm', maxw=153)
            txt(x2 - 12, 191, c['room'], 16, False, BLUE, 'rm', maxw=x2 - x - 20)
            line(350, 120, 335, 120, color=RUST)
            d.polygon([p(336, 120), p(342, 115), p(342, 125)], fill=RUST)
            line(348, 113, 359, 127, color=RUST, width=3)
            line(348, 127, 359, 113, color=RUST, width=3)
            rect(368, 83, 550, 159, PINK, RUST)
            ov = {'en': ['25th in-flight', 'request'], 'ja': ['25 件目の', '同時リクエスト'], 'zh': ['第 25 個', '並行請求']}[loc]
            txt(459, 99, ov[0], 16, True, RUST, maxw=172)
            txt(459, 118, ov[1], 16, True, RUST, maxw=172)
            txt(459, 143, c['throttle'], 16, True, RUST, maxw=172)
        else:
            x, y, x2, y2 = 7, 36, w - 7, h - 60
            rect(x, y, x2, y2, '#F7F2E5', TEAL, stroke=2)
            txt(w / 2, y + 15, c['reserved'], 16, True, TEAL, maxw=w - 30)
            z, gap = (25 if w == 240 else 24), 5
            gx, gy = (w - (6 * z + 5 * gap)) / 2, y + 31
            for i in range(24):
                slot(gx + (i % 6) * (z + gap), gy + (i // 6) * (z + gap), z, i < 20)
            yy = gy + 4 * (z + gap) + 3
            slot(17, yy - 3, 15, True)
            txt(38, yy + 4, c['ready'], 16, False, TEAL, 'lm', maxw=w - 53)
            slot(17, yy + 20, 15, False)
            txt(38, yy + 27, c['room'], 16, False, BLUE, 'lm', maxw=w - 53)
            rect(7, h - 51, w - 7, h - 7, PINK, RUST)
            line(18, h - 36, 28, h - 26, color=RUST, width=3)
            line(18, h - 26, 28, h - 36, color=RUST, width=3)
            txt(w / 2 + 7, h - 36, c['overflow'], 16, True, RUST, maxw=w - 38)
            txt(w / 2 + 7, h - 17, c['throttle'], 16, True, RUST, maxw=w - 38)
    else:
        txt(w / 2, 18, c['worker_title'], 18, True, maxw=w - 14)
        if w == 560:
            for i, y in enumerate((44, 119)):
                rect(9, y, 153, y + 60, PALE, BLUE)
                txt(81, y + 13, c['q1' if i == 0 else 'q2'], 16, True, maxw=136)
                qicon(22, y + 26, 10, 4)
                txt(132, y + 32, c['max1' if i == 0 else 'max2'], 16, True, BLUE, 'rm', maxw=57)
                line(153, y + 30, 166, y + 30, 166, 111, color=BLUE)
            line(166, 111, 188, 111, color=BLUE)
            arrowright(188, 111, BLUE)
            rect(190, 64, 369, 156, GREEN, TEAL, stroke=2)
            txt(279.5, 81, c['worker'], 16, True, maxw=162)
            txt(279.5, 102, c['worker_limit'], 16, True, TEAL, maxw=164)
            for j in range(20):
                x = 211 + (j if j < 12 else j - 12) * 11
                y = 121 if j < 12 else 134
                rect(x, y, x + 9, y + 9, PALE if j < 12 else GREEN, BLUE if j < 12 else TEAL, r=2)
            line(369, 111, 400, 111, color=TEAL)
            arrowright(400, 111)
            rect(403, 64, 550, 156, '#FFF4DF', RUST)
            txt(476.5, 86, c['api'], 16, True, maxw=139)
            for j in range(4):
                rect(427 + j * 25, 112, 446 + j * 25, 125, PINK, RUST, r=2)
            txt(476.5, 142, c['api_limit'], 15, True, RUST, maxw=139)
            txt(81, 194, c['waiting'], 16, False, BLUE, maxw=162)
        else:
            mid = w / 2
            x1, x2, right = 7, mid + 4, w - 7
            qy = 37
            qbot = qy + (70 if w == 240 else 62)
            for i, (a, b) in enumerate(((x1, mid - 4), (x2, right))):
                rect(a, qy, b, qbot, PALE, BLUE)
                txt((a + b) / 2, qy + 16, c['q1' if i == 0 else 'q2'], 16, True, maxw=b - a - 7)
                qicon((a + b) / 2 - 28, qy + 31, 10, 4)
                txt((a + b) / 2, qbot - 13, c['max1' if i == 0 else 'max2'], 16, True, BLUE, maxw=b - a - 8)
            ymerge = qbot + 15
            line((x1 + mid - 4) / 2, qbot, (x1 + mid - 4) / 2, ymerge, mid, ymerge, color=BLUE)
            line((x2 + right) / 2, qbot, (x2 + right) / 2, ymerge, mid, ymerge, mid, ymerge + 12, color=BLUE)
            arrowdown(mid, ymerge + 17, BLUE)
            wt, wb = ymerge + 19, ymerge + 79
            rect(22, wt, w - 22, wb, GREEN, TEAL, stroke=2)
            txt(mid, wt + 14, c['worker'], 16, True, maxw=w - 55)
            txt(mid, wt + 35, c['worker_limit'], 16, True, TEAL, maxw=w - 50)
            for j in range(20):
                x = mid - 78 + j * 8
                rect(x, wb - 12, x + 6, wb - 5, PALE if j < 12 else GREEN, BLUE if j < 12 else TEAL, r=1)
            line(mid, wb, mid, wb + 14, color=TEAL)
            arrowdown(mid, wb + 16)
            at, ab = wb + 19, h - 30
            rect(22, at, w - 22, ab, '#FFF4DF', RUST)
            txt(mid, at + 12, c['api'], 16, True, maxw=w - 55)
            txt(mid, ab - 10, c['api_limit'], 15, True, RUST, maxw=w - 60)
            txt(mid, h - 14, c['waiting'], 16, False, BLUE, maxw=w - 14)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for fig in ('capacity', 'queues'):
        for loc in ('zh', 'ja', 'en'):
            for size, (w, h) in SIZES.items():
                image = render(fig, loc, w, h)
                dest = OUT / f'{fig}.{loc}-{size}.jpg'
                ceiling = (65 if size == 560 else 50) * 1024
                for quality in range(96, 39, -1):
                    image.save(dest, format='JPEG', quality=quality, subsampling=0, progressive=True, optimize=True)
                    if dest.stat().st_size <= ceiling:
                        break
                else:
                    raise ValueError(f'Cannot meet approved budget: {dest}')
                total += dest.stat().st_size
                print(dest.name, dest.stat().st_size, quality)
    assert total <= 0.97 * 1024 * 1024, total
    print(f'Total: {total} bytes')


if __name__ == '__main__':
    main()
