/**
 * wfEmail1Look — Welcome Flow Email 1's header, its headline set into the photo
 * behind whatever stands in front, and its stay cards with the details on the photo.
 *
 * Each is drawn once here and used twice: live in the preview, and in the page
 * Generate Images turns into a PNG, so the two can never disagree. Positions
 * are percentages and type is in cqw (1cqw is 6px at 600 wide), so the live
 * drawing shrinks on a phone exactly as the finished picture does.
 *
 * What reaches an inbox is always the PNG: a mask, SVG text and cqw do not
 * survive Gmail or Outlook.
 */
import { inkFrom, lum, contrast } from './skyline'
import { brandFontsFrom, brandFontHead } from './brandFonts'

const esc = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\*\*/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pct = (v, of) => `${Math.round(v / of * 1e5) / 1e3}%`
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`

/* ── header ─────────────────────────────────────────────────────────────── */

/* The template's own headline face. "Times New Roman" in the stack is what
   tells brandFonts this is title type, so a client's title font replaces it. */
export const HEADLINE_STACK = "'Cormorant Garamond','Times New Roman',serif"
export const HEADLINE_LINK  = '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&display=swap" rel="stylesheet"/>'

/* The headline is measured before it is placed, so its font has to be loaded
   here in the studio and not only in the email: the client's title font when
   the brand board has one, otherwise the template's own. Second lines go italic
   only in the template's face; many client fonts have no italic to use. */
const added = new Set()
export async function headlineFont(fd, sample = 'Enjoy 10% Off') {
  const brand = brandFontsFrom(fd), title = brand?.title
  const html = title ? brandFontHead(brand, fd) : HEADLINE_LINK
  if (!added.has(html)) {
    added.add(html)
    const t = document.createElement('template')
    t.innerHTML = html
    await Promise.all([...t.content.querySelectorAll('link,style')].map(el => new Promise(done => {
      if (el.tagName === 'LINK') { el.onload = el.onerror = done; setTimeout(done, 5000) } else done()
      document.head.appendChild(el)
    })))
  }
  const font = { family: title ? title.stack : HEADLINE_STACK, weight: title?.weight || 500, italic: !title }
  const name = title ? `'${title.family}'` : "'Cormorant Garamond'"
  await Promise.race([
    Promise.all([document.fonts.load(`${font.weight} 80px ${name}`, sample), font.italic ? document.fonts.load(`italic ${font.weight} 80px ${name}`, sample) : null]).catch(() => {}),
    new Promise(done => setTimeout(done, 5000)),
  ])
  return font
}

/* Where the small line and the headline start, below the logo. */
export const eyebrowBase = (logoTop, logoSize) => logoTop + logoSize + 36
export const headlineTop = (logoTop, logoSize, eyebrow) => eyebrowBase(logoTop, logoSize) + (eyebrow ? 27 : -8)

/* A one-colour logo that can't be seen against the photo takes the colour of
   the words. A logo in several colours, or one somebody coloured by hand, is
   never touched. */
const tones = new Map()
export function logoTone(url) {
  if (!url) return Promise.resolve(null)
  if (!tones.has(url)) tones.set(url, (async () => {
    try {
      const blob = await (await fetch(url, { mode: 'cors' }).catch(() => fetch(url, { mode: 'cors', cache: 'reload' }))).blob()
      const bmp = await createImageBitmap(blob).catch(() => new Promise((done, fail) => {     // an SVG only opens as an image
        const img = new Image()
        img.onload = () => (img.naturalWidth && img.naturalHeight ? done(img) : fail(new Error('no size')))
        img.onerror = fail
        img.src = URL.createObjectURL(blob)
      }))
      const c = document.createElement('canvas')
      c.width = 160; c.height = Math.max(1, Math.round(160 * bmp.height / bmp.width))
      const x = c.getContext('2d')
      x.drawImage(bmp, 0, 0, c.width, c.height)
      const d = x.getImageData(0, 0, c.width, c.height).data, t = [0, 0, 0]
      let n = 0, spread = 0, pale = 0
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { t[0] += d[i]; t[1] += d[i + 1]; t[2] += d[i + 2]; n++ }
      const ratio = bmp.width / bmp.height
      if (!n || n > d.length / 4 * 0.9) return { oneColour: false, light: null, ratio }     // empty, or a logo on its own solid panel
      const avg = t.map(v => v / n)
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { spread += Math.hypot(d[i] - avg[0], d[i + 1] - avg[1], d[i + 2] - avg[2]); if (lum([d[i], d[i + 1], d[i + 2]]) > 0.35) pale++ }
      return { oneColour: spread / n < 34, light: lum(avg), ratio, badge: spread / n >= 34 && pale / n > 0.12 }     // badge: several colours with pale parts of its own, which turned white would be a blank shape
    } catch { return null }
  })())
  return tones.get(url)
}
export const logoFilterFor = (logoColor, tone, b) =>
  logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)'
  : tone?.oneColour && b?.topLight != null && contrast(tone.light, b.topLight) < 7 && (tone.light < 0.4) === b.light
  ? (b.light ? 'brightness(0) invert(1)' : 'brightness(0)') : 'none'

const STAGE = (W, H) => `position:relative;width:100%;max-width:${W}px;aspect-ratio:${W}/${H};overflow:hidden;container-type:inline-size;background:#dfe4e6;line-height:normal;`

