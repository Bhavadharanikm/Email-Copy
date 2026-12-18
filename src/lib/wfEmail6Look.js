/**
 * wfEmail6Look — Welcome Flow Email 6, booking direct. The header is a door
 * hanger on a brass knob over the photo, carrying the logo, the headline and the
 * offer; then the intro and a button, the points beside numbered key fobs, three
 * views of the place, and the terms set out plainly.
 *
 * The hanger grows with its words, so a long offer still fits. Its colour is the
 * client's darkest brand colour; the knob and the fobs stay brass. The pictures
 * are drawn once here and used twice: live in the preview, and in the page
 * Generate Images turns into a picture, as the other redesigned welcome emails are.
 */
import { contrast } from './skyline'
import { fitHeadline, headlineSvg, textWidth } from './wfEmail2Look'
import { shadeOf } from './wfEmail7Look'

const W = 600, PAPER = '#F4EFE7', BRASS = '#D8C49B'
const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/\s+/g, ' ').trim()

/* ── the words ──────────────────────────────────────────────────────────── */

export const points = (copy) => (Array.isArray(copy?.points) ? copy.points : []).filter(p => p && (p.title || p.text)).slice(0, 5)
/** The terms, as named plans when they are written "**Plan name**: what it means", one a line; otherwise as they are. */
export function terms(copy) {
  const lines = String(copy?.bodyBlock2 || '').split(/\n+|<br\s*\/?>/i).map(l => l.trim()).filter(Boolean)
  const named = lines.map(l => /^(?:\*\*|<(?:strong|b)>)(.{2,60}?)(?:\*\*|<\/(?:strong|b)>)\s*[:—–-]?\s*(.*)$/i.exec(l))
  return named.length && named.every(Boolean) ? named.map(m => ({ name: m[1].replace(/[:.]\s*$/, ''), text: m[2] })) : lines.map(text => ({ name: '', text }))
}
/** Which photos show the place: one large over two small, or as many as there are. */
export const views = (has) => [1, 2, 3].filter(has)
/* Wide photos are about 5 by 4 (17 December: on a phone the 3 by 2 and wider ones shrank to strips). */
export const VIEW = { large: { w: 600, h: 480, draw: [600, 480] }, small: { w: 296, h: 260, draw: [380, 334] }, half: { w: 296, h: 300, draw: [380, 385] } }
export const viewFrame = (n, list) => (list.length === 3 ? (n === list[0] ? VIEW.large : VIEW.small) : list.length === 2 ? VIEW.half : VIEW.large)

/* ── the header ─────────────────────────────────────────────────────────── */

const lum = (hex) => (/^#[0-9a-f]{6}$/i.test(hex || '') ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0) : 1)
const toward = (hex, to, r) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - r) + parseInt(to.slice(i, i + 2), 16) * r).toString(16).padStart(2, '0')).join('')
/** The hanger's colour: the darkest of the brand sheet's colours, darkened only as
 *  far as the cream words on it need to read well (7 to 1). */
export function bandColour(fd) {
  const picks = [fd?.secondaryColor, fd?.buttonColor, fd?.bgColor].filter(c => /^#[0-9a-f]{6}$/i.test(c || ''))
  let c = picks.sort((x, y) => lum(x) - lum(y))[0] || '#2B2124'
  for (let r = 0.1; contrast(lum(PAPER), lum(c)) < 7 && r <= 1; r += 0.1) c = toward(c, '#1A1416', r)
  return c.toUpperCase()
}

const HX = 296, HY = 196, HW = 270, TILT = 2.2

/* Lines of plain text that fit a width, by measure. */
function wrap(text, size, width, font = { family: 'Arial', weight: 400 }) {
  const out = []
  for (const word of plain(text).split(' ').filter(Boolean)) {
    const next = out.length ? `${out[out.length - 1]} ${word}` : word
    if (out.length && textWidth(font, next) * size <= width) out[out.length - 1] = next
    else out.push(word)
  }
  return out
}

/**
 * @param x,y,zoom the header photo's own sliders
 */
export function layoutHanger({ photo, font, headline, subhead, logoSize: askedLogo = 46, logoTone = null, logoColor = 'original', sizeBy = 1, x = 0, y = 0, zoom = 1, band = '#2B2124' }) {
  const logoSize = logoTone?.ratio ? Math.min(askedLogo, Math.round(190 / logoTone.ratio)) : askedLogo
  /* the logo's own width at that height, so a logo file without a viewBox is never stretched (Treetop Hideaways, 18 Dec) */
  const logoW = logoTone?.ratio ? Math.min(200, Math.round(logoSize * logoTone.ratio)) : 200
  const { lines, size } = fitHeadline({ font, headline, room: 228, want: 43 * sizeBy, most: 5, enough: 0.8 })
  const top = 176 + logoSize + 30, first = top + size * 0.8, baselines = lines.map((_, i) => Math.round(first + i * size * 1.02)), foot = (baselines[baselines.length - 1] || first) + size * 0.26
  const diamond = foot + 18, sub = wrap(subhead, 15, 222), subTop = diamond + 36, h = Math.max(590, Math.round(subTop + sub.length * 22.5 + 40))
  const H = Math.max(860, Math.round(HY + h + 48))
  const lit = (hex) => { const c = /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) : [0.02, 0.02, 0.02]; return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, lit(band)) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? 'brightness(0) invert(1)' : 'none'
  const nw = photo?.nw || 3, nh = photo?.nh || 4, across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const s = Math.max(W / nw, H / nh) * clamp(Number(zoom) || 1, 1, 3), dw = nw * s, dh = nh * s
  return { W, H, h, lines, size, baselines, italic: !!font?.italic, logoSize, logoW, logoFilter, diamond, sub, subTop, band, shade: shadeOf(photo),
    photo: { left: -(dw - W) * across, top: clamp(-(dh - H) * 0.5 + (Number(y) || 0), -(dh - H), 0), width: dw, height: dh } }
}

