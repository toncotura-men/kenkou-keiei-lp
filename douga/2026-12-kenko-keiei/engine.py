"""HAKI pro 健康経営の動画：共通の部品（skia で1コマずつ描き、ffmpeg で書き出す）"""
import math, subprocess, json, os
import numpy as np
import skia

W, H, FPS = 1920, 1080, 60
PIXFMT = 'bgra' if skia.Surface(4, 4).imageInfo().colorType() == skia.kBGRA_8888_ColorType else 'rgba'
FONT_DIR = os.path.expanduser('~/.fonts')
TF = {w: skia.Typeface.MakeFromFile(f'{FONT_DIR}/NotoSansJP-{w}.ttf') for w in (400, 500, 700, 900)}

# 色：深い緑と白
GREEN = 0xFF0E3B2C      # 深い緑
GREEN2 = 0xFF16553F     # 少し明るい緑（面の重ね）
LEAF = 0xFF4FB37D       # 強調の緑
MINT = 0xFFE6F1EA       # 白に近い薄緑
WHITE = 0xFFFFFFFF
INK = 0xFF0E3B2C        # 白地の文字は深い緑


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_in_out(x):
    x = clamp(x)
    return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out_back(x, s=1.4):
    x = clamp(x)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def prog(t, start, dur):
    return clamp((t - start) / dur)


def paint(color, alpha=1.0, stroke=None, cap=True):
    p = skia.Paint(AntiAlias=True, Color=color)
    p.setAlphaf(clamp(alpha) * (((color >> 24) & 255) / 255))
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        if cap:
            p.setStrokeCap(skia.Paint.kRound_Cap)
    return p


def font(size, weight=700):
    f = skia.Font(TF[weight], size)
    f.setSubpixel(True)
    f.setEdging(skia.Font.Edging.kAntiAlias)
    return f


def text_width(s, size, weight=700, track=0.0):
    f = font(size, weight)
    return f.measureText(s) + track * size * max(0, len(s) - 1)


def parse_spans(s):
    """「[強調]」の書き方を (文字, 強調か) の並びにする"""
    out, hi = [], False
    for ch in s:
        if ch == '[':
            hi = True
        elif ch == ']':
            hi = False
        else:
            out.append((ch, hi))
    return out


def draw_text(c, s, x, y, size, color, weight=700, align='center', alpha=1.0,
              hi_color=LEAF, reveal=1.0, rise=0.0, track=0.0, per_char=0.035, t=None):
    """1行を描く。reveal は 0〜1（文字が順にふわっと上がって出る）。[ ] の中は強調色"""
    chars = parse_spans(s)
    f = font(size, weight)
    widths = [f.measureText(ch) for ch, _ in chars]
    total = sum(widths) + track * size * max(0, len(chars) - 1)
    if align == 'center':
        x0 = x - total / 2
    elif align == 'right':
        x0 = x - total
    else:
        x0 = x
    n = len(chars)
    cx = x0
    for i, ((ch, hi), w) in enumerate(zip(chars, widths)):
        # 1文字ずつの出方
        span = 0.45
        start = (i / max(1, n)) * (1 - span)
        k = ease_out((reveal - start) / span) if reveal < 1 else 1.0
        if k > 0:
            p = paint(hi_color if hi else color, alpha * k)
            c.drawString(ch, cx, y + (1 - k) * size * 0.35 + rise, f, p)
        cx += w + track * size
    return total


def lines_block(c, lines, cx, cy, size, color, weight=700, gap=1.42, reveal=1.0, alpha=1.0,
                align='center', hi_color=LEAF, stagger=0.25, track=0.0):
    """複数行。行ごとに少し遅れて出る。cy は塊の上下の真ん中"""
    n = len(lines)
    lh = size * gap
    top = cy - (n * lh) / 2 + size * 0.86
    for i, ln in enumerate(lines):
        r = clamp((reveal - i * stagger) / max(0.01, 1 - stagger * (n - 1))) if n > 1 else reveal
        draw_text(c, ln, cx, top + i * lh, size, color, weight, align, alpha, hi_color, r, track=track)


def line(c, x1, y1, x2, y2, color, width, alpha=1.0, k=1.0):
    """k の分だけ x1→x2 へ伸びる線"""
    if k <= 0:
        return
    c.drawLine(x1, y1, x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, paint(color, alpha, width))


def wipe(c, t, start, dur, color, direction=1):
    """面が横からさっと入って全体を塗る（場面の切り替え）"""
    k = ease_in_out(prog(t, start, dur))
    if k <= 0:
        return
    if direction > 0:
        c.drawRect(skia.Rect.MakeXYWH(0, 0, W * k, H), paint(color))
    else:
        c.drawRect(skia.Rect.MakeXYWH(W * (1 - k), 0, W * k, H), paint(color))


def qr_image(url, size_px, fg=(14, 59, 44), bg=(255, 255, 255)):
    import qrcode
    q = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
    q.add_data(url)
    q.make()
    m = np.array(q.get_matrix(), dtype=bool)
    n = m.shape[0]
    cell = size_px // n
    img = np.zeros((n * cell, n * cell, 4), dtype=np.uint8)
    img[...] = (*bg, 255)
    big = np.kron(m, np.ones((cell, cell), dtype=bool))
    img[big] = (*fg, 255)
    return skia.Image.fromarray(img, colorType=skia.kRGBA_8888_ColorType)


# ---------- 音 ----------

def dur(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                   '-of', 'csv=p=0', path]).decode().strip()
    return float(out)


