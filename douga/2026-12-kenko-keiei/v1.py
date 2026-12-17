"""① 会社向けの宣伝：組織のパーソナルトレーナー HAKI pro"""
import sys, math
from engine import *

K = '/tmp/claude-0/s/975644787983/scratchpad/kv'
IDS = list(range(101, 111))
VOICES = [f'{K}/trim/trim_{i}.wav' for i in IDS]
URL = 'https://haki-pro.com/health-management/'
plan, total = plan_timeline(VOICES, intro=0.8, gap=0.5, tail=4.5,
                            gaps=[0.4, 0.7, 0.35, 0.6, 0.5, 0.5, 0.6, 0.6, 0.6])
QR = qr_image(URL, 300)
CX, CY = W / 2, H / 2


def out_k(t, d, dur=0.35):
    """場面の終わりに文字が少し上へ抜ける"""
    return ease_in_out((t - (d - dur)) / dur)


# 1 元プロ野球選手が、会社のパーソナルトレーナーになります。
def s1(c, t, d):
    # 一本の線が左から走り、真ん中で止まる
    k = ease_out(prog(t, 0.0, 0.9))
    line(c, 0, CY + 230, W * 0.5 + 420 * k, CY + 230, LEAF, 6, 1, k)
    lines_block(c, ['元プロ野球選手が、'], CX, CY - 70, 64, WHITE, 500, reveal=prog(t, 0.25, 0.9))
    lines_block(c, ['会社の[パーソナルトレーナー]に。'], CX, CY + 130, 96, WHITE, 700,
                reveal=prog(t, 1.9, 1.0), hi_color=0xFF9FE0B9)


# 2 HAKI pro 代表、安部友裕です。
def s2(c, t, d):
    k = ease_out(prog(t, 0.1, 0.8))
    line(c, CX - 300, CY + 60, CX + 300, CY + 60, LEAF, 5, 1, k)
    draw_text(c, 'HAKI pro 代表', CX, CY - 150, 46, INK, 500, reveal=prog(t, 0.2, 0.6))
    draw_text(c, '安部 友裕', CX, CY + 20, 120, INK, 700, reveal=prog(t, 0.6, 0.8), track=0.08)
    draw_text(c, '元 広島東洋カープ 内野手', CX, CY + 150, 40, INK, 500, alpha=0.85, reveal=prog(t, 1.2, 0.7))


# 3 首や肩がつらい。腰が痛い。ストレスがたまる。
VOICE3 = [('首や肩が、つらい。', ''), ('腰が、痛い。', ''), ('ストレスが、たまる。', '')]
VT = [0.0, 1.55, 2.85]


def s3_draw(c, t, d, shrink=0.0):
    for i, (txt, who) in enumerate(VOICE3):
        r = prog(t, VT[i], 0.7)
        y = 300 + i * 220 - shrink * 120
        x = 340
        a = 1 - shrink * 0.45
        line(c, x, y + 70, W - 340, y + 70, 0x33FFFFFF, 2, a, ease_out(r))
        draw_text(c, '「' + txt + '」', x, y, 78, WHITE, 700, 'left', a, reveal=r)
        draw_text(c, who, W - 340, y, 36, 0xFFBFDCCB, 500, 'right', a, reveal=prog(t, VT[i] + 0.3, 0.6))


def s3(c, t, d):
    s3_draw(c, t, d)


# 4 職場から、こんな声が上がっていませんか。
def s4(c, t, d):
    k = ease_in_out(prog(t, 0, 0.7))
    s3_draw(c, 99, 1, shrink=k)
    # 下から問いかけ
    draw_text(c, '職場から、こんな声が上がっていませんか。', CX, 900, 64, 0xFF9FE0B9, 700,
              reveal=prog(t, 0.35, 0.9))


# 5 月に1回、専門家が会社に来て、60分の運動指導をします。
MONTHS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']


def month_line(c, t, y, start=0.0, step=0.12, color=INK, dot=LEAF, labels=True, alpha=1.0):
    x0, x1 = 260, W - 260
    k = ease_out(prog(t, start, 0.8))
    line(c, x0, y, x1, y, 0xFFCFE3D6 if color == INK else 0x55FFFFFF, 4, alpha, k)
    for i in range(12):
        x = x0 + (x1 - x0) * i / 11
        r = ease_out_back(prog(t, start + 0.5 + i * step, 0.35))
        if r > 0:
            c.drawCircle(x, y, 13 * r, paint(dot, alpha))
        if labels:
            draw_text(c, MONTHS[i] + 'か月', x, y + 66, 32, color, 500, alpha=alpha * 0.8,
                      reveal=prog(t, start + 0.5 + i * step, 0.4))