export function hangerHero({ a, photoUrl, logoUrl, clientName }) {
  const { H, h, photo: p } = a, r = 18, hole = `M135 36A50 50 0 1 0 135.1 36Z`
  const shape = `M${r} 0H${HW - r}A${r} ${r} 0 0 1 ${HW} ${r}V${h - r}A${r} ${r} 0 0 1 ${HW - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z ${hole}`
  const name = logoUrl ? '' : `<text data-bf x="135" y="${176 + a.logoSize * 0.7}" text-anchor="middle" fill="${PAPER}" style="font-family:Arial,sans-serif;font-size:16px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;">${esc(clientName)}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;line-height:normal;background:rgb(${a.shade.join(',')});">
    ${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;display:block;max-width:none;border:0;left:${pct(p.left, W)};top:${pct(p.top, H)};width:${pct(p.width, W)};height:${pct(p.height, H)};"/>` : ''}
    <div style="position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(100deg,rgba(26,20,22,.06) 30%,rgba(26,20,22,.34) 100%);"></div>
    <div style="position:absolute;left:${pct(HX, W)};top:${pct(HY, H)};width:${pct(HW + 10, W)};height:${pct(h + 30, H)};transform:rotate(${TILT}deg);transform-origin:50% 13%;filter:drop-shadow(-8px 22px 22px rgba(14,10,11,.55));">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${HW + 10} ${h + 30}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;">
        <defs><linearGradient id="hg6" x1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.band}"/><stop offset="1" stop-color="${a.band}" stop-opacity=".92"/></linearGradient></defs>
        <path d="${shape}" fill="url(#hg6)" fill-rule="evenodd"/><path d="M14 152H256M14 ${h - 16}H256" stroke="${BRASS}" stroke-opacity=".7" fill="none"/><circle cx="135" cy="86" r="57" fill="none" stroke="${BRASS}" stroke-opacity=".7"/>
        ${logoUrl ? `<image href="${logoUrl}" x="${135 - (a.logoW || 200) / 2}" y="176" width="${a.logoW || 200}" height="${a.logoSize}" preserveAspectRatio="xMidYMid meet" style="filter:${a.logoFilter};"/>` : name}
        ${headlineSvg(a, PAPER, 135)}
        <path d="M105 ${a.diamond}H165M135 ${a.diamond - 6}l6 6-6 6-6-6z" stroke="${BRASS}" fill="${BRASS}"/>
        ${a.sub.map((t, i) => `<text data-bf="body" x="135" y="${Math.round(a.subTop + i * 22.5)}" text-anchor="middle" fill="${PAPER}" fill-opacity=".9" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;letter-spacing:.04em;">${esc(t)}</text>`).join('')}
      </svg>
    </div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;"><defs><radialGradient id="kn6" cx=".36" cy=".3"><stop offset="0" stop-color="#FFF3CF"/><stop offset=".3" stop-color="#DDB766"/><stop offset=".72" stop-color="#94702C"/><stop offset="1" stop-color="#5A4116"/></radialGradient></defs>
      <g style="filter:drop-shadow(0 10px 12px rgba(0,0,0,.5));"><circle cx="434" cy="278" r="39" fill="url(#kn6)"/><circle cx="434" cy="278" r="27" fill="none" stroke="#6E5220" stroke-opacity=".5"/><ellipse cx="420" cy="262" rx="13" ry="8" fill="#fff" opacity=".55" transform="rotate(-30 420 262)"/></g></svg>
  </div>`
}

/* ── the key fobs ───────────────────────────────────────────────────────── */

export const FOB = [42, 57]
export const fob = (n) => `<div data-pic style="width:${FOB[0]}px;height:${FOB[1]}px;"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 150" width="${FOB[0]}" height="${FOB[1]}" style="display:block;"><defs><linearGradient id="fb${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E1AC"/><stop offset=".45" stop-color="#CBA153"/><stop offset="1" stop-color="#8E692A"/></linearGradient></defs><path d="M55 8C82 8 98 30 98 58C98 92 76 108 70 136H40C34 108 12 92 12 58C12 30 28 8 55 8ZM55 18A9 9 0 1 0 55.1 18Z" fill="url(#fb${n})" fill-rule="evenodd" stroke="#7B5A22" stroke-opacity=".6"/><text x="55" y="92" text-anchor="middle" style="font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:50px;" fill="#4A3410">${n}</text></svg></div>`
