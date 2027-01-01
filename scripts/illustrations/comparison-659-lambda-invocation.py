"""Render the owner-approved issue #659 invocation paths, in three responsive layouts."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SLUG = 'lambda-invocation-modes'
PAPER, INK, WHITE = '#FFFAF0', '#1B2E39', '#FFFFFF'
COLORS = ('#0D766E', '#1D5C9C', '#9A3412')
TINTS = ('#DDF3EC', '#E2EEF9', '#FBE9DE')
EDGE = '#D6D0BC'
FONT_DIR = Path('/usr/share/fonts/opentype/noto')
SIZES = {240: (480, 640), 288: (576, 584), 560: (1120, 440)}
COPY = {
    'zh': ('誰接手事件？', ['1 同步呼叫', '2 非同步呼叫', '3 事件來源映射'],
           [['呼叫端', 'Lambda', '回應'], ['呼叫端', '內部\n佇列', 'Lambda'], ['SQS／\n串流', '輪詢器', 'Lambda']],
           ['等待回應', '202 ≠ 完成', '輪詢來源']),
    'ja': ('誰がイベントを受け取る？', ['1 同期呼び出し', '2 非同期呼び出し', '3 イベントソースマッピング'],
           [['呼出元', 'Lambda', '応答'], ['呼出元', '内部\nキュー', 'Lambda'], ['SQS／\nストリーム', 'ポーラー', 'Lambda']],
           ['応答を待つ', '202 ≠ 完了', 'ソースを取得']),
    'en': ('Who handles the event?', ['1 Synchronous', '2 Asynchronous', '3 Event source mapping'],
           [['Caller', 'Lambda', 'Reply'], ['Caller', 'Internal\nqueue', 'Lambda'], ['SQS /\nstream', 'Poller', 'Lambda']],
           ['Wait for reply', '202 ≠ done', 'Poll source']),
}


def draw(locale, pxw, pxh):
    w, h = pxw / 2, pxh / 2
    wide = w == 560
    im = Image.new('RGB', (pxw, pxh), PAPER)
    d = ImageDraw.Draw(im)
    title, headers, nodes, notes = COPY[locale]

    def font(size, bold=False):
        return ImageFont.truetype(str(FONT_DIR / ('NotoSansCJK-Bold.ttc' if bold else 'NotoSansCJK-Regular.ttc')), size * 2, index=3 if locale == 'zh' else 0)

    def p(*coords):
        return tuple(round(v * 2) for v in coords)

    def rect(x, y, x2, y2, radius, fill, outline=EDGE):
        d.rounded_rectangle(p(x, y, x2, y2), radius=radius * 2, fill=fill, outline=outline, width=2)

    def tx(x, y, label, size=16, bold=False, color=INK, anchor='mm'):
        d.multiline_text(p(x, y), label, font=font(size, bold), fill=color, anchor=anchor, align='center', spacing=0)

    def arrow(x0, y0, x1, y1, color):
        d.line(p(x0, y0, x1, y1), fill=color, width=4)
        if x0 == x1:
            triangle = [p(x1, y1), p(x1 - 4, y1 - 5), p(x1 + 4, y1 - 5)]
        else:
            triangle = [p(x1, y1), p(x1 - 5, y1 - 4), p(x1 - 5, y1 + 4)]
        d.polygon(triangle, fill=color)

    tx(w / 2, 16, title, 18 if wide else 17, True)
    if wide:
        gap, card = 8, (w - 32) / 3
        for i, color in enumerate(COLORS):
            x = 8 + i * (card + gap)
            rect(x, 37, x + card, h - 8, 8, TINTS[i])
            label = headers[i]
            if i == 2:
                label = {'zh': label, 'ja': '3 イベントソース\nマッピング', 'en': '3 Event source\nmapping'}[locale]
            tx(x + card / 2, 56, label, 16, True)
            for j, label in enumerate(nodes[i]):
                y = 82 + 33 * j
                # Desktop nodes have room for a single line.
                label = label.replace('\n', ' ' if locale in ('en', 'zh') else '')
                rect(x + 12, y, x + card - 12, y + 26, 10 if label == 'Lambda' else 5, TINTS[i] if label == 'Lambda' else WHITE, color)
                tx(x + card / 2, y + 13, label, 16, label == 'Lambda')
                if j < 2:
                    arrow(x + card / 2, y + 27, x + card / 2, y + 32, color)
            tx(x + card / 2, 192, notes[i], 15, True, color)
    else:
        start, gap = 32, 4
        laneh = (h - start - 7 - 2 * gap) / 3
        for i, color in enumerate(COLORS):
            y = start + i * (laneh + gap)
            rect(4, y, w - 4, y + laneh, 7, TINTS[i])
            tx(11, y + 8, headers[i], 16, True, INK, 'lt')
            # Only add a note when it fits without covering the lane label.
            if i == 1 and (d.textlength(headers[i], font=font(16, True)) + d.textlength(notes[i], font=font(15, True))) / 2 + 27 <= w:
                tx(w - 10, y + 8, notes[i], 15, True, color, 'rt')
            nw = (w - 20 - 24) / 3
            top, bottom = y + 28, y + laneh - 6
            for j, label in enumerate(nodes[i]):
                x = 10 + j * (nw + 12)
                if locale == 'ja' and w == 240 and i == 2 and j == 0:
                    label = 'SQS／\nストリ\nーム'
                rect(x, top, x + nw, bottom, 10 if label == 'Lambda' else 5, TINTS[i] if label == 'Lambda' else WHITE, color)
                tx(x + nw / 2, (top + bottom) / 2, label, 16, label == 'Lambda')
                if j < 2:
                    arrow(x + nw + 1, (top + bottom) / 2, x + nw + 11, (top + bottom) / 2, color)
    return im


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'frontend/public/images/comparisons' / SLUG)
    output = parser.parse_args().output
    output.mkdir(parents=True, exist_ok=True)
    for locale in COPY:
        for css_width, (w, h) in SIZES.items():
            target = output / f'event-paths.{locale}-{css_width}.jpg'
            im = draw(locale, w, h)
            cap = (65 if css_width == 560 else 50) * 1024
            for quality in range(79, 54, -2):
                im.save(target, quality=quality, subsampling=0, optimize=True, progressive=True)
                if target.stat().st_size <= cap:
                    break
            assert target.stat().st_size <= cap, (target.name, target.stat().st_size, cap)
            print(target.name, w, h, target.stat().st_size)


if __name__ == '__main__':
    main()
