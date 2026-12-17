#!/usr/bin/env python3
"""สร้างหน้าบทเรียนหน่วยที่ 1 (1.3–1.7) ของแอปรวม app/

ครูสั่ง 2026-12-16: แยก 4 องค์ประกอบเป็นบทละหน้า มีเนื้อหาและแบบประเมินความเข้าใจ
  1.3 การแยกส่วนและการย่อยปัญหา  (u1-c5)
  1.4 การคิดเชิงนามธรรม          (u1-c3 รหัสเดิม จึงเก็บคะแนนเดิมได้)
  1.5 การหารูปแบบ                (u1-c6)
  1.6 อัลกอริทึม                  (u1-c7)
  1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ      (u1-c4 รหัสเดิม)
หน้า 1.3/1.4 เดิม (unit1-3-abstraction.html, unit1-4-case-study.html) กลายเป็นหน้าพาไปหน้าใหม่

ใช้:  python3 tools/build_unit1_pages.py
"""
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "app")
TEMPLATE = os.path.join(ROOT, "unit1-1-meaning.html")

TOC = [
    ("unit1-computational-thinking.html", "← ภาพรวมหน่วยที่ 1"),
    ("unit1-1-meaning.html", "1.1 ความหมายและความสำคัญ"),
    ("unit1-2-four-pillars.html", "1.2 4 องค์ประกอบหลัก"),
    ("unit1-3-decomposition.html", "1.3 การแยกส่วนและการย่อยปัญหา"),
    ("unit1-4-abstraction.html", "1.4 การคิดเชิงนามธรรม"),
    ("unit1-5-pattern-recognition.html", "1.5 การหารูปแบบ"),
    ("unit1-6-algorithm.html", "1.6 อัลกอริทึม"),
    ("unit1-7-case-study.html", "1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ"),
    ("unit1-8-unit-test.html", "1.8 แบบทดสอบท้ายหน่วย"),
]

ICON = {
    "dec": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    "abs": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>',
    "pat": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><line x1="9" y1="6" x2="15" y2="6"/><line x1="6" y1="9" x2="6" y2="15"/><line x1="9" y1="18" x2="15" y2="18"/></svg>',
    "alg": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
}
PILLAR_NAME = {
    "dec": "1. แยกส่วนและย่อยปัญหา",
    "abs": "2. คิดเชิงนามธรรม",
    "pat": "3. หารูปแบบ",
    "alg": "4. ออกแบบอัลกอริทึม",
}


def toc_html(active):
    items = []
    for href, label in TOC:
        style = ' style="font-weight:600; color:var(--brand-primary);"' if href == active else ""
        items.append(f'        <li><a href="{href}"{style}>{label}</a></li>')
    if active not in ("unit1-computational-thinking.html", "unit1-8-unit-test.html"):
        items.append('        <li><a href="#subtopic-quiz">ประเมินความเข้าใจ</a></li>')
    return '<ul class="toc-list">\n' + "\n".join(items) + "\n      </ul>"


def bars(values, labels, hi=None, unit="", top=None, color="var(--pc)", h=150, w=520, line=None, line_label=""):
    """กราฟแท่ง SVG เล็กๆ สำหรับอินโฟกราฟิก"""
    top = top or max(values) * 1.15
    n = len(values)
    pad_l, pad_b, pad_t = 8, 24, 14
    pad_r = 86 if line is not None else pad_l
    bw = (w - pad_l - pad_r) / n
    out = [f'<svg class="mini-chart" viewBox="0 0 {w} {h}" role="img" aria-label="กราฟ">']
    for i, (v, lab) in enumerate(zip(values, labels)):
        bh = (h - pad_b - pad_t) * v / top
        x = pad_l + i * bw + bw * 0.15
        y = h - pad_b - bh
        fill = color if (hi is None or i in hi) else "color-mix(in srgb, var(--pc) 30%, transparent)"
        out.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{bw*0.7:.1f}" height="{bh:.1f}" rx="4" style="fill:{fill}"/>')
        out.append(f'<text x="{x+bw*0.35:.1f}" y="{y-4:.1f}" font-size="11" text-anchor="middle" fill="currentColor">{v}{unit}</text>')
        out.append(f'<text x="{x+bw*0.35:.1f}" y="{h-8}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">{lab}</text>')
    if line is not None:
        ly = h - pad_b - (h - pad_b - pad_t) * line / top
        out.append(f'<line x1="{pad_l}" x2="{w-pad_r+6}" y1="{ly:.1f}" y2="{ly:.1f}" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>')
        out.append(f'<text x="{w-pad_r+10}" y="{ly+4:.1f}" font-size="11" text-anchor="start" fill="#dc2626" font-weight="700">{line_label}</text>')
    out.append("</svg>")
    return "".join(out)


def def_card(kind, title, body):
    return f'''<div class="def-card pc-{kind}"><div class="def-ico">{ICON[kind]}</div><div><h3>{title}</h3><p>{body}</p></div></div>'''


def page(fname, title, hero_badge, hero_h1, hero_p, crumb, body, quiz_id, prev, nxt):
    tpl = open(TEMPLATE, encoding="utf8").read()
    head = tpl[: tpl.index('  <section class="unit-hero">')]
    foot = tpl[tpl.index("  <footer class=\"site-footer\">"):]
    head = re.sub(r"<title>.*?</title>", f"<title>{title} | วิทยาการคำนวณ ม.4</title>", head)
    quiz = (
        f'''      <section id="subtopic-quiz" class="lesson-block">
        <div id="inline-checklist-quiz" data-checklist-id="{quiz_id}"></div>
      </section>
'''
        if quiz_id
        else ""
    )
    html = f'''{head}  <section class="unit-hero">
    <div class="container">
      <div class="breadcrumb">
        <a href="index.html" data-i18n="unit.breadcrumbHome">หน้าหลัก</a>
        <span>/</span>
        <a href="unit1-computational-thinking.html" data-i18n="nav.unit1">หน่วยที่ 1 แนวคิดเชิงคำนวณ</a>
        <span>/</span>
        <span>{crumb}</span>
      </div>
      <span class="hero-badge">{hero_badge}</span>
      <h1>{hero_h1}</h1>
      <p>{hero_p}</p>
    </div>
  </section>

  <main id="main-content" class="container unit-layout">
    <aside class="toc-sidebar" aria-label="Unit 1 Navigation">
      <div class="toc-title">บทเรียนในหน่วยที่ 1</div>
      {toc_html(fname)}
    </aside>

    <div class="unit-content">
{body}
{quiz}
      <nav class="unit-pager" aria-label="Lesson Pagination">
        <a href="{prev[0]}" class="btn btn-outline">{prev[1]}</a>
        <a href="{nxt[0]}" class="btn btn-primary">{nxt[1]}</a>
      </nav>
    </div>
  </main>

{foot}'''
    open(os.path.join(ROOT, fname), "w", encoding="utf8").write(html)
    print("wrote", fname)


