"""③ 社員向けの体の話：今日からできること"""
import sys, math
from engine import *

K = '/tmp/claude-0/s/975644787983/scratchpad/kv'
IDS = list(range(301, 311))
VOICES = [f'{K}/fast/f_{i}.wav' for i in IDS]
URL = 'https://haki-pro.com/health-management/'
plan, total = plan_timeline(VOICES, intro=0.8, gap=0.5, tail=5.0,
                            gaps=[0.5, 0.5, 0.6, 0.5, 0.6, 0.6, 0.6, 0.6, 0.5])
QR = qr_image(URL, 300)
CX, CY = W / 2, H / 2
PALE = 0xFF9FE0B9
SUB = 0xFFBFDCCB


def wave_path(x0, x1, y, amp, phase=0.0, n=160):
    p = skia.Path()
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        yy = y + amp * math.sin(i / n * math.pi * 5 + phase)
        if i == 0:
            p.moveTo(x, yy)
        else:
            p.lineTo(x, yy)
    return p


# 1 プロ野球選手は、試合の前に、必ず体を整えます。
def s1(c, t, d):
    # 波打つ線が、まっすぐに整う
    amp = 70 * (1 - ease_in_out(prog(t, 1.6, 1.8)))
    c.drawPath(wave_path(200, W - 200, 760, amp, phase=t * 2.2), paint(LEAF, 1, 6))
    draw_text(c, 'プロ野球選手は、試合の前に', CX, 330, 64, WHITE, 500, reveal=prog(t, 0.0, 0.9))
    draw_text(c, '必ず、[体を整える]。', CX, 500, 104, WHITE, 700, reveal=prog(t, 1.6, 0.9), hi_color=PALE)


# 2 働く人も同じです。体が整うと、仕事の力が出ます。
def s2(c, t, d):
    draw_text(c, '働く人も、同じ。', CX, 330, 72, INK, 500, reveal=prog(t, 0.0, 0.7))
    line(c, 200, 470, W - 200, 470, LEAF, 6, 1, ease_out(prog(t, 0.2, 1.0)))
    draw_text(c, '体が整うと、[仕事の力]が出る。', CX, 680, 96, INK, 700, reveal=prog(t, 1.4, 1.0))


# 3 座りっぱなしが続くと、背中が丸まり、肩と腰に負担がかかります。
def spine(c, t_bend, x, top, bottom, color, width=8):
    """背骨の線。t_bend 0 でまっすぐ、1 で前に丸まる"""
    b = t_bend
    p = skia.Path()
    p.moveTo(x, bottom)
    p.cubicTo(x - 10, bottom - 150, x + 20 + 150 * b, top + 200, x + 20 + 110 * b, top + 50 * b)
    c.drawPath(p, paint(color, 1, width))
    # 頭
    c.drawCircle(x + 26 + 140 * b, top - 36 + 70 * b, 34, paint(color, 1, width))
    return p


def s3(c, t, d):
    draw_text(c, '座りっぱなしが続くと', 160, 230, 60, WHITE, 500, 'left', reveal=prog(t, 0.0, 0.8))
    b = ease_in_out(prog(t, 0.8, 2.0))
    # いす
    line(c, 1180, 820, 1480, 820, 0x55FFFFFF, 6, 1, ease_out(prog(t, 0.2, 0.6)))
    line(c, 1180, 820, 1180, 960, 0x55FFFFFF, 6, 1, ease_out(prog(t, 0.3, 0.6)))
    line(c, 1480, 820, 1480, 960, 0x55FFFFFF, 6, 1, ease_out(prog(t, 0.3, 0.6)))
    spine(c, b, 1240, 330, 800, WHITE)
    draw_text(c, '背中が、丸まる。', 160, 460, 88, WHITE, 700, 'left', reveal=prog(t, 1.4, 0.8))
    # 肩・腰に負担の印
    for i, (lab, x, y, st) in enumerate([('肩', 1240 + 40 + 120 * b, 470, 2.6), ('腰', 1240, 760, 3.4)]):
        r = ease_out_back(prog(t, st, 0.5))
        if r > 0:
            c.drawCircle(x, y, 46 * r, paint(LEAF, 0.35))
            c.drawCircle(x, y, 16 * r, paint(LEAF))
    draw_text(c, '[肩]と[腰]に負担がかかる。', 160, 640, 76, WHITE, 700, 'left', reveal=prog(t, 2.6, 1.0), hi_color=PALE)


