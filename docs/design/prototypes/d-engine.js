// Round 3 behaviour. A variant sets window.VARIANT = { layout: 'l1' | 'l2' | 'l3', group, density, preview, title, bar }.
const $ = (id) => document.getElementById(id)
const V = window.VARIANT || {}
const FOLDERS = [['inbox', 'Posteingang'], ['draft', 'Entwürfe'], ['send', 'Gesendet'], ['archive', 'Archiv'], ['ban', 'Spam']]
const EMPTY = ['Alles gelesen.', 'Ruhe im Posteingang.']
const both = ['message', 'selection']
const ACTIONS = {
  compose: { i: 'pencil', l: 'Neue Nachricht schreiben', s: 'Schreiben', ctx: ['list'], pri: true },
  search: { i: 'search', l: 'Suchen', s: 'Suchen', ctx: ['list'] },
  select: { i: 'checksquare', l: 'Mehrere auswählen', s: 'Auswählen', ctx: ['list'] },
  refresh: { i: 'refresh', l: 'Postfach aktualisieren', s: 'Laden', ctx: ['list'] },
  view: { i: 'sliders', l: 'Ansicht und Gruppierung', s: 'Ansicht', ctx: ['list'] },
  filter: { i: 'eye', l: 'Nur Ungelesene zeigen', s: 'Ungelesen', ctx: ['list'] },
  readall: { i: 'listcheck', l: 'Alle als gelesen markieren', s: 'Alle gelesen', ctx: ['list'] },
  reply: { i: 'reply', l: 'Antworten', s: 'Antworten', ctx: ['message'], pri: true },
  replyall: { i: 'replyall', l: 'Allen antworten', s: 'Allen', ctx: ['message'] },
  forward: { i: 'forward', l: 'Weiterleiten', s: 'Weiter', ctx: ['message'] },
  unread: { i: 'mailopen', l: 'Als ungelesen markieren', s: 'Ungelesen', ctx: ['message'] },
  read: { i: 'mailopen', l: 'Als gelesen markieren', s: 'Gelesen', ctx: ['selection'] },
  archive: { i: 'archive', l: 'Archivieren', s: 'Archiv', ctx: both },
  trash: { i: 'trash', l: 'Löschen', s: 'Löschen', ctx: both },
  star: { i: 'star', l: 'Markieren', s: 'Markieren', ctx: both },
  tag: { i: 'tag', l: 'Tag vergeben', s: 'Tag', ctx: both },
  move: { i: 'folder', l: 'In Ordner verschieben', s: 'Ordner', ctx: both },
  snooze: { i: 'clock', l: 'Später erinnern', s: 'Später', ctx: ['message'] }
}
const CTX_NAMES = [['list', 'Liste'], ['message', 'Nachricht'], ['selection', 'Auswahl']]
const MAX_SLOTS = 4
const S = { folder: 0, acc: 'all', unread: false, q: '', searching: false, group: !!V.group, density: V.density || 'normal', preview: String(V.preview ?? 1), scale: '1',
  sel: new Set(), selMode: false, cur: null, screen: 'inbox', small: false, sheet: null, custCtx: 'list', removed: [], tt: 0 }
const BAR = { list: ['search', 'filter', 'compose', 'view'], message: ['reply', 'archive', 'trash', 'star'], selection: ['archive', 'trash', 'read', 'tag'], ...V.bar }
const byId = (id) => MESSAGES.find((m) => m.id === id)
const accTotal = (acc) => MESSAGES.filter((m) => m.unread && (acc === 'all' || m.acc === acc)).length