# ---------------------------------------------------------------------------
# 1.3 การแยกส่วนและการย่อยปัญหา
# ---------------------------------------------------------------------------
DEC = f'''      <section class="lesson-block pc-dec">
        <h2><span class="num-pill">1.3</span><span>การแยกส่วนประกอบและการย่อยปัญหา (Decomposition)</span></h2>
        {def_card("dec", "ความหมาย", "<strong>การแยกส่วนประกอบและการย่อยปัญหา</strong> คือการแบ่งปัญหาหรืองานใหญ่ที่ซับซ้อน ออกเป็น<strong>ปัญหาย่อยที่เล็กลง</strong> จนแต่ละส่วนเข้าใจง่ายและลงมือแก้ได้ทันที เมื่อแก้ทุกส่วนเสร็จ ก็นำผลมารวมกันเป็นคำตอบของปัญหาใหญ่")}

        <h3>ภาพตัวอย่าง: ย่อยงาน “จัดงานสัปดาห์วิทยาศาสตร์”</h3>
        <div class="ig-tree">
          <div class="root">🔬 จัดงานสัปดาห์วิทยาศาสตร์</div>
          <div class="branches">
            <div class="br"><strong>🏫 ฝ่ายสถานที่</strong><ul><li>จองหอประชุม</li><li>จัดโต๊ะนิทรรศการ</li><li>ระบบเสียง</li></ul></div>
            <div class="br"><strong>📝 ฝ่ายลงทะเบียน</strong><ul><li>ทำแบบฟอร์มสมัคร</li><li>สรุปรายชื่อทีม</li><li>ทำบัตรผู้เข้าแข่งขัน</li></ul></div>
            <div class="br"><strong>🏆 ฝ่ายการแข่งขัน</strong><ul><li>กำหนดกติกา</li><li>เชิญกรรมการ</li><li>เตรียมรางวัล</li></ul></div>
            <div class="br"><strong>📣 ฝ่ายประชาสัมพันธ์</strong><ul><li>ทำโปสเตอร์</li><li>โพสต์เพจโรงเรียน</li><li>ประกาศหน้าเสาธง</li></ul></div>
          </div>
        </div>

        <h3>ขั้นตอนการย่อยปัญหา</h3>
        <ol class="ig-steps">
          <li><b>ระบุเป้าหมาย</b>ปัญหาใหญ่คืออะไร ต้องการผลลัพธ์แบบไหน</li>
          <li><b>แบ่งเป็นส่วนหลัก</b>แบ่งตามองค์ประกอบ ตามลำดับขั้นตอน หรือตามหน้าที่</li>
          <li><b>ย่อยต่อ</b>ย่อยแต่ละส่วนจนลงมือทำได้ทันที</li>
          <li><b>ตรวจสอบ</b>ส่วนย่อยรวมกันแล้วครบ และไม่ซ้ำซ้อนกัน</li>
        </ol>

        <h3>3 วิธีแบ่งที่ใช้บ่อย</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>แบ่งตาม</th><th>ตัวอย่าง</th><th>ส่วนย่อยที่ได้</th></tr></thead>
            <tbody>
              <tr><td><strong>องค์ประกอบ</strong></td><td>จักรยาน</td><td>โครงรถ ล้อ เบรก โซ่และเฟือง</td></tr>
              <tr><td><strong>ลำดับขั้นตอน</strong></td><td>ทำข้าวผัด</td><td>เตรียมวัตถุดิบ → ผัด → ปรุงรส → ตักใส่จาน</td></tr>
              <tr><td><strong>หน้าที่ / ผู้รับผิดชอบ</strong></td><td>งานกีฬาสี</td><td>ฝ่ายสถานที่ ฝ่ายแข่งขัน ฝ่ายพยาบาล ฝ่ายเชียร์</td></tr>
            </tbody>
          </table>
        </div>

        <h3>เชื่อมกับระบบสมองกลฝังตัว (หน่วยที่ 2)</h3>
        <p>ระบบไฟส่องสว่างอัตโนมัติ ดูเหมือนเป็นงานเดียว แต่ย่อยได้เป็น 4 ส่วนที่ทำและทดสอบแยกกันได้</p>
        <ol class="ig-steps">
          <li><b>รับค่าแสง</b>อ่านค่าจาก LDR (0–1023)</li>
          <li><b>ตัดสินใจ</b>เทียบกับค่าเกณฑ์ 500</li>
          <li><b>สั่งงาน</b>เปิดหรือปิด LED</li>
          <li><b>ต่อวงจร</b>จัดสายและตัวต้านทานให้ถูกขา</li>
        </ol>

        <div class="callout">
          <strong>ข้อควรระวัง:</strong> ถ้าย่อย<strong>หยาบเกินไป</strong> (เช่น “ทำรายงาน”) จะยังไม่รู้ว่าเริ่มตรงไหน ถ้าย่อย<strong>ละเอียดเกินไป</strong> ก็เสียเวลาจัดการ ให้ย่อยจนแต่ละส่วนลงมือทำได้ทันทีก็พอ
        </div>

        <div class="try-box">
          <h3>✍️ ลองคิด</h3>
          <p>อีก 2 สัปดาห์จะสอบกลางภาค 5 วิชา ลองย่อยปัญหา “เตรียมตัวสอบให้ทัน” ออกเป็นส่วนย่อย</p>
          <details><summary>ดูตัวอย่างคำตอบ</summary><div>
            แบ่งตามวิชา แล้วย่อยแต่ละวิชาตามลำดับขั้นตอน เช่น คณิตศาสตร์ → (1) รวบรวมบทที่ออกสอบ (2) ทบทวนสูตร (3) ทำแบบฝึกบทละ 10 ข้อ (4) ทำข้อสอบเก่า 1 ชุด แล้วเอาทุกวิชามาจัดลงตาราง 14 วัน
          </div></details>
        </div>
      </section>
'''

