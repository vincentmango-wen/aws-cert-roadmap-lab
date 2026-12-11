#!/usr/bin/env python3
"""Regenerate the four localized editorial illustrations (Python 3 + Pillow).

Run from any directory: python3 scripts/illustrations/lambda-durable-execution.py
Use --noto-otc to point at the official static Regular Super OTC when not
installed as /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc. Select
Noto Sans CJK TC for zh and Noto Sans CJK JP for ja and en (Latin glyphs).
Use release 2.004: https://github.com/notofonts/noto-cjk/releases/tag/Sans2.004
Font license: SIL OFL 1.1,
https://github.com/notofonts/noto-cjk/blob/main/Sans/LICENSE
The source font is not bundled. The shape artwork and copy below are editable
and original; no external illustration assets or frontend build steps are used.
The checked-in JPEGs were generated with Pillow 13.0.0.
"""
import argparse
import math
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SLUG = "lambda-durable-execution-pause-resume"
OUTPUT = Path(__file__).resolve().parents[2] / "frontend/public/images/blog" / SLUG
SIZES = {240: 320, 288: 292, 560: 220}
SCALE = 2
TYPE_SIZE = 16 * SCALE
LEADING = 21 * SCALE

COPY = {
    "zh": {
        "scenario": (
            "報表供應商出錯",
            (
                "批次準備報表 REPORT-1042。",
                "供應商出錯，重送可能重複。",
                "值班人員只暫停這筆；其他執行照常啟動。",
            ),
        ),
        "pause-states": (
            "何時才真的暫停？",
            (
                "函式執行中：RUNNING 進入 PAUSING。",
                "到下一個 checkpoint 才會是 PAUSED。",
                "之後可選擇恢復或停止。",
            ),
        ),
        "checkpoint-replay": (
            "恢復後，從哪裡繼續？",
            (
                "從 handler 開頭重播。",
                "已有 checkpoint 就取用結果。",
                "未記錄的外部送件，沿用同一冪等鍵查詢或去重。",
            ),
        ),
        "operator-decisions": (
            "值班人員怎麼判斷？",
            (
                "已恢復：恢復同一筆執行。",
                "還沒好：繼續暫停，或停止。",
                "只有終態且不再需要紀錄才刪除。",
            ),
        ),
    },
    "en": {
        "scenario": (
            "The report provider fails",
            (
                "The batch prepares REPORT-1042.",
                "Delivery errors; retries risk duplicates.",
                "Pause only this run. Others can still start.",
            ),
        ),
        "pause-states": (
            "When does it actually pause?",
            (
                "Active invocation: RUNNING → PAUSING.",
                "It reaches PAUSED at the next checkpoint.",
                "Then choose Resume or Stop.",
            ),
        ),
        "checkpoint-replay": (
            "What happens on replay?",
            (
                "Start at the handler entry.",
                "Reuse saved checkpoint results.",
                "Unrecorded send? Check or deduplicate with the same idempotency key.",
            ),
        ),
        "operator-decisions": (
            "The operator’s call",
            (
                "Provider back? Resume the same execution.",
                "Still down? Stay paused or stop.",
                "Delete only when terminal and records are no longer needed.",
            ),
        ),
    },
    "ja": {
        "scenario": (
            "レポートの送信先に障害",
            (
                "バッチが REPORT-1042 を準備。",
                "送信エラー。再送すると重複のおそれ。",
                "対象の実行だけ一時停止。ほかの実行は開始できる。",
            ),
        ),
        "pause-states": (
            "いつ一時停止する？",
            (
                "呼び出し中：RUNNING から PAUSING へ。",
                "次のチェックポイントで PAUSED へ。",
                "その後は再開または停止を選べる。",
            ),
        ),
        "checkpoint-replay": (
            "再開時のリプレイ",
            (
                "ハンドラーの先頭から実行。",
                "記録済みの結果は再利用。",
                "未記録の外部送信は同じ冪等キーで照会・重複排除。",
            ),
        ),
        "operator-decisions": (
            "運用担当者の判断",
            (
                "復旧済み：同じ実行を再開。",
                "未復旧：一時停止を継続、または停止。",
                "終端状態で記録が不要な場合に限り削除。",
            ),
        ),
    },
}