document.body.classList.add(V.layout || 'l1', 'fresh'); setTimeout(() => document.body.classList.remove('fresh'), 900)
document.body.dataset.screen = 'inbox'
document.documentElement.dataset.density = S.density; document.documentElement.dataset.preview = S.preview
document.body.insertAdjacentHTML('beforeend', `
<div class="seltop" id="seltop"></div>
<section class="screen on" id="inbox"><div id="top"></div>
  <div class="searchrow" id="searchrow" role="search"><input id="q" type="search" aria-label="Nachrichten durchsuchen" placeholder="Absender, Betreff oder Text"><button class="ib" data-act="search" aria-label="Suche schließen">${icon('x')}</button></div>
  <main id="main"><div id="list"></div><div class="empty" id="empty"><div class="big">${icon('tray', 40)}</div><h2 id="empty-h"></h2><p id="empty-p"></p></div></main></section>
<section class="screen" id="message">
  <div class="mtop"><button class="ib" data-go="inbox" aria-label="Zurück zum Posteingang">${icon('left')}</button><div class="tt"><b id="m-acc"></b><span id="m-pos"></span></div>
    <button class="ib" data-nav="-1" aria-label="Vorherige Nachricht">${icon('up')}</button><button class="ib" data-nav="1" aria-label="Nächste Nachricht">${icon('down')}</button></div>
  <div class="mh"><div class="av" id="m-av" aria-hidden="true"></div><div><b id="m-from"></b><span id="m-meta"></span></div></div>
  <h1 class="subj" id="m-subject"></h1><div class="chiprow" id="m-tags"></div><div class="mb" id="m-body"></div></section>
<section class="screen" id="settings">
  <div class="mtop"><button class="ib" data-go="inbox" aria-label="Zurück">${icon('left')}</button><div class="tt"><b>Einstellungen</b></div><button class="ib" data-scheme aria-label="Hell oder dunkel wechseln">${icon('contrast')}</button></div>
  <div class="intro"><span class="mk">${icon('mail', 28)}</span><div><b>${V.title || 'Peregrine'}</b><span>Version 0.1.0 · Alles lokal, nichts verfolgt.</span></div></div>
  <div class="gt">Schnellzugriff</div><div id="quick"></div><div class="gt">Alle Einstellungen</div><div id="sets"></div></section>
<div class="bottom" id="bottom">${V.layout === 'l3' ? '<div class="chips" id="chips" role="tablist" aria-label="Ordner"></div>' : ''}<nav class="bar" id="bar"></nav></div>
<div class="toast" id="toast" role="status" aria-live="polite"><span id="toast-t"></span><button id="undo" hidden>Rückgängig</button></div>
<div class="layer" id="layer"><div class="scrim" data-close></div><div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="grab"></div><div class="sh"><h2 id="sheet-t"></h2><button class="ib" data-close aria-label="Schließen">${icon('x')}</button></div><div id="sheet-b"></div></div></div>`)

/* ---------- top, tabs, chips ---------- */
const accSeg = () => `<div class="seg" role="radiogroup" aria-label="Konto">${[['all', 'Alle', null], ['work', 'Arbeit', 215], ['home', 'Privat', 160]].map(([k, n, h]) => {
  const c = accTotal(k)
  return `<button role="radio" aria-checked="${S.acc === k}" class="${S.acc === k ? 'on' : ''}" data-acc="${k}">${h ? `<i class="dot" style="--a:${h}"></i>` : icon('layers', 16)}${n}${c ? ` <span class="n" aria-label="${c} ungelesen">${c}</span>` : ''}</button>`
}).join('')}</div>`
const folderCount = (i) => (i === 0 ? accTotal(S.acc) : 0)
const tabHtml = (cls, tag) => FOLDERS.map(([ic, n], i) => `<button class="${cls}${S.folder === i ? ' on' : ''}" role="tab" aria-selected="${S.folder === i}" data-folder="${i}">${icon(ic, 18)}${n}${folderCount(i) ? ` <span class="n" aria-label="${folderCount(i)} ungelesen">${folderCount(i)}</span>` : ''}</button>`).join('')
const hour = new Date().getHours()
function renderTop() {
  const n = accTotal(S.acc), gear = `<button class="ib" data-go="settings" aria-label="Einstellungen">${icon('gear')}</button>`
  if (V.layout === 'l2') {
    $('top').innerHTML = `<header class="hero${S.small ? ' small' : ''}" id="hero"><div class="rh"><span class="date">${new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</span><button class="ib" data-act="search" aria-label="Suchen">${icon('search')}</button>${gear}</div>
      <h1>${hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend'}</h1><p>${n ? `${n} ungelesene Nachricht${n > 1 ? 'en' : ''}` : 'Nichts Neues.'}</p><span class="mark" aria-hidden="true">${icon('mail', 30)}</span></header>
      <div class="sheetTop"><div class="chips" role="tablist" aria-label="Ordner">${tabHtml('fp')}</div></div>`
  } else if (V.layout === 'l3') {
    $('top').innerHTML = `<header class="top"><div class="r1">${accSeg()}${gear}</div></header>`
    $('chips').innerHTML = tabHtml('fp')
  } else {
    $('top').innerHTML = `<header class="top"><div class="r1">${accSeg()}${gear}</div><div class="tabs" role="tablist" aria-label="Ordner">${tabHtml('tab')}</div></header>`
  }
}