# ---------------------------------------------------------------------------
# 1.4 การคิดเชิงนามธรรม
# ---------------------------------------------------------------------------
ABS = f'''      <section class="lesson-block pc-abs">
        <h2><span class="num-pill">1.4</span><span>การคิดเชิงนามธรรม (Abstraction)</span></h2>
        {def_card("abs", "ความหมาย", "<strong>การคิดเชิงนามธรรม</strong> คือการมองข้ามรายละเอียดปลีกย่อยที่ไม่ส่งผลต่อการแก้ปัญหา แล้ว<strong>เลือกเฉพาะข้อมูลหรือตัวแปรสำคัญ</strong>มาสร้างเป็นแบบจำลองของปัญหา แต่ต้องระวังไม่ตัดข้อมูลสำคัญออกจนแบบจำลองผิดพลาด")}

        <h3>ภาพตัวอย่าง: ระบบแจ้งเตือนอุณหภูมิห้องเรียน</h3>
        <div class="ig-funnel">
          <div class="box"><h4>ข้อมูลทั้งหมดที่พบ</h4><div class="chips">
            <span class="chip">อุณหภูมิในห้อง</span><span class="chip x">สีผนังห้อง</span><span class="chip">ค่าเกณฑ์ 30 °C</span><span class="chip x">ชื่อห้องเรียน</span>
            <span class="chip x">ยี่ห้อพัดลม</span><span class="chip">เสียงเตือน (Buzzer)</span><span class="chip x">ตารางสอน</span><span class="chip x">จำนวนหน้าต่าง</span></div></div>
          <div class="arrow">➜<small>คัดกรอง</small></div>
          <div class="box keep"><h4>แบบจำลองที่ใช้แก้ปัญหา</h4><div class="chips">
            <span class="chip">temp (อุณหภูมิ)</span><span class="chip">LIMIT = 30</span><span class="chip">Buzzer เปิด/ปิด</span></div>
            <p style="margin:.6rem 0 0;font-size:.88rem;">ถ้า temp &gt; LIMIT ให้เปิดเสียงเตือน</p></div>
        </div>

        <h3>ขั้นตอนการคิดเชิงนามธรรม</h3>
        <ol class="ig-steps">
          <li><b>ระบุเป้าหมาย</b>ต้องการแก้ปัญหาอะไร</li>
          <li><b>ลิสต์ข้อมูลทั้งหมด</b>เขียนทุกอย่างที่เกี่ยวข้องออกมาก่อน</li>
          <li><b>ถามทีละข้อ</b>“ถ้าตัดข้อมูลนี้ออก ยังแก้ปัญหาได้ไหม”</li>
          <li><b>สร้างแบบจำลอง</b>เหลือเฉพาะตัวแปรสำคัญ แล้วตั้งชื่อให้ชัด</li>
        </ol>

        <div class="table-wrap">
          <table>
            <thead><tr><th>สถานการณ์จริง</th><th>ข้อมูลสำคัญที่ต้องคงไว้</th><th>รายละเอียดที่ควรตัดออก</th></tr></thead>
            <tbody>
              <tr><td><strong>แผนที่รถไฟฟ้า / แผนผังหนีไฟ</strong></td><td>ชื่อสถานี จุดเชื่อมต่อ ทางเดิน และทางออกฉุกเฉิน</td><td>รายละเอียดตึกรอบข้าง เฟอร์นิเจอร์ หรือสีผนัง</td></tr>
              <tr><td><strong>คำนวณค่าโดยสารตามระยะทาง</strong></td><td>จุดขึ้นรถ จุดลงรถ และอัตราค่าโดยสาร</td><td>สีรถ ชื่อคนขับ หรือเพลงที่เปิดบนรถ</td></tr>
              <tr><td><strong>คำนวณพื้นที่สนามหญ้าเพื่อสั่งซื้อ</strong></td><td>ความกว้าง ความยาว และราคาหญ้าต่อตารางเมตร</td><td>ชื่อทีมที่ชนะปีก่อน หรือจำนวนผู้ชมบนอัฒจันทร์</td></tr>
              <tr><td><strong>ไอคอนถังขยะบนคอมพิวเตอร์</strong></td><td>ลากไฟล์ไปทิ้ง = ลบไฟล์</td><td>วิธีจัดเก็บข้อมูลจริงในฮาร์ดดิสก์</td></tr>
            </tbody>
          </table>
        </div>

        <div class="callout">
          <strong>ข้อควรระวัง:</strong> หากใช้ Abstraction <em>มากเกินไป</em> จนตัดตัวแปรสำคัญออก (เช่น ลืมความกว้างของสนาม หรือลืมค่าเกณฑ์อุณหภูมิ) แบบจำลองจะไม่สมบูรณ์และให้ผลลัพธ์ผิดทันที
        </div>

        <div class="try-box">
          <h3>✍️ ลองคิด</h3>
          <p>ครูต้องการโปรแกรม “ตัดเกรด” จากคะแนนเต็ม 100 ข้อมูลใดต้องคงไว้ และข้อมูลใดตัดออกได้: ชื่อนักเรียน, คะแนนเก็บ, คะแนนสอบ, สีปากกาที่ใช้สอบ, เกณฑ์ช่วงคะแนนแต่ละเกรด, ที่นั่งสอบ</p>
          <details><summary>ดูตัวอย่างคำตอบ</summary><div>
            คงไว้: ชื่อ (หรือรหัส) นักเรียน, คะแนนเก็บ, คะแนนสอบ, เกณฑ์ช่วงคะแนน · ตัดออก: สีปากกา, ที่นั่งสอบ เพราะไม่มีผลต่อการคิดเกรด
          </div></details>
        </div>
      </section>
'''

