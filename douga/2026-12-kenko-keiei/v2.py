"""② 健康経営とは何か"""
import sys
from engine import *

K = '/tmp/claude-0/s/975644787983/scratchpad/kv'
IDS = [201, 202, 203, 204, 205, 206, 208, 209, 210, 211]
VOICES = [f'{K}/fast/f_{i}.wav' for i in IDS]
URL = 'https://haki-pro.com/health-management/'
plan, total = plan_timeline(VOICES, intro=0.8, gap=0.5, tail=4.5,
                            gaps=[0.5, 0.35, 0.5, 0.5, 0.3, 0.5, 0.5, 0.5, 0.5])
QR = qr_image(URL, 300)
CX, CY = W / 2, H / 2
PALE = 0xFF9FE0B9
SUB = 0xFFBFDCCB


def s1(c, t, d):
    draw_text(c, '健康経営とは、', CX, CY - 110, 64, WHITE, 500, reveal=prog(t, 0.0, 0.7))
    draw_text(c, '社員の健康を、[経営]として考えること。', CX, CY + 60, 88, WHITE, 700,
              reveal=prog(t, 1.2, 1.1), hi_color=PALE)
    line(c, CX - 640, CY + 150, CX + 640, CY + 150, LEAF, 5, 1, ease_out(prog(t, 2.6, 1.0)))


def s2(c, t, d):
    draw_text(c, '健康にかけるお金は、', CX, CY - 150, 64, INK, 500, reveal=prog(t, 0.0, 0.7))
    # 同じ場所で「コスト」が消され、「未来への投資」に入れかわる
    y = CY + 60
    swap = ease_in_out(prog(t, 1.9, 0.5))
    a1 = prog(t, 0.9, 0.4)
    if swap < 1:
        w = text_width('コスト', 110, 700)
        draw_text(c, 'コスト', CX, y - swap * 90, 110, INK, 700, alpha=(1 - swap) * a1, reveal=a1)
        sk = ease_out(prog(t, 1.4, 0.4))
        line(c, CX - w / 2 - 20, y - 36 - swap * 90, CX + w / 2 + 20, y - 36 - swap * 90, LEAF, 8, 1 - swap, sk)
    if swap > 0:
        draw_text(c, '[未来への投資]', CX, y + (1 - swap) * 90, 120, INK, 700, alpha=swap)
    draw_text(c, 'ではなく', CX, CY + 220, 44, INK, 500, alpha=0.8 * (1 - swap) * a1)


def s3(c, t, d):
    draw_text(c, '国も、後押ししています。', CX, CY - 160, 60, WHITE, 500, reveal=prog(t, 0.0, 0.8))
    line(c, CX - 560, CY - 70, CX + 560, CY - 70, 0x55FFFFFF, 2, 1, ease_out(prog(t, 0.6, 0.8)))
    draw_text(c, '経済産業省', CX, CY + 30, 56, SUB, 500, reveal=prog(t, 1.4, 0.6))
    draw_text(c, '健康経営優良法人', CX, CY + 160, 110, WHITE, 700, reveal=prog(t, 2.0, 0.9), track=0.04)


def s4(c, t, d):
    k = ease_out(prog(t, 0.5, 3.2))
    n = int(round(23085 * k))
    draw_text(c, '2026年　中小規模の会社だけで', CX, 280, 56, INK, 500, reveal=prog(t, 0.0, 0.7))
    s = f'{n:,}'
    f = 200
    wnum = text_width(s, f, 700)
    wunit = text_width('法人', 80, 700)
    x0 = CX - (wnum + 24 + wunit) / 2
    draw_text(c, s, x0, 610, f, INK, 700, 'left')
    draw_text(c, '法人', x0 + wnum + 24, 610, 80, LEAF, 700, 'left', alpha=prog(t, 0.5, 0.4))
    line(c, CX - 600, 680, CX + 600, 680, LEAF, 5, 1, k)
    draw_text(c, 'が認定されました', CX, 790, 56, INK, 500, reveal=prog(t, 3.2, 0.7))
    draw_text(c, '出典：経済産業省「健康経営優良法人2026」認定法人の発表（2026年3月）', CX, 990, 28, INK, 500,
              alpha=0.75, reveal=prog(t, 3.6, 0.7))


BAR_Y = [470, 700]


