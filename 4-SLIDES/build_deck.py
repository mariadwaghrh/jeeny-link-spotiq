"""Builds Jeeny_LINK_Pitch_EN.pptx and Jeeny_LINK_Pitch_AR.pptx (editable, 16:9).
Edit the SLIDES text below and run:  python build_deck.py"""
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Emu, Pt

MAGENTA, PURPLE, PINK, WHITE, GREY = (RGBColor(0xE5, 0x09, 0x7F), RGBColor(0x3A, 0x14, 0x50),
                                      RGBColor(0xFD, 0xEE, 0xF6), RGBColor(0xFF, 0xFF, 0xFF), RGBColor(0x6B, 0x5B, 0x78))
W, H = Emu(12192000), Emu(6858000)
IN = 914400

# kind: "cover" | "cards" | "list" | "close"
SLIDES = {
"en": [
 dict(kind="cover", kicker="JEENY NEXT STOP · TRACK 01 · JEENY MICRO-MOBILITY", title="Jeeny LINK",
      sub="One trip. Car + scooter. One booking.",
      body="Jeeny LINK is the product. SPOTIQ is the intelligence behind it. The web demo is the prototype that proves it.",
      cards=[("Osaid Alhaw", "Product & AI/Data"), ("Gaith Almomany", "App & UX"), ("Kamal Alguza", "Research & Business"), ("Maria", "UI & Pitch")]),
 dict(kind="cards", kicker="02 · PROBLEM", title="The car gets stuck in the last congested kilometre.",
      sub="And arriving doesn't finish the journey: once downtown, people still need to move between several nearby places.",
      cards=[("Last km, slowest km", "Rush hour into Al-Balad crawls at the very end of the trip."),
             ("Then the hop-around", "Trips between nearby stops are too short for a car and too long to walk in the heat.")]),
 dict(kind="cards", kicker="03 · PERSONAS", title="Two riders, one connected journey.",
      cards=[("The rush-hour student", "Commutes from Khalda to Downtown or campus around 8:00. Budget-sensitive, short on time, already uses Jeeny.\nPain: 59 min stuck in traffic, and the fare climbs every minute."),
             ("The downtown explorer", "Visitor or resident moving between the Roman Theatre, Al-Balad and Rainbow Street.\nPain: every short hop means a new booking, a new wait, or a long uphill walk.")]),
 dict(kind="list", kicker="04 · EVIDENCE · DESK RESEARCH ONLY", title="The pattern already exists. The connected journey doesn't.",
      items=["Congestion can add about 40 min to a 12 km trip in Amman, and delays cost about 1.5 billion JOD a year (Jordan Strategy Forum, Oct 2026).",
             "Careem Bike in Dubai passed 7 million trips (7.35m, Dubai Media Office, Oct 2024).",
             "Uber already shows Lime scooters inside its app in several countries (uber.com/ride/scooters).",
             "E-Ride Jo runs shared scooters in Jordan and has a campus agreement with GJU (gju.edu.jo).",
             "Jeeny announced first/last-mile access with Medina Bus and lists micro-mobility as its next stage (arabnews.com)."],
      side=("What we still must validate in a pilot", ["Do riders accept a car-to-scooter switch?", "Real time saved on live roads",
             "Hub placement and rebalancing cost", "Forecast accuracy on real demand", "Safety, helmets and winter rules"]),
      foot="No surveys conducted. No partnership with any scooter operator is claimed."),
 dict(kind="cards", kicker="05 · SOLUTION", title="One connected journey.",
      cards=[("1 · Jeeny car", "to a LINK hub at the edge of the jam"), ("2 · Reserved scooter", "or a walk when shorter, between nearby stops"),
             ("3 · Approved hub", "return near your final stop")],
      foot="SPOTIQ underneath: forecasts scooter availability and explains every recommendation."),
 dict(kind="cards", kicker="06 · HOW AI IS USED", title="From forecast to instant re-plan.",
      cards=[("Forecast", "XGBoost, chosen from 6 models, predicts scooter requests per hub for the next hour. About 25% more accurate than \"same hour last week\"; its 80% range was right about 80% of the time."),
             ("Availability", "Scooter stock vs forecast becomes the probability of finding a scooter."),
             ("Explainable recommendation", "Weighted score per segment: time 30, cost 25, congestion 20, availability 15, preference 10."),
             ("Instant re-planning", "A hub empties or rain starts: the plan changes live and tells the rider why.")],
      foot="Model trained in Python on simulated Amman data and tested on 12 unseen days."),
 dict(kind="list", kicker="07 · WHAT WE BUILT TODAY", title="A working rider prototype.",
      items=["Jeeny-style Home with a LINK tile and \"Where to?\"", "Planner: origin, destination, time, preference, add / remove / reorder stops",
             "Two loadable demo scenarios", "LINK vs direct car with time, fare and scooter probability", "\"Why?\" per segment with weighted factor scores",
             "Route map (Leaflet + OpenStreetMap) with a drawn fallback", "Ops panel: hub stock +/− and a rain toggle",
             "Live re-plan: First Circle at 0 → Lweibdeh hub", "Explicit confirm, 15-min scooter hold with code", "Animated trip and summary with time saved",
             "English / Arabic switch"]),
 dict(kind="cards", kicker="08 · BUSINESS MODEL", title="One booking, three levers.",
      cards=[("Combined fare", "Jeeny ride fare + scooter fare in one booking.\nIllustrative: car 0.35 base + 0.20/km + 0.03/min; scooter 0.20 unlock + 0.06/min."),
             ("LINK Pass (future)", "Monthly student pass for commuting."),
             ("Smarter placement (future)", "Forecast-led rebalancing means fewer lost rides.")]),
 dict(kind="cards", kicker="09 · GO-TO-MARKET · PROPOSED", title="Proposed pilot at Al-Ahliyya Amman University.",
      sub="Jeeny is AAU's official transport partner since 2025 (Jordan News). The LINK pilot is a proposal, not launched.",
      cards=[("1 · Campus hubs", "Gate, faculties, nearby student housing"), ("2 · Measure", "Time saved, scooter availability, repeat riders"),
             ("3 · Expand", "Flat city corridors, e.g. Ras Al-Ain → Downtown")],
      foot="Rain → car mode: in winter, LINK doesn't stop, it becomes a car. Snow → scooters paused."),
 dict(kind="close", kicker="10 · WHY US", title="Scooter apps rent you a scooter.\nJeeny LINK gets you to your destination.",
      body="Jeeny already has the riders, the app and the campus relationship. LINK adds the last kilometre, with SPOTIQ deciding when a scooter actually helps."),
],
"ar": [
 dict(kind="cover", kicker="JEENY NEXT STOP · المسار 01 · التنقّل الخفيف من Jeeny", title="Jeeny LINK",
      sub="رحلة واحدة. سيارة + سكوتر. حجز واحد.",
      body="Jeeny LINK هو المنتج، وSPOTIQ هو الذكاء الذي يقف خلفه، والعرض التجريبي على الويب هو النموذج الأولي الذي يثبت ذلك.",
      cards=[("أسيد الحو", "المنتج والذكاء الاصطناعي/البيانات"), ("غيث المومني", "التطبيق وتجربة المستخدم"), ("كمال الجوزة", "البحث والأعمال"), ("ماريا", "الواجهة والعرض")]),
 dict(kind="cards", kicker="02 · المشكلة", title="السيارة تعلق في الكيلومتر الأخير المزدحم.",
      sub="والوصول لا يُنهي الرحلة: فبمجرد الوصول إلى وسط البلد، يحتاج الناس إلى التنقّل بين عدة أماكن قريبة.",
      cards=[("الكيلومتر الأخير هو الأبطأ", "في ساعة الذروة، تزحف الحركة نحو البلد في آخر الرحلة تمامًا."),
             ("ثم التنقّل بين الأماكن", "المشاوير بين الأماكن القريبة أقصر من أن تحتاج سيارة، وأطول من أن تُمشى في الحر.")]),
 dict(kind="cards", kicker="03 · الشخصيات", title="راكبان، ورحلة واحدة متصلة.",
      cards=[("طالب ساعة الذروة", "يتنقّل من خلدا إلى وسط البلد أو الجامعة نحو الساعة 8:00. ميزانيته محدودة، ووقته ضيق، ويستخدم Jeeny أصلًا.\nالمعاناة: 59 دقيقة عالقًا في الازدحام، والأجرة ترتفع كل دقيقة."),
             ("مستكشف وسط البلد", "زائر أو مقيم يتنقّل بين المدرج الروماني والبلد وشارع الرينبو.\nالمعاناة: كل مشوار قصير يعني حجزًا جديدًا، أو انتظارًا جديدًا، أو مشيًا طويلًا صعودًا.")]),
 dict(kind="list", kicker="04 · الأدلة · بحث مكتبي فقط", title="النمط موجود بالفعل. أما الرحلة المتصلة فلا.",
      items=["الازدحام قد يضيف نحو 40 دقيقة إلى رحلة طولها 12 كم في عمّان، والتأخير يكلّف نحو 1.5 مليار دينار سنويًا (منتدى الاستراتيجيات الأردني، أكتوبر 2026).",
             "تجاوزت Careem Bike في دبي 7 ملايين رحلة (7.35 مليون، المكتب الإعلامي لحكومة دبي، أكتوبر 2024).",
             "تعرض Uber سكوترات Lime داخل تطبيقها في عدة دول (uber.com/ride/scooters).",
             "تشغّل E-Ride Jo سكوترات مشتركة في الأردن، ولديها اتفاقية مع حرم الجامعة الألمانية الأردنية (gju.edu.jo).",
             "أعلنت Jeeny عن وصول للميل الأول والأخير مع Medina Bus، وتذكر التنقّل الخفيف كمرحلتها التالية (arabnews.com)."],
      side=("ما يجب أن نتحقق منه في التجربة", ["هل يقبل الركاب التحويل من السيارة إلى السكوتر؟", "الوقت الفعلي الموفَّر على الطرق الحقيقية",
             "مواقع المحطات وتكلفة إعادة التوزيع", "دقة التوقع على الطلب الحقيقي", "السلامة والخوذ وقواعد الشتاء"]),
      foot="لم نُجرِ أي استبيانات، ولا ندّعي أي شراكة مع أي مشغّل سكوتر."),
 dict(kind="cards", kicker="05 · الحل", title="رحلة واحدة متصلة.",
      cards=[("1 · سيارة Jeeny", "إلى محطة LINK عند طرف الازدحام"), ("2 · سكوتر محجوز", "أو مشي حين يكون أقصر، بين الأماكن القريبة"),
             ("3 · محطة معتمدة", "إعادة السكوتر قرب محطتك الأخيرة")],
      foot="SPOTIQ في الخلفية: يتوقع توفّر السكوترات ويشرح كل توصية."),
 dict(kind="cards", kicker="06 · كيف نستخدم الذكاء الاصطناعي", title="من التوقع إلى إعادة التخطيط الفورية.",
      cards=[("التوقع", "نموذج XGBoost، المختار من بين 6 نماذج، يتوقع طلبات السكوتر لكل محطة للساعة القادمة. أدق بنحو 25% من \"نفس الساعة الأسبوع الماضي\"، ونطاق الـ80% كان صحيحًا في نحو 80% من الحالات."),
             ("التوفّر", "عدد السكوترات مقابل التوقع يصبح احتمال إيجاد سكوتر."),
             ("توصية قابلة للتفسير", "علامة موزونة لكل جزء من الرحلة: الوقت 30، التكلفة 25، الازدحام 20، التوفّر 15، التفضيل 10."),
             ("إعادة تخطيط فورية", "تفرغ محطة أو يبدأ المطر: تتغيّر الخطة مباشرة وتخبر الراكب بالسبب.")],
      foot="النموذج مدرَّب بلغة Python على بيانات محاكاة لعمّان، ومختبَر على 12 يومًا لم يرها من قبل."),
 dict(kind="list", kicker="07 · ما بنيناه اليوم", title="نموذج أولي يعمل للراكب.",
      items=["شاشة رئيسية بأسلوب Jeeny مع بطاقة LINK و\"إلى أين؟\"", "المخطِّط: الانطلاق، الوجهة، الوقت، التفضيل، وإضافة المحطات وحذفها وترتيبها",
             "سيناريوهان تجريبيان جاهزان", "LINK مقابل السيارة المباشرة، مع الوقت والأجرة واحتمال إيجاد سكوتر", "\"لماذا؟\" لكل جزء من الرحلة مع علامات العوامل",
             "خريطة المسار (Leaflet + OpenStreetMap) مع خريطة مرسومة احتياطية", "لوحة العمليات: عدد السكوترات +/− وزر المطر",
             "إعادة تخطيط مباشرة: الدوار الأول عند 0 ← محطة اللويبدة", "تأكيد صريح، وحجز سكوتر 15 دقيقة مع رمز", "رحلة متحركة وملخص بالوقت الموفَّر",
             "التبديل بين العربية والإنجليزية"]),
 dict(kind="cards", kicker="08 · نموذج العمل", title="حجز واحد، وثلاثة مصادر دخل.",
      cards=[("أجرة مجمّعة", "أجرة رحلة Jeeny + أجرة السكوتر في حجز واحد.\nللتوضيح: السيارة 0.35 أساسي + 0.20/كم + 0.03/دقيقة؛ السكوتر 0.20 فتح + 0.06/دقيقة."),
             ("اشتراك LINK (مستقبلي)", "اشتراك شهري للطلاب للتنقّل اليومي."),
             ("توزيع أذكى (مستقبلي)", "إعادة التوزيع المبنية على التوقع تعني رحلات ضائعة أقل.")]),
 dict(kind="cards", kicker="09 · الدخول إلى السوق · مقترح", title="تجربة مقترحة في جامعة عمّان الأهلية.",
      sub="Jeeny شريك النقل الرسمي لجامعة عمّان الأهلية منذ 2025 (Jordan News). تجربة LINK مقترحة ولم تُطلق بعد.",
      cards=[("1 · محطات الحرم الجامعي", "البوابة، والكليات، وسكن الطلاب القريب"), ("2 · القياس", "الوقت الموفَّر، وتوفّر السكوتر، والركاب المتكررون"),
             ("3 · التوسّع", "ممرات مستوية في المدينة، مثل رأس العين ← وسط البلد")],
      foot="المطر ← وضع السيارة: في الشتاء لا يتوقف LINK، بل يصبح سيارة. الثلج ← إيقاف السكوترات مؤقتًا."),
 dict(kind="close", kicker="10 · لماذا نحن", title="تطبيقات السكوتر تؤجّرك سكوترًا.\nJeeny LINK يوصلك إلى وجهتك.",
      body="لدى Jeeny بالفعل الركاب والتطبيق والعلاقة مع الجامعة. يضيف LINK الكيلومتر الأخير، ويقرّر SPOTIQ متى يساعد السكوتر فعلًا."),
]}