# ---------------------------------------------------------------------------
# 1.5 การหารูปแบบ
# ---------------------------------------------------------------------------
PAT = f'''      <section class="lesson-block pc-pat">
        <h2><span class="num-pill">1.5</span><span>การหารูปแบบ (Pattern Recognition)</span></h2>
        {def_card("pat", "ความหมาย", "<strong>การหารูปแบบ</strong> คือการสังเกต<strong>ความเหมือน ความสัมพันธ์ หรือแนวโน้มที่เกิดซ้ำ</strong>ในข้อมูลหรือปัญหาย่อย แล้วสรุปเป็นกฎ เพื่อใช้คาดการณ์สิ่งที่จะเกิดขึ้น และนำวิธีแก้ปัญหาเดิมมาใช้ซ้ำได้")}

        <h3>ภาพตัวอย่าง: จำนวนคนต่อคิวโรงอาหาร (เฉลี่ย 5 วัน)</h3>
        {bars([15, 40, 120, 135, 60, 20], ["11:00", "11:30", "11:50", "12:10", "12:30", "13:00"], hi=[2, 3], unit="")}
        <div class="chart-cap">รูปแบบที่พบ: คนแน่นที่สุดช่วง 11:50–12:20 น. ทุกวัน → จัดคิวล่วงหน้า หรือเปิดช่องขายเพิ่มเฉพาะช่วงนี้</div>

        <h3>รูปแบบที่พบบ่อย</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ชนิดของรูปแบบ</th><th>ตัวอย่าง</th><th>นำไปใช้</th></tr></thead>
            <tbody>
              <tr><td><strong>ลำดับตัวเลข / สัญลักษณ์</strong></td><td>2, 4, 6, 8, … (เพิ่มทีละ 2)</td><td>คาดการณ์ค่าถัดไป = 10</td></tr>
              <tr><td><strong>ช่วงเวลาหรือพฤติกรรมที่ซ้ำ</strong></td><td>ห้องเรียนร้อนเกิน 30 °C ทุกวันช่วง 13:00–15:00 น.</td><td>เปิดพัดลมล่วงหน้าเฉพาะช่วงนั้น</td></tr>
              <tr><td><strong>ขั้นตอนที่ทำซ้ำ</strong></td><td>อ่านค่าเซนเซอร์ → ตัดสินใจ → สั่งงาน ทำซ้ำตลอดเวลา</td><td>เขียนครั้งเดียวแล้วใช้การวนซ้ำ (loop)</td></tr>
            </tbody>
          </table>
        </div>

        <h3>ขั้นตอนการหารูปแบบ</h3>
        <ol class="ig-steps">
          <li><b>เก็บข้อมูล</b>บันทึกหลายครั้ง หลายวัน</li>
          <li><b>จัดระเบียบ</b>ทำเป็นตารางหรือกราฟ</li>
          <li><b>หาสิ่งที่ซ้ำ</b>ความเหมือน แนวโน้ม ความสัมพันธ์</li>
          <li><b>สรุปเป็นกฎ</b>เขียนเป็นเงื่อนไขหรือสูตร</li>
          <li><b>ทดสอบ</b>ใช้กฎกับข้อมูลใหม่ว่ายังถูกต้อง</li>
        </ol>

        <h3>เชื่อมกับระบบสมองกลฝังตัว: หาค่าเกณฑ์ของเซนเซอร์แสง</h3>
        {bars([840, 790, 610, 240, 180, 160], ["09:00", "13:00", "17:00", "18:30", "20:00", "22:00"], hi=[0, 1, 2], line=500, line_label="เกณฑ์ 500")}
        <div class="chart-cap">ค่าจาก LDR ช่วงกลางวันสูง (600–850) ช่วงค่ำต่ำ (150–250) → ตั้งเกณฑ์ที่ 500 เพื่อแยกกลางวันกับกลางคืน</div>

        <div class="callout">
          <strong>ข้อควรระวัง:</strong> อย่าสรุปรูปแบบจากข้อมูลครั้งเดียว เพราะอาจเป็น<strong>เหตุบังเอิญ</strong> ต้องเก็บข้อมูลหลายครั้งจนเห็นว่าเกิดซ้ำจริง
        </div>

        <div class="try-box">
          <h3>✍️ ลองคิด</h3>
          <p>(1) ลำดับ 3, 7, 11, 15, … จำนวนถัดไปคืออะไร (2) ถังขยะหน้าโรงอาหารเต็มทุกวันเวลา 12:40 น. แต่ถังหน้าห้องสมุดเต็มทุกวันศุกร์ ควรจัดรอบเก็บขยะอย่างไร</p>
          <details><summary>ดูตัวอย่างคำตอบ</summary><div>
            (1) 19 เพราะเพิ่มทีละ 4 · (2) เก็บถังโรงอาหารทุกวันหลัง 12:40 น. ส่วนถังห้องสมุดเก็บเฉพาะวันศุกร์ ไม่ต้องเก็บทุกถังทุกวัน
          </div></details>
        </div>
      </section>
'''

# ---------------------------------------------------------------------------
# 1.6 อัลกอริทึม
# ---------------------------------------------------------------------------
SEQ_SVG = '<svg viewBox="0 0 120 150" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="25" y="6" width="70" height="26" rx="5"/><rect x="25" y="62" width="70" height="26" rx="5"/><rect x="25" y="118" width="70" height="26" rx="5"/><path d="M60 32v26M55 52l5 6 5-6M60 88v26M55 108l5 6 5-6"/></svg>'
SEL_SVG = '<svg viewBox="0 0 160 150" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="80,6 118,36 80,66 42,36"/><rect x="2" y="96" width="60" height="26" rx="5"/><rect x="98" y="96" width="60" height="26" rx="5"/><path d="M42 36H32v56M27 86l5 6 5-6M118 36h10v56M123 86l5 6 5-6"/><text x="20" y="30" font-size="12" fill="currentColor" stroke="none">จริง</text><text x="122" y="30" font-size="12" fill="currentColor" stroke="none">เท็จ</text></svg>'
REP_SVG = '<svg viewBox="0 0 150 150" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="40" y="6" width="70" height="26" rx="5"/><polygon points="75,52 108,76 75,100 42,76"/><path d="M75 32v16M70 42l5 6 5-6M42 76H18V19h18M30 14l6 5-6 5M75 100v28M70 122l5 6 5-6"/><text x="80" y="144" font-size="12" fill="currentColor" stroke="none">จบ</text></svg>'

ALG = f'''      <section class="lesson-block pc-alg">
        <h2><span class="num-pill">1.6</span><span>การออกแบบอัลกอริทึม (Algorithm)</span></h2>
        {def_card("alg", "ความหมาย", "<strong>อัลกอริทึม</strong> คือ<strong>ลำดับขั้นตอนการแก้ปัญหา</strong>ที่ชัดเจน ไม่กำกวม มีจุดเริ่มต้นและจุดสิ้นสุด เมื่อทำตามทีละขั้นแล้วได้ผลลัพธ์ที่ถูกต้องทุกครั้ง ทั้งคนและคอมพิวเตอร์ทำตามได้")}

        <h3>ลักษณะของอัลกอริทึมที่ดี</h3>
        <ol class="ig-steps">
          <li><b>มีข้อมูลเข้าและผลลัพธ์</b>รู้ว่ารับอะไร ได้อะไร</li>
          <li><b>ชัดเจน ไม่กำกวม</b>ระบุปริมาณ เวลา เงื่อนไขครบ</li>
          <li><b>ลำดับถูกต้อง</b>ทำก่อน–หลังได้ผลถูก</li>
          <li><b>มีจุดสิ้นสุด</b>ทำแล้วจบได้ ไม่วนไม่รู้จบ</li>
          <li><b>ทำได้จริง</b>ทุกขั้นปฏิบัติได้ด้วยเครื่องมือที่มี</li>
        </ol>

        <h3>โครงสร้างพื้นฐาน 3 แบบ</h3>
        <div class="struct-grid">
          <div class="struct-card">{SEQ_SVG}<h4>แบบลำดับ (Sequence)</h4><p>ทำทีละขั้นจากบนลงล่าง เช่น ต้มน้ำ → ใส่เส้น → รอ 3 นาที</p></div>
          <div class="struct-card">{SEL_SVG}<h4>แบบมีเงื่อนไข (Selection)</h4><p>เลือกทำตามเงื่อนไข เช่น ถ้าแสง &lt; 500 เปิดไฟ มิฉะนั้นปิดไฟ</p></div>
          <div class="struct-card">{REP_SVG}<h4>แบบวนซ้ำ (Repetition)</h4><p>ทำขั้นตอนเดิมซ้ำ เช่น อ่านค่าเซนเซอร์ใหม่ทุก 1 วินาที</p></div>
        </div>

        <h3>ถ่ายทอดอัลกอริทึมได้ 3 วิธี</h3>
        <p>เขียนเป็น<strong>ข้อความบรรยายทีละขั้น</strong> เขียนเป็น<strong>รหัสลำลอง (Pseudocode)</strong> หรือวาดเป็น<strong>ผังงาน (Flowchart)</strong> ซึ่งนักเรียนจะได้ฝึกละเอียดในหน่วยที่ 2</p>
        <h4>ตัวอย่าง: ระบบไฟส่องสว่างอัตโนมัติ (รหัสลำลอง)</h4>
        <div class="code-card"><span class="k">START</span>
<span class="k">LOOP</span>  <span class="c">// วนซ้ำตลอดเวลา</span>
    <span class="k">INPUT</span> light ← ค่าจาก LDR
    <span class="k">IF</span> light &lt; 500 <span class="k">THEN</span>
        <span class="k">OUTPUT</span> เปิด LED
    <span class="k">ELSE</span>
        <span class="k">OUTPUT</span> ปิด LED
    <span class="k">END IF</span>
    รอ 1 วินาที
<span class="k">END LOOP</span></div>

        <div class="callout" style="margin-top:1rem;">
          <strong>หลักการร่างขั้นตอนที่ดี:</strong> คำสั่งในอัลกอริทึมต้องระบุปริมาณ เงื่อนไข และเวลาให้ชัดเจนไม่กำกวม (เช่น “ตักเกลือ 1 ช้อนชาแล้วคน 10 วินาที” แทนคำว่า “ใส่เกลือนิดหน่อยตามความรู้สึก”)
        </div>

        <div class="try-box">
          <h3>✍️ ลองคิด</h3>
          <p>เขียนอัลกอริทึม “รดน้ำแปลงผักอัตโนมัติ” โดยใช้ความชื้นดินเป็นข้อมูลเข้า ให้มีทั้งเงื่อนไขและการวนซ้ำ</p>
          <details><summary>ดูตัวอย่างคำตอบ</summary><div>
            1) อ่านค่าความชื้นดิน 2) ถ้าความชื้นต่ำกว่า 40% ให้เปิดปั๊มน้ำ 10 วินาทีแล้วปิด มิฉะนั้นไม่ต้องรด 3) รอ 1 ชั่วโมง 4) กลับไปข้อ 1
          </div></details>
        </div>
      </section>
'''