/** While a photo has only just been picked: the photo by itself, for the moment it takes to read. */
export const waitingHero = (photoUrl) => `<div data-pic style="${STAGE(600, 772)}"><img src="${photoUrl}" alt="" style="position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;display:block;border:0;"/></div>`

export function behindHero({ b, photoUrl, eyebrow, heroCta, ctaUrl, logoUrl, logoFilter = 'none', logoTop, logoSize, clientName, italic, button = '#1f3534', buttonText = '#ffffff', baked = false }) {
  const { W, H, photo: p, color, words } = b
  const box = (l, t, w, h) => `left:${pct(l, W)};top:${pct(t, H)};width:${pct(w, W)};height:${pct(h, H)};`
  const IMG = 'position:absolute;display:block;max-width:none;border:0;'
  const photo = () => {
    if (!p.grow) return `<img src="${photoUrl}" alt="" style="${IMG}${box(p.left, p.top, p.width, p.height)}"/>`
    const { band, to } = p.grow, rest = p.height - band
    return `<div style="position:absolute;overflow:hidden;${box(p.left, p.top, p.width, to + 1)}"><img src="${photoUrl}" alt="" style="${IMG}left:0;top:0;width:100%;height:${pct(p.height * to / band, to + 1)};"/></div><div style="position:absolute;overflow:hidden;${box(p.left, p.top + to, p.width, rest)}"><img src="${photoUrl}" alt="" style="${IMG}left:0;top:${pct(-band, rest)};width:100%;height:${pct(p.height, rest)};"/></div>`
  }
  /* The same shaded photo twice: behind the words, and, through the mask, in front of them. */
  const last = b.baselines[b.baselines.length - 1]
  const scene = () => photo() + (b.wash ? `<div style="position:absolute;left:0;right:0;top:0;height:${pct(Math.min(H, last + 110), H)};background:linear-gradient(to bottom,${rgba(b.washColor, b.wash)} 0%,${rgba(b.washColor, b.wash)} ${pct(last, Math.min(H, last + 110))},${rgba(b.washColor, 0)} 100%);"></div>` : '')
  const ww = words.r - words.l, wh = words.b - words.t
  const front = b.maskUrl ? `<div style="position:absolute;overflow:hidden;${box(words.l, words.t, ww, wh)}-webkit-mask:url(${b.maskUrl}) 0 0/100% 100% no-repeat;mask:url(${b.maskUrl}) 0 0/100% 100% no-repeat;"><div style="position:absolute;left:${pct(-words.l, ww)};top:${pct(-words.t, wh)};width:${pct(W, ww)};height:${pct(H, wh)};">${scene()}</div></div>` : ''
  const line = esc(eyebrow), eSize = line.length > 40 ? Math.max(12, Math.floor(17 * 40 / line.length)) : 17
  const text = [
    line ? `<text data-bf x="${W / 2 + 1}" y="${eyebrowBase(logoTop, logoSize)}" text-anchor="middle" fill="${color}" style="font-family:Arial,sans-serif;font-size:${eSize}px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;">${line}</text>` : '',
    ...b.lines.map((t, i) => `<text data-bf x="${W / 2}" y="${b.baselines[i]}" text-anchor="middle" fill="${color}" style="font-family:${HEADLINE_STACK};font-size:${b.size}px;font-weight:500;font-variant-numeric:lining-nums;${italic && i ? 'font-style:italic;' : ''}">${esc(t)}</text>`),
    logoUrl ? '' : `<text data-bf x="${W / 2}" y="${logoTop + logoSize * 0.7}" text-anchor="middle" fill="${color}" style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;">${esc(clientName)}</text>`,
  ].join('')
  const cta = esc(heroCta), pill = `display:inline-block;background:${button};padding:2.7cqw 5.6cqw;font-family:Arial,sans-serif;font-size:${Math.min(2.45, 66 / Math.max(1, cta.length))}cqw;line-height:1.2;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${buttonText};white-space:nowrap;text-decoration:none;`
  return `<div data-pic style="${STAGE(W, H)}">
    ${scene()}
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="position:absolute;left:0;top:0;width:100%;height:100%;display:block;${b.shadow ? `filter:drop-shadow(0 2px 10px ${rgba(b.washColor, 0.55)});` : ''}">${text}</svg>
    ${front}
    ${logoUrl ? `<div style="position:absolute;left:0;right:0;top:${pct(logoTop, H)};height:${pct(logoSize, H)};text-align:center;line-height:0;font-size:0;"><img src="${logoUrl}" alt="${esc(clientName)}" style="height:100%;width:auto;display:inline-block;border:0;filter:${logoFilter};"/></div>` : ''}
    ${heroCta ? `<div style="position:absolute;left:0;right:0;bottom:4.6%;text-align:center;">${baked ? `<span data-bf="button" style="${pill}">${esc(heroCta)}</span>` : `<a data-bf="button" href="${ctaUrl || '#'}" style="${pill}">${esc(heroCta)}</a>`}</div>` : ''}
  </div>`
}