def _rtl(p):
    pPr = p._p.get_or_add_pPr()
    pPr.set("rtl", "1")
    pPr.set("algn", "r")


def text(slide, x, y, w, h, value, size, color, bold=False, rtl=False, align=None, font="Arial", anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Emu(int(x)), Emu(int(y)), Emu(int(w)), Emu(int(h)))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    for i, line in enumerate(value.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        r = p.add_run()
        r.text = line
        r.font.size, r.font.bold, r.font.color.rgb, r.font.name = Pt(size), bold, color, font
        r._r.get_or_add_rPr().set("lang", "ar-JO" if rtl else "en-US")
        if rtl:
            _rtl(p)
            rPr = r._r.get_or_add_rPr()
            cs = rPr.find(qn("a:cs"))
            if cs is None:
                cs = rPr.makeelement(qn("a:cs"), {})
                rPr.append(cs)
            cs.set("typeface", font)
        elif align is not None:
            p.alignment = align
    return tb


def card(slide, x, y, w, h, head, body, rtl, dark=False):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Emu(int(x)), Emu(int(y)), Emu(int(w)), Emu(int(h)))
    s.adjustments[0] = 0.08
    s.fill.solid()
    s.fill.fore_color.rgb = RGBColor(0x52, 0x25, 0x6B) if dark else PINK
    s.line.fill.background()
    pad = 0.2 * IN
    hh = 0.85 * IN if len(head) > 30 else 0.5 * IN
    text(slide, x + pad, y + pad, w - 2 * pad, hh, head, 19, WHITE if dark else MAGENTA, True, rtl)
    if body:
        text(slide, x + pad, y + pad + hh, w - 2 * pad, h - hh - 2 * pad, body, 15, WHITE if dark else PURPLE, False, rtl)