def plan_timeline(voice_files, intro=0.7, gap=0.55, tail=4.2, gaps=None):
    """声の置き場所を決める。返り値：[(開始秒, 長さ)], 全体の長さ"""
    t = intro
    plan = []
    for i, f in enumerate(voice_files):
        d = dur(f)
        plan.append((t, d))
        g = gaps[i] if gaps and i < len(gaps) else gap
        t += d + g
    total = plan[-1][0] + plan[-1][1] + tail
    return plan, total


def mix_audio(voice_files, plan, total, music, out, music_start=0.0, music_gain_db=-17,
              duck_db=-9, sfx=()):
    """声を置き、音楽は声の間だけ下げる。最後は音楽を少し上げて余韻、フェードで終わる"""
    inputs = ['-ss', str(music_start), '-t', str(total + 1), '-i', music]
    for f in voice_files:
        inputs += ['-i', f]
    for f, _, _ in sfx:
        inputs += ['-i', f]
    flt = []
    n = len(voice_files)
    for i, (st, _) in enumerate(plan):
        ms = int(st * 1000)
        flt.append(f'[{i+1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms},volume=1.0[v{i}]')
    vlabels = ''.join(f'[v{i}]' for i in range(n))
    flt.append(f'{vlabels}amix=inputs={n}:normalize=0:dropout_transition=0,apad=whole_dur={total}[voice]')
    flt.append('[voice]asplit=2[vk][vm]')
    fade_st = total - 2.2
    flt.append(f'[0:a]aresample=48000,aformat=channel_layouts=stereo,volume={music_gain_db}dB,'
               f'afade=t=in:st=0:d=0.6,afade=t=out:st={fade_st}:d=2.2,atrim=0:{total}[mus]')
    flt.append('[mus][vk]sidechaincompress=threshold=0.02:ratio=6:attack=40:release=450:makeup=1[ducked]')
    extra = ''
    for j, (_, at, gain) in enumerate(sfx):
        ms = int(at * 1000)
        flt.append(f'[{n+1+j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms},volume={gain}dB[s{j}]')
        extra += f'[s{j}]'
    k = 2 + len(sfx)
    flt.append(f'[ducked][vm]{extra}amix=inputs={k}:normalize=0:dropout_transition=0,'
               f'loudnorm=I=-14.5:TP=-1.5:LRA=11,atrim=0:{total}[out]')
    cmd = ['ffmpeg', '-v', 'error', '-y'] + inputs + ['-filter_complex', ';'.join(flt), '-map', '[out]',
                                                     '-ar', '48000', '-c:a', 'pcm_s16le', out]
    subprocess.run(cmd, check=True)


def render(draw_frame, total, audio, out, fps=FPS, preview=False, only=None):
    """1コマずつ描いて ffmpeg に流す。only=(秒, 秒) で一部だけ"""
    n = int(round(total * fps))
    a, b = (0, n) if not only else (int(only[0] * fps), int(only[1] * fps))
    w, h = (W // 2, H // 2) if preview else (W, H)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', PIXFMT, '-s', f'{w}x{h}',
           '-r', str(fps), '-i', '-']
    if audio and not only:
        cmd += ['-i', audio, '-c:a', 'aac', '-b:a', '192k', '-shortest']
    cmd += ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
            '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
            '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    surf = skia.Surface(w, h)
    for i in range(a, b):
        t = i / fps
        with surf as c:
            if preview:
                c.scale(0.5, 0.5)
            draw_frame(c, t)
        p.stdin.write(surf.makeImageSnapshot().tobytes())
    p.stdin.close()
    p.wait()


def still(draw_frame, t, out):
    surf = skia.Surface(W, H)
    with surf as c:
        draw_frame(c, t)
    surf.makeImageSnapshot().save(out, skia.kPNG)


class Film:
    """場面の並び。場面 = (背景色, 描く関数, 切り替えの種類)。描く関数は (c, t, d) で t は場面の中の秒、d は場面の長さ"""

    def __init__(self, scenes, plan, total, lead=0.3, trans=0.5):
        self.scenes = scenes
        self.total = total
        starts = [max(0.0, st - lead) for st, _ in plan]
        starts[0] = 0.0
        self.starts = starts + [total]
        self.trans = trans

    def index(self, t):
        for i in range(len(self.scenes)):
            if self.starts[i] <= t < self.starts[i + 1]:
                return i
        return len(self.scenes) - 1

    def draw_scene(self, c, i, t):
        bg, fn, _ = self.scenes[i]
        st, en = self.starts[i], self.starts[i + 1]
        c.clear(bg)
        fn(c, t - st, en - st)

    def __call__(self, c, t):
        i = self.index(t)
        st = self.starts[i]
        kind = self.scenes[i][2]
        lt = t - st
        if i > 0 and lt < self.trans and kind != 'cut':
            k = ease_in_out(lt / self.trans)
            # 前の場面を描き、新しい場面を面で押し出す
            c.save()
            if kind == 'up':
                c.translate(0, -H * k * 0.35)
            else:
                c.translate(-W * k * 0.35, 0)
            self.draw_scene(c, i - 1, st)
            c.restore()
            c.save()
            if kind == 'up':
                y = H * (1 - k)
                c.clipRect(skia.Rect.MakeXYWH(0, y, W, H - y))
                c.translate(0, H * (1 - k) * 0.5)
            else:
                x = W * (1 - k)
                c.clipRect(skia.Rect.MakeXYWH(x, 0, W - x, H))
                c.translate(W * (1 - k) * 0.5, 0)
            self.draw_scene(c, i, t)
            c.restore()
        else:
            self.draw_scene(c, i, t)