INK = "#1b2e39"
LINE = "#2d4151"
PAPER = "#fffaf0"
CREAM = "#fff0d4"
PINK = "#f39a80"
RED = "#b94239"
TEAL = "#24817a"
MINT = "#bde0c9"
GOLD = "#f6ca70"
OCHRE = "#bc7e31"
BLUE = "#80a7c9"
LILAC = "#c3beda"
SKIN = "#ffc596"
WHITE = "#fffdf8"


class Art:
    """Small design-coordinate canvas composited into the native-resolution image."""

    def __init__(self, image, box):
        self.draw = ImageDraw.Draw(image)
        x, y, width, height = box
        self.scale = min(width / 440, height / 240)
        self.x = x + (width - 440 * self.scale) / 2
        self.y = y + (height - 240 * self.scale) / 2

    def point(self, x, y):
        return (round(self.x + x * self.scale), round(self.y + y * self.scale))

    def bounds(self, box):
        return (*self.point(*box[:2]), *self.point(*box[2:]))

    def pen(self, width):
        return max(1, round(width * self.scale))

    def path(self, points, fill=LINE, width=3):
        self.draw.line([self.point(*p) for p in points], fill=fill, width=self.pen(width), joint="curve")

    def poly(self, points, fill, outline=LINE, width=2):
        self.draw.polygon(
            [self.point(*p) for p in points], fill=fill, outline=outline, width=self.pen(width)
        )

    def ellipse(self, box, fill, outline=None, width=2):
        self.draw.ellipse(self.bounds(box), fill=fill, outline=outline, width=self.pen(width))

    def arc(self, box, start, end, fill=LINE, width=2):
        self.draw.arc(self.bounds(box), start, end, fill=fill, width=self.pen(width))

    def rounded(self, box, radius, fill, outline=None, width=2):
        self.draw.rounded_rectangle(
            self.bounds(box), radius=self.pen(radius), fill=fill, outline=outline, width=self.pen(width)
        )

    def dot(self, x, y, r, fill):
        self.ellipse((x - r, y - r, x + r, y + r), fill)

    def glint(self, x, y, size, fill):
        self.path([(x - size, y), (x + size, y)], fill, 2)
        self.path([(x, y - size), (x, y + size)], fill, 2)

    def backdrop(self, tint):
        self.ellipse((19, 13, 419, 224), tint)
        self.ellipse((70, 188, 388, 223), "#efd6b4")
        for x, y, radius in ((39, 109, 3), (405, 113, 3), (83, 49, 2), (361, 32, 3), (29, 179, 2)):
            self.dot(x, y, radius, OCHRE)
        self.glint(56, 57, 7, OCHRE)
        self.glint(383, 157, 6, OCHRE)
        self.arc((31, 191, 411, 232), 18, 164, OCHRE, 2)

    def report(self, x, y, width, height, checked=False):
        # Perspective edges and the folded corner make this a paper report,
        # not a chart node. No glyphs in the artwork exceed the caption font.
        points = [(x+7, y), (x+width-15, y+6), (x+width, y+26),
                  (x+width-9, y+height), (x, y+height-5)]
        self.poly([(a+5, b+5) for a, b in points], "#c79f71", None)
        self.poly(points, WHITE)
        self.poly([(x+width-15, y+6), (x+width-17, y+26), (x+width, y+26)], CREAM)
        self.path([(x+19, y+21), (x+width-26, y+23)], TEAL, 4)
        self.path([(x+18, y+32), (x+width-32, y+34)], BLUE, 2)
        baseline = y + height - 19
        for idx, (tall, color) in enumerate(((13, GOLD), (25, BLUE), (19, PINK), (32, MINT))):
            left = x + 18 + idx * 13
            self.path([(left, baseline), (left+1, baseline-tall)], color, 7)
        self.path([(x+14, baseline+4), (x+width-18, baseline+5)], LINE, 2)
        if checked:
            self.dot(x + width - 1, y + height - 12, 21, TEAL)
            self.path(
                [(x+width-11, y+height-11), (x+width-4, y+height-5), (x+width+9, y+height-19)],
                WHITE,
                4,
            )

    def operator(self, x, y, decision=False):
        # Broad shoulder silhouette; swept hair, headphones, bent elbow.
        self.poly([(x+1,y+127),(x+10,y+107),(x+31,y+93),(x+54,y+84),
                   (x+77,y+85),(x+100,y+99),(x+119,y+126),(x+121,y+144),(x,y+144)], TEAL)
        self.rounded((x+53,y+70,x+76,y+99), 9, SKIN, LINE)
        self.ellipse((x+27,y+10,x+90,y+85), SKIN, LINE, 3)
        self.poly([(x+27,y+59),(x+23,y+34),(x+29,y+14),(x+43,y+6),(x+65,y+4),
                   (x+84,y+11),(x+94,y+22),(x+90,y+37),(x+78,y+26),(x+64,y+40),
                   (x+42,y+45),(x+39,y+62)], INK)
        self.arc((x+23,y+12,x+88,y+76), 185, 350, BLUE, 4)
        self.rounded((x+20,y+42,x+34,y+66), 5, GOLD, LINE)
        self.rounded((x+83,y+38,x+94,y+57), 4, GOLD, LINE)
        self.arc((x+63,y+48,x+94,y+72), 355, 105, LINE, 2)
        self.dot(x+73, y+71, 3, INK)
        self.dot(x+55, y+51, 2.4, INK)
        self.dot(x+72, y+48, 2.4, INK)
        self.arc((x+53,y+55,x+65,y+65), 15, 135, RED, 2)
        self.path([(x+20,y+144),(x+30,y+125),(x+41,y+121)], MINT, 3)
        if decision:
            self.path([(x+105,y+138),(x+104,y+114),(x+86,y+88),(x+72,y+77)], LINE, 13)
            self.path([(x+105,y+138),(x+104,y+114),(x+86,y+88),(x+72,y+77)], SKIN, 9)
            self.dot(x+73, y+78, 5, SKIN)

    def envelope(self, x, y, width, height, tone):
        self.rounded((x, y, x+width, y+height), 7, tone, LINE)
        self.path([(x+2,y+height-4),(x+width/2,y+height/2),(x+width-2,y+height-4)], LINE, 2)
        self.path([(x+2,y+3),(x+width/2,y+height*.64),(x+width-2,y+3)], LINE, 2)