def build(lang):
    rtl = lang == "ar"
    prs = Presentation()
    prs.slide_width, prs.slide_height = W, H
    M = 0.6 * IN
    CW = W - 2 * M
    for n, s in enumerate(SLIDES[lang], 1):
        sl = prs.slides.add_slide(prs.slide_layouts[6])
        dark = s["kind"] in ("cover", "close")
        bg = sl.background.fill
        bg.solid()
        bg.fore_color.rgb = PURPLE if dark else WHITE
        if not dark:
            bar = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, Emu(int(0.09 * IN)))
            bar.fill.solid(); bar.fill.fore_color.rgb = MAGENTA; bar.line.fill.background()
        text(sl, M, 0.35 * IN, CW, 0.4 * IN, s["kicker"], 12, MAGENTA, True, rtl)
        text(sl, M, H - 0.5 * IN, CW, 0.3 * IN, f"jeeny LINK   ·   {n} / 10", 10, WHITE if dark else GREY, False, False,
             align=PP_ALIGN.RIGHT if rtl else PP_ALIGN.LEFT)
        if s["kind"] == "cover":
            text(sl, M, 1.0 * IN, CW, 1.2 * IN, s["title"], 60, WHITE, True, rtl, font="Arial")
            text(sl, M, 2.2 * IN, CW, 0.6 * IN, s["sub"], 24, RGBColor(0xFF, 0x8C, 0xC6), True, rtl)
            text(sl, M, 2.9 * IN, CW, 0.8 * IN, s["body"], 15, WHITE, False, rtl)
            cw = (CW - 3 * 0.2 * IN) / 4
            for i, (a, b) in enumerate(s["cards"]):
                k = 3 - i if rtl else i
                card(sl, M + k * (cw + 0.2 * IN), 4.3 * IN, cw, 1.5 * IN, a, b, rtl, dark=True)
            continue
        if s["kind"] == "close":
            text(sl, M, 1.6 * IN, CW, 2.2 * IN, s["title"], 40, WHITE, True, rtl)
            text(sl, M, 4.1 * IN, CW, 1.2 * IN, s["body"], 17, WHITE, False, rtl)
            continue
        text(sl, M, 0.75 * IN, CW, 0.9 * IN, s["title"], 30, PURPLE, True, rtl)
        y = 1.65 * IN
        if s.get("sub"):
            text(sl, M, y, CW, 0.8 * IN, s["sub"], 15, GREY, False, rtl)
            y += 0.9 * IN
        foot_h = 0.55 * IN if s.get("foot") else 0
        avail = H - 0.7 * IN - foot_h - y
        if s["kind"] == "cards":
            cards = s["cards"]
            cols = 2 if len(cards) == 4 else len(cards)
            rows = 2 if len(cards) == 4 else 1
            gap = 0.25 * IN
            cw = (CW - (cols - 1) * gap) / cols
            ch = min((avail - (rows - 1) * gap) / rows, (1.9 if rows == 2 else 2.6) * IN)
            for i, (a, b) in enumerate(cards):
                r, c = divmod(i, cols)
                if rtl:
                    c = cols - 1 - c
                card(sl, M + c * (cw + gap), y + r * (ch + gap), cw, ch, a, b, rtl)
        else:
            side = s.get("side")
            lw = CW * (0.6 if side else 1.0)
            lx = M + (CW - lw) if (rtl and side) else M
            items = s["items"]
            if not side and len(items) > 6:
                half = (len(items) + 1) // 2
                colw = (CW - 0.4 * IN) / 2
                for ci, chunk in enumerate((items[:half], items[half:])):
                    cx = M + ((1 - ci) if rtl else ci) * (colw + 0.4 * IN)
                    text(sl, cx, y, colw, avail, "\n".join("•  " + it for it in chunk), 17, PURPLE, False, rtl)
            else:
                text(sl, lx, y, lw, avail, "\n".join("•  " + it for it in items), 16, PURPLE, False, rtl)
            if side:
                sw = CW - lw - 0.3 * IN
                sx = M if rtl else M + lw + 0.3 * IN
                card(sl, sx, y, sw, avail, side[0], "\n".join("•  " + t for t in side[1]), rtl)
        if s.get("foot"):
            text(sl, M, H - 0.7 * IN - foot_h + 0.05 * IN, CW, foot_h, s["foot"], 13, MAGENTA, True, rtl)
    out = f"Jeeny_LINK_Pitch_{lang.upper()}.pptx"
    prs.save(out)
    return out


if __name__ == "__main__":
    for lg in ("en", "ar"):
        print(build(lg))