def s5(c, t, d):
    draw_text(c, '月に[1回]、専門家が会社へ。', CX, 300, 84, INK, 700, reveal=prog(t, 0.0, 0.9))
    month_line(c, t, 560, start=0.4, step=0.11)
    draw_text(c, '[60分]の運動指導', CX, 820, 72, INK, 700, reveal=prog(t, 3.2, 0.9))


# 6 元プロ野球球団のトレーナー、ヨガ講師、鍼灸師。毎月、専門家が交代します。
PROS = ['元プロ野球球団のトレーナー', 'ヨガ講師', '鍼灸師', 'セラピスト']
PT = [0.0, 2.3, 3.4, 5.0]


def s6(c, t, d):
    # 1つの場所で、専門家の名前が下から入れ替わる
    y = CY - 30
    c.save()
    c.clipRect(skia.Rect.MakeXYWH(0, y - 130, W, 190))
    for i, name in enumerate(PROS):
        a = prog(t, PT[i], 0.45)
        b = prog(t, PT[i + 1], 0.45) if i + 1 < len(PROS) else 0
        if a <= 0 or b >= 1:
            continue
        off = (1 - ease_out(a)) * 140 - ease_in_out(b) * 140
        draw_text(c, name, CX, y + off, 96, WHITE, 700)
    c.restore()
    line(c, CX - 520, y + 70, CX + 520, y + 70, LEAF, 5, 1, ease_out(prog(t, 0.2, 0.8)))
    draw_text(c, '毎月、分野のちがう専門家が交代で。', CX, y + 220, 54, 0xFF9FE0B9, 500, reveal=prog(t, 4.6, 0.9))


# 7 年に2回の体力測定で、体の変化を数字でお返しします。
def s7(c, t, d):
    draw_text(c, '年2回の[体力測定]', CX, 250, 84, INK, 700, reveal=prog(t, 0.0, 0.8))
    x0, x1, y = 420, W - 420, 640
    k = ease_out(prog(t, 0.6, 1.2))
    line(c, x0, y, x1, y, 0xFFCFE3D6, 4, 1, k)
    # 2つの測定点と、その間を上がる線
    for j, (x, lab) in enumerate([(x0, '1か月目'), (x1, '12か月目')]):
        r = ease_out_back(prog(t, 0.9 + j * 1.3, 0.4))
        c.drawCircle(x, y, 22 * r, paint(LEAF))
        draw_text(c, lab, x, y + 80, 36, INK, 700, reveal=prog(t, 0.9 + j * 1.3, 0.5))
    kk = ease_in_out(prog(t, 1.4, 1.6))
    if kk > 0:
        path = skia.Path()
        path.moveTo(x0, y)
        path.cubicTo(x0 + 400, y, x1 - 400, y - 170, x1, y - 170)
        meas = skia.PathMeasure(path, False)
        seg = skia.Path()
        meas.getSegment(0, meas.getLength() * kk, seg, True)
        c.drawPath(seg, paint(LEAF, 1, 7))
        if kk >= 1:
            c.drawCircle(x1, y - 170, 16, paint(LEAF))
    items = ['握力', '立ち上がり', '片足立ち']
    for i, s in enumerate(items):
        draw_text(c, s, CX - 300 + i * 300, 420, 44, INK, 500, alpha=0.9, reveal=prog(t, 1.2 + i * 0.25, 0.5))
    draw_text(c, '体の変化を、数字でお返しします。', CX, 900, 56, INK, 700, reveal=prog(t, 3.0, 0.9))


# 8 健康経営優良法人の認定も、運動の項目をお引き受けします。
STEPS8 = ['健康宣言', '必須の項目', '運動機会の増進', '申請', '認定の発表']


def s8(c, t, d):
    draw_text(c, '健康経営優良法人の認定', CX, 210, 76, WHITE, 700, reveal=prog(t, 0.0, 0.9))
    x0, x1, y = 230, W - 230, 560
    line(c, x0, y, x1, y, 0x55FFFFFF, 4, 1, ease_out(prog(t, 0.4, 1.0)))
    for i, s in enumerate(STEPS8):
        x = x0 + (x1 - x0) * i / 4
        on = (i == 2)
        r = ease_out_back(prog(t, 0.7 + i * 0.25, 0.35))
        c.drawCircle(x, y, (26 if on else 12) * r, paint(LEAF if on else WHITE))
        draw_text(c, s, x, y + 90, 42 if not on else 48, 0xFF9FE0B9 if on else WHITE, 700 if on else 500,
                  alpha=1 if on else 0.8, reveal=prog(t, 0.8 + i * 0.25, 0.5))
    # 運動の項目だけ持ち上がる
    hk = ease_out(prog(t, 3.0, 0.8))
    if hk > 0:
        x = x0 + (x1 - x0) * 2 / 4
        line(c, x, y - 40, x, y - 40 - 120 * hk, LEAF, 5, 1)
        draw_text(c, 'HAKI pro がお引き受け', x, y - 190, 50, WHITE, 700, reveal=prog(t, 3.3, 0.8))