/* ── stay cards ─────────────────────────────────────────────────────────── */

/* The shade sits only behind the words, as tall as they are, so the rest of the
   photo stays as bright as it was taken. */
/* The card's picture is drawn 440 wide and lands at 544 on a desktop and about
   358 on a phone, sharp on both at a third of the weight of a 600-wide one. */
export const CARD_W = 440, CARD_H = 484

const ICONS = {
  bed:    '<path d="M3 18v-6.5A1.5 1.5 0 0 1 4.500 10h15A1.500 1.500 0 0 1 21 11.500V18M3 15.500h18M5.500 10V7.500A1.500 1.500 0 0 1 7 6h10a1.500 1.500 0 0 1 1.500 1.500V10M9 10V8.500h6V10"/>',
  bath:   '<path d="M3 12h18v2.500a4.500 4.500 0 0 1-4.500 4.500h-9A4.500 4.500 0 0 1 3 14.500zM6 12V6.500A2 2 0 0 1 8 4.500c1 0 1.800.700 2 1.700M7.500 19l-.800 1.500M16.500 19l.800 1.500"/>',
  guests: '<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19c.300-3.300 2.500-5 5.500-5s5.200 1.700 5.500 5M15.500 5.800a3 3 0 0 1 0 5.400M17 14.300c2 .600 3.300 2.200 3.500 4.700"/>',
}
const iconFor = (t) => /bath/i.test(t) ? 'bath' : /guest|sleep|people|person/i.test(t) && !/sleeper/i.test(t) ? 'guests' : /bed|king|queen|sofa|couch|bunk|loft/i.test(t) ? 'bed' : null

/** "3 beds | 1 bath | 4 guests", word for word, as separate details. */
export const splitStats = (stats) => String(stats || '').split(/\s*[|·]\s*/).map(s => s.trim()).filter(Boolean)

/** What a screen reader says, and what shows when pictures are off. */
export const stayAlt = (card) => esc([card?.name, splitStats(card?.stats).join(', ')].filter(Boolean).join(': '))