# ---------------------------------------------------------------------------
# 1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ
# ---------------------------------------------------------------------------


def pillar(kind, items, extra=""):
    lis = "".join(f"<li>{x}</li>" for x in items)
    return f'<div class="ig-p pc-{kind}"><div class="h"><i>{ICON[kind]}</i>{PILLAR_NAME[kind]}</div><ul>{lis}</ul>{extra}</div>'


def case(cid, num, tag, emoji, c1, c2, title, problem, facts, dec, abs_, pat, pat_chart, alg, alg_code, ipo, level, subjects, note):
    facts_html = "".join(f"<span>{f}</span>" for f in facts)
    i, p, o = ipo
    return f'''        <article class="ig-case" id="{cid}">
          <header class="ig-head" style="--c1:{c1};--c2:{c2};">
            <div>
              <span class="ig-tag">กรณีที่ {num} · {tag}</span>
              <h3>{title}</h3>
              <p>{problem}</p>
              <div class="ig-facts">{facts_html}</div>
            </div>
            <div class="ig-emoji" aria-hidden="true">{emoji}</div>
          </header>
          <div class="ig-pillars">
            {pillar("dec", dec)}
            {pillar("abs", abs_)}
            {pillar("pat", pat, pat_chart)}
            {pillar("alg", alg, f'<div class="code-card">{alg_code}</div>' if alg_code else "")}
          </div>
          <div class="ig-proj">
            <strong>🚀 ต่อยอดเป็นโครงงานระบบสมองกลฝังตัว</strong>
            <div class="ipo-row">
              <div class="ipo"><b>INPUT · รับข้อมูล</b>{i}</div><div class="to">➜</div>
              <div class="ipo"><b>PROCESS · ประมวลผล</b>{p}</div><div class="to">➜</div>
              <div class="ipo"><b>OUTPUT · แสดงผล</b>{o}</div>
            </div>
            <div class="ig-meta"><span><b>ความยาก</b> <span class="stars">{level}</span></span><span><b>บูรณาการ</b> {subjects}</span><span>{note}</span></div>
          </div>
        </article>
'''