# 4 国の運動のガイドも、座りすぎに気をつけるよう勧めています。
def s4(c, t, d):
    draw_text(c, '国の運動のガイドも', CX, 330, 60, INK, 500, reveal=prog(t, 0.0, 0.8))
    draw_text(c, '「[座りすぎ]に、注意」', CX, 560, 120, INK, 700, reveal=prog(t, 1.0, 1.0))
    line(c, CX - 620, 650, CX + 620, 650, LEAF, 5, 1, ease_out(prog(t, 1.8, 0.9)))
    draw_text(c, '出典：厚生労働省「健康づくりのための身体活動・運動ガイド2023」', CX, 990, 28, INK, 500,
              alpha=0.75, reveal=prog(t, 1.6, 0.7))


# 5 今日からできることを、3つ。
def s5(c, t, d):
    draw_text(c, '今日からできること', CX, 380, 84, WHITE, 700, reveal=prog(t, 0.0, 0.8))
    for i in range(3):
        r = ease_out_back(prog(t, 1.0 + i * 0.3, 0.5))
        x = CX - 300 + i * 300
        if r > 0:
            draw_text(c, str(i + 1), x, 720, 200 * r + 1, PALE, 700)


def item_head(c, t, n, title, sub, color, subcol):
    draw_text(c, n, 220, 300, 140, LEAF, 700, 'left', reveal=prog(t, 0.0, 0.5))
    draw_text(c, title, 220, 520, 80, color, 700, 'left', reveal=prog(t, 0.4, 0.9))
    draw_text(c, sub, 220, 640, 56, subcol, 500, 'left', reveal=prog(t, 2.0, 0.8))


# 6 ひとつ。肩を大きく後ろに回して、肩甲骨を動かす。
def s6(c, t, d):
    item_head(c, t, '1', '肩を大きく、後ろに回す。', '肩甲骨を動かす', INK, INK)
    # 円を後ろ回りに一周しつづける点
    cx, cy, R = 1450, 560, 200
    k = ease_out(prog(t, 0.3, 0.8))
    c.drawCircle(cx, cy, R * k, paint(0xFFCFE3D6, 1, 5))
    if k >= 1:
        a = -math.pi / 2 - (t - 1.1) * 2.4
        # 通った跡
        sweep = 140
        oval = skia.Rect.MakeXYWH(cx - R, cy - R, 2 * R, 2 * R)
        c.drawArc(oval, math.degrees(a), sweep, False, paint(LEAF, 1, 10))
        c.drawCircle(cx + R * math.cos(a), cy + R * math.sin(a), 22, paint(LEAF))
        draw_text(c, '後ろへ', cx, cy + 18, 48, INK, 500, alpha=0.7)


# 7 ふたつ。立って胸を開き、背中を伸ばす。
def s7(c, t, d):
    item_head(c, t, '2', '立って、胸を開く。', '背中を伸ばす', WHITE, SUB)
    cx, cy = 1450, 560
    k = ease_in_out(prog(t, 0.6, 1.4))
    # 胸から左右へ開く2本の線と、上へ伸びる線
    line(c, cx, cy, cx - 260 * k, cy - 60 * k, PALE, 8, 1)
    line(c, cx, cy, cx + 260 * k, cy - 60 * k, PALE, 8, 1)
    line(c, cx, cy + 240, cx, cy - 300 * ease_out(prog(t, 1.6, 1.2)), WHITE, 8, 1)
    c.drawCircle(cx, cy, 14, paint(LEAF))