export function stayPhoto({ url, crop, card, brandColor }) {
  const ink = inkFrom(brandColor), stats = splitStats(card?.stats)
  const spec = (t) => {
    const k = iconFor(t)
    return `<span style="display:inline-flex;align-items:center;margin:2cqw 4cqw 0 0;">${k ? `<svg viewBox="0 0 24 24" fill="none" stroke="#EADFCF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="width:4.1cqw;height:4.1cqw;flex:none;margin-right:1.3cqw;display:block;">${ICONS[k]}</svg>` : ''}<span data-bf style="font-family:Arial,sans-serif;font-size:3.5cqw;line-height:1.3;font-weight:400;color:#F8F4EE;">${esc(t)}</span></span>`
  }
  return `<div data-pic style="position:relative;width:100%;aspect-ratio:${CARD_W}/${CARD_H};overflow:hidden;container-type:inline-size;background:#dfe4e6;line-height:normal;font-size:0;">
      <img src="${url}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;display:block;border:0;${crop}"/>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:13cqw 5.4cqw 5cqw;text-align:left;background:linear-gradient(to bottom,${rgba(ink, 0)} 0%,${rgba(ink, 0.34)} 26%,${rgba(ink, 0.68)} 56%,${rgba(ink, 0.84)} 100%);text-shadow:0 1px 6px ${rgba(ink, 0.55)};">
        ${card?.name ? `<div data-bf style="font-family:Georgia,'Times New Roman',serif;font-size:6.3cqw;line-height:1.18;font-weight:400;color:#F8F4EE;">${esc(card.name)}</div>` : ''}
        ${stats.length ? `<div style="border-top:1px solid rgba(248,244,238,.38);margin-top:2.4cqw;padding-top:.8cqw;">${stats.map(spec).join('')}</div>` : ''}
      </div>
    </div>`
}

/* ── the words that stay words, and the buttons ─────────────────────────── */

