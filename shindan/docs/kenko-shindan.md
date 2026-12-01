# HAKI pro「健康と働き方の診断」の運用（2026-11-27 オーナー指示）

企業の社員に QR コードでアンケートに答えてもらい、集計して報告書を出し、半年後に測り直して効果を見せる仕組み。
アクサ生命の健康習慣アンケートの「仕組み」にならい、質問文・図・数字は HAKI pro が自分で作った。

## 画面

| 住所 | 誰が使う | 中身 |
|---|---|---|
| https://haki-pro.com/kenkou-keiei/?c=合言葉 | 会社の社員 | 回答画面（名前なし・約15分・答え終わると「あなたの結果」） |
| https://haki-pro.com/kenkou-keiei/admin | オーナー（管理者） | 会社の登録・QR とお知らせの紙・報告書（PDF 保存）・所見の編集・測り直し |
| https://haki-pro.com/kenkou-keiei/sample | 営業で見せる | 架空の「サンプル株式会社」48人の報告書（ログイン不要） |

- **PUMPS アプリとは別物**（2026-11-30 安部さん指示「健康経営のものだから、野球スクールのアプリに入れないで」）。プログラムはリポジトリ kenkou-keiei-lp の `shindan/`。公開は `shindan` で `npm run publish` → haki-pro-website の `kenkou-keiei/k/` に入り、haki-pro-website の main に入れると公開
- アドレスは haki-pro.com（haki-pro-website の vercel.json がそのファイルを出す）。ロゴ・アドレスは `src/kenko/site.js`
- データの保存先（Supabase）だけは、無料プランの上限（2つ）のため PUMPS と同じプロジェクト（vazmvcuxmfbhbiakdfoc）を借りている。使う表・関数は kenko_ で始まる物だけ。PUMPS の表（profiles・notifications など）は使わない。有料にしたら専用の保存先へ移す
- 部品は `src/kenko/`（質問 `questions.js`・集計 `analyze.js`・報告書 `Report.jsx`・管理 `Admin.jsx`・見本 `sample.js`）
- DB は `supabase/migration_kenko_survey.sql`（表 `kenko_campaigns`・`kenko_responses`、関数 `kenko_submit` など）と `supabase/migration_kenko_separate.sql`（管理者名簿・お知らせ）
- 管理画面に入れるのは健康診断専用の名簿 `kenko_admins` に入っている人だけ（PUMPS の管理者かどうかは関係ない）。足すときは `insert into kenko_admins (user_id) select id from auth.users where email = '…'`

## 2026-12-01 から：申し込みは「承認待ち」（安部さん指示「正規で申し込まないとできないように。担当の人が伺う」）

| 順番 | 誰が | すること | するとどうなるか |
|---|---|---|---|
| 1 | 会社のご担当者 | https://haki-pro.com/kenkou-keiei/apply で会社名・名前・メール・電話・人数を入れて申し込む | 回が「承認待ち」で作られる。ご担当者ページには「担当者からご連絡します」だけが出る（QR は出ない・回答も受け付けない） |
| 2 | 安部さん（担当者） | 管理画面のお知らせを見て電話・メールし、伺う（アクサ生命の担当者が同行） | 進め方と受付の期間を決める |
| 3 | 安部さん | 管理画面の会社の行「承認して受付を始める」で受付の期間・部署を入れて押す | ご担当者ページに QR が出る。ここからは下の表の 2 番以降と同じ |

- DB は `supabase/migration_kenko_request.sql`（status に pending、contact_phone・request_note・approved_at）
- ホームページの説明は haki-pro.com/health-management/survey/。報告書の見本（/kenkou-keiei/sample）はホームページからはつながない（安部さん指示「アンケートはホームページの中には出さないで」。営業で直接見せる）

## 運用の流れ（誰が何をするか）

2026-11-27 安部さん指示「なんで俺が押さないといけないの」で、会社のご担当者が自分で進める形にした。安部さんの作業はない（知らせが届くだけ）。