/* ---------- list ---------- */
const bucket = (m) => (m.ago === 0 ? 'Heute' : m.ago === 1 ? 'Gestern' : m.ago < 7 ? 'Diese Woche' : m.ago < new Date().getDate() ? 'Dieser Monat' : 'Älter')
function visible() {
  if (S.folder !== 0) return []
  const q = S.q.trim().toLowerCase()
  return MESSAGES.filter((m) => (S.acc === 'all' || m.acc === S.acc) && (!S.unread || m.unread) && (!q || `${m.from} ${m.subject} ${m.preview}`.toLowerCase().includes(q)))
}
function rowHtml(m, i) {
  const a = ACCOUNTS[m.acc], sel = S.sel.has(m.id)
  const label = `${m.unread ? 'Ungelesen. ' : ''}${m.from}. ${m.subject}. ${m.time}. ${a.short}.${m.star ? ' Markiert.' : ''}`
  return `<div class="wrap" data-id="${m.id}" style="--i:${i}"><div class="under" aria-hidden="true"><span class="l">${icon('check', 18)} Gelesen</span><span class="r">Archiv ${icon('archive', 18)}</span></div>
  <div class="row${m.unread ? ' unread' : ''}${sel ? ' sel' : ''}" style="--h:${hueOf(m.from)};--a:${a.hue}">
    <button class="av" data-avatar aria-label="Auswählen: ${esc(m.from)}" aria-pressed="${sel}">${sel ? icon('check', 20) : initials(m.from)}</button>
    <button class="open" data-open aria-label="${esc(label)}"><span class="t1"><b>${esc(m.from)}</b><span class="meta">${m.star ? `<span class="solid">${icon('star', 13)}</span>` : ''}${S.acc === 'all' ? a.short + ' · ' : ''}${m.time}</span></span>
      <span class="t2">${esc(m.subject)}${m.tags.map((t) => `<span class="tg">${icon('tag', 11)}${esc(t)}</span>`).join('')}${m.clip ? icon('clip', 14) : ''}</span><span class="t3">${esc(m.preview)}</span></button>
    ${m.unread ? '<span class="ud" aria-hidden="true"></span>' : ''}</div></div>`
}
function renderList() {
  const list = visible()
  let html = '', last = ''
  list.forEach((m, i) => {
    const b = S.group ? bucket(m) : ''
    if (b && b !== last) { const n = list.filter((x) => bucket(x) === b).length; html += `<h2 class="grp"><span>${b}</span><span>${n}</span></h2>`; last = b }
    html += rowHtml(m, i)
  })
  if (S.unread) html = `<button class="fchip" data-act="filter" aria-label="Filter Nur Ungelesene entfernen">Nur Ungelesene ${icon('x', 14)}</button>` + html
  $('list').innerHTML = html
  $('empty').classList.toggle('on', list.length === 0)
  const f = FOLDERS[S.folder][1]
  $('empty-h').textContent = S.q ? 'Nichts gefunden.' : S.folder ? `${f}: noch leer.` : S.unread ? 'Keine ungelesenen Nachrichten.' : EMPTY[0]
  $('empty-p').textContent = S.q ? `Zu „${S.q}“ gibt es keine Treffer.` : S.folder ? 'Hier liegt gerade nichts.' : EMPTY[1]
  bindSwipe()
}

