#!/usr/bin/env python3
"""Draw the localized #418 diagram offline (Python + Pillow 13.0.0).

Run python3 scripts/illustrations/ebs-multi-az-volume-failover.py. Captions below
and the shapes are the editable originals. No network or build hook is needed.

Font: static Noto Sans CJK JP/TC Regular, v2.004, SIL Open Font License 1.1.
Obtain the Regular Super OTC from https://github.com/notofonts/noto-cjk/releases/tag/Sans2.004
and pass --noto-otc if it is not installed at the default system font path.
License: https://github.com/notofonts/noto-cjk/blob/main/Sans/LICENSE
No font files are distributed with these asset outputs.
"""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


SLUG = "ebs-multi-az-volume-failover"
OUTPUT_DIR = Path(__file__).resolve().parents[2] / "frontend/public/images/architectures"
SCALE = 2
WIDTH, HEIGHT = 1000, 560
FONT_SIZE = 16 * SCALE
LINE_HEIGHT = 23
INK = "#243445"
TEAL = "#175a59"
ACTIVE = "#216b67"
BLUE = "#35577f"
AMBER = "#9d651a"
RED = "#962d2e"
PAPER = "#fffcf4"
MINT = "#deefe7"
MIST = "#eaf0f7"
WHEAT = "#f9edda"
ROSE = "#fbe8e1"

COPY = {
    "zh": {
        "header": "平時｜同一個支援的 AWS 區域，跨兩個可用區",
        "left": ("可用區 A：作用中", "支援的 Nitro EC2 讀寫資料", "作用中 EBS 副本"),
        "right": ("可用區 B：備援", "可預先掛接到備用 EC2", "切換前不可讀、寫或掛載"),
        "sync": ("EBS 同步複寫", "同一個磁碟區 ID"),
        "runbook": "故障切換｜儲存先切換，應用程式驗證通過才導流",
        "panels": (
            ("1. 確認可接手", ("備援 ready、in-sync", "有預掛接：查備用端連線", "未掛接：確認 EC2 能啟用")),
            ("2. 手動切換", ("能控制時先隔離原應用程式", "操作人啟動切換", "DescribeVolumes 確認角色互換")),
            ("3. 掛載備用端", ("已掛接：不用重掛，可重掃", "未掛接：啟動 EC2、掛接", "驗連線後掛載檔案系統")),
            ("4. 驗證後導流", ("驗證檔案系統與資料", "應用程式健康才導流", "應用程式 RTO 另計")),
        ),
        "stop": ("先停｜未就緒、狀態不明或切換遭拒",
                 "先調查或升級處理，不提升備援副本、不掛載。尚未確認角色互換也不重送切換。"),
    },
    "en": {
        "header": "Normal operation | Two Availability Zones in one supported AWS Region",
        "left": ("AZ A: active", "Supported Nitro EC2 serves I/O", "Active EBS replica"),
        "right": ("AZ B: standby", "Optional preattached standby EC2", "No reads, writes, or mounts yet"),
        "sync": ("EBS synchronous copy", "One volume ID"),
        "runbook": "Recovery | Fail over storage first; verify the application before routing traffic",
        "panels": (
            ("1. Check standby", ("Standby ready and in-sync", "Preattached: check its link", "Otherwise: check EC2 can start")),
            ("2. Initiate failover", ("Fence the old app if possible", "Operator starts failover", "Confirm AZ roles swap")),
            ("3. Mount in new active AZ", ("Preattached: rescan if needed", "Otherwise: start EC2, attach", "Verify link, mount filesystem")),
            ("4. Verify and redirect", ("Check filesystem and data", "Verify app health before routing", "Measure app RTO separately")),
        ),
        "stop": ("Stop | Not ready, unknown, or rejected",
                 "Investigate or escalate. Do not promote or mount. Never blindly retry an unconfirmed switch."),
    },
    "ja": {
        "header": "通常時｜対応する同一 AWS リージョン内の 2 つの AZ",
        "left": ("AZ A：アクティブ", "対応する Nitro EC2 が入出力", "アクティブ EBS レプリカ"),
        "right": ("AZ B：スタンバイ", "待機系 EC2 に事前アタッチ可", "切り替え前は読み書き・マウント不可"),
        "sync": ("EBS の同期複製", "同じボリューム ID"),
        "runbook": "復旧手順｜ストレージの切り替え後、アプリを検証して通信を移す",
        "panels": (
            ("1. 準備を確認", ("ready かつ in-sync", "事前接続済み：待機系の接続を確認", "未接続：EC2 の起動可否を確認")),
            ("2. 手動で切り替え", ("可能なら旧アプリを隔離", "運用担当者が切り替えを開始", "DescribeVolumes で AZ 反転を確認")),
            ("3. 新アクティブでマウント", ("事前接続済み：必要なら再スキャン", "未接続：EC2 を起動してアタッチ", "接続を確認してマウント")),
            ("4. 検証後に通信を移す", ("ファイルシステムとデータを確認", "アプリが正常なら通信を移す", "アプリの RTO は別に測定")),
        ),
        "stop": ("中断｜準備未完了・不明、または切り替えが拒否された",
                 "調査やエスカレーションを実施。昇格・マウントはしない。切り替え未確認のまま再要求しない。"),
    },
}