# 8 みっつ。片足を後ろに引いて、足の付け根の前を伸ばす。
def s8(c, t, d):
    item_head(c, t, '3', '片足を後ろに引く。', '足の付け根の前を伸ばす', INK, INK)
    hx, hy = 1420, 440
    k = ease_in_out(prog(t, 0.6, 1.4))
    # 前の足・後ろの足（後ろへ引いていく）
    line(c, hx, hy, hx + 160, hy + 260, INK, 8, 1)
    line(c, hx + 160, hy + 260, hx + 170, hy + 480, INK, 8, 1)
    bx = hx - 120 - 200 * k
    line(c, hx, hy, bx, hy + 300 + 40 * k, LEAF, 10, 1)
    line(c, bx, hy + 300 + 40 * k, bx - 120 - 60 * k, hy + 480, INK, 8, 1)
    line(c, hx, hy, hx + 10, hy - 300, INK, 8, 1)
    c.drawCircle(hx + 14, hy - 350, 36, paint(INK, 1, 8))
    r = ease_out_back(prog(t, 2.2, 0.5))
    if r > 0:
        c.drawCircle(hx - 30, hy + 40, 40 * r, paint(LEAF, 0.3))


# 9 そして、こまめに立ち上がって、体を動かす。
def s9(c, t, d):
    b = 1 - ease_in_out(prog(t, 0.4, 1.6))
    spine(c, b, 1240, 260, 800, WHITE)
    draw_text(c, 'そして、', 160, 330, 64, WHITE, 500, 'left', reveal=prog(t, 0.0, 0.6))
    draw_text(c, '[こまめに]立ち上がる。', 160, 520, 96, WHITE, 700, 'left', reveal=prog(t, 0.6, 1.0), hi_color=PALE)
    line(c, 160, 600, 960, 600, LEAF, 6, 1, ease_out(prog(t, 1.6, 0.9)))


# 10 HAKI pro は毎月会社に伺い、社員の皆さんと一緒に体を動かします。（最後：アドレスとQR）
def s10(c, t, d):
    draw_text(c, '毎月、会社に伺い、', 200, 280, 64, WHITE, 500, 'left', reveal=prog(t, 0.0, 0.8))
    draw_text(c, '社員の皆さんと一緒に動かす。', 200, 430, 80, WHITE, 700, 'left', reveal=prog(t, 1.4, 1.0))
    k = ease_out(prog(t, 2.6, 0.9))
    line(c, 200, 560, 200 + 900 * k, 560, LEAF, 6, 1)
    draw_text(c, 'HAKI pro', 200, 680, 72, PALE, 700, 'left', reveal=prog(t, 3.0, 0.7), track=0.04)
    draw_text(c, 'haki-pro.com/health-management/', 200, 860, 44, WHITE, 500, 'left', reveal=prog(t, 4.2, 0.8))
    draw_text(c, '無料のアンケートは、こちらから', 200, 930, 34, SUB, 500, 'left', reveal=prog(t, 4.4, 0.8))
    draw_text(c, '音楽：Between Moments / HoliznaCC0（CC0）', W - 200, 1030, 24, 0xFF9FC4AE, 500, 'right',
              reveal=prog(t, 4.6, 0.6))
    qk = ease_out(prog(t, 4.2, 0.7))
    if qk > 0:
        s = 300
        x, y = W - 200 - s, 470
        c.drawRect(skia.Rect.MakeXYWH(x - 24, y - 24, s + 48, s + 48), paint(WHITE, qk))
        p = skia.Paint(AntiAlias=False)
        p.setAlphaf(qk)
        c.drawImageRect(QR, skia.Rect.MakeXYWH(x, y + (1 - qk) * 20, s, s), skia.SamplingOptions(), p)


SCENES = [
    (GREEN, s1, 'cut'), (WHITE, s2, 'side'), (GREEN, s3, 'up'), (WHITE, s4, 'side'),
    (GREEN, s5, 'up'), (WHITE, s6, 'side'), (GREEN, s7, 'side'), (WHITE, s8, 'side'),
    (GREEN, s9, 'up'), (GREEN, s10, 'side'),
]
film = Film(SCENES, plan, total)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        for i, st in enumerate(film.starts[:-1]):
            en = film.starts[i + 1]
            still(film, min(en - 0.05, st + (en - st) * 0.85), f'{K}/st3_{i+1:02d}.png')
        print('total', round(total, 2))
    elif mode == 'audio':
        mix_audio(VOICES, plan, total, f'{K}/music/between.mp3', f'{K}/v3_mix.wav')
    elif mode == 'video':
        render(film, total, f'{K}/v3_mix.wav', f'{K}/v3.mp4')