def bars(c, t, second_t=None):
    draw_text(c, '1年で会社を辞めた人の割合', 220, 230, 60, INK, 700, 'left', reveal=prog(t, 0.0, 0.8))
    maxw = 860
    x0 = 620
    rows = [('日本全体の平均', 11.4, 0xFFB9CFC2), ('健康経営優良法人', 5.4, LEAF)]
    for i, (lab, v, col) in enumerate(rows):
        st = 0.6 if i == 0 else second_t
        if st is None:
            continue
        k = ease_out(prog(t, st, 1.4))
        y = BAR_Y[i]
        draw_text(c, lab, x0 - 40, y + 22, 48, INK, 700, 'right', reveal=prog(t, st, 0.6))
        w = maxw * v / 11.4 * k
        c.drawRect(skia.Rect.MakeXYWH(x0, y - 40, w, 80), paint(col))
        draw_text(c, f'{v * k:.1f}%', x0 + w + 30, y + 30, 84, INK, 700, 'left', alpha=prog(t, st, 0.3))


def s5(c, t, d):
    bars(c, t)


def s6(c, t, d):
    bars(c, 99, second_t=None)
    bars_second(c, t)


def bars_second(c, t):
    # 2本目だけ動かす
    maxw, x0, y = 860, 620, BAR_Y[1]
    k = ease_out(prog(t, 0.0, 1.3))
    draw_text(c, '健康経営優良法人', x0 - 40, y + 22, 48, INK, 700, 'right', reveal=prog(t, 0, 0.6))
    w = maxw * 5.4 / 11.4 * k
    c.drawRect(skia.Rect.MakeXYWH(x0, y - 40, w, 80), paint(LEAF))
    draw_text(c, f'{5.4 * k:.1f}%', x0 + w + 30, y + 30, 84, INK, 700, 'left', alpha=prog(t, 0, 0.3))
    hk = ease_out_back(prog(t, 1.9, 0.5))
    if hk > 0:
        draw_text(c, '[半分以下]', x0 + maxw * 5.4 / 11.4 + 360, y + 34, 84 * hk + 1, INK, 700, 'left')
    draw_text(c, '出典：経済産業省「健康経営の推進について」（2021年10月）', CX, 990, 28, INK, 500,
              alpha=0.75, reveal=prog(t, 1.0, 0.7))


def s7(c, t, d):
    draw_text(c, '社員が元気なら、', CX, 300, 64, WHITE, 500, reveal=prog(t, 0.0, 0.7))
    draw_text(c, '休みが減り、', CX, 520, 96, WHITE, 700, reveal=prog(t, 1.1, 0.8))
    draw_text(c, '職場の空気が[明るく]なる。', CX, 700, 96, WHITE, 700, reveal=prog(t, 2.0, 0.9), hi_color=PALE)
    line(c, CX - 560, 790, CX + 560, 790, LEAF, 5, 1, ease_out(prog(t, 2.8, 0.9)))


def s8(c, t, d):
    draw_text(c, '認定マーク', CX, 260, 96, INK, 700, reveal=prog(t, 0.0, 0.7))
    places = ['ホームページ', '名刺']
    for i, p in enumerate(places):
        x = CX - 360 + i * 720
        k = ease_out(prog(t, 0.8 + i * 0.35, 0.7))
        line(c, CX, 320, x, 470, 0xFFB9CFC2, 4, 1, k)
        draw_text(c, p, x, 560, 72, INK, 700, reveal=prog(t, 1.0 + i * 0.35, 0.6))
    line(c, CX - 640, 680, CX + 640, 680, 0xFFCFE3D6, 3, 1, ease_out(prog(t, 2.6, 0.7)))
    draw_text(c, '[採用]にも、[信用]にも。', CX, 830, 88, INK, 700, reveal=prog(t, 3.0, 0.9))


MONTHS9 = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月']


