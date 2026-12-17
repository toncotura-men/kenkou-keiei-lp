# 健康経営の動画 3本（2026-12-17、cinetic で作成）

- ① 会社向けの宣伝 `v1.py`／② 健康経営とは `v2.py`／③ 社員向けの体の話 `v3.py`。横 1920×1080・1秒60コマ・約65秒
- 声：higgsfield の「安部友裕ナレーション」（seed_audio）。台本と読みは `script.json`（②は 207 を使わず 1.12 倍、③は 1.06 倍）
- 色：深い緑と白。書体：Noto Sans JP。最後に haki-pro.com/health-management/ と QR
- 数字の出典：健康経営優良法人2026（経済産業省 2026年3月）、離職率 11.4%／5.4%（経済産業省「健康経営の推進について」2021年10月）、
  座りすぎ（厚生労働省「健康づくりのための身体活動・運動ガイド2023」）
- 音楽：① Wonderful / Scott Buckley（CC BY 4.0）② Horizons / JMHBM（CC BY 4.0）③ Between Moments / HoliznaCC0（CC0）。表記は各動画の最後
- 書き出し：各ファイルのパス K を作業場所に合わせ、`python3 v1.py audio` → `python3 v1.py video`。声・曲・動画はコミットしない