| 順番 | 誰が | どこで | すること | するとどうなるか |
|---|---|---|---|---|
| 1 | 会社のご担当者 | 申し込みページ https://haki-pro.com/kenkou-keiei/apply | 会社名・お名前・メール・社員数・部署・受付期間を入れて「無料で申し込む」 | その会社専用の「ご担当者ページ」ができ、そこへ移る。健康診断の管理画面のお知らせに「申し込みがありました」 |
| 2 | 会社のご担当者 | ご担当者ページ「QR とお知らせ」 | 紙を印刷して貼るか、文面を社内のメール・チャットに貼る | 社員が QR を読める |
| 3 | 社員 | 自分のスマホ | 答える（約15分） | 名前なしで届き、本人だけの結果が出る。回答数はご担当者ページに出る |
| 4 | 自動 | 毎日 18:10 | 締め切り日の翌日に受付を止める | ご担当者ページに「報告書を見る」が出る（5人以上のとき）。安部さんに知らせ |
| 5 | 自動（Claude） | 月曜 11:23 | 所見を書く | ご担当者ページの報告書の最後に入る |
| 6 | 会社のご担当者 | ご担当者ページ「報告書を見る」 | 「PDF で保存・印刷」 | 会社が報告書を持つ |
| 7 | 自動 | 毎日 18:10 | 締め切りから5か月で測り直しの回を用意 | 同じご担当者ページに第2回が出る。2回目の報告書には「前回からどれだけ良くなったか」 |

- ご担当者ページは合言葉つきの住所（`/kenkou-keiei/manage?t=64文字`）。ログインはない。なくしたら、安部さんが管理画面の会社の行の「ご担当者ページ」から住所を伝える
- 自由記述は会社側には渡さない（`kenko_manage_report` が外す）。管理画面でだけ見られる
- 安部さんが管理画面から登録する形（営業先で代わりに登録するとき）も今までどおり使える
- DB は `supabase/migration_kenko_selfserve.sql`（kenko_apply / kenko_manage / kenko_manage_report）、画面は `src/kenko/SelfServe.jsx`

## 自動で動くもの

1. **毎日 18:10（pg_cron `kenko-daily`）**：受付の始まり・期間の半分で回答が半分未満・締め切り・締め切りから5か月で測り直しの回を自動で用意、を健康診断の管理画面のお知らせ（表 `kenko_notices`）に出す。PUMPS アプリの受信箱・スマホの通知には出さない
2. **毎週月曜（スケジュール済みタスク「健康診断の所見書き」）**：下の「所見の書き方」を行う

## 所見の書き方（スケジュール済みタスクの手順）

1. Supabase の execute_sql（project_id: vazmvcuxmfbhbiakdfoc）で、所見がまだの締め切り済みの回を探す：
   ```sql
   select c.id, c.company_name, c.round, (select count(*) from kenko_responses r where r.campaign_id = c.id) as n
     from kenko_campaigns c where c.status = 'closed' and c.commentary is null order by c.end_date;
   ```
   なければ 5 へ。n が 5 未満の回は所見を書かない（人数が少なすぎる）。
2. 1回ずつ `select public.kenko_brief('<id>')` で中身を読む。`labels` が質問と答えの名前、`distribution` が答えごとの人数。
   前の回（`previous_id`）があれば、その回の kenko_brief も読んで比べる。
3. 所見を書く（日本語・です・ます・400〜700字・見出しなし・段落3〜4つ）：
   - ① 全体の見立て（一番目立つ良い点1つ・課題1つ）
   - ② 一番の課題と、そう考える理由（どの答えが多かったか）
   - ③ 何から始めるか（運動・肩こり腰痛・座りっぱなし・睡眠は HAKI pro、心の相談・たばこ・お酒・食事は提携の専門家）
   - ④ 半年後の測り直しで、どの数字が動けば成功か
   - 守ること：割合は distribution から計算した数字だけ使う（四捨五入した%）。損失の金額は書かない（報告書が出す）。
     個人が分かる書き方をしない。自由記述は読まない。「〇〇はなかった」のような、無いことの断り書きを書かない。大げさな言葉・決めゼリフを使わない
4. 保存して、管理者に知らせる：
   ```sql
   update kenko_campaigns set commentary = '<所見>', commentary_at = now() where id = '<id>' and commentary is null;
   select public.kenko_notify('健康診断：<会社名>の所見を書きました', '管理画面で報告書を確かめてから、会社にお渡しください。');
   ```
5. 受付中の回があれば、回答数／対象人数を1行ずつまとめて返事にする。なければ「対象なし」の1行で終える

## してはいけないこと

- 回答の行を消す・書き換える。会社の登録を消す
- 自由記述（comment）を所見・報告書・返事に書き写す
- 会社やその社員へ、メール・メッセージを送る（会社とのやり取りはオーナーが行う）
