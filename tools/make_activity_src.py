# สร้างหน้ากิจกรรมต้นฉบับ (tools/activity-src/<folder>/index.html) ของกิจกรรม 2.2#2, 2.3 และ 2.4
# จากข้อมูลสถานการณ์ใน tools/activity_scenarios.py
#   ครั้งที่ 1 (#1) ใช้โครงของ a22-1 (เหมือน 2.1#1: ขั้นที่ 1–4 จำลองใน Wokwi)
#   ครั้งที่ 2 (#2) ใช้ส่วนหัวและตัวช่วยของ a21-2 + tools/activity-tpl/p2.js (ต่อวงจรจริง ทดสอบ ประเมิน นำเสนอ)
# ใช้:  python3 tools/make_activity_src.py   แล้วตามด้วย  python3 tools/build_app_activities.py
import json, os, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "activity-src")
sys.path.insert(0, os.path.join(ROOT, "tools"))
from activity_scenarios import S1, S2  # noqa: E402


def cut(s, start, end, new):
    a = s.index(start); b = s.index(end, a)
    return s[:a] + new + s[b:]


def rep(s, old, new):
    assert s.count(old) == 1, (old[:60], s.count(old))
    return s.replace(old, new)


def head_fix(s, sc, base_act, base_title, base_h1):
    s = rep(s, "<title>" + base_title + "</title>", "<title>กิจกรรม " + sc["act"].split("#")[0] + " ส่วนที่ " + sc["act"].split("#")[1] + "</title>")
    s = rep(s, '<span class="eyebrow">วิทยาการคำนวณ ม.4 · หน่วยที่ 2 · ' + base_act + '</span>\n    <h1>' + base_h1 + '</h1>',
            '<span class="eyebrow">' + sc["eyebrow"] + '</span>\n    <h1>' + sc["name"] + '</h1>')
    return s


def make1(sc):
    s = open(os.path.join(SRC, "a22-1", "index.html"), encoding="utf8").read()
    s = head_fix(s, sc, "กิจกรรมที่ 2.2 ส่วนที่ 1", "กิจกรรม 2.2 ส่วนที่ 1", "ระบบแจ้งเตือนอุณหภูมิห้องเรียน")
    js = open(os.path.join(ROOT, "tools", "activity-tpl", "p1.js"), encoding="utf8").read()
    cfg, rest = js.split("/*@@STEP4@@*/")
    step4, steps = rest.split("/*@@STEPS@@*/")
    cfg = cfg.replace('"@@KEY@@"', '"' + sc["key"] + '"')
    cfg = cfg.replace("/*@@SC@@*/", "const SC = " + json.dumps(sc, ensure_ascii=False, indent=1) + ";")
    s = cut(s, "/* ===== ตั้งค่าของครู ===== */", "/* ===== เกมทบทวนความรู้", cfg)
    s = cut(s, "function missing4(){", "function refreshNext(){", "")
    s = cut(s, "/* ---------- ข้อมูลขั้นที่ 4 ---------- */", "function renderNav(){", step4)
    s = cut(s, "/* ---------- 1 ขั้นที่ 1 ---------- */", "function render(){", steps)
    s = rep(s, "แต่ละคนส่งผลงานและลิงก์ Wokwi ของตัวเอง", "แต่ละคนส่งผลงานของตัวเอง")
    s = rep(s, "</style>", ".ipo textarea{min-height:8.5em}\n</style>")
    s = rep(s, "(void|int|float|const|if|else|return)", "(void|int|long|float|const|if|else|return)")
    s = rep(s, "(pinMode|digitalWrite|delay|isnan|", "(pinMode|digitalWrite|delayMicroseconds|delay|pulseIn|tone|noTone|readDistanceCM|isnan|")
    return s


EXTRA_CSS2 = """.pins{margin:0;padding-left:1.2em}
.kt{width:100%;border-collapse:collapse;font-size:.95rem}.kt th,.kt td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}.kt th{background:var(--wire-soft)}
.seg button{white-space:nowrap}
</style>"""


def make2(sc):
    """หน้า #2 = ส่วนหัว/CSS ของ a21-2 + SC + tools/activity-tpl/p2.js (ตัวช่วยเกม/โค้ด/เช็กลิสต์จาก a21-2)"""
    base = open(os.path.join(SRC, "a21-2", "index.html"), encoding="utf8").read()
    head = base[:base.index("<script>\n")]
    head = head_fix(head, sc, "กิจกรรมที่ 2.1", "กิจกรรม 2.1 ไฟส่องสว่างอัตโนมัติ", "ระบบไฟส่องสว่างอัตโนมัติ")
    head = rep(head, "</style>", EXTRA_CSS2)
    helpers = base[base.index("/* ===== เกมทบทวนความรู้ (ต้องเล่นให้จบก่อนเริ่มกิจกรรม) ===== */"):base.index("/* ---------- เงื่อนไขผ่านแต่ละขั้น ---------- */")]
    helpers = rep(helpers, "(void|int|if|else)", "(void|int|long|float|const|if|else|return)")
    helpers = rep(helpers, "head=head.replace(/\\b(void", "head=head.replace(/(#include|#define)/g,'<span class=\"k\">$1</span>').replace(/\\b(void")
    helpers = rep(helpers, "(pinMode|digitalWrite|delay|analogRead|", "(pinMode|digitalWrite|delayMicroseconds|delay|pulseIn|tone|noTone|readDistanceCM|isnan|dht\\.begin|dht\\.readTemperature|analogRead|")
    js = open(os.path.join(ROOT, "tools", "activity-tpl", "p2.js"), encoding="utf8").read()
    js = js.replace('"@@KEY@@"', '"' + sc["key"] + '"').replace("/*@@HELPERS@@*/", helpers)
    return head + "<script>\nconst SC = " + json.dumps(sc, ensure_ascii=False, indent=1) + ";\n" + js + "\nrender();\n</script>\n"


IMG2 = ["led-polarity.png", "board-port.png", "upload-done.png", "serial-button.png", "new-sketch.png"]


if __name__ == "__main__":
    for sc in S1:
        out = os.path.join(SRC, sc["folder"]); os.makedirs(os.path.join(out, "img"), exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf8").write(make1(sc)); print(sc["act"], "->", out)
    for sc in S2:
        out = os.path.join(SRC, sc["folder"]); os.makedirs(os.path.join(out, "img"), exist_ok=True)
        open(os.path.join(out, "index.html"), "w", encoding="utf8").write(make2(sc)); print(sc["act"], "->", out)
        imgs = IMG2 + (["wk-circuit.png"] if sc["folder"] == "a22-2" else [])
        for f in imgs:
            srcd = "a22-1" if f == "wk-circuit.png" else "a21-2"
            shutil.copyfile(os.path.join(SRC, srcd, "img", f), os.path.join(out, "img", f))
