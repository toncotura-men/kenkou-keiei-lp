# つくり手いちば（国産の食品の作り手市場）

国内の作り手（お店）が食品を出品し、会員が原材料と「使っていない添加物」で探して買う市場。運営は株式会社HAKI pro。
PUMPS（野球スクール）とは別。PUMPS のリポジトリ・アプリ・データの保存先には入れない。

## 仕組み

| 部分 | 使う物 | 場所 |
|---|---|---|
| 画面 | React 18 + Vite（スマホのホーム画面に置けるウェブアプリ） | `src/` |
| 会員・データ・写真 | Supabase（メールに届く6桁のコードでログイン） | `supabase/migrations/0001_init.sql`・`0002_shop_photo.sql` |
| 決済・送金 | Stripe Checkout ＋ Stripe Connect（Express） | `supabase/functions/` |

### お金の流れ（separate charges and transfers）

1. 買う人がカートで「支払いへ進む」→ `checkout` が金額をサーバーで計算し直し、注文（支払い前）を作り、在庫を押さえ、Stripe の支払い画面へ送る（30分で期限切れ）
2. 支払いが済む → Stripe が `stripe-webhook` に知らせる → 注文を支払い済みにし、お店ごとに「商品代金＋送料−手数料」を各お店の Stripe 口座へ送金
3. 期限切れ → 押さえた在庫を戻す
4. お店が発送前に取り消す → `order-cancel` が送金を取り消してから返金し、在庫を戻す

手数料は商品代金の10%（`platform_settings.fee_rate`、管理画面で変えられる）。送料にはかけない。Stripe の決済手数料（3.6%）は市場が払う。
**返金しても Stripe の決済手数料は戻らない**（日本の Stripe の決まり）。

### 送料の決まり

- お店ごとに、9つの地域（北海道・東北・関東山梨・中部北陸・近畿・中国・四国・九州・沖縄）の送料を決める。空の地域には発送しない
- お店の「○円以上で送料無料」を満たすと基本の送料は0円。冷蔵・冷凍が1つでもあればクール便代を足す（無料の時も足す）
- 計算は DB の `quote_cart`（決済で使う）と `src/lib/quote.js`（表示例で使う）の2か所。**直す時は両方。試験で同じ答えか確かめる**

### 表示の決まり

- 「無添加」とだけは書かない。消費者庁「食品添加物の不使用表示に関するガイドライン」（2022年3月）にそって、使っていない添加物を12種類から選ぶ
- 「不使用」に選んだ物が添加物の欄にあると、入力画面と審査画面で知らせる（`contradictions`）
- 商品は審査してから公開。公開中に原材料・添加物・不使用・アレルギー・名前を変えると、DB が自動で審査待ちに戻す
- 会員の紹介投稿は「紹介のみ」（買えない）。表示ラベルの写真が必須
- お酒は出品できない（酒類販売の免許が要るため）

## 試験

```bash
npm install
npm test          # DB（PGlite で本物の Postgres を動かす）と送料計算、12個
npm run build
```

`VITE_SUPABASE_URL` が空なら「表示例」のデータで動く（端末の中だけ。お金は動かない）。最初にログインした人が管理者になる。

## 本番にする手順

1. **Supabase のプロジェクトを作る**（東京）。`supabase/migrations/` の SQL を番号の順に SQL Editor で流す
2. Authentication → Email：OTP を6桁、テンプレートに `{{ .Token }}` を入れる。送信元は独自のメール（SMTP）を設定する
3. 管理者にする：`update profiles set role = 'admin' where id = (select id from auth.users where email = '…');`
4. **Stripe**：HAKI pro の会社でアカウントを作り、Connect を有効にする（プラットフォームの種類は「マーケットプレイス」）
5. Edge Function を公開：`supabase functions deploy checkout seller-onboard order-cancel` と `supabase functions deploy stripe-webhook --no-verify-jwt`
6. 秘密の値：`supabase secrets set STRIPE_SECRET_KEY=sk_… STRIPE_WEBHOOK_SECRET=whsec_… SITE_URL=https://…`
7. Stripe の Webhook：`https://<プロジェクト>.supabase.co/functions/v1/stripe-webhook` に
   `checkout.session.completed` `checkout.session.expired` `checkout.session.async_payment_succeeded` `checkout.session.async_payment_failed` `account.updated`
   （`account.updated` は「接続アカウント」のイベントとしても登録する）
8. 画面：`.env` に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` を入れて `npm run build`、`dist/` を公開する