def scenario(a):
    a.backdrop("#f6ddd0")
    a.report(35, 76, 95, 111)
    a.operator(139, 45)
    a.poly([(199,146),(290,146),(277,198),(184,198)], BLUE)
    a.poly([(184,198),(277,198),(289,205),(182,205),(171,202)], LINE)
    a.dot(236, 173, 6, WHITE)
    a.ellipse((311,49,372,107), WHITE)
    a.ellipse((332,26,387,101), WHITE)
    a.ellipse((366,51,411,107), WHITE)
    a.rounded((310,70,411,111), 18, WHITE)
    a.arc((311,49,370,110), 77, 265)
    a.arc((326,26,387,100), 201, 326)
    a.arc((369,51,411,111), 258, 92)
    a.path([(339,112),(389,112)], LINE, 2)
    a.poly([(366,66),(347,98),(363,98),(352,130),(385,94),(368,94),(380,66)], PINK, RED)
    a.envelope(302, 141, 68, 44, GOLD)
    a.arc((289,124,388,201), 286, 343, OCHRE)


def pause_states(a):
    a.backdrop("#f3e1bd")
    a.ellipse((147,35,301,188), "#cbad83")
    a.ellipse((140,24,294,178), GOLD, LINE, 3)
    a.ellipse((152,36,282,166), WHITE, OCHRE, 2)
    recent = (217, 101)
    for step in range(12):
        angle = step * math.pi / 6
        first = (recent[0] + 53 * math.sin(angle), recent[1] + 53 * math.cos(angle))
        last = (recent[0] + 60 * math.sin(angle), recent[1] + 60 * math.cos(angle))
        a.path([first, last], LINE, 3 if step % 3 == 0 else 2)
    a.path([(215,67),(217,101),(250,117)], TEAL, 6)
    a.dot(217, 101, 5, INK)
    a.arc((118,20,311,203), 67, 134, OCHRE, 2)
    # Torn-edge notes with play, waiting, and pause. The clock is the focal point.
    a.poly([(48,117),(113,108),(124,166),(115,174),(105,169),(96,175),
            (87,171),(78,177),(56,179)], MINT)
    a.poly([(72,130),(73,156),(101,139)], TEAL, None)
    a.poly([(298,124),(364,112),(373,173),(358,181),(304,184)], PINK)
    a.path([(322,137),(324,164)], RED, 7)
    a.path([(344,133),(347,159)], RED, 7)
    a.poly([(313,43),(373,51),(367,102),(310,95)], LILAC)
    for x in (325,339,353):
        a.dot(x, 74+(x-325)/20, 3, INK)
    a.path([(341,47),(362,50)], OCHRE, 6)