/* ---------- the action bar ---------- */
const barCtx = () => (S.selMode ? 'selection' : S.screen === 'message' ? 'message' : 'list')
const slotHtml = (n, on = false) => { const a = ACTIONS[n]; return `<button class="slot${a.pri ? ' pri' : ''}${on ? ' on' : ''}" data-act="${n}" aria-label="${a.l}"${n === 'filter' || n === 'search' ? ` aria-pressed="${on}"` : ''}><span class="ico">${icon(a.i, 22)}</span><span>${a.s}</span></button>` }
const moreSlot = `<button class="slot" data-act="more" aria-label="Weitere Aktionen" aria-haspopup="dialog"><span class="ico">${icon('more', 22)}</span><span>Mehr</span></button>`
function renderBar() {
  const ctx = barCtx()
  $('bar').setAttribute('aria-label', ctx === 'list' ? 'Aktionen' : ctx === 'message' ? 'Aktionen für diese Nachricht' : 'Aktionen für die Auswahl')
  $('bar').innerHTML = BAR[ctx].slice(0, MAX_SLOTS).map((n) => slotHtml(n, (n === 'filter' && S.unread) || (n === 'search' && S.searching) || (n === 'star' && S.screen === 'message' && !S.selMode && S.cur?.star))).join('') + moreSlot
  document.body.toggleAttribute('data-sel', S.selMode)
  $('seltop').innerHTML = `<button class="ib" data-act="exitsel" aria-label="Auswahl beenden">${icon('x')}</button><b>${S.sel.size ? S.sel.size + ' ausgewählt' : 'Nachrichten antippen'}</b><button class="txt" data-act="selall">Alle</button>`
}
function render() { renderTop(); renderList(); renderBar() }

/* ---------- actions ---------- */
const targets = () => (S.selMode ? MESSAGES.filter((m) => S.sel.has(m.id)) : S.screen === 'message' && S.cur ? [S.cur] : [])
function toast(text, undo) {
  $('toast-t').textContent = text; $('undo').hidden = !undo; $('toast').classList.add('on')
  clearTimeout(S.tt); S.tt = setTimeout(() => $('toast').classList.remove('on'), undo ? 5000 : 2800)
}
const needSel = () => toast('Erst Nachrichten antippen.')
function removeMany(list, text) {
  if (!list.length) return needSel()
  S.removed = list.map((m) => ({ m, i: MESSAGES.indexOf(m) })).sort((a, b) => a.i - b.i)
  list.forEach((m) => MESSAGES.splice(MESSAGES.indexOf(m), 1))
  exitSel(true); if (S.screen === 'message') go('inbox'); render()
  toast(`${text}${list.length > 1 ? ` (${list.length})` : ''}`, true)
}
function undo() { S.removed.forEach(({ m, i }) => MESSAGES.splice(i, 0, m)); S.removed = []; $('toast').classList.remove('on'); render() }
function enterSel(m) { S.selMode = true; if (m) S.sel.add(m.id); render() }
function exitSel(quiet) { S.selMode = false; S.sel.clear(); if (!quiet) render() }
function toggleSel(m) { S.sel.has(m.id) ? S.sel.delete(m.id) : S.sel.add(m.id); if (!S.sel.size) S.selMode = false; else S.selMode = true; render() }
function doAction(n) {
  const A = ACTIONS[n]
  switch (n) {
    case 'more': return openSheet('more')
    case 'view': return openSheet('view')
    case 'search': S.searching = !S.searching; $('searchrow').classList.toggle('on', S.searching); if (S.searching) $('q').focus(); else { S.q = ''; $('q').value = ''; renderList() } return renderBar()
    case 'filter': S.unread = !S.unread; return render()
    case 'select': return enterSel()
    case 'refresh': return toast('Postfach aktualisiert.')
    case 'compose': return toast('Neue Nachricht (im Prototyp ohne Funktion).')
    case 'readall': MESSAGES.forEach((m) => (m.unread = false)); render(); return toast('Alle als gelesen markiert.')
    case 'archive': return removeMany(targets(), 'Archiviert')
    case 'trash': return removeMany(targets(), 'Gelöscht')
    case 'star': { const t = targets(); if (!t.length) return needSel(); const all = t.every((m) => m.star); t.forEach((m) => (m.star = !all)); render(); return toast(all ? 'Markierung entfernt.' : 'Markiert.') }
    case 'read': { const t = targets(); if (!t.length) return needSel(); t.forEach((m) => (m.unread = false)); exitSel(true); render(); return toast('Als gelesen markiert.') }
    case 'unread': S.cur.unread = true; go('inbox'); render(); return toast('Als ungelesen markiert.')
    default: return toast(`${A.l} (im Prototyp ohne Funktion).`)
  }
}

