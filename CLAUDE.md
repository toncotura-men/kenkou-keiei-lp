# 引き継ぎメモ

- **【最優先】オーナーに見える文は、必ず全部日本語で書く**（2026-10-19 オーナー指示）。最終報告・途中報告・作業前の宣言・表の見出しまで例外なし。英語の一言報告は禁止
- 敬語。専門用語は避け、使うときは（）で説明する。結論から短く

## 資料づくり（2026-10-31）

- 資料（スライド）を作ったら、**全スライドに発表者メモ（台本）を必ず入れる**（2026-10-31 オーナー指示「登壇しても完璧に話せるように」）。型と検査は `.claude/skills/shiryo-slides/workflows/speaker-notes.md`、PowerPoint で作るときは同じフォルダの `pptx.md`
- 講演・授業の資料は **相手に問いただす形**（見出しを会場への問いにし、メモの最初でその問いを投げる。2026-11-17 オーナー指示）
- **提案書（相手にお願いする資料）は「？」を使わず、見出しを言い切りの形にする**（2026-12-04 安部さん指摘「「？」多すぎ。提案書よ」）。メモも【最初のひと言】で言い切る
- 資料の線：文字の下の短い飾りの線は使わない。見出しの左の朱色の縦線（強調）と、項目の間の薄い仕切りの線は入れる（2026-12-04 安部さん指示）

## 見た目の仕上げ unslop（2026-11-11 オーナー指示）

- ホームページ・LP・アプリ・サイト・画面を作る／直すときは、**必ず `.claude/skills/unslop/` を使う**（github.com/heydamir/unslop、CC-BY-4.0、作者 Damir Sokolovsky、改変なし。2026-12-05 に最新版 8091f22 へ更新：日本語の画面の決まり `references/cjk.md` が増えた。安部さんの決まり（書体など）が優先）。
  AIっぽい見た目の点検（`references/signs.md`）と、余白→色→アイコン→文言→文字→配置→細部→絵→動き の9段の仕上げを通してから渡す
- メッセージ送信時のフック `.claude/hooks/unslop.sh`（`.claude/settings.json` で登録）が、該当する依頼を見つけて知らせる
- このメモのオーナーの決まり（日本語・書体・角の丸み・ボタン・改行・オレンジ・アイコンを入れない など）が unslop より優先。unslop の「方向性を確認して止まる」は行わず、1回目から仕上げて出す
- 元は pumps-tracker-v2 の同じフォルダ。直すときは3つのリポジトリすべてを同じ中身にする

## Taste Skill と Impeccable（2026-12-15 安部さん「サイトとか作ってって言ったら勝手に使えるようにしといて」）

- `.claude/skills/design-taste-frontend/`（Taste Skill 2.5.1、tasteskill.dev）と `.claude/skills/impeccable/`（Impeccable 4.13.1、impeccable.style、Apache-2.0）。どちらも pumps-tracker-v2 と同じ中身・改変なし（直すときは3つとも同じに）
- **サイトだけでなくアプリ・チラシ・表・図・画像など成果物は基本全部で使う。動画と資料（スライド・PDF・提案書。資料は shiryo-slides だけ）では使わない**（2026-12-15 安部さん指示「資料は資料でね」）。フック `.claude/hooks/unslop.sh` が自動で知らせる：Taste Skill の作法で組み、渡す前に Impeccable の audit・critique・polish で点検。Impeccable の本体の道具はクラウドでは動かさず、reference を直接読む（`scripts/bin/` はコミットしない）
- どちらも英語。このメモの安部さんの決まり（日本語・書体・アイコンを入れない・本物の写真だけ・角の丸み・unslop）が優先。確認で止まらず1回目から仕上げて出す

## 作業の振り分け mod（2026-10-24 オーナー指示）

- `.claude/skills/model-router/`：頼まれた文を Haiku が判定し、簡単→Haiku の助手、ふつう→Sonnet の助手、難しい→Opus が自分で作業する。置くだけで毎回自動で入る
- 送る文面・個人情報・本番の公開は安いモデルに任せない。「Opusで」「Haikuで」と書けばその通り。決まりと直し方は同じフォルダの README.md
- 元は pumps-tracker-v2 の同じフォルダ。直すときは3つのリポジトリ（pumps-tracker-v2・company-website・kenkou-keiei-lp）すべてを同じ中身にする

## 健康と働き方の診断（`shindan/`。2026-11-30 PUMPS から引っ越し）

- **【必須】HAKI pro オリジナルのアンケート（QR・報告書・測り直し）は新しい会社に使わない**（2026-12-01 安部さん「オリジナルのアンケートはなしでいい。アクサ生命のアンケートを受けてもらいたい」）。/kenkou-keiei/apply は申し込みの受付だけ。担当者が伺う

- 2026-11-30 安部さん指摘「何で pumps のアプリにこれ入れてるの？健康経営のものだから、野球スクールのアプリに入れないで」。それまで pumps-tracker-v2 の中にあった診断（アンケート・管理画面・報告書・申し込み・ご担当者ページ）を、ここの `shindan/` に移した
- **HAKI pro の物は PUMPS（野球スクール）のリポジトリ・アプリ・受信箱・ログインに入れない**。新しく作るときも最初から分ける
- `shindan/` は独立した Vite＋React の作り（LP の Next.js とは別。`tsconfig.json` で除外済み）。**公開は `cd shindan && npm run publish`** で、組み立てた物が haki-pro-website の `kenkou-keiei/k/` に入る。haki-pro-website を main に入れると haki-pro.com/kenkou-keiei/ に出る（Vercel の新しいプロジェクトはこの作業環境の権限では作れなかったため）
- データの保存先だけは、Supabase の無料プランの上限（2つ）のため PUMPS と同じプロジェクトを借りている（安部さんが有料化しないと決定）。使うのは kenko_ で始まる表・関数だけ。管理者は `kenko_admins`、知らせは `kenko_notices`（管理画面の上に出る）
- ログインのメールのリンクは、Supabase が認める行き先が PUMPS のアドレスだけのため pumps-tracker-v2.vercel.app/kenkou-keiei/admin に向け、pumps-tracker-v2 の vercel.json の転送で haki-pro.com へすぐ移している（画面は出ない）
- 運用・所見の書き方は `shindan/docs/kenko-shindan.md`