def checkpoint_replay(a):
    a.backdrop("#dce9d6")
    a.report(87, 69, 101, 121)
    a.report(109, 59, 105, 125, checked=True)
    a.arc((72,31,242,209), 182, 313, TEAL, 5)
    a.poly([(230,59),(213,58),(224,77)], TEAL, None)
    a.envelope(271, 81, 93, 63, LILAC)
    a.envelope(259, 99, 93, 63, CREAM)
    a.ellipse((302,163,346,206), MINT, LINE, 2)
    a.ellipse((316,174,329,188), None, INK, 3)
    a.path([(330,185),(370,184),(370,193),(361,194),(361,199),(352,199),(352,188)], INK, 3)
    a.path([(93,210),(118,214),(131,214)], OCHRE, 2)
    a.glint(247, 73, 10, OCHRE)


def operator_decisions(a):
    a.backdrop("#e5e0ef")
    a.report(50, 102, 94, 100)
    a.operator(153, 56, decision=True)
    a.poly([(300,46),(355,38),(370,90),(309,104)], MINT)
    a.path([(323,70),(333,78),(347,59)], TEAL, 5)
    a.poly([(327,107),(387,108),(390,153),(340,159)], PINK)
    a.path([(348,121),(349,145)], RED, 5)
    a.path([(368,121),(369,145)], RED, 5)
    a.rounded((82,48,136,77), 5, GOLD, LINE, 2)
    a.poly([(94,76),(91,90),(108,76)], GOLD)
    for x in (94,109,123):
        a.dot(x, 63, 2, INK)
    a.poly([(313,178),(354,178),(348,209),(320,209)], "#f7e7d2")
    a.path([(310,178),(357,178)], LINE, 4)
    a.path([(323,171),(342,171)], LINE, 3)
    a.path([(326,186),(328,201)], OCHRE, 2)
    a.path([(341,186),(339,201)], OCHRE, 2)


ARTWORK = {
    "scenario": scenario,
    "pause-states": pause_states,
    "checkpoint-replay": checkpoint_replay,
    "operator-decisions": operator_decisions,
}


def tokens(copy, locale):
    if locale == "en":
        return copy.split()
    # Allow CJK line breaks without splitting Latin state names or report IDs.
    words = []
    word = ""
    for char in copy:
        if char.isascii() and not char.isspace():
            word += char
        else:
            if word:
                words.append(word)
                word = ""
            words.append(char)
    if word:
        words.append(word)
    units = []
    for token in words:
        if token in "，。；：、？！）〕」』】〉》々" and units:
            units[-1] += token
        else:
            units.append(token)
    return units


