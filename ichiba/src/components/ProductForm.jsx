// 商品の入力（お店の出品と、会員の紹介投稿で共通）
import { useState } from 'react'
import { api } from '../lib/api.js'
import { ALLERGENS_RECOMMENDED, ALLERGENS_REQUIRED, CATEGORIES, FREE_OF, PREF_NAMES } from '../lib/constants.js'
import { ErrorMsg, Field } from './ui.jsx'

const EMPTY = {
  name: '', maker: '', category: '', description: '', ingredients: '', additives: '', free_of: [], origin: '',
  made_in: '', content_amount: '', best_before: '', storage: 'normal', allergens: [], price: '', stock: '', images: [], label_image: null,
}

// 「使っていない」と選んだのに、添加物の欄にその言葉がある時に知らせる（よくある間違い）
const WORDS = {
  '保存料': ['保存料', 'ソルビン酸', '安息香酸', 'ポリリジン', 'しらこ'], '着色料': ['着色料', '色素', 'カラメル', 'クチナシ', '紅麹', 'アナトー'],
  '甘味料': ['甘味料', 'スクラロース', 'アスパルテーム', 'アセスルファム', 'ステビア', 'ソルビトール'], '調味料（アミノ酸等）': ['調味料（アミノ酸', '調味料(アミノ酸', 'グルタミン酸'],
  '香料': ['香料'], '発色剤': ['発色剤', '亜硝酸'], '漂白剤': ['漂白剤', '亜硫酸'], '増粘剤・安定剤': ['増粘', '安定剤', 'ゲル化剤', 'キサンタン', 'ペクチン', 'カラギーナン'],
  '乳化剤': ['乳化剤'], 'pH調整剤': ['pH調整剤', 'ｐＨ調整剤'], '酸化防止剤': ['酸化防止剤', 'ビタミンC', 'ビタミンＣ', 'ビタミンE', 'ビタミンＥ'], '防かび剤': ['防かび剤', 'イマザリル', 'TBZ', 'OPP'],
}
export function contradictions(freeOf, additives) {
  const a = additives ?? ''
  return freeOf.filter((f) => (WORDS[f] ?? [f]).some((w) => a.includes(w)))
}

function Checks({ options, value, onChange, danger }) {
  return (
    <div className="checks">
      {options.map((o) => (
        <button key={o} type="button" className="toggle" aria-pressed={value.includes(o)}
          style={danger && value.includes(o) ? { background: '#b0351d', borderColor: '#b0351d' } : undefined}
          onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>{o}</button>
      ))}
    </div>
  )
}

export function Photos({ label, hint, list, onChange, max = 5, req, size }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const add = async (e) => {
    const files = [...e.target.files].slice(0, max - list.length)
    e.target.value = ''
    setBusy(true); setErr('')
    try { const urls = []; for (const f of files) urls.push(await api.uploadImage(f, size)); onChange([...list, ...urls]) } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="field">
      <span>{label}{req && <span className="req">必須</span>}</span>
      <div className="pics">
        {list.map((src, i) => (
          <div className="pic" key={src.slice(-40) + i}><img src={src} alt="" /><button type="button" onClick={() => onChange(list.filter((_, j) => j !== i))}>外す</button></div>
        ))}
        {list.length < max && (
          <label className="pic-add">{busy ? '送っています' : <>写真を<br />選ぶ</>}
            <input type="file" accept="image/*" multiple={max > 1} hidden onChange={add} disabled={busy} />
          </label>
        )}
      </div>
      {hint && <small>{hint}</small>}
      <ErrorMsg error={err} />
    </div>
  )
}