class Drawing:
    def __init__(self, font):
        self.image = Image.new("RGB", (WIDTH * SCALE, HEIGHT * SCALE), PAPER)
        self.draw = ImageDraw.Draw(self.image)
        self.font = font

    @staticmethod
    def coords(values):
        return tuple(round(x * SCALE) for x in values)

    def rounded(self, box, fill, outline=None, radius=12, width=1):
        self.draw.rounded_rectangle(self.coords(box), radius=radius*SCALE, fill=fill,
                                    outline=outline, width=width*SCALE)

    def ellipse(self, box, fill, outline=None, width=1):
        self.draw.ellipse(self.coords(box), fill=fill, outline=outline, width=width*SCALE)

    def line(self, points, color, width=2):
        self.draw.line([self.coords(point) for point in points], fill=color,
                       width=width*SCALE, joint="curve")

    def arrow(self, x, y, end, color):
        self.line([(x, y), (end, y)], color)
        self.line([(end - 6, y - 5), (end, y), (end - 6, y + 5)], color)

    def text(self, value, x, y, color=INK, max_width=900):
        pos = self.coords((x, y))
        b = self.draw.textbbox(pos, value, anchor="lt", font=self.font)
        if b[2] > (x + max_width) * SCALE or b[3] > HEIGHT * SCALE - 15:
            raise ValueError(f"text overflow: {value!r}, {b}")
        self.draw.text(pos, value, fill=color, anchor="lt", font=self.font)

    def wrap(self, value, max_width, locale):
        units = value.split() if locale == "en" else []
        if locale != "en":
            latin = ""
            for char in value:
                if char.isascii() and not char.isspace():
                    latin += char
                else:
                    if latin:
                        units.append(latin)
                        latin = ""
                    if char in "，。；：、？！）／・" and units:
                        units[-1] += char
                    else:
                        units.append(char)
            if latin:
                units.append(latin)
        line = ""
        wrapped = []
        for unit in units:
            gap = " " if locale == "en" and line else ""
            attempt = line + gap + unit
            if line and self.draw.textlength(attempt, font=self.font) > max_width * SCALE:
                wrapped.append(line.rstrip())
                line = unit.lstrip()
            else:
                line = attempt
        return wrapped + [line.rstrip()]

    def laptop(self, x, y, tone):
        self.rounded((x, y, x+65, y+43), PAPER, tone, width=2, radius=5)
        self.rounded((x+6, y+6, x+59, y+36), "#f1f6f8", radius=3)
        self.line([(x+13,y+25),(x+20,y+25),(x+25,y+15),(x+33,y+29),
                   (x+42,y+19),(x+50,y+19)], tone)
        self.rounded((x-6, y+41, x+71, y+47), tone, radius=3)

    def volume(self, x, y, tone, pale):
        self.rounded((x, y+7, x+58, y+45), pale, tone, width=2, radius=8)
        self.ellipse((x, y, x+58, y+17), pale, tone, width=2)
        for yy in (y+24, y+35):
            self.line([(x+7, yy), (x+50, yy)], tone, 1)
            self.ellipse((x+42, yy-2, x+46, yy+2), tone)


