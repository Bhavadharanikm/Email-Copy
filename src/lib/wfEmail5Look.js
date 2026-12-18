/**
 * wfEmail5Look — Welcome Flow Email 5, one guest's story. The header is its
 * first page: the guest's first words over one photo, and who told it. Their
 * sentences then sit beside photos of what they describe, two, one, two, one,
 * one, and the closing line sits on the last photo. Nothing in the header
 * depends on what the photo shows, so every client's photo works. The pictures
 * are drawn once here and used twice: live in the preview, and in the page
 * Generate Images turns into a picture, as the other redesigned welcome emails are.
 */
import { contrast } from './skyline'
import { fitHeadline, headlineSvg, textWidth } from './wfEmail2Look'
import { shadeOf, sentences } from './wfEmail7Look'
import { thingsIn, iconOf } from './wfEmail3Look'

const W = 600, GLOW = '#FFE3BD'
const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/* ── the story, shared out between the photos ───────────────────────────── */

/* Split so the longest part is as short as it can be, in order. */
function share(list, n) {
  if (n <= 1) return [list]
  let best = null
  const size = (a) => a.reduce((t, s) => t + s.length + 1, 0)
  const walk = (at, left, cuts, worst) => {
    if (best && worst >= best.worst) return
    if (left === 1) { const w = Math.max(worst, size(list.slice(at))); if (!best || w < best.worst) best = { worst: w, cuts: [...cuts, list.slice(at)] }; return }
    for (let i = at + 1; i <= list.length - left + 1; i++) walk(i, left - 1, [...cuts, list.slice(at, i)], Math.max(worst, size(list.slice(at, i))))
  }
  walk(0, n, [], 0)
  return best.cuts
}

const STORY = [1, 2, 3, 4, 5, 6, 7], ROOM = 8, LAST = 9
/**
 * Every word of the guest's story, placed. opener: a short first sentence, set
 * large. lead: the one after it. rows: one or two photos with the sentences they
 * show, two then one, two, one, one. tail: words left with no photo for them.
 * room and last are the two photos after the story.
 * @param has whether there is a photo in a position
 */