CASES = [
    case(
        "case1", 1, "ชีวิตประจำวัน (กรณีเดิม)", "🚌", "#2563eb", "#0ea5e9",
        "วางแผนเดินทางไปโรงเรียนให้ทันเวลา",
        "มาสายบ่อยในวันจันทร์และวันที่ฝนตก ทั้งที่ออกจากบ้านเวลาเดิมทุกวัน",
        ["⏰ เข้าแถว 07:45 น.", "🌧️ ฤดูฝน รถติดเพิ่ม", "🚏 ใช้รถประจำทาง"],
        ["เวลาเตรียมตัวที่บ้าน", "เวลาเดินไปป้ายรถ", "เวลารอรถ", "เวลาเดินทางบนถนน"],
        ["คงไว้: เส้นทาง ระยะทาง เวลาที่ใช้แต่ละช่วง วัน และสภาพฝน", "ตัดออก: สีรถ ร้านค้าระหว่างทาง เพลงบนรถ"],
        ["วันจันทร์และวันฝนตก รถติดเพิ่มประมาณ 15–20 นาที"],
        bars([25, 45, 27, 26, 28, 47], ["จ.", "จ.ฝน", "อ.", "พ.", "พฤ.", "ศ.ฝน"], hi=[1, 5], unit="′", w=360, h=120),
        ["ถ้าวันจันทร์หรือฝนตก → ออกจากบ้าน 06:30 น.", "มิฉะนั้น → ออกจากบ้าน 06:50 น."],
        "",
        ('<span class="dev">เซนเซอร์น้ำฝน</span>ปุ่มเลือกวัน / โมดูลนาฬิกา RTC',
         '<span class="dev">Arduino Uno</span>ถ้าฝนตกหรือวันจันทร์ ให้เตือนเร็วขึ้น 20 นาที',
         '<span class="dev">Buzzer + LED</span>เตือนเวลาออกจากบ้าน'),
        "★★☆☆☆", "คณิตศาสตร์ (เวลา) · สังคมศึกษา (การจราจร)", "เหมาะกับกลุ่มที่เพิ่งเริ่ม",
    ),
    case(
        "case2", 2, "สิ่งแวดล้อมในโรงเรียน", "🗑️", "#16a34a", "#65a30d",
        "ถังขยะล้นหน้าโรงอาหาร",
        "หลังพักเที่ยง ขยะล้นถังจนส่งกลิ่นและมีแมลงวัน แม่บ้านไม่รู้ว่าถังไหนเต็มก่อน จึงเดินตรวจทุกถังทุกชั่วโมง",
        ["🗑️ ถัง 6 ใบ", "🍱 นักเรียน ~3,000 คน", "⏱️ เดินตรวจวันละ 8 รอบ"],
        ["วัดปริมาณขยะในถัง", "ตัดสินว่าเต็มหรือยัง", "แจ้งเตือนแม่บ้าน", "ติดตั้งอุปกรณ์ที่ฝาถัง"],
        ["คงไว้: ระยะจากฝาถังถึงผิวขยะ ความสูงของถัง ระดับที่ถือว่าเต็ม", "ตัดออก: สีถัง ยี่ห้อถุงขยะ ชนิดอาหารที่ทิ้ง"],
        ["ถังหน้าโรงอาหารเต็ม 80% ทุกวันช่วง 12:30–12:50 น.", "วันที่มีกิจกรรม ถังเต็มเร็วขึ้น"],
        bars([10, 20, 35, 85, 60, 40], ["10:00", "11:00", "12:00", "12:40", "13:30", "15:00"], hi=[3], unit="%", w=360, h=120, line=80, line_label="เต็ม 80%"),
        ["อ่านระยะทุก 5 วินาที", "ถ้าระยะ &lt; 10 cm → ไฟแดง + เสียงเตือน", "มิฉะนั้น → ไฟเขียว"],
        "",
        ('<span class="dev">เซนเซอร์อัลตราโซนิก</span>วัดระยะถึงผิวขยะ (cm)',
         '<span class="dev">Arduino Uno</span>ถ้าระยะน้อยกว่า 10 cm แปลว่าเต็ม',
         '<span class="dev">LED แดง/เขียว + Buzzer</span>บอกสถานะถัง'),
        "★★★☆☆", "วิทยาศาสตร์ (สิ่งแวดล้อม) · คณิตศาสตร์ (ร้อยละ)", "ต่อยอด: ส่งแจ้งเตือนผ่านมือถือ",
    ),
    case(
        "case3", 3, "เกษตรในโรงเรียน", "🥬", "#0d9488", "#22c55e",
        "แปลงผักโรงเรียนเหี่ยวในวันหยุด",
        "ชมรมปลูกผักรดน้ำทุกเช้าในวันเรียน แต่ช่วงเสาร์–อาทิตย์และวันหยุดยาวไม่มีคนรด ผักจึงเหี่ยวและตายบางส่วน",
        ["🌱 แปลงผัก 4 แปลง", "☀️ แดดจัดช่วงบ่าย", "📅 วันหยุด 2–4 วัน"],
        ["วัดความชื้นในดิน", "ตัดสินว่าดินแห้งหรือไม่", "เปิด–ปิดปั๊มน้ำ", "จ่ายไฟและเดินสายยาง"],
        ["คงไว้: ค่าความชื้นดิน (%) ระดับที่ถือว่าแห้ง เวลาเปิดปั๊ม", "ตัดออก: ชนิดผักแต่ละแปลง ชื่อสมาชิกชมรม สีสายยาง"],
        ["ดินแห้งเร็วที่สุดช่วง 13:00–16:00 น.", "รดน้ำ 10 วินาที ความชื้นเพิ่มประมาณ 20%"],
        bars([62, 55, 44, 31, 28, 52], ["06:00", "09:00", "12:00", "14:00", "16:00", "18:00"], hi=[3, 4], unit="%", w=360, h=120, line=40, line_label="แห้ง 40%"),
        ["อ่านความชื้นดิน", "ถ้าความชื้น &lt; 40% → เปิดปั๊ม 10 วินาที", "รอ 1 ชั่วโมง แล้ววนกลับไปอ่านใหม่"],
        "",
        ('<span class="dev">เซนเซอร์ความชื้นดิน</span>อ่านค่าความชื้น (%)',
         '<span class="dev">Arduino Uno</span>ถ้าดินแห้งกว่าเกณฑ์ ให้รดน้ำ',
         '<span class="dev">รีเลย์ + ปั๊มน้ำ</span>รดน้ำอัตโนมัติ'),
        "★★★☆☆", "วิทยาศาสตร์ (พืช) · การงานอาชีพ (เกษตร)", "ต่อยอด: เพิ่มแผงโซลาร์เซลล์",
    ),
    case(
        "case4", 4, "ความปลอดภัยฤดูฝน", "🌊", "#0369a1", "#6366f1",
        "น้ำท่วมขังทางเดินและที่จอดรถจักรยานยนต์",
        "ฤดูฝนของหาดใหญ่ เมื่อฝนตกหนัก น้ำท่วมขังทางเดินและที่จอดรถอย่างรวดเร็ว นักเรียนไม่รู้ล่วงหน้า จึงลุยน้ำหรือย้ายรถไม่ทัน",
        ["🌧️ พ.ย.–ธ.ค. ฝนหนัก", "🛵 ที่จอดรถ ~400 คัน", "⚠️ น้ำขึ้นภายใน 1 ชม."],
        ["วัดระดับน้ำ", "แบ่งระดับความเสี่ยง", "แจ้งเตือนด้วยไฟและเสียง", "ติดตั้งจุดวัดที่ปลอดภัย"],
        ["คงไว้: ระดับน้ำ (cm) ระดับเฝ้าระวัง ระดับอันตราย", "ตัดออก: ยี่ห้อรถ จำนวนรถแต่ละสี ชื่อผู้ขับ"],
        ["ฝนตกหนักเกิน 1 ชั่วโมง น้ำเริ่มขังที่จุดต่ำทุกครั้ง", "น้ำขึ้นประมาณ 5 cm ต่อ 15 นาทีเมื่อฝนหนัก"],
        bars([0, 2, 6, 11, 17, 21], ["0′", "15′", "30′", "45′", "60′", "75′"], hi=[4, 5], unit="cm", w=360, h=120, line=15, line_label="อันตราย 15 cm"),
        ["ระดับ &lt; 5 cm → ไฟเขียว (ปกติ)", "5–15 cm → ไฟเหลือง (เฝ้าระวัง)", "มากกว่า 15 cm → ไฟแดง + ไซเรน (ย้ายรถ)"],
        "",
        ('<span class="dev">เซนเซอร์ระดับน้ำ</span>หรืออัลตราโซนิกวัดระยะถึงผิวน้ำ',
         '<span class="dev">Arduino Uno</span>เทียบกับ 3 ระดับ (ปกติ / เฝ้าระวัง / อันตราย)',
         '<span class="dev">ไฟจราจร 3 สี + Buzzer</span>เตือนก่อนน้ำท่วมสูง'),
        "★★★★☆", "วิทยาศาสตร์ (ลมฟ้าอากาศ) · สังคมศึกษา (ภัยพิบัติในท้องถิ่น)", "เหมาะกับกลุ่มที่อยากท้าทาย",
    ),
]