def diagram(locale, font):
    d = Drawing(font)
    words = COPY[locale]
    d.text(words["header"], 24, 22, TEAL)
    d.rounded((22, 48, 978, 222), "#f7f6ee", "#d9dfdc", radius=16)
    for left, color, soft, captions in (
        (37, ACTIVE, MINT, words["left"]),
        (604, BLUE, MIST, words["right"]),
    ):
        d.rounded((left, 64, left+359, 205), soft, radius=13)
        d.text(captions[0], left+16, 79, color, max_width=328)
        d.laptop(left+18, 109, color)
        d.volume(left+103, 110, color, "#ffffff")
        if left == 37:
            d.arrow(left+80, 131, left+100, color)
        else:
            # Optional attachment, deliberately not a data flow arrow.
            for offset in (81, 88, 95):
                d.line([(left+offset, 131), (left+offset+3, 131)], color)
        d.text(captions[1], left+16, 164, INK, max_width=328)
        d.text(captions[2], left+16, 184, color, max_width=328)
    label_x = 417
    d.text(words["sync"][0], label_x, 91, TEAL, max_width=182)
    d.arrow(415, 129, 581, TEAL)
    d.text(words["sync"][1], label_x, 147, INK, max_width=182)

    d.text(words["runbook"], 24, 245, TEAL)
    for index, (title, notes) in enumerate(words["panels"]):
        x = 24 + 244 * index
        inside = 203
        tone, fill = ((BLUE, MIST), (AMBER, WHEAT), (ACTIVE, MINT), (BLUE, MIST))[index]
        d.rounded((x, 275, x+221, 452), fill, radius=11)
        d.text(title, x+10, 288, tone, max_width=inside)
        d.line([(x+10, 313), (x+210, 313)], tone, 1)
        y = 323
        for note in notes:
            for phrase in d.wrap(note, inside, locale):
                if y + FONT_SIZE / SCALE > 445:
                    raise ValueError(f"Panel {index} is too tall for {locale}: {phrase}")
                d.text(phrase, x+10, y, max_width=inside)
                y += LINE_HEIGHT - 2
        if index < 3:
            d.arrow(x+224, 352, x+241, BLUE)
    d.rounded((24, 472, 976, 540), ROSE, radius=11)
    # Keep the branch visibly connected without relying on red alone.
    d.line([(50, 452), (50, 472)], RED, 2)
    d.text(words["stop"][0], 39, 482, RED, max_width=920)
    d.text(words["stop"][1], 39, 510, INK, max_width=920)
    return d.image


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--noto-otc", type=Path, default=Path(
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
        help="Noto Sans CJK Regular static Super OTC, release 2.004")
    parser.add_argument("--output", type=Path, default=OUTPUT_DIR)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for locale in COPY:
        font = ImageFont.truetype(args.noto_otc, FONT_SIZE, index=3 if locale == "zh" else 0)
        family = "Noto Sans CJK TC" if locale == "zh" else "Noto Sans CJK JP"
        if font.getname() != (family, "Regular"):
            raise ValueError(f"Expected {family} Regular, got {font.getname()}")
        suffix = "" if locale == "ja" else "." + locale
        target = args.output / f"{SLUG}{suffix}.jpg"
        diagram(locale, font).save(target, quality=87, subsampling=0, optimize=True, progressive=True)
        print(f"{target.name}: {WIDTH*SCALE}×{HEIGHT*SCALE}, {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
