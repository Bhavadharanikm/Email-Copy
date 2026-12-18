/**
 * wfEmail8Look — Welcome Flow Email 8, the decision nudge. The header shows one
 * photo through three arches under the headline. Where the arches fade into the
 * page, a white calendar card (three days ringed, the same days a week later
 * pencilled in) and two snapshots overlap them. Then the reasons, one band each
 * with a large numeral, an "ask us" band, and the close.
 *
 * The header is drawn once here and used twice: live in the preview, and in the
 * page Generate Images turns into a picture, as the other redesigned emails are.
 */
import { contrast } from './skyline'
import { fitHeadline, headlineSvg } from './wfEmail2Look'

const W = 600, GOLD = '#B4914E', INK = '#2B2124', CG = "'Cormorant Garamond',Georgia,serif"
const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const cq = (v) => `${Math.round(v / 6 * 1000) / 1000}cqw`                   // 600px = 100cqw
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/\s+/g, ' ').trim()
const rgbOf = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
const lumOf = (h) => rgbOf(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0)
export const toward = (hex, to, r) => '#' + rgbOf(hex).map((v, i) => Math.round(v * (1 - r) + rgbOf(to)[i] * r).toString(16).padStart(2, '0')).join('').toUpperCase()

/* ── the words ──────────────────────────────────────────────────────────── */

export const objections = (copy) => (Array.isArray(copy?.objections) ? copy.objections : []).filter(o => o && (o.objection || o.answer)).slice(0, 5)
/** Up to two captions for the snapshots, from the optional field. None means plain white borders. */
export const captionsOf = (copy) => String(copy?.snapshotCaptions || '').split(/\n|,|;/).map(s => plain(s).replace(/[.!]+$/, '')).filter(Boolean).slice(0, 2)
/** The calendar card's title: the subhead's opening words when they are about choosing the days, else none. */
export function calendarTitle(copy) {
  const m = /^((?:choose|pick|select|put in)\b[^,.;:!?]{4,40}?)(?=\s*[,.;:!?]|\s+and\b|\s+on\b|$)/i.exec(plain(copy?.sectionSubhead || copy?.subhead))
  const t = m?.[1]?.trim() || ''
  return t.length <= 38 && /\b(days?|dates?|nights?)\b/i.test(t) ? t[0].toUpperCase() + t.slice(1) : ''
}
/* A short line on one line, a longer one in two balanced halves. */
function twoLines(t) {
  const s = plain(t); if (s.length <= 20) return [s]
  let best = null
  for (let i = s.indexOf(' '); i > 0; i = s.indexOf(' ', i + 1)) { const w = Math.max(i, s.length - i - 1); if (!best || w < best.w) best = { w, i } }
  return best ? [s.slice(0, best.i), s.slice(best.i + 1)] : [s]
}

/* ── the header ─────────────────────────────────────────────────────────── */

/* Two drawings of one header: the approved desktop one, and the phone one the
   AI Email design chat drew for a 390px screen (text about 1.5 times larger,
   the calendar full width, the snapshots below it). Both are 600 wide. */
const ARCH = [{ x: 32, drop: 74 }, { x: 220, drop: 0 }, { x: 408, drop: 74 }], AW = 160, PX = 32, PW = 536
const SIZES = {
  desk: { logoTop: 30, logoSize: 44, logoMax: 240, brow: 14, browLs: 3, browGap: 26, headGap: 16, want: 42, room: 420, archGap: 40, PH: 540, fade: 150,
    cal: { x: 34, w: 290, full: 318, plain: 280, over: 54, turn: -2, shadow: [12, 26, 10] },
    grid: { gx: 26, cw: 34, ch: 31, gy: 96, gyPlain: 56, num: 17, wk: 10.5, wkLs: 1.4, wkUp: 24, title: 21, titleY: 40, padX: 2, padY: 2, stroke: [1.8, 1.2], dash: '2 5', arrow: 1.3 },
    pol: { w: 188, h: 222, plainH: 222, img: [164, 150], cap: 17, capLine: 20, capY: [194, 184], shadow: [10, 22, 8] } },
  phone: { logoTop: 36, logoSize: 56, logoMax: 300, brow: 20, browLs: 5, browGap: 32, headGap: 20, want: 54, room: 540, archGap: 44, PH: 560, fade: 170,
    cal: { x: 40, w: 520, full: 446, plain: 394, over: 70, turn: -1.5, shadow: [16, 34, 12] },
    grid: { gx: 29, cw: 66, ch: 56, gy: 136, gyPlain: 84, num: 28, wk: 16, wkLs: 2, wkUp: 34, title: 32, titleY: 58, padX: 4, padY: 6, stroke: [2.4, 1.6], dash: '3 7', arrow: 1.8 },
    pol: { w: 250, h: 296, plainH: 224, img: [226, 200], cap: 24, capLine: 28, capY: [246, 236], shadow: [14, 28, 10] } },
}