/* ---------- swipe, tap, long press ---------- */
function bindSwipe() {
  document.querySelectorAll('.wrap').forEach((wrap) => {
    const row = wrap.querySelector('.row'), l = wrap.querySelector('.l'), r = wrap.querySelector('.r'), under = wrap.querySelector('.under'), m = byId(+wrap.dataset.id)
    let x0 = null, dx = 0, moved = false, onAv = false, lp = 0, long = false
    row.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; moved = false; long = false; onAv = !!e.target.closest('.av'); row.classList.add('drag'); row.setPointerCapture(e.pointerId)
      lp = setTimeout(() => { if (!moved) { long = true; x0 = null; row.classList.remove('drag'); toggleSel(m) } }, 480) })
    row.addEventListener('pointermove', (e) => {
      if (x0 === null || S.selMode) return
      dx = e.clientX - x0; if (Math.abs(dx) > 6) { moved = true; clearTimeout(lp) }
      row.style.transform = `translateX(${dx}px)`; under.style.background = dx > 0 ? 'var(--swipe-r)' : 'var(--swipe-a)'
      l.style.opacity = dx > 0 ? Math.min(1, dx / 80) : 0; r.style.opacity = dx < 0 ? Math.min(1, -dx / 80) : 0
    })
    const end = () => {
      clearTimeout(lp); if (x0 === null) return
      row.classList.remove('drag'); x0 = null
      if (!S.selMode && dx < -110) { row.style.transform = 'translateX(-110%)'; wrap.style.height = wrap.offsetHeight + 'px'; requestAnimationFrame(() => { wrap.style.height = '0px'; wrap.style.opacity = '0' }); setTimeout(() => removeMany([m], 'Archiviert'), 250); return }
      if (!S.selMode && dx > 110) { m.unread = false; render(); return toast('Als gelesen markiert.') }
      row.style.transform = ''; l.style.opacity = r.style.opacity = 0
      if (!moved && !long) { onAv || S.selMode ? toggleSel(m) : openMsg(m) }
    }
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end)
    // keyboard and screen reader: a click without a pointer (detail 0) does the same as a tap
    wrap.querySelector('[data-open]').addEventListener('click', (e) => { if (e.detail === 0) S.selMode ? toggleSel(m) : openMsg(m) })
    wrap.querySelector('[data-avatar]').addEventListener('click', (e) => { if (e.detail === 0) toggleSel(m) })
  })
}

/* ---------- screens ---------- */
function go(id) {
  S.screen = id; document.body.dataset.screen = id
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id))
  scrollTo(0, 0); renderBar()
}
function openMsg(m) {
  S.cur = m; m.unread = false
  const a = ACCOUNTS[m.acc], list = visible()
  $('m-av').style.cssText = `--h:${hueOf(m.from)};--a:${a.hue}`; $('m-av').textContent = initials(m.from)
  $('m-from').textContent = m.from; $('m-meta').textContent = `an ${a.name} · ${m.time}`
  $('m-acc').textContent = a.short; $('m-pos').textContent = `${list.indexOf(m) + 1} von ${list.length}`
  $('m-subject').textContent = m.subject
  $('m-tags').innerHTML = m.tags.map((t) => `<span class="tg">${icon('tag', 13)}${esc(t)}</span>`).join('') + (m.clip ? `<span class="tg">${icon('clip', 13)}Anhang</span>` : '')
  $('m-body').innerHTML = m.body.map((p) => `<p>${esc(p)}</p>`).join('')
  go('message'); renderList(); renderTop()
}
function navMsg(d) { const list = visible(), i = list.indexOf(S.cur) + d; if (list[i]) openMsg(list[i]); else toast('Keine weitere Nachricht.') }