# 9 まずは無料のアンケートから。社員さまの今の状態を知るところから始めます。
FLOW = ['申し込む', 'アンケートに答える', '課題が分かる', '課題に合う施策']


def s9(c, t, d):
    draw_text(c, 'まずは、[無料のアンケート]から。', CX, 270, 80, INK, 700, reveal=prog(t, 0.0, 0.9))
    x0, x1, y = 300, W - 300, 600
    k = ease_in_out(prog(t, 2.2, 3.4))
    line(c, x0, y, x1, y, 0xFFCFE3D6, 4, 1, ease_out(prog(t, 0.5, 0.9)))
    line(c, x0, y, x1, y, LEAF, 6, 1, k)
    for i, s in enumerate(FLOW):
        x = x0 + (x1 - x0) * i / 3
        lit = k >= i / 3 - 1e-6
        c.drawCircle(x, y, 18, paint(LEAF if lit else 0xFFCFE3D6))
        draw_text(c, s, x, y + 80, 40, INK, 700 if lit else 500, alpha=1 if lit else 0.6,
                  reveal=prog(t, 0.7 + i * 0.2, 0.5))
        draw_text(c, str(i + 1), x, y - 50, 34, INK, 700, alpha=0.7, reveal=prog(t, 0.7 + i * 0.2, 0.5))
    draw_text(c, '社員さまの「今」を知るところから。', CX, 880, 52, INK, 500, reveal=prog(t, 3.0, 0.9))


# 10 組織のパーソナルトレーナー、HAKI pro。（最後：アドレスとQR）
def s10(c, t, d):
    k = ease_out(prog(t, 0.0, 0.9))
    line(c, 200, 600, 200 + 900 * k, 600, LEAF, 6, 1)
    draw_text(c, '組織の', 200, 330, 60, WHITE, 500, 'left', reveal=prog(t, 0.0, 0.6))
    draw_text(c, 'パーソナルトレーナー', 200, 460, 104, WHITE, 700, 'left', reveal=prog(t, 0.3, 0.9))
    draw_text(c, 'HAKI pro', 200, 700, 72, 0xFF9FE0B9, 700, 'left', reveal=prog(t, 1.3, 0.7), track=0.04)
    draw_text(c, 'haki-pro.com/health-management/', 200, 860, 44, WHITE, 500, 'left', reveal=prog(t, 2.2, 0.8))
    draw_text(c, '無料のアンケートは、こちらから', 200, 930, 34, 0xFFBFDCCB, 500, 'left', reveal=prog(t, 2.5, 0.8))
    draw_text(c, '音楽：Wonderful / Scott Buckley（CC BY 4.0）', W - 200, 1030, 24, 0xFF9FC4AE, 500, 'right', reveal=prog(t, 2.6, 0.6))
    qk = ease_out(prog(t, 2.3, 0.7))
    if qk > 0:
        s = 300
        x, y = W - 200 - s, 470
        c.drawRect(skia.Rect.MakeXYWH(x - 24, y - 24, s + 48, s + 48), paint(WHITE, qk))
        p = skia.Paint(AntiAlias=False)
        p.setAlphaf(qk)
        c.drawImageRect(QR, skia.Rect.MakeXYWH(x, y + (1 - qk) * 20, s, s), skia.SamplingOptions(), p)


SCENES = [
    (GREEN, s1, 'cut'), (WHITE, s2, 'side'), (GREEN, s3, 'up'), (GREEN, s4, 'cut'),
    (WHITE, s5, 'side'), (GREEN, s6, 'up'), (WHITE, s7, 'side'), (GREEN, s8, 'up'),
    (WHITE, s9, 'side'), (GREEN, s10, 'up'),
]
film = Film(SCENES, plan, total)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        for i, st in enumerate(film.starts[:-1]):
            en = film.starts[i + 1]
            still(film, min(en - 0.05, st + (en - st) * 0.85), f'{K}/st1_{i+1:02d}.png')
        print('total', round(total, 2))
    elif mode == 'audio':
        mix_audio(VOICES, plan, total, f'{K}/music/wonderful.mp3', f'{K}/v1_mix.wav', music_start=0.0)
    elif mode == 'video':
        render(film, total, f'{K}/v1_mix.wav', f'{K}/v1.mp4')