export default function ProductForm({ initial, mode, onSaved, onCancel }) {
  // mode: 'shop'（お店の出品）か 'post'（紹介の投稿）
  const [p, setP] = useState({ ...EMPTY, ...initial, price: initial?.price ?? '', stock: initial?.stock ?? '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value })
  const clash = contradictions(p.free_of, p.additives)
  const live = !!initial?.id && ['published', 'hidden'].includes(initial.status)

  const save = async (status) => {
    setErr('')
    if (clash.length) { setErr(`「使っていない」に選んだ ${clash.join('・')} が、添加物の欄に書かれています。どちらかを直してください。`); return }
    if (mode === 'shop' && status !== 'draft' && !p.images.length) { setErr('商品の写真を1枚以上入れてください。'); return }
    if (mode === 'post' && !p.label_image) { setErr('表示ラベル（原材料が書かれた面）の写真を入れてください。'); return }
    setBusy(true)
    try {
      const row = { ...p, status }
      // 公開中・非公開の商品を直す時は状態を送らない（中身が変われば DB が審査に戻す）
      if (live) delete row.status
      if (mode === 'shop') { row.price = Number(p.price); row.stock = Number(p.stock) } else { delete row.price; delete row.stock }
      onSaved(await api.saveProduct(row))
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); save('pending') }}>
      <div className="grid2">
        <Field label="商品名" req><input className="input" required maxLength={80} value={p.name} onChange={set('name')} /></Field>
        <Field label="製造者" req hint="表示ラベルの「製造者」のとおり"><input className="input" required value={p.maker} onChange={set('maker')} /></Field>
        <Field label="種類" req>
          <select className="select" required value={p.category} onChange={set('category')}><option value="">選ぶ</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="製造所の都道府県" req>
          <select className="select" required value={p.made_in} onChange={set('made_in')}><option value="">選ぶ</option>{PREF_NAMES.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
      </div>

      <Field label="原材料名" req hint="表示ラベルの原材料名を、そのまま写してください（「/」より前）。">
        <textarea className="textarea" required value={p.ingredients} onChange={set('ingredients')} placeholder="例：大豆（国産）、米（国産）、食塩" />
      </Field>
      <Field label="添加物" hint="表示ラベルの「/」より後ろ、または「添加物」の欄。使っていなければ空のまま。">
        <textarea className="textarea" style={{ minHeight: 70 }} value={p.additives} onChange={set('additives')} />
      </Field>
      <div className="field">
        <span>使っていない添加物</span>
        <Checks options={FREE_OF} value={p.free_of} onChange={(v) => setP({ ...p, free_of: v })} />
        <small>表示ラベルやお店の説明で、使っていないと確かめられる物だけを選んでください。「無添加」とだけ書くことはできません（消費者庁の決まりにそって、何を使っていないかを示します）。</small>
        {clash.length > 0 && <div className="msg err">{clash.join('・')} を「使っていない」に選んでいますが、添加物の欄に書かれています。</div>}
      </div>
      <div className="grid2">
        <Field label="原料の産地" hint="例：大豆・米：広島県"><input className="input" value={p.origin} onChange={set('origin')} /></Field>
        <Field label="内容量" req><input className="input" required value={p.content_amount} onChange={set('content_amount')} placeholder="例：500g" /></Field>
        <Field label="賞味期限の目安"><input className="input" value={p.best_before} onChange={set('best_before')} placeholder="例：製造から1年" /></Field>
        <Field label="保存方法" req>
          <select className="select" value={p.storage} onChange={set('storage')}><option value="normal">常温</option><option value="cool">冷蔵</option><option value="frozen">冷凍</option></select>
        </Field>
      </div>
      <div className="field">
        <span>アレルギー（表示が必要な8品目）</span>
        <Checks options={ALLERGENS_REQUIRED} value={p.allergens} onChange={(v) => setP({ ...p, allergens: v })} danger />
      </div>
      <div className="field">
        <span>アレルギー（表示が勧められている20品目）</span>
        <Checks options={ALLERGENS_RECOMMENDED} value={p.allergens} onChange={(v) => setP({ ...p, allergens: v })} danger />
      </div>
      <Field label={mode === 'post' ? 'おすすめの理由' : '商品の説明'}><textarea className="textarea" value={p.description} onChange={set('description')} /></Field>

      {mode === 'shop' && (
        <div className="grid2">
          <Field label="値段（税込・円）" req><input className="input num" type="number" inputMode="numeric" min={50} max={1000000} required value={p.price} onChange={set('price')} /></Field>
          <Field label="在庫の数" req><input className="input num" type="number" inputMode="numeric" min={0} max={99999} required value={p.stock} onChange={set('stock')} /></Field>
        </div>
      )}

      <Photos label="商品の写真" req={mode === 'shop'} hint={mode === 'shop' ? '1枚以上必要です。最初の1枚が一覧に出ます。5枚まで。' : '最初の1枚が一覧に出ます。5枚まで。'} list={p.images} onChange={(v) => setP({ ...p, images: v })} />
      <Photos label="表示ラベルの写真" req={mode === 'post'} max={1} hint="原材料名と添加物が読める写真。審査で、入力と同じか確かめます。"
        list={p.label_image ? [p.label_image] : []} onChange={(v) => setP({ ...p, label_image: v[0] ?? null })} />

      <ErrorMsg error={err} />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn ink" disabled={busy}>{busy ? '送っています' : mode === 'post' ? '投稿して審査に出す' : live ? '保存する' : '審査に出す'}</button>
        {mode === 'shop' && !live && <button type="button" className="btn" disabled={busy} onClick={() => save('draft')}>下書きで保存</button>}
        {onCancel && <button type="button" className="btn quiet" onClick={onCancel}>やめる</button>}
      </div>
    </form>
  )
}