/* ---------- sheets ---------- */
const seg = (name, opts, val) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<button role="radio" aria-checked="${String(v) === String(val)}" class="${String(v) === String(val) ? 'on' : ''}" data-set="${name}" data-val="${v}">${l}</button>`).join('')}</div>`
function sheetHtml() {
  if (S.sheet === 'view') return `
    <button class="swrow" role="switch" aria-checked="${S.group}" data-sw="group"><span><b>Nach Zeit gruppieren</b><small>Heute, Gestern, Diese Woche, Dieser Monat</small></span><span class="sw"><i></i></span></button>
    <span class="lbl">Dichte</span>${seg('density', [['compact', 'Kompakt'], ['normal', 'Normal'], ['airy', 'Luftig']], S.density)}
    <span class="lbl">Vorschau</span>${seg('preview', [['0', 'Aus'], ['1', '1 Zeile'], ['2', '2 Zeilen']], S.preview)}
    <span class="lbl">Textgröße</span>${seg('scale', [['1', 'Normal'], ['1.15', 'Groß'], ['1.3', 'Sehr groß']], S.scale)}
    <button class="mrow" data-sheet="custom" style="margin-top:14px">${icon('sliders')}<span>Aktionsleiste anpassen</span></button>`
  if (S.sheet === 'more') {
    const ctx = barCtx(), rest = Object.keys(ACTIONS).filter((n) => ACTIONS[n].ctx.includes(ctx) && !BAR[ctx].slice(0, MAX_SLOTS).includes(n))
    return rest.map((n) => `<button class="mrow" data-act="${n}" data-closefirst>${icon(ACTIONS[n].i)}<span>${ACTIONS[n].l}</span></button>`).join('') +
      `<button class="mrow" data-act="exitsel" data-closefirst style="${S.selMode ? '' : 'display:none'}">${icon('x')}<span>Auswahl beenden</span></button>` +
      `<button class="mrow" data-sheet="custom" style="border-top:1px solid var(--line);border-radius:0;margin-top:6px">${icon('sliders')}<span>Aktionsleiste anpassen</span></button>`
  }
  const ctx = S.custCtx, cur = BAR[ctx], free = Object.keys(ACTIONS).filter((n) => ACTIONS[n].ctx.includes(ctx) && !cur.includes(n))
  return `<small>Die Leiste hat vier Plätze und „Mehr“. Alles andere steht unter „Mehr“, nichts geht verloren.</small><span class="lbl">Für</span>${seg('ctx', CTX_NAMES, ctx)}
    <div class="bar prev" aria-hidden="true">${cur.slice(0, MAX_SLOTS).map((n) => slotHtml(n)).join('')}${moreSlot}</div>
    <ul>${cur.map((n, i) => `<li class="crow"><span class="ci">${icon(ACTIONS[n].i, 20)}</span><span class="cl">${ACTIONS[n].l}</span>
      <button data-mv="${i}:-1" aria-label="${ACTIONS[n].l} nach links" ${i === 0 ? 'disabled' : ''}>${icon('left', 20)}</button><button data-mv="${i}:1" aria-label="${ACTIONS[n].l} nach rechts" ${i === cur.length - 1 ? 'disabled' : ''}>${icon('right', 20)}</button>
      <button data-rm="${i}" aria-label="${ACTIONS[n].l} aus der Leiste nehmen">${icon('x', 20)}</button></li>`).join('')}</ul>
    <span class="lbl">Hinzufügen${cur.length >= MAX_SLOTS ? ' (die Leiste ist voll)' : ''}</span><div class="add">${free.map((n) => `<button data-add="${n}" ${cur.length >= MAX_SLOTS ? 'disabled' : ''}>${icon(ACTIONS[n].i, 18)}${ACTIONS[n].s}</button>`).join('') || '<small>Alles ist schon in der Leiste.</small>'}</div>
    <button class="done" data-close>Fertig</button>`
}
function openSheet(kind, keep) {
  S.sheet = kind
  $('sheet-t').textContent = { view: 'Ansicht', more: 'Weitere Aktionen', custom: 'Aktionsleiste anpassen' }[kind]
  const sig = keep ? document.activeElement?.outerHTML : null
  $('sheet-b').innerHTML = sheetHtml(); $('layer').classList.add('on')
  const again = sig && [...$('sheet').querySelectorAll('button')].find((b) => b.outerHTML.replace(/ class="[^"]*"| aria-checked="\w+"| disabled=""/g, '') === sig.replace(/ class="[^"]*"| aria-checked="\w+"| disabled=""/g, ''))
  ;(again || $('sheet').querySelector('.sh .ib')).focus()
}
function closeSheet() { $('layer').classList.remove('on'); S.sheet = null; ($('bar').querySelector('[data-act=more]') || document.body).focus() }
function setView(name, val) {
  if (name === 'ctx') S.custCtx = val
  else if (name === 'density') { S.density = val; document.documentElement.dataset.density = val }
  else if (name === 'preview') { S.preview = val; document.documentElement.dataset.preview = val }
  else if (name === 'scale') { S.scale = val; document.documentElement.style.setProperty('--scale', val) }
  renderList()
}