CASE = '''      <section class="lesson-block">
        <h2><span class="num-pill">1.7</span><span>กรณีศึกษา: วิเคราะห์ปัญหาจริงด้วย 4 องค์ประกอบ</span></h2>
        <p>แต่ละกรณีเริ่มจาก<strong>สถานการณ์ปัญหา</strong> แล้ววิเคราะห์ด้วย 4 องค์ประกอบของแนวคิดเชิงคำนวณ ท้ายแต่ละกรณีมีแนวทาง<strong>ต่อยอดเป็นโครงงานระบบสมองกลฝังตัว</strong> (Arduino + เซนเซอร์) ที่นักเรียนพัฒนาต่อได้ในหน่วยที่ 3</p>
        <nav class="case-nav" aria-label="เลือกกรณีศึกษา">
          <a href="#case1" data-case="case1">🚌 เดินทางไปโรงเรียน</a><a href="#case2" data-case="case2">🗑️ ถังขยะล้น</a><a href="#case3" data-case="case3">🥬 แปลงผักเหี่ยว</a><a href="#case4" data-case="case4">🌊 น้ำท่วมขัง</a>
        </nav>
''' + "".join(CASES) + '''
        <div class="case-pager" hidden>
          <button type="button" class="btn btn-outline" data-step="-1">← กรณีก่อนหน้า</button>
          <span class="case-pager-count"></span>
          <button type="button" class="btn btn-primary" data-step="1">กรณีถัดไป →</button>
        </div>
        <script>
        /* แสดงกรณีศึกษาทีละ 1 กรณี (คลิกเลือกจากปุ่มด้านบน) */
        (function () {
          var nav = document.querySelector(".case-nav");
          var cases = Array.prototype.slice.call(document.querySelectorAll(".ig-case"));
          var pager = document.querySelector(".case-pager");
          if (!nav || !cases.length) return;
          nav.classList.add("is-tabs"); nav.setAttribute("role", "tablist");
          pager.hidden = false;
          var ids = cases.map(function (c) { return c.id; });
          function show(id, scroll) {
            var i = ids.indexOf(id); if (i < 0) i = 0;
            cases.forEach(function (c, k) { c.hidden = k !== i; });
            nav.querySelectorAll("a").forEach(function (a) {
              var on = a.getAttribute("data-case") === ids[i];
              a.classList.toggle("active", on); a.setAttribute("aria-selected", on ? "true" : "false");
            });
            pager.querySelector('[data-step="-1"]').disabled = i === 0;
            pager.querySelector('[data-step="1"]').disabled = i === ids.length - 1;
            pager.querySelector(".case-pager-count").textContent = "กรณีที่ " + (i + 1) + " / " + ids.length;
            if (history.replaceState) history.replaceState(null, "", "#" + ids[i]);
            if (scroll) nav.scrollIntoView({ behavior: "smooth", block: "start" });
            return i;
          }
          var cur = show((location.hash || "").slice(1), false);
          window.addEventListener("hashchange", function () {
            var h = (location.hash || "").slice(1);
            if (ids.indexOf(h) >= 0) cur = show(h, true);
          });
          nav.addEventListener("click", function (e) {
            var a = e.target.closest("a[data-case]"); if (!a) return;
            e.preventDefault(); cur = show(a.getAttribute("data-case"), false);
          });
          pager.addEventListener("click", function (e) {
            var b = e.target.closest("[data-step]"); if (!b || b.disabled) return;
            cur = show(ids[cur + Number(b.getAttribute("data-step"))] || ids[cur], true);
          });
        })();
        </script>
        <div class="try-box">
          <h3>✍️ ลองวิเคราะห์เอง: ปัญหาในโรงเรียนของเรา</h3>
          <p>เลือกปัญหา 1 เรื่องที่พบจริง แล้วตอบให้ครบ 5 ข้อ: (1) ย่อยปัญหาเป็นส่วนใดบ้าง (2) ข้อมูลใดต้องคงไว้ ข้อมูลใดตัดออก (3) รูปแบบที่สังเกตเห็นคืออะไร (4) เขียนขั้นตอนแก้ปัญหาแบบมีเงื่อนไข (5) ใช้เซนเซอร์และอุปกรณ์แสดงผลอะไร</p>
          <details><summary>ไอเดียปัญหาให้เลือก</summary><div>
            ลืมปิดไฟและพัดลมหลังเลิกเรียน · ห้องสมุดเสียงดัง · ต้นไม้หน้าอาคารไม่มีคนรดน้ำ · ประตูห้องปฏิบัติการลืมล็อก · ตู้กดน้ำดื่มน้ำหมดไม่มีใครรู้
          </div></details>
        </div>
      </section>
'''


TEST = '''      <section class="lesson-block">
        <h2><span class="num-pill">1.8</span><span>แบบทดสอบท้ายหน่วย</span></h2>
        <div class="ig-steps-wrap">
          <ol class="ig-steps">
            <li><b>10 ข้อ 10 คะแนน</b>ครอบคลุมบท 1.1–1.7</li>
            <li><b>เกณฑ์ผ่าน 8/10</b>ทำซ้ำได้ ระบบเก็บคะแนนสูงสุด</li>
            <li><b>บันทึกคะแนนอัตโนมัติ</b>ส่งขึ้น Google Sheet ของครูทันทีที่กดตรวจคำตอบ</li>
          </ol>
        </div>
      </section>

      <section id="quiz" class="lesson-block">
        <div id="unit-quiz" data-unit="unit1">
          <h2><span class="num-pill">✓</span><span>แบบทดสอบท้ายหน่วย (10 ข้อ)</span></h2>
          <p>เลือกคำตอบที่ถูกต้องที่สุดให้ครบทุกข้อ แล้วกดปุ่มตรวจคำตอบเพื่อดูคะแนนและคำอธิบายทันที</p>
          <div class="quiz-list"></div>
          <div class="quiz-result-banner" role="status" aria-live="polite"></div>
          <div class="quiz-actions">
            <button type="button" class="btn btn-primary quiz-submit-btn">ตรวจคำตอบและบันทึกคะแนน</button>
            <button type="button" class="btn btn-outline quiz-retry-btn" style="display:none;">ทำแบบทดสอบใหม่</button>
          </div>
        </div>
      </section>
'''


def redirect(old, new, label):
    html = f'''<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url={new}">
  <link rel="canonical" href="{new}">
  <title>ย้ายไปบท {label}</title>
</head>
<body>
  <p>บทเรียนนี้ย้ายไปที่ <a href="{new}">{label}</a></p>
  <script>location.replace("{new}" + location.hash);</script>
</body>
</html>
'''
    open(os.path.join(ROOT, old), "w", encoding="utf8").write(html)
    print("redirect", old, "->", new)