/* Fonts every inbox has. Client fonts are kept for the pictures. */
const SERIF = "Georgia,'Times New Roman',serif", SANS = 'Arial,Helvetica,sans-serif'
export const readable = (colours, page) => colours.find(c => /^#[0-9a-f]{6}$/i.test(c || '') && contrast(hexLight(c), hexLight(page)) >= 3.6) || (hexLight(page) > 0.4 ? '#1a1a1a' : '#ffffff')
const hexLight = (h) => lum([1, 3, 5].map(i => parseInt(String(h).slice(i, i + 2), 16) || 0))

/* The two round photos as the studio draws them before Generate images. Same
   places as the generated 600x360 picture, as shares of the width, so a phone
   shows the pair whole and smaller, exactly as the picture does. */
export function storyStage({ a, b, cropA, cropB, page }) {
  const round = (url, crop, left, top, size) => url ? `<div style="position:absolute;box-sizing:border-box;left:${left / 6}%;top:${top / 3.6}%;width:${size / 6}%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:1cqw solid ${page};"><img src="${url}" alt="" style="width:100%;height:100%;display:block;${crop}"/></div>` : ''
  return `<div data-pic style="position:relative;width:100%;max-width:600px;aspect-ratio:600/360;margin:0 auto;container-type:inline-size;">${round(b, cropB, 60, 150, 200)}${round(a, cropA, 220, 20, 320)}</div>`
}

/* What changes on a phone, for every email in this design: tighter margins, the
   two headings a step smaller, and buttons from edge to edge. */
const phoneSides = (px) => `
    .w1wf-section    { padding-left:${px}px!important; padding-right:${px}px!important; }
    .footer-compact  { padding-left:${px}px!important; padding-right:${px}px!important; }`
const PHONE_SIZES = `
    .w1wf-h2         { font-size:24px!important; line-height:32px!important; }
    .w1wf-h3         { font-size:20px!important; line-height:30px!important; }
    .w1wf-gap        { margin-bottom:56px!important; }
    .w1wf-sq         { max-width:100%!important; padding-top:13.3px!important; padding-bottom:13.3px!important; }`
/* Email 1 has the narrower sides Pooja asked for; the others use the design system's 24. */
export const LOOK_PHONE_CSS = phoneSides(16) + PHONE_SIZES
export const SYSTEM_PHONE_CSS = phoneSides(24) + PHONE_SIZES

/** Welcome Email 1's text styles, from the client's colours. Every size is one
    DESIGN_SYSTEM.md names: Heading 2 and 3, Body large and regular, Chip small.
    The two headings step down on a phone (w1wf-h2, w1wf-h3); body sizes never do. */
export function wordStyles({ page, accent, secondary, ink, muted, rule }) {
  const label = readable([accent, secondary], page), head = readable([secondary], page)
  const p = (css, cls, text) => `<div class="${cls}" style="${css}">${text}</div>`
  return {
    intro:   (t) => p(`font-family:${SERIF};font-size:18px;line-height:28px;color:${ink};text-align:center;`, 'w1wf-intro', t),
    heading: (t, level = 2) => p(`font-family:${SERIF};font-size:${level === 2 ? 32 : 24}px;line-height:${level === 2 ? 38 : 32}px;font-weight:400;color:${head};text-align:center;`, `w1wf-h${level}`, t),
    sub:     (t) => p(`font-family:${SERIF};font-size:18px;line-height:28px;font-style:italic;color:${muted};text-align:center;`, 'w1wf-sub', t),
    body:    (t) => p(`font-family:${SANS};font-size:16px;line-height:24px;color:${muted};text-align:center;`, 'w1wf-body', t),
    closing: (t) => p(`font-family:${SERIF};font-size:18px;line-height:28px;font-style:italic;color:${ink};text-align:center;`, 'w1wf-sub', t),
    /* strong: a title in its own right, as Email 2's days are, not a small line over one */
    label:   (t, strong = false) => {
      const line = `<td width="28" valign="middle" style="width:28px;vertical-align:middle;"><div style="width:28px;height:1px;line-height:1px;font-size:0;background-color:${label};">&nbsp;</div></td>`
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;border-collapse:collapse;"><tr>${line}<td valign="middle" style="vertical-align:middle;padding:0 12px;font-family:${SANS};${strong ? 'font-size:18px;line-height:26px;font-weight:700;letter-spacing:2px;' : 'font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;'}text-transform:uppercase;color:${label};text-align:center;">${t}</td>${line}</tr></table>`
    },
    rule:    () => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`,
    link:    (t, href) => `<a href="${href}" style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${readable([accent, secondary], page)};text-decoration:none;border-bottom:1px solid ${readable([accent, secondary], page)};padding-bottom:3px;">${t}&nbsp;&rarr;</a>`,
  }
}

/* The square buttons: filled, or only an outline. Sized as the other welcome
   emails' buttons are: 16px type, 343 wide on a desktop and edge to edge on a
   phone. The picture is drawn 600 wide for that, so 28 there reads as 16. */
export const BTN_W = 600, BTN_H = 80
/* Capitals only while every button in the email fits its line at full size;
   a long label ("Use code WELCOME10 at checkout") keeps them all as written. */
export const buttonCaps = (labels) => labels.filter(Boolean).every(l => esc(l).length <= 24)
/* page: the email's own background, painted behind an outline button. Left clear,
   its dark words vanished when an inbox's dark mode darkened the page behind them. */
export function squareButton(label, { fill = null, color, page = '#ffffff', caps = false, live = null }) {
  const t = esc(label), k = live ? 343 / 600 : 1, px = (v) => `${Math.round(v * k * 10) / 10}px`
  const size = Math.min(28, 540 / Math.max(1, t.length * (caps ? 0.8 : 0.58)))
  const css = `display:block;box-sizing:border-box;width:100%;${fill ? `background:${fill};border:${px(2.6)} solid ${fill};` : `background:${page};border:${px(2.6)} solid ${color};`}padding:${px(20.4)} ${px(14)};font-family:Arial,sans-serif;font-size:${px(size)};line-height:${px(33)};font-weight:700;${caps ? 'letter-spacing:.06em;text-transform:uppercase;' : 'letter-spacing:.02em;'}color:${color};text-align:center;white-space:nowrap;text-decoration:none;`
  return live ? `<a data-bf="button" class="w1wf-sq" href="${live}" style="${css}max-width:343px;margin:0 auto;">${t}</a>` : `<div style="width:${BTN_W}px;height:${BTN_H}px;"><span data-bf="button" style="${css}">${t}</span></div>`
}

/* The footer logo once had a fine edge in the page's colour against dark mode.
   Pooja asked for no glow round the logo (18 Dec 2026), so it draws none; the
   footer colour and logo colour pickers are how a footer is changed. */
export const logoEdge = () => ''
/* The picture keeps its room round the logo, so the logo shows at the same size as before. */
export const FOOT_LOGO_H = 160, FOOT_LOGO_PAD = 12
export const footLogoHtml = (src, recolour, page, w) => bakePage(`<img src="${src}" style="display:block;width:${w}px;height:${FOOT_LOGO_H}px;margin:${FOOT_LOGO_PAD}px;${recolour === 'none' ? '' : `filter:${recolour};`}"/>`, w + FOOT_LOGO_PAD * 2, FOOT_LOGO_H + FOOT_LOGO_PAD * 2)

/** A whole page around one of the drawings, for Generate Images. */
export const bakePage = (body, width, height, head = '') => `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
${head}
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{width:${width}px;height:${height}px;overflow:hidden;background:transparent;}</style>
</head><body><div style="width:${width}px;">${body}</div></body></html>`
