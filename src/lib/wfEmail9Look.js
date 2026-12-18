/**
 * wfEmail9Look — Welcome Flow Email 9, the question email, as a conversation:
 * the place itself is the first thing said, in a photo shaped like a speech
 * bubble, and the example questions are a chat under it.
 *
 * The header and the photo in the chat are drawn once here and used twice, live
 * in the preview and in the pages Generate Images turns into PNGs, exactly as
 * Emails 1 and 2 are. The chat itself is live text in fonts every inbox has.
 */
import { contrast } from './skyline'
import { bandColour, fitHeadline, headlineSvg, textWidth, light, CREAM } from './wfEmail2Look'

const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '')
const SANS = 'Arial,Helvetica,sans-serif', SERIF = "Georgia,'Times New Roman',serif"

/* ── the words and colours ──────────────────────────────────────────────── */

/** This email has no headline of its own: its subject line is the question the header asks. */
export const chatHeadline = (copy) => String(copy?.headlineText || copy?.subjectLine || '').trim()

/* The reader's first words back. They answer a yes or no question; anything
   else ("Ask us anything about your trip") gets the line that fits it. */
export const chatReply = (headline) => /^(any|anything|got|have|has|do|does|did|is|are|can|could|would|will|still|need)\b/i.test(headline) ? 'Yes, just one…' : 'Just one thing…'

/** mine: the reader's bubbles. ours: the property's. Both stay apart from the page they sit on. */
export function chatColours(fd, pageBg, rule) {
  const page = isHex(pageBg) ? pageBg : '#ffffff', onLight = light(page) > 0.28
  const mine = [bandColour(fd), fd?.buttonColor, CREAM].filter(isHex).find(c => contrast(light(c), light(page)) >= 1.9) || '#24484a'
  /* A fine lighter edge, unseen on a light page: dark mode turns the page dark and the reader's bubbles would sink into it. */
  const mineEdge = '#' + [1, 3, 5].map(i => Math.round(parseInt(mine.slice(i, i + 2), 16) * 0.72 + 255 * 0.28).toString(16).padStart(2, '0')).join('')
  return { mine, mineEdge, mineInk: light(mine) < 0.36 ? '#ffffff' : '#1a1a1a', ours: '#ffffff', oursInk: '#1a1a1a', edge: onLight ? rule : '#ffffff' }
}

/* ── header ─────────────────────────────────────────────────────────────── */

const W = 600, STAGE = 620                                           // the photo's own box, bubble and tail
export const CHAT_H = 760
export const CHAT_DRAW = [510, 646]                                  // the size its picture is made at: sharp at 600, a third lighter than full size
const BUBBLE = 'M46 22H554A34 34 0 0 1 588 56V486A34 34 0 0 1 554 520H236C206 520 176 560 104 594C128 566 132 542 128 520H46A34 34 0 0 1 12 486V56A34 34 0 0 1 46 22Z'
const mask = (d, w, h) => { const u = `url(&quot;data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path d='${d}'/></svg>`).replace(/'/g, '%27')}&quot;)`; return `-webkit-mask:${u} 0 0/100% 100% no-repeat;mask:${u} 0 0/100% 100% no-repeat;` }

/* font: from headlineFont, or null for the moment before it has loaded. */
export function layoutChat({ font, headline, logoTop = 50, logoSize: askedLogo = 54, logoTone = null, logoColor = 'original', sizeBy = 1 }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(400 / logoTone.ratio)) : askedLogo     // a very wide wordmark stays inside the bubble
  const { lines, size } = fitHeadline({ font, headline, room: 496, want: 56 * sizeBy, most: 3, enough: 0.68 })
  const first = logoTop + logoSize + 26 + size * 0.8, baselines = lines.map((_, i) => Math.round(first + i * size * 1.04))
  /* The photo is darkened behind the words, so a dark logo is drawn in white. */
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, 0.08) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  return { lines, size, baselines, logoTop, logoSize, logoFilter, italic: !!font?.italic, shade: Math.min(0.7, ((baselines[baselines.length - 1] || first) + 60) / STAGE) }
}

const dots = (accent, x, y) => [1, 0.65, 0.35].map((o, i) => `<circle cx="${x + i * 21}" cy="${y}" r="6" fill="${accent}" fill-opacity="${o}"/>`).join('')

