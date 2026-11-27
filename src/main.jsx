import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, BookOpen, Check, ChevronDown, Clock3, Heart, Menu, MessageCircle, PenLine, Plus, Search, ShieldCheck, Sparkles, X } from 'lucide-react'
import './style.css'

const categories = ['すべて', '勉強', '進路', '部活', '学校生活', 'ちょっと相談']
const categoryColors = { 勉強: 'lavender', 進路: 'mint', 部活: 'peach', 学校生活: 'yellow', ちょっと相談: 'pink' }
const starters = [
  { category: '勉強', title: 'テスト前、集中が切れたときどうしてる？', body: 'スマホを見始めると止まらなくて…。みんなの切り替え方を教えてほしい！', name: '数学がんばり中', age: '12分前', hearts: 18 },
  { category: '進路', title: '文理選択、何を決め手にした？', body: '好きな科目と将来やりたいことがちょっと違う。経験談を聞きたいです。', name: '高2の迷い人', age: '1時間前', hearts: 12 },
  { category: '部活', title: '新入部員と仲良くなるコツありますか？', body: '後輩に話しかけるタイミングが難しい。先輩たち、どうしてますか？', name: 'バレー部の先輩', age: '3時間前', hearts: 9 },
]

function ago(date) {
  if (!date) return 'いま'
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000))
  if (minutes < 1) return 'たったいま'
  if (minutes < 60) return `${minutes}分前`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}時間前`
  return `${Math.floor(minutes / 1440)}日前`
}

function App() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [category, setCategory] = useState('すべて')
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState(false)
  const [menu, setMenu] = useState(false)
  const [form, setForm] = useState({ category: '勉強', name: '', title: '', body: '' })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')

  async function refresh() {
    setLoading(true)
    try {
      const response = await fetch('/api/posts')
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setPosts(data.posts)
      setLoadError('')
    } catch (error) {
      setLoadError(error.message || '投稿を読み込めませんでした。')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3500); return () => clearTimeout(timer) }, [toast])
  useEffect(() => { document.body.style.overflow = modal ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [modal])

  const filtered = useMemo(() => posts.filter(post =>
    (category === 'すべて' || post.category === category) &&
    `${post.title} ${post.body} ${post.name}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [posts, category, query])

  async function submit(event) {
    event.preventDefault()
    setFormError('')
    setSubmitting(true)
    try {
      const response = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setPosts(current => [data.post, ...current])
      setCategory('すべて')
      setQuery('')
      setForm({ category: '勉強', name: '', title: '', body: '' })
      setModal(false)
      setToast('投稿が公開されました！')
      document.getElementById('board')?.scrollIntoView({ behavior: 'smooth' })
    } catch (error) {
      setFormError(error.message || '投稿に失敗しました。')
    } finally {
      setSubmitting(false)
    }
  }

  return <>
    <header className="site-header">
      <div className="header-inner container">
        <a className="brand" href="#top" aria-label="放課後ノート ホーム"><span className="brand-mark"><BookOpen size={21} strokeWidth={2.4}/></span><span>放課後<span className="brand-accent">ノート</span></span></a>
        <nav className={menu ? 'nav open' : 'nav'} aria-label="メインメニュー">
          <a href="#board" onClick={() => setMenu(false)}>みんなの投稿</a>
          <a href="#about" onClick={() => setMenu(false)}>このサイトについて</a>
          <button className="nav-post" onClick={() => { setModal(true); setMenu(false) }}><PenLine size={16}/> 投稿する</button>
        </nav>
        <button className="menu-button" aria-label="メニューを開く" onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button>
      </div>
    </header>

    <main id="top">
      <section className="hero">
        <div className="hero-squiggle squiggle-one"/><div className="hero-squiggle squiggle-two"/>
        <div className="hero-inner container">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot"/> 高校生のための、気軽な相談場所</div>
            <h1>その「ちょっと」、<br/><span>ここに置いていこう。</span></h1>
            <p>勉強のこと、進路のこと、学校での毎日。<br/>友だちには聞きにくい小さな疑問も、<br className="desktop-only"/>ここなら気軽に話せるよ。</p>
            <div className="hero-actions"><button className="primary-button" onClick={() => setModal(true)}>さっそく投稿する <ArrowRight size={18}/></button><a className="text-link" href="#board">投稿を見てみる <ArrowRight size={17}/></a></div>
            <div className="hero-note"><span className="mini-avatars"><i>あ</i><i>み</i><i>り</i></span><span>匿名OK。あなたのペースで参加しよう</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="art-circle"/>
            <div className="art-star star-left">✦</div><div className="art-star star-right">✳</div>
            <div className="float-card card-back"><span className="card-line short"/><span className="card-line"/><span className="card-line mid"/></div>
            <div className="float-card card-front"><div className="card-top"><span className="card-avatar">✿</span><span className="card-name">匿名の高校生</span><span className="card-tag">ちょっと相談</span></div><div className="card-question">こんなこと聞いても<br/>いいのかな？</div><div className="card-answer"><MessageCircle size={17}/><span>もちろん、いいよ！</span><Heart size={16} fill="currentColor"/></div></div>
            <div className="art-pencil">✎</div>
          </div>
        </div>
      </section>

      <section className="feature-strip" id="about"><div className="container features">
        <div className="feature"><span className="feature-icon feature-purple"><MessageCircle size={22}/></span><div><strong>小さな疑問、大歓迎</strong><span>「こんなこと聞いていい？」こそ投稿しよう</span></div></div>
        <div className="feature"><span className="feature-icon feature-green"><ShieldCheck size={22}/></span><div><strong>匿名で気軽に</strong><span>本名や学校名は書かなくてOK</span></div></div>
        <div className="feature"><span className="feature-icon feature-orange"><Sparkles size={22}/></span><div><strong>高校生の目線で</strong><span>同じ毎日を過ごす仲間とつながろう</span></div></div>
      </div></section>

      <section className="board-section container" id="board">
        <div className="section-heading"><div><span className="section-kicker">COMMUNITY BOARD</span><h2>みんなの投稿<span className="heading-flower">✳</span></h2><p>気になる話題をのぞいてみよう。あなたの「ちょっと」に似た投稿があるかも。</p></div><button className="outline-button" onClick={() => setModal(true)}><Plus size={18}/> 新しく投稿する</button></div>
        <div className="board-tools"><div className="tabs" role="tablist" aria-label="カテゴリ">{categories.map(item => <button key={item} role="tab" aria-selected={category === item} className={category === item ? 'tab active' : 'tab'} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="search"><Search size={18}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="キーワードで探す" aria-label="投稿を検索"/></label></div>
        <div className="board-content">
          <div className="posts-list">
            {loading && <div className="state-card">投稿を読み込んでいます…</div>}
            {!loading && loadError && <div className="state-card error-state"><p>{loadError}</p><button onClick={refresh}>もう一度試す</button></div>}
            {!loading && !loadError && filtered.map(post => <article className="post-card" key={post.id}>
              <div className="post-top"><span className={`badge ${categoryColors[post.category] || 'lavender'}`}>{post.category}</span><span className="post-time"><Clock3 size={14}/>{ago(post.created_at)}</span></div>
              <h3>{post.title}</h3><p className="post-body">{post.body}</p>
              <div className="post-bottom"><span className="author-avatar">{post.name.slice(0, 1)}</span><span className="author-name">{post.name}</span><span className="post-heart"><Heart size={16}/> {post.hearts}</span></div>
            </article>)}
            {!loading && !loadError && filtered.length === 0 && <div className="state-card empty-state"><span>✎</span><h3>{posts.length ? '該当する投稿はありません' : '最初の投稿をしてみよう！'}</h3><p>{posts.length ? 'キーワードやカテゴリを変えてみてね。' : 'あなたの小さな疑問が、誰かの「わかる！」になるかも。'}</p><button className="primary-button" onClick={() => setModal(true)}>投稿する <ArrowRight size={17}/></button></div>}
          </div>
          <aside className="sidebar"><div className="side-card"><div className="side-icon">✦</div><h3>何を投稿したらいい？</h3><p>「ちょっと聞いてみたい」と思ったことなら、なんでも大丈夫。例えば…</p><ul><li>テスト勉強のコツ</li><li>進路を決めるときの悩み</li><li>部活や学校生活のこと</li></ul><button onClick={() => setModal(true)}>あなたも書いてみる <ArrowRight size={16}/></button></div><div className="safety-note"><ShieldCheck size={19}/><p>安心して使うために<br/><strong>本名・学校名・連絡先は書かないでね。</strong></p></div></aside>
        </div>
      </section>
      <section className="bottom-cta"><div className="container"><span>✳</span><h2>あなたの「ちょっと」を、<br/>みんなのヒントに。</h2><p>答えが出なくても大丈夫。まずは書いてみよう。</p><button className="primary-button" onClick={() => setModal(true)}>投稿してみる <ArrowRight size={18}/></button></div></section>
    </main>
    <footer><div className="container footer-inner"><a className="brand" href="#top"><span className="brand-mark"><BookOpen size={18}/></span><span>放課後<span className="brand-accent">ノート</span></span></a><span>高校生の毎日に、小さな居場所を。</span><span>© 2026 放課後ノート</span></div></footer>
    {toast && <div className="toast" role="status"><Check size={18}/>{toast}</div>}
    {modal && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setModal(false) }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="section-kicker">NEW POST</span><h2 id="modal-title">新しく投稿する</h2></div><button className="close-button" aria-label="閉じる" onClick={() => setModal(false)}><X/></button></div><p className="modal-lead">あなたの「ちょっと」を聞かせてね。匿名で投稿できます。</p><form onSubmit={submit}><label>カテゴリ<span>必須</span><div className="select-wrap"><select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>{categories.slice(1).map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={18}/></div></label><label>ニックネーム <small>（空欄なら「匿名の高校生」）</small><input maxLength={16} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="例：数学がんばり中"/></label><label>タイトル<span>必須</span><input required maxLength={60} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="聞いてみたいことを一言で"/></label><label>本文<span>必須</span><textarea required maxLength={500} rows={5} value={form.body} onChange={event => setForm({ ...form, body: event.target.value })} placeholder="詳しく書いてみよう。答えやすいように、状況を少し添えてね。"/><small className="char-count">{form.body.length}/500</small></label><p className="form-safety"><ShieldCheck size={17}/>本名・学校名・連絡先など、個人が特定される情報は書かないでね。</p>{formError && <p className="form-error" role="alert">{formError}</p>}<button className="primary-button submit-button" type="submit" disabled={submitting}>{submitting ? '投稿しています…' : '投稿する'} <ArrowRight size={18}/></button></form></div></div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