def s9(c, t, d):
    x0, x1, y = 200, W - 200, 600
    step = (x1 - x0) / 11
    # 申請の期間（8月〜10月中旬）を面で示す
    bk = ease_out(prog(t, 1.4, 1.0))
    if bk > 0:
        bx = x0 + step * 4
        bw = step * 2.5 * bk
        c.drawRect(skia.Rect.MakeXYWH(bx - 20, y - 40, bw + 40, 80), paint(GREEN2))
    line(c, x0, y, x1, y, 0x55FFFFFF, 4, 1, ease_out(prog(t, 0.2, 0.9)))
    for i, m in enumerate(MONTHS9):
        x = x0 + step * i
        r = ease_out_back(prog(t, 0.4 + i * 0.06, 0.3))
        big = (i == 11)
        c.drawCircle(x, y, (24 if big else 9) * r, paint(LEAF if big else WHITE, 1 if big else 0.7))
        draw_text(c, m, x, y + 80, 36, WHITE, 700 if big else 500, alpha=1 if big else 0.75,
                  reveal=prog(t, 0.4 + i * 0.06, 0.4))
    draw_text(c, '申請　8月〜10月中旬', x0 + step * 5.2, y - 90, 56, WHITE, 700, reveal=prog(t, 1.6, 0.8))
    draw_text(c, '発表　翌年3月', x1, y - 90, 56, PALE, 700, 'right', reveal=prog(t, 3.6, 0.8))
    draw_text(c, '認定の申請と発表（中小規模法人部門）', CX, 260, 60, WHITE, 500, reveal=prog(t, 0.0, 0.7))


def s10(c, t, d):
    draw_text(c, '運動の取り組みと、その記録を', CX, CY - 80, 72, INK, 700, reveal=prog(t, 0.0, 0.9))
    line(c, CX - 520, CY + 10, CX + 520, CY + 10, LEAF, 5, 1, ease_out(prog(t, 1.0, 0.8)))
    draw_text(c, '[HAKI pro] がお引き受けします。', CX, CY + 150, 80, INK, 700, reveal=prog(t, 1.6, 0.9))


def s11(c, t, d):
    k = ease_out(prog(t, 0.0, 0.9))
    line(c, 200, 600, 200 + 900 * k, 600, LEAF, 6, 1)
    draw_text(c, '社員の健康から、', 200, 340, 64, WHITE, 500, 'left', reveal=prog(t, 0.0, 0.7))
    draw_text(c, '会社を強くする。', 200, 480, 104, WHITE, 700, 'left', reveal=prog(t, 0.6, 0.9))
    draw_text(c, 'HAKI pro', 200, 700, 72, PALE, 700, 'left', reveal=prog(t, 1.6, 0.7), track=0.04)
    draw_text(c, 'haki-pro.com/health-management/', 200, 860, 44, WHITE, 500, 'left', reveal=prog(t, 2.2, 0.8))
    draw_text(c, '無料のアンケートは、こちらから', 200, 930, 34, SUB, 500, 'left', reveal=prog(t, 2.5, 0.8))
    draw_text(c, '音楽：Horizons / JMHBM（CC BY 4.0）', W - 200, 1030, 24, 0xFF9FC4AE, 500, 'right',
              reveal=prog(t, 2.6, 0.6))
    qk = ease_out(prog(t, 2.3, 0.7))
    if qk > 0:
        s = 300
        x, y = W - 200 - s, 470
        c.drawRect(skia.Rect.MakeXYWH(x - 24, y - 24, s + 48, s + 48), paint(WHITE, qk))
        p = skia.Paint(AntiAlias=False)
        p.setAlphaf(qk)
        c.drawImageRect(QR, skia.Rect.MakeXYWH(x, y + (1 - qk) * 20, s, s), skia.SamplingOptions(), p)


SCENES = [
    (GREEN, s1, 'cut'), (WHITE, s2, 'side'), (GREEN, s3, 'up'), (WHITE, s4, 'side'),
    (WHITE, s5, 'up'), (WHITE, s6, 'cut'), (WHITE, s8, 'side'),
    (GREEN, s9, 'up'), (WHITE, s10, 'side'), (GREEN, s11, 'up'),
]
film = Film(SCENES, plan, total)

if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills':
        for i, st in enumerate(film.starts[:-1]):
            en = film.starts[i + 1]
            still(film, min(en - 0.05, st + (en - st) * 0.85), f'{K}/st2_{i+1:02d}.png')
        print('total', round(total, 2))
    elif mode == 'audio':
        mix_audio(VOICES, plan, total, f'{K}/music/horizons.mp3', f'{K}/v2_mix.wav')
    elif mode == 'video':
        render(film, total, f'{K}/v2_mix.wav', f'{K}/v2.mp4')