def update_toc(fname):
    p = os.path.join(ROOT, fname)
    s = open(p, encoding="utf8").read()
    s2, n = re.subn(r'<ul class="toc-list">.*?</ul>', toc_html(fname), s, count=1, flags=re.S)
    assert n == 1, fname
    open(p, "w", encoding="utf8").write(s2)


if __name__ == "__main__":
    page("unit1-3-decomposition.html", "บทที่ 1.3 การแยกส่วนประกอบและการย่อยปัญหา", "หน่วยที่ 1 • บทเรียนย่อยที่ 1.3",
         "การแยกส่วนประกอบและการย่อยปัญหา (Decomposition)",
         "แตกปัญหาใหญ่ที่ซับซ้อนให้เป็นปัญหาย่อยที่เข้าใจง่าย ลงมือทำได้ทีละส่วน แล้วนำมารวมเป็นคำตอบ",
         "บทที่ 1.3", DEC, "u1-c5",
         ("unit1-2-four-pillars.html", "← บทที่ 1.2 4 องค์ประกอบ"),
         ("unit1-4-abstraction.html", "บทถัดไป: 1.4 การคิดเชิงนามธรรม →"))
    page("unit1-4-abstraction.html", "บทที่ 1.4 การคิดเชิงนามธรรม", "หน่วยที่ 1 • บทเรียนย่อยที่ 1.4",
         "การคิดเชิงนามธรรม (Abstraction)",
         "ฝึกคัดกรองรายละเอียดที่จำเป็นและตัดรายละเอียดปลีกย่อยออก เพื่อสร้างแบบจำลองปัญหาที่เรียบง่ายแต่ถูกต้อง",
         "บทที่ 1.4", ABS, "u1-c3",
         ("unit1-3-decomposition.html", "← บทที่ 1.3 การแยกส่วนและการย่อยปัญหา"),
         ("unit1-5-pattern-recognition.html", "บทถัดไป: 1.5 การหารูปแบบ →"))
    page("unit1-5-pattern-recognition.html", "บทที่ 1.5 การหารูปแบบ", "หน่วยที่ 1 • บทเรียนย่อยที่ 1.5",
         "การหารูปแบบ (Pattern Recognition)",
         "สังเกตสิ่งที่เกิดซ้ำและแนวโน้มจากข้อมูล เพื่อคาดการณ์และนำวิธีแก้ปัญหาเดิมมาใช้ซ้ำ",
         "บทที่ 1.5", PAT, "u1-c6",
         ("unit1-4-abstraction.html", "← บทที่ 1.4 การคิดเชิงนามธรรม"),
         ("unit1-6-algorithm.html", "บทถัดไป: 1.6 อัลกอริทึม →"))
    page("unit1-6-algorithm.html", "บทที่ 1.6 อัลกอริทึม", "หน่วยที่ 1 • บทเรียนย่อยที่ 1.6",
         "การออกแบบอัลกอริทึม (Algorithm)",
         "เขียนลำดับขั้นตอนการแก้ปัญหาที่ชัดเจน ไม่กำกวม ด้วยโครงสร้างแบบลำดับ เงื่อนไข และวนซ้ำ",
         "บทที่ 1.6", ALG, "u1-c7",
         ("unit1-5-pattern-recognition.html", "← บทที่ 1.5 การหารูปแบบ"),
         ("unit1-7-case-study.html", "บทถัดไป: 1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ →"))
    page("unit1-7-case-study.html", "บทที่ 1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ", "หน่วยที่ 1 • บทเรียนย่อยที่ 1.7",
         "กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ",
         "อินโฟกราฟิก 4 กรณี วิเคราะห์ด้วย 4 องค์ประกอบของแนวคิดเชิงคำนวณ พร้อมแนวทางต่อยอดเป็นโครงงานระบบสมองกลฝังตัว",
         "บทที่ 1.7", CASE, "u1-c4",
         ("unit1-6-algorithm.html", "← บทที่ 1.6 อัลกอริทึม"),
         ("unit1-8-unit-test.html", "บทถัดไป: 1.8 แบบทดสอบท้ายหน่วย →"))
    page("unit1-8-unit-test.html", "บทที่ 1.8 แบบทดสอบท้ายหน่วย", "หน่วยที่ 1 • บทที่ 1.8",
         "แบบทดสอบท้ายหน่วย",
         "วัดความเข้าใจแนวคิดเชิงคำนวณทั้งหน่วย 10 ข้อ ระบบบันทึกคะแนนและส่งให้ครูอัตโนมัติ",
         "บทที่ 1.8", TEST, None,
         ("unit1-7-case-study.html", "← บทที่ 1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ"),
         ("unit2-algorithms.html", "ไปหน่วยที่ 2 อัลกอริทึม →"))
    # หน้าภาพรวมหน่วย: ย้ายแบบทดสอบท้ายหน่วยไปบท 1.8
    p = os.path.join(ROOT, "unit1-computational-thinking.html")
    s = open(p, encoding="utf8").read()
    s = re.sub(r'      <!-- Unit Summary Quiz -->\n      <section id="quiz" class="lesson-block">.*?\n      </section>\n',
               '''      <!-- Unit Summary Quiz → บท 1.8 -->
      <section id="quiz" class="lesson-block">
        <h2><span class="num-pill">5</span><span>แบบทดสอบท้ายหน่วย (10 ข้อ)</span></h2>
        <p>แบบทดสอบท้ายหน่วยย้ายไปอยู่ที่บท 1.8 แล้ว ทำได้หลังเรียนครบบท 1.1–1.7 ระบบบันทึกคะแนนให้อัตโนมัติ</p>
        <a href="unit1-8-unit-test.html" class="btn btn-primary">ไปทำแบบทดสอบท้ายหน่วย (บท 1.8) →</a>
      </section>
''', s, count=1, flags=re.S)
    open(p, "w", encoding="utf8").write(s)
    redirect("unit1-3-abstraction.html", "unit1-4-abstraction.html", "1.4 การคิดเชิงนามธรรม")
    redirect("unit1-4-case-study.html", "unit1-7-case-study.html", "1.7 กรณีศึกษาการประยุกต์ใช้แนวคิดเชิงคำนวณ")
    for f in ("unit1-computational-thinking.html", "unit1-1-meaning.html", "unit1-2-four-pillars.html"):
        update_toc(f)
    # หน้า 1.2 ชี้ไปบท 1.3 ใหม่
    p = os.path.join(ROOT, "unit1-2-four-pillars.html")
    s = open(p, encoding="utf8").read()
    s = s.replace('<a href="unit1-3-abstraction.html" class="btn btn-primary">บทถัดไป: 1.3 การคิดเชิงนามธรรม →</a>',
                  '<a href="unit1-3-decomposition.html" class="btn btn-primary">บทถัดไป: 1.3 การแยกส่วนและการย่อยปัญหา →</a>')
    open(p, "w", encoding="utf8").write(s)