export function storyParts(copy, has = () => true) {
  const raw = String(copy?.quote || '').trim().replace(/^[“"]\s*/, '').replace(/\s*[”"]$/, '')
  const list = raw.split(/\n+/).flatMap(sentences).reduce((out, s) => {
    if (out.length && out[out.length - 1].length < 60 && /\?["”’]?$/.test(out[out.length - 1])) out[out.length - 1] += ` ${s}`       // "And the spa?" stays with its answer
    else out.push(s)
    return out
  }, [])
  let opener = '', lead = '', tail = ''
  if (list.length > 2 && list[0].length <= 64) opener = list.shift()
  const have = STORY.filter(has)
  /* Email 5 always shows every story photo (at least five, Pooja 17 December), but the
     guest's words are only shared out whole sentences at a time. A sentence is never cut
     at a comma or an "and" to give a photo words of its own: "and having bonfires at
     night" under a room photo reads wrong (Pooja, 18 December). A photo left without
     words shows on its own, after the ones that have them. */
  if (list.length > have.length) lead = list.shift()
  const k = have.length, m = Math.min(k, list.length), used = have, spare = []
  const words = [...(m ? share(list, m).map(g => g.join(' ')) : []), ...Array(k - m).fill('')]
  if (!k && list.length) tail = [...list, tail].filter(Boolean).join(' ')
  const plan = { 1: [1], 2: [2], 3: [2, 1], 4: [2, 1, 1], 5: [2, 1, 2], 6: [2, 1, 2, 1], 7: [2, 1, 2, 1, 1] }[k] || [], rows = []
  let at = 0
  for (const n of plan) { rows.push(Array.from({ length: n }, (_, i) => ({ photo: used[at + i], words: words[at + i] }))); at += n }
  return { opener, lead, rows, tail, room: has(ROOM) ? ROOM : spare[0] || 0, last: has(LAST) ? LAST : 0 }
}
export const STORY_FRAMES = { pair: { w: 292, h: 350, draw: [380, 456] }, wide: { w: 600, h: 480, draw: [600, 480] }, end: { w: 600, h: 520, draw: [600, 520] }, room: { w: 600, h: 480, draw: [600, 480] } }   // wide ones about 5 by 4 (17 December)
/* The frame a photo is shown in: side by side, wide, the taller last one of the story, or the stay's. */
export function storyFrame(n, parts) {
  if (parts.room === n) return STORY_FRAMES.room
  const at = parts.rows.findIndex(r => r.some(x => x.photo === n))
  return at < 0 ? null : parts.rows[at].length === 2 ? STORY_FRAMES.pair : at === parts.rows.length - 1 && at > 0 ? STORY_FRAMES.end : STORY_FRAMES.wide
}
export const byline = (copy) => String(copy?.attribution || [copy?.guestFirstName, copy?.storyDate].filter(Boolean).join(', ')).trim()

/** Up to four things from this stay, read from the bridge back and the story, or the team's own list. */
export function stayThings(copy, clientName = '') {
  const typed = String(copy?.stayThings || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 4)
  return typed.length ? typed.map(label => ({ label, icon: iconOf(label) })) : thingsIn(`${copy?.bodyBlock2 || ''} ${copy?.quote || ''}`, clientName)
}

/* ── the header ─────────────────────────────────────────────────────────── */

/** The guest's first words, for the header: the opening sentence, or its first part when that runs long. */
export function firstWords(copy) {
  const list = String(copy?.quote || '').trim().replace(/^[“"]\s*/, '').replace(/\s*[”"]$/, '').split(/\n+/).flatMap(sentences)
  let t = list[0] || ''
  if (t && list[1] && ((list[1].length <= 12 && t.length < 44) || (t.length <= 8 && list[1].length <= 50))) t += ` ${list[1]}`     // "One of my favorite places on earth. Truly." "Wow! What a wonderful place…"
  if (t.length > 60) { const part = /^(.{12,48}?)[,;:—–]\s/.exec(t); t = part ? part[1] : '' }       // "From the moment we arrived"
  t = t.replace(/[!,;:]+$/, '').trim()
  return t || String(copy?.headlineText || '').replace(/<[^>]*>|\*\*/g, '').trim()
}
/* The header's words come from the copy fields, so the team can change them (Pooja, 18 Dec 2026):
   the Campaign Eyebrow on top, the Hero Headline large, the Hero Subhead at the foot. An empty field
   keeps what the design drew before: "A guest story", the guest's first words, "As told by" the guest. */
const plainText = (t) => String(t ?? '').replace(/<[^>]*>|\*\*/g, '').replace(/\s+/g, ' ').trim()
/* No quote marks in the header headline: the copy step sometimes wraps it in them when it borrows the
   guest's words (Saguaro, 18 Dec 2026: "The golf trip of a lifetime" in quotes). */
export const storyHead = (copy) => plainText(copy?.headlineText).replace(/["\u201C\u201D\u201E]/g, '').replace(/\s+/g, ' ').trim() || firstWords(copy)
export const storyBrow = (copy) => plainText(copy?.campaignEyebrow) || 'A guest story'
export const storyUnder = (copy) => plainText(copy?.sectionSubhead)
const ARIAL = { weight: 600, family: 'Arial' }
const wrapAt = (t, size, room) => { const out = []; let cur = ''; for (const w of t.split(' ')) { const next = cur ? `${cur} ${w}` : w; if (cur && textWidth(ARIAL, next) * size > room) { out.push(cur); cur = w } else cur = next } if (cur) out.push(cur); return out }
export const toldBy = (copy) => { const n = String(copy?.guestFirstName || '').trim(); return /\bguest$/i.test(n) && !/^(a|an|one|our)\s/i.test(n) ? `a ${n}` : n }

/**
 * The header as the first page of a short story: the logo, "A guest story", the
 * guest's first words large, the photo under them, who told it at the foot.
 * @param x,y,zoom the header photo's own sliders
 */
export function layoutStory({ photo, font, words, by, eyebrow = 'A guest story', under = '', logoTop = 30, logoSize: askedLogo = 48, logoTone = null, logoColor = 'original', sizeBy = 1, x = 0, y = 0, zoom = 1 }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(260 / logoTone.ratio)) : askedLogo
  const { lines, size } = fitHeadline({ font, headline: words, room: 528, want: 74 * sizeBy, most: 3, enough: 0.7 })
  const brow = logoTop + logoSize + 46 + 20, first = brow + 14 + size * 0.86, baselines = lines.map((_, i) => Math.round(first + i * size * 0.98)), foot = (baselines[baselines.length - 1] || first) + size * 0.26
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, 0.06) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  const H = Math.max(840, Math.round(foot + 470))
  const browText = plainText(eyebrow) || 'A guest story', browCaps = !/[a-z]/.test(browText), browSize = browCaps ? 16 : 20
  const browW = textWidth(ARIAL, browText) * browSize * (browCaps ? 1.16 : 1), browFit = browW > 528 ? 528 : 0
  const footText = plainText(under) || (plainText(by) ? `As told by ${plainText(by)}` : '')
  let footSize = 20, footLines = footText ? wrapAt(footText, 20, 528) : []
  if (footLines.length > 2) { footSize = 17; footLines = wrapAt(footText, 17, 528).slice(0, 3) }
  const nw = photo?.nw || 3, nh = photo?.nh || 4, across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const sc = Math.max(W / nw, H / nh) * clamp(Number(zoom) || 1, 1, 3), dw = nw * sc, dh = nh * sc
  return { W, H, lines, size, baselines, italic: !!font?.italic, logoTop, logoSize, logoFilter, brow, foot, by: String(by || '').replace(/<[^>]*>|\*\*/g, '').trim(), eyebrow: browText, browCaps, browSize, browFit, footLines, footSize, shade: shadeOf(photo),
    photo: { left: -(dw - W) * across, top: clamp(-(dh - H) * 0.5 + (Number(y) || 0), -(dh - H), 0), width: dw, height: dh } }
}

export function storyHero({ a, photoUrl, logoUrl, clientName }) {
  const { H, photo: p, shade } = a, tone = (o) => `rgba(${shade.join(',')},${o})`, end = a.foot / H * 100, at = (v) => `${Math.min(100, v).toFixed(1)}%`
  const name = logoUrl ? '' : `<text data-bf x="36" y="${a.logoTop + a.logoSize * 0.7}" fill="#fff" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;line-height:normal;background:rgb(${shade.join(',')});">
    ${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;display:block;max-width:none;border:0;left:${pct(p.left, W)};top:${pct(p.top, H)};width:${pct(p.width, W)};height:${pct(p.height, H)};"/>` : ''}
    <div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(180deg,${tone(0.8)} 0%,${tone(0.62)} ${at(end * 0.62)},${tone(0.12)} ${at(end * 1.12)},${tone(0)} ${at(end * 1.5)},${tone(0)} 74%,${tone(0.5)} 92%,${tone(0.66)} 100%);"></div>
    ${logoUrl ? `<div style="position:absolute;left:6%;top:${pct(a.logoTop, H)};height:${pct(a.logoSize, H)};line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${name}
      <text data-bf x="36" y="${a.brow}" fill="${GLOW}"${a.browFit ? ` textLength="${a.browFit}" lengthAdjust="spacingAndGlyphs"` : ''} style="font-family:Arial,Helvetica,sans-serif;font-size:${a.browSize || 20}px;font-weight:${a.browCaps ? 700 : 600};${a.browCaps ? 'letter-spacing:.14em;' : ''}">${esc(a.eyebrow || 'A guest story')}</text>${headlineSvg(a, '#FFFFFF', 36).replace(/text-anchor="middle"/g, 'text-anchor="start"')}
      ${(a.footLines || (a.by ? [`As told by ${a.by}`] : [])).map((t, i, all) => `<text data-bf x="36" y="${H - 34 - (all.length - 1 - i) * Math.round((a.footSize || 20) * 1.3)}" fill="#fff" style="font-family:Arial,Helvetica,sans-serif;font-size:${a.footSize || 20}px;font-weight:600;">${esc(t)}</text>`).join('')}</svg>
  </div>`
}

/* ── the end: the closing line on the last photo ───────────────────────── */

export const LAST_H = 440
/** The closing line on the last photo, each sentence starting a line of its own. */
export function layoutLast({ photo, font, text }) {
  const said = sentences(text).slice(0, 4), fit = (want, enough) => said.map(t => fitHeadline({ font, headline: t, room: 500, want, most: said.length > 2 ? 2 : 3, enough }))
  const size = Math.min(52, ...fit(said.length > 2 ? 42 : 52, 0.82).map(f => f.size)), lines = fit(size, 0.97).flatMap(f => f.lines)
  const block = size * 0.78 + Math.max(0, lines.length - 1) * size * 1.02 + size * 0.26, H = Math.max(LAST_H, Math.round(block + 150)), first = (H - block) / 2 - 20 + size * 0.78
  const baselines = lines.map((_, i) => Math.round(first + i * size * 1.02))
  return { W, H, lines, size, baselines, italic: !!font?.italic, foot: (baselines[baselines.length - 1] || first) + size * 0.26, shade: shadeOf(photo) }
}
export function lastScene({ l, url, crop }) {
  const tone = (o) => `rgba(${l.shade.join(',')},${o})`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${l.H};overflow:hidden;"><img src="${url}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/><div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(180deg,${tone(0.5)} 0%,${tone(0.62)} 50%,${tone(0.5)} 100%);"></div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${l.H}" fill="none" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${headlineSvg(l, '#FFFFFF')}</svg></div>`
}