/* ---------- one handler for everything with a data attribute ---------- */
document.addEventListener('click', (e) => {
  const t = (s) => e.target.closest(s)
  let el
  if ((el = t('[data-closefirst]'))) { const n = el.dataset.act; closeSheet(); return n === 'exitsel' ? exitSel() : doAction(n) }
  if (t('[data-close]')) return closeSheet()
  if ((el = t('[data-sheet]'))) return openSheet(el.dataset.sheet)
  if ((el = t('[data-set]'))) { setView(el.dataset.set, el.dataset.val); return openSheet(S.sheet, true) }
  if (t('[data-sw]')) { S.group = !S.group; renderList(); return openSheet(S.sheet, true) }
  if ((el = t('[data-mv]'))) { const [i, d] = el.dataset.mv.split(':').map(Number), a = BAR[S.custCtx], x = a[i]; a.splice(i, 1); a.splice(i + d, 0, x); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-rm]'))) { BAR[S.custCtx].splice(+el.dataset.rm, 1); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-add]'))) { if (BAR[S.custCtx].length < MAX_SLOTS) BAR[S.custCtx].push(el.dataset.add); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-act]'))) { const n = el.dataset.act; return n === 'exitsel' ? exitSel() : n === 'selall' ? (visible().forEach((m) => S.sel.add(m.id)), render()) : doAction(n) }
  if ((el = t('[data-go]'))) return go(el.dataset.go)
  if ((el = t('[data-nav]'))) return navMsg(+el.dataset.nav)
  if ((el = t('[data-acc]'))) { S.acc = el.dataset.acc; return render() }
  if ((el = t('[data-folder]'))) { S.folder = +el.dataset.folder; return render() }
  if (t("[data-scheme]")) return toggleTheme()
  if (t('#undo')) return undo()
})
$('q').addEventListener('input', (e) => { S.q = e.target.value; renderList() })
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (S.sheet) closeSheet(); else if (S.selMode) exitSel(); else if (S.searching) doAction('search') } })
addEventListener('scroll', () => { const s = scrollY > 36; if (s !== S.small) { S.small = s; $('hero')?.classList.toggle('small', s) } })

$('quick').innerHTML = `<button class="set" data-act="view"><span class="si">${icon('sliders', 20)}</span><span class="tx"><b>Ansicht und Gruppierung</b><small>Dichte, Vorschau, Textgröße, Gruppierung nach Zeit</small></span>${icon('right', 20)}</button>
  <button class="set" data-sheet="custom"><span class="si">${icon('listcheck', 20)}</span><span class="tx"><b>Aktionsleiste anpassen</b><small>Welche Aktionen unten stehen, und in welcher Reihenfolge</small></span>${icon('right', 20)}</button>`
$('sets').innerHTML = SETTINGS.map((s) => `<button class="set"><span class="si">${icon(s.icon, 20)}</span><span class="tx"><b>${s.title}</b><small>${s.sum}</small></span>${icon('right', 20)}</button>`).join('')

render()
const only = new URLSearchParams(location.search).get('s')
if (only === 'settings') go('settings')
if (only === 'message') openMsg(MESSAGES[0])
if (only === 'view') openSheet('view')
if (only === 'custom') openSheet('custom')
if (only === 'more') openSheet('more')
if (only === 'sel') { enterSel(MESSAGES[0]); S.sel.add(MESSAGES[2].id); render() }