/* crop: the template's own crop styles, so the header's sliders move the photo. */
export function chatHero({ a, photoUrl, crop = 'object-fit:cover;', logoUrl, clientName, headline, colours, accent }) {
  const reply = chatReply(headline), rw = Math.round(textWidth({ weight: 400, family: 'Arial' }, reply) * 21) + 52, rx = W - 18 - rw
  const round = (x, y, w, h, r, small) => `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - (small === 'r' ? 6 : r)}a${small === 'r' ? '6 6 0 0 1 -6 6' : `${r} ${r} 0 0 1 -${r} ${r}`}H${x + (small === 'l' ? 6 : r)}a${small === 'l' ? '6 6 0 0 1 -6 -6' : `${r} ${r} 0 0 1 -${r} -${r}`}V${y + r}a${r} ${r} 0 0 1 ${r} -${r}Z`
  const name = logoUrl ? '' : `<text data-bf x="${W / 2}" y="${a.logoTop + a.logoSize * 0.7}" text-anchor="middle" fill="#fff" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${CHAT_H};overflow:hidden;line-height:normal;">
    <div style="position:absolute;left:0;top:0;width:100%;height:${pct(STAGE, CHAT_H)};filter:drop-shadow(0 14px 18px rgba(40,44,36,.32));"><div style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;background:${colours.mine};${mask(BUBBLE, W, STAGE)}">${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/>` : ''}<div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(180deg,rgba(16,32,34,.64) 0%,rgba(16,32,34,.42) ${Math.round(a.shade * 62)}%,rgba(16,32,34,0) ${Math.round(a.shade * 100)}%,rgba(16,32,34,0) 80%,rgba(16,32,34,.42) 100%);"></div></div></div>
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(a.logoTop, CHAT_H)};height:${pct(a.logoSize, CHAT_H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${a.logoFilter};"/></div>` : ''}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${CHAT_H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;">${name}<g style="filter:drop-shadow(0 2px 7px rgba(10,24,26,.45));">${headlineSvg(a, '#FFFDF6')}</g>
      <g style="filter:drop-shadow(0 9px 12px rgba(30,44,40,.26));"><path d="${round(rx, 566, rw, 59, 26, 'r')}" fill="${colours.mine}" stroke="${colours.mineEdge}" stroke-width="1"/><path d="${round(24, 662, 102, 56, 26, 'l')}" fill="#fff"/></g>
      <text data-bf="body" x="${rx + rw / 2}" y="603" text-anchor="middle" fill="${colours.mineInk}" style="font-family:${SANS};font-size:21px;">${reply}</text>${dots(accent, 54, 690)}</svg>
  </div>`
}

/* ── the chat ───────────────────────────────────────────────────────────── */

/* Drawn with room round it for its shadow. Shown 456 wide on a desktop, made at 380. */
export const PHOTO_W = 456, PHOTO_H = 414
export const PHOTO_DRAW = [380, 345]
export const chatPhoto = (url, crop) => `<div data-pic style="position:relative;width:100%;max-width:${PHOTO_W}px;aspect-ratio:${PHOTO_W}/${PHOTO_H};"><div style="position:absolute;left:0;top:0;width:${pct(440, PHOTO_W)};height:${pct(392, PHOTO_H)};overflow:hidden;border-radius:26px 26px 26px 6px;box-shadow:0 8px 14px rgba(30,44,40,.28);"><img src="${url}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${crop}"/></div></div>`

/* A bubble is a table, so it keeps its colour and its width in every inbox.
   Outlook on Windows squares the corners. */
const bubble = (html, { side, bg, edge, pad = '16px 22px' }) => `<table role="presentation" align="${side}" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="${bg}" style="background-color:${bg};${edge ? `border:1px solid ${edge};` : ''}border-radius:${side === 'right' ? '22px 22px 6px 22px' : '22px 22px 22px 6px'};padding:${pad};text-align:left;">${html}</td></tr></table>`
const said = (html, side, top) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;"><tr><td class="w9wf-${side}" align="${side}" style="padding:${top}px ${side === 'left' ? 44 : 0}px 0 ${side === 'right' ? 72 : 0}px;">${html}</td></tr></table>`

export function chatThread(pairs, c) {
  return pairs.map((q, i) => `${q.title ? said(bubble(`<div style="font-family:${SERIF};font-size:18px;line-height:28px;color:${c.mineInk};">${q.title}</div>`, { side: 'right', bg: c.mine, edge: c.mineEdge }), 'right', i ? 32 : 0) : ''}${q.text ? said(bubble(`<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${c.oursInk};">${q.text}</div>`, { side: 'left', bg: c.ours, edge: c.edge }), 'left', 14) : ''}`).join('')
}

/** The property typing, just before its last words. */
export function chatTyping(accent, c) {
  const tint = (o) => '#' + [1, 3, 5].map(i => Math.round(255 + (parseInt(accent.slice(i, i + 2), 16) - 255) * o).toString(16).padStart(2, '0')).join('')
  const dot = (o, i) => `<td style="padding-left:${i ? 9 : 0}px;"><div style="width:12px;height:12px;line-height:12px;font-size:0;border-radius:6px;background-color:${isHex(accent) ? tint(o) : accent};">&nbsp;</div></td>`
  return bubble(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${[1, 0.65, 0.35].map(dot).join('')}</tr></table>`, { side: 'left', bg: c.ours, edge: c.edge, pad: '20px 24px' })
}