/** The darkest of the brand sheet's colours: the arch lines, and the dark bands lower down. */
export function darkColour(fd) {
  const picks = [fd?.secondaryColor, fd?.buttonColor, fd?.bgColor].filter(c => /^#[0-9a-f]{6}$/i.test(c || ''))
  let c = picks.sort((x, y) => lumOf(x) - lumOf(y))[0] || INK
  for (let r = 0.1; contrast(lumOf('#F4EFE7'), lumOf(c)) < 7 && r <= 1; r += 0.1) c = toward(c, '#1A1416', r)
  return c.toUpperCase()
}
/** The footer logo on the dark footer: the colour picked by hand, else white when the logo would be lost on it. */
export const footLogoColour = (chosen, tone, dark) => (chosen && chosen !== 'original' ? chosen
  : tone?.light != null && !tone.badge && contrast(tone.light, lumOf(dark)) < 3.2 ? 'white' : 'original')
/** The header's colour: the page colour, a little toward the dark one (Kimpton's sand becomes its taupe). */
export const tintOf = (page, dark) => toward(page, lumOf(page) < 0.2 ? '#FFFFFF' : dark, lumOf(page) < 0.2 ? 0.1 : 0.16)

/**
 * @param x,y,zoom the header photo's own sliders; has: which snapshots have a photo
 * @param phone the phone drawing: the logo slider moves it the same way, from its own start
 */
export function layoutArcade({ photo, font, eyebrow, headline, calTitle = '', captions = [], has = [true, true], logoTop: askedTop = 30, logoSize: askedLogo = 44, logoTone = null, logoColor = 'original', sizeBy = 1, moveBy = 0, x = 0, y = 0, zoom = 1, page = '#E8E1D8', dark = INK, phone = false }) {
  const Z = SIZES[phone ? 'phone' : 'desk'], tint = tintOf(page, dark), light = lumOf(tint) > 0.3, ink = light ? '#1A1A1A' : '#F4EFE7'
  const logoTop = Z.logoTop + (askedTop - SIZES.desk.logoTop), wantLogo = Math.round(askedLogo * Z.logoSize / SIZES.desk.logoSize)
  const logoSize = logoTone?.ratio ? Math.min(wantLogo, Math.round(Z.logoMax / logoTone.ratio)) : wantLogo
  const brow = plain(eyebrow).toUpperCase(), browTop = logoTop + logoSize + Z.browGap, browY = Math.round(browTop + Z.brow * 0.85)
  const { lines, size } = fitHeadline({ font, headline, room: Z.room, want: Z.want * sizeBy, most: 4, enough: 0.95 })      // a line more rather than smaller words, as approved
  const top = brow ? browTop + Z.brow + Z.headGap : logoTop + logoSize + Z.browGap + 6, step = size * 1.1
  const baselines = lines.map((_, i) => Math.round(top + (step - size) / 2 + size * 0.8 + i * step))
  const archTop = Math.round(top + lines.length * step + Z.archGap), PB = archTop + Z.PH
  /* The card fits its five weeks of dates, with no empty space under them (Pooja, 18 Dec); the phone card already does. */
  const fitH = (calTitle ? Z.grid.gy : Z.grid.gyPlain) + 5 * Z.grid.ch + 30
  const snaps = [0, 1].filter(i => has[i]), calH = phone ? (calTitle ? Z.cal.full : Z.cal.plain) : Math.min(calTitle ? Z.cal.full : Z.cal.plain, fitH)
  /* moveBy: the Calendar and photos slider, which moves the card and the snapshots together. */
  const calTop = (phone ? PB - Z.cal.over : archTop + 486) + Math.round(Number(moveBy) || 0), calX = phone || snaps.length ? Z.cal.x : (W - Z.cal.w) / 2
  const capped = captions.some(Boolean), polH = phone && !capped ? Z.pol.plainH : Z.pol.h
  const lined = (i) => (phone ? twoLines(captions[i] || '').slice(0, 2) : twoLines(captions[i] || ''))
  const pols = phone
    ? (snaps.length === 2 ? [{ i: 0, x: 40, y: calTop + calH - 10, turn: -2.5 }, { i: 1, x: 310, y: calTop + calH + 12, turn: 2.5 }]
      : snaps.length === 1 ? [{ i: snaps[0], x: 175, y: calTop + calH, turn: 2 }] : [])
    : snaps.map((i, k) => ({ i, x: k ? 388 : 352, y: archTop + (k ? 672 : 458) + Math.round(Number(moveBy) || 0), turn: k ? -3 : 3 }))
  pols.forEach(q => { q.lines = lined(q.i) })
  const H = Math.round(phone
    ? (pols.length ? Math.max(...pols.map(q => q.y)) + polH + 56 : calTop + calH + 56)
    : Math.max(calTop + calH + 60, ...pols.map(q => q.y + polH + 34)))
  const lost = logoTone?.light != null && !logoTone.badge && contrast(logoTone.light, lumOf(tint)) < 3.2
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : lost ? (light ? 'brightness(0)' : 'brightness(0) invert(1)') : 'none'
  const nw = photo?.nw || 3, nh = photo?.nh || 2, across = clamp(50 - (Number(x) || 0) / 4, 0, 100) / 100
  const s = Math.max(PW / nw, Z.PH / nh) * clamp(Number(zoom) || 1, 1, 3), dw = nw * s, dh = nh * s
  return { W, H, Z, phone, tint, ink, light, dark, page, brow, browY, lines, size, baselines, italic: !!font?.italic, logoTop, logoSize, logoFilter, archTop, PB, calTop, calH, calX, calTitle, pols, polH,
    photo: { left: PX - (dw - PW) * across, top: archTop + clamp(-(dh - Z.PH) * 0.5 + (Number(y) || 0), -(dh - Z.PH), 0), width: dw, height: dh } }
}

/* The calendar and the snapshot captions keep their own faces (Cormorant, Arial) for every client,
   as approved: data-bf="keep" names a role no brand sheet has, so applyBrandFonts leaves them. */
/* The calendar: a 30-day month from a Wednesday, three days ringed, a week later pencilled in. */
function calendar(a) {
  const G = a.Z.grid, w = a.Z.cal.w, gx = G.gx, gy = a.calTitle ? G.gy : G.gyPlain, cw = G.cw, ch = G.ch, mark = [17, 18, 19]
  const cell = (n) => { const k = n + 1, c = k % 7, r = Math.floor(k / 7), on = mark.includes(n)
    return `<text data-bf="keep" x="${gx + c * cw + cw / 2}" y="${Math.round(gy + r * ch + ch / 2 + G.num * 0.34)}" text-anchor="middle" fill="${on ? INK : '#8A8078'}" style="font-family:${CG};font-size:${G.num}px;font-weight:${on ? 600 : 500};font-variant-numeric:lining-nums;">${n}</text>` }
  const pill = (r, dash) => `<rect x="${gx + 4 * cw + G.padX}" y="${gy + r * ch + G.padY}" width="${3 * cw - 2 * G.padX}" height="${ch - 2 * G.padY}" rx="${(ch - 2 * G.padY) / 2}" fill="none" stroke="${GOLD}" stroke-width="${dash ? G.stroke[1] : G.stroke[0]}"${dash ? ` stroke-dasharray="${G.dash}" stroke-linecap="round"` : ''}/>`
  const ax = gx + 7 * cw + (a.phone ? -2 : 6), ay = gy + 2 * ch + (a.phone ? ch / 2 : 16)
  const arrow = a.phone
    ? `<path d="M${ax} ${ay}q20 ${ch / 2} 2 ${ch - 4}M${ax + 2} ${ay + ch - 4}l11 -2M${ax + 2} ${ay + ch - 4}l1 -11" fill="none" stroke="${GOLD}" stroke-width="${G.arrow}" stroke-linecap="round"/>`
    : `<path d="M${ax} ${ay}c14 8 14 22 2 30m-1 -9l1 9l9 -3" fill="none" stroke="${GOLD}" stroke-width="${G.arrow}" stroke-linecap="round"/>`
  const fit = Math.max(30, a.calTitle.length) / (a.phone ? 29 : 30)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${a.calH}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">
      ${a.calTitle ? `<text data-bf="keep" x="${w / 2}" y="${G.titleY}" text-anchor="middle" fill="${INK}" style="font-family:${CG};font-style:italic;font-weight:500;font-size:${Math.min(G.title, Math.round(G.title / Math.max(1, fit)))}px;">${esc(a.calTitle)}</text>` : ''}
      ${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d, i) => `<text data-bf="keep" x="${gx + i * cw + cw / 2}" y="${gy - G.wkUp}" text-anchor="middle" fill="${GOLD}" style="font-family:Arial,Helvetica,sans-serif;font-size:${G.wk}px;font-weight:700;letter-spacing:${G.wkLs}px;">${d}</text>`).join('')}
      <path d="M${gx} ${gy - 12}H${gx + 7 * cw}" stroke="#CAC2BB"/>
      ${Array.from({ length: 30 }, (_, i) => cell(i + 1)).join('')}
      ${pill(2)}${pill(3, true)}${arrow}
    </svg>`
}

/** snaps: [{ url, crop }] for photos 1 and 2, crop being the studio's crop CSS. */
export function arcadeHero({ a, photoUrl, logoUrl, clientName, snaps = [] }) {
  const { H, photo: p, archTop, PB, Z } = a, [r, g, b] = rgbOf(a.tint), P = Z.pol, box = (l, t, w, h, of = [W, H]) => `left:${pct(l, of[0])};top:${pct(t, of[1])};width:${pct(w, of[0])};height:${pct(h, of[1])};`
  const shadow = ([y, blur, spread]) => `box-shadow:0 ${cq(y)} ${cq(blur)} -${cq(spread)} rgba(43,33,36,.45);`
  const arches = ARCH.map(({ x, drop }) => {
    const t = archTop + drop, h = PB - t, oh = h + 6       // the line ends under the fade, as the photo does
    return `<div style="position:absolute;${box(x - 8, t - 8, AW + 16, oh)}border:${cq(1.5)} solid ${a.dark};border-bottom:0;box-sizing:border-box;border-radius:50% 50% 0 0 / ${pct(88, oh)} ${pct(88, oh)} 0 0;"></div>
      <div style="position:absolute;${box(x, t, AW, h)}overflow:hidden;border-radius:50% 50% 0 0 / ${pct(80, h)} ${pct(80, h)} 0 0;background:rgb(${r},${g},${b});">${photoUrl ? `<img src="${photoUrl}" alt="" style="position:absolute;display:block;max-width:none;border:0;${box(p.left - x, p.top - t, p.width, p.height, [AW, h])}object-fit:cover;"/>` : ''}</div>`
  }).join('')
  const pol = (q) => { const s = snaps[q.i] || {}, h = a.polH, [iw, ih] = P.img, big = Math.max(a.phone ? 18 : 22, ...q.lines.map(x => x.length))
    return `<div style="position:absolute;${box(q.x, q.y, P.w, h)}background:#ffffff;${shadow(P.shadow)}transform:rotate(${q.turn}deg);">
      <div style="position:absolute;${box(12, 12, iw, ih, [P.w, h])}overflow:hidden;background:#d9d4cd;">${s.url ? `<img src="${s.url}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;border:0;${s.crop || 'object-fit:cover;'}"/>` : ''}</div>
      ${q.lines[0] ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${P.w} ${h}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">${q.lines.map((l, i) => `<text data-bf="keep" x="${P.w / 2}" y="${(q.lines.length > 1 ? P.capY[1] : P.capY[0]) + i * P.capLine}" text-anchor="middle" fill="${INK}" style="font-family:${CG};font-style:italic;font-weight:500;font-size:${Math.min(P.cap, Math.round(P.cap * (a.phone ? 18 : 22) / big))}px;">${esc(l)}</text>`).join('')}</svg>` : ''}
    </div>` }
  const name = `<text data-bf x="300" y="${a.logoTop + a.logoSize * 0.7}" text-anchor="middle" fill="${a.ink}" style="font-family:Arial,sans-serif;font-size:${a.phone ? 24 : 18}px;font-weight:700;letter-spacing:.14em;">${esc(String(clientName || '').toUpperCase())}</text>`
  return `<div data-pic style="position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;container-type:inline-size;line-height:normal;background:linear-gradient(180deg,${a.tint} 0%,${a.tint} ${pct(PB, H)},${a.page} 100%);">
    ${logoUrl ? `<div style="position:absolute;left:0;width:100%;top:${pct(a.logoTop, H)};height:${pct(a.logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;max-width:60%;display:inline-block;border:0;object-fit:contain;filter:${a.logoFilter};"/></div>` : ''}
    ${arches}
    <div style="position:absolute;${box(0, PB - Z.fade, W, Z.fade + 2)}background:linear-gradient(180deg,rgba(${r},${g},${b},0),rgba(${r},${g},${b},.75) 60%,rgb(${r},${g},${b}));"></div>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;">
      ${logoUrl ? '' : name}
      ${a.brow ? `<text data-bf="eyebrow" x="300" y="${a.browY}" text-anchor="middle" fill="${a.light ? a.dark : '#F4EFE7'}" style="font-family:Arial,Helvetica,sans-serif;font-size:${Z.brow}px;font-weight:700;letter-spacing:${Z.browLs}px;">${esc(a.brow)}</text>` : ''}
      ${headlineSvg(a, a.ink, 300)}
    </svg>
    <div style="position:absolute;${box(a.calX, a.calTop, Z.cal.w, a.calH)}background:#ffffff;${shadow(Z.cal.shadow)}transform:rotate(${Z.cal.turn}deg);">${calendar(a)}</div>
    ${a.pols.map(pol).join('')}
  </div>`
}