def wrap(draw, copy, font, width, locale):
    line = ""
    lines = []
    for word in tokens(copy, locale):
        sep = " " if locale == "en" and line else ""
        trial = line + sep + word
        will_fit = draw.textlength(trial, font=font) <= width
        if not will_fit and line:
            lines.append(line.rstrip())
            line = word.lstrip()
        else:
            line = trial
    lines.append(line.rstrip())
    return lines


def render(locale, scene, width, height, font):
    image = Image.new("RGB", (width * SCALE, height * SCALE), PAPER)
    draw = ImageDraw.Draw(image)
    if width == 560:
        artwork_box = (6*SCALE, 9*SCALE, 258*SCALE, 202*SCALE)
        x, y = 267*SCALE, 19*SCALE
    else:
        artwork_box = (0, 0, image.width, 122*SCALE)
        x, y = 16*SCALE, 124*SCALE

    # Antialias hand-drawn contours separately; set the type at its exact
    # native size instead of rescaling captions with the scene artwork.
    art_x, art_y, art_width, art_height = artwork_box
    art_layer = Image.new("RGB", (2 * art_width, 2 * art_height), PAPER)
    ARTWORK[scene](Art(art_layer, (0, 0, art_layer.width, art_layer.height)))
    image.paste(
        art_layer.resize((art_width, art_height), Image.Resampling.LANCZOS),
        (art_x, art_y),
    )
    title, notes = COPY[locale][scene]

    def paint(lines, left, top, fill):
        for line in lines:
            bounds = draw.textbbox((left, top), line, font=font, anchor="lt")
            if bounds[2] > image.width - 10*SCALE or bounds[3] > image.height - 8*SCALE:
                raise ValueError(f"Caption doesn't fit {locale}/{scene}/{width}: {line!r} {bounds}")
            draw.text((left, top), line, fill=fill, font=font, anchor="lt")
            top += LEADING
        return top

    right = image.width - 14*SCALE
    y = paint(wrap(draw, title, font, right-x, locale), x, y, "#1d5a56")
    draw.line((x, y + 2*SCALE, right, y + 2*SCALE), fill="#e4ba85", width=SCALE)
    y += 10*SCALE
    text_x = x + 13*SCALE
    for note in notes:
        draw.ellipse((x, y+5*SCALE, x+5*SCALE, y+10*SCALE), fill=OCHRE)
        y = paint(wrap(draw, note, font, right-text_x, locale), text_x, y, INK)
        y += 3*SCALE

    return image


def mobile_quantization():
    # Keep full 4:4:4 sampling. Spend more bits on luminance (letter strokes)
    # than on chroma detail in the spot colors.
    reference = BytesIO()
    Image.new("RGB", (8, 8)).save(reference, format="JPEG", quality=82, subsampling=0)
    reference.seek(0)
    with Image.open(reference) as jpeg:
        luminance, chroma = jpeg.quantization[0], jpeg.quantization[1]
    return [luminance, [min(255, 2 * level) for level in chroma]]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--noto-otc", type=Path,
        default=Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
        help="Noto Sans CJK Regular Super OTC, release 2.004",
    )
    parser.add_argument("--output", type=Path, default=OUTPUT, help="JPEG output directory")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    mobile_tables = mobile_quantization()
    for locale in COPY:
        face = 3 if locale == "zh" else 0
        font = ImageFont.truetype(args.noto_otc, TYPE_SIZE, index=face)
        family = "Noto Sans CJK TC" if locale == "zh" else "Noto Sans CJK JP"
        if font.getname() != (family, "Regular"):
            raise ValueError(f"Expected {family} Regular, got {font.getname()}")
        for scene in ARTWORK:
            for width, height in SIZES.items():
                image = render(locale, scene, width, height, font)
                dest = args.output / f"{scene}.{locale}-{width}.jpg"
                compression = {"quality": 89} if width == 560 else {"qtables": mobile_tables}
                image.save(dest, subsampling=0, optimize=True, progressive=True, **compression)
                print(f"{dest.name}\t{image.width}×{image.height}\t{dest.stat().st_size}")


if __name__ == "__main__":
    main()
