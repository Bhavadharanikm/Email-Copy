/* WELCOME FLOW's own copy of the new preview (18 Dec 2026). The weekly email's design pieces are
   switched off here (./weeklyOff), so the weekly email keeps the live src/components/TemplatePreview.jsx
   untouched until its own work ships. */
/**
 * TemplatePreview — 6 luxury email template designs
 *
 * Content order: headline → subhead → body → closing line → CTA → body block 2
 *
 * Order: Casa · Tropica · Refined · Newsletter · MasterClass · Blueprint
 */
import { useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { W2_HERO_OVERLAY_URI } from '../../components/w2HeroOverlay'

/* The three lines under the "Try:" that is baked into the hero artwork.
   Imperatives, second person, and deliberately avoiding "connect" and
   "reconnect" — those are the words a real offline page puts on its retry
   button. */
const W2_TRY_ITEMS = [
  'Leave your notifications behind',
  'Step into the open air',
  'Let your mind slow down',
]

/* An outlined pill on the photo — no fill, a white hairline border and white
   label — so it reads as a control sitting on the image rather than a second
   solid button competing with the one at the foot of the email.

   Its wording is fixed rather than taken from the email's CTA: the hero is
   dressed as an offline page, and "Try Reconnecting" is the line that scene
   ends on. It is also why the three Try lines above avoid the word.

   A table rather than a bare <a>: Outlook ignores padding on an inline-block,
   and a bordered cell is the one shape it renders reliably. line-height is
   set explicitly because the box this sits in runs line-height:0 to kill
   image gaps — inherited, it collapses the label's own line box and the
   pill comes out 44px tall instead of 61. */
const W2_TRY_BUTTON_LABEL = 'Try Reconnecting'

const w2TryButtonHtml = (href) =>
  `<div style="padding:24px 0 0;">
      <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>
        <td style="border:2px solid #ffffff;border-radius:999px;padding:0;">
          <a href="${href || '#'}" style="display:inline-block;padding:20px 40px;font-family:Arial,sans-serif;font-size:17px;line-height:20px;font-weight:700;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${W2_TRY_BUTTON_LABEL}</a>
        </td>
      </tr></table>
    </div>`

const W2_TRY_LIST_HTML = `<div style="padding:14px 0 0 18px;">${W2_TRY_ITEMS.map(t =>
  `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:1.85;color:#ffffff;white-space:nowrap;">
     <span style="display:inline-block;width:20px;color:rgba(255,255,255,0.75);">&bull;</span>${t}</div>`
).join('')}</div>`

import { useCampaignStore }  from '../../store/campaignStore'
import { wfImageSlots } from '../wfImageSlots'
import { rbImageSlots } from '../../repeat-booking/rbImageSlots'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { recommendTemplate, analyzeImageFocal, routeStart, snapshotCaptions, htmlToImage, fetchFooterData, sendTestEmail } from '../../lib/api'
import { planWeeklyDesign } from './weeklyOff'
import { IconLoader2, IconPhotoSpark, IconZoomOut, IconZoomIn, IconArrowLeft, IconArrowRight, IconArrowUp, IconArrowDown, IconArrowsVertical, IconArrowsHorizontal, IconMinus, IconPlus, IconChevronDown } from '@tabler/icons-react'
import { applyBrandFonts } from '../../lib/brandFonts'
import { loadPhoto, addDepth, layoutBehind } from '../../lib/skyline'
import { warmDepth } from '../../lib/photoDepth'
import { paintDark } from '../../lib/darkPreview'
import { layoutArch, archHero, framed, itineraryDays, dayName, timetable, DAY_W, DAY_H, WIDE_W, WIDE_H } from '../../lib/wfEmail2Look'
import { layoutArcade, arcadeHero, darkColour, tintOf, toward, footLogoColour, objections, captionsOf, calendarTitle } from '../../lib/wfEmail8Look'
import { layoutHanger, hangerHero, bandColour, points, terms, views, viewFrame, fob, FOB } from '../../lib/wfEmail6Look'
import { layoutStory, storyHero, firstWords, storyHead, storyBrow, storyUnder, toldBy, storyParts, storyFrame, stayThings, byline, layoutLast, lastScene } from '../../lib/wfEmail5Look'
import { layoutQuote, quoteHero, guestNotes, stillTalk, notePhotos, noteFrame, smallMark, SMALL_MARK } from '../../lib/wfEmail3Look'
import { layoutRoute, routeHero, joinCurve, backCurve, ringMark, lastPhoto, lineColour, places, areaBlocks, JOIN_H, BACK_H, RING, AREA, LAST, START, END } from '../../lib/wfEmail4Look'
import { midTone, midweekParts, midweekDay, layoutMidweek, midweekHero, calmLine, CALM_H, FRAMES, dayColours, dayIcon, DAY_ICON } from '../../lib/wfEmail7Look'
import { chatHeadline, chatColours, layoutChat, chatHero, chatPhoto, chatThread, chatTyping, CHAT_DRAW, PHOTO_W, PHOTO_DRAW } from '../../lib/wfEmail9Look'
import { LOOK_PHONE_CSS, SYSTEM_PHONE_CSS, readable, behindHero, waitingHero, logoTone, logoFilterFor, wordStyles, storyStage, squareButton, buttonCaps, logoEdge, footLogoHtml, FOOT_LOGO_H, FOOT_LOGO_PAD, BTN_W, BTN_H, headlineFont, headlineTop, HEADLINE_LINK, stayPhoto, stayAlt, splitStats, bakePage, CARD_W, CARD_H } from '../../lib/wfEmail1Look'
import { hideFromOutlook, outlookHarden } from '../../lib/outlookSafe'
import { DESIGNS, autoClient, buildWeeklyDesign, designPictures, footerBg, footerLogoPicture, measureHeader } from './weeklyOff'
import { MIX_ID, MIX_NAME, buildMix, canMix, emailOf, mixDesign, mixPictures, pickMix } from './weeklyOff'
import { loadPartFonts, partById, readLight } from './weeklyOff'
import MixParts from './weeklyOff'
import { footerLogoAlt } from '../../lib/footerLogoAlts'

/* ─────────────────────── shared email-client header ─────────────────────── */
function emailClientHeader({ client, copy }) {
  return `
  <div style="max-width:600px;margin:24px auto 16px;background:#fff;border-radius:8px;border:1px solid #e8e8e8;padding:16px 28px;font-family:Arial,Helvetica,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.06);">
    <table style="width:100%;border-collapse:collapse;font-size:13px;">
      <tr>
        <td style="color:#aaa;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:5px 0;width:80px;vertical-align:top;">From:</td>
        <td style="padding:5px 0;vertical-align:top;">
          <span style="font-weight:700;color:#1a1a1a;">${client?.name||'Brand'}</span>
          <span style="color:#aaa;font-size:12px;margin-left:8px;">&lt;hello@${(client?.name||'brand').toLowerCase().replace(/\s+/g,'')}.com&gt;</span>
        </td>
      </tr>
      <tr>
        <td style="color:#aaa;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:5px 0;vertical-align:top;">Subject:</td>
        <td style="padding:5px 0;font-weight:600;color:#1a1a1a;vertical-align:top;">${copy.subjectLine||'—'}</td>
      </tr>
      <tr>
        <td style="color:#aaa;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:5px 0;vertical-align:top;">Preview:</td>
        <td style="padding:5px 0;color:#888;vertical-align:top;">${copy.previewText||'—'}</td>
      </tr>
    </table>
  </div>`
}

/* ─── focal-point helper ─────────────────────────────────────────────────── */
// Returns "object-position: X% Y%" string from an image object's focal data
function focalPos(imgObj) {
  const x = imgObj?.focalX ?? 50
  const y = imgObj?.focalY ?? 50
  return `${x}% ${y}%`
}

/* ─── text-on-background contrast helper ────────────────────────────────── */
// Returns '#1a1a1a' (dark) for light backgrounds, '#ffffff' for dark ones.
// Used throughout the 70/20/10 color system.
function textOn(hex) {
  const h = (hex || '').replace('#', '')
  if (h.length < 6) return '#1a1a1a'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#1a1a1a' : '#ffffff'
}
// Muted variant — 60% opacity over transparent
function mutedOn(hex) {
  return textOn(hex) === '#1a1a1a' ? 'rgba(26,26,26,0.62)' : 'rgba(255,255,255,0.62)'
}
// Hairline divider colour
function divOn(hex) {
  return textOn(hex) === '#1a1a1a' ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.12)'
}

/* ─── footer builder ────────────────────────────────────────────────────── */
// Generates a branded footer block for every template.
// footerData comes from the brand board Google Sheet (fetch-footer-data endpoint).
// Falls back gracefully when footerData is null or fields are empty.
/* Welcome-flow buttons sit on the brand board's button colour, which can be
   anything from cream to navy. The label follows the button: dark text on a
   light fill, white on a dark one, the same rule live and in the bake. */
/* Email 2's day card puts the photo beside the copy. The copy's height depends
   on how much the writer wrote, so the photo has to follow it or the card ends
   up with a short picture next to a long paragraph. This estimates the copy
   column's height from the text, and the photo is baked to match.

   Desktop numbers: the card is 552 wide with 12px padding, the photo column is
   200, and the copy cell adds 18 left and 4 right, leaving 306px of text. Arial
   at 16px averages a little over half its size per character, and wrapping
   wastes a few more, so ~36 characters land on a line. */
const W2_DAY_COPY_W   = 306
const W2_DAY_CHARS_LN = 36
const W2_DAY_MIN_H    = 260
const W2_DAY_MAX_H    = 560

function week2DayPhotoHeight(card) {
  const lines = (text) => Math.max(1, Math.ceil(String(text || '').length / W2_DAY_CHARS_LN))
  let h = 4 + 28 + 4                                   // cell padding, then the day chip
  ;(card?.moments || []).forEach((m, k) => {
    if (m.time) h += (k ? 18 : 14) + 24                // the moment's own title
    if (m.copy) h += (m.time ? 4 : (k ? 18 : 14)) + lines(m.copy) * 24
  })
  return Math.round(Math.min(W2_DAY_MAX_H, Math.max(W2_DAY_MIN_H, h)))
}

/* Writers mark emphasis as **like this** while editing. It stays plain text
   everywhere else — in the database, in what n8n sends, in the brief — and
   becomes <strong> only when the email is drawn, so nothing downstream has to
   understand it. A lone pair of asterisks with nothing between them, or a pair
   spanning a line break, is left as typed. */
const WF_BOLD = /\*\*(?!\s)([^*\n]+?)\*\*/g
function renderBoldMarks(text) {
  return String(text ?? '').replace(WF_BOLD, '<strong>$1</strong>')
}

/* The last word on **marks** for the welcome flow and Repeat Booking: run over
   the finished HTML, every email and every bake, so a mark that reached the
   page by any route prints bold, and a lone ** with no partner is dropped.
   Only text between tags and alt/title text is touched, never markup or URLs.
   Weekly emails do not go through this. */
/* A web address written into the copy ("book at https://treetophideaways.com/reservation")
   becomes a link people can click, shown without the https:// (Pooja, 18 December).
   Only text between tags is touched: never markup, an existing link, a style or the title. */
function linkWebAddresses(html) {
  if (!html || !/(https?:\/\/|www\.)/.test(String(html))) return html
  let inLink = 0, skip = 0
  return String(html).split(/(<[^>]+>)/).map(part => {
    if (part.startsWith('<')) {
      if (/^<a[\s>]/i.test(part)) inLink++; else if (/^<\/a>/i.test(part)) inLink = Math.max(0, inLink - 1)
      if (/^<(style|title|script|head)[\s>]/i.test(part)) skip++; else if (/^<\/(style|title|script|head)>/i.test(part)) skip = Math.max(0, skip - 1)
      return part
    }
    if (inLink || skip || !/(https?:\/\/|www\.)/.test(part)) return part
    return part.replace(/\b(?:https?:\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)\]]/g, (u) => {
      const href = /^https?:/i.test(u) ? u : `https://${u}`, shown = u.replace(/^https?:\/\//i, '').replace(/\/$/, '')
      return `<a href="${href}" style="color:inherit;text-decoration:underline;overflow-wrap:anywhere;">${shown}</a>`
    })
  }).join('')
}

function finishBoldMarks(html) {
  if (!html || !String(html).includes('**')) return html
  /* "** word**", saved before the shortcut kept spaces outside the marks, is
     still meant as bold: the closing pair hugging the word decides it. */
  const fixText = (t) => renderBoldMarks(t)
    .replace(/\*\*\s+([^*\n]*?\S)\*\*/g, ' <strong>$1</strong>')
    .replace(/\*\*/g, '')
  return String(html)
    .replace(/>([^<]*\*\*[^<]*)</g, (_, t) => `>${fixText(t)}<`)
    .replace(/\b(alt|title)="([^"]*\*\*[^"]*)"/g, (_, a, v) => `${a}="${v.replace(/\*\*/g, '')}"`)
}

/* A logo turned black or white with a CSS filter looks right here and in GHL's
   editor, but Gmail, Outlook and most other inboxes drop `filter`, so the
   client's own logo arrives instead: a white logo on a white page. Generate
   Images bakes each recoloured logo as a transparent PNG (urls.logos, keyed
   "colour|src"), and the welcome-flow email shows that PNG with no filter. */
const LOGO_FILTERS = { black: 'brightness(0)', white: 'brightness(0) invert(1)' }
const LOGO_FILTER_RE = /filter:\s*brightness\(0\)(\s+invert\(1\))?\s*(?=[;"])/

function filteredLogo(tag) {
  const f   = tag.match(LOGO_FILTER_RE)
  const src = tag.match(/\bsrc="([^"]+)"/)?.[1]
  if (!f || !src) return null
  const color = f[1] ? 'white' : 'black'
  return { color, src, key: `${color}|${src}` }
}

/** Every recoloured logo in the HTML, once each. */
function filteredLogos(html) {
  const found = new Map()
  for (const tag of String(html || '').match(/<img\b[^>]*>/g) || []) {
    const logo = filteredLogo(tag)
    if (logo) found.set(logo.key, logo)
  }
  return [...found.values()]
}

/** Recoloured logos swapped for their baked PNGs, where one exists. */
function swapBakedLogos(html, logos) {
  if (!html || !logos) return html
  return String(html).replace(/<img\b[^>]*>/g, tag => {
    const logo  = filteredLogo(tag)
    const baked = logo && logos[logo.key]
    return baked ? tag.replace(`src="${logo.src}"`, `src="${baked}"`).replace(LOGO_FILTER_RE, 'filter:none') : tag
  })
}

/** The same, over every string in a copy object. URLs are left alone. */
function withBoldMarks(value, key = '') {
  if (typeof value === 'string') return /url$/i.test(key) ? value : renderBoldMarks(value)
  if (Array.isArray(value)) return value.map(v => withBoldMarks(v))
  if (value && typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) out[k] = withBoldMarks(v, k)
    return out
  }
  return value
}

/* How a welcome flow photo sits in its frame.

   It used to be shifted by pixels with translate(). The photo was already
   cropped to the frame, so shifting it always dragged an edge into view and
   left a gap — it could only be moved cleanly after zooming in far enough to
   have something to spare.

   Left and Top now choose which part of the photo shows, through
   object-position. That moves across the photo's own overflow — the width a
   landscape photo has beyond a tall frame, say — and stops at its edges, so
   there is never a gap and no zoom is needed to move it. Zoom is a scale about
   that same point, so it closes in on the part you have chosen.

   The sliders keep their -200..200 range, read as the photo end to end:
   dragging right shows more of its left side, as the old shift did. Live and
   baked read the same percentages, so a crop is identical at any size. */
function wfCrop(x, y, s) {
  const px = Math.min(100, Math.max(0, 50 - (Number(x) || 0) / 4))
  const py = Math.min(100, Math.max(0, 50 - (Number(y) || 0) / 4))
  const sc = Math.max(1, Number(s) || 1)
  return `object-fit:cover;object-position:${px}% ${py}%;transform:scale(${sc});transform-origin:${px}% ${py}%;`
}

/* The words Welcome Email 1 bakes into its pictures: the header's, and each
   stay's name and details. */
const email1Words = (copy) => JSON.stringify([
  copy?.campaignEyebrow || '', copy?.headlineText || '', copy?.heroCtaText || '',
  (Array.isArray(copy?.propertyCards) ? copy.propertyCards.filter(Boolean) : []).slice(0, 5).map(c => [c.name || '', splitStats(c.stats).join('|')]),
])

/* Email 2 bakes its headline and its two button labels. */
const email2Words = (copy) => JSON.stringify([copy?.headlineText || '', copy?.introCtaText || '', copy?.ctaText || ''])
const email9Words = (copy) => JSON.stringify([chatHeadline(copy), copy?.ctaText || ''])
/* Email 7's icons follow the words of its copy, so a change there can change them too. */
const email7Words = (copy) => JSON.stringify([copy?.headlineText || '', copy?.introCtaText || '', copy?.ctaText || '', midweekDay(copy).map(d => d.icon)])
const email4Words = (copy) => JSON.stringify([copy?.headlineText || '', copy?.ctaText || ''])
/* Email 3's icons follow what the guests say. */
const email3Words = (copy) => JSON.stringify([copy?.headlineText || '', copy?.ctaText || '', stillTalk(copy).map(d => d.icon)])
/* Email 5's header carries the guest's first words and who told it, its last photo the closing line, and its icons follow the story. */
const email5Words = (copy) => JSON.stringify([storyHead(copy), storyBrow(copy), storyUnder(copy), toldBy(copy), copy?.closingLine || '', copy?.ctaText || '', stayThings(copy).map(d => d.icon)])
/* Light icons for Email 5: the client's colour on the page's own. */
const stayColours = (accent, pageBg) => ({ disc: pageBg, edge: midTone(accent), line: midTone(accent) })
/* Email 6's hanger carries the headline and the offer; its fobs are counted from the points. */
const email6Words = (copy) => JSON.stringify([copy?.headlineText || '', copy?.sectionSubhead || copy?.subhead || '', copy?.introCtaText || '', copy?.ctaText || '', points(copy).length])
/* Email 8's header carries the eyebrow, the headline, the calendar title and the snapshot captions. */
const email8Words = (copy) => JSON.stringify([copy?.campaignEyebrow || '', copy?.headlineText || '', calendarTitle(copy), captionsOf(copy), copy?.heroCtaText || copy?.introCtaText || '', copy?.ctaText || ''])
/* Email 4's answers about where its map line starts, kept while the page is open (one ask per photo). */
const ROUTE_SPOTS = new Map()
const LOOK_WORDS = { 38: email8Words, 31: email1Words, 32: email2Words, 33: email3Words, 35: email5Words, 36: email6Words, 34: email4Words, 37: email7Words, 39: email9Words }

/* The same for weekly campaign photos (23 Oct 2026). They used to be shifted by
   pixels with translate(), which pulled the photo's edge into the frame and
   showed black; the heroes were clamped instead and could not move at all until
   zoomed. Now Left and Top move across the photo's own overflow from its focal
   point, exactly as wfCrop does, so there is never a gap and the parts beyond
   the frame come into view. Live and baked read the same percentages. */
function weeklyCrop(fp, x, y, s) {
  const [fx = 50, fy = 50] = (String(fp || '').match(/-?[\d.]+/g) || []).map(Number)
  const px = Math.min(100, Math.max(0, fx - (Number(x) || 0) / 4))
  const py = Math.min(100, Math.max(0, fy - (Number(y) || 0) / 4))
  const sc = Math.max(1, Number(s) || 1)
  return `object-position:${px}% ${py}%;transform:scale(${sc});transform-origin:${px}% ${py}%;`
}

function wfButtonText(color) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color || '').trim())
  if (!m) return '#ffffff'
  let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join('')
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16)
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#1a1a1a' : '#ffffff'
}

/* HTML width/height for a logo drawn at height h, so Windows Outlook (which
   ignores CSS sizing on images) shows it at the same size as everyone else. */
function logoSizeAttr(fd, h, maxW) {
  const d = fd?.footerLogoDims
  if (!d?.w || !d?.h) return ''
  const w = Math.min(maxW, Math.round(h * d.w / d.h))
  return ` width="${w}" height="${Math.round(w * d.h / d.w)}"`
}

function buildFooter(client, footerData = null, options = {}) {
  const fd          = footerData || {}
  const bgRaw       = options.bgOverride || fd.bgColor || options.defaultBg  || '#1c1c1c'
  const btnColor    = fd.buttonColor  || options.defaultBtn || '#b07a50'
  const contactInfo   = fd.contactInfo   || ''
  const contactNumber = fd.contactNumber || ''
  const footerText    = fd.footerText    || ''
  const instagram     = fd.instagramUrl  || ''
  const facebook    = fd.facebookUrl  || ''
  const tiktok      = fd.tiktokUrl    || ''
  const website     = fd.websiteUrl   || ''
  const logoUrl     = client?.logoUrl || ''
  const name        = client?.name    || ''
  const logoColorOpt = fd.logoColor   || 'original'

  // Decide text colour based on bg brightness (simple luminance check)
  // If bg is a light hex colour use dark text, otherwise white
  function isLight(hex) {
    const h = hex.replace('#','')
    if (h.length < 6) return false
    const r = parseInt(h.slice(0,2),16)
    const g = parseInt(h.slice(2,4),16)
    const b = parseInt(h.slice(4,6),16)
    return (0.299*r + 0.587*g + 0.114*b) > 160
  }
  const light    = isLight(bgRaw)
  const textCol  = options.textColor || (light ? 'rgba(0,0,0,0.55)'  : 'rgba(255,255,255,0.55)')
  const linkCol  = options.textColor || (light ? 'rgba(0,0,0,0.4)'   : 'rgba(255,255,255,0.35)')
  const divCol   = options.dividerColor || (light ? 'rgba(0,0,0,0.08)'  : 'rgba(255,255,255,0.1)')

  // Social icon URLs (GHL CDN circular icons)
  const CDN = 'https://storage.googleapis.com/preview-production-assets/email/img/hl_default_img/social'
  // Website leads, then the socials. Applies to every template — the footer is
  // shared, and this order is wanted everywhere.
  const socialIcons = [
    { url: website,   icon: `${CDN}/website_circle_grey.png`,   label: 'Website'   },
    { url: instagram, icon: `${CDN}/instagram_circle_grey.png`, label: 'Instagram' },
    { url: facebook,  icon: `${CDN}/facebook_circle_grey.png`,  label: 'Facebook'  },
    { url: tiktok,    icon: `${CDN}/tiktok_circle_grey.png`,    label: 'TikTok'    },
  ].filter(s => s.url)

  const sectionGap     = options.sectionGap     !== undefined ? options.sectionGap     : 28
  /* The welcome-flow footer: Body small 14/20 throughout, and the contact
     email and phone in bold. Opt-in, because this footer is shared with the
     weekly templates, which keep 14/1.25 and no bold. */
  const wfFooter = !!options.wfFooter
  const footerTextSize = options.footerTextSize !== undefined ? options.footerTextSize
    : wfFooter ? 14 : 12
  const sysLh    = wfFooter ? '20px' : '1.25'
  const sysName  = wfFooter ? 'font-size:16px;line-height:24px;' : 'font-size:16px;'
  const contactW = wfFooter ? 'font-weight:700;' : ''

  const socialHtml = socialIcons.length ? `
    <div style="margin:0 0 ${sectionGap || 20}px;text-align:center;font-size:0">
      ${socialIcons.map(s =>
        `<a href="${s.url}" target="_blank" rel="noopener" style="display:inline-block;line-height:0;margin:0 7px">
           <img class="w5-footer-icon" src="${s.icon}" alt="${s.label}" width="36" height="36" style="display:block;width:36px;height:36px;border-radius:50%"/>
         </a>`
      ).join('')}
    </div>` : ''

  /* Welcome-flow footers (options.wfLogoColor) use the colour picked, as the
     hero logo does, and drop the logo's background while recoloured: a CSS
     filter recolours the whole box, so brightness(0) over that background
     turned the logo into a solid dark block. Other templates keep the old
     behaviour unchanged. */
  /* The colour picked is the colour used, in every template. (Weekly footers
     used to pick black or white from the page background themselves, so the
     White and Black buttons did nothing on a light footer.) */
  /* 'brand' (weekly AI emails, Pooja 18 December 2026): the logo in the client's own
     button colour, which reads on a light page and a dark one. An SVG filter paints it;
     in the inbox the baked picture stands in, as for the other colours. */
  const brandTint = /^#[0-9a-f]{6}$/i.test(fd.buttonColor || '') ? fd.buttonColor : /^#[0-9a-f]{6}$/i.test(fd.secondaryColor || '') ? fd.secondaryColor : '#555555'
  const footerLogoFilter = logoColorOpt === 'original' ? 'none'
    : logoColorOpt === 'white' ? 'brightness(0) invert(1)'
    : logoColorOpt === 'brand' ? 'url(#hgm-brand-tint)'
    : 'brightness(0)'
  const brandTintDefs = logoColorOpt === 'brand' ? `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="hgm-brand-tint" color-interpolation-filters="sRGB"><feFlood flood-color="${brandTint}"/><feComposite in2="SourceAlpha" operator="in"/></filter></svg>` : ''
  /* Logo box (Adjust Design, off by default): a white panel behind the logo for
     the clients whose logo needs one. It sits on a wrapper, not on the image,
     so recolouring the logo never darkens the box (the old page-coloured box
     on the image itself turned into a solid black square). */
  const logoBox = fd.footerLogoBox
    ? `<span style="display:inline-block;background-color:#ffffff;padding:10px 16px;border-radius:6px;line-height:0;">`
    : ''
  /* HTML width/height as well as CSS: Outlook on Windows ignores CSS sizing on
     images and showed the logo at the file's full size. Browsers keep using the
     CSS (height set, width auto), so nothing changes elsewhere. */
  /* A very wide wordmark (Ponderosa: 12:1) at the chosen height would be wider
     than the 600px column and stretch the whole email, so the height drops
     until the logo fits inside the footer's padding. */
  const FOOTER_LOGO_MAX_W = 520
  /* A client's own artwork for this button (footerLogoAlts) is drawn as it is:
     its own proportions, no recolouring, and not faded. */
  const altLogo        = fd.footerLogoAlt || null
  const footerLogoDims = altLogo || fd.footerLogoDims
  const footerLogoRatio = footerLogoDims?.w && footerLogoDims?.h ? footerLogoDims.w / footerLogoDims.h : 0
  const footerLogoH    = footerLogoRatio
    ? Math.min(fd.footerLogoSize || 56, Math.floor(FOOTER_LOGO_MAX_W / footerLogoRatio))
    : (fd.footerLogoSize || 56)
  const edgePad = options.logoEdge?.url ? footerLogoH * FOOT_LOGO_PAD / FOOT_LOGO_H : 0     // the edged picture has room around the logo
  const footerLogoShowH = edgePad ? Math.round(footerLogoH + 2 * edgePad) : footerLogoH
  const footerLogoAttr = footerLogoRatio
    ? ` width="${Math.round(footerLogoH * footerLogoRatio + 2 * edgePad)}" height="${footerLogoShowH}"`
    : ''
  /* A baked PNG replaces the filter: Gmail and Outlook drop CSS filters, so a
     recoloured logo only reaches them as an image. */
  /* options.logoEdge (Welcome Email 1): the logo with a fine edge in the page's
     colour, so dark mode can't hide it. edgedUrl is that logo as a picture. */
  const edged            = options.logoEdge
  const footerLogoSrc    = edged?.url ? edged.url : (logoColorOpt !== 'original' && fd.footerLogoBakedUrl) ? fd.footerLogoBakedUrl : (altLogo?.src || logoUrl)
  const footerLogoCss    = edged?.url ? 'none' : `${footerLogoSrc === logoUrl ? footerLogoFilter : 'none'}${edged ? ` ${edged.css}` : ''}`.replace(/^none (?=drop)/, '')
  const logoHtml = logoUrl
    ? `<div style="margin:0 0 20px;text-align:center">${brandTintDefs}${logoBox}<img class="w5-footer-logo" src="${footerLogoSrc}" alt="${name}"${footerLogoAttr} style="height:${footerLogoShowH}px;width:auto;max-width:100%;object-fit:contain;display:inline-block;${edged && !edged.url ? `margin:${Math.round(footerLogoH * FOOT_LOGO_PAD / FOOT_LOGO_H)}px;` : ''}filter:${footerLogoCss};opacity:${fd.footerLogoBox ? 1 : .8};"/>${logoBox ? '</span>' : ''}</div>`
    : `<div style="margin:0 0 20px;${sysName}font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${textCol};font-family:Arial,sans-serif">${name}</div>`

  const contactParts = [
    contactInfo   ? `<a href="mailto:${contactInfo}" style="color:${textCol};text-decoration:underline;white-space:nowrap;${contactW}">${contactInfo}</a>` : '',
    contactNumber ? `<a href="tel:${contactNumber.replace(/\s/g,'')}" style="color:${textCol};text-decoration:underline;white-space:nowrap;${contactW}">${contactNumber}</a>` : '',
  ].filter(Boolean)
  const contactHtml = contactParts.length
    ? `<div style="font-size:14px;color:${textCol};font-family:Arial,sans-serif;margin-bottom:${sectionGap || 16}px;line-height:${sysLh};text-align:center">${contactParts.join(`&nbsp;·&nbsp;<wbr> `)}</div>`
    : ''

  /* An optional line inside the footer, above the footer paragraph — a
     template passes its code reminder here when it belongs with the footer
     rather than above it. Body small, centred, in the footer's own text colour. */
  /* The workflow writes the booking link as markdown: [www.site.com](https://…).
     In the email that has to be a real link, in the footer's own colour. */
  const leadLineText = String(options.leadLine || '').replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, label, url) => `<a href="${url}" style="color:${textCol};text-decoration:underline;">${label}</a>`,
  )
  const leadLineHtml = options.leadLine
    ? `<div style="font-size:14px;line-height:20px;font-weight:700;color:${textCol};font-family:Arial,sans-serif;margin-bottom:${sectionGap || 16}px;text-align:center">${leadLineText}</div>`
    : ''
  const footerTextHtml = footerText
    ? `<div class="mobile-footer" style="font-size:${footerTextSize}px;color:${options.paraColor || '#878787'};font-family:Arial,sans-serif;margin-bottom:${sectionGap || 20}px;line-height:${sysLh};text-align:left">${footerText}</div>`
    : ''

  const wrapClasses = [options.gmailClass, options.compactMobile ? 'footer-compact' : '']
    .filter(Boolean).join(' ')
  const divClass = wrapClasses ? ` class="${wrapClasses}"` : ''
  return `
  <!-- Footer -->
  <div${divClass} style="background:${bgRaw};padding:44px ${options.sidePad || 48}px 36px;text-align:left;border-top:1px solid ${divCol}">
    ${logoHtml}
    ${socialHtml}
    ${contactHtml}
    ${leadLineHtml}
    ${footerTextHtml}
    <div style="font-size:14px;color:${linkCol};font-family:Arial,sans-serif;line-height:${sysLh};margin-top:8px;text-align:center">
      <a href="{{email.view_in_browser_url}}" style="color:${linkCol};text-decoration:underline">View in browser</a>
      &nbsp;·&nbsp;
      <a href="{{email.unsubscribe_link}}" style="color:${linkCol};text-decoration:underline">Unsubscribe</a>
    </div>
  </div>`
}

/* ══════════════════════════════════════════════════════════════════════════
   SHARED MOBILE CSS — FOR FUTURE TEMPLATES ONLY
   Do not apply to existing templates (Week 2–8). They have their own inline CSS.
   To change: update TEMPLATE_SPEC.md first, then update the values below.
   Usage in a new template: <style>*{...} ${SHARED_MOBILE_CSS}</style>
   ══════════════════════════════════════════════════════════════════════════ */
const SHARED_MOBILE_CSS = `
  @media only screen and (max-width:600px){
    .w2-section    { padding-left:35px!important; padding-right:35px!important; }
    .w2-btn-img    { width:300px!important; max-width:300px!important; }
    .w2-b2         { padding-left:35px!important; padding-right:35px!important; }
    .w2-b2-inner   { padding-left:0!important;   padding-right:0!important;   }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
    .footer-compact { padding-left:20px!important; padding-right:20px!important; }
  }
`

function buildTemplateWeek2v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38, textTop=32, textLeft=24,
  logoColor='original', logoTop=24, logoRight=200, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4     = images?.[4]?.url || ''
  const img5     = images?.[5]?.url || ''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:${logoSize * 6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};margin-bottom:10px;">${client?.name||''}</div>`

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .w2-section    { padding-left:35px!important; padding-right:35px!important; }
    .w2-btn-img    { width:300px!important; max-width:300px!important; }
    .w2-b2         { padding-left:35px!important; padding-right:35px!important; }
    .w2-b2-inner   { padding-left:0!important;   padding-right:0!important;   }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- LOGO HEADER: only in CSS preview; generated PNG already includes the logo -->
  ${!isHeroGenerated ? `<div style="padding:${logoTop}px 32px 18px;text-align:center;background-color:${pageBg};">${logoOverlay}</div>` : ''}

  <!-- HERO: transparent PNG or CSS preview -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : `<div style="line-height:0;font-size:0;padding:0 36px;background-color:${pageBg};">
    <div style="position:relative;width:528px;height:680px;border-radius:999px 999px 0 0;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:528px;height:680px;object-fit:cover;display:block;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}"/>`
        : `<div style="width:528px;height:680px;background:#f0c8b8;text-align:center;color:${accent};font-size:12px;font-family:Arial,sans-serif;line-height:680px;">Hero image</div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 50%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;height:100%;border-collapse:collapse;">
          <tr><td valign="bottom" align="center" style="vertical-align:bottom;text-align:center;padding:0 ${textLeft}px ${textTop}px;">
            <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.12;text-shadow:0 2px 10px rgba(0,0,0,.3);display:inline-block;max-width:360px;">${copy.headlineText||''}</div>
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- SUBHEAD -->
  ${copy.subhead ? `<div class="w2-section" style="padding:28px 48px ${copy.ctaText ? '4px' : '28px'};text-align:center;background-color:${pageBg};"><div class="mobile-subhead" style="font-family:Georgia,serif;font-size:20px;font-weight:400;font-style:italic;color:${mutedTextCol};line-height:1.5;">${copy.subhead}</div></div>` : ''}

  <!-- CTA -->
  ${copy.ctaText ? `<div class="w2-section" style="padding:24px 48px 28px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <!-- LONG IMAGE (img1): transparent PNG above body text -->
  ${isHeroGenerated && img4
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img4}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : img1 ? `<div style="line-height:0;font-size:0;padding:0 36px 16px;background-color:${pageBg};"><div style="overflow:hidden;border-radius:8px;height:360px;"><img src="${img1}" alt="" style="width:100%;height:360px;object-fit:cover;display:block;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/></div></div>` : ''}

  <!-- BODY BLOCK -->
  ${copy.bodyText ? `<div class="w2-section" style="padding:24px 48px 32px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- STRIP IMAGES (img2+img3): transparent PNG after body text -->
  ${isHeroGenerated && img5
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img5}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : img2 ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:${pageBg};">
      <tr><td style="padding:0 36px 24px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;line-height:0;font-size:0;">
          <tr>
            <td width="49%" style="padding-right:4px;vertical-align:top;"><div style="overflow:hidden;border-radius:6px;height:220px;"><img src="${img2}" alt="" width="100%" style="width:100%;height:220px;object-fit:cover;display:block;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/></div></td>
            ${img3 ? `<td width="49%" style="padding-left:4px;vertical-align:top;"><div style="overflow:hidden;border-radius:6px;height:220px;"><img src="${img3}" alt="" width="100%" style="width:100%;height:220px;object-fit:cover;display:block;${weeklyCrop(focalPos(img3Obj), img3X, img3Y, img3Scale)}"/></div></td>` : ''}
          </tr>
        </table>
      </td></tr>
    </table>` : ''}

  <!-- BODY BLOCK 2: title + body2 + closing + CTA -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2 || copy.closingLine) ? `
  <div class="w2-b2" style="background-color:${pageBg};padding:8px 36px 0;">
    <div class="w2-b2-inner" style="background-color:${pageBg};border-radius:10px;padding:16px 20px;">
      ${copy.bodyBlock2Title ? `<div class="mobile-b2title" style="font-size:22px;font-weight:700;font-family:Arial,sans-serif;letter-spacing:0;text-transform:uppercase;color:${secondary};margin-bottom:6px;text-align:left;">${copy.bodyBlock2Title}</div>` : ''}
      ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${b2body}</div>` : ''}
      ${copy.closingLine ? `<div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;margin-bottom:24px;font-family:Georgia,serif;">${copy.closingLine}</div>` : ''}
    </div>
    ${copy.ctaText ? `<div style="padding:16px 0 36px;text-align:center;">${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
    }</div>` : ''}
  </div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   WEEK 6 v2 — duplicate of Week 2
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek6v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38, textTop=32, textLeft=24,
  logoColor='original', logoTop=24, logoRight=200, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4     = images?.[4]?.url || ''
  const img5     = images?.[5]?.url || ''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:${logoSize * 6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};margin-bottom:10px;">${client?.name||''}</div>`

  const hw = (copy.headlineText || '').trim().split(/\s+/).filter(Boolean)
  const hwBody = hw.length > 1 ? hw.slice(0, -1).join(' ') : hw[0] || ''
  const hwLast = hw.length > 1 ? hw[hw.length - 1] : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .w6v2-section  { padding-left:35px!important; padding-right:35px!important; }
    .w6v2-btn-img  { width:300px!important; max-width:300px!important; }
    .w6v2-b2       { padding-left:35px!important; padding-right:35px!important; }
    .w6v2-b2-inner { padding-left:0!important;   padding-right:0!important;   }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- LOGO HEADER: only in CSS preview; generated PNG already includes the logo -->
  ${!isHeroGenerated ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:${pageBg};"><tr>
    <td style="padding:${logoTop}px 0 ${logoTop}px 24px;vertical-align:middle;">${logoOverlay}</td>
    <td style="text-align:right;vertical-align:middle;padding-right:40px;">${copy.ctaText ? `<a href="${copy.ctaUrl||'#'}" style="font-family:Arial,sans-serif;font-size:13px;font-weight:600;color:${lightBg ? '#1a1a1a' : '#ffffff'};text-decoration:underline;letter-spacing:.01em;">${copy.ctaText} ›</a>` : ''}</td>
  </tr></table>` : ''}

  <!-- HERO: transparent PNG or CSS preview -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div style="position:relative;width:600px;height:740px;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:-30px;left:-30px;width:660px;height:800px;object-fit:cover;object-position:calc(50% + ${heroX}px) calc(50% + ${heroY}px);filter:blur(36px) saturate(1.4) brightness(0.82);transform:scale(${Math.max(1.12, heroScale)});display:block;"/>`
        : `<div style="position:absolute;inset:0;background:linear-gradient(160deg,#7ab5d8,#6ba87a);"></div>`}
      <div style="position:absolute;left:28px;top:22px;right:28px;">
        <div style="position:relative;width:544px;height:480px;overflow:hidden;border-radius:20px;box-shadow:0 6px 40px rgba(0,0,0,0.3);border:2px solid rgba(255,255,255,0.55);">
          ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:544px;height:480px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;height:72%;background:linear-gradient(to bottom,rgba(0,0,0,0.52) 0%,rgba(0,0,0,0.16) 65%,rgba(0,0,0,0) 100%);"></div>
          <div style="position:absolute;top:0;left:0;right:0;padding:${textTop}px ${textLeft}px 0;line-height:normal;font-size:initial;text-align:center;">
            <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.08;text-shadow:0 2px 16px rgba(0,0,0,.3);">${hwBody}${hwLast ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;font-size:${Math.round(textSize*1.17)}px;">${hwLast}</span>` : ''}</div>
          </div>
        </div>
      </div>
      ${copy.subhead ? `<div style="position:absolute;top:548px;left:44px;right:44px;text-align:center;line-height:normal;font-size:initial;"><p style="font-family:'Lora',serif;font-size:17px;font-style:italic;line-height:1.6;color:#fff;margin:0;text-shadow:0 1px 8px rgba(0,0,0,.25);">${copy.subhead}</p></div>` : ''}
      ${copy.ctaText ? `<div style="position:absolute;top:610px;left:0;right:0;text-align:center;line-height:normal;font-size:initial;"><table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;display:inline-table;"><tr><td style="background:rgba(255,255,255,0.15);border:2px solid rgba(255,255,255,0.85);border-radius:100px;"><a href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:14px 44px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#fff;text-decoration:none;letter-spacing:.03em;white-space:nowrap;">${copy.ctaText}</a></td></tr></table><div style="margin-top:10px;line-height:0;font-size:0;text-align:center;"><div style="display:inline-block;width:1px;height:28px;background:rgba(255,255,255,0.65);vertical-align:top;"></div><div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:6px solid rgba(255,255,255,0.65);margin:0 auto;"></div></div></div>` : ''}
    </div>
  </div>`}

  <!-- BODY BLOCK -->
  ${copy.bodyText ? `<div class="w6v2-section" style="padding:24px 48px 16px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.6;color:${mutedTextCol};font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- DIVIDER + BODY BLOCK 2 TITLE -->
  ${copy.bodyBlock2Title ? `<div style="padding:8px 48px 0;background-color:${pageBg};"><div style="height:1px;background:${dividerCol};font-size:0;line-height:0;"></div></div><div class="w6v2-section" style="padding:20px 48px 12px;background-color:${pageBg};"><div class="mobile-b2title" style="font-size:22px;font-weight:700;font-family:'Lora',Georgia,serif;letter-spacing:0;color:${secondary};text-align:center;">${copy.bodyBlock2Title}</div></div>` : ''}

  <!-- IMAGE GRID (img1+img2 side-by-side + img3 full-width) -->
  ${(img1 || img2 || img3)
    ? isHeroGenerated && img4
      ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img4}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
      : `<div style="padding:0 20px 24px;background-color:${pageBg};">
        ${(img1 || img2) ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
            <td style="width:50%;padding-right:6px;vertical-align:top;line-height:0;font-size:0;">${img1 ? `<div style="overflow:hidden;border-radius:12px;height:240px;"><img src="${img1}" alt="" style="width:100%;height:240px;object-fit:cover;display:block;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/></div>` : `<div style="width:100%;height:240px;background:#e0e4ea;border-radius:12px;"></div>`}</td>
            <td style="width:50%;padding-left:6px;vertical-align:top;line-height:0;font-size:0;">${img2 ? `<div style="overflow:hidden;border-radius:12px;height:240px;"><img src="${img2}" alt="" style="width:100%;height:240px;object-fit:cover;display:block;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/></div>` : `<div style="width:100%;height:240px;background:#e0e4ea;border-radius:12px;"></div>`}</td>
          </tr></table>` : ''}
        ${img3 ? `<div style="padding-top:12px;line-height:0;font-size:0;"><div style="overflow:hidden;border-radius:12px;height:300px;"><img src="${img3}" alt="" style="width:100%;height:300px;object-fit:cover;display:block;${weeklyCrop(focalPos(img3Obj), img3X, img3Y, img3Scale)}"/></div></div>` : ''}
      </div>`
    : ''}

  <!-- BODY BLOCK 2 TEXT -->
  ${copy.bodyBlock2 ? `<div class="w6v2-section" style="padding:16px 48px 0;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.6;color:${mutedTextCol};font-family:Arial,sans-serif;">${b2body}</div></div>` : ''}

  <!-- CLOSING LINE -->
  ${copy.closingLine ? `<div class="w6v2-section" style="padding:16px 48px 0;background-color:${pageBg};"><div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;font-family:Georgia,serif;">${copy.closingLine}</div></div>` : ''}

  <!-- CTA -->
  ${copy.ctaText ? `<div style="padding:28px 0 36px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w6v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}

function buildTemplateWeek4v2b({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38, textTop=32, textLeft=24,
  logoColor='original', logoTop=24, logoRight=200, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4     = images?.[4]?.url || ''
  const img5     = images?.[5]?.url || ''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:${logoSize * 6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};margin-bottom:10px;">${client?.name||''}</div>`

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .w6v2-section  { padding-left:35px!important; padding-right:35px!important; }
    .w6v2-btn-img  { width:300px!important; max-width:300px!important; }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: transparent PNG or CSS inset-card preview -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : `<div style="padding:20px 20px 0;line-height:0;font-size:0;background-color:${pageBg};">
    <div style="position:relative;width:560px;height:720px;overflow:hidden;border-radius:16px;background:#1a1a1a;">
      ${heroImg ? `<img src="${heroImg}" style="position:absolute;top:0;left:0;width:560px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:560px;height:720px;background:#2a2a2a;"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.38) 45%,rgba(0,0,0,0.05) 75%,rgba(0,0,0,0) 100%);line-height:normal;font-size:initial;">
        <div style="text-align:center;padding-top:${logoTop}px;">${logoOverlay}</div>
        <div style="text-align:center;padding:${textTop}px ${textLeft}px 0;">
          <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;line-height:1.12;color:#fff;">${copy.headlineText||''}</div>
        </div>
      </div>
    </div>
  </div>`}

  <!-- SUBHEAD + CTA (below hero) -->
  ${(copy.subhead || copy.ctaText) ? `<div style="padding:40px 48px 32px;text-align:center;background-color:${pageBg};">
    ${copy.subhead ? `<div class="mobile-subhead" style="font-family:Georgia,serif;font-size:19px;font-style:italic;line-height:1.7;color:${mutedTextCol};margin-bottom:28px;">${copy.subhead}</div>` : ''}
    ${copy.ctaText ? btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w6v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:18px 52px;font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.02em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
    : ''}
  </div>` : ''}

  <!-- DIVIDER -->
  <div style="padding:0 48px;background-color:${pageBg};"><div style="height:1px;background:${dividerCol};font-size:0;line-height:0;"></div></div>

  <!-- STACKED PHOTO (Week 4 single-card style: ghost + main) -->
  ${img1
    ? isHeroGenerated && img5
      ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${img5}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
      : `<div style="padding:0 72px 0;background-color:${pageBg};">
          <a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;height:508px;">
            <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;transform:rotate(5deg);transform-origin:center;overflow:hidden;background:#e0dbd3;">
              <img src="${img1}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;object-position:${focalPos(img1Obj)};opacity:0.45;display:block;"/>
            </div>
            <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;overflow:hidden;z-index:1;">
              <img src="${img1}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/>
            </div>
          </div></a>
        </div>`
    : ''}

  <!-- BODY BLOCK -->
  ${copy.bodyText ? `<div class="w6v2-section" style="padding:24px 48px 16px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.6;color:${mutedTextCol};font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- DIVIDER + BODY BLOCK 2 TITLE -->
  ${copy.bodyBlock2Title ? `<div style="padding:8px 48px 0;background-color:${pageBg};"><div style="height:1px;background:${dividerCol};font-size:0;line-height:0;"></div></div><div class="w6v2-section" style="padding:20px 48px 12px;background-color:${pageBg};"><div class="mobile-b2title" style="font-size:22px;font-weight:700;font-family:'Lora',Georgia,serif;letter-spacing:0;color:${secondary};text-align:center;">${copy.bodyBlock2Title}</div></div>` : ''}

  <!-- IMG2 STACKED CARD (ghost+main, Week 4 style) -->
  ${img2
    ? isHeroGenerated && img4
      ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${img4}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
      : `<div style="padding:20px 72px 0;background-color:${pageBg};">
          <a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;height:508px;">
            <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;transform:rotate(5deg);transform-origin:center;overflow:hidden;background:#e0dbd3;">
              <img src="${img2}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;object-position:${focalPos(img2Obj)};opacity:0.45;display:block;"/>
            </div>
            <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;overflow:hidden;z-index:1;">
              <img src="${img2}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/>
            </div>
          </div></a>
        </div>`
    : ''}

  <!-- BODY BLOCK 2 TEXT -->
  ${copy.bodyBlock2 ? `<div class="w6v2-section" style="padding:16px 48px 0;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.6;color:${mutedTextCol};font-family:Arial,sans-serif;">${b2body}</div></div>` : ''}

  <!-- CLOSING LINE (above bottom CTA) -->
  ${copy.closingLine ? `<div class="w6v2-section" style="padding:28px 48px 0;text-align:center;background-color:${pageBg};"><div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;font-family:Georgia,serif;">${copy.closingLine}</div></div>` : ''}

  <!-- BOTTOM CTA (button PNG or inline) -->
  ${copy.ctaText ? `<div style="padding:28px 0 36px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w6v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}


/* ══════════════════════════════════════════════════════════════════════════
   WEEK 3 v2 — duplicate of Week 3
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek3v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=40, textTop=14, textLeft=52,
  logoColor='white', logoTop=40, logoRight=36, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4Obj  = images?.[4]; const img4    = img4Obj?.url||''
  const img5Obj  = images?.[5]; const img5    = img5Obj?.url||''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg     = footerData?.bgColor || '#f5f4f2'
  const cardBg     = '#fffffe'
  const accentClr  = footerData?.buttonColor || '#1a1a1a'
  const secondaryClr = footerData?.secondaryColor || accentClr
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 245
  const _g = _rgb ? parseInt(_rgb[2],16) : 244
  const _b = _rgb ? parseInt(_rgb[3],16) : 242
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959'  : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0'  : '#444444'
  const pageBgRgba0  = `rgba(${_r},${_g},${_b},0)`

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="height:${logoSize}px;width:auto;max-width:${logoSize * 5}px;object-fit:contain;object-position:center;display:inline-block;filter:${logoFilter};"/>`
    : `<span style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#fff;">${client?.name||''}</span>`

  const card2Src = img2 || img1
  const card2Obj = img2 ? img2Obj : img1Obj

  const stackedSection = isHeroGenerated && img4
    ? `<tr><td style="padding:32px 0 8pt;text-align:center;background-color:${pageBg};line-height:0;font-size:0;">
        <a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img4}" alt="" width="600" style="width:600px;max-width:100%;display:inline-block;border:0;"/></a>
      </td></tr>`
    : img1
      ? `<tr><td style="padding:32px 0 8px;text-align:center;background-color:${pageBg};line-height:0;font-size:0;">
          <div style="position:relative;width:600px;height:420px;background-color:${pageBg};">
            <div style="position:absolute;left:28px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(-3deg);transform-origin:center center;box-shadow:4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:1;">
              <img src="${img1}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/>
            </div>
            <div style="position:absolute;left:296px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(3deg);transform-origin:center center;box-shadow:-4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:2;">
              <img src="${card2Src}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;${weeklyCrop(focalPos(card2Obj), img2X, img2Y, img2Scale)}"/>
            </div>
          </div>
        </td></tr>`
      : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&display=swap"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
    .w3-btn-img    { width:300px!important; max-width:300px!important; }
    .w3-cta-wrap   { padding-left:20px!important; padding-right:20px!important; }
  }
</style></head><body class="body" style="margin:0;padding:32px 0 48px;">

<table width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">

    <!-- ── HERO ── -->
    ${isHeroGenerated
      ? `<tr><td style="line-height:0;font-size:0;padding:0;border-radius:20px 20px 0 0;overflow:hidden;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border-radius:20px 20px 0 0;border:0;"/></a></td></tr>`
      : `<tr><td style="position:relative;line-height:0;font-size:0;padding:0;height:600px;overflow:hidden;background:#1a1a1a;border-radius:20px 20px 0 0;">
          ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:600px;height:600px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;border-radius:20px 20px 0 0;"/>` : `<div style="width:100%;height:600px;background:#2a2a2a;border-radius:20px 20px 0 0;"></div>`}
          <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.7) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0) 62%);border-radius:20px 20px 0 0;">
            <div style="text-align:center;padding:${logoTop}px 48px 0;">${logoHtml}</div>
            <div style="text-align:center;padding:${textTop}px ${textLeft}px 0;">
              <div style="font-family:'Playfair Display',Georgia,serif;font-size:${textSize}px;font-weight:600;line-height:1.12;color:#fff;text-shadow:0 2px 20px rgba(0,0,0,0.4);">${copy.headlineText||''}</div>
            </div>
          </div>
          <div style="position:absolute;bottom:0;left:0;right:0;height:200px;background:linear-gradient(to bottom,${pageBgRgba0} 0%,rgba(${_r},${_g},${_b},0.5) 60%,${pageBg} 100%);pointer-events:none;"></div>
        </td></tr>`}

    <!-- ── SUBHEAD + CTA ── -->
    <tr><td class="w3-cta-wrap" style="padding:${isHeroGenerated ? '40px' : '32px'} 52px 36px;text-align:center;background-color:${pageBg};">
      ${copy.subhead ? `<div class="mobile-subhead" style="font-family:Georgia,serif;font-size:18px;font-style:italic;color:${mutedTextCol};line-height:1.6;margin-bottom:24px;max-width:460px;margin-left:auto;margin-right:auto;">${copy.subhead}</div>` : ''}
      ${(copy.ctaText && btnImgUrl)
        ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w3-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
        : copy.ctaText ? `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background-color:${accentClr};border-radius:100px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:16px 40px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#fff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;letter-spacing:.04em;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>` : ''}
    </td></tr>

    <!-- ── DIVIDER ── -->
    <tr><td style="padding:0 48px;background-color:${pageBg};">
      <div style="height:1px;width:100%;background:${dividerCol};font-size:0;line-height:0;"></div>
    </td></tr>

    <!-- ── IMAGE ── -->
    ${stackedSection}

    <!-- ── BODY TEXT ── -->
    <tr><td style="padding:36px 52px 24px;background-color:${pageBg};text-align:left;">
      ${copy.bodyText ? `<div class="mobile-body" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.9;color:${mutedTextCol};">${body}</div>` : ''}
    </td></tr>

    <!-- ── DIVIDER 2 ── -->
    <tr><td style="padding:0 48px;background-color:${pageBg};">
      <div style="height:1px;width:100%;background:${dividerCol};font-size:0;line-height:0;"></div>
    </td></tr>

    <!-- ── BODY BLOCK 2 TITLE + IMAGE + TEXT ── -->
    ${copy.bodyBlock2Title ? `
    <tr><td style="padding:36px 52px 0;background-color:${pageBg};text-align:center;">
      <div style="font-family:Arial,sans-serif;font-size:16px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${secondaryClr};margin-bottom:0;">${copy.bodyBlock2Title}</div>
    </td></tr>` : ''}

    ${isHeroGenerated && img5
      ? `<tr><td style="padding:0;line-height:0;font-size:0;text-align:center;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img5}" alt="" width="600" style="display:block;width:600px;max-width:100%;border:0;"/></a></td></tr>`
      : (img3 || img1) ? `
    <tr><td style="padding:20px 40px 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;">
      <div style="display:inline-block;width:100%;max-width:520px;height:320px;border-radius:14px;overflow:hidden;">
        <img src="${img3 || img1}" alt="" width="520" style="width:100%;height:320px;object-fit:cover;display:block;${weeklyCrop(focalPos(img3 ? img3Obj : img1Obj), img3X, img3Y, img3Scale)}"/>
      </div>
    </td></tr>` : ''}

    ${(copy.bodyBlock2 || copy.closingLine) ? `
    <tr><td style="padding:28px 52px 0;background-color:${pageBg};text-align:left;">
      ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.9;color:${mutedTextCol};margin-bottom:18px;">${b2body}</div>` : ''}
      ${copy.closingLine ? `<div class="mobile-closing" style="font-family:Georgia,serif;font-size:17px;font-style:italic;color:${mutedTextCol};margin-bottom:28px;">${copy.closingLine}</div>` : ''}
    </td></tr>` : ''}

    <!-- ── REPEAT CTA ── -->
    ${copy.ctaText ? `
    <tr><td class="w3-cta-wrap" style="padding:8px 52px 44px;text-align:center;background-color:${pageBg};">
      ${(copy.ctaText && btnImgUrl)
        ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w3-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
        : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background-color:${accentClr};border-radius:100px;"><a href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:16px 40px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#fff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;letter-spacing:.04em;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`}
    </td></tr>` : ''}

    <tr><td style="padding:0;line-height:0;font-size:0;background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</td></tr>
  </table>

</body></html>`
}

/* ─────────────────────────── Week 5 v2 (sizing corrections) ────────────── */
function buildTemplateWeek5v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=52, textTop=32, textLeft=36,
  logoColor='white', logoTop=28, logoRight=36, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null,
}) {
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  const img1Obj = images?.[1]; const img1    = img1Obj?.url || ''
  const img2Obj = images?.[2]; const img2    = img2Obj?.url || ''
  const img3Obj = images?.[3]; const img3    = img3Obj?.url || ''
  const img4Obj = images?.[4]; const img4    = img4Obj?.url || ''
  const body    = (copy.bodyText  || '').replace(/\n/g, '<br>')
  const b2body  = (copy.bodyBlock2|| '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''
  const name    = client?.name    || ''
  const accent    = footerData?.buttonColor || '#1a1a1a'
  const secondary = footerData?.secondaryColor || accent
  const pageBg    = footerData?.bgColor || '#f5f4f2'
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 245
  const _g = _rgb ? parseInt(_rgb[2],16) : 244
  const _b = _rgb ? parseInt(_rgb[3],16) : 242
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoHtml = logoUrl
    ? `<img src="${logoUrl}" alt="${name}" style="height:${logoSize}px;width:auto;max-width:160px;object-fit:contain;object-position:center;display:inline-block;filter:${logoFilter};"/>`
    : `<span style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#fff;">${name}</span>`

  const hw5 = (copy.headlineText || '').trim().split(/\s+/).filter(Boolean)
  const hw5First = hw5.length >= 2 ? hw5[0] : ''
  const hw5Last  = hw5.length >= 3 ? hw5[hw5.length - 1] : ''
  const hw5Main  = hw5.length >= 3 ? hw5.slice(1, -1).join(' ') : hw5.length === 2 ? hw5[1] : hw5[0] || ''

  const gridImgs = [
    { obj: img1Obj, url: img1 },
    { obj: img2Obj, url: img2 },
    { obj: img3Obj, url: img3 },
    { obj: img4Obj, url: img4 || img1 },
  ]
  const hasGrid = img1 || img2

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .mobile-body    { font-size:24px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:24px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:24px!important; line-height:1.25!important; }
    .mobile-closing { font-size:24px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:24px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:17px!important; line-height:1.4!important; }
    .w5-btn-img    { width:400px!important; max-width:400px!important; }
    .w5-grid-col   { width:49%!important; }
    .w5-grid-gap   { width:2%!important; }
    .w5-outer      { width:100%!important; max-width:600px!important; }
    .w5-footer-logo { height:47px!important; }
    .w5-footer-icon { width:43px!important; height:43px!important; }
  }
</style></head>
<body class="body" style="margin:0;padding:32px 0 48px;">

<table width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${pageBg}" class="w5-outer" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">

    <!-- ── HERO ── -->
    ${isHeroGenerated
      ? `<tr><td style="padding:20px 0 0;background-color:${pageBg};line-height:0;font-size:0;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="display:block;width:600px;border:0;"/></a></td></tr>`
      : `<tr><td style="padding:20px 20px 0;background-color:${pageBg};line-height:0;font-size:0;">
      <div style="position:relative;width:560px;height:680px;overflow:hidden;border-radius:16px;background:#1a1a1a;">
        ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:560px;height:680px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:560px;height:680px;background:#2a2a2a;"></div>`}
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
          <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
          <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${textTop}%;">
            ${hw5First ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize*0.8)}px;font-style:italic;font-weight:400;color:#fff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.3);margin-bottom:2px;">${hw5First}</div>` : ''}
            <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#fff;line-height:1.0;text-shadow:0 2px 20px rgba(0,0,0,.25);">${hw5Main}${hw5Last ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:none;font-size:${Math.round(textSize*0.9)}px;">${hw5Last}</span>` : ''}</div>
          </div>
        </div>
      </div>
    </td></tr>`}

    <!-- ── Subhead ── -->
    ${copy.subhead ? `
    <tr><td style="padding:32px 52px 8px;text-align:center;background-color:${pageBg};">
      <p class="mobile-subhead" style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-style:italic;line-height:1.5;color:${mutedTextCol};margin:0;">${copy.subhead}</p>
    </td></tr>` : ''}

    <!-- ── CTA ── -->
    ${copy.ctaText ? `
    <tr><td style="padding:20px 52px 8px;text-align:center;background-color:${pageBg};">
      ${btnImgUrl
        ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w5-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
        : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`}
    </td></tr>` : ''}

    <!-- ── Body text ── -->
    ${copy.bodyText ? `
    <tr><td style="padding:32px 52px 24px;text-align:left;background-color:${pageBg};">
      <p class="mobile-body" style="font-family:Arial,sans-serif;font-size:17px;line-height:1.5;color:${mutedTextCol};margin:0;">${body}</p>
    </td></tr>` : ''}

    <!-- ── Divider ── -->
    <tr><td style="padding:0 48px;background-color:${pageBg};">
      <div style="height:1px;background:${dividerCol};font-size:0;line-height:0;"></div>
    </td></tr>

    <!-- ── Body block 2 title ── -->
    ${copy.bodyBlock2Title ? `
    <tr><td style="padding:32px 52px 0;text-align:center;background-color:${pageBg};">
      <p class="mobile-b2title" style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;color:${secondary};line-height:1.25;margin:0;">${copy.bodyBlock2Title}</p>
    </td></tr>` : ''}

    <!-- ── Grid ── -->
    ${hasGrid
      ? isHeroGenerated && img4
        ? `<tr><td style="padding:28px 0 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${img4}" alt="" width="600" style="display:block;width:600px;max-width:100%;border:0;"/></a></td></tr>`
        : `<tr><td style="padding:28px 0 0;background-color:${pageBg};">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td class="w5-grid-col" width="49%" style="width:49%;vertical-align:top;line-height:0;font-size:0;">
            ${gridImgs[0].url ? `<div style="overflow:hidden;height:262px;"><img src="${gridImgs[0].url}" alt="" width="100%" style="width:100%;height:262px;object-fit:cover;display:block;${weeklyCrop(focalPos(gridImgs[0].obj), img1X, img1Y, img1Scale)}"/></div>` : `<div style="height:262px;background:#e8e4de;"></div>`}
          </td>
          <td class="w5-grid-gap" width="2%" style="width:2%;line-height:0;font-size:0;"></td>
          <td class="w5-grid-col" width="49%" style="width:49%;vertical-align:top;line-height:0;font-size:0;">
            ${gridImgs[1].url ? `<div style="overflow:hidden;height:262px;"><img src="${gridImgs[1].url}" alt="" width="100%" style="width:100%;height:262px;object-fit:cover;display:block;${weeklyCrop(focalPos(gridImgs[1].obj), img2X, img2Y, img2Scale)}"/></div>` : `<div style="height:262px;background:#e8e4de;"></div>`}
          </td>
        </tr>
        <tr><td colspan="3" height="6" style="height:6px;line-height:0;font-size:0;"></td></tr>
        <tr>
          <td class="w5-grid-col" width="49%" style="width:49%;vertical-align:top;line-height:0;font-size:0;">
            ${gridImgs[3].url ? `<div style="overflow:hidden;height:262px;"><img src="${gridImgs[3].url}" alt="" width="100%" style="width:100%;height:262px;object-fit:cover;display:block;${weeklyCrop(focalPos(gridImgs[3].obj), img4X, img4Y, img4Scale)}"/></div>` : `<div style="height:262px;background:#e8e4de;"></div>`}
          </td>
          <td class="w5-grid-gap" width="2%" style="width:2%;line-height:0;font-size:0;"></td>
          <td class="w5-grid-col" width="49%" style="width:49%;vertical-align:top;line-height:0;font-size:0;">
            ${gridImgs[2].url ? `<div style="overflow:hidden;height:262px;"><img src="${gridImgs[2].url}" alt="" width="100%" style="width:100%;height:262px;object-fit:cover;display:block;${weeklyCrop(focalPos(gridImgs[2].obj), img3X, img3Y, img3Scale)}"/></div>` : `<div style="height:262px;background:#e8e4de;"></div>`}
          </td>
        </tr>
      </table>
    </td></tr>`
      : ''}

    <!-- ── Body block 2 + closing ── -->
    ${copy.bodyBlock2 ? `
    <tr><td style="padding:${copy.bodyBlock2Title ? '28px' : '40px'} 52px 0;text-align:left;background-color:${pageBg};">
      <p class="mobile-body" style="font-family:Arial,sans-serif;font-size:17px;line-height:1.5;color:${mutedTextCol};margin:0;">${b2body}</p>
    </td></tr>` : ''}

    ${copy.closingLine ? `
    <tr><td style="padding:20px 52px 0;text-align:left;background-color:${pageBg};">
      <p class="mobile-closing" style="font-family:Georgia,'Times New Roman',serif;font-size:17px;font-style:italic;color:${mutedTextCol};line-height:1.5;margin:0;">${copy.closingLine}</p>
    </td></tr>` : ''}

    <!-- ── Repeat CTA ── -->
    ${copy.ctaText ? `
    <tr><td style="padding:28px 52px 44px;text-align:center;background-color:${pageBg};">
      ${btnImgUrl
        ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w5-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
        : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`}
    </td></tr>` : ''}

    <tr><td style="padding:0;line-height:0;font-size:0;background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</td></tr>
  </table>

</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   TESTING TEMPLATE — sandbox for new design experiments
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateTest({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=42, textTop=32, textLeft=24,
  logoColor='original', logoTop=28, logoRight=200, logoSize=40,
}) {
  const heroObj   = images?.[0]; const heroImg = heroObj?.url || ''
  const heroFp    = heroObj?.focalX != null ? `${heroObj.focalX}% ${heroObj.focalY}%` : '50% 50%'
  const img1Obj   = images?.[1]; const img1 = img1Obj?.url || ''
  const img1Fp    = img1Obj?.focalX != null ? `${img1Obj.focalX}% ${img1Obj.focalY}%` : '50% 50%'
  const img2Obj   = images?.[2]; const img2 = img2Obj?.url || ''
  const img2Fp    = img2Obj?.focalX != null ? `${img2Obj.focalX}% ${img2Obj.focalY}%` : '50% 50%'
  const img3Obj   = images?.[3]; const img3 = img3Obj?.url || ''
  const img3Fp    = img3Obj?.focalX != null ? `${img3Obj.focalX}% ${img3Obj.focalY}%` : '50% 50%'

  const pageBg    = footerData?.bgColor || '#cde8cd'
  const accent    = footerData?.buttonColor || '#1a4a3a'
  const secondary = footerData?.secondaryColor || accent

  const logoUrl    = client?.logoUrl || ''
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoDisplay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="height:${logoSize}px;width:auto;display:inline-block;filter:${logoFilter};"/>`
    : `<span style="font-family:Arial,sans-serif;font-size:${Math.round(logoSize * 0.38)}px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${accent};">${client?.name||''}</span>`

  const bodyParas = (copy.bodyText||'').split(/\n{2,}/)
  const bodyPara1 = (bodyParas[0]||'').replace(/\n/g,'<br>')
  const bodyPara2 = (bodyParas[1]||'').replace(/\n/g,'<br>')
  const body   = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body = (copy.bodyBlock2||'').replace(/\n/g,'<br>')

  const hasFeatures = !!(img1 || img2 || img3)

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<title>${copy.headlineText||''}</title>
<style>
  body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
  body{margin:0;padding:0;background-color:#e8ede8;}
  img{border:0;display:block;}
</style>
</head>
<body style="margin:0;padding:0;background-color:#e8ede8;">
<table width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="width:600px;max-width:600px;margin:0 auto;">

  <!-- ── HERO SECTION (brand bg) ── -->
  <tr><td style="background-color:${pageBg};padding:0;">

    <!-- Logo -->
    <table width="600" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="padding:${logoTop}px 48px 18px;text-align:center;">${logoDisplay}</td></tr>
      <tr><td style="padding:0 48px;"><div style="height:1px;background:${accent};opacity:0.22;font-size:0;line-height:0;"></div></td></tr>
    </table>

    <!-- Pin hero: image clipped to map-pin shape, headline in floating card -->
    ${isHeroGenerated && heroImg
      ? `<table width="600" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="padding:0;line-height:0;font-size:0;background-color:${pageBg};">
            <img src="${heroImg}" alt="" width="600" style="width:600px;display:block;border:0;"/>
          </td></tr>
        </table>`
      : `<table width="600" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="padding:0;line-height:0;font-size:0;background-color:${pageBg};">
            <div style="position:relative;width:600px;height:520px;overflow:hidden;">
              <svg style="position:absolute;width:0;height:0;overflow:hidden;"><defs>
                <clipPath id="testPinClip" clipPathUnits="userSpaceOnUse">
                  <path d="M265,510 C235,460 171,378 133,273 A140,140 0 1,1 397,273 C359,378 295,460 265,510 Z"/>
                </clipPath>
              </defs></svg>
              <div style="position:absolute;top:0;left:0;width:600px;height:520px;clip-path:url(#testPinClip);">
                ${heroImg
                  ? `<img src="${heroImg}" alt="" style="position:absolute;left:125px;top:85px;width:280px;height:425px;object-fit:cover;object-position:${heroFp};display:block;"/>`
                  : `<div style="position:absolute;left:125px;top:85px;width:280px;height:425px;background:#8a9e8a;"></div>`}
              </div>
              <div style="position:absolute;left:225px;top:185px;width:80px;height:80px;border-radius:50%;background:${pageBg};"></div>
            </div>
          </td></tr>
        </table>`}

    <!-- Body text -->
    ${copy.bodyText ? `<table width="600" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="padding:0 52px 30px;text-align:center;">
        <div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.78;color:${accent};">${body}</div>
      </td></tr>
    </table>` : ''}

    <!-- CTA -->
    ${copy.ctaText ? `<table width="600" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="padding:0 48px 46px;text-align:center;">
        <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr><td style="background:${accent};border-radius:999px;">
            <a href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:16px 56px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;color:#ffffff!important;text-decoration:none!important;white-space:nowrap;">${copy.ctaText}</a>
          </td></tr>
        </table>
      </td></tr>
    </table>` : ''}

  </td></tr>

  <!-- ── FEATURES SECTION (white bg, alternating arch rows) ── -->
  ${hasFeatures ? `<tr><td style="background:#ffffff;padding:0;">

    <!-- Row 1: text left · arch image right -->
    ${img1 ? `<table width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td width="296" valign="middle" style="padding:44px 16px 36px 44px;vertical-align:middle;">
          ${copy.bodyBlock2Title ? `<div style="font-family:'Lora',Georgia,serif;font-size:22px;font-weight:700;line-height:1.22;color:${accent};margin-bottom:14px;">${copy.bodyBlock2Title}</div>` : ''}
          ${b2body ? `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.75;color:#555;">${b2body}</div>` : ''}
        </td>
        <td width="260" valign="bottom" style="padding:0 28px 0 12px;vertical-align:bottom;">
          <div style="width:220px;height:285px;border-radius:999px 999px 0 0;overflow:hidden;line-height:0;font-size:0;">
            <img src="${img1}" alt="" width="220" style="width:220px;height:285px;object-fit:cover;display:block;object-position:${img1Fp};"/>
          </div>
        </td>
      </tr>
    </table>` : ''}

    <!-- Row 2: arch image left · text right -->
    ${img2 ? `<table width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td width="260" valign="bottom" style="padding:0 12px 0 28px;vertical-align:bottom;">
          <div style="width:220px;height:285px;border-radius:999px 999px 0 0;overflow:hidden;line-height:0;font-size:0;">
            <img src="${img2}" alt="" width="220" style="width:220px;height:285px;object-fit:cover;display:block;object-position:${img2Fp};"/>
          </div>
        </td>
        <td width="296" valign="middle" style="padding:44px 44px 36px 16px;vertical-align:middle;">
          ${copy.closingLine ? `<div style="font-family:'Lora',Georgia,serif;font-size:22px;font-weight:700;line-height:1.22;color:${accent};margin-bottom:14px;">${copy.closingLine}</div>` : ''}
          ${bodyPara1 ? `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.75;color:#555;">${bodyPara1}</div>` : ''}
        </td>
      </tr>
    </table>` : ''}

    <!-- Row 3: text left · arch image right -->
    ${img3 ? `<table width="600" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td width="296" valign="middle" style="padding:44px 16px 44px 44px;vertical-align:middle;">
          ${copy.subhead ? `<div style="font-family:'Lora',Georgia,serif;font-size:22px;font-weight:700;line-height:1.22;color:${accent};margin-bottom:14px;">${copy.subhead}</div>` : ''}
          ${bodyPara2 ? `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.75;color:#555;">${bodyPara2}</div>` : ''}
        </td>
        <td width="260" valign="bottom" style="padding:0 28px 0 12px;vertical-align:bottom;">
          <div style="width:220px;height:285px;border-radius:999px 999px 0 0;overflow:hidden;line-height:0;font-size:0;">
            <img src="${img3}" alt="" width="220" style="width:220px;height:285px;object-fit:cover;display:block;object-position:${img3Fp};"/>
          </div>
        </td>
      </tr>
    </table>` : ''}

  </td></tr>` : ''}

  <!-- ── FOOTER ── -->
  <tr><td style="padding:0;background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: accent, dividerColor: accent + '33', bodyTextAlign: 'center' })}</td></tr>
</table>
</body></html>`
}


/* ══════════════════════════════════════════════════════════════════════════
   WEEK 9 — Full-bleed hero with decorative frame overlay
   Spec: TEMPLATE_SPEC.md · Mobile CSS: SHARED_MOBILE_CSS
   Hero: 600×720 full-bleed image, white bordered frame, split italic headline
   Body: identical to Week 2 (long img, strip, b2 inner box)
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek9({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=68, textTop=80, textLeft=64,
  logoColor='white', logoTop=28, logoRight=28, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4Obj  = images?.[4]; const img4    = img4Obj?.url||''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  // Split headline at \n for two-line treatment (e.g. "Family\nEscape")
  const hLines = (copy.headlineText||'').split('\n')
  const hLine1 = hLines[0] || ''
  const hLine2 = hLines[1] || ''
  const taglineSize = Math.max(14, Math.round(textSize * 0.26))
  const indent      = Math.round(textSize * 0.55)

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:block;height:${logoSize}px;width:auto;max-width:${logoSize*6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:#ffffff;">${client?.name||''}</div>`

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,700&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  ${SHARED_MOBILE_CSS}
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: Puppeteer PNG or CSS preview -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></div>`
    : `<div style="position:relative;width:600px;height:720px;overflow:hidden;background:#1a3050;line-height:0;font-size:0;">
    ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:600px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:600px;height:720px;background:linear-gradient(135deg,#3d5a80,#1a3050);"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.06) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,0.15) 65%,rgba(0,0,0,0.52) 100%);line-height:normal;font-size:initial;">
      <div style="position:absolute;top:${logoTop}px;right:${logoRight}px;">${logoOverlay}</div>
      <div style="position:absolute;top:168px;left:56px;width:392px;height:512px;border:2.5px solid rgba(255,255,255,0.82);border-radius:0 48px 0 0;"></div>
      <div style="position:absolute;bottom:${textTop}px;left:${textLeft}px;">
        ${copy.subhead ? `<div style="font-family:Arial,sans-serif;font-size:${taglineSize}px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,0.92);margin-bottom:8px;text-shadow:0 1px 6px rgba(0,0,0,.3);">${copy.subhead}</div>` : ''}
        <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;font-style:italic;line-height:1.0;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.38);">${hLine1}${hLine2 ? `<br/><span style="padding-left:${indent}px;">${hLine2}</span>` : ''}</div>
      </div>
    </div>
  </div>`}

  <!-- 2x2 GRID -->
  ${isHeroGenerated && img4
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><img src="${img4}" alt="" width="600" style="width:600px;max-width:100%;display:block;border:0;"/></div>`
    : (img1 || img2 || img3) ? `<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;border-collapse:collapse;background-color:${pageBg};">
    <tr>
      <td width="298" style="width:298px;vertical-align:top;line-height:0;font-size:0;padding:0;">
        <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
          ${img1 ? `<img src="${img1}" alt="" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
        </div>
      </td>
      <td width="4" style="width:4px;line-height:0;font-size:0;background-color:${pageBg};padding:0;"></td>
      <td style="vertical-align:top;line-height:0;font-size:0;padding:0;">
        <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
          ${img2 ? `<img src="${img2}" alt="" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
        </div>
      </td>
    </tr>
    <tr><td colspan="3" style="height:4px;line-height:0;font-size:0;background-color:${pageBg};padding:0;"></td></tr>
    <tr>
      <td width="298" style="width:298px;vertical-align:top;line-height:0;font-size:0;padding:0;">
        <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
          ${img3 ? `<img src="${img3}" alt="" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(focalPos(img3Obj), img3X, img3Y, img3Scale)}"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
        </div>
      </td>
      <td width="4" style="width:4px;line-height:0;font-size:0;background-color:${pageBg};padding:0;"></td>
      <td style="vertical-align:top;line-height:0;font-size:0;padding:0;">
        <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
          ${img4 ? `<img src="${img4}" alt="" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(focalPos(img4Obj), img4X, img4Y, img4Scale)}"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
        </div>
      </td>
    </tr>
  </table>` : ''}

  <!-- BODY BLOCK 1 -->
  ${copy.bodyText ? `<div class="w2-section" style="padding:28px 48px 8px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- CTA -->
  ${copy.ctaText ? `<div class="w2-section" style="padding:20px 48px 36px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <!-- BODY BLOCK 2 (inner box, same as Week 2) -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2 || copy.closingLine) ? `
  <div class="w2-b2" style="background-color:${pageBg};padding:8px 36px 0;">
    <div class="w2-b2-inner" style="background-color:${pageBg};border-radius:10px;padding:16px 20px;">
      ${copy.bodyBlock2Title ? `<div class="mobile-b2title" style="font-size:22px;font-weight:700;font-family:Arial,sans-serif;letter-spacing:0;text-transform:uppercase;color:${secondary};margin-bottom:6px;text-align:left;">${copy.bodyBlock2Title}</div>` : ''}
      ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${b2body}</div>` : ''}
      ${copy.closingLine ? `<div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;margin-bottom:24px;font-family:Georgia,serif;">${copy.closingLine}</div>` : ''}
    </div>
    ${copy.ctaText ? `<div style="padding:16px 0 36px;text-align:center;">${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
    }</div>` : ''}
  </div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   WEEK 7 v2 — duplicate of Week 2 (id 24)
   Independent copy: own w7v2-* classes and own Puppeteer generators,
   so it can be edited without touching Week 2.
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek7v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=54, textTop=60, textLeft=24,
  logoColor='original', logoTop=48, logoRight=200, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4Obj  = images?.[4]; const img4    = img4Obj?.url||''
  const img5     = images?.[5]?.url || ''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:${logoSize * 6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};margin-bottom:10px;">${client?.name||''}</div>`

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@700;900&family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .w7v2-section    { padding-left:35px!important; padding-right:35px!important; }
    .w7v2-btn-img    { width:300px!important; max-width:300px!important; }
    .w7v2-b2         { padding-left:35px!important; padding-right:35px!important; }
    .w7v2-b2-inner   { padding-left:0!important;   padding-right:0!important;   }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:600px;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: transparent PNG or CSS inset-card preview -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;display:block;max-width:600px;border:0;"/></a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div style="position:relative;width:600px;height:720px;overflow:hidden;background:#1a1a1a;">
      ${heroImg ? `<img src="${heroImg}" style="position:absolute;top:0;left:0;width:600px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:600px;height:720px;background:#2a2a2a;"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.25) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,0) 45%,rgba(0,0,0,0.55) 75%,rgba(0,0,0,0.75) 100%);line-height:normal;font-size:initial;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="text-align:center;padding-top:${logoTop}px;">${logoOverlay}</div>
        <div style="padding:0 ${textLeft}px ${textTop}px;">
          <div style="font-family:'Lato',Arial,sans-serif;font-size:${textSize}px;font-weight:900;line-height:1.12;color:#fff;text-align:left;">${copy.headlineText||''}</div>
          ${copy.subhead ? `<div style="font-family:'Lora',Georgia,serif;font-size:24px;font-style:italic;font-weight:700;line-height:1.55;color:#fff;margin-top:8px;text-align:left;max-width:520px;">${copy.subhead}</div>` : ''}
          ${copy.ctaText ? `<div style="margin-top:12px;"><table cellpadding="0" cellspacing="0" border="0"><tr><td style="background:rgba(0,0,0,0.4);border:2px solid rgba(255,255,255,0.85);border-radius:100px;"><a href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:14px 44px;font-family:Arial,sans-serif;font-size:16px;font-weight:700;letter-spacing:.04em;color:#fff!important;text-decoration:none!important;white-space:nowrap;">${copy.ctaText}</a></td></tr></table></div>` : ''}
        </div>
      </div>
    </div>
  </div>`}

  <!-- THREE-IMAGE STRIP (img1 / img2 / img3) — skipped when hero PNG already includes it -->
  ${!isHeroGenerated && (img1 || img2 || img3) ? `<div style="padding:8px 0 0;background-color:${pageBg};line-height:0;font-size:0;">
    <table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;border-collapse:collapse;line-height:0;font-size:0;">
      <tr>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">
          ${img1 ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img1}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}"/></div></a>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}
        </td>
        <td width="6" style="width:6px;padding:0;background-color:${pageBg};line-height:0;font-size:0;"> </td>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">
          ${img2 ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img2}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/></div></a>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}
        </td>
        <td width="6" style="width:6px;padding:0;background-color:${pageBg};line-height:0;font-size:0;"> </td>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">
          ${(img3 || img1) ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img3 || img1}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(focalPos(img3 ? img3Obj : img1Obj), img3X, img3Y, img3Scale)}"/></div></a>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}
        </td>
      </tr>
    </table>
  </div>` : ''}

  <!-- SUBHEAD + CTA removed — the hero already carries both, so repeating them
       straight after the image grid just said the same thing twice. -->


  <!-- BODY BLOCK -->
  ${copy.bodyText ? `<div class="w7v2-section" style="padding:24px 48px 32px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- DIVIDER + BODY BLOCK 2 TITLE (Week 7 style) — sits above the stamp -->
  ${copy.bodyBlock2Title ? `<div class="w7v2-section" style="padding:8px 48px 0;background-color:${pageBg};"><div style="height:1px;background:${dividerCol};font-size:0;line-height:0;"></div></div><div class="w7v2-section" style="padding:20px 48px 12px;background-color:${pageBg};"><div class="mobile-b2title" style="font-size:22px;font-weight:700;font-family:'Lora',Georgia,serif;letter-spacing:0;color:${secondary};text-align:center;">${copy.bodyBlock2Title}</div></div>` : ''}

  <!-- STAMP DESIGN (from Week 7) — grid uses img1/2/3, stamp uses Sub Image 4 -->
  ${isHeroGenerated && img5
    ? `<div style="padding:20px 0 0;background-color:${pageBg};text-align:center;line-height:0;font-size:0;">
          <a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${img5}" alt="" width="400" style="width:400px;max-width:100%;display:block;margin:0 auto;border:0;"/></a>
        </div>`
    : img4
    ? `<div style="padding:20px 0 0;background-color:${pageBg};text-align:center;line-height:0;font-size:0;">
          <a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="display:inline-block;position:relative;width:400px;height:500px;overflow:hidden;background:#c8c0b5;border-radius:0;">
            <img src="${img4}" alt="" style="position:absolute;top:0;left:0;width:400px;height:500px;object-fit:cover;display:block;${weeklyCrop(focalPos(img4Obj), img4X, img4Y, img4Scale)}"/>
            <div style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;">
              <div style="position:relative;width:365px;height:478px;">
                <img src="/stamp-frame.png" alt="" style="position:absolute;top:0;left:0;width:365px;height:478px;object-fit:contain;display:block;"/>
                <div style="position:absolute;top:116px;left:94px;width:178px;height:245px;overflow:hidden;">
                  <img src="${img4}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:${focalPos(img4Obj)};display:block;"/>
                </div>
              </div>
            </div>
          </div></a>
        </div>`
    : ''}

  <!-- BODY BLOCK 2: title + body2 + closing + CTA -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2 || copy.closingLine) ? `
  <div class="w7v2-b2" style="background-color:${pageBg};padding:8px 36px 0;">
    <div class="w7v2-b2-inner" style="background-color:${pageBg};border-radius:10px;padding:16px 20px;">
      ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${b2body}</div>` : ''}
      ${copy.closingLine ? `<div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;margin-bottom:24px;font-family:Georgia,serif;">${copy.closingLine}</div>` : ''}
    </div>
    ${copy.ctaText ? `<div style="padding:16px 0 36px;text-align:center;">${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w7v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:375px;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
    }</div>` : ''}
  </div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   WEEK 8 v2 — exact duplicate of Week 2 (id 25)
   Independent copy: own w8v2-* classes and own Puppeteer generators,
   so it can be edited without touching Week 2.
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek8v2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38, textTop=32, textLeft=24,
  logoColor='original', logoTop=24, logoRight=200, logoSize=40,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null,
  stampImgUrl = null,
  pinImgUrl = null,
}) {
  const heroObj  = images?.[0]; const heroImg = heroObj?.url||''
  const heroFp   = heroObj?.focalX != null ? `${heroObj.focalX}% ${heroObj.focalY}%` : '50% 50%'
  const img1Obj  = images?.[1]; const img1    = img1Obj?.url||''
  const img2Obj  = images?.[2]; const img2    = img2Obj?.url||''
  const img3Obj  = images?.[3]; const img3    = img3Obj?.url||''
  const img4Obj  = images?.[4]; const img4    = img4Obj?.url||''
  const img5     = images?.[5]?.url || ''
  const body     = (copy.bodyText||'').replace(/\n/g,'<br>')
  const b2body   = (copy.bodyBlock2||'').replace(/\n/g,'<br>')
  const logoUrl  = client?.logoUrl||''
  const pageBg   = footerData?.bgColor || '#1e2a4a'
  const accent   = footerData?.buttonColor || '#d4006a'
  const secondary = footerData?.secondaryColor || accent
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 30
  const _g = _rgb ? parseInt(_rgb[2],16) : 42
  const _b = _rgb ? parseInt(_rgb[3],16) : 74
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const dividerCol   = lightBg ? '#e0e0e0' : '#444444'

  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:${logoSize * 6}px;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};margin-bottom:10px;">${client?.name||''}</div>`

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@700;900&family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  @media only screen and (max-width:600px){
    .w8v2-outer     { width:100%!important; max-width:600px!important; }
    .w8v2-section    { padding-left:35px!important; padding-right:35px!important; }
    .w8v2-btn-img    { width:300px!important; max-width:300px!important; }
    .w8v2-b2         { padding-left:35px!important; padding-right:35px!important; }
    .w8v2-b2-inner   { padding-left:0!important;   padding-right:0!important;   }
    .mobile-body    { font-size:17px!important; line-height:1.5!important; }
    .mobile-subhead { font-size:17px!important; line-height:1.4!important; }
    .mobile-b2title { font-size:22px!important; line-height:1.25!important; }
    .mobile-closing { font-size:17px!important; line-height:1.5!important; }
    .mobile-cta     { font-size:20px!important; padding:20px 80px!important; }
    .mobile-footer  { font-size:14px!important; line-height:1.4!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table width="600" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" class="w8v2-outer" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO (duplicate of Week 8) -->
${(() => {
  const logoDisplayWhite = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="height:${logoSize}px;width:auto;display:block;filter:${logoFilter};"/>`
    : `<span style="font-family:Arial,sans-serif;font-size:${Math.round(logoSize*0.38)}px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${logoColor==='black'?'#000':'#fff'};">${client?.name||''}</span>`
  return `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    ${isHeroGenerated && heroImg
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${heroImg}" alt="" width="600" style="width:600px;max-width:100%;display:block;border:0;"/></a>`
      : `<div style="position:relative;width:100%;height:680px;overflow:hidden;background:#1a1a1a;">
          ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;${weeklyCrop(heroFp, heroX, heroY, heroScale)}display:block;"/>` : `<div style="position:absolute;inset:0;background:#2a2a2a;"></div>`}
          <div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,0.35) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,0) 48%,rgba(0,0,0,0.55) 75%,rgba(0,0,0,0.72) 100%);"></div>
          <div style="position:absolute;top:64px;left:14px;right:44px;bottom:14px;border-left:1px solid rgba(255,255,255,0.55);border-right:1px solid rgba(255,255,255,0.55);border-bottom:1px solid rgba(255,255,255,0.55);"></div>
          <table cellpadding="0" cellspacing="0" border="0" style="position:absolute;top:28px;left:28px;right:52px;width:calc(100% - 80px);border-collapse:collapse;"><tr><td style="white-space:nowrap;padding-right:16px;vertical-align:middle;line-height:0;font-size:0;">${logoDisplayWhite}</td><td style="width:100%;vertical-align:middle;"><div style="height:1px;background:rgba(255,255,255,0.55);font-size:0;line-height:0;"></div></td></tr></table>
          <div style="position:absolute;bottom:34px;left:${textLeft}px;right:60px;">
            <div style="font-family:'Lato',Arial,sans-serif;font-size:${textSize}px;font-weight:900;line-height:1.12;color:#fff;margin-bottom:12px;">${copy.headlineText||''}</div>
            <div style="width:320px;max-width:100%;height:56px;background:#fff;display:flex;align-items:center;justify-content:center;padding:0 16px;">${copy.ctaText ? `<a href="${copy.ctaUrl||'#'}" style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:0.06em;color:#1a1a1a;text-decoration:none;text-transform:uppercase;white-space:nowrap;">${copy.ctaText.toUpperCase()}</a>` : `<span style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:0.06em;color:#1a1a1a;text-transform:uppercase;white-space:nowrap;">SHOP NOW</span>`}</div>
          </div>
        </div>`}
  </div>`
})()}

  <!-- SUBHEAD -->
  ${copy.subhead ? `<div class="w8v2-section" style="padding:28px 48px ${copy.ctaText ? '4px' : '28px'};text-align:center;background-color:${pageBg};"><div class="mobile-subhead" style="font-family:Georgia,serif;font-size:20px;font-weight:400;font-style:italic;color:${mutedTextCol};line-height:1.5;">${copy.subhead}</div></div>` : ''}

  <!-- CTA -->
  ${copy.ctaText ? `<div class="w8v2-section" style="padding:24px 48px 28px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w8v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}


  <!-- DIVIDER (from Week 8) -->
  <div class="w8v2-section" style="padding:0 48px;background-color:${pageBg};"><div style="height:1px;background:${lightBg ? '#c9c9c9' : '#555555'};font-size:0;line-height:0;"></div></div>

  <!-- BODY BLOCK -->
  ${copy.bodyText ? `<div class="w8v2-section" style="padding:24px 48px 32px;background-color:${pageBg};"><div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${body}</div></div>` : ''}

  <!-- MAP PIN ELEMENT (from Week 8) — Source: Sub Image 1 -->
  ${pinImgUrl
    ? `<div style="line-height:0;font-size:0;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${pinImgUrl}" alt="" width="600" style="width:600px;max-width:100%;display:block;border:0;"/></a></div>`
    : `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:100%;max-width:600px;height:435px;overflow:hidden;background-color:${pageBg};">
    <div style="position:absolute;top:0;left:50%;margin-left:-300px;width:600px;height:435px;overflow:hidden;">
    <div style="position:relative;width:600px;height:520px;margin-left:55px;top:-82px;">
      <svg style="position:absolute;width:0;height:0;overflow:hidden;"><defs>
        <clipPath id="w8v2PinClip" clipPathUnits="userSpaceOnUse">
          <path d="M265,510 C235,460 171,378 133,273 A140,140 0 1,1 397,273 C359,378 295,460 265,510 Z"/>
        </clipPath>
      </defs></svg>
      <div style="position:absolute;top:0;left:0;width:600px;height:520px;clip-path:url(#w8v2PinClip);">
        ${img1
          ? `<img src="${img1}" alt="" style="position:absolute;left:125px;top:85px;width:280px;height:425px;object-fit:cover;${weeklyCrop(focalPos(img1Obj), img1X, img1Y, img1Scale)}display:block;"/>`
          : `<div style="position:absolute;left:125px;top:85px;width:280px;height:425px;background:#8a9e8a;"></div>`}
      </div>
      <div style="position:absolute;left:225px;top:185px;width:80px;height:80px;border-radius:50%;background:${pageBg};"></div>
    </div>
    </div>
  </div></a>`}

  <!-- LOCATION TITLE + 3-PHOTO GRID -->
  ${(copy.bodyBlock2Title || img2 || img3 || img4 || stampImgUrl) ? `<div style="padding:16px 0 0;background-color:${pageBg};">
    ${copy.bodyBlock2Title ? `<div class="mobile-b2title" style="text-align:center;padding:0 0 20px;font-family:'Lora',Georgia,serif;font-size:22px;font-weight:700;letter-spacing:0;color:${secondary};text-transform:uppercase;">${copy.bodyBlock2Title.toUpperCase()}</div>` : ''}
    ${stampImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><img src="${stampImgUrl}" alt="" width="578" style="width:578px;max-width:100%;display:block;margin:0 auto;border:0;"/></a>`
      : `<table width="578" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:578px;margin:0 auto;">
      <tr>
        <td width="33%" style="width:33.33%;padding:0 4px 0 0;vertical-align:top;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:100%;max-width:190px;height:290px;border-radius:24px;overflow:hidden;line-height:0;font-size:0;">${img2 ? `<img src="${img2}" alt="" style="position:absolute;top:0;left:0;width:100%;height:290px;object-fit:cover;display:block;${weeklyCrop(focalPos(img2Obj), img2X, img2Y, img2Scale)}"/>` : `<div style="width:100%;max-width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></a></td>
        <td width="33%" style="width:33.33%;padding:0 4px;vertical-align:top;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:100%;max-width:190px;height:290px;border-radius:24px;overflow:hidden;line-height:0;font-size:0;">${img3 ? `<img src="${img3}" alt="" style="position:absolute;top:0;left:0;width:100%;height:290px;object-fit:cover;display:block;${weeklyCrop(focalPos(img3Obj), img3X, img3Y, img3Scale)}"/>` : `<div style="width:100%;max-width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></a></td>
        <td width="33%" style="width:33.33%;padding:0 0 0 4px;vertical-align:top;"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;outline:none;"><div style="position:relative;width:100%;max-width:190px;height:290px;border-radius:24px;overflow:hidden;line-height:0;font-size:0;">${img4 ? `<img src="${img4}" alt="" style="position:absolute;top:0;left:0;width:100%;height:290px;object-fit:cover;display:block;${weeklyCrop(focalPos(img4Obj), img4X, img4Y, img4Scale)}"/>` : `<div style="width:100%;max-width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></a></td>
      </tr>
    </table>`}
  </div>` : ''}

  <!-- BODY BLOCK 2: title + body2 + closing + CTA -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2 || copy.closingLine) ? `
  <div class="w8v2-b2" style="background-color:${pageBg};padding:0 36px 0;">
    <div class="w8v2-b2-inner" style="background-color:${pageBg};border-radius:10px;padding:16px 20px;">
      ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-size:17px;line-height:1.8;color:${mutedTextCol};margin-bottom:18px;font-family:Arial,sans-serif;">${b2body}</div>` : ''}
      ${copy.closingLine ? `<div class="mobile-closing" style="font-size:17px;line-height:1.7;color:${mutedTextCol};font-style:italic;margin-bottom:24px;font-family:Georgia,serif;">${copy.closingLine}</div>` : ''}
    </div>
    ${copy.ctaText ? `<div style="padding:16px 0 36px;text-align:center;">${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w8v2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="375" style="width:375px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td style="background:${accent};border-radius:999px;"><a class="mobile-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:15px 40px;font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.04em;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${copy.ctaText} &rarr;</a></td></tr></table>`
    }</div>` : ''}
  </div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: dividerCol, bodyTextAlign: 'justify' })}</div>
</td></tr></table>
</body></html>`
}


/* ═══════════════════════════════════════════════════════════════════════════
   WEEK 1 WF (id 31) — Welcome Flow, code-delivery email
   Spec: TEMPLATE_SPEC.md · Mobile CSS: SHARED_MOBILE_CSS

   Structure, top to bottom:
     logo (148×44) · hero 600×312 with the offer line · intro body · "Stays"
     eyebrow pill · section headline + subhead · property cards · closing · CTA

   The property cards come from copy.propertyCards — 2 up on desktop, stacked on
   mobile — and take their pictures from images[1..4], so the hero stays images[0]
   exactly as every other template expects.

   Built fluid from the start (width:100%;max-width:600px) per CRITIQUE.md §1, so
   a 390px phone lays out at 390px and WebKit font boosting has nothing to correct.
   Every fixed-width child is guarded with max-width.
   ═══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek1WF({ client, copy, images, footerData, isHeroGenerated = false, isStoryGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoRight=200, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  img5Scale=1, img5X=0, img5Y=0,
  img6Scale=1, img6X=0, img6Y=0,
  img7Scale=1, img7X=0, img7Y=0,
  btnImgUrl = null, introBtnImgUrl = null, cardBtnImgUrl = null,
  cardsGenerated = [false, false, false, false, false],
  /* behind: where the headline goes when it is set into the photo (lib/skyline),
     or null for the older header with the headline on the photo. newLook: these pictures were generated with
     the December 2026 design. Pictures from before it keep the layout they were
     made for, to the byte, or an email already pushed would read as changed. */
  behind = null, newLook = false,
  heroBtnImgUrl = null,   // the header's button, its own picture under the photo
  footLogoUrl = null,     // the footer logo with an edge dark mode can't hide
}) {
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* Cards cap at 5. The first three use Sub 1–3 and the fourth and fifth
     positions 6 and 7, because 4 and 5 were already the story circles. */
  const cardImgs = [1, 2, 3, 6, 7].map(n => images?.[n]?.url || '')
  const storyA = images?.[4]?.url || ''
  const storyB = images?.[5]?.url || ''
  const cardTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
    wfCrop(img6X, img6Y, img6Scale),
    wfCrop(img7X, img7Y, img7Scale),
  ]

  const body    = (copy.bodyText || '').replace(/\n/g, '<br>')
  const b2body  = (copy.bodyBlock2 || '').replace(/\n/g, '<br>')
  const closing = (copy.closingLine || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  // this design sits on white unless the brand board says otherwise
  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  /* Card background: the brand's secondary, mixed most of the way into the page
     colour so it reads as a soft tint rather than a block of brand colour. */
  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint = _mix(secondary, 0.16)

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoOverlay = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:${mutedTextCol};">${client?.name||''}</div>`

  /* The logo now sits on the photo, so it defaults to white rather than to the
     brand's own colours — a dark logo would disappear against a dark image. */
  /* The picker means what it says on the hero too: Original is the logo file's
     own colours, White and Black are the filters. Same rule in the bake. */
  const heroLogoFilter = logoFilter
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${heroLogoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`

  const cards = Array.isArray(copy.propertyCards) ? copy.propertyCards.filter(Boolean) : []

  /**
   * One full-width card, stacked. Every count, 1 to 5, renders the same
   * shape, so nothing depends on a media query. That matters: Gmail strips the
   * <style> block, and a 2-up grid would stay 2-up on a phone there. Full width
   * is correct everywhere with no stylesheet at all.
   */
  const fresh = newLook || !(isHeroGenerated || isStoryGenerated || btnImgUrl || cardsGenerated.some(Boolean))
  const detailsOnPhoto = fresh
  const SIDE = 28            // the side margin on a desktop; 16 on a phone, below
  const words = wordStyles({ page: pageBg, accent, secondary, ink: textCol, muted: mutedTextCol, rule: _mix(secondary, 0.18) })
  const introInk = words && (/^#[0-9a-f]{6}$/i.test(secondary) && lightBg ? secondary : textCol)
  const caps = buttonCaps([copy.heroCtaText, copy.introCtaText, copy.ctaText])
  const button = (label, baked, opts) => baked
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${baked}" alt="${label}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : squareButton(label, { ...opts, caps, live: copy.ctaUrl || '#' })
  const cardBlock = (card, i) => {
    const img = cardImgs[i] || ''
    const baked = cardsGenerated[i]
    if (detailsOnPhoto && img) return `<div class="w1wf-stay${i === cards.length - 1 ? '' : ' w1wf-gap'}" style="margin-bottom:${i === cards.length - 1 ? 8 : 64}px;">
      <div style="line-height:0;font-size:0;border-radius:16px;overflow:hidden;">
        ${baked
          ? `<img src="${img}" alt="${stayAlt(card)}" width="${600 - 2 * SIDE}" style="width:100%;height:auto;display:block;border-radius:16px;border:0;outline:none;"/>`
          : stayPhoto({ url: img, crop: cardTf[i], card, brandColor: secondary })}
      </div>
      <div style="padding:24px 0 0;">
        ${card.description ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${card.description}</div>` : ''}
        ${card.ctaText ? `<div style="margin-top:24px;">${words.link(card.ctaText, card.ctaUrl || copy.ctaUrl || '#')}</div>` : ''}
      </div>
    </div>`
    return `<div class="w1wf-cardbox" style="background-color:${cardTint};border-radius:16px;padding:14px;margin-bottom:16px;">
      <div style="line-height:0;font-size:0;">
        ${img
          ? (baked
              // already cropped to 600×320 by Puppeteer — a plain img, no live
              // position:absolute crop needed (and none for Outlook to break)
              ? `<img src="${img}" alt="${card.name||''}" width="600" style="width:100%;height:320px;object-fit:cover;display:block;border-radius:12px;border:0;outline:none;"/>`
              : `<div style="position:relative;width:100%;height:320px;overflow:hidden;border-radius:12px;"><img src="${img}" alt="${card.name||''}" style="position:absolute;top:0;left:0;width:100%;height:320px;object-fit:cover;display:block;${cardTf[i]}"/></div>`)
          : `<div style="width:100%;height:320px;background:${pillBg};border-radius:12px;"></div>`}
      </div>
      <div style="padding:14px 6px 4px;">
        ${card.name ? `<div style="font-family:Arial,sans-serif;font-size:19px;font-weight:700;color:${textCol};line-height:1.3;">${card.name}</div>` : ''}
        ${card.stats ? `<div style="font-family:Arial,sans-serif;font-size:14px;color:${faintTextCol};line-height:1.4;margin-top:6px;">${card.stats}</div>` : ''}
        ${card.description ? `<div class="mobile-body" style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:1.6;margin-top:10px;">${card.description}</div>` : ''}
        ${card.ctaText ? `<div style="margin-top:14px;">${cardBtnImgUrl
          // baked at 400×76 — width and height attributes both set (not just
          // CSS), since Outlook's Word engine ignores CSS width on <img>
          ? `<a href="${card.ctaUrl||copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img src="${cardBtnImgUrl}" alt="${card.ctaText}" width="240" height="40" style="width:240px;height:40px;max-width:100%;display:block;border:0;outline:none;"/></a>`
          : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0;max-width:100%;"><tr><td style="background:${accent};border-radius:999px;">
              <a class="w1wf-cardcta" href="${card.ctaUrl||copy.ctaUrl||'#'}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${card.ctaText} &rarr;</a>
            </td></tr></table>`
        }</div>` : ''}
      </div>
    </div>`
  }

  const cardsHtml = cards.length ? `
  <div ${detailsOnPhoto ? `class="w1wf-section" style="padding:10px ${SIDE}px 0;background-color:${pageBg};"` : `style="padding:4px 0 8px;background-color:${pageBg};"`}>
    ${cards.map((c, i) => cardBlock(c, i)).join('')}
  </div>` : ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${fresh ? '' : '<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>'}${behind?.ok && !isHeroGenerated ? HEADLINE_LINK : ''}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w1wf-section  { padding-left:24px!important; padding-right:24px!important; }
    /* 772px of hero is a lot of phone screen — crop it rather than scale it */
    .w1wf-hero     { height:560px!important; }
    /* let the baked button use the full phone width instead of 300px */
    /* SHARED_MOBILE_CSS gives .mobile-cta 80px side padding, which a fluid card
       cannot absorb — this rule comes later, so it wins. */
    .w1wf-btnwrap  { width:100%!important; }
    .w1wf-cta      { display:block!important; padding:12px 20px!important; font-size:16px!important; line-height:16px!important; }
    /* cards are full width at every count, so nothing needs stacking here */
    .w1wf-cardbox    { padding:14px!important; }${fresh ? LOOK_PHONE_CSS : ''}
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: full-bleed 600×772 portrait. The logo, campaign eyebrow and headline
       all sit ON the photo — there is no separate logo band. When the Puppeteer
       hero has been baked it already carries all three, so it drops in whole. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="${newLook ? [copy.campaignEyebrow, copy.headlineText, heroBtnImgUrl ? '' : copy.heroCtaText].filter(Boolean).join('. ').replace(/"/g, '&quot;') : ''}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a></div>`
    : behind?.waiting && heroImg
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};">${waitingHero(heroImg)}</div>`
    : behind?.ok && heroImg
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};">${behindHero({ b: behind, photoUrl: heroImg, eyebrow: copy.campaignEyebrow, logoUrl, logoFilter: behind.logoFilter, logoTop, logoSize, clientName: client?.name || '', italic: behind.italic })}</div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="w1wf-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.34) 0%,rgba(0,0,0,0.16) 45%,rgba(0,0,0,0.05) 70%,rgba(0,0,0,0) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            ${copy.campaignEyebrow ? `<div data-bf style="font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;margin-top:30px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${copy.campaignEyebrow}</div>` : ''}
            ${copy.headlineText ? `<div data-bf style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.16;text-shadow:0 2px 12px rgba(0,0,0,.4);margin-top:${textTop}px;display:inline-block;max-width:100%;">${copy.headlineText}</div>` : ''}
            ${copy.heroCtaText ? `<div style="margin-top:30px;">
              <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;"><tr><td style="background:#e2eae8;border-radius:999px;">
                <a data-bf class="w1wf-herocta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:17px 44px;font-family:Arial,sans-serif;font-size:18px;font-weight:600;color:#1f2937!important;-webkit-text-fill-color:#1f2937;text-decoration:none!important;">${copy.heroCtaText}</a>
              </td></tr></table>
            </div>` : ''}
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

${fresh ? `<!-- INTRO, its button, then the stays' heading, in fonts every inbox has -->
  ${copy.heroCtaText && (heroBtnImgUrl || (!isHeroGenerated && behind?.ok)) ? `<div class="w1wf-section" style="padding:30px ${SIDE}px 0;text-align:center;background-color:${pageBg};">${button(copy.heroCtaText, heroBtnImgUrl, { fill: accent, color: btnText })}</div>` : ''}
  ${copy.bodyText ? `<div class="w1wf-section" style="padding:34px ${SIDE}px 4px;background-color:${pageBg};">${words.intro(body)}</div>` : ''}
  ${copy.introCtaText ? `<div class="w1wf-section" style="padding:24px ${SIDE}px 8px;text-align:center;background-color:${pageBg};">${button(copy.introCtaText, introBtnImgUrl, { color: introInk, page: pageBg })}</div>` : ''}
  ${(copy.bodyText || copy.introCtaText) && (copy.sectionEyebrow || copy.sectionHeadline) ? `<div class="w1wf-section" style="padding:36px ${SIDE}px 0;background-color:${pageBg};">${words.rule()}</div>` : ''}
  ${copy.sectionEyebrow ? `<div class="w1wf-section" style="padding:40px ${SIDE}px 0;text-align:center;background-color:${pageBg};">${words.label(copy.sectionEyebrow)}</div>` : ''}
  ${copy.sectionHeadline ? `<div class="w1wf-section" style="padding:${copy.sectionEyebrow ? 14 : 40}px ${SIDE}px 0;background-color:${pageBg};">${words.heading(copy.sectionHeadline)}</div>` : ''}
  ${copy.sectionSubhead ? `<div class="w1wf-section" style="padding:12px ${SIDE}px 0;background-color:${pageBg};">${words.sub(copy.sectionSubhead)}</div>` : ''}
  <div style="height:26px;line-height:26px;font-size:0;background-color:${pageBg};">&nbsp;</div>
` : `  <!-- INTRO BODY -->
  ${copy.bodyText ? `<div class="w1wf-section" style="padding:26px 48px 4px;background-color:${pageBg};"><div class="mobile-body" style="font-family:Arial,sans-serif;font-size:17px;line-height:1.8;color:${mutedTextCol};">${body}</div></div>` : ''}

  <!-- INTRO CTA — pill button under the intro line, sends the reader to the stays -->
  ${copy.introCtaText ? `<div class="w1wf-section" style="padding:22px 48px 4px;text-align:center;background-color:${pageBg};">${introBtnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${introBtnImgUrl}" alt="${copy.introCtaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="w1wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;"><tr><td align="center" style="background:${accent};border-radius:999px;">
        <a class="w1wf-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${copy.introCtaText} &rarr;</a>
      </td></tr></table>`
  }</div>` : ''}

  <!-- DIVIDER — closes off the intro before the property section starts -->
  ${(copy.introCtaText && (copy.sectionEyebrow || copy.sectionHeadline)) ? `<div class="w1wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr><td style="height:1px;line-height:1px;font-size:0;background-color:${cardBorder};">&nbsp;</td></tr>
    </table>
  </div>` : ''}

  <!-- SECTION EYEBROW PILL -->
  ${copy.sectionEyebrow ? `<div class="w1wf-section" style="padding:26px 48px 0;text-align:center;background-color:${pageBg};">
    <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:6px 14px;">
      <span style="font-family:Arial,sans-serif;font-size:14px;line-height:14px;font-weight:600;color:#3A3A3A;letter-spacing:.02em;">${copy.sectionEyebrow}</span>
    </td></tr></table>
  </div>` : ''}

  <!-- SECTION HEADLINE -->
  ${copy.sectionHeadline ? `<div class="w1wf-section" style="padding:12px 48px 4px;text-align:center;background-color:${pageBg};"><div style="font-family:'Lora',Georgia,serif;font-size:26px;font-weight:700;color:${secondary};line-height:1.25;">${copy.sectionHeadline}</div></div>` : ''}

  <!-- SECTION SUBHEAD -->
  ${copy.sectionSubhead ? `<div class="w1wf-section" style="padding:8px 48px 16px;text-align:center;background-color:${pageBg};"><div class="mobile-subhead" style="font-family:Georgia,serif;font-size:20px;font-weight:400;font-style:italic;color:${mutedTextCol};line-height:1.5;">${copy.sectionSubhead}</div></div>` : ''}

`}  <!-- PROPERTY CARDS -->
  ${cardsHtml}

  <!-- STORY — two overlapping circles, then the headline and the longer read.
       The circles overlap, which needs absolute positioning, so once Generate
       Images has run they arrive as one flat PNG at slot 4. The CSS version
       below is the on-screen preview only. -->
  ${(storyA || storyB) ? `
  <div style="background-color:${pageBg};padding:34px 0 8px;">
    <div style="line-height:0;font-size:0;text-align:center;">
      ${isStoryGenerated
        ? `<img src="${storyA}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
        : fresh ? storyStage({ a: storyA, b: storyB, cropA: wfCrop(img4X, img4Y, img4Scale), cropB: wfCrop(img5X, img5Y, img5Scale), page: pageBg })
        : `<div style="position:relative;width:100%;max-width:600px;height:360px;margin:0 auto;">
            <!-- pair spans 60→540, i.e. 480 wide centred in the 600 box -->
            ${storyB ? `<div style="position:absolute;left:60px;top:150px;width:200px;height:200px;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};"><img src="${storyB}" alt="" style="width:100%;height:100%;display:block;${wfCrop(img5X, img5Y, img5Scale)}"/></div>` : ''}
            ${storyA ? `<div style="position:absolute;left:220px;top:20px;width:320px;height:320px;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};"><img src="${storyA}" alt="" style="width:100%;height:100%;display:block;${wfCrop(img4X, img4Y, img4Scale)}"/></div>` : ''}
          </div>`}
    </div>
  </div>` : ''}

${fresh ? `<!-- BODY BLOCK, the closing line, then the button -->
  ${copy.bodyBlock2Title ? `<div class="w1wf-section" style="padding:30px ${SIDE}px 0;background-color:${pageBg};">${words.heading(copy.bodyBlock2Title, 3)}</div>` : ''}
  ${copy.bodyBlock2 ? `<div class="w1wf-section" style="padding:${copy.bodyBlock2Title ? 18 : 30}px ${SIDE}px 0;background-color:${pageBg};">${words.body(b2body)}</div>` : ''}
  ${closing ? `<div class="w1wf-section" style="padding:28px ${SIDE}px 0;background-color:${pageBg};">${words.closing(closing)}</div>` : ''}
  ${copy.ctaText ? `<div class="w1wf-section" style="padding:26px ${SIDE}px 46px;text-align:center;background-color:${pageBg};">${button(copy.ctaText, btnImgUrl, { fill: accent, color: btnText })}</div>` : '<div style="height:40px;font-size:0;">&nbsp;</div>'}
` : `  <!-- BODY BLOCK — the observation, then the nudge -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2) ? `<div class="w1wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    ${copy.bodyBlock2Title ? `<div class="mobile-b2title" style="font-family:Arial,sans-serif;font-size:22px;font-weight:700;text-transform:uppercase;letter-spacing:0;color:${secondary};line-height:1.25;margin-bottom:8px;">${copy.bodyBlock2Title}</div>` : ''}
    ${copy.bodyBlock2 ? `<div class="mobile-body" style="font-family:Arial,sans-serif;font-size:17px;line-height:1.8;color:${mutedTextCol};">${b2body}</div>` : ''}
  </div>` : ''}

  <!-- CLOSING -->
  ${closing ? `<div class="w1wf-section" style="padding:18px 48px 0;background-color:${pageBg};"><div class="mobile-closing" style="font-family:Georgia,serif;font-size:17px;font-style:italic;line-height:1.7;color:${mutedTextCol};">${closing}</div></div>` : ''}

  <!-- CTA -->
  ${copy.ctaText ? `<div class="w1wf-section" style="padding:22px 48px 34px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="w1wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w1wf-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

`}${fresh ? `  <!-- the same line as above the stays, in from the edges -->
  <div class="w1wf-section" style="padding:0 ${SIDE}px;background-color:${pageBg};">${words.rule()}</div>
` : ''}  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: fresh ? (footerData?.bgColor || pageBg) : cardBorder, ...(fresh ? { sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(pageBg) } } : {}), secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

/* ── WEEK 2 WF, December 2026 ──────────────────────────────────────────────
   The itinerary in the same design as Email 1: the photo in an arch on a deep
   band, a soft panel that opens the days, then each day as a wide photo with
   its times beside what happens. Same sections and order as the version below,
   which emails generated before this keep to the byte. */
/* The dark brand footer: Email 8's, and from 18 Dec 2026 Emails 2, 4 and 6 too, so the footers
   alternate light and dark through the series. darkColour takes the darkest brand colour (button,
   secondary or page) and deepens it until light text reads on it; the logo goes white when it would be lost. */
const DARK_FOOT_TPLS = [32, 34, 36, 38]
function darkWfFooter({ client, footerData, footColour, footLogoUrl, sidePad, secondary }) {
  const dark = darkColour(footerData)
  return `<div style="background-color:${dark};">${buildFooter(client, { ...(footerData || {}), ...(footColour && footColour !== footerData?.logoColor ? { logoColor: footColour, footerLogoBakedUrl: '' } : {}) }, { wfLogoColor: true, bgOverride: dark, textColor: '#DDD6CD', paraColor: '#BDB5AC', dividerColor: dark, sidePad, logoEdge: { url: footLogoUrl, css: logoEdge(dark) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>`
}

function buildWeek2Look({ client, copy, images, footerData, isHeroGenerated, arch, dayImgUrls, closingImgUrl, btnImgUrl, introBtnImgUrl, footLogoUrl, footColour, crops, heroCrop }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4'
  const rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), panel = mix(onLight ? secondary : '#ffffff', 0.07)
  const words = wordStyles({ page: pageBg, accent, secondary, ink, muted, rule })
  const label = readable([accent, secondary], pageBg)
  const SIDE = 48            // the design system's side margin; 24 on a phone
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').replace(/\n/g, '<br>')
  const caps = buttonCaps([copy.introCtaText, copy.ctaText])
  const button = (text, baked) => baked
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${baked}" alt="${text}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : squareButton(text, { fill: accent, color: wfButtonText(accent), caps, live: href })
  const row = (top, html, { bottom = 0, bg = pageBg } = {}) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px ${bottom}px;background-color:${bg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`

  const heroUrl = images?.[0]?.url || '', days = itineraryDays(copy.moments)
  const alt = String(copy.headlineText || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;')
  const a = arch || layoutArch({ font: null, headline: copy.headlineText, fd: footerData })
  const day = (d, i) => {
    const photo = images?.[i + 1]?.url || '', name = dayName(d.day)
    return `<div class="${i === days.length - 1 ? '' : 'w1wf-gap'}" style="margin-bottom:${i === days.length - 1 ? 0 : 64}px;">
      ${photo ? `<div style="line-height:0;font-size:0;">${dayImgUrls[i]
        ? `<img src="${dayImgUrls[i]}" alt="${name}" width="${600 - 2 * SIDE}" style="width:100%;height:auto;display:block;border:0;outline:none;"/>`
        : framed(photo, crops[i], DAY_W, DAY_H)}</div>${gap(24)}` : ''}
      ${words.label(name, true)}${gap(16)}
      ${timetable(d.moments, { label, ink, rule })}
    </div>`
  }
  const closingPhoto = images?.[days.length + 1]?.url || ''
  /* The workflow writes the booking link as markdown: [www.site.com](https://…). */
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Phone sides and sizes on a real phone only. At 600 an inbox pane a little
     narrower than the email took them too, and its text ran close to the edge. */
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w2wf-time       { width:112px!important; padding-right:8px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the logo, the photo in its arch and the headline, one picture -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${heroUrl}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : archHero({ a, photoUrl: heroUrl, crop: heroCrop, logoUrl: client?.logoUrl || '', clientName: client?.name || '' })}</div>

  <!-- INTRO, then the button into the itinerary -->
  ${copy.bodyText ? row(40, words.intro(br(copy.bodyText))) : ''}
  ${copy.introCtaText ? row(28, button(copy.introCtaText, introBtnImgUrl)) : ''}
  ${gap(48)}

  <!-- BODY BLOCK 1: the panel that opens the days -->
  ${(copy.bodyBlock1Title || copy.bodyBlock1) ? `${row(40, `${copy.bodyBlock1Title ? words.heading(copy.bodyBlock1Title) : ''}${copy.bodyBlock1Title && copy.bodyBlock1 ? gap(16) : ''}${copy.bodyBlock1 ? words.body(br(copy.bodyBlock1)) : ''}`, { bottom: 40, bg: panel })}${days.length ? gap(48) : ''}` : ''}

  <!-- THE DAYS: a wide photo, the day's name, then its times -->
  ${days.length ? `${row(0, days.map(day).join(''))}${gap(closingPhoto ? 48 : 8)}` : ''}

  <!-- ONE MORE PHOTO, edge to edge -->
  ${closingPhoto ? `<div style="line-height:0;font-size:0;background-color:${pageBg};">${closingImgUrl
    ? `<img src="${closingImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>`
    : framed(closingPhoto, crops[days.length] || '', WIDE_W, WIDE_H)}</div>` : ''}

  <!-- BODY BLOCK 2, the closing line, the button, then the code reminder -->
  ${copy.bodyBlock2Title ? row(48, words.heading(copy.bodyBlock2Title)) : ''}
  ${copy.bodyBlock2 ? row(copy.bodyBlock2Title ? 16 : 48, words.body(br(copy.bodyBlock2))) : ''}
  ${copy.closingLine ? row(28, words.closing(br(copy.closingLine))) : ''}
  ${copy.ctaText ? row(28, button(copy.ctaText, btnImgUrl)) : ''}
  ${reminder ? row(24, `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;color:${muted};text-align:center;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, words.rule())}
  <!-- FOOTER in the darkest brand colour, as Email 8's: the even emails end dark, the odd ones light -->
  ${darkWfFooter({ client, footerData, footColour, footLogoUrl, sidePad: SIDE, secondary })}

</td></tr></table>
</body></html>`
}

/* ── WEEK 2 WF ─────────────────────────────────────────────────────────────
   An exact duplicate of Week 1 WF (id 31), kept as its own function on
   purpose: email templates diverge fast, and a shared one would mean every
   Week 2 tweak risks Week 1. Verified byte-identical output to Week 1 WF for
   the same inputs at the time of cloning. Design changes come later.        */
function buildTemplateWeek2WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoRight=200, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  img5Scale=1, img5X=0, img5Y=0,
  btnImgUrl = null, introBtnImgUrl = null, dayImgUrls = [], dayImgMobUrls = [], closingImgUrl = null,
  arch = null, newLook = false, footLogoUrl = null, footColour = null,     // the December 2026 design, see buildWeek2Look
}) {
  /* Pictures from before the new design keep the layout they were made for, to
     the byte, or an email already pushed would read as changed. */
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || closingImgUrl || dayImgUrls.some(Boolean))) return buildWeek2Look({
    client, copy, images, footerData, isHeroGenerated, arch, dayImgUrls, closingImgUrl, btnImgUrl, introBtnImgUrl, footLogoUrl, footColour, heroCrop: wfCrop(heroX, heroY, heroScale),
    crops: [wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale), wfCrop(img5X, img5Y, img5Scale)],
  })
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* One photo per moment, Sub 1–5. The copy decides how many moments there are,
     so the count is read off the copy and the extra slots simply go unused. */
  const momentImgs = [1,2,3,4,5].map(i => images?.[i]?.url || '')
  const momentTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
    wfCrop(img4X, img4Y, img4Scale),
    wfCrop(img5X, img5Y, img5Scale),
  ]

  const body    = (copy.bodyText || '').replace(/\n/g, '<br>')
  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const bodyBlock1 = (copy.bodyBlock1  || '').replace(/\n/g, '<br>')
  const bodyBlock2 = (copy.bodyBlock2  || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint = _mix(secondary, 0.16)
  /* Stronger than cardTint so the rule reads against it, weaker than the title
     so it stays a divider rather than a second line of emphasis. */
  const momentRule = _mix(secondary, 0.40)

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  /* The arch puts the logo above the photo on the page background, so it keeps
     its own colours and the text fallback is dark, not white. */
  const logoOnPage = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:16px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${textCol};">${client?.name||''}</div>`

  const introCta = copy.introCtaText || ''

  const moments = Array.isArray(copy.moments) ? copy.moments.filter(m => m && (m.label || m.momentCopy)) : []

  /* The itinerary reads as days, not moments: "Day One, Afternoon" and
     "Day One, Evening" are one card. The part before the comma names the
     day, the part after it is the moment's own title inside the card. A label
     with no comma is a day of its own. */
  const days = []
  for (const m of moments) {
    const [dayPart, ...rest] = String(m.label || '').split(',')
    const day = dayPart.trim() || `Day ${days.length + 1}`
    const time = rest.join(',').trim()
    let card = days.find(dd => dd.day.toLowerCase() === day.toLowerCase())
    if (!card) { card = { day, moments: [] }; days.push(card) }
    card.moments.push({ time, copy: m.momentCopy || '' })
  }
  /* "Day One" becomes the chip's "Day 1"; anything else is shown as written. */
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5 }
  const chipText = (day) => day.replace(/\b(one|two|three|four|five)\b/i, w => WORDS[w.toLowerCase()])

  /* One photo per day, Sub 1 upward; whatever slot follows the last day is the
     photo above the closing paragraph. */
  const dayImgs = days.map((_, i) => momentImgs[i] || '')
  const dayTf   = days.map((_, i) => momentTf[i])
  const closingImg = momentImgs[days.length] || ''

  const THUMB_W = 200
  const dayCard = (card, i) => {
    /* The photo is as tall as this day's copy, both live and in the bake. */
    const THUMB_H = week2DayPhotoHeight(card)
    const img = dayImgUrls[i] || ''
    const live = dayImgs[i]
    const mob = dayImgMobUrls[i] || ''
    /* Beside the copy the photo matches its height; above the copy on a phone
       it has no reason to, so a square crop takes over there. Swapped by
       display rather than by CSS cropping, which phone mail clients honour. */
    const photo = img
      ? `<img class="${mob ? 'w2wf-thumb-desk' : ''}" src="${img}" alt="" width="${THUMB_W}" style="width:100%;max-width:${THUMB_W}px;height:auto;display:block;border:0;outline:none;"/>${mob
          ? `<img class="w2wf-thumb-mob" src="${mob}" alt="" width="${THUMB_W}" style="display:none;width:100%;max-width:100%;height:auto;border:0;outline:none;"/>`
          : ''}`
      : live
        ? `<div class="w2wf-daybox" style="position:relative;width:100%;height:${THUMB_H}px;overflow:hidden;border-radius:16px;"><img src="${live}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${dayTf[i]}"/></div>`
        : `<div class="w2wf-daybox" style="width:100%;height:${THUMB_H}px;background:${pillBg};border-radius:16px;"></div>`
    return `<div class="w2wf-daycard" style="background-color:${cardTint};border:1px solid ${cardBorder};border-radius:16px;padding:12px;margin-top:${i ? 14 : 0}px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td class="w2wf-daythumb" width="${THUMB_W}" valign="top" style="width:${THUMB_W}px;line-height:0;font-size:0;">${photo}</td>
          <td class="w2wf-daycopy" valign="top" style="padding:4px 4px 4px 18px;">
            <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:6px 14px;">
              <span style="font-family:Arial,sans-serif;font-size:14px;line-height:14px;font-weight:600;color:#3A3A3A;letter-spacing:.02em;">${chipText(card.day)}</span>
            </td></tr></table>
            ${card.moments.map((m, k) => `
            ${m.time ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};margin-top:${k ? 18 : 14}px;">${m.time}</div>` : ''}
            ${m.copy ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};margin-top:${m.time ? 4 : (k ? 18 : 14)}px;">${m.copy}</div>` : ''}`).join('')}
          </td>
        </tr>
      </table>
    </div>`
  }

  const daysHtml = days.length ? `
  <div class="w2wf-section" style="padding:18px 24px 0;background-color:${pageBg};">
    ${days.map(dayCard).join('')}
  </div>` : ''

  /* Three separate lines, each in its own place: the body block is the
     paragraph after the days, the closing line follows it in the body, and
     only the code reminder goes into the footer. */
  const closingPara = bodyBlock2
  const leadLine    = footerLine

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400;1,700&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w2wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* The baked buttons go edge to edge on a real phone only. At the 600px
     breakpoint a desktop viewer whose email pane is 600 wide or less (GHL's
     preview among them) took the phone rule and stretched the 343px button to
     full width. Phones are 360-430px wide, so 480 leaves desktop at 343. */
  @media only screen and (max-width:480px){
    .w2wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w2wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w2wf-hero     { height:560px!important; }
    /* The system fills a button edge to edge on a phone and lets it hug its
       label on desktop; only the left/right padding differs. */
    .w2wf-btnwrap  { width:100%!important; }
    .w2wf-cta      { padding:12px 20px!important; }
    /* On a phone the day photo sits above its copy rather than beside it.
       Gmail strips this block; there the card stays 552 wide and the photo
       keeps its 200px column, which still reads. */
    .w2wf-daythumb { display:block!important; width:100%!important; }
    /* The desktop photo is baked as tall as that day's copy, which would make
       it enormous once it goes full width here. Holding the old 200x260 shape
       keeps the phone looking as it always did, however tall the bake is. */
    .w2wf-daythumb img { max-width:100%!important; height:auto!important; }
    /* The square crop takes the phone. The wide one only carries the -desk
       class when a square one exists, so it is never hidden with nothing behind it. */
    .w2wf-thumb-desk { display:none!important; }
    .w2wf-thumb-mob  { display:block!important; }
    /* The unbaked preview box turns square on a phone for the same reason. */
    .w2wf-daybox   { height:auto!important; aspect-ratio:1/1!important; }
    .w2wf-daycopy  { display:block!important; width:100%!important; padding:14px 4px 4px!important; }
    .w2wf-h3       { font-size:20px!important; line-height:30px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w2wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: the logo on the page background, then an arch-topped photo with
       the headline over its foot. Fluid (max-width, not width) so the card
       still lays out at the phone's own width — see CRITIQUE.md #1. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a></div>`
    : `<div style="padding:${logoTop}px 32px 18px;text-align:center;background-color:${pageBg};line-height:normal;">${logoOnPage}</div>
  <div style="line-height:0;font-size:0;padding:0 36px;background-color:${pageBg};">
    <div class="w2wf-hero" style="position:relative;width:100%;max-width:528px;height:680px;margin:0 auto;border-radius:999px 999px 0 0;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 50%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" height="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;height:100%;border-collapse:collapse;">
          <tr><td valign="bottom" align="center" style="vertical-align:bottom;text-align:center;padding:0 ${textLeft}px ${textTop}px;line-height:normal;">
            <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.12;text-shadow:0 2px 10px rgba(0,0,0,.3);display:inline-block;max-width:360px;">${copy.headlineText||''}</div>
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- INTRO LINE — sets up the itinerary, no selling -->
  ${body ? `<div class="w2wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;">${body}</div>
  </div>` : ''}

  <!-- INTRO CTA — into the itinerary. Week 2 has no field of its own for the
       hero pill, so this one falls back to the email's CTA when left blank. -->
  ${introCta ? `<div class="w2wf-section" style="padding:22px 48px 0;background-color:${pageBg};text-align:center;">
    ${introBtnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2wf-btn-img" src="${introBtnImgUrl}" alt="${introCta}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w2wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w2wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${introCta} &rarr;</a></td></tr></table>`}
  </div>` : ''}


  ${days.length ? `<div class="w2wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div style="height:1px;background-color:${cardBorder};line-height:1px;font-size:0;">&nbsp;</div>
  </div>` : ''}

  <!-- BODY BLOCK 1 — between the rule and the first day, where the chip was -->
  ${copy.bodyBlock1Title ? `<div class="w2wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="w2wf-h3" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;text-transform:uppercase;color:${secondary};">${copy.bodyBlock1Title}</div>
  </div>` : ''}
  ${bodyBlock1 ? `<div class="w2wf-section" style="padding:${copy.bodyBlock1Title ? 12 : 26}px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;">${bodyBlock1}</div>
  </div>` : ''}

  <!-- THE DAYS — one card each: the photo, the day chip, then that day's moments -->
  ${daysHtml}

  <!-- ONE MORE PHOTO, full width, then the paragraph that closes the itinerary -->
  ${closingImg ? `<div class="w2wf-section" style="padding:26px 24px 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${closingImgUrl
      /* Baked at 552x306 with the corners in the PNG, so it keeps that shape in
         every client and at any width. */
      ? `<img src="${closingImgUrl}" alt="" width="552" style="width:100%;max-width:552px;height:auto;display:block;border:0;outline:none;"/>`
      /* Before baking: the same frame, cropped live with the slider for its slot. */
      : `<div style="position:relative;width:100%;max-width:552px;aspect-ratio:552/306;overflow:hidden;border-radius:16px;"><img src="${closingImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${momentTf[days.length] || ''}border:0;outline:none;"/></div>`}
  </div>` : ''}
  <!-- BODY BLOCK — its title at H3, as Emails 6 and 8, then the paragraph -->
  ${copy.bodyBlock2Title ? `<div class="w2wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="w2wf-h3" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;text-transform:uppercase;color:${secondary};">${copy.bodyBlock2Title}</div>
  </div>` : ''}
  ${closingPara ? `<div class="w2wf-section" style="padding:${copy.bodyBlock2Title ? 12 : 26}px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;">${closingPara}</div>
  </div>` : ''}

  <!-- CLOSING LINE — its own line under the block, before the CTA -->
  ${closing ? `<div class="w2wf-section" style="padding:${(copy.bodyBlock2Title || closingPara) ? 16 : 26}px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;color:${mutedTextCol};line-height:24px;">${closing}</div>
  </div>` : ''}

  ${copy.ctaText ? `<div class="w2wf-section" style="padding:22px 48px 8px;background-color:${pageBg};text-align:center;">
    ${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w2wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w2wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w2wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${copy.ctaText} &rarr;</a></td></tr></table>`}
  </div>` : ''}

  <div style="padding-top:18px;background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ── WEEK 3 WF ─────────────────────────────────────────────────────────────
   Starts as an exact duplicate of Week 1 WF (id 31). Its own function from
   the outset so the guest-reviews design can diverge without touching Week 1.
   Verified byte-identical output to Week 1 WF at the time of cloning.      */
/* Email 3 WF's baked bottom button keeps its 28px type and gets clear space
   either side: the canvas grows to the label plus 56px a side instead of the
   type shrinking to fit 600. It shows at the same 343/600 scale as every other
   baked button, so the type reads the same size and only the button widens,
   capped at the 552px content width. Arial bold runs about 0.6em a character;
   the arrow and its space count. Email 3 only for now, on trial. */
function w3BtnCanvas(label) {
  const len = String(label || '').replace(/<[^>]*>/g, '').length + 2
  return Math.max(600, Math.ceil(len * 28 * 0.6 + 2 * 56))
}
const w3BtnShown = (label) => Math.min(552, Math.round(w3BtnCanvas(label) * 343 / 600))

/* Email 3 WF's hero pill: the largest type, up to the design size, at which the
   label stays on one line in the width the hero gives it (Arial bold runs about
   0.6em a character). The CTA is "Experience [Client] for yourself", far longer
   than the pill was drawn for, and wrapped to two lines it read as a box. Only
   a label too long even at the floor size wraps. */
function w3PillFit(label, avail, maxFs, pad, floor) {
  const len = String(label || '').replace(/<[^>]*>/g, '').length || 1
  const fs = Math.min(maxFs, Math.floor((avail - 2 * pad - 6) / (len * 0.6)))
  return fs >= floor ? { fs, wrap: false } : { fs: floor, wrap: true }
}

/* ─────────────────────────── Email 3 WF, the December 2026 design ──────────
   Guest notes: a large quotation mark and the headline painted on the header
   photo, then each review under a full-width photo of its own, the words left
   aligned on a desktop as on a phone. Same fields as before, every word of
   them. The header, the photos, the marks and the icons are pictures; every
   other word is live text. */
function buildWeek3Look({ client, copy, images, footerData, quote, isHeroGenerated, baked, btnImgUrl, footLogoUrl, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), label = readable([accent, secondary], pageBg)
  const SIDE = 48, SERIF = `Georgia,'Times New Roman',serif`, SANS = 'Arial,Helvetica,sans-serif'
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), url = (n) => images?.[n]?.url || ''
  const row = (top, html) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px 0;background-color:${pageBg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const caps = buttonCaps([copy.ctaText])
  const button = btnImgUrl
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : copy.ctaText ? squareButton(copy.ctaText, { fill: accent, color: wfButtonText(accent), caps, live: href }) : ''
  const notes = guestNotes(copy), plan = notePhotos(copy, (n) => !!url(n)), loves = stillTalk(copy, client?.name), c = dayColours(footerData, pageBg)
  const photo = (n, alt = '') => { const f = noteFrame(n, plan); return `<div style="line-height:0;font-size:0;">${baked.photos?.[n] ? `<img src="${baked.photos[n]}" alt="${alt}" width="${f.w}" style="width:100%;height:auto;display:block;border:0;outline:none;"/>` : framed(url(n), crops[n], f.w, f.h)}</div>` }
  const mark = baked.mark ? `<img src="${baked.mark}" alt="" width="${SMALL_MARK[0]}" height="${SMALL_MARK[1]}" style="width:${SMALL_MARK[0]}px;height:${SMALL_MARK[1]}px;display:block;border:0;outline:none;"/>` : smallMark(midTone(accent))
  const plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;')
  const note = ({ quote: said, name, stay }, i) => { const n = plan.notes[i]; return `${n ? photo(n) : ''}${row(n ? 28 : 0, `<div style="line-height:0;font-size:0;">${mark}</div>
    ${said ? `<div style="padding-top:14px;font-family:${SERIF};font-size:18px;line-height:28px;color:${ink};text-align:left;">${br(said)}</div>` : ''}
    ${name ? `<div style="padding-top:14px;font-family:${SERIF};font-size:20px;line-height:28px;font-style:italic;color:${ink};text-align:left;">${br(name)}</div>` : ''}
    ${stay ? `<div style="padding-top:${name ? 2 : 14}px;font-family:${SANS};font-size:14px;line-height:20px;color:${label};text-align:left;">${br(stay)}</div>` : ''}`)}${gap(i === notes.length - 1 ? 52 : 44)}` }
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const a = quote || layoutQuote({ photo: null, font: null, headline: copy.headlineText, cta: copy.ctaText, accent }), heading = copy.amenitiesHeadline || copy.bodyBlock2Title || ''

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w3g-day       { font-size:14px!important; line-height:20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the photo, with the mark and the headline painted on it -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${url(0)}" alt="${[plain(copy.headlineText), a.ctaTop != null && plain(copy.ctaText)].filter(Boolean).join('. ')}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : quoteHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '', cta: copy.ctaText, ctaUrl: href, fill: accent, color: wfButtonText(accent), caps })}</div>
  ${button && a.ctaTop == null ? row(40, button) : ''}

  <!-- THE NOTES: their title, then each guest's words under a photo -->
  ${notes.length || copy.bodyText ? `${row(button ? 48 : 44, `<div style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:${label};text-align:center;">${br(copy.sectionEyebrow || 'Testimonials')}</div>
    <div class="w1wf-h2" style="padding-top:10px;font-family:${SERIF};font-size:32px;line-height:38px;color:${ink};text-align:center;text-wrap:balance;">${br(copy.sectionHeadline || 'Hear From Our Guests')}</div>
    ${copy.bodyText ? `<div style="padding-top:10px;font-family:${SERIF};font-size:18px;line-height:28px;font-style:italic;color:${muted};text-align:center;text-wrap:balance;">${br(copy.bodyText)}</div>` : ''}`)}${gap(40)}` : ''}
  ${notes.map(note).join('')}

  <!-- WHAT THEY STILL TALK ABOUT: up to four things the guests themselves mention -->
  ${loves.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${c.band}" style="width:100%;border-collapse:collapse;background-color:${c.band};"><tr><td style="padding:42px 20px 44px;">
    <div style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${c.title};text-align:center;">What they still talk about</div>${gap(26)}
    <table role="presentation" align="center" width="${loves.length * 25}%" cellpadding="0" cellspacing="0" border="0" style="width:${loves.length * 25}%;margin:0 auto;border-collapse:collapse;"><tr>${loves.map((d, i) => `<td width="${Math.round(100 / loves.length)}%" align="center" valign="top" style="width:${Math.round(100 / loves.length)}%;padding:0 4px;text-align:center;vertical-align:top;"><div style="width:${DAY_ICON}px;margin:0 auto 12px;line-height:0;font-size:0;">${baked.icons?.[i]
      ? `<img src="${baked.icons[i]}" alt="" width="${DAY_ICON}" height="${DAY_ICON}" style="width:${DAY_ICON}px;height:${DAY_ICON}px;display:block;border:0;outline:none;"/>` : dayIcon(d.icon, c)}</div><div class="w3g-day" style="font-family:${SERIF};font-size:16px;line-height:24px;color:${c.label};text-align:center;">${d.label}</div></td>`).join('')}</tr></table>
  </td></tr></table>${gap(52)}` : ''}

  <!-- BODY BLOCK: its title, the rest of the photos in a row, its words -->
  ${heading ? `${row(0, `<div class="w1wf-h2" style="font-family:${SERIF};font-size:32px;line-height:38px;color:${ink};text-align:center;text-wrap:balance;">${br(heading)}</div>`)}${gap(28)}` : ''}
  ${plan.row.length === 1 ? photo(plan.row[0]) : plan.row.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>${plan.row.map((n, i, all) => `<td width="${(100 / all.length).toFixed(2)}%" valign="top" style="width:${(100 / all.length).toFixed(2)}%;vertical-align:top;padding:0 ${all.length === 2 ? (i ? 0 : 3) : [4, 2, 0][i]}px 0 ${all.length === 2 ? (i ? 3 : 0) : [0, 2, 4][i]}px;">${photo(n)}</td>`).join('')}</tr></table>` : ''}
  ${copy.bodyBlock2 ? row(plan.row.length ? 32 : 0, `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${muted};text-align:center;text-wrap:pretty;">${br(copy.bodyBlock2)}</div>`) : ''}
  ${copy.closingLine ? row(26, `<div class="w1wf-h3" style="font-family:${SERIF};font-size:24px;line-height:32px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${br(copy.closingLine)}</div>`) : ''}
  ${button ? row(28, button) : ''}
  ${reminder ? row(20, `<div style="font-family:${SANS};font-size:14px;line-height:20px;color:${muted};text-align:center;text-wrap:balance;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: muted, dividerColor: footerData?.bgColor || pageBg, sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(pageBg) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

function buildTemplateWeek3WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoRight=200, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null, introBtnImgUrl = null, gridImgUrl = null, heroMobileImgUrl = null, btnMobileImgUrl = null,
  img5Scale=1, img5X=0, img5Y=0, img6Scale=1, img6X=0, img6Y=0,
  quote = null, newLook = false, quoteBaked = {}, footLogoUrl = null,     // the December 2026 design, see buildWeek3Look
  before = null,                                                    // where everything stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || gridImgUrl)) return buildWeek3Look({
    client, copy, images, footerData, quote, isHeroGenerated, baked: quoteBaked, btnImgUrl, footLogoUrl,
    crops: [null, wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale), wfCrop(img5X, img5Y, img5Scale), wfCrop(img6X, img6Y, img6Scale)],
  })
  if (before) ({ textSize, textTop, textLeft, logoTop, logoSize, logoColor,
    heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale, img3X, img3Y, img3Scale, img4X, img4Y, img4Scale } = before)
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* The reviews are text only, so every sub-image goes to the photo grid below
     them: Sub 1-4, the four cells. */
  const gridImgs = [1,2,3,4].map(i => images?.[i]?.url || '')
  /* Each grid photo pans and zooms with its own Sub slider, top left to bottom right. */
  const gridTf = [wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale)]

  const setup   = (copy.bodyText || '').replace(/\n/g, '<br>')
  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const bodyBlock2 = (copy.bodyBlock2  || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint   = _mix(secondary, 0.16)
  const avatarTint = _mix(secondary, 0.34)

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  /* The picker means what it says on the hero too: Original is the logo file's
     own colours, White and Black are the filters. Same rule in the bake. */
  const heroLogoFilter = logoFilter
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${heroLogoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`

  /* Week 3 has no hero CTA field of its own, so the hero pill carries the
     email's one CTA. */
  const heroCta = copy.heroCtaText || copy.ctaText || ''
  /* Desktop gets the hero's own width; the phone is sized for a 375px screen. */
  const pillDesk = w3PillFit(heroCta, 600 - 2 * textLeft, 18, 24, 13)
  const pillPhone = w3PillFit(heroCta, 375 - 2 * textLeft, 20, 18, 15)

  /* Week 5's headline treatment: first word italic, the middle in heavy
     uppercase, the last word italic again — all in Lora. A two-word headline
     drops the italic tail, a one-word headline is just the uppercase line. */
  const hw = (copy.headlineText || '').trim().split(/\s+/).filter(Boolean)
  const hwFirst = hw.length >= 2 ? hw[0] : ''
  const hwLast  = hw.length >= 3 ? hw[hw.length - 1] : ''
  const hwMain  = hw.length >= 3 ? hw.slice(1, -1).join(' ') : hw.length === 2 ? hw[1] : hw[0] || ''

  const reviews = Array.isArray(copy.reviews) ? copy.reviews.filter(r => r && (r.quote || r.attribution || r.guestFirstName)) : []

  /* The section names itself when the copy does not. */
  const sectionLabel = copy.sectionEyebrow  || 'Testimonials'
  const sectionHead  = copy.sectionHeadline || 'Hear From Our Guests'
  /* The Body Block Title heads the photo grid — it is the one line of copy the
     workflow writes for this part of the email, so it beats a generic default.
     An explicit Amenities Headline still wins if one is set. */
  const amenHead     = copy.amenitiesHeadline || copy.bodyBlock2Title || 'Enjoy property amenities'
  const hasGrid      = gridImgs.some(Boolean)

  /* Five gold stars, drawn as text rather than images: no download, no blocked
     image, and it survives a client that strips background colours. */
  const stars = `<div style="font-family:Arial,sans-serif;font-size:17px;line-height:1;letter-spacing:.14em;color:#f5b301;">&#9733;&#9733;&#9733;&#9733;&#9733;</div>`

  /* The attribution arrives as one line — "Megan, Deluxe Dome stay, March 2026,
     via Airbnb". The initial and the platform are read off it rather than asking
     the workflow for separate fields, so nothing upstream has to change. */
  const initialOf = (s) => (String(s || '').trim().match(/[A-Za-z]/) || ['?'])[0].toUpperCase()
  /* A review arrives either as one attribution line — "Megan, Deluxe Dome stay,
     March 2026, via Airbnb" — or as its parts. Handle both: split the line where
     it is one, join the parts where they are separate. */
  const platformOf = (r) => {
    if (r.platform) return String(r.platform).trim()
    const m = String(r.attribution || '').match(/\bvia\s+([A-Za-z][A-Za-z .&'-]*)$/)
    return m ? m[1].trim() : ''
  }
  const bylineOf = (r) => {
    const parts = [r.guestFirstName, r.stayType, r.monthYear].map(x => String(x || '').trim()).filter(Boolean)
    if (parts.length) return parts.join(', ')
    return String(r.attribution || '')
      .replace(/,?\s*\bvia\s+[A-Za-z][A-Za-z .&'-]*$/, '').replace(/^[—–-]\s*/, '').trim()
  }

  /* **like this** inside a quote comes out bold. Whoever edits the copy picks
     the words to emphasise — the template does not guess, because deciding what
     to stress inside someone's verbatim review is an editorial call. Left
     unmarked, the quote renders exactly as written. */
  const emphasise = (t) => String(t || '')
    .replace(/\*\*(.+?)\*\*/g, '<strong style="font-weight:700;">$1</strong>')

  const reviewBlock = (review) => {
    const byline   = bylineOf(review)
    const platform = platformOf(review)
    return `<div class="w3wf-cardbox" style="background-color:${cardTint};border:1px solid ${cardBorder};border-radius:16px;padding:18px;margin-bottom:14px;">
      ${stars}
      ${review.quote ? `<div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;margin-top:12px;">&ldquo;${emphasise(review.quote)}&rdquo;</div>` : ''}
      ${byline ? `<table cellpadding="0" cellspacing="0" border="0" style="margin-top:16px;border-collapse:collapse;">
        <tr>
          <td width="38" valign="top" style="width:38px;padding-right:10px;">
            <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>
              <td width="44" align="left" valign="top" style="width:44px;"><div style="width:44px;height:44px;border-radius:50%;background:${avatarTint};font-family:Arial,sans-serif;font-size:16px;line-height:44px;font-weight:700;color:${textCol};text-align:center;">${initialOf(byline)}</div></td>
            </tr></table>
          </td>
          <td valign="middle" style="vertical-align:middle;">
            <div style="font-family:Arial,sans-serif;font-size:14px;color:${textCol};line-height:20px;">${byline}</div>
            <div style="font-family:Arial,sans-serif;font-size:12px;color:${faintTextCol};line-height:16px;margin-top:2px;">&#10003; Verified review${platform ? ` &middot; ${platform}` : ''}</div>
          </td>
        </tr>
      </table>` : ''}
    </div>`
  }

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w3wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w3wf-btn-img  { width:100%!important; max-width:100%!important; }
    /* The phone button image, where one was baked, in place of the desktop one. */
    .w3wf-btn-desk { display:none!important; }
    .w3wf-btn-mob  { display:block!important; }
  }
  @media only screen and (max-width:600px){
    .w3wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w3wf-hero     { height:560px!important; }
    /* The phone pill wraps rather than running off the screen: the CTA is
       "Experience [Client] for yourself", far longer than the 2-4 words this was
       sized for, and at 23px with 52px sides it overflowed the hero and was cut. */
    .w3wf-heroctabox { border-width:3px!important; }
    .w3wf-herocta  { padding:12px 18px!important; font-size:${pillPhone.fs}px!important; line-height:26px!important; white-space:${pillPhone.wrap ? 'normal' : 'nowrap'}!important; }
    .w3wf-hero-desk { display:none!important; }
    .w3wf-hero-mob  { display:block!important; }
    /* The desktop button is deliberately narrow — 420px with a 15px label.
       These put the phone back to full width at the old size, so nothing about
       the mobile button changes. */
    .w3wf-btnwrap  { width:100%!important; }
    .w3wf-cta      { padding:12px 28px!important; }
    .w3wf-cardbox  { padding:16px!important; }
    .wf-lora-h3    { font-size:20px!important; line-height:30px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w3wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO — same treatment as Week 1, but the photo arches into the page:
       large bottom corner radii instead of a straight cut. Outlook ignores
       border-radius and simply squares it off, which is fine. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img class="w3wf-hero-desk" src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>${heroMobileImgUrl ? `<img class="w3wf-hero-mob" src="${heroMobileImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:none;border:0;outline:none;"/>` : ''}</a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="w3wf-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            ${copy.headlineText ? `<div style="text-align:left;margin-top:${textTop + 210}px;">
              ${hwFirst ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize * 0.8)}px;font-style:italic;font-weight:400;color:#ffffff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.35);margin-bottom:2px;">${hwFirst}</div>` : ''}
              <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#ffffff;line-height:1.02;text-shadow:0 2px 20px rgba(0,0,0,.3);">${hwMain}${hwLast ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:capitalize;font-size:${Math.round(textSize * 0.9)}px;">${hwLast}</span>` : ''}</div>
            </div>` : ''}
            ${heroCta ? `<div style="margin-top:30px;">
              <table cellpadding="0" cellspacing="0" border="0" style="margin:0;max-width:100%;border-collapse:separate;"><tr><td class="w3wf-heroctabox" style="border:2px solid #ffffff;border-radius:999px;padding:0;background:rgba(0,0,0,0.32);">
                <a class="w3wf-herocta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:10px 24px;font-family:Arial,sans-serif;font-size:${pillDesk.fs}px;line-height:22px;font-weight:700;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:${pillDesk.wrap ? 'normal' : 'nowrap'};text-align:center;">${heroCta}</a>
              </td></tr></table>
            </div>` : ''}
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- TESTIMONIALS — chip, heading, then the setup line as the subhead -->
  ${reviews.length ? `<div class="w3wf-section" style="padding:34px 48px 0;text-align:center;background-color:${pageBg};">
    <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:6px 14px;">
      <span style="font-family:Arial,sans-serif;font-size:14px;line-height:14px;font-weight:600;color:#3A3A3A;letter-spacing:.02em;">${sectionLabel}</span>
    </td></tr></table>
    <div class="wf-lora-h3" style="font-family:'Lora',serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};margin-top:14px;">${sectionHead}</div>
    ${setup ? `<div class="mobile-body" style="font-family:Arial,sans-serif;font-size:15px;color:${mutedTextCol};line-height:1.6;margin-top:10px;">${setup}</div>` : ''}
  </div>` : ''}

  ${reviews.length ? `<div class="w3wf-section" style="padding:20px 24px 0;background-color:${pageBg};">
    ${reviews.map(reviewBlock).join('')}
  </div>` : ''}

  <!-- The photo grid: a heading, then four cells. A real table rather than
       inline-blocks — these are photos, so halving their width on a phone reads
       fine, and Outlook handles a table correctly. -->
  ${hasGrid ? `<!-- A rule closes off the reviews before the amenities heading opens
       the next section. A bordered div rather than <hr>, which Outlook styles
       on its own terms. -->
  <div class="w3wf-section" style="padding:32px 24px 0;background-color:${pageBg};">
    <div style="height:0;border-top:1px solid ${cardBorder};line-height:0;font-size:0;">&nbsp;</div>
  </div>

  <div class="w3wf-section" style="padding:26px 48px 0;text-align:center;background-color:${pageBg};">
    <div class="wf-lora-h3" style="font-family:'Lora',serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${amenHead}</div>
  </div>

  <div style="padding:18px 0 0;background-color:${pageBg};">
    ${gridImgUrl ? `<div style="line-height:0;font-size:0;"><img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></div>` : `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      ${[0, 2].map(row => `<tr>${[0, 1].map(col => {
        const g = gridImgs[row + col]
        /* No wrapper, no border: the grid runs edge to edge, so the outer sides
           carry no padding and only the gutter between the cells does. */
        const pad = col === 0 ? '0 3px 6px 0' : '0 0 6px 3px'
        return `<td width="50%" valign="top" style="width:50%;padding:${pad};line-height:0;font-size:0;">${g
          ? `<div style="width:100%;aspect-ratio:1/1;overflow:hidden;border-radius:12px;line-height:0;"><img src="${g}" alt="" style="width:100%;height:100%;display:block;border:0;outline:none;${gridTf[row + col]}"/></div>`
          : `<div style="width:100%;aspect-ratio:1/1;background:${pillBg};border-radius:12px;"></div>`}</td>`
      }).join('')}</tr>`).join('')}
    </table>`}
  </div>` : ''}

  <!-- BODY BLOCK — a title and the paragraph that follows the reviews -->
  ${bodyBlock2 ? `<div class="w3wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="mobile-body" style="font-family:Arial,sans-serif;font-size:15px;color:${textCol};line-height:1.7;">${bodyBlock2}</div>
  </div>` : ''}

  <!-- CLOSING LINE, then the single CTA, then the code reminder -->
  ${closing ? `<div class="w3wf-section" style="padding:16px 48px 0;background-color:${pageBg};">
    <div class="mobile-body" style="font-family:Arial,sans-serif;font-size:15px;color:${mutedTextCol};line-height:1.7;">${closing}</div>
  </div>` : ''}

  ${copy.ctaText ? `<div class="w3wf-section" style="padding:22px 48px 34px;background-color:${pageBg};text-align:center;">
    ${btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w3wf-btn-img${btnMobileImgUrl ? ' w3wf-btn-desk' : ''}" src="${btnImgUrl}" alt="${copy.ctaText}" width="${w3BtnShown(copy.ctaText)}" style="width:${w3BtnShown(copy.ctaText)}px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>${btnMobileImgUrl ? `<img class="w3wf-btn-mob" src="${btnMobileImgUrl}" alt="${copy.ctaText}" width="600" style="width:100%;max-width:600px;height:auto;display:none;margin:0 auto;border:0;outline:none;"/>` : ''}</a>`
      : `<table class="w3wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w3wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${copy.ctaText} &rarr;</a></td></tr></table>`}
  </div>` : ''}

  ${footerLine ? `<div class="w3wf-section" style="padding:0 48px 30px;background-color:${pageBg};text-align:center;">
    <div style="font-family:Arial,sans-serif;font-size:13px;color:${faintTextCol};line-height:1.6;">${footerLine}</div>
  </div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────────── Email 4 WF, the December 2026 design ──────────
   The area guide as one route: a line leaves the header photo, runs down the
   left past every place and comes back into the last photo. Same fields as
   before, every word of them. The header, the two curves, the photos and the
   rings are pictures; the straight part of the line is painted down a column,
   so it is as long as the words beside it, and every word below the header is live text. */
function buildWeek4Look({ client, copy, images, footerData, route, isHeroGenerated, baked, btnImgUrl, footLogoUrl, footColour, crops, endX, endY }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), label = readable([accent, secondary], pageBg), line = lineColour(accent)
  const SIDE = 48, SERIF = `Georgia,'Times New Roman',serif`, SANS = 'Arial,Helvetica,sans-serif'
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), url = (n) => images?.[n]?.url || ''
  const row = (top, html) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px 0;background-color:${pageBg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const pic = (src, w, live) => `<div style="line-height:0;font-size:0;">${src ? `<img src="${src}" alt="" width="${w}" style="width:100%;max-width:${w}px;height:auto;display:block;border:0;outline:none;"/>` : live}</div>`
  const caps = buttonCaps([copy.ctaText]), subhead = copy.sectionSubhead || copy.subhead || '', blocks = areaBlocks(copy)
  const button = btnImgUrl
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : copy.ctaText ? squareButton(copy.ctaText, { fill: accent, color: wfButtonText(accent), caps, live: href }) : ''
  const a = route || layoutRoute({ photo: null, font: null, headline: copy.headlineText })

  /* Every row is the same three columns, and the line is painted down the centre
     of the middle one, 56px from the left of 600, so it never steps sideways and
     a name on two lines leaves no gap. At a place the ring stands on it. Outlook
     on Windows cannot paint it, so there the plain rows carry it as a border. */
  const tr = (cells) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>${cells}</tr></table>`
  const lead = (inside = '&nbsp;') => `<td width="4%" style="width:4%;font-size:0;line-height:0;">&nbsp;</td><td class="w4r-line" width="10.67%" align="center" valign="top" style="width:10.67%;vertical-align:top;padding:${inside === '&nbsp;' ? 0 : 7}px 0 0;font-size:0;line-height:0;background-image:linear-gradient(${line},${line});background-size:2px 100%;background-position:center top;background-repeat:no-repeat;">${inside}</td>`
  const along = (html, { top = 0, bottom = 0, wide = false } = {}) => tr(`<!--[if mso]><td width="55" style="width:55px;font-size:0;line-height:0;">&nbsp;</td><td width="33" style="width:33px;border-left:2px solid ${line};font-size:0;line-height:0;">&nbsp;</td><![endif]--><!--[if !mso]><!-->${lead()}<!--<![endif]--><td width="85.33%" class="${wide ? '' : 'w4r-txt'}" valign="top" style="width:85.33%;vertical-align:top;padding:${top}px ${wide ? 0 : SIDE}px ${bottom}px 0;">${html}</td>`)
  const ring = baked.ring ? `<img src="${baked.ring}" alt="" width="${RING}" height="${RING}" style="width:${RING}px;height:${RING}px;display:block;margin:0 auto;border:0;outline:none;"/>` : `<div style="width:${RING}px;margin:0 auto;line-height:0;font-size:0;">${ringMark(line, pageBg)}</div>`
  const stop = ({ name, detail }, last) => tr(`${lead(ring)}<td width="85.33%" class="w4r-txt" valign="top" style="width:85.33%;vertical-align:top;padding:0 ${SIDE}px 0 0;"><div class="w4r-name" style="font-family:${SERIF};font-size:22px;line-height:32px;color:${ink};">${br(name)}</div></td>`)
    + along(detail ? `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${muted};">${br(detail)}</div>` : gap(2), { bottom: last ? 12 : 24 })
  const area = (b, i) => `${b.blockHeader ? along(`<div style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:${label};">${br(b.blockHeader)}</div>`, { top: i ? 28 : 12, bottom: 14 }) : along(gap(i ? 28 : 12))}
  ${url(i + 1) ? along(pic(baked.areas?.[i], AREA.w, framed(url(i + 1), crops[i + 1], AREA.w, AREA.h)), { bottom: 20, wide: true }) : ''}
  ${places(b.entries).map((p, k, all) => stop(p, k === all.length - 1)).join('')}`
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const alt = String(copy.headlineText || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w4r-txt       { padding-right:24px!important; }
    .w4r-name      { font-size:20px!important; }
    .w4r-line      { background-size:1.5px 100%!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the photo, the headline, and the line setting off -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${url(0)}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : routeHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '' })}</div>
  ${pic(baked.join, 600, joinCurve(a, line))}

  <!-- THE ROUTE: the subhead, then each area with its photo and its places -->
  ${subhead ? along(`<div class="w1wf-h3" style="font-family:${SERIF};font-size:24px;line-height:32px;font-style:italic;color:${ink};">${br(subhead)}</div>`, { top: 4, bottom: 20 }) : ''}
  ${blocks.map(area).join('')}
  ${pic(baked.back, 600, backCurve({ endX, line, page: pageBg, photo: !!url(4) }))}

  <!-- BACK TO THE STAY: the last photo, its title and paragraph, the one button -->
  ${url(4) ? pic(baked.last, 600, lastPhoto({ url: url(4), crop: crops[4], endX, endY })) : ''}
  ${copy.bodyBlock2Title ? row(url(4) ? 44 : 20, `<div class="w1wf-h2" style="font-family:${SERIF};font-size:32px;line-height:38px;color:${ink};text-align:center;text-wrap:balance;">${br(copy.bodyBlock2Title)}</div>`) : gap(20)}
  ${copy.bodyBlock2 ? row(16, `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${muted};text-align:center;text-wrap:pretty;">${br(copy.bodyBlock2)}</div>`) : ''}
  ${button ? row(28, button) : ''}
  ${reminder ? row(20, `<div style="font-family:${SANS};font-size:14px;line-height:20px;color:${muted};text-align:center;text-wrap:balance;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <!-- FOOTER in the darkest brand colour, as Email 8's: the even emails end dark, the odd ones light -->
  ${darkWfFooter({ client, footerData, footColour, footLogoUrl, sidePad: SIDE, secondary })}

</td></tr></table>
</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   WF — WEEK 4 · the local area guide
   A hero, then a few grouped recommendation blocks that alternate photo and
   text, then one bridge back to the property carrying the single CTA.

   Spec: TEMPLATE_SPEC.md · Mobile CSS: SHARED_MOBILE_CSS · DESIGN_SYSTEM.md
   Everything below the hero sits on a named design-system size.
   ══════════════════════════════════════════════════════════════════════════ */
function buildTemplateWeek4WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=40, textTop=36, textLeft=44,
  logoColor='original', logoTop=26, logoRight=200, logoSize=34,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null, introBtnImgUrl = null,
  cardsGenerated = [false, false, false], isStoryGenerated = false,
  img5X=0, img5Y=0,                                                 // the new design's line: where it stops in the last photo
  route = null, newLook = false, routeBaked = {}, footLogoUrl = null, footColour = null,     // the December 2026 design, see buildWeek4Look
  before = null,                                                    // where the logo and headline stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || isStoryGenerated)) return buildWeek4Look({
    client, copy, images, footerData, route, isHeroGenerated, baked: routeBaked, btnImgUrl, footLogoUrl, footColour, endX: END.x + img5X, endY: END.y + img5Y,
    crops: [null, wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale)],
  })
  if (before) ({ textSize, textTop, textLeft, logoTop, logoSize, logoColor,
    heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale, img3X, img3Y, img3Scale, img4X, img4Y, img4Scale } = before)
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* One photo per block, Sub 1-3, then Sub 4 for the bridge-back card. Once
     Generate Images has run, slots 1-3 hold the baked 528x220 crops and slot 4
     the baked 552x240 one; cardsGenerated / isStoryGenerated say so. */
  const blockImgs = [1, 2, 3, 4].map(n => images?.[n]?.url || '')
  const blockTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
    wfCrop(img4X, img4Y, img4Scale),
  ]

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const hex = String(pageBg).replace('#', '')
  const lum = hex.length >= 6
    ? (0.299 * parseInt(hex.slice(0,2),16) + 0.587 * parseInt(hex.slice(2,4),16) + 0.114 * parseInt(hex.slice(4,6),16))
    : 255
  const lightBg      = lum > 160
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const _mix = (c, amt) => {
    const h = String(c).replace('#','')
    if (h.length < 6) return pageBg
    const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16)
    const base = lightBg ? 255 : 26
    const m = (x) => Math.round(x * amt + base * (1 - amt))
    return `rgb(${m(r)},${m(g)},${m(b)})`
  }
  const cardTint = _mix(secondary, 0.18)
  const pillBg   = _mix(secondary, 0.10)

  const logoUrl = client?.logoUrl || ''
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoOnPage = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${textCol};">${client?.name||''}</div>`

  const subhead    = (copy.sectionSubhead || copy.subhead || '').replace(/\n/g, '<br>')
  const bridgeBack = (copy.bodyBlock2 || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const blocks = Array.isArray(copy.blocks)
    ? copy.blocks.filter(b => b && (b.blockHeader || b.entries)).slice(0, 3)
    : []

  /* One entry per line, written "Name — what it is". The name comes out bold
     on its own line, what it is beneath it in the muted colour, both 16/24 —
     Email 6's rows without the icon. An em dash, en dash or a spaced hyphen
     all count as the separator, since copy arrives typed as often as generated. */
  const entryHtml = (line, k) => {
    const m = /^(.*?)\s+[—–-]\s+(.*)$/.exec(String(line).trim())
    const name   = m ? m[1].trim() : String(line).trim()
    const detail = m ? m[2].trim() : ''
    return `<div style="margin-top:${k ? 16 : 10}px;">
        <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${name}</div>
        ${detail ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};margin-top:2px;">${detail}</div>` : ''}
      </div>`
  }

  /* One card per block: the photo across the top at its own proportions (no
     crop, so nothing to bake and nothing to drift), the block's name as the
     design system's chip, then the entries. */
  /* A short landscape band, 220 tall on desktop and 180 on a phone, whatever
     the photo's own shape. Cropped live for the preview; once baked, the PNG
     already is that shape and is shown plainly. */
  /* Each block opens with the three block photos as upright prints fanned to
     the right, a different one in front each time: block 1 leads with Sub 1,
     block 2 with Sub 2, block 3 with Sub 3. Front print 260x340, a clear
     portrait; the two behind step 40px right and 10px down and lose 20px of
     height each, so the stage is 340x340. Sized in percentages of that stage
     so it scales on a phone.
     Once baked, the whole fan is one PNG. Same numbers in week4wfStackHtml. */
  const STAGE_W = 340, STAGE_H = 340, PRINT_W = 260, STEP_X = 40, STEP_Y = 10, STEP_H = 20
  const stackOrder = (i) => [i, (i + 1) % 3, (i + 2) % 3]
  const photoHtml = (i, alt) => {
    const order = stackOrder(i).filter(k => blockImgs[k])
    if (!order.length) return `<div style="width:100%;max-width:${STAGE_W}px;aspect-ratio:${STAGE_W}/${STAGE_H};margin:0 auto;background:${pillBg};border-radius:14px;"></div>`
    if (cardsGenerated[i]) return `<img src="${blockImgs[i]}" alt="${alt || ''}" width="${STAGE_W}" height="${STAGE_H}" style="width:100%;max-width:${STAGE_W}px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
    const layers = order.map((k, depth) => ({ k, depth })).reverse().map(({ k, depth }) =>
      `<div style="position:absolute;left:${(depth * STEP_X / STAGE_W * 100).toFixed(2)}%;top:${(depth * STEP_Y / STAGE_H * 100).toFixed(2)}%;width:${(PRINT_W / STAGE_W * 100).toFixed(2)}%;height:${((STAGE_H - depth * STEP_H) / STAGE_H * 100).toFixed(2)}%;overflow:hidden;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,0.14);">
          <img src="${blockImgs[k]}" alt="${depth ? '' : (alt || '')}" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${blockTf[k]}"/>
        </div>`).join('')
    return `<div class="w4wf-fan" style="position:relative;width:100%;max-width:${STAGE_W}px;aspect-ratio:${STAGE_W}/${STAGE_H};margin:0 auto;">${layers}</div>`
  }

  /* A block sits on the page itself: the fan, the block's name as the design
     system's chip, then the entries as a bold name with its line beneath. */
  const blockCard = (block, i) => `<div class="w4wf-block" style="padding-top:${i ? 40 : 0}px;">
      <div style="line-height:0;font-size:0;">${photoHtml(i, block.blockHeader)}</div>
      <div style="padding-top:24px;">
        ${block.blockHeader ? `<div class="w4wf-h3" style="font-family:'Lora',Georgia,'Times New Roman',serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${block.blockHeader}</div>` : ''}
        ${String(block.entries || '').split('\n').map(l => l.trim()).filter(Boolean).map(entryHtml).join('')}
      </div>
    </div>`

  const blocksHtml = blocks.length ? `
  <div class="w4wf-section" style="padding:34px 48px 0;background-color:${pageBg};">
    ${blocks.map(blockCard).join('')}
  </div>` : ''

  /* The one CTA, in the design system's shape: 16/16, 12px top and bottom, hugging
     its label on desktop and filling the width on a phone. Black label, as Email 6. */
  const ctaButton = copy.ctaText
    ? (btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w4wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w4wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w4wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${copy.ctaText} &rarr;</a></td></tr></table>`)
    : ''

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400;1,700&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w4wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w4wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w4wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w4wf-hero      { height:600px!important; }
    .w4wf-herocard  { height:360px!important; }
    .w4wf-headline  { font-size:30px!important; }
    .w4wf-btnwrap  { width:100%!important; }
    .w4wf-cta      { padding:12px 20px!important; }
    .w4wf-bridgebox { height:200px!important; }
    .w4wf-h3       { font-size:20px!important; line-height:30px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w4wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- TOP BAR: the logo, and the CTA repeated as a plain link. Baked into the
       hero PNG, band and all, so once that exists this one would be a second
       copy of it. -->
  ${isHeroGenerated ? '' : `<div class="w4wf-section" style="padding:${logoTop}px 48px 18px;background-color:${pageBg};line-height:normal;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr>
        <td valign="middle" align="left" style="line-height:0;font-size:0;">${logoOnPage}</td>
        ${copy.ctaText ? `<td valign="middle" align="right"><a href="${copy.ctaUrl||'#'}" style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;color:${textCol};text-decoration:underline;">${copy.ctaText} &rsaquo;</a></td>` : ''}
      </tr>
    </table>
  </div>`}

  <!-- HERO: Week 6's treatment. A blurred, darkened copy of the photo makes
       the backdrop, a sharp framed card sits on it, and the subhead and the
       outlined button sit over the backdrop below the card. Laid out in flow
       rather than with fixed top offsets so it stays fluid — see
       CRITIQUE.md #1. Hero, so the serif and its sizes are exempt. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;"/></a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="w4wf-hero" style="position:relative;width:100%;max-width:600px;height:740px;margin:0 auto;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:-30px;left:-30px;width:calc(100% + 60px);height:calc(100% + 60px);object-fit:cover;object-position:calc(50% + ${heroX}px) calc(50% + ${heroY}px);filter:blur(36px) saturate(1.4) brightness(0.82);transform:scale(${Math.max(1.12, heroScale)});display:block;"/>`
        : `<div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(160deg,#7ab5d8,#6ba87a);"></div>`}
      <div style="position:relative;padding:22px 28px 0;line-height:normal;font-size:initial;">
        <div class="w4wf-herocard" style="position:relative;width:100%;height:480px;overflow:hidden;border-radius:20px;box-shadow:0 6px 40px rgba(0,0,0,0.3);border:2px solid rgba(255,255,255,0.55);">
          ${heroImg ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>` : ''}
          <div style="position:absolute;top:0;left:0;right:0;height:72%;background:linear-gradient(to bottom,rgba(0,0,0,0.52) 0%,rgba(0,0,0,0.16) 65%,rgba(0,0,0,0) 100%);"></div>
          <div style="position:absolute;top:0;left:0;right:0;padding:${textTop}px ${textLeft}px 0;line-height:normal;text-align:center;">
            <div class="w4wf-headline" style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.08;text-shadow:0 2px 16px rgba(0,0,0,.3);">${copy.headlineText||''}</div>
          </div>
        </div>
        ${subhead ? `<div style="padding:26px 16px 0;text-align:center;line-height:normal;">
          <div style="font-family:'Lora',Georgia,serif;font-size:17px;font-style:italic;line-height:1.6;color:#ffffff;text-shadow:0 1px 8px rgba(0,0,0,.25);">${subhead}</div>
        </div>` : ''}
        ${copy.ctaText ? `<div style="padding:20px 0 0;text-align:center;line-height:normal;">
          <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;display:inline-table;"><tr><td style="background:rgba(255,255,255,0.15);border:2px solid rgba(255,255,255,0.85);border-radius:100px;">
            <a href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:14px 44px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;letter-spacing:.03em;white-space:nowrap;">${copy.ctaText} &rarr;</a>
          </td></tr></table>
          <div style="margin-top:10px;line-height:0;font-size:0;text-align:center;"><div style="display:inline-block;width:1px;height:28px;background:rgba(255,255,255,0.65);vertical-align:top;"></div><div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:6px solid rgba(255,255,255,0.65);margin:0 auto;"></div></div>
        </div>` : ''}
      </div>
    </div>
  </div>`}

  <!-- THE AREA BLOCKS — one card each: the photo, the block's chip, the entries -->
  ${blocksHtml}

  <!-- BRIDGE BACK — a rule, the title, one more photo, the paragraph that turns
       the day out there back towards the stay, and the one CTA -->
  ${(blockImgs[3] || copy.bodyBlock2Title || bridgeBack) ? `<div class="w4wf-section" style="padding:34px 48px 0;background-color:${pageBg};">
    <div style="height:1px;background:${cardBorder};font-size:0;line-height:0;"></div>
  </div>` : ''}
  ${copy.bodyBlock2Title ? `<div class="w4wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="w4wf-h3" style="font-family:'Lora',Georgia,'Times New Roman',serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${copy.bodyBlock2Title}</div>
  </div>` : ''}
  ${blockImgs[3] ? `<div class="w4wf-section" style="padding:${copy.bodyBlock2Title ? 18 : 26}px 24px 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${isStoryGenerated
      ? `<img src="${blockImgs[3]}" alt="" width="552" height="240" style="width:100%;max-width:552px;height:auto;display:block;border-radius:16px;border:0;outline:none;"/>`
      : `<div class="w4wf-bridgebox" style="position:relative;width:100%;height:240px;overflow:hidden;border-radius:16px;"><img src="${blockImgs[3]}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${blockTf[3]}"/></div>`}
  </div>` : ''}
  ${bridgeBack ? `<div class="w4wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};">${bridgeBack}</div>
  </div>` : ''}
  ${ctaButton ? `<div class="w4wf-section" style="padding:24px 48px 0;background-color:${pageBg};text-align:center;">${ctaButton}</div>` : ''}

  <div style="padding-top:26px;background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ══════════════════════════════════════════════════════════════════════════
   WF — EMAIL 5 · the guest story
   A text-first header (logo, eyebrow, headline, subhead, button), the photo
   below it, the guest's story in full on a card, a three-photo mosaic, then
   the bridge back to booking. Everything below the header follows
   DESIGN_SYSTEM.md; the headline itself is hero copy and exempt.
   ══════════════════════════════════════════════════════════════════════════ */
/* ─────────────────────────── Email 5 WF, the December 2026 design ──────────
   One guest's story: the sun as a fine ring behind the header photo, the
   guest's own sentences beside photos of what they describe, two, one, two,
   one, one (storyParts shares them out between however many photos there are),
   then the bridge back, and the closing line on the last photo. Same fields as
   before, every word of them. The header, the photos, the icons and the last
   scene are pictures; every other word is live text. */
function buildWeek5Look({ client, copy, images, footerData, story, lastFit, isHeroGenerated, baked, btnImgUrl, footLogoUrl, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), label = readable([accent, secondary], pageBg)
  const SIDE = 48, SERIF = `Georgia,'Times New Roman',serif`, SANS = 'Arial,Helvetica,sans-serif'
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), url = (n) => images?.[n]?.url || ''
  const row = (top, html) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px 0;background-color:${pageBg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const capsRow = (t, top) => row(top, `<div style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:${label};text-align:center;">${br(t)}</div>`)
  const say = (t, align = 'center') => `<div style="font-family:${SERIF};font-size:18px;line-height:28px;color:${ink};text-align:${align};${align === 'center' ? 'text-wrap:balance;' : ''}">${br(t)}</div>`
  const caps = buttonCaps([copy.ctaText]), plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;').trim()
  const button = btnImgUrl
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : copy.ctaText ? squareButton(copy.ctaText, { fill: accent, color: wfButtonText(accent), caps, live: href }) : ''
  const s = storyParts(copy, (n) => !!url(n)), things = stayThings(copy, client?.name), who = byline(copy)
  const photo = (n) => { const f = storyFrame(n, s); return `<div style="line-height:0;font-size:0;">${baked.photos?.[n] ? `<img src="${baked.photos[n]}" alt="" width="${f.w}" style="width:100%;height:auto;display:block;border:0;outline:none;"/>` : framed(url(n), crops[n], f.w, f.h)}</div>` }

  /* The guest's quotation marks: one before the first word, one after the last, wherever those fall. */
  const spoken = { first: s.opener ? 'opener' : s.lead ? 'lead' : s.rows.length ? 'row' : 'tail', last: s.tail ? 'tail' : s.rows.length ? 'row' : s.lead ? 'lead' : 'opener' }
  const q = (t, part, { start = true, end = true } = {}) => `${spoken.first === part && start ? '&ldquo;' : ''}${t}${spoken.last === part && end ? '&rdquo;' : ''}`
  const col = (x, low, start, end) => `<td class="w7wf-col${low ? ' w7wf-low' : ''}" width="50%" valign="top" style="width:50%;vertical-align:top;padding:${low ? '56px 0 0 6px' : '0 6px 0 0'};">${photo(x.photo)}${x.words ? `<div class="w7wf-txt" style="padding:18px ${low ? `${SIDE - 8}px 0 8px` : `10px 0 ${SIDE - 8}px`};">${say(q(x.words, 'row', { start, end }), 'left')}</div>` : ''}</td>`
  const storyRow = (r, i, all) => {
    const start = i === 0, end = i === all.length - 1
    return `${gap(i ? 48 : 40)}${r.length === 2
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>${col(r[0], false, start, false)}${col(r[1], true, false, end)}</tr></table>`
      : `${photo(r[0].photo)}${r[0].words ? row(24, say(q(r[0].words, 'row', { start, end }))) : ''}`}`
  }
  const small = (n, each) => `<table role="presentation" align="center" width="${n * 25}%" cellpadding="0" cellspacing="0" border="0" style="width:${n * 25}%;margin:0 auto;border-collapse:collapse;"><tr>${Array.from({ length: n }, (_, i) => `<td width="${Math.round(100 / n)}%" align="center" valign="top" style="width:${Math.round(100 / n)}%;padding:0 4px;text-align:center;vertical-align:top;">${each(i)}</td>`).join('')}</tr></table>`
  const icon = (src, live) => `<div style="width:${DAY_ICON}px;margin:0 auto 12px;line-height:0;font-size:0;">${src ? `<img src="${src}" alt="" width="${DAY_ICON}" height="${DAY_ICON}" style="width:${DAY_ICON}px;height:${DAY_ICON}px;display:block;border:0;outline:none;"/>` : live}</div>`
  const under = (t, color) => `<div class="w7wf-day" style="font-family:${SERIF};font-size:16px;line-height:24px;color:${color};text-align:center;">${t}</div>`
  const tint = mix(accent, 0.1), reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const a = story || layoutStory({ photo: null, font: null, words: storyHead(copy), by: toldBy(copy), eyebrow: storyBrow(copy), under: storyUnder(copy) })

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w7wf-col      { display:block!important; width:100%!important; padding:0!important; }
    .w7wf-low      { padding-top:32px!important; }
    .w7wf-txt      { padding:18px 24px 0!important; }
    .w7wf-day      { font-size:14px!important; line-height:20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the first page of the story, the guest's first words over the photo -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${url(0)}" alt="${['A guest story', firstWords(copy), toldBy(copy) && `As told by ${toldBy(copy)}`].map(plain).filter(Boolean).join('. ')}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : storyHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '' })}</div>

  <!-- THE STORY: the lead-in, then the guest's own words beside what they describe -->
  ${copy.sectionEyebrow ? capsRow(copy.sectionEyebrow, 48) : ''}
  ${copy.bodyText ? row(copy.sectionEyebrow ? 12 : 48, `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${muted};text-align:center;text-wrap:balance;">${br(copy.bodyText)}</div>`) : ''}
  ${s.opener ? row(32, `<div class="w1wf-h2" style="font-family:${SERIF};font-size:32px;line-height:38px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${q(br(s.opener), 'opener')}</div>`) : ''}
  ${s.lead ? row(s.opener ? 14 : 28, say(q(s.lead, 'lead'))) : ''}
  ${s.rows.map(storyRow).join('')}
  ${s.tail ? row(s.rows.length ? 40 : 14, say(q(s.tail, 'tail'))) : ''}
  ${who ? row(24, `<div style="font-family:${SANS};font-size:18px;line-height:26px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${label};text-align:center;">${br(who)}</div>`) : ''}
  ${gap(56)}

  <!-- THE BRIDGE BACK: the stay itself, and up to four things in it -->
  ${s.room ? photo(s.room) : ''}
  ${copy.bodyBlock2Title ? row(s.room ? 40 : 0, `<div class="w1wf-h2" style="font-family:${SERIF};font-size:32px;line-height:38px;color:${ink};text-align:center;text-wrap:balance;">${br(copy.bodyBlock2Title)}</div>`) : ''}
  ${copy.bodyBlock2 ? row(copy.bodyBlock2Title ? 14 : s.room ? 28 : 0, `<div style="font-family:${SANS};font-size:16px;line-height:24px;color:${muted};text-align:center;text-wrap:pretty;">${br(copy.bodyBlock2)}</div>`) : ''}
  ${things.length ? `${gap(40)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${tint}" style="width:100%;border-collapse:collapse;background-color:${tint};"><tr><td style="padding:36px 20px 38px;">
    <div style="font-family:${SANS};font-size:16px;line-height:22px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:${readable([accent, secondary], tint)};text-align:center;">Part of their stay</div>${gap(24)}
    ${small(things.length, (i) => `${icon(baked.icons?.[i], dayIcon(things[i].icon, stayColours(accent, pageBg)))}${under(things[i].label, ink)}`)}
  </td></tr></table>` : gap(48)}

  <!-- THE END: the closing line on the last photo, or on its own, then the button -->
  ${s.last ? `<div style="line-height:0;font-size:0;">${baked.last ? `<img src="${baked.last}" alt="${plain(copy.closingLine)}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>` : lastScene({ l: lastFit || layoutLast({ photo: null, font: null, text: copy.closingLine }), url: url(s.last), crop: crops[s.last] })}</div>`
    : copy.closingLine ? row(things.length ? 48 : 0, `<div class="w1wf-h3" style="font-family:${SERIF};font-size:24px;line-height:32px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${br(copy.closingLine)}</div>`) : ''}
  ${button ? row(s.last ? 40 : 28, button) : ''}
  ${reminder ? row(20, `<div style="font-family:${SANS};font-size:14px;line-height:20px;color:${muted};text-align:center;text-wrap:balance;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: muted, dividerColor: footerData?.bgColor || pageBg, sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(pageBg) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

function buildTemplateWeek5WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoRight=200, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  btnImgUrl = null, introBtnImgUrl = null, gridImgUrl = null, heroMobileImgUrl = null,
  img4Scale=1, img4X=0, img4Y=0, img5Scale=1, img5X=0, img5Y=0, img6Scale=1, img6X=0, img6Y=0, img7Scale=1, img7X=0, img7Y=0,
  img8Scale=1, img8X=0, img8Y=0, img9Scale=1, img9X=0, img9Y=0,
  storyFit = null, lastFit = null, newLook = false, storyBaked = {}, footLogoUrl = null,     // the December 2026 design, see buildWeek5Look
  before = null,                                                    // where everything stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || gridImgUrl)) return buildWeek5Look({
    client, copy, images, footerData, story: storyFit, lastFit, isHeroGenerated, baked: storyBaked, btnImgUrl, footLogoUrl,
    crops: [null, wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale), wfCrop(img5X, img5Y, img5Scale), wfCrop(img6X, img6Y, img6Scale), wfCrop(img7X, img7Y, img7Scale), wfCrop(img8X, img8Y, img8Scale), wfCrop(img9X, img9Y, img9Scale)],
  })
  if (before) ({ textSize, textTop, textLeft, logoTop, logoSize, logoColor,
    heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale, img3X, img3Y, img3Scale } = before)
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* The story is text, so the sub-images make the mosaic under it: Sub 1 and
     Sub 2 side by side, Sub 3 wide beneath them. */
  const mosaic = [1, 2, 3].map(i => images?.[i]?.url || '')
  /* The editor's Left / Top / Zoom for each mosaic photo. The bake applies the
     same three transforms, so what is framed here is what gets baked. */
  const mosaicTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
  ]

  const leadIn     = (copy.bodyText    || '').replace(/\n/g, '<br>')
  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const bodyBlock2 = (copy.bodyBlock2  || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const subhead    = (copy.sectionSubhead || copy.subhead || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint = _mix(secondary, 0.16)

  /* Everything sits on the photo, as in Email 3, so the logo is forced white. */
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  /* The picker means what it says on the hero too: Original is the logo file's
     own colours, White and Black are the filters. Same rule in the bake. */
  const heroLogoFilter = logoFilter
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${heroLogoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`
  /* Email 5 carries no button on the hero photo (removed 2026-09-14); its one
     CTA is the button at the end of the email. */
  const heroCta = ''

  /* The attribution arrives as one line ("Dave, May 2026") or as its parts.
     Prefer the line; build it from the parts only when it is missing. */
  const attribution = String(copy.attribution || '').trim()
    || [copy.guestFirstName, copy.stayType, copy.storyDate].map(x => String(x || '').trim()).filter(Boolean).join(', ')
  /* The story arrives as one unbroken block. Paragraph breaks the writer put in
     (a blank line) are kept as written; when there are none, the account is
     split into paragraphs of about four sentences at sentence boundaries. The
     words are never touched — this is layout, not editing. */
  const storyParagraphs = (() => {
    const raw = String(copy.quote || '').trim()
    if (!raw) return []
    if (/\n\s*\n/.test(raw)) return raw.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)
    const sentences = raw.match(/[^.!?]+[.!?]+["'\u201d\u2019)\]]*\s*|[^.!?]+$/g) || [raw]
    if (sentences.length <= 5) return [raw]
    const per = 4, out = []
    for (let i = 0; i < sentences.length; i += per) out.push(sentences.slice(i, i + per).join('').trim())
    /* a one-sentence tail reads as a stray line; fold it into the paragraph before */
    if (out.length > 1 && (out[out.length - 1].match(/[.!?]/g) || []).length <= 1) out.splice(-2, 2, out.slice(-2).join(' '))
    return out
  })()
  const story = storyParagraphs.map(x => x.replace(/\n/g, '<br>'))
  const hasMosaic = mosaic.some(Boolean)

  /* The one CTA, in the design system's shape: 16/16, 12px top and bottom, hugging
     its label on desktop and filling the width on a phone via .w5wf-btnwrap. */
  const ctaButton = copy.ctaText
    ? (btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w5wf-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w5wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w5wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${copy.ctaText} &rarr;</a></td></tr></table>`)
    : ''

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w5wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w5wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w5wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w5wf-hero     { height:560px!important; }
    /* The phone shows the hero baked with the bigger pill. Clients that drop
       this block keep the desktop PNG, which is the safe fallback. */
    .w5wf-hero-desk { display:none!important; }
    .w5wf-hero-mob  { display:block!important; }
    .w5wf-headline { font-size:32px!important; line-height:38px!important; }
    .w5wf-btnwrap  { width:100%!important; }
    .w5wf-cta      { padding:12px 20px!important; }
    /* The story and the mosaic pull in tighter than the text sections on a
       phone: a 1,500-character quote in a 24+24+24 inset wraps too often. */
    .w5wf-story    { padding-left:16px!important; padding-right:16px!important; }
    .w5wf-cardbox  { padding:16px!important; }
    .w5wf-mosaic   { padding-left:12px!important; padding-right:12px!important; }
    .w5wf-mtop     { height:158px!important; }
    .w5wf-mwide    { height:202px!important; }
    .wf-lora-h3    { font-size:20px!important; line-height:30px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w5wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO — Email 3's treatment: the full-bleed photo with everything on it.
       Logo centred at the top, then the headline and the outlined pill,
       centred. The campaign eyebrow and subhead are not shown on the hero. Hero copy, so exempt from the design system;
       the pill is Email 3's exactly, and so is the bake. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;">
        <img class="w5wf-hero-desk" src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>
        ${heroMobileImgUrl ? `<img class="w5wf-hero-mob" src="${heroMobileImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:none;border:0;outline:none;"/>` : ''}
      </a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="w5wf-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            <div class="w5wf-herotext" style="text-align:center;margin-top:${textTop + 170}px;">
              ${copy.headlineText ? `<div class="w5wf-headline" style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;color:#ffffff;line-height:1.12;text-shadow:0 2px 20px rgba(0,0,0,.3);">${copy.headlineText}</div>` : ''}
              ${heroCta ? `<div style="margin-top:26px;">
                <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;border-collapse:separate;"><tr><td style="border:2px solid #ffffff;border-radius:999px;padding:0;">
                  <a class="w5wf-herocta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:10px 28px;font-family:Arial,sans-serif;font-size:18px;line-height:22px;font-weight:700;color:#ffffff!important;-webkit-text-fill-color:#ffffff;text-decoration:none!important;white-space:nowrap;">${heroCta}</a>
                </td></tr></table>
              </div>` : ''}
            </div>
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- LEAD-IN — the chip names the section, then the line that hands over to the guest -->
  ${(copy.sectionEyebrow || leadIn) ? `<div class="w5wf-section" style="padding:34px 48px 0;text-align:center;background-color:${pageBg};">
    ${copy.sectionEyebrow ? `<table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:6px 14px;">
      <span style="font-family:Arial,sans-serif;font-size:14px;line-height:14px;font-weight:600;color:#3A3A3A;letter-spacing:.02em;">${copy.sectionEyebrow}</span>
    </td></tr></table>` : ''}
    ${leadIn ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};margin-top:${copy.sectionEyebrow ? 16 : 0}px;">${leadIn}</div>` : ''}
  </div>` : ''}

  <!-- THE STORY — the guest's account in full on a soft card, attribution beneath -->
  ${story.length ? `<div class="w5wf-section w5wf-story" style="padding:22px 24px 0;background-color:${pageBg};">
    <div class="w5wf-cardbox" style="background-color:${cardTint};border:1px solid ${cardBorder};border-radius:16px;padding:24px;">
      ${story.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
      ${attribution ? `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;color:${mutedTextCol};margin-top:16px;">&mdash; ${attribution}</div>` : ''}
    </div>
  </div>` : ''}

  <!-- MOSAIC — two photos side by side, one wide beneath, inset 24px each side
       so the whole block is 552 wide and 552 tall: a square. Baked as one PNG
       when generated; the live table mirrors its geometry (273+6+273 across,
       240 over 306 down) so nothing moves when Generate Images runs. -->
  ${hasMosaic ? `<div class="w5wf-mosaic" style="padding:26px 24px 0;background-color:${pageBg};">
    ${gridImgUrl ? `<div style="line-height:0;font-size:0;"><img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></div>` : `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr>
        ${[0, 1].map(c => `<td width="50%" valign="top" style="width:50%;padding:${c === 0 ? '0 3px 6px 0' : '0 0 6px 3px'};line-height:0;font-size:0;">${mosaic[c]
          ? `<div class="w5wf-mtop" style="width:100%;height:240px;overflow:hidden;border-radius:12px;"><img src="${mosaic[c]}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;border:0;outline:none;${mosaicTf[c]}"/></div>`
          : `<div class="w5wf-mtop" style="width:100%;height:240px;background:${pillBg};border-radius:12px;"></div>`}</td>`).join('')}
      </tr>
      <tr>
        <td colspan="2" valign="top" style="padding:0;line-height:0;font-size:0;">${mosaic[2]
          ? `<div class="w5wf-mwide" style="width:100%;height:306px;overflow:hidden;border-radius:12px;"><img src="${mosaic[2]}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;border:0;outline:none;${mosaicTf[2]}"/></div>`
          : `<div class="w5wf-mwide" style="width:100%;height:306px;background:${pillBg};border-radius:12px;"></div>`}</td>
      </tr>
    </table>`}
  </div>` : ''}

  <!-- SECOND HEADLINE + BODY BLOCK — from their story to your dates -->
  ${copy.bodyBlock2Title ? `<div class="w5wf-section" style="padding:32px 48px 0;text-align:center;background-color:${pageBg};">
    <div class="wf-lora-h3" style="font-family:'Lora',serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${copy.bodyBlock2Title}</div>
  </div>` : ''}
  ${bodyBlock2 ? `<div class="w5wf-section" style="padding:14px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};">${bodyBlock2}</div>
  </div>` : ''}

  <!-- CLOSING LINE, the CTA again, then the code reminder -->
  ${closing ? `<div class="w5wf-section" style="padding:16px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div>
  </div>` : ''}
  ${ctaButton ? `<div class="w5wf-section" style="padding:22px 48px 34px;background-color:${pageBg};text-align:center;">${ctaButton}</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────── point icons (Email 6 and any list that wants them) ───────────────
   Chosen by what each point says, and never repeated within one list: every
   point takes its best-matching icon that no earlier point has taken. One
   picker feeds both the on-screen SVG and the baked PNG, so the preview and
   the email cannot disagree. Stroke icons on a 24-unit grid. */
const WF_ICON_PATHS = {
  refund:   `<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5" /><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5" /><text x="12" y="15.4" font-family="Arial,sans-serif" font-size="9.5" font-weight="700" text-anchor="middle" stroke="none" fill="COLOUR">$</text>`,
  gift:     `<rect x="3" y="8" width="18" height="13" rx="1.5" /><path d="M3 12h18M12 8v13" /><path d="M12 8c-2.5 0-4.5-1.3-4.5-2.9C7.5 3.9 8.6 3 9.8 3c1.6 0 2.2 2.4 2.2 5zM12 8c2.5 0 4.5-1.3 4.5-2.9C16.5 3.9 15.4 3 14.2 3 12.6 3 12 5.4 12 8z" />`,
  percent:  `<circle cx="7.5" cy="7.5" r="2.4" /><circle cx="16.5" cy="16.5" r="2.4" /><path d="M18.5 5.5l-13 13" />`,
  tag:      `<path d="M3 3h8l10 10-8 8L3 11V3z" /><circle cx="8" cy="8" r="1.6" />`,
  package:  `<path d="M3 8l9-4.5L21 8v9l-9 4.5L3 17V8z" /><path d="M3 8l9 4.5L21 8M12 12.5v9" />`,
  apps:     `<rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />`,
  phone:    `<path d="M5 3.5h4l2 5-2.5 1.5a11 11 0 0 0 5.5 5.5L15.5 13l5 2v4a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z" />`,
  location: `<path d="M12 21.5s-6.5-6-6.5-11.5A6.5 6.5 0 0 1 18.5 10c0 5.5-6.5 11.5-6.5 11.5z" /><circle cx="12" cy="10" r="2.4" />`,
  clock:    `<circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" />`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" />`,
  home:     `<path d="M3.5 11L12 4l8.5 7" /><path d="M6 10v10h12V10" /><path d="M10 20v-6h4v6" />`,
  star:     `<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.8l6-.8z" />`,
  check:    `<path d="M5 12.5l4.5 4.5L19 7.5" />`,
}
/* Candidates for one point, most specific first. The order of the tests
   matters: a refund line often mentions booking, a code line often mentions
   saving, an add-on line often mentions the app. */
function wfIconCandidates(title, text) {
  const s = `${title || ''} ${text || ''}`.toLowerCase()
  if (/\b(refund|refunds|refunded|cancel|cancell?ation|money back|every dollar)\b/.test(s)) return ['refund', 'calendar', 'check']
  if (/\b(call|phone|ring|speak to|talk to|talk it through)\b/.test(s))                      return ['phone', 'clock', 'check']
  if (/\b(code|coupon|promo)\b/.test(s))                                                       return ['gift', 'tag', 'percent']
  if (/\b(discount|save|saving|savings|rate|price|pricing)\b/.test(s) || /\d+ ?% ?off/.test(s)) return ['percent', 'tag', 'gift']
  if (/\b(location|located|directions|address|map|minutes? from|drive from|downtown|nearby)\b/.test(s)) return ['location', 'home', 'check']
  if (/\b(add[- ]ons?|packages?|extras|upgrade)\b/.test(s))                                    return ['package', 'apps', 'star']
  if (/\b(app|guest app|online|website)\b/.test(s))                                            return ['apps', 'package', 'check']
  if (/\b(check[- ]in|check[- ]out|early|late|hour|hours)\b/.test(s))                          return ['clock', 'calendar', 'check']
  if (/\b(dates?|calendar|availability|nights?|weekend|midweek)\b/.test(s))                   return ['calendar', 'clock', 'check']
  if (/\b(stay|stays|dome|treehouse|cabin|tent|deck|hot tub|property)\b/.test(s))              return ['home', 'star', 'check']
  return ['check', 'star', 'home']
}
/* Icons for a whole list: each point's best candidate not already used; if
   every candidate is taken, the first icon of the set nobody has used yet. */
function wfPickIcons(points) {
  const used = new Set(), out = []
  for (const p of points || []) {
    const cands = wfIconCandidates(p?.title, p?.text)
    let key = cands.find(k => !used.has(k)) || Object.keys(WF_ICON_PATHS).find(k => !used.has(k)) || 'check'
    used.add(key); out.push(key)
  }
  return out
}
/* Every image in a welcome flow email is a link to the CTA, as in the weekly
   emails. Applied to the finished HTML rather than inside each template: an
   <img> not already inside an <a> is wrapped in one. The wrapper is inline
   and carries no size of its own, so nothing moves — an absolutely positioned
   photo stays positioned by its box, a block image stays a block. Images that
   a template already linked (heroes, buttons) are left as they are. */
function linkAllImages(html, href) {
  if (!html || !href) return html
  const out = []; let depth = 0, i = 0
  const tag = /<\/?a\b[^>]*>|<img\b[^>]*>/gi
  let m
  while ((m = tag.exec(html))) {
    const t = m[0]
    if (/^<a\b/i.test(t)) { depth++; continue }
    if (/^<\/a/i.test(t)) { depth = Math.max(0, depth - 1); continue }
    if (depth === 0) {
      out.push(html.slice(i, m.index), `<a href="${href}" style="text-decoration:none;border:none;outline:none;">`, t, '</a>')
      i = m.index + t.length
    }
  }
  out.push(html.slice(i))
  return out.join('')
}

const wfIconSvg = (key, colour, size = 24) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${colour}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block;">${(WF_ICON_PATHS[key] || WF_ICON_PATHS.check).replace(/COLOUR/g, colour)}</svg>`

/* ══════════════════════════════════════════════════════════════════════════
   WF — EMAIL 6 · book direct
   Hero with the logo, headline and subhead on the photo (no pill), the intro,
   three points each with a baked line icon, the cancellation policy in plain
   English, then the one CTA. Everything below the hero follows
   DESIGN_SYSTEM.md; the headline is hero copy and exempt.
   ══════════════════════════════════════════════════════════════════════════ */
/* ─────────────────────────── Email 6 WF, the December 2026 design ──────────
   Booking direct: a door hanger on a brass knob over the photo, with the logo,
   the headline and the offer on it; the intro and a button; the points beside
   numbered key fobs; three views of the place; the terms set out plainly. Same
   fields as before, every word of them. The header, the photos and the fobs are
   pictures; every other word is live text. */
function buildWeek6Look({ client, copy, images, footerData, hanger, isHeroGenerated, baked, btnImgUrl, introBtnImgUrl, footLogoUrl, footColour, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), label = readable([accent, secondary], pageBg)
  const SIDE = 48, SERIF = `Georgia,'Times New Roman',serif`, SANS = 'Arial,Helvetica,sans-serif'
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), url = (n) => images?.[n]?.url || ''
  /* Long web addresses typed into the copy break where they must, so a phone never scrolls sideways. */
  const row = (top, html) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px 0;background-color:${pageBg};overflow-wrap:anywhere;word-break:break-word;">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const caps = buttonCaps([copy.introCtaText, copy.ctaText]), plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;').trim()
  const button = (text, img) => img
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${img}" alt="${text}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : squareButton(text, { fill: accent, color: wfButtonText(accent), caps, live: href })
  const introText = (copy.introCtaText || copy.ctaText || '').trim(), list = points(copy), plan = views((n) => !!url(n)), rules = terms(copy)
  const photo = (n) => { const f = viewFrame(n, plan); return `<div style="line-height:0;font-size:0;">${baked.photos?.[n] ? `<img src="${baked.photos[n]}" alt="" width="${f.w}" style="width:100%;height:auto;display:block;border:0;outline:none;"/>` : framed(url(n), crops[n], f.w, f.h)}</div>` }
  const fobImg = (i) => `<div style="width:${FOB[0]}px;line-height:0;font-size:0;">${baked.fobs?.[i] ? `<img src="${baked.fobs[i]}" alt="" width="${FOB[0]}" height="${FOB[1]}" style="width:${FOB[0]}px;height:${FOB[1]}px;display:block;border:0;outline:none;"/>` : fob(i + 1)}</div>`
  const point = (p, i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td width="58" valign="middle" style="width:58px;vertical-align:middle;">${fobImg(i)}</td><td valign="middle" style="vertical-align:middle;">
      ${p.title ? `<div style="font-family:${SERIF};font-size:20px;line-height:28px;color:${ink};">${br(p.title)}</div>` : ''}${p.text ? `<div style="padding-top:4px;font-family:${SANS};font-size:16px;line-height:24px;color:${muted};">${br(p.text)}</div>` : ''}</td></tr></table>`
  const two = (a, b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td width="50%" valign="top" style="width:50%;padding:0 4px 0 0;vertical-align:top;">${photo(a)}</td><td width="50%" valign="top" style="width:50%;padding:0 0 0 4px;vertical-align:top;">${photo(b)}</td></tr></table>`
  const thin = `<div style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</div>`
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const a = hanger || layoutHanger({ photo: null, font: null, headline: copy.headlineText, subhead: copy.sectionSubhead || copy.subhead, band: bandColour(footerData) })

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the door hanger on its brass knob, over the photo -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${url(0)}" alt="${['A door hanger on a brass knob', copy.headlineText, copy.sectionSubhead || copy.subhead].map(plain).filter(Boolean).join('. ')}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : hangerHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '' })}</div>

  <!-- THE INTRO and the first button -->
  ${copy.bodyText ? row(46, `<div style="font-family:${SERIF};font-size:18px;line-height:28px;color:${ink};text-align:center;text-wrap:balance;">${br(copy.bodyText)}</div>`) : ''}
  ${introText ? row(28, button(introText, introBtnImgUrl || (introText === (copy.ctaText || '').trim() ? btnImgUrl : null))) : ''}

  <!-- THE POINTS, each beside a numbered key fob -->
  ${copy.sectionHeadline ? row(48, `<div style="font-family:${SANS};font-size:24px;line-height:30px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${label};text-align:center;text-wrap:balance;">${br(copy.sectionHeadline)}</div>`) : ''}
  ${list.map((p, i) => row(i ? 20 : (copy.sectionHeadline ? 26 : 48), point(p, i))).join('')}

  <!-- THREE VIEWS of the place -->
  ${plan.length ? gap(48) : ''}
  ${plan.length === 3 ? `${photo(plan[0])}${gap(8)}${two(plan[1], plan[2])}` : plan.length === 2 ? two(plan[0], plan[1]) : plan.length ? photo(plan[0]) : ''}

  <!-- THE TERMS, briefly -->
  ${copy.bodyBlock2Title ? row(48, `<div class="w1wf-h2" style="font-family:${SERIF};font-size:32px;line-height:38px;color:${ink};">${br(copy.bodyBlock2Title)}</div>${gap(18)}${thin}`) : ''}
  ${rules.map((t, i) => row(i || copy.bodyBlock2Title ? 22 : 48, `${t.name ? `<div style="font-family:${SERIF};font-size:18px;line-height:26px;color:${ink};">${br(t.name)}</div>` : ''}<div style="padding-top:${t.name ? 6 : 0}px;font-family:${SANS};font-size:16px;line-height:24px;color:${muted};">${br(t.text)}</div>${i < rules.length - 1 && rules[i + 1].name ? `${gap(22)}${thin}` : ''}`)).join('')}

  <!-- THE END: the closing line, the button, the reminder -->
  ${copy.closingLine ? row(44, `<div class="w1wf-h3" style="font-family:${SERIF};font-size:24px;line-height:32px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${br(copy.closingLine)}</div>`) : ''}
  ${copy.ctaText ? row(28, button(copy.ctaText, btnImgUrl)) : ''}
  ${reminder ? row(20, `<div style="font-family:${SANS};font-size:14px;line-height:20px;color:${muted};text-align:center;text-wrap:balance;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <!-- FOOTER in the darkest brand colour, as Email 8's: the even emails end dark, the odd ones light -->
  ${darkWfFooter({ client, footerData, footColour, footLogoUrl, sidePad: SIDE, secondary })}

</td></tr></table>
</body></html>`
}

function buildTemplateWeek6WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoRight=200, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  btnImgUrl = null, introBtnImgUrl = null, iconImgUrls = [], gridImgUrl = null, heroMobileImgUrl = null,
  img3Scale=1, img3X=0, img3Y=0,
  hanger = null, newLook = false, hangerBaked = {}, footLogoUrl = null, footColour = null,     // the December 2026 design, see buildWeek6Look
  before = null,                                                    // where everything stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || gridImgUrl || iconImgUrls?.some(Boolean))) return buildWeek6Look({
    client, copy, images, footerData, hanger, isHeroGenerated, baked: hangerBaked, btnImgUrl, introBtnImgUrl, footLogoUrl, footColour,
    crops: [null, wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale)],
  })
  if (before) ({ textSize, textTop, textLeft, logoTop, logoSize, logoColor,
    heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale } = before)
  const heroObj = images?.[0]; const heroImg = heroObj?.url || ''
  /* Two stays, Sub 1 and Sub 2, as the pair of tilted photo cards Week 3
     (weekly) uses. Sub 2 falls back to Sub 1 so one photo still makes a pair. */
  const stack1 = images?.[1]?.url || ''
  const stack2 = images?.[2]?.url || stack1
  const stackTf1 = wfCrop(img1X, img1Y, img1Scale)
  const stackTf2 = wfCrop(img2X, img2Y, img2Scale)

  const intro      = (copy.bodyText    || '').trim()
  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const policy     = (copy.bodyBlock2  || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const subhead    = (copy.sectionSubhead || copy.subhead || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const faintTextCol = lightBg ? '#8a8a8a' : '#a8a8a8'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  /* Everything on the hero sits on the photo, so the logo is forced white. */
  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  /* The picker means what it says on the hero too: Original is the logo file's
     own colours, White and Black are the filters. Same rule in the bake. */
  const heroLogoFilter = logoFilter
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${heroLogoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`

  /* The intro arrives as one or two paragraphs; a blank line is a break. */
  const introParas = intro ? intro.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => x.replace(/\n/g, '<br>')) : []

  const points = Array.isArray(copy.points) ? copy.points.filter(p => p && (p.title || p.text)).slice(0, 5) : []

  /* Small-caps eyebrow over each section: Body small, letter-spaced, muted. */
  const eyebrow = (t) => `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${mutedTextCol};">${t}</div>`

  /* One line icon per point, chosen from the point's own words and never
     repeated within the list (wfPickIcons),
     and drawn as SVG for the live preview. Gmail drops SVG and Outlook cannot
     draw shapes, so on Generate the same choice is baked to a small
     transparent PNG (iconImgUrls) and the PNG is what the email ships. */
  const iconKeys = wfPickIcons(points)
  const iconCell = (p, i) => iconImgUrls[i]
    ? `<img src="${iconImgUrls[i]}" alt="" width="32" height="32" style="width:32px;height:32px;display:block;border:0;outline:none;"/>`
    : wfIconSvg(iconKeys[i], secondary, 32)

  const pointRow = (p, i) => `<tr>
        <td width="32" valign="top" style="width:32px;padding:16px 0 16px;line-height:0;font-size:0;">${iconCell(p, i)}</td>
        <td valign="top" style="padding:16px 0 16px 14px;${i < points.length - 1 ? `border-bottom:1px solid ${cardBorder};` : ''}">
          ${p.title ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${p.title}</div>` : ''}
          ${p.text  ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};${p.title ? 'margin-top:2px;' : ''}">${p.text}</div>` : ''}
        </td>
      </tr>`

  /* The one CTA, in the design system's shape: 16/16, 12px top and bottom, hugging
     its label on desktop and filling the width on a phone. Black label, as Email 3. */
  const ctaBtnHtml = (label) => btnImgUrl
      ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w6wf-btn-img" src="${btnImgUrl}" alt="${label}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w6wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w6wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${label} &rarr;</a></td></tr></table>`

  const introCtaText = (copy.introCtaText || copy.ctaText || '').trim()
  const ctaButton = copy.ctaText ? ctaBtnHtml(copy.ctaText) : ''

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w6wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w6wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w6wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w6wf-hero     { height:560px!important; }
    .w6wf-headline { font-size:32px!important; line-height:38px!important; }
    .w6wf-btnwrap  { width:100%!important; }
    .w6wf-cta      { padding:12px 20px!important; }
    .w6wf-h3       { font-size:20px!important; line-height:30px!important; }
    .w6wf-hero-desk { display:none!important; }
    .w6wf-hero-mob  { display:block!important; }
    .w6wf-stack     { height:290px!important; }
    .w6wf-stackcard { height:250px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w6wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO — the full-bleed photo with the logo, headline and subhead on it,
       centred. No pill: the email's one CTA sits under the fine print. Hero
       copy, so exempt from the design system. -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img class="w6wf-hero-desk" src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>${heroMobileImgUrl ? `<img class="w6wf-hero-mob" src="${heroMobileImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:none;border:0;outline:none;"/>` : ''}</a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="w6wf-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 40px),74% calc(100% - 40px),68% 100%,0 100%);">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            <div class="w6wf-herotext" style="text-align:center;margin-top:${textTop + 170}px;">
              ${copy.headlineText ? `<div class="w6wf-headline" style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.12;text-shadow:0 2px 20px rgba(0,0,0,.3);">${copy.headlineText}</div>` : ''}
              ${subhead ? `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:28px;color:#ffffff;text-shadow:0 1px 8px rgba(0,0,0,.35);margin-top:16px;">${subhead}</div>` : ''}
            </div>
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- THE CTA UNDER THE HERO — the same button and the same label as the one
       at the foot of the email, so the reader can act before reading on. -->
  ${introCtaText ? `<div class="w6wf-section" style="padding:30px 48px 0;text-align:center;background-color:${pageBg};">
    ${ctaBtnHtml(introCtaText)}
  </div>` : ''}

  <!-- INTRO — centred under the button, as Week 1 -->
  ${introParas.length ? `<div class="w6wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    ${introParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-style:italic;text-align:center;color:${mutedTextCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
  </div>` : ''}

  <!-- THE POINTS — eyebrow, then one row per point: icon, bold title, one line -->
  ${points.length ? `<div class="w6wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    ${copy.sectionHeadline ? `<div class="w6wf-h3" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;text-transform:uppercase;color:${secondary};text-align:center;margin-bottom:6px;">${copy.sectionHeadline}</div>` : ''}
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin-top:${copy.sectionHeadline ? 4 : 0}px;">
      ${points.map(pointRow).join('')}
    </table>
  </div>` : ''}

  <!-- THE STAYS — two tilted photo cards (Week 3's element). Baked as one
       transparent PNG when generated; the live version below mirrors its
       geometry (600 stage, 272-wide cards at 28 and 296, tilted 3°) in
       percentages so the fluid card still lays out at the phone's width. -->
  ${stack1 ? `<div style="padding:30px 0 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${gridImgUrl
      ? `<img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>`
      : `<div class="w6wf-stack" style="position:relative;width:100%;max-width:600px;height:420px;margin:0 auto;">
      <div class="w6wf-stackcard" style="position:absolute;left:4.67%;top:24px;width:45.33%;height:372px;border-radius:20px;transform:rotate(-3deg);transform-origin:center center;box-shadow:4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:1;">
        <img src="${stack1}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${stackTf1}"/>
      </div>
      <div class="w6wf-stackcard" style="position:absolute;left:49.33%;top:24px;width:45.33%;height:372px;border-radius:20px;transform:rotate(3deg);transform-origin:center center;box-shadow:-4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:2;">
        <img src="${stack2}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${stackTf2}"/>
      </div>
    </div>`}
  </div>` : ''}

  <!-- THE FINE PRINT — eyebrow, then the policy in full -->
  ${(copy.bodyBlock2Title || policy) ? `<div class="w6wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    ${copy.bodyBlock2Title ? `<div class="w6wf-h3" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;text-transform:uppercase;color:${secondary};">${copy.bodyBlock2Title}</div>` : ''}
    ${policy ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};margin-top:${copy.bodyBlock2Title ? 12 : 0}px;">${policy}</div>` : ''}
  </div>` : ''}

  <!-- CLOSING LINE, then the one CTA -->
  ${closing ? `<div class="w6wf-section" style="padding:16px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div>
  </div>` : ''}
  ${ctaButton ? `<div class="w6wf-section" style="padding:26px 48px 34px;background-color:${pageBg};text-align:center;">${ctaButton}</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────────── Email 7 WF, the December 2026 design ──────────
   Midweek as a line: a tangle on Monday that has run out flat and calm by
   Tuesday. Same fields as before, every word of them, shared out between the
   five photos (midweekParts), so each photo sits with the sentences it shows.
   The header, the photos, the icons and the closing line are pictures; every
   other word is live text. */
function buildWeek7Look({ client, copy, images, footerData, midweek, isHeroGenerated, baked, btnImgUrl, introBtnImgUrl, footLogoUrl, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16), label = readable([accent, secondary], pageBg)
  const SIDE = 48            // the design system's side margin; 24 on a phone
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>')
  const row = (top, html, { bottom = 0 } = {}) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px ${bottom}px;background-color:${pageBg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const say = (t, align = 'center') => `<div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:28px;color:${ink};text-align:${align};${align === 'center' ? 'text-wrap:balance;' : ''}">${br(t)}</div>`
  const soft = (t) => `<div class="w1wf-h3" style="font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:32px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${br(t)}</div>`
  const introText = (copy.introCtaText || copy.ctaText || '').trim(), caps = buttonCaps([copy.introCtaText, copy.ctaText])
  const button = (text, img) => img
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${img}" alt="${text}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : squareButton(text, { fill: accent, color: wfButtonText(accent), caps, live: href })

  const subhead = copy.sectionSubhead || copy.subhead || '', parts = midweekParts(copy), day = midweekDay(copy), c = dayColours(footerData, pageBg)
  const alt = String(copy.headlineText || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;')
  const url = (n) => images?.[n]?.url || '', show = (n, frame) => `<div style="line-height:0;font-size:0;">${baked[n - 1]
    ? `<img src="${baked[n - 1]}" alt="" width="${frame.w}" style="width:100%;height:auto;display:block;border:0;outline:none;"/>`
    : framed(url(n), crops[n], frame.w, frame.h)}</div>`
  /* Two photos stand side by side, the second a step lower. One alone runs the full width. */
  const pair = url(1) && url(2), solo = url(1) ? 1 : url(2) ? 2 : 0, [left, right] = parts.pair
  const col = (n, text, low) => `<td class="w7wf-col${low ? ' w7wf-low' : ''}" width="50%" valign="top" style="width:50%;vertical-align:top;padding:${low ? '56px 0 0 6px' : '0 6px 0 0'};">${show(n, FRAMES.pair)}${text ? `<div class="w7wf-txt" style="padding:18px ${low ? `${SIDE - 8}px 0 8px` : `10px 0 ${SIDE - 8}px`};">${say(text, 'left')}</div>` : ''}</td>`
  const photoRow = (n, frame, text) => `${url(n) ? show(n, frame) : ''}${text ? row(url(n) ? 24 : 0, say(text)) : ''}`
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const a = midweek || layoutMidweek({ photo: null, font: null, headline: copy.headlineText })

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w7wf-col      { display:block!important; width:100%!important; padding:0!important; }
    .w7wf-low      { padding-top:32px!important; }
    .w7wf-txt      { padding:18px 24px 0!important; }
    .w7wf-day      { font-size:14px!important; line-height:20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the photo, the headline, and the line that settles across it -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${url(0)}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : midweekHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '', accent })}</div>

  <!-- SUBHEAD and the first button -->
  ${subhead ? row(44, soft(subhead)) : ''}
  ${introText ? row(28, button(introText, introBtnImgUrl || btnImgUrl)) : ''}

  <!-- BODY: its first paragraph, then the next sentences beside the pair of photos -->
  ${parts.lead ? row(48, say(parts.lead)) : ''}
  ${gap(36)}
  ${pair ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>${col(1, left)}${col(2, right, true)}</tr></table>`
    : photoRow(solo || 1, FRAMES.wide, [left, right].filter(Boolean).join(' '))}
  ${parts.tail ? row(40, say(parts.tail)) : ''}
  ${gap(56)}

  <!-- A DAY HERE: up to four things the email itself mentions -->
  ${day.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${c.band}" style="width:100%;border-collapse:collapse;background-color:${c.band};"><tr><td style="padding:42px 20px 44px;">
    <div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:22px;font-weight:700;letter-spacing:3.5px;text-transform:uppercase;color:${c.title};text-align:center;">One midweek day</div>${gap(26)}
    <table role="presentation" align="center" width="${day.length === 4 ? '100%' : `${day.length * 25}%`}" cellpadding="0" cellspacing="0" border="0" style="width:${day.length === 4 ? 100 : day.length * 25}%;margin:0 auto;border-collapse:collapse;"><tr>${day.map((d, i) => `<td width="${Math.round(100 / day.length)}%" align="center" valign="top" style="width:${Math.round(100 / day.length)}%;padding:0 4px;text-align:center;vertical-align:top;"><div style="width:${DAY_ICON}px;margin:0 auto 12px;line-height:0;font-size:0;">${baked.icons[i]
      ? `<img src="${baked.icons[i]}" alt="" width="${DAY_ICON}" height="${DAY_ICON}" style="width:${DAY_ICON}px;height:${DAY_ICON}px;display:block;border:0;outline:none;"/>` : dayIcon(d.icon, c)}</div><div class="w7wf-day" style="font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:24px;color:${c.label};text-align:center;">${d.label}</div></td>`).join('')}</tr></table>
  </td></tr></table>${gap(48)}` : ''}

  <!-- BODY BLOCK 2: its title, then its sentences under the two large photos -->
  ${copy.bodyBlock2Title ? `${row(0, `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:${label};text-align:center;text-wrap:balance;">${br(copy.bodyBlock2Title)}</div>`)}${gap(24)}` : ''}
  ${photoRow(3, FRAMES.large, parts.large[0])}
  ${url(4) || parts.large[1] ? `${gap(48)}${photoRow(4, FRAMES.wide, parts.large[1])}` : ''}

  <!-- THE LINE, settled, then the last words, the button and the reminder -->
  ${gap(36)}
  <div style="line-height:0;font-size:0;">${baked.calm ? `<img src="${baked.calm}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>` : calmLine(accent)}</div>
  ${copy.closingLine ? row(32, soft(copy.closingLine)) : ''}
  ${copy.ctaText ? row(28, button(copy.ctaText, btnImgUrl)) : ''}
  ${reminder ? row(20, `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;color:${muted};text-align:center;text-wrap:balance;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: muted, dividerColor: footerData?.bgColor || pageBg, sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(pageBg) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

/* ─────────────────────────── Email 7 WF — midweek ───────────────────────────
   The one email in the flow whose headline is NOT on the photo. It opens the
   way the Airbnb reference does: the logo small and centred on the page, then
   the headline at full size beneath it, and only then the photo, full bleed.
   Nothing is baked onto the hero as a result — the photo is just a photo, so
   preview and inbox cannot drift the way they do on Emails 3 to 6.

   Two CTAs, the same button either side of the body. The pair of overlapping
   circles near the foot is Email 1's element, drawn live for the preview and
   baked flat once Generate Images has run.                                  */
function buildTemplateWeek7WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38,
  logoColor='original', logoTop=40, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null, introBtnImgUrl = null, gridImgUrl = null,
  midweek = null, newLook = false, midweekBaked = [], footLogoUrl = null,     // the December 2026 design, see buildWeek7Look
  before = null,                                                    // where the logo stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || gridImgUrl)) return buildWeek7Look({
    client, copy, images, footerData, midweek, isHeroGenerated, baked: Object.assign([...midweekBaked], { icons: midweekBaked.icons || [], calm: midweekBaked.calm || null }), btnImgUrl, introBtnImgUrl, footLogoUrl,
    crops: [wfCrop(heroX, heroY, heroScale), wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale), wfCrop(img3X, img3Y, img3Scale), wfCrop(img4X, img4Y, img4Scale)],
  })
  if (before) ({ textSize, logoTop, logoSize, logoColor } = before)
  /* The header is a strip of three: the hero in the middle at full height,
     flanked by two shorter photos that run off both edges. Sub 3 and Sub 4 are
     the flanks; either falls back to Sub 1 and Sub 2, then to the hero, so a
     brief with one photo still reads as the same design. */
  const heroImg = images?.[0]?.url || ''
  const stripL  = images?.[3]?.url || images?.[1]?.url || heroImg
  const stripR  = images?.[4]?.url || images?.[2]?.url || heroImg
  const stripTfL = wfCrop(img3X, img3Y, img3Scale)
  const stripTfR = wfCrop(img4X, img4Y, img4Scale)
  /* Sub 1 is the large circle, Sub 2 the small one behind it. Either alone
     still draws, so a half-filled brief does not leave a hole. */
  const circleA = images?.[1]?.url || ''
  const circleB = images?.[2]?.url || ''
  const circleTfA = wfCrop(img1X, img1Y, img1Scale)
  const circleTfB = wfCrop(img2X, img2Y, img2Scale)

  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const subhead    = (copy.sectionSubhead || copy.subhead || '').replace(/\n/g, '<br>')
  const logoUrl    = client?.logoUrl || ''

  const introParas = String(copy.bodyText || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const blockParas = String(copy.bodyBlock2 || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _lum = _rgb
    ? (0.299*parseInt(_rgb[1],16) + 0.587*parseInt(_rgb[2],16) + 0.114*parseInt(_rgb[3],16))/255
    : 1
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoBlock = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name || ''}"${logoSizeAttr(footerData, logoSize, 220)} style="height:${logoSize}px;width:auto;max-width:220px;object-fit:contain;object-position:center;display:inline-block;border:0;outline:none;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${textCol};">${client?.name || ''}</div>`

  /* One button, drawn twice. Baked PNG when Generate Images has run, otherwise
     the design system's pill: 16/16, 12 top and bottom, 40 either side on
     desktop, filling the width on a phone. */
  const ctaBtnHtml = (label, imgUrl) => imgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w7wf-btn-img" src="${imgUrl}" alt="${label}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="w7wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w7wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${label} &rarr;</a></td></tr></table>`

  const introCtaText = (copy.introCtaText || copy.ctaText || '').trim()

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w7wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w7wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w7wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w7wf-headline { font-size:32px!important; line-height:38px!important; }
    .w7wf-btnwrap  { width:100%!important; }
    .w7wf-cta      { padding:12px 20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w7wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- MASTHEAD — logo, then the headline at full size. Both sit on the page,
       not on the photo, so both stay live text and neither is baked. -->
  <div class="w7wf-section" style="padding:${logoTop}px 48px 0;background-color:${pageBg};text-align:center;line-height:normal;">
    ${logoBlock}
  </div>
  ${copy.headlineText ? `<div class="w7wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="w7wf-headline" style="font-family:Arial,sans-serif;font-size:${textSize}px;line-height:44px;font-weight:700;color:${textCol};letter-spacing:-0.01em;text-align:center;">${copy.headlineText}</div>
  </div>` : ''}

  <!-- THE STRIP — three photos, the hero in the middle. Carries no text, so
       once Generate Images has run it is one flat PNG and nothing can shift.
       Laid out in percentages against a 600-wide stage so the proportions
       hold at any width. -->
  ${heroImg ? `<div style="padding:26px 0 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${isHeroGenerated
      ? `<img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/340;margin:0 auto;overflow:hidden;">
      ${stripL ? `<div style="position:absolute;left:-15%;top:11%;width:30%;height:78%;border-radius:14px;overflow:hidden;">
        <img src="${stripL}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${stripTfL}"/>
      </div>` : ''}
      ${stripR ? `<div style="position:absolute;left:85%;top:11%;width:30%;height:78%;border-radius:14px;overflow:hidden;">
        <img src="${stripR}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${stripTfR}"/>
      </div>` : ''}
      <div style="position:absolute;left:17.5%;top:0;width:65%;height:100%;border-radius:14px;overflow:hidden;">
        <img src="${heroImg}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>
      </div>
    </div>`}
  </div>` : ''}

  <!-- SUBHEAD, then the first of the two CTAs -->
  ${subhead ? `<div class="w7wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${subhead}</div>
  </div>` : ''}
  ${introCtaText ? `<div class="w7wf-section" style="padding:22px 48px 0;background-color:${pageBg};text-align:center;">
    ${ctaBtnHtml(introCtaText, introBtnImgUrl || btnImgUrl)}
  </div>` : ''}

  <!-- BODY -->
  ${introParas.length ? `<div class="w7wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    ${introParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
  </div>` : ''}

  <!-- THE SECOND CASE — small label, then the paragraph -->
  ${(copy.bodyBlock2Title || blockParas.length) ? `<div class="w7wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    ${copy.bodyBlock2Title ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${secondary};">${copy.bodyBlock2Title}</div>` : ''}
    ${blockParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};margin-top:${i || copy.bodyBlock2Title ? 14 : 0}px;">${para}</div>`).join('')}
  </div>` : ''}

  <!-- THE PAIR OF CIRCLES — Email 1's element. Sized in percentages against a
       600-wide stage, so the circles stay round at any width; once generated
       the whole thing arrives as one flat PNG. -->
  ${(circleA || circleB) ? `<div style="padding:34px 0 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;">
    ${gridImgUrl
      ? `<img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/360;margin:0 auto;">
      ${circleB ? `<div style="position:absolute;left:10%;top:41.67%;width:33.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleB}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfB}"/>
      </div>` : ''}
      ${circleA ? `<div style="position:absolute;left:36.67%;top:5.56%;width:53.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleA}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfA}"/>
      </div>` : ''}
    </div>`}
  </div>` : ''}

  <!-- THE CLOSING -->
  ${closing ? `<div class="w7wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div>
  </div>` : ''}

  <!-- THE CTA — last, under the closing line, after the circles -->
  ${copy.ctaText ? `<div class="w7wf-section" style="padding:24px 48px 0;background-color:${pageBg};text-align:center;">
    ${ctaBtnHtml(copy.ctaText, btnImgUrl)}
  </div>` : ''}

  <div style="padding-top:26px;background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────────── Email 8 WF — decision nudge ────────────────────
   Email 6's body (icon rows, a titled block, one CTA) under Email 7's kind of
   masthead, this time set left the way the Tripadvisor reference is: logo,
   then a small eyebrow line, then the headline, all on the page background,
   with the photo inset and rounded beneath. Nothing is baked onto the photo.

   The list is the objection sweep: a doubt as a question, then the one line
   that settles it, each with an icon picked from its own words. The phone
   fallback sits under the closing CTA. Sub 1 and Sub 2 are the pair of
   circles before the closing.                                              */
/* ─────────────────────────── Email 8 WF, the December 2026 design ──────────
   The decision nudge: one photo seen through three arches under the headline,
   with a calendar card and two snapshots overlapping where the arches fade into
   the page; then the subhead and body, each doubt as a band with a large
   numeral, the "ask us" band, and the close. Same fields as before, every word
   of them. The header is a picture; every other word is live text. */
function buildWeek8Look({ client, copy, images, footerData, arcade, arcadePhone, isHeroGenerated, btnImgUrl, introBtnImgUrl, heroMobileImgUrl, footLogoUrl, footColour, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const lum = (h) => { const c = rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 }
  const onLight = lum(pageBg) > 0.55, dark = darkColour(footerData), tint = tintOf(pageBg, dark)
  const mix = (hex, ratio, base = pageBg) => '#' + rgb(hex).map((v, i) => Math.round(rgb(base)[i] + (v - rgb(base)[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16)
  const SIDE = 48, SERIF = `Georgia,'Times New Roman',serif`, SANS = 'Arial,Helvetica,sans-serif'
  const href = copy.ctaUrl || '#', br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), url = (n) => images?.[n]?.url || ''
  /* Long web addresses typed into the copy break where they must, so a phone never scrolls sideways. */
  const band = (bg, pad, html) => `<div class="w1wf-section" style="padding:${pad};background-color:${bg};overflow-wrap:anywhere;word-break:break-word;">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const caps = buttonCaps([copy.heroCtaText, copy.introCtaText, copy.ctaText]), plain = (t) => String(t || '').replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;').trim()
  const button = (text, img) => img
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${img}" alt="${text}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : squareButton(text, { fill: accent, color: wfButtonText(accent), caps, live: href })
  const firstText = (copy.heroCtaText || copy.introCtaText || copy.ctaText || '').trim(), sameAsMain = firstText === (copy.ctaText || '').trim()
  const paras = String(copy.bodyText || '').split(/\n\s*\n|\n/).map(t => t.trim()).filter(Boolean), doubts = objections(copy)
  /* Gold numerals, darkened on a light band only as far as they need to read (3 to 1). */
  const rl = (h) => rgb(h).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0), contrastOf = (x, y) => (Math.max(rl(x), rl(y)) + 0.05) / (Math.min(rl(x), rl(y)) + 0.05)
  const gold = (bg) => { let g = '#B4914E'; for (let r = 0.1; lum(bg) > 0.5 && contrastOf(g, bg) < 3 && r <= 0.6; r += 0.1) g = toward('#B4914E', '#2B2124', r); return g }
  const doubt = (o, i) => { const bg = i % 2 ? pageBg : dark, lightBg = lum(bg) > 0.55, q = lightBg ? '#1a1a1a' : '#F4EFE7', a = lightBg ? '#595959' : '#CFC8BF'
    return band(bg, `38px ${SIDE}px 40px`, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr>
      <td width="84" valign="top" style="width:84px;vertical-align:top;"><div style="font-family:${SERIF};font-size:52px;line-height:56px;color:${gold(bg)};">${String(i + 1).padStart(2, '0')}</div></td>
      <td valign="top" style="vertical-align:top;padding-top:6px;">${o.objection ? `<div style="font-family:${SERIF};font-size:22px;line-height:30px;color:${q};">${br(o.objection)}</div>` : ''}${o.answer ? `<div style="padding-top:8px;font-family:${SANS};font-size:16px;line-height:24px;color:${a};">${br(o.answer)}</div>` : ''}</td></tr></table>`) }
  const phone = (t) => br(t).replace(/(\+?\d[\d ().-]{7,}\d)/g, (m) => `<a href="tel:${m.replace(/[^\d+]/g, '')}" style="color:inherit;text-decoration:underline;">${m}</a>`)
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)
  const tintInk = lum(tint) > 0.55 ? '#1a1a1a' : '#ffffff', tintText = lum(tint) > 0.55 ? '#3F3A3B' : '#e6e1da'
  const words = { photo: null, font: null, eyebrow: copy.campaignEyebrow, headline: copy.headlineText, calTitle: calendarTitle(copy), captions: captionsOf(copy), has: [!!url(1), !!url(2)], page: pageBg, dark }
  const a = arcade || layoutArcade(words), ap = arcadePhone || layoutArcade({ ...words, phone: true })
  const snaps = [{ url: url(1), crop: crops[1] }, { url: url(2), crop: crops[2] }]
  const alt = [copy.campaignEyebrow, copy.headlineText, 'The stay seen through three arches, a calendar with three days ringed, and two snapshots'].map(plain).filter(Boolean).join('. ')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${isHeroGenerated ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    /* A phone shows the header drawn for it, with text half as large again.
       An inbox that drops this block keeps the desktop header: the safe fallback. */
    .w8wf-head-desk { display:none!important; }
    .w8wf-head-mob  { display:block!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the photo through three arches, the calendar and two snapshots; a phone gets its own drawing -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${isHeroGenerated
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img class="w8wf-head-desk" src="${url(0)}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>${heroMobileImgUrl ? `<img class="w8wf-head-mob" src="${heroMobileImgUrl}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:none;border:0;outline:none;"/>` : ''}</a>`
    : `<div class="w8wf-head-desk">${arcadeHero({ a, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '', snaps })}</div><div class="w8wf-head-mob" style="display:none;">${arcadeHero({ a: ap, photoUrl: url(0), logoUrl: client?.logoUrl || '', clientName: client?.name || '', snaps })}</div>`}</div>

  <!-- THE SUBHEAD, the body and the first button -->
  ${band(pageBg, `24px ${SIDE}px 48px`, `${(copy.sectionSubhead || copy.subhead) ? `<div style="font-family:${SERIF};font-size:20px;line-height:30px;font-style:italic;color:${ink};text-align:center;text-wrap:balance;">${br(copy.sectionSubhead || copy.subhead)}</div>` : ''}
    ${paras.map((t, i) => `<div style="padding-top:${i ? 14 : 22}px;font-family:${SANS};font-size:16px;line-height:26px;color:${muted};text-align:center;">${br(t)}</div>`).join('')}
    ${firstText ? `${gap(28)}${button(firstText, sameAsMain ? btnImgUrl : introBtnImgUrl)}` : ''}`)}

  <!-- THE DOUBTS, one band each with a large numeral -->
  ${doubts.map(doubt).join('')}

  <!-- ASK US -->
  ${(copy.bodyBlock2Title || copy.bodyBlock2 || copy.contactFallback) ? band(tint, `44px ${SIDE}px 46px`, `${copy.bodyBlock2Title ? `<div class="w1wf-h2" style="font-family:${SERIF};font-size:28px;line-height:36px;color:${tintInk};text-align:center;">${br(copy.bodyBlock2Title)}</div>` : ''}${copy.bodyBlock2 ? `<div style="padding-top:12px;font-family:${SANS};font-size:16px;line-height:25px;color:${tintText};text-align:center;">${phone(copy.bodyBlock2)}</div>` : ''}${copy.contactFallback ? `<div style="padding-top:12px;font-family:${SANS};font-size:16px;line-height:25px;color:${tintText};text-align:center;">${phone(copy.contactFallback)}</div>` : ''}`) : ''}

  <!-- THE END: the closing line, the button, the reminder -->
  ${band('#ffffff', `48px ${SIDE}px 0`, `${copy.closingLine ? `<div class="w1wf-h3" style="font-family:${SERIF};font-size:24px;line-height:33px;font-style:italic;color:#1a1a1a;text-align:center;text-wrap:balance;">${br(copy.closingLine)}</div>` : ''}${copy.ctaText ? `${gap(28)}${button(copy.ctaText, btnImgUrl)}` : ''}${reminder ? `<div style="padding-top:22px;font-family:${SANS};font-size:14px;line-height:20px;color:#595959;text-align:center;text-wrap:balance;">${reminder}</div>` : ''}${gap(48)}`)}
  <!-- FOOTER in the darkest brand colour, as in the approved design; the logo goes white when it would be lost on it -->
  <div style="background-color:${dark};">${buildFooter(client, { ...(footerData || {}), ...(footColour && footColour !== footerData?.logoColor ? { logoColor: footColour, footerLogoBakedUrl: '' } : {}) }, { wfLogoColor: true, bgOverride: dark, textColor: '#DDD6CD', paraColor: '#BDB5AC', dividerColor: dark, sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(dark) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

function buildTemplateWeek8WF({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38,
  logoColor='original', logoTop=40, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  btnImgUrl = null, introBtnImgUrl = null, iconImgUrls = [], gridImgUrl = null, heroMobileImgUrl = null,
  arcade = null, arcadePhone = null, newLook = false, footLogoUrl = null, footColour = null,   // the December 2026 design, see buildWeek8Look
  before = null,                                                    // where everything stood in the older layout
}) {
  if (newLook || !(isHeroGenerated || btnImgUrl || introBtnImgUrl || gridImgUrl || iconImgUrls?.some(Boolean))) return buildWeek8Look({
    client, copy, images, footerData, arcade, arcadePhone, isHeroGenerated, btnImgUrl, introBtnImgUrl, heroMobileImgUrl, footLogoUrl, footColour,
    crops: [null, wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale)],
  })
  if (before) ({ textSize, logoTop, logoSize, logoColor, heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale } = before)
  const heroImg = images?.[0]?.url || ''
  const circleA = images?.[1]?.url || ''
  const circleB = images?.[2]?.url || ''
  const circleTfA = wfCrop(img1X, img1Y, img1Scale)
  const circleTfB = wfCrop(img2X, img2Y, img2Scale)

  const eyebrowText = (copy.campaignEyebrow || '').trim()
  const subhead     = (copy.sectionSubhead || copy.subhead || '').replace(/\n/g, '<br>')
  const closing     = (copy.closingLine || '').replace(/\n/g, '<br>')
  const contact     = (copy.contactFallback || '').replace(/\n/g, '<br>')
  const footerLine  = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const logoUrl     = client?.logoUrl || ''
  const introParas  = String(copy.bodyText   || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const blockParas  = String(copy.bodyBlock2 || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)

  /* The sweep, as rows the icon picker understands: the question is the
     title, the answer the text. Five at most, as Email 6. */
  const points = (Array.isArray(copy.objections) ? copy.objections : [])
    .map(o => ({ title: (o?.objection || '').trim(), text: (o?.answer || '').trim() }))
    .filter(o => o.title || o.text).slice(0, 5)

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent
  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _lum = _rgb ? (0.299*parseInt(_rgb[1],16) + 0.587*parseInt(_rgb[2],16) + 0.114*parseInt(_rgb[3],16))/255 : 1
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoBlock = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name || ''}"${logoSizeAttr(footerData, logoSize, 220)} style="height:${logoSize}px;width:auto;max-width:220px;object-fit:contain;object-position:center;display:block;border:0;outline:none;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:24px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${textCol};">${client?.name || ''}</div>`

  const iconKeys = wfPickIcons(points)
  const iconCell = (p, i) => iconImgUrls[i]
    ? `<img src="${iconImgUrls[i]}" alt="" width="32" height="32" style="width:32px;height:32px;display:block;border:0;outline:none;"/>`
    : wfIconSvg(iconKeys[i], secondary, 32)
  const pointRow = (p, i) => `<tr>
        <td width="32" valign="top" style="width:32px;padding:16px 0 16px;line-height:0;font-size:0;">${iconCell(p, i)}</td>
        <td valign="top" style="padding:16px 0 16px 14px;${i < points.length - 1 ? `border-bottom:1px solid ${cardBorder};` : ''}">
          ${p.title ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${p.title}</div>` : ''}
          ${p.text  ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};${p.title ? 'margin-top:2px;' : ''}">${p.text}</div>` : ''}
        </td>
      </tr>`

  const ctaBtnHtml = (label, imgUrl) => imgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w8wf-btn-img" src="${imgUrl}" alt="${label}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="w8wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w8wf-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${label} &rarr;</a></td></tr></table>`
  const heroCtaText = (copy.heroCtaText || copy.introCtaText || copy.ctaText || '').trim()

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w8wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w8wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w8wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w8wf-headline { font-size:32px!important; line-height:38px!important; }
    .w8wf-btnwrap  { width:100%!important; }
    .w8wf-cta      { padding:12px 20px!important; }
    /* On a phone the photo is square: the live crop and the phone bake alike. */
    .w8wf-herobox  { aspect-ratio:1/1!important; }
    .w8wf-hero-desk { display:none!important; }
    .w8wf-hero-mob  { display:block!important; }
    .w8wf-h3       { font-size:20px!important; line-height:30px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w8wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- MASTHEAD — logo, eyebrow line, headline, all set left on the page -->
  <div class="w8wf-section" style="padding:${logoTop}px 48px 0;background-color:${pageBg};line-height:normal;">
    ${logoBlock}
  </div>
  ${eyebrowText ? `<div class="w8wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${mutedTextCol};">${eyebrowText}</div>
  </div>` : ''}
  ${copy.headlineText ? `<div class="w8wf-section" style="padding:${eyebrowText ? 8 : 22}px 48px 0;background-color:${pageBg};">
    <div class="w8wf-headline" style="font-family:Arial,sans-serif;font-size:${textSize}px;line-height:44px;font-weight:700;color:${textCol};letter-spacing:-0.01em;">${copy.headlineText}</div>
  </div>` : ''}

  <!-- THE PHOTO — inset and rounded, carrying no text. One flat PNG once
       Generate Images has run; the live version is the preview only. -->
  ${heroImg ? `<div style="padding:24px 0 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${isHeroGenerated
      ? `<img class="w8wf-hero-desk" src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>${heroMobileImgUrl ? `<img class="w8wf-hero-mob" src="${heroMobileImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:none;border:0;outline:none;"/>` : ''}`
      : `<div class="w8wf-section" style="padding:0 48px;">
        <div class="w8wf-herobox" style="position:relative;width:100%;aspect-ratio:504/300;border-radius:14px;overflow:hidden;">
          <img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>
        </div>
      </div>`}
  </div>` : ''}

  <!-- SUBHEAD (when the copy has one), then the hero CTA -->
  ${subhead ? `<div class="w8wf-section" style="padding:24px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${subhead}</div>
  </div>` : ''}
  ${heroCtaText ? `<div class="w8wf-section" style="padding:${subhead ? 20 : 26}px 48px 0;background-color:${pageBg};text-align:center;">
    ${ctaBtnHtml(heroCtaText, introBtnImgUrl || btnImgUrl)}
  </div>` : ''}

  <!-- BODY -->
  ${introParas.length ? `<div class="w8wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    ${introParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
  </div>` : ''}

  <!-- THE OBJECTION SWEEP — a rule, then one row per doubt: icon, the question in bold, the answer -->
  ${points.length ? `<div class="w8wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div style="height:1px;background:${cardBorder};font-size:0;line-height:0;"></div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      ${points.map(pointRow).join('')}
    </table>
    <div style="height:1px;background:${cardBorder};font-size:0;line-height:0;"></div>
  </div>` : ''}

  <!-- THE PAIR OF CIRCLES — Email 1's element, as on Email 7, ahead of the block and the CTA -->
  ${(circleA || circleB) ? `<div style="padding:34px 0 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;">
    ${gridImgUrl
      ? `<img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/360;margin:0 auto;">
      ${circleB ? `<div style="position:absolute;left:10%;top:41.67%;width:33.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleB}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfB}"/>
      </div>` : ''}
      ${circleA ? `<div style="position:absolute;left:36.67%;top:5.56%;width:53.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleA}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfA}"/>
      </div>` : ''}
    </div>`}
  </div>` : ''}

  <!-- WHERE IT STOPS BEING AN IDEA — the label, the block, the CTA again, the phone line -->
  ${(copy.bodyBlock2Title || blockParas.length) ? `<div class="w8wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    ${copy.bodyBlock2Title ? `<div class="w8wf-h3" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;text-transform:uppercase;color:${secondary};">${copy.bodyBlock2Title}</div>` : ''}
    ${blockParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};margin-top:${i || copy.bodyBlock2Title ? 14 : 0}px;">${para}</div>`).join('')}
  </div>` : ''}
  ${copy.ctaText ? `<div class="w8wf-section" style="padding:24px 48px 0;background-color:${pageBg};text-align:center;">
    ${ctaBtnHtml(copy.ctaText, btnImgUrl)}
  </div>` : ''}
  ${contact ? `<div class="w8wf-section" style="padding:14px 48px 0;background-color:${pageBg};text-align:center;">
    <div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;color:${mutedTextCol};">${contact}</div>
  </div>` : ''}

  <!-- THE CLOSING -->
  ${closing ? `<div class="w8wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div>
  </div>` : ''}

  <div style="padding-top:26px;background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────────── Email 9 WF, the December 2026 design ──────────
   The question email as a conversation: the photo is a speech bubble asking the
   subject line, the example questions are the reader's bubbles and the answers
   the property's, then one photo sent like a picture in the chat. Same fields,
   in the same order, as before. The header and that photo are pictures; every
   other word is live text. */
function buildWeek9Look({ client, copy, images, footerData, chat, heroUrl, photoUrl, btnImgUrl, footLogoUrl, crops }) {
  const pageBg = footerData?.bgColor || '#ffffff', accent = footerData?.buttonColor || '#1a73e8', secondary = footerData?.secondaryColor || accent
  const rgb = (h) => (/^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : [255, 255, 255])
  const page = rgb(pageBg), onLight = (0.299 * page[0] + 0.587 * page[1] + 0.114 * page[2]) / 255 > 0.55
  const mix = (hex, ratio) => '#' + rgb(hex).map((v, i) => Math.round(page[i] + (v - page[i]) * ratio).toString(16).padStart(2, '0')).join('')
  const ink = onLight ? '#1a1a1a' : '#ffffff', muted = onLight ? '#595959' : '#d4d4d4', rule = mix(onLight ? '#1a1a1a' : '#ffffff', 0.16)
  const label = readable([accent, secondary], pageBg), colours = chatColours(footerData, pageBg, rule)
  const SIDE = 48            // the design system's side margin; 24 on a phone
  const br = (t) => String(t || '').trim().replace(/\n/g, '<br>'), paras = (t) => String(t || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const row = (top, html, { bottom = 0 } = {}) => `<div class="w1wf-section" style="padding:${top}px ${SIDE}px ${bottom}px;background-color:${pageBg};">${html}</div>`
  const gap = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`
  const say = (t) => paras(t).map((s, i) => `<div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:28px;color:${ink};text-align:left;${i ? 'margin-top:16px;' : ''}">${br(s)}</div>`).join('')

  const headline = chatHeadline(copy), alt = headline.replace(/<[^>]*>|\*\*/g, '').replace(/"/g, '&quot;')
  const points = (Array.isArray(copy.exampleQuestions) ? copy.exampleQuestions : [])
    .map(q => ({ title: br(q?.question), text: br(q?.answer) })).filter(q => q.title || q.text).slice(0, 5)
  /* A blank button label reads "Book Your Stay", and a web address typed there is its link. */
  const rawCta = (copy.ctaText || '').trim(), ctaIsUrl = /^(https?:\/\/|www\.)\S+$/i.test(rawCta), ctaText = (!ctaIsUrl && rawCta) || 'Book Your Stay'
  const href = copy.ctaUrl || (ctaIsUrl ? (/^www\./i.test(rawCta) ? `https://${rawCta}` : rawCta) : '') || footerData?.websiteUrl || '#'
  const button = btnImgUrl
    ? `<a href="${href}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w1wf-btn-img" src="${btnImgUrl}" alt="${ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0;border:0;outline:none;"/></a>`
    : squareButton(ctaText, { fill: accent, color: wfButtonText(accent), caps: buttonCaps([ctaText]), live: href }).replace('margin:0 auto;', 'margin:0;')
  const photo = images?.[2]?.url || '', framing = String(copy.questionFramingLine || '').trim().replace(/[:.]\s*$/, '')
  const a = chat || layoutChat({ font: null, headline })
  const reminder = br(copy.footerLine).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => `<a href="${u}" style="color:${muted};text-decoration:underline;">${t}</a>`)

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
${heroUrl ? '' : HEADLINE_LINK}
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w1wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .footer-compact { padding-left:${SIDE}px!important; padding-right:${SIDE}px!important; }
  }
  @media only screen and (max-width:480px){
    .w1wf-btn-img  { width:100%!important; max-width:100%!important; }${SYSTEM_PHONE_CSS}
    .w9wf-right    { padding-left:44px!important; }
    .w9wf-left     { padding-right:28px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w1wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;">
<tr><td style="background-color:${pageBg};">

  <!-- HEADER: the photo as a speech bubble with the logo and the question in it, then the first reply -->
  <div style="line-height:0;font-size:0;background-color:${pageBg};">${heroUrl
    ? `<a href="${href}" style="display:block;text-decoration:none;border:none;"><img src="${heroUrl}" alt="${alt}" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a>`
    : chatHero({ a, photoUrl: images?.[1]?.url || '', crop: crops[0], logoUrl: client?.logoUrl || '', clientName: client?.name || '', headline, colours, accent })}</div>

  <!-- BODY, then the line that opens the questions -->
  ${copy.bodyText ? row(14, say(copy.bodyText)) : ''}
  ${framing ? row(40, `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:22px;font-weight:700;letter-spacing:2.5px;text-transform:uppercase;color:${label};text-align:center;text-wrap:balance;">${framing}</div>`) : ''}

  <!-- THE QUESTIONS, each with its answer under it -->
  ${points.length ? row(28, chatThread(points, colours)) : ''}
  ${photo ? row(14, photoUrl
    ? `<img src="${photoUrl}" alt="" width="${PHOTO_W}" style="width:${PHOTO_W}px;max-width:100%;height:auto;display:block;border:0;outline:none;"/>`
    : chatPhoto(photo, crops[1])) : ''}

  <!-- THE CLOSE: the property types, then its last words, the signature and the button -->
  ${(copy.closingLine || copy.close || copy.signature) ? `${row(photo ? 18 : 32, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;"><tr><td align="left">${chatTyping(accent, colours)}</td></tr></table>`)}
  ${row(18, say([copy.closingLine || copy.close, copy.signature].filter(Boolean).join('\n\n')))}` : ''}
  ${row(28, button)}
  ${reminder ? row(20, `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;color:${muted};text-align:left;">${reminder}</div>`) : ''}
  ${gap(48)}
  ${row(0, `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;"><tr><td style="height:1px;line-height:1px;font-size:0;background-color:${rule};">&nbsp;</td></tr></table>`)}
  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: muted, dividerColor: footerData?.bgColor || pageBg, sidePad: SIDE, logoEdge: { url: footLogoUrl, css: logoEdge(pageBg) }, secondaryColor: secondary, compactMobile: true, wfFooter: true })}</div>

</td></tr></table>
</body></html>`
}

/* ─────────────────────────── Email 9 WF — concierge close ───────────────────
   A plain, signed note that asks for a reply instead of a click. No hero and
   no headline: the logo on the page, the body, a framing line, then the
   example questions as Email 8's icon rows (the question in bold, the answer
   beneath), the close and the signature. A CTA and a code reminder render
   only when the copy carries them, which it usually does not. Email 1's pair
   of circles sits before the footer.                                        */
function buildTemplateWeek9WF({ client, copy, images, footerData,
  textSize=38,
  logoColor='original', logoTop=40, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  btnImgUrl = null, iconImgUrls = [], gridImgUrl = null,
  chat = null, newLook = false, chatHeroUrl = null, chatPhotoUrl = null, footLogoUrl = null,     // the December 2026 design, see buildWeek9Look
  before = null,                                                    // where the logo stood in the older layout
}) {
  if (newLook || !(btnImgUrl || gridImgUrl || iconImgUrls.some(Boolean))) return buildWeek9Look({
    client, copy, images, footerData, chat, heroUrl: chatHeroUrl, photoUrl: chatPhotoUrl, btnImgUrl, footLogoUrl, crops: [wfCrop(img1X, img1Y, img1Scale), wfCrop(img2X, img2Y, img2Scale)],
  })
  if (before) ({ textSize, logoTop, logoSize, logoColor } = before)
  const circleA = images?.[1]?.url || ''
  const circleB = images?.[2]?.url || ''
  const circleTfA = wfCrop(img1X, img1Y, img1Scale)
  const circleTfB = wfCrop(img2X, img2Y, img2Scale)

  const framing    = (copy.questionFramingLine || '').replace(/\n/g, '<br>')
  const closing    = (copy.closingLine || copy.close || '').replace(/\n/g, '<br>')
  const signature  = (copy.signature || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine || '').replace(/\n/g, '<br>')
  const logoUrl    = client?.logoUrl || ''
  const introParas = String(copy.bodyText || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)

  /* The questions as rows the icon picker understands. Five at most. */
  const points = (Array.isArray(copy.exampleQuestions) ? copy.exampleQuestions : [])
    .map(q => ({ title: (q?.question || '').trim(), text: (q?.answer || '').trim() }))
    .filter(q => q.title || q.text).slice(0, 5)

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText  = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent
  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _lum = _rgb ? (0.299*parseInt(_rgb[1],16) + 0.587*parseInt(_rgb[2],16) + 0.114*parseInt(_rgb[3],16))/255 : 1
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoBlock = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name || ''}"${logoSizeAttr(footerData, logoSize, 220)} style="height:${logoSize}px;width:auto;max-width:220px;object-fit:contain;object-position:center;display:inline-block;border:0;outline:none;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:24px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${textCol};">${client?.name || ''}</div>`

  const iconKeys = wfPickIcons(points)
  const iconCell = (p, i) => iconImgUrls[i]
    ? `<img src="${iconImgUrls[i]}" alt="" width="32" height="32" style="width:32px;height:32px;display:block;border:0;outline:none;"/>`
    : wfIconSvg(iconKeys[i], secondary, 32)
  const pointRow = (p, i) => `<tr>
        <td width="32" valign="top" style="width:32px;padding:16px 0 16px;line-height:0;font-size:0;">${iconCell(p, i)}</td>
        <td valign="top" style="padding:16px 0 16px 14px;${i < points.length - 1 ? `border-bottom:1px solid ${cardBorder};` : ''}">
          ${p.title ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${p.title}</div>` : ''}
          ${p.text  ? `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};${p.title ? 'margin-top:2px;' : ''}">${p.text}</div>` : ''}
        </td>
      </tr>`

  /* The workflow leaves the CTA blank on this email, since it asks for a
     reply. The design still carries a button, so a blank label falls back to
     the booking one and the link to the client's site. Same fallback in the bake. */
  /* A web address typed into the CTA box is a link, not a label: the button
     reads "Book Your Stay" and goes there, unless CTA URL says otherwise. */
  const rawCta = (copy.ctaText || '').trim()
  const ctaIsUrl = /^(https?:\/\/|www\.)\S+$/i.test(rawCta)
  const ctaText = (!ctaIsUrl && rawCta) || 'Book Your Stay'
  const ctaHref = copy.ctaUrl || (ctaIsUrl ? (/^www\./i.test(rawCta) ? `https://${rawCta}` : rawCta) : '') || footerData?.websiteUrl || '#'
  const ctaButton = ctaText
    ? (btnImgUrl
      ? `<a href="${ctaHref}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="w9wf-btn-img" src="${btnImgUrl}" alt="${ctaText}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
      : `<table class="w9wf-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="w9wf-cta" href="${ctaHref}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${ctaText} &rarr;</a></td></tr></table>`)
    : ''

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .w9wf-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  /* Baked buttons go edge to edge on a real phone only (360-430px). At the
     600px breakpoint a viewer whose email pane is 600 wide or less, GHL's
     preview among them, stretched the 343px button to full width. */
  @media only screen and (max-width:480px){
    .w9wf-btn-img  { width:100%!important; max-width:100%!important; }
  }
  @media only screen and (max-width:600px){
    .w9wf-section  { padding-left:24px!important; padding-right:24px!important; }
    .w9wf-headline { font-size:32px!important; line-height:38px!important; }
    .w9wf-btnwrap  { width:100%!important; }
    .w9wf-cta      { padding:12px 20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="w9wf-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- MASTHEAD — the logo alone. A headline shows only if the copy has one. -->
  <div class="w9wf-section" style="padding:${logoTop}px 48px 0;background-color:${pageBg};text-align:center;line-height:normal;">
    ${logoBlock}
  </div>
  ${copy.headlineText ? `<div class="w9wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div class="w9wf-headline" style="font-family:Arial,sans-serif;font-size:${textSize}px;line-height:44px;font-weight:700;color:${textCol};letter-spacing:-0.01em;text-align:center;">${copy.headlineText}</div>
  </div>` : ''}

  <!-- BODY -->
  ${introParas.length ? `<div class="w9wf-section" style="padding:30px 48px 0;background-color:${pageBg};">
    ${introParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
  </div>` : ''}
  ${framing ? `<div class="w9wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};">${framing}</div>
  </div>` : ''}

  <!-- THE QUESTIONS — a rule, one row per question: icon, the question in bold, the answer -->
  ${points.length ? `<div class="w9wf-section" style="padding:22px 48px 0;background-color:${pageBg};">
    <div style="height:1px;background:${cardBorder};font-size:0;line-height:0;"></div>
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      ${points.map(pointRow).join('')}
    </table>
    <div style="height:1px;background:${cardBorder};font-size:0;line-height:0;"></div>
  </div>` : ''}

  <!-- THE CLOSE, then the signature -->
  ${closing ? `<div class="w9wf-section" style="padding:26px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};">${closing}</div>
  </div>` : ''}
  ${signature ? `<div class="w9wf-section" style="padding:18px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${signature}</div>
  </div>` : ''}
  ${ctaButton ? `<div class="w9wf-section" style="padding:26px 48px 0;background-color:${pageBg};text-align:center;">${ctaButton}</div>` : ''}

  <!-- THE PAIR OF CIRCLES — Email 1's element, before the footer -->
  ${(circleA || circleB) ? `<div style="padding:34px 0 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;">
    ${gridImgUrl
      ? `<img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/360;margin:0 auto;">
      ${circleB ? `<div style="position:absolute;left:10%;top:41.67%;width:33.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleB}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfB}"/>
      </div>` : ''}
      ${circleA ? `<div style="position:absolute;left:36.67%;top:5.56%;width:53.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleA}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfA}"/>
      </div>` : ''}
    </div>`}
  </div>` : ''}

  <div style="padding-top:26px;background-color:${pageBg};">${buildFooter(client, footerData, { wfLogoColor: true, defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────── Repeat Booking Email 1 — returning-guest code ──────
   A duplicate of Email 7 WF, renamed so the two can change independently:
   logo and headline on the page, the three-photo strip, the circles near the
   foot, the design-system button. What differs follows the email's own brief:
   a campaign eyebrow above the headline; the thank-you block where Email 7
   has its subhead and body; the offer block (eyebrow, title, paragraph), then
   the code on its own; a sign-off under the closing line; and ONE button,
   last ("one CTA, one placement"), so Email 7's button under the subhead is
   gone. The code reminder rides in the footer's lead line, as in Email 7.  */
function buildTemplateRB1({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=38,
  logoColor='original', logoTop=40, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  btnImgUrl = null, gridImgUrl = null,
}) {
  const heroImg = images?.[0]?.url || ''
  const stripL  = images?.[3]?.url || images?.[1]?.url || heroImg
  const stripR  = images?.[4]?.url || images?.[2]?.url || heroImg
  const stripTfL = wfCrop(img3X, img3Y, img3Scale)
  const stripTfR = wfCrop(img4X, img4Y, img4Scale)
  /* Sub 1 is the large circle, Sub 2 the small one. An empty circle borrows
     the strip photo on its side (the reverse of the strip's own fallback), so
     the pair never shows with one missing. */
  const circleA = images?.[1]?.url || images?.[3]?.url || ''
  const circleB = images?.[2]?.url || images?.[4]?.url || ''
  const circleTfA = images?.[1]?.url ? wfCrop(img1X, img1Y, img1Scale) : wfCrop(img3X, img3Y, img3Scale)
  const circleTfB = images?.[2]?.url ? wfCrop(img2X, img2Y, img2Scale) : wfCrop(img4X, img4Y, img4Scale)

  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const signOff    = (copy.signOff     || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const logoUrl    = client?.logoUrl || ''

  const thanksParas = String(copy.bodyText || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const offerParas  = String(copy.bodyBlock2 || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText   = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _lum = _rgb
    ? (0.299*parseInt(_rgb[1],16) + 0.587*parseInt(_rgb[2],16) + 0.114*parseInt(_rgb[3],16))/255
    : 1
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoBlock = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name || ''}"${logoSizeAttr(footerData, logoSize, 220)} style="height:${logoSize}px;width:auto;max-width:220px;object-fit:contain;object-position:center;display:inline-block;border:0;outline:none;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${textCol};">${client?.name || ''}</div>`

  const ctaBtnHtml = (label, imgUrl) => imgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="rb1-btn-img" src="${imgUrl}" alt="${label}" width="343" style="width:343px;max-width:100%;height:auto;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="rb1-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="rb1-cta" href="${copy.ctaUrl||'#'}" style="display:block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;text-align:center;">${label} &rarr;</a></td></tr></table>`

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .rb1-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .rb1-section    { padding-left:24px!important; padding-right:24px!important; }
    .rb1-headline   { font-size:32px!important; line-height:38px!important; }
    .rb1-offertitle { font-size:20px!important; line-height:30px!important; }
    .rb1-btn-img    { width:100%!important; max-width:100%!important; }
    .rb1-btnwrap    { width:100%!important; }
    .rb1-cta        { padding:12px 20px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="rb1-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- MASTHEAD — logo, the campaign eyebrow, then the headline, all live text on the page -->
  <div class="rb1-section" style="padding:${logoTop}px 48px 0;background-color:${pageBg};text-align:center;line-height:normal;">
    ${logoBlock}
  </div>
  ${copy.campaignEyebrow ? `<div class="rb1-section" style="padding:26px 48px 0;background-color:${pageBg};text-align:center;">
    <div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${secondary};">${copy.campaignEyebrow}</div>
  </div>` : ''}
  ${copy.headlineText ? `<div class="rb1-section" style="padding:${copy.campaignEyebrow ? 10 : 26}px 48px 0;background-color:${pageBg};">
    <div class="rb1-headline" style="font-family:Arial,sans-serif;font-size:${textSize}px;line-height:44px;font-weight:700;color:${textCol};letter-spacing:-0.01em;text-align:center;">${copy.headlineText}</div>
  </div>` : ''}

  <!-- THE STRIP — three photos, the hero in the middle; one flat PNG once generated -->
  ${heroImg ? `<div style="padding:26px 0 0;background-color:${pageBg};line-height:0;font-size:0;">
    ${isHeroGenerated
      ? `<img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/340;margin:0 auto;overflow:hidden;">
      ${stripL ? `<div style="position:absolute;left:-15%;top:11%;width:30%;height:78%;border-radius:14px;overflow:hidden;">
        <img src="${stripL}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${stripTfL}"/>
      </div>` : ''}
      ${stripR ? `<div style="position:absolute;left:85%;top:11%;width:30%;height:78%;border-radius:14px;overflow:hidden;">
        <img src="${stripR}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${stripTfR}"/>
      </div>` : ''}
      <div style="position:absolute;left:17.5%;top:0;width:65%;height:100%;border-radius:14px;overflow:hidden;">
        <img src="${heroImg}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>
      </div>
    </div>`}
  </div>` : ''}

  <!-- THANK-YOU BLOCK -->
  ${thanksParas.length ? `<div class="rb1-section" style="padding:26px 48px 0;background-color:${pageBg};">
    ${thanksParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${para}</div>`).join('')}
  </div>` : ''}

  <!-- OFFER BLOCK — small label, the title (Heading 3), then the paragraph -->
  ${(copy.sectionEyebrow || copy.bodyBlock2Title || offerParas.length) ? `<div class="rb1-section" style="padding:30px 48px 0;background-color:${pageBg};">
    ${copy.sectionEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${secondary};">${copy.sectionEyebrow}</div>` : ''}
    ${copy.bodyBlock2Title ? `<div class="rb1-offertitle" style="font-family:Arial,sans-serif;font-size:24px;line-height:32px;font-weight:700;color:${textCol};margin-top:${copy.sectionEyebrow ? 8 : 0}px;">${copy.bodyBlock2Title}</div>` : ''}
    ${offerParas.map((para, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};margin-top:${i || copy.bodyBlock2Title || copy.sectionEyebrow ? 12 : 0}px;">${para}</div>`).join('')}
  </div>` : ''}

  <!-- THE CODE — standalone, in the design system's neutral greys -->
  ${copy.codeDisplay ? `<div class="rb1-section" style="padding:24px 48px 0;background-color:${pageBg};text-align:center;">
    <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:12px 28px;">
      <span style="display:inline-block;font-family:Arial,sans-serif;font-size:18px;line-height:22px;font-weight:400;letter-spacing:.02em;color:#3A3A3A;white-space:nowrap;">Code: <span style="font-weight:700;">${copy.codeDisplay}</span></span>
    </td></tr></table>
  </div>` : ''}

  <!-- THE PAIR OF CIRCLES — one flat PNG once generated -->
  ${(circleA || circleB) ? `<div style="padding:34px 0 0;background-color:${pageBg};line-height:0;font-size:0;text-align:center;">
    ${gridImgUrl
      ? `<img src="${gridImgUrl}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;margin:0 auto;border:0;outline:none;"/>`
      : `<div style="position:relative;width:100%;max-width:600px;aspect-ratio:600/360;margin:0 auto;">
      ${circleB ? `<div style="position:absolute;left:10%;top:41.67%;width:33.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleB}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfB}"/>
      </div>` : ''}
      ${circleA ? `<div style="position:absolute;left:36.67%;top:5.56%;width:53.33%;aspect-ratio:1;border-radius:50%;overflow:hidden;border:6px solid ${pageBg};">
        <img src="${circleA}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;${circleTfA}"/>
      </div>` : ''}
    </div>`}
  </div>` : ''}

  <!-- CLOSING, then the sign-off -->
  ${closing ? `<div class="rb1-section" style="padding:30px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div>
  </div>` : ''}
  ${signOff ? `<div class="rb1-section" style="padding:${closing ? 12 : 30}px 48px 0;background-color:${pageBg};">
    <div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${signOff}</div>
  </div>` : ''}

  <!-- THE ONE CTA — last -->
  ${copy.ctaText ? `<div class="rb1-section" style="padding:24px 48px 0;background-color:${pageBg};text-align:center;">
    ${ctaBtnHtml(copy.ctaText, btnImgUrl)}
  </div>` : ''}

  <div style="padding-top:26px;background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr>
</table>
</body></html>`
}

/* ─────────────────────── Repeat Booking Email 2 — code ending soon ─────────
   A duplicate of Email 1 WF (id 31), renamed so the two can change
   independently: the full-bleed hero with logo, campaign eyebrow and headline
   on the photo (baked, and cropped to 560 on a phone), the stay cards with
   their photos baked flat, the design-system button. What differs follows
   the email's own brief: the reminder takes the intro's place; the stay types
   are the cards (up to five with photos, Sub 1-5, so the story circles are
   gone) with no button on any card, since the email has one button; the code
   and its terms line follow the cards; a sign-off under the closing; ONE
   button, last. The section title sits on the design system's Heading 3.  */
function buildTemplateRB2({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  img5Scale=1, img5X=0, img5Y=0,
  btnImgUrl = null, cardBtnImgUrl = null,
  cardsGenerated = [false, false, false, false, false],
}) {
  const heroImg = images?.[0]?.url || ''
  const cardImgs = [1, 2, 3, 4, 5].map(i => images?.[i]?.url || '')
  const cardTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
    wfCrop(img4X, img4Y, img4Scale),
    wfCrop(img5X, img5Y, img5Scale),
  ]

  const body    = (copy.bodyText    || '').replace(/\n/g, '<br>')
  const closing = (copy.closingLine || '').replace(/\n/g, '<br>')
  const signOff = (copy.signOff     || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText   = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint = _mix(secondary, 0.16)

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`

  const cards = Array.isArray(copy.propertyCards) ? copy.propertyCards.filter(c => c && (c.name || c.description)) : []

  /* One full-width card per stay type, as Email 1's. A stay past the fifth has
     no photo slot, so it shows as name and line only rather than a grey box. */
  const cardBlock = (card, i) => {
    const hasSlot = i < cardImgs.length
    const img = hasSlot ? cardImgs[i] : ''
    const baked = cardsGenerated[i]
    const photo = !hasSlot ? '' : img
      ? (baked
          ? `<img src="${img}" alt="${card.name||''}" width="600" style="width:100%;height:320px;object-fit:cover;display:block;border-radius:12px;border:0;outline:none;"/>`
          : `<div style="position:relative;width:100%;height:320px;overflow:hidden;border-radius:12px;"><img src="${img}" alt="${card.name||''}" style="position:absolute;top:0;left:0;width:100%;height:320px;object-fit:cover;display:block;${cardTf[i]}"/></div>`)
      : `<div style="width:100%;height:320px;background:${pillBg};border-radius:12px;"></div>`
    /* Email 1 WF's card button. "View Dates" unless the copy sets a label;
       a blank label hides it. Baked as one PNG for every card, as in Email 1 WF. */
    const cardCta = card.ctaText === undefined ? 'View Dates' : card.ctaText
    const cardHref = card.ctaUrl || copy.ctaUrl || '#'
    return `<div class="rb2-cardbox" style="background-color:${cardTint};border-radius:16px;padding:14px;margin-bottom:16px;">
      ${photo ? `<div style="line-height:0;font-size:0;">${photo}</div>` : ''}
      <div style="padding:${photo ? '14px' : '4px'} 6px 4px;">
        ${card.name ? `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:28px;font-weight:700;color:${textCol};">${card.name}</div>` : ''}
        ${card.description ? `<div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;margin-top:8px;">${card.description}</div>` : ''}
        ${cardCta ? `<div style="margin-top:14px;">${cardBtnImgUrl
          ? `<a href="${cardHref}" style="display:block;text-decoration:none;outline:none;border:none;"><img src="${cardBtnImgUrl}" alt="${cardCta}" width="240" height="40" style="width:240px;height:40px;max-width:100%;display:block;border:0;outline:none;"/></a>`
          : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0;max-width:100%;"><tr><td style="background:${accent};border-radius:999px;">
              <a href="${cardHref}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${cardCta} &rarr;</a>
            </td></tr></table>`
        }</div>` : ''}
      </div>
    </div>`
  }

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .rb2-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .rb2-section   { padding-left:24px!important; padding-right:24px!important; }
    .rb2-hero      { height:560px!important; }
    .rb2-unittitle { font-size:20px!important; line-height:30px!important; }
    .rb2-btn-img   { width:100%!important; max-width:100%!important; }
    .rb2-btnwrap   { width:100%!important; }
    .rb2-cta       { display:block!important; padding:12px 20px!important; font-size:16px!important; line-height:16px!important; }
    .rb2-cardbox   { padding:14px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="rb2-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO: full-bleed 600×772, logo, campaign eyebrow and headline on the photo; baked whole once generated -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="rb2-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.34) 0%,rgba(0,0,0,0.16) 45%,rgba(0,0,0,0.05) 70%,rgba(0,0,0,0) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            ${copy.campaignEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;margin-top:30px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${copy.campaignEyebrow}</div>` : ''}
            ${copy.headlineText ? `<div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.16;text-shadow:0 2px 12px rgba(0,0,0,.4);margin-top:${textTop}px;display:inline-block;max-width:100%;">${copy.headlineText}</div>` : ''}
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- REMINDER -->
  ${copy.bodyText ? `<div class="rb2-section" style="padding:26px 48px 4px;background-color:${pageBg};"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};">${body}</div></div>` : ''}

  <!-- STAY AGAIN OR TRY SOMETHING NEW: the title, then a card per stay type -->
  ${copy.sectionHeadline && cards.length ? `<div class="rb2-section" style="padding:30px 48px 14px;text-align:center;background-color:${pageBg};"><div class="rb2-unittitle" style="font-family:'Lora',Georgia,serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${copy.sectionHeadline}</div></div>` : ''}
  ${cards.length ? `<div class="rb2-section" style="padding:${copy.sectionHeadline ? 4 : 26}px 48px 8px;background-color:${pageBg};">${cards.map((c, i) => cardBlock(c, i)).join('')}</div>` : ''}

  <!-- THE CODE, then its terms -->
  ${copy.codeDisplay ? `<div class="rb2-section" style="padding:22px 48px 0;background-color:${pageBg};text-align:center;">
    <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:12px 28px;">
      <span style="display:inline-block;font-family:Arial,sans-serif;font-size:18px;line-height:22px;font-weight:400;letter-spacing:.02em;color:#3A3A3A;white-space:nowrap;">Code: <span style="font-weight:700;">${copy.codeDisplay}</span></span>
    </td></tr></table>
  </div>` : ''}
  ${copy.termsLine ? `<div class="rb2-section" style="padding:12px 48px 0;background-color:${pageBg};text-align:center;"><div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;color:${mutedTextCol};">${copy.termsLine}</div></div>` : ''}

  <!-- CLOSING, then the sign-off -->
  ${closing ? `<div class="rb2-section" style="padding:26px 48px 0;background-color:${pageBg};"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div></div>` : ''}
  ${signOff ? `<div class="rb2-section" style="padding:${closing ? 12 : 26}px 48px 0;background-color:${pageBg};"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${signOff}</div></div>` : ''}

  <!-- THE ONE CTA, last -->
  ${copy.ctaText ? `<div class="rb2-section" style="padding:22px 48px 34px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="rb2-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="rb2-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="rb2-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr></table>
</body></html>`
}

/* ─────────────────────── Repeat Booking Email 3 — anniversary ──────────────
   Two designs joined: Email 3 WF's hero on top (the photo with rounded foot
   corners, the logo, the split headline in Lora with an italic first and last
   word, baked transparent), then Email 1 WF's body as Repeat Booking Email 2
   has it (the stay cards with photos baked flat, the code and its terms, the
   design-system button). The campaign eyebrow sits on the photo just above
   the headline. No pill on the hero: the email's one button is last. Reads
   in the brief's order: memory, offer, stay types, code and terms, closing,
   sign-off, "Book your return".                                           */
function buildTemplateRB3({ client, copy, images, footerData, isHeroGenerated = false,
  heroScale=1, heroX=0, heroY=0,
  textSize=44, textTop=34, textLeft=52,
  logoColor='original', logoTop=64, logoSize=44,
  img1Scale=1, img1X=0, img1Y=0,
  img2Scale=1, img2X=0, img2Y=0,
  img3Scale=1, img3X=0, img3Y=0,
  img4Scale=1, img4X=0, img4Y=0,
  img5Scale=1, img5X=0, img5Y=0,
  btnImgUrl = null, cardBtnImgUrl = null,
  cardsGenerated = [false, false, false, false, false],
}) {
  const heroImg = images?.[0]?.url || ''
  const cardImgs = [1, 2, 3, 4, 5].map(i => images?.[i]?.url || '')
  const cardTf = [
    wfCrop(img1X, img1Y, img1Scale),
    wfCrop(img2X, img2Y, img2Scale),
    wfCrop(img3X, img3Y, img3Scale),
    wfCrop(img4X, img4Y, img4Scale),
    wfCrop(img5X, img5Y, img5Scale),
  ]

  const memoryParas = String(copy.bodyText   || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const offerParas  = String(copy.bodyBlock2 || '').split(/\n{2,}/).map(s => s.trim()).filter(Boolean)
  const closing    = (copy.closingLine || '').replace(/\n/g, '<br>')
  const signOff    = (copy.signOff     || '').replace(/\n/g, '<br>')
  const footerLine = (copy.footerLine  || '').replace(/\n/g, '<br>')
  const logoUrl = client?.logoUrl || ''

  const pageBg    = footerData?.bgColor || '#ffffff'
  const accent    = footerData?.buttonColor || '#1a73e8'
  const btnText   = wfButtonText(accent)
  const secondary = footerData?.secondaryColor || accent

  const _rgb = pageBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  const _r = _rgb ? parseInt(_rgb[1],16) : 255
  const _g = _rgb ? parseInt(_rgb[2],16) : 255
  const _b = _rgb ? parseInt(_rgb[3],16) : 255
  const _lum = (0.299*_r + 0.587*_g + 0.114*_b)/255
  const lightBg      = _lum > 0.55
  const textCol      = lightBg ? '#1a1a1a' : '#ffffff'
  const mutedTextCol = lightBg ? '#595959' : '#d4d4d4'
  const cardBorder   = lightBg ? '#e6e6e6' : '#3a3a3a'
  const pillBg       = lightBg ? '#f1f3f4' : 'rgba(255,255,255,0.10)'

  const _mix = (hex, ratio) => {
    const m = (hex || '').match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!m) return pageBg
    const to = (a, b) => Math.round(b + (a - b) * ratio).toString(16).padStart(2, '0')
    return `#${to(parseInt(m[1],16), _r)}${to(parseInt(m[2],16), _g)}${to(parseInt(m[3],16), _b)}`
  }
  const cardTint = _mix(secondary, 0.16)

  const logoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
  const logoOverlayOnHero = logoUrl
    ? `<img src="${logoUrl}" alt="${client?.name||''}" style="display:inline-block;height:${logoSize}px;width:auto;max-width:100%;object-fit:contain;object-position:center;filter:${logoFilter};"/>`
    : `<div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${client?.name||''}</div>`

  /* Email 3 WF's split headline: the first word italic, the middle in heavy
     uppercase, the last word italic again. */
  const hw = (copy.headlineText || '').trim().split(/\s+/).filter(Boolean)
  const hwFirst = hw.length >= 2 ? hw[0] : ''
  const hwLast  = hw.length >= 3 ? hw[hw.length - 1] : ''
  const hwMain  = hw.length >= 3 ? hw.slice(1, -1).join(' ') : hw.length === 2 ? hw[1] : hw[0] || ''

  const cards = Array.isArray(copy.propertyCards) ? copy.propertyCards.filter(c => c && (c.name || c.description)) : []
  const cardBlock = (card, i) => {
    const hasSlot = i < cardImgs.length
    const img = hasSlot ? cardImgs[i] : ''
    const baked = cardsGenerated[i]
    const photo = !hasSlot ? '' : img
      ? (baked
          ? `<img src="${img}" alt="${card.name||''}" width="600" style="width:100%;height:320px;object-fit:cover;display:block;border-radius:12px;border:0;outline:none;"/>`
          : `<div style="position:relative;width:100%;height:320px;overflow:hidden;border-radius:12px;"><img src="${img}" alt="${card.name||''}" style="position:absolute;top:0;left:0;width:100%;height:320px;object-fit:cover;display:block;${cardTf[i]}"/></div>`)
      : `<div style="width:100%;height:320px;background:${pillBg};border-radius:12px;"></div>`
    /* Email 1 WF's card button, as on Repeat Booking Email 2's cards. */
    const cardCta = card.ctaText === undefined ? 'View Dates' : card.ctaText
    const cardHref = card.ctaUrl || copy.ctaUrl || '#'
    return `<div class="rb3-cardbox" style="background-color:${cardTint};border-radius:16px;padding:14px;margin-bottom:16px;">
      ${photo ? `<div style="line-height:0;font-size:0;">${photo}</div>` : ''}
      <div style="padding:${photo ? '14px' : '4px'} 6px 4px;">
        ${card.name ? `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:28px;font-weight:700;color:${textCol};">${card.name}</div>` : ''}
        ${card.description ? `<div style="font-family:Arial,sans-serif;font-size:16px;color:${textCol};line-height:24px;margin-top:8px;">${card.description}</div>` : ''}
        ${cardCta ? `<div style="margin-top:14px;">${cardBtnImgUrl
          ? `<a href="${cardHref}" style="display:block;text-decoration:none;outline:none;border:none;"><img src="${cardBtnImgUrl}" alt="${cardCta}" width="240" height="40" style="width:240px;height:40px;max-width:100%;display:block;border:0;outline:none;"/></a>`
          : `<table cellpadding="0" cellspacing="0" border="0" style="margin:0;max-width:100%;"><tr><td style="background:${accent};border-radius:999px;">
              <a href="${cardHref}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${cardCta} &rarr;</a>
            </td></tr></table>`
        }</div>` : ''}
      </div>
    </div>`
  }

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{margin:0;padding:0;color:#1a1a1a;}
  table{border-collapse:collapse;}
  .rb3-outer { width:100%!important; max-width:600px!important; }
  ${SHARED_MOBILE_CSS}
  @media only screen and (max-width:600px){
    .rb3-section   { padding-left:24px!important; padding-right:24px!important; }
    .rb3-hero      { height:560px!important; }
    .rb3-unittitle { font-size:20px!important; line-height:30px!important; }
    .rb3-btn-img   { width:100%!important; max-width:100%!important; }
    .rb3-btnwrap   { width:100%!important; }
    .rb3-cta       { display:block!important; padding:12px 20px!important; font-size:16px!important; line-height:16px!important; }
    .rb3-cardbox   { padding:14px!important; }
  }
</style></head>
<body style="margin:0;padding:32px 0 48px;background-color:#ffffff;">

<table class="rb3-outer" cellpadding="0" cellspacing="0" bgcolor="${pageBg}" style="width:100%;max-width:600px;margin:0 auto;background-color:${pageBg};border-collapse:collapse;border-radius:20px;overflow:hidden;">
<tr><td style="background-color:${pageBg};">

  <!-- HERO (Email 3 WF): logo centred, then the eyebrow and the split headline set left, low on the photo -->
  ${isHeroGenerated
    ? `<div style="line-height:0;font-size:0;background-color:${pageBg};"><a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;border:none;"><img src="${heroImg}" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0;outline:none;"/></a></div>`
    : `<div style="line-height:0;font-size:0;background-color:${pageBg};">
    <div class="rb3-hero" style="position:relative;width:100%;max-width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
      ${heroImg
        ? `<img src="${heroImg}" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
        : `<div style="width:100%;height:100%;background:${pillBg};"></div>`}
      <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
          <tr><td valign="top" align="center" style="vertical-align:top;text-align:center;padding:${logoTop}px ${textLeft}px 0;line-height:normal;">
            ${logoOverlayOnHero}
            ${(copy.campaignEyebrow || copy.headlineText) ? `<div style="text-align:left;margin-top:${textTop + 210}px;">
              ${copy.campaignEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;margin-bottom:14px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${copy.campaignEyebrow}</div>` : ''}
              ${hwFirst ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize * 0.8)}px;font-style:italic;font-weight:400;color:#ffffff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.35);margin-bottom:2px;">${hwFirst}</div>` : ''}
              ${hwMain ? `<div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#ffffff;line-height:1.02;text-shadow:0 2px 20px rgba(0,0,0,.3);">${hwMain}${hwLast ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:capitalize;font-size:${Math.round(textSize * 0.9)}px;">${hwLast}</span>` : ''}</div>` : ''}
            </div>` : ''}
          </td></tr>
        </table>
      </div>
    </div>
  </div>`}

  <!-- MEMORY, then the OFFER -->
  ${memoryParas.length ? `<div class="rb3-section" style="padding:26px 48px 0;background-color:${pageBg};">
    ${memoryParas.map((p, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${p}</div>`).join('')}
  </div>` : ''}
  ${offerParas.length ? `<div class="rb3-section" style="padding:16px 48px 0;background-color:${pageBg};">
    ${offerParas.map((p, i) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${textCol};${i ? 'margin-top:14px;' : ''}">${p}</div>`).join('')}
  </div>` : ''}

  <!-- THE CODE, then its terms -->
  ${copy.codeDisplay ? `<div class="rb3-section" style="padding:22px 48px 0;background-color:${pageBg};text-align:center;">
    <table cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;border-collapse:separate;"><tr><td style="background:#F0F0F0;border:1px solid #DEDEDE;border-radius:999px;padding:12px 28px;">
      <span style="display:inline-block;font-family:Arial,sans-serif;font-size:18px;line-height:22px;font-weight:400;letter-spacing:.02em;color:#3A3A3A;white-space:nowrap;">Code: <span style="font-weight:700;">${copy.codeDisplay}</span></span>
    </td></tr></table>
  </div>` : ''}
  ${copy.termsLine ? `<div class="rb3-section" style="padding:12px 48px 0;background-color:${pageBg};text-align:center;"><div style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;color:${mutedTextCol};">${copy.termsLine}</div></div>` : ''}

  <!-- STAY AGAIN OR TRY SOMETHING NEW (Email 1 WF's cards): a rule, the title, a card per stay type -->
  ${cards.length ? `<div class="rb3-section" style="padding:30px 48px 0;background-color:${pageBg};">
    <div style="height:0;border-top:1px solid ${cardBorder};line-height:0;font-size:0;">&nbsp;</div>
  </div>` : ''}
  ${copy.sectionHeadline && cards.length ? `<div class="rb3-section" style="padding:26px 48px 14px;text-align:center;background-color:${pageBg};"><div class="rb3-unittitle" style="font-family:'Lora',Georgia,serif;font-size:24px;line-height:32px;font-weight:700;color:${secondary};">${copy.sectionHeadline}</div></div>` : ''}
  ${cards.length ? `<div class="rb3-section" style="padding:${copy.sectionHeadline ? 4 : 26}px 48px 8px;background-color:${pageBg};">${cards.map((c, i) => cardBlock(c, i)).join('')}</div>` : ''}

  <!-- CLOSING, then the sign-off -->
  ${closing ? `<div class="rb3-section" style="padding:26px 48px 0;background-color:${pageBg};"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;color:${mutedTextCol};">${closing}</div></div>` : ''}
  ${signOff ? `<div class="rb3-section" style="padding:${closing ? 12 : 26}px 48px 0;background-color:${pageBg};"><div style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;color:${textCol};">${signOff}</div></div>` : ''}

  <!-- THE ONE CTA, last -->
  ${copy.ctaText ? `<div class="rb3-section" style="padding:22px 48px 34px;text-align:center;background-color:${pageBg};">${btnImgUrl
    ? `<a href="${copy.ctaUrl||'#'}" style="display:block;text-decoration:none;outline:none;border:none;"><img class="rb3-btn-img" src="${btnImgUrl}" alt="${copy.ctaText}" width="343" style="width:343px;max-width:100%;display:block;margin:0 auto;border:0;outline:none;"/></a>`
    : `<table class="rb3-btnwrap" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;max-width:100%;"><tr><td align="center" style="background:${accent};border-radius:999px;"><a class="rb3-cta" href="${copy.ctaUrl||'#'}" style="display:inline-block;padding:12px 40px;font-family:Arial,sans-serif;font-size:16px;line-height:16px;font-weight:700;letter-spacing:.04em;color:${btnText}!important;-webkit-text-fill-color:${btnText};text-decoration:none!important;">${copy.ctaText} &rarr;</a></td></tr></table>`
  }</div>` : ''}

  <div style="background-color:${pageBg};">${buildFooter(client, footerData, { defaultBg: pageBg, textColor: mutedTextCol, dividerColor: cardBorder, secondaryColor: secondary, compactMobile: true, wfFooter: true, leadLine: footerLine })}</div>

</td></tr></table>
</body></html>`
}

/* ─────────────────────────── registry ──────────────────────────────────── */

/* ── Adjust design panel controls (Dec 2026) ──────────────────────────────
   Every slider says what it moves and shows which way at its two ends.
   Photos: raising "Left" slides the photo right and "Top" slides it down
   (wfCrop / weeklyCrop). The headline's "Left" is its side margin, and its
   "Top" is spacing that some layouts measure from the bottom, so those get
   two-way icons rather than a direction. */
function edMeta(section, name) {
  const photo = section === 'image' || /^sub\d$/.test(section)
  if (photo) {
    if (name === 'Zoom') return { label: 'Zoom', start: IconZoomOut, end: IconZoomIn }
    if (name === 'Left') return { label: 'Move left or right', start: IconArrowLeft, end: IconArrowRight }
    if (name === 'Top')  return { label: 'Move up or down', start: IconArrowUp, end: IconArrowDown }
  }
  if (section === 'route') {
    if (name === 'StartX') return { label: 'Starts: left or right', hint: 'Put the dot on the stay in your header photo', start: IconArrowLeft, end: IconArrowRight }
    if (name === 'StartY') return { label: 'Starts: up or down', start: IconArrowUp, end: IconArrowDown }
    if (name === 'EndX') return { label: 'Ends: left or right', hint: 'Put the dot on something in your last photo', start: IconArrowLeft, end: IconArrowRight }
    if (name === 'EndY') return { label: 'Ends: up or down', start: IconArrowUp, end: IconArrowDown }
  }
  if (section === 'headline') {
    if (name === 'Words') return { label: 'Move up or down', hint: 'Put the words on the calmest part of the photo', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Sun') return { label: 'Move up or down', hint: 'Moves the sun ring or the voice line', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Line') return { label: 'Midweek line', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Lift') return { label: 'Move up or down', hint: 'Moves the headline', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Size') return { label: 'Text size', start: IconMinus, end: IconPlus }
    if (name === 'Move') return { label: 'Move up or down', hint: 'Stops when it reaches the logo', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Top')  return { label: 'Vertical spacing', start: IconArrowsVertical, end: IconArrowsVertical }
    if (name === 'Left') return { label: 'Side margin', hint: 'Higher makes the headline narrower', start: IconArrowsHorizontal, end: IconArrowsHorizontal }
  }
  if (section === 'week' && name === 'Line') return { label: 'Move up or down', hint: 'Moves the week strip', start: IconArrowUp, end: IconArrowDown }
  if (section === 'snaps' && name === 'Move') return { label: 'Move up or down', hint: 'Moves the calendar and both photos together', start: IconArrowUp, end: IconArrowDown }
  if (section === 'logo') {
    if (name === 'Size')  return { label: 'Size', start: IconMinus, end: IconPlus }
    if (name === 'Top')   return { label: 'Distance from the top', start: IconArrowUp, end: IconArrowDown }
    if (name === 'Right') return { label: 'Distance from the right', start: IconArrowsHorizontal, end: IconArrowsHorizontal }
  }
  return { label: name }
}

function EdSlider({ ctrl, label, hint, start: Start, end: End }) {
  const shown = ctrl.toDisplay ? ctrl.toDisplay(ctrl.val) : ctrl.val
  return (
    <div className="ed-ctrl">
      <div className="ed-ctrl-top">
        <span className="ed-ctrl-label">{label}</span>
        <span className="ed-ctrl-val">{shown}{ctrl.unit === 'x' ? '×' : ''}</span>
      </div>
      <div className="ed-ctrl-row">
        {Start && <Start size={16} stroke={2} aria-hidden="true" />}
        <input type="range" min={ctrl.min} max={ctrl.max} step={ctrl.step} value={ctrl.val}
          aria-label={label} onChange={e => ctrl.set(Number(e.target.value))} />
        {End && <End size={16} stroke={2} aria-hidden="true" />}
      </div>
      {hint && <div className="ed-ctrl-hint">{hint}</div>}
    </div>
  )
}

function EdChoice({ label, value, onChange, options }) {
  return (
    <div className="ed-ctrl">
      <div className="ed-ctrl-top"><span className="ed-ctrl-label">{label}</span></div>
      <div className="ed-choice" role="radiogroup" aria-label={label}>
        {options.map(o => (
          <button key={o.key} type="button" role="radio" aria-checked={value === o.key}
            className={value === o.key ? 'ed-choice-on' : ''} onClick={() => onChange(o.key)}>
            {o.swatch && <span className="ed-swatch" style={{ background: o.swatch }} />}{o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function EdSwitch({ label, hint, on, onChange }) {
  return (
    <div className="ed-ctrl">
      <label className="ed-switch-row">
        <span>
          <span className="ed-ctrl-label">{label}</span>
          {hint && <span className="ed-ctrl-hint" style={{ display: 'block' }}>{hint}</span>}
        </span>
        <button type="button" role="switch" aria-checked={on} className={`ed-switch${on ? ' ed-switch-on' : ''}`} onClick={() => onChange(!on)}>
          <span />
        </button>
      </label>
    </div>
  )
}

function EdSection({ title, icon, open, onToggle, children }) {
  return (
    <div className="ed-section">
      <button type="button" className={`ed-section-head${open ? ' ed-open' : ''}`} onClick={onToggle} aria-expanded={open}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{icon}{title}</span>
        <IconChevronDown size={16} stroke={2} className="ed-chev" aria-hidden="true" />
      </button>
      {open && <div className="ed-body">{children}</div>}
    </div>
  )
}

const TINTS = [
  { key: 'original', label: 'Original' },
  { key: 'white',    label: 'White', swatch: '#ffffff' },
  { key: 'black',    label: 'Black', swatch: '#181d27' },
]

const TEMPLATES = [
  { id:17, label:'✅ Week 2', build:buildTemplateWeek2v2 },
  { id:16, label:'✅ Week 3',  build:buildTemplateWeek3v2 },
  { id:13, label:'✅ Week 5',  build:buildTemplateWeek5v2 },
  { id:18, label:'✅ Week 6', build:buildTemplateWeek6v2 },
  { id:19, label:'✅ Week 4', build:buildTemplateWeek4v2b },
  { id:23, label:'✅ Week 9', build:buildTemplateWeek9, adminOnly:true },
  { id:24, label:'✅ Week 7',   build:buildTemplateWeek7v2 },
  { id:25, label:'✅ Week 8',   build:buildTemplateWeek8v2 },
  { id:31, label:'✅ Week 1 WF', build:(a) => linkAllImages(buildTemplateWeek1WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:32, label:'✅ Week 2 WF', build:(a) => linkAllImages(buildTemplateWeek2WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:33, label:'✅ Week 3 WF', build:(a) => linkAllImages(buildTemplateWeek3WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:34, label:'✅ Week 4 WF', build:(a) => linkAllImages(buildTemplateWeek4WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:35, label:'✅ Email 5 WF', build:(a) => linkAllImages(buildTemplateWeek5WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:36, label:'✅ Email 6 WF', build:(a) => linkAllImages(buildTemplateWeek6WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:37, label:'✅ Email 7 WF', build:(a) => linkAllImages(buildTemplateWeek7WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:38, label:'✅ Email 8 WF', build:(a) => linkAllImages(buildTemplateWeek8WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:39, label:'✅ Email 9 WF', build:(a) => linkAllImages(buildTemplateWeek9WF(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), welcomeFlowOnly:true },
  { id:41, label:'Repeat Booking Email 1', build:(a) => linkAllImages(buildTemplateRB1(a), a?.copy?.ctaUrl || a?.footerData?.websiteUrl || '#'), repeatBookingOnly:true },
  /* Not through linkAllImages: the brief allows no links inside the stay
     cards. The baked hero carries its own link to the CTA. */
  { id:42, label:'Repeat Booking Email 2', build:buildTemplateRB2, repeatBookingOnly:true },
  { id:43, label:'Repeat Booking Email 3', build:buildTemplateRB3, repeatBookingOnly:true },
  { id:20, label:'🧪 Test',   build:buildTemplateTest,  adminOnly:true },
]

/* The weekly layouts in week order (2, 3, 4 … 9), whatever order they sit in
   above. Both the tab row and the remembered tab use this one list, so the
   saved choice (kept by template id) still opens the right layout. */
const weekNumber = t => Number((String(t.label).match(/Week (\d+)/) || [])[1] || 99)
/* The automatic designs (weeklyDesigns.js) lead the row, and only on an email
   the design step has filled in: without its lines and photos they are empty. */
const DESIGN_TEMPLATES = DESIGNS.map(d => ({ id: d.id, label: d.name, design: d, build: () => '' }))
/* The email mixed from parts (weeklyMix.js). Its design is made from the parts it has. */
const MIX_TEMPLATE = { id: MIX_ID, label: MIX_NAME, design: { name: MIX_NAME }, build: () => '' }
const hasDesign = (s) => !!s.designDetails && !!autoClient(s.selectedClient?.ghl?.locationId)
const FIRST_ONLY = [DESIGNS[0]?.id]   // emails made before there were five
const filledDesigns = (s) => (hasDesign(s) ? s.designFits || FIRST_ONLY : null)
/* The row shows every design the email is filled for, and any added to the
   studio since it was made: choosing one of those fills it in. A design that was
   tried and has nothing to show here (no photo from above, say) is left out. */
const rowDesigns = (filled, details, mixes) => filled && [...(mixes ? [MIX_ID] : []), ...DESIGNS.filter(d => !d.retired).map(d => d.id).filter(id => filled.includes(id) || !(details?.made || filled).includes(id))]
const rowNow = (s) => rowDesigns(filledDesigns(s), s.designDetails, canMix(s))
function weeklyTemplateList(isAdmin, designIds = null) {
  const weeks = TEMPLATES
    .filter(t => !t.welcomeFlowOnly && !t.repeatBookingOnly && (!t.adminOnly || isAdmin))
    .sort((a, b) => weekNumber(a) - weekNumber(b))
  return designIds ? [...[MIX_TEMPLATE, ...DESIGN_TEMPLATES].filter(t => designIds.includes(t.id)), ...weeks] : weeks
}


/* ─────────────────────────── component ─────────────────────────────────── */
/**
 * welcomeFlow flips which templates are offered: the Welcome Flow Campaign sees
 * only its own (welcomeFlowOnly) templates, the Weekly Email Campaign sees only
 * the weekly ones. Everything else — Puppeteer generation, the edit controls,
 * zoom, mobile view — is shared, so both workflows behave identically.
 */
/* The welcome headers' headline slider (Pooja, 18 Dec 2026): moves the headline, with its eyebrow,
   up or down from where the design put it. 0 leaves the header exactly as drawn. */
const shiftHead = (a, by) => {
  const d = Math.round(Number(by) || 0)
  if (!a || !d || !Array.isArray(a.baselines)) return a
  return { ...a, baselines: a.baselines.map(b => b + d), ...(a.browY != null ? { browY: a.browY + d } : {}), ...(a.foot != null ? { foot: a.foot + d } : {}) }
}

export default function TemplatePreview({ pulseGenBtn = false, welcomeFlow = false, templateId = null,
  /* bakedImages false draws the design from the photos themselves rather than
     the generated PNGs, so the welcome flow can offer the editable preview
     beside the rendered one. allowGenerate hides the Generate Images button
     on the rendered view, where the point is to keep the bakes there are.
     Both default to the weekly campaign's behaviour, which is unchanged. */
  bakedImages = true, allowGenerate = true }) {
  const { user } = useAuth()
  /* Decided by login.js from ADMIN_USERS and signed into the session token —
     not something the browser can grant itself. */
  const isAdmin = !!user?.isAdmin
  /* A weekly email reopens on the template it was left on: going back a step,
     reloading, or opening it from Saved emails. Same list as visibleTemplates. */
  const [active, setActive]         = useState(() => {
    if (welcomeFlow) return 0
    const id = useCampaignStore.getState().previewTemplateId
    const i  = id == null ? -1 : weeklyTemplateList(isAdmin, rowNow(useCampaignStore.getState())).findIndex(t => t.id === id)
    return i >= 0 ? i : 0
  })
  const [zoom,   setZoom]           = useState(1)
  const [mobileView, setMobileView] = useState(false)
  const [inbox, setInbox] = useState('light')       // light | partial | full, see lib/darkPreview. Preview only.
  const [phoneW, setPhoneW] = useState(390)          // wider only for an email that can't shrink to a phone
  const { theme } = useTheme()
  const dark = theme === 'dark'
  /* A welcome-flow email's template is decided by the week picked on the brief,
     so show that one and nothing else — offering the others would only let
     someone render a Week 2 email with Week 1's template and push it. If the
     week has no template yet, fall back to the whole welcome-flow set rather
     than showing an empty picker. */
  /* The repeat booking flow renders through this same welcomeFlow path; its
     templates are offered only when its page names one by templateId. */
  const wfTemplates = TEMPLATES.filter(t => t.welcomeFlowOnly)
  const wfForWeek   = templateId ? TEMPLATES.filter(t => t.id === templateId && (t.welcomeFlowOnly || t.repeatBookingOnly)) : []
  const designDetails = useCampaignStore(s => s.designDetails), filled = useCampaignStore(filledDesigns)
  const designMix = useCampaignStore(s => s.designMix), mixes = useCampaignStore(canMix)
  const designIds = rowDesigns(filled, designDetails, mixes)
  const [filling, setFilling]     = useState(null)   // the design being filled in, by id
  const [fillError, setFillError] = useState('')
  const fillDesign = async (t) => {
    const s = useCampaignStore.getState()
    setFilling(t.id); setFillError('')
    try {
      const plan = await planWeeklyDesign({ locationId: s.selectedClient?.ghl?.locationId, prompt: s.prompt, copy: s.generatedCopy,
        have: s.designFits ? { details: s.designDetails, images: s.selectedImages } : undefined, want: t.design.key })
      if (useCampaignStore.getState().generatedCopy?.headlineText !== s.generatedCopy?.headlineText) return   // another email is open now
      useCampaignStore.getState().addDesigns(plan)
      const now = useCampaignStore.getState(), i = weeklyTemplateList(isAdmin, rowNow(now)).findIndex(x => x.id === t.id)
      if (!plan.fits.includes(t.id)) setFillError(i < 0 ? `The brief or the photos are missing something ${t.label} needs.` : `${t.label} took too long to fill in. Choose it again.`)
      else if (i >= 0) { setActive(i); setMobileView(false) }
    } catch (err) { setFillError(`${t.label} couldn't be filled in: ${err.message.split('\n')[0].slice(0, 140)}. Choose it again.`) }
    finally { setFilling(null) }
  }
  const visibleTemplates = welcomeFlow
    ? (wfForWeek.length ? wfForWeek : wfTemplates)
    : weeklyTemplateList(isAdmin, designIds)

  /* Welcome Flow fixes the template when the week is picked on the brief, so
     open on that one rather than on whatever happens to be first. Without this
     the picker always starts at index 0 — Week 1 WF — even for a Week 2 email. */
  useEffect(() => {
    if (!templateId) return
    const i = visibleTemplates.findIndex(t => t.id === templateId)
    if (i >= 0) setActive(i)
  }, [templateId])

  // Send-test-email state (admin only)
  const [sendingTest, setSendingTest] = useState(false)
  const [testResult,  setTestResult]  = useState(null)   // { ok: bool, msg: string }

  const { selectedClient, generatedCopy, selectedImages, setRenderedHtml, imageGenHtml, setImageGenHtml, headerStyle, imageStyle, aiReasoning, aiRecommendDone, clientFooter, setClientFooter, setTemplateLabel, locationId } = useCampaignStore(s => ({
    selectedClient:   s.selectedClient,
    generatedCopy:    s.generatedCopy,
    selectedImages:   s.selectedImages,
    setRenderedHtml:  s.setRenderedHtml,
    imageGenHtml:     s.imageGenHtml,
    setImageGenHtml:  s.setImageGenHtml,
    headerStyle:      s.headerStyle,
    imageStyle:       s.imageStyle,
    aiReasoning:      s.aiReasoning,
    aiRecommendDone:  s.aiRecommendDone,
    clientFooter:     s.clientFooter,
    setClientFooter:  s.setClientFooter,
    setTemplateLabel: s.setTemplateLabel,
    locationId:       s.locationId,
  }))

  const tpl = visibleTemplates[active]
  const isMix = tpl?.id === MIX_ID
  const design = useMemo(() => (isMix ? mixDesign(designMix) : tpl?.design || null), [isMix, designMix, tpl])

  // Sync selected template label to store so ApprovalPanel can use it for naming
  useEffect(() => {
    if (tpl?.label) setTemplateLabel(tpl.label.replace(/^[⭐🖼]\s*/, '').trim())
    if (!welcomeFlow) useCampaignStore.setState({ previewTemplateId: tpl?.id ?? null })
  }, [active])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── Hero editor — all week templates ─────────────────────────────────────────
  /* Templates that take the editor's sliders (hero scale/offset, text size and
     position, logo). Same set as isWeekTemplate / isHeroGenerated. */
  const isEditable = !!design || isMix || [10, 11, 13, 16, 17, 18, 19, 20, 23, 24, 25, 31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43].includes(tpl?.id)
  const [heroScale,   setHeroScale]   = useState(1)
  const [heroX,       setHeroX]       = useState(0)
  const [heroY,       setHeroY]       = useState(0)
  const [textSize,    setTextSize]    = useState(34)
  const [textTop,     setTextTop]     = useState(32)
  const [textLeft,    setTextLeft]    = useState(36)
  const [logoColor,        setLogoColor]        = useState('original') // 'original' | 'white' | 'black'
  const [footerLogoColor, setFooterLogoColor]  = useState('original') // 'original' | 'white' | 'black'
  /* The recoloured footer logo as a PNG ({ key, url }): Gmail drops the CSS
     filter that recolours it live, so a white or black logo is baked once per
     logo and colour and the email carries the PNG. */
  const [footerLogoBaked, setFooterLogoBaked] = useState(null)
  /* Set when this client has its own artwork for the button picked; null recolours the logo. */
  const footerAlt     = footerLogoAlt(selectedClient?.ghl?.locationId, footerLogoColor)
  const footerLogoKey = `${footerAlt?.id || selectedClient?.logoUrl}|${footerLogoColor}`
  const [footerLogoSize,  setFooterLogoSize]   = useState(56)   // bigger by default, so it rarely needs adjusting
  const [footerLogoBox,   setFooterLogoBox]    = useState(false) // white panel behind the footer logo, for the clients that need it
  /* The logo's own proportions, so the footer can carry HTML width/height
     attributes: Outlook on Windows ignores CSS sizing on images and showed the
     logo at the file's full size. Read once per client logo. */
  const [logoDims, setLogoDims] = useState(null)
  useEffect(() => {
    const src = selectedClient?.logoUrl || ''
    setLogoDims(null)
    if (!src) return
    let live = true
    const img = new Image()
    img.onload = () => { if (live && img.naturalWidth && img.naturalHeight) setLogoDims({ w: img.naturalWidth, h: img.naturalHeight }) }
    img.src = src
    return () => { live = false }
  }, [selectedClient?.logoUrl])
  const [logoTop,     setLogoTop]     = useState(24)
  const [logoRight,   setLogoRight]   = useState(36)
  const [logoSize,    setLogoSize]    = useState(70)
  /* Welcome Email 1 only: the headline is set into the photo, behind whatever
     stands in front. Off goes back to the older header. */
  const [headlineBehind, setHeadlineBehind] = useState(true)
  const [editorSection, setEditorSection] = useState(null) // 'image' | 'headline' | 'logo' | null
  const [editorOpen,    setEditorOpen]    = useState(true)
  const [img1Scale, setImg1Scale] = useState(1)
  const [img1X,     setImg1X]     = useState(0)
  const [img1Y,     setImg1Y]     = useState(0)
  const [img2Scale, setImg2Scale] = useState(1)
  const [img2X,     setImg2X]     = useState(0)
  const [img2Y,     setImg2Y]     = useState(0)
  const [img3Scale, setImg3Scale] = useState(1)
  const [img3X,     setImg3X]     = useState(0)
  const [img3Y,     setImg3Y]     = useState(0)
  const [img4Scale, setImg4Scale] = useState(1)
  const [img4X,     setImg4X]     = useState(0)
  const [img4Y,     setImg4Y]     = useState(0)
  /* Sub Image 5: Email 1's small story circle, and Email 2's fourth day. */
  const [img5Scale, setImg5Scale] = useState(1)
  const [img5X,     setImg5X]     = useState(0)
  const [img5Y,     setImg5Y]     = useState(0)
  /* Sub Images 6 and 7: Email 1's fourth and fifth stay cards. */
  const [img6Scale, setImg6Scale] = useState(1)
  const [img6X,     setImg6X]     = useState(0)
  const [img6Y,     setImg6Y]     = useState(0)
  const [img7Scale, setImg7Scale] = useState(1)
  const [img7X,     setImg7X]     = useState(0)
  const [img7Y,     setImg7Y]     = useState(0)
  /* Sub Image 8: the weekly Season line design's last photo. */
  const [img8Scale, setImg8Scale] = useState(1)
  const [img8X,     setImg8X]     = useState(0)
  const [img8Y,     setImg8Y]     = useState(0)
  /* Sub Image 9: Welcome Email 5's last photo. */
  const [img9Scale, setImg9Scale] = useState(1)
  const [img9X,     setImg9X]     = useState(0)
  const [img9Y,     setImg9Y]     = useState(0)
  /* How far a weekly design's headline is moved from its own place, in pixels. */
  const [headMove,  setHeadMove]  = useState(0)
  /* Email 8's snapshot captions, when the copy has none: written by the AI or typed in the editor (18 Dec 2026). */
  const [snapCaptions, setSnapCaptions] = useState('')
  const snapAsked = useRef(null)

  /* Every Adjust Design value, by the name it is saved under. */
  const EDITOR_SETTERS = {
    heroScale: setHeroScale, heroX: setHeroX, heroY: setHeroY,
    textSize: setTextSize, textTop: setTextTop, textLeft: setTextLeft, headlineBehind: setHeadlineBehind,
    logoColor: setLogoColor, logoTop: setLogoTop, logoRight: setLogoRight, logoSize: setLogoSize,
    footerLogoColor: setFooterLogoColor, footerLogoSize: setFooterLogoSize, footerLogoBox: setFooterLogoBox,
    footerLogoBaked: setFooterLogoBaked,
    img1Scale: setImg1Scale, img1X: setImg1X, img1Y: setImg1Y,
    img2Scale: setImg2Scale, img2X: setImg2X, img2Y: setImg2Y,
    img3Scale: setImg3Scale, img3X: setImg3X, img3Y: setImg3Y,
    img4Scale: setImg4Scale, img4X: setImg4X, img4Y: setImg4Y,
    img5Scale: setImg5Scale, img5X: setImg5X, img5Y: setImg5Y,
    img6Scale: setImg6Scale, img6X: setImg6X, img6Y: setImg6Y,
    img7Scale: setImg7Scale, img7X: setImg7X, img7Y: setImg7Y,
    img8Scale: setImg8Scale, img8X: setImg8X, img8Y: setImg8Y,
    img9Scale: setImg9Scale, img9X: setImg9X, img9Y: setImg9Y,
    headMove: setHeadMove, snapCaptions: setSnapCaptions,
  }
  /* The template whose saved positions have been applied. Mirroring waits for
     it, or the first render's defaults would be written over the saved ones. */
  const [editorReadyFor, setEditorReadyFor] = useState(null)
  const [chatBefore, setChatBefore] = useState(null)      // Emails 3 to 7 and 9, see below

  /* Where a design's header starts: its logo, headline size and footer logo. */
  const cameFromDesign = useRef(false)
  const startDesign = (g) => { setTextSize(g.look.textSize); setLogoColor(g.look.logoColor); setLogoTop(g.look.logoTop); setLogoSize(g.look.logoSize); setFooterLogoColor(g.footerLogo || 'brand') }

  /* Other parts in the mixed email. A slider stays as it was set while its photo
     is still in the same part, and starts again when it is not. */
  const showMix = (ids) => {
    const was = mixDesign(designMix), now = mixDesign(ids), moved = [[setHeroX, setHeroY, setHeroScale], [setImg1X, setImg1Y, setImg1Scale], [setImg2X, setImg2Y, setImg2Scale], [setImg3X, setImg3Y, setImg3Scale], [setImg4X, setImg4Y, setImg4Scale],
      [setImg5X, setImg5Y, setImg5Scale], [setImg6X, setImg6Y, setImg6Scale], [setImg7X, setImg7Y, setImg7Scale], [setImg8X, setImg8Y, setImg8Scale], [setImg9X, setImg9Y, setImg9Scale]]
    const name = (g, i) => `${g?.slots[i]?.key} ${g?.slots[i]?.desc}`
    useCampaignStore.setState({ designMix: ids })
    if (was?.parts[0] !== now.parts[0]) { startDesign(now); setHeadMove(0) }
    moved.forEach(([x, y, scale], i) => { if (name(was, i) !== name(now, i)) { x(0); y(0); scale(1) } })
  }
  /* An AI email made before mixing has no parts chosen yet, and one may have a part
     taken out of the studio since: that place is chosen again, the rest stay. */
  useEffect(() => {
    if (!isMix || (designMix && designMix.every(partById))) return
    const ids = pickMix(emailOf(useCampaignStore.getState()), { near: designMix?.filter(partById) || null })
    if (ids) showMix(ids); else setActive(a => a + 1)
  }, [isMix, designMix])  // eslint-disable-line react-hooks/exhaustive-deps

  // Reset slider defaults when switching between editable templates
  useEffect(() => {
    if (!isEditable) return
    setHeroScale(1); setHeroX(0); setHeroY(0)
    setImg1Scale(1); setImg1X(0); setImg1Y(0)
    setImg2Scale(1); setImg2X(0); setImg2Y(0)
    setImg3Scale(1); setImg3X(0); setImg3Y(0)
    setImg4Scale(1); setImg4X(0); setImg4Y(0)
    setImg5Scale(1); setImg5X(0); setImg5Y(0)
    setImg6Scale(1); setImg6X(0); setImg6Y(0)
    setImg7Scale(1); setImg7X(0); setImg7Y(0)
    setImg8Scale(1); setImg8X(0); setImg8Y(0)
    setImg9Scale(1); setImg9X(0); setImg9Y(0)
    setSnapCaptions('')
    setHeadMove(0)
    if (design) startDesign(design)
    /* a design's own footer logo colour stays with that design */
    if (!design && cameFromDesign.current) setFooterLogoColor('original')
    cameFromDesign.current = !!design
    if (tpl?.id === 10 || tpl?.id === 17) { setTextSize(38); setTextTop(32);  setTextLeft(24);  setLogoColor('original'); setLogoTop(32); setLogoRight(200); setLogoSize(40) }
    if (tpl?.id === 11) { setTextSize(40); setTextTop(14);  setTextLeft(52);  setLogoColor('white');    setLogoTop(40); setLogoRight(36);  setLogoSize(44) }
    if (tpl?.id === 13) { setTextSize(52); setTextTop(32);  setTextLeft(36);  setLogoColor('white');    setLogoTop(28); setLogoRight(36);  setLogoSize(40) }
    if (tpl?.id === 16) { setTextSize(40); setTextTop(14);  setTextLeft(52);  setLogoColor('white');    setLogoTop(40); setLogoRight(36);  setLogoSize(44) }
    if (tpl?.id === 18 || tpl?.id === 19) { setTextSize(38); setTextTop(32);  setTextLeft(24);  setLogoColor('original'); setLogoTop(12); setLogoRight(24);  setLogoSize(40) }
    if (tpl?.id === 24) { setTextSize(54); setTextTop(60);  setTextLeft(24);  setLogoColor('original'); setLogoTop(48); setLogoRight(200); setLogoSize(40) }
    if (tpl?.id === 20) { setTextSize(38); setTextTop(32); setTextLeft(24); setLogoColor('original'); setLogoTop(24); setLogoRight(200); setLogoSize(40) }
    if (tpl?.id === 25) { setTextSize(48); setTextTop(108); setTextLeft(28); setLogoColor('white');    setLogoTop(28); setLogoRight(28);  setLogoSize(40) }
    if (tpl?.id === 23) { setTextSize(68); setTextTop(80);  setTextLeft(64); setLogoColor('white');    setLogoTop(28); setLogoRight(28);  setLogoSize(44) }
    if (tpl?.id === 31 || tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36) { setTextSize(44); setTextTop(34);  setTextLeft(52); setLogoColor('original'); setLogoTop(64); setLogoRight(200); setLogoSize(44) }
    setHeadlineBehind(true)
    // Repeat Booking Email 1 opens on its own build defaults: Heading 1 at 38, logo 44 high, 40 down
    if (tpl?.id === 41) { setTextSize(38); setLogoColor('original'); setLogoTop(40); setLogoSize(44) }
    // Email 2's arch header: a larger logo and a calmer headline than the others start with
    if (tpl?.id === 32) { setTextSize(35); setLogoSize(66) }
    // Email 9's speech bubble
    if (tpl?.id === 39) { setTextSize(44); setLogoColor('original'); setLogoTop(50); setLogoSize(54) }
    // Email 3's painted words
    if (tpl?.id === 33) { setTextSize(44); setTextTop(34); setLogoColor('original'); setLogoTop(26); setLogoSize(52) }
    // Email 5's guest story page
    if (tpl?.id === 35) { setTextSize(44); setLogoColor('original'); setLogoTop(30); setLogoSize(48) }
    // Email 6's door hanger
    if (tpl?.id === 36) { setTextSize(44); setLogoColor('original'); setLogoSize(46) }
    if (tpl?.id === 38) { setTextSize(44); setLogoColor('original'); setLogoTop(30); setLogoSize(44) }
    // Email 4's route: textLeft and textTop are where its line starts
    if (tpl?.id === 34) { setTextSize(44); setTextLeft(START.x); setTextTop(START.y); setLogoColor('original'); setLogoTop(28); setLogoSize(56) }
    // Email 7's line across the photo
    if (tpl?.id === 37) { setTextSize(44); setTextTop(34); setLogoColor('original'); setLogoTop(30); setLogoSize(60) }
    // Repeat Booking Email 2 is Email 1 WF's design, so it opens on Email 1 WF's defaults
    if (tpl?.id === 42) { setTextSize(44); setTextTop(34); setTextLeft(52); setLogoColor('original'); setLogoTop(64); setLogoRight(200); setLogoSize(44) }
    // Repeat Booking Email 3's hero is Email 3 WF's, so it opens on Email 3 WF's defaults
    if (tpl?.id === 43) { setTextSize(44); setTextTop(34); setTextLeft(52); setLogoColor('original'); setLogoTop(64); setLogoRight(200); setLogoSize(44) }
    /* An email reopens with its sliders where they were left: a welcome flow
       email from its database row, handed over through the store; a weekly
       one from its draft or its saved copy. Applied after the defaults above,
       and only for the template they were made on. */
    const saved = useCampaignStore.getState().editorSettings
    /* Emails 3 to 7 and 9 had their logo and headline as live text. Those settings belong
       to that older layout, so they are kept aside for emails still in it. */
    const was = { 38: { textSize: 34, logoTop: 24, logoSize: 70, logoColor: 'original', heroX: 0, heroY: 0, heroScale: 1, img1X: 0, img1Y: 0, img1Scale: 1, img2X: 0, img2Y: 0, img2Scale: 1 }, 36: { textSize: 44, textTop: 34, textLeft: 52, logoTop: 64, logoSize: 44, logoColor: 'original', heroX: 0, heroY: 0, heroScale: 1, img1X: 0, img1Y: 0, img1Scale: 1, img2X: 0, img2Y: 0, img2Scale: 1 }, 35: { textSize: 44, textTop: 34, textLeft: 52, logoTop: 64, logoSize: 44, logoColor: 'original', heroX: 0, heroY: 0, heroScale: 1, img1X: 0, img1Y: 0, img1Scale: 1, img2X: 0, img2Y: 0, img2Scale: 1, img3X: 0, img3Y: 0, img3Scale: 1 }, 33: { textSize: 44, textTop: 34, textLeft: 52, logoTop: 64, logoSize: 44, logoColor: 'original', heroX: 0, heroY: 0, heroScale: 1, img1X: 0, img1Y: 0, img1Scale: 1, img2X: 0, img2Y: 0, img2Scale: 1, img3X: 0, img3Y: 0, img3Scale: 1, img4X: 0, img4Y: 0, img4Scale: 1 }, 34: { textSize: 34, textTop: 32, textLeft: 36, logoTop: 24, logoSize: 70, logoColor: 'original', heroX: 0, heroY: 0, heroScale: 1, img1X: 0, img1Y: 0, img1Scale: 1, img2X: 0, img2Y: 0, img2Scale: 1, img3X: 0, img3Y: 0, img3Scale: 1, img4X: 0, img4Y: 0, img4Scale: 1 }, 37: { textSize: 34, logoTop: 24, logoSize: 70, logoColor: 'original' } }, old = was[tpl?.id === 39 ? 37 : tpl?.id]
    const was9 = old ? (saved?.tplId === tpl?.id && saved.chatBefore) || { ...old, ...(saved?.tplId === tpl?.id ? Object.fromEntries(Object.keys(old).filter(k => saved[k] !== undefined).map(k => [k, saved[k]])) : {}) } : null
    setChatBefore(was9)
    if (saved && saved.tplId === tpl?.id) {
      for (const [key, set] of Object.entries(EDITOR_SETTERS)) if (saved[key] !== undefined && !(was9 && !saved.chatBefore && (key in was9 || key === 'textTop' || (tpl?.id === 37 && /^hero/.test(key)) || ([33, 34, 35, 36, 38].includes(tpl?.id) && /^(hero|img)/.test(key))))) set(saved[key])     // Email 7's header photo places itself by its horizon; the frames in Emails 3 to 6 are all new shapes
      /* Positions saved before the headline could be set into the photo belong to
         the older header. Every Email 1 opens on the approved header, the headline
         set behind the scenery (Pooja, 17 December: "This is not the design I had
         for email one"), with its own starting values; the older header stays one
         switch away ("Set into the photo"). */
      if (tpl?.id === 31 && saved.headlineBehind === undefined) {
        setHeadlineBehind(true)
        setTextSize(44); setTextTop(34); setLogoTop(64); setLogoSize(44)
      }
    }
    /* Email 2's sliders from before its arch header: the headline sat on the
       photo then and the logo on the light page, so those start fresh. Photo
       positions and the logo's size carry over. */
    if (tpl?.id === 32 && saved?.tplId === 32 && saved.archHeader !== 2) {
      if (!saved.archHeader) { setTextSize(35); setTextTop(34); setLogoColor('original') }
      if (saved.logoSize === 44) setLogoSize(66)              // both were only the old starting sizes
      if (saved.footerLogoSize === 40) setFooterLogoSize(56)
    }
    setEditorReadyFor(tpl?.id ?? null)
  }, [tpl?.id])  // eslint-disable-line react-hooks/exhaustive-deps

  /* Hand the current positions to the store as they change: the welcome flow
     saves them with the email, the weekly draft keeps them and Save stores them. */
  useEffect(() => {
    if (editorReadyFor !== (tpl?.id ?? null)) return
    useCampaignStore.setState({ editorSettings: {
      tplId: tpl?.id ?? null,
      ...(tpl?.id === 31 ? { headlineBehind } : tpl?.id === 32 ? { archHeader: 2 } : [33, 34, 35, 36, 37, 38, 39].includes(tpl?.id) ? { chatBefore, ...(tpl?.id === 38 ? { snapCaptions } : {}) } : {}),
      heroScale, heroX, heroY, textSize, textTop, textLeft,
      logoColor, logoTop, logoRight, logoSize, footerLogoColor, footerLogoSize, footerLogoBox, footerLogoBaked,
      img1Scale, img1X, img1Y, img2Scale, img2X, img2Y, img3Scale, img3X, img3Y,
      img4Scale, img4X, img4Y, img5Scale, img5X, img5Y, img6Scale, img6X, img6Y, img7Scale, img7X, img7Y,
      ...(design ? { img8Scale, img8X, img8Y, img9Scale, img9X, img9Y, headMove } : tpl?.id === 35 ? { img8Scale, img8X, img8Y, img9Scale, img9X, img9Y, headMove } : [32, 34, 36, 37, 38, 39].includes(tpl?.id) ? { headMove } : {}),
    } })
  }, [welcomeFlow, editorReadyFor, tpl?.id, headlineBehind, chatBefore, heroScale, heroX, heroY, textSize, textTop, textLeft,
      logoColor, logoTop, logoRight, logoSize, footerLogoColor, footerLogoSize, footerLogoBox, footerLogoBaked,
      img1Scale, img1X, img1Y, img2Scale, img2X, img2Y, img3Scale, img3X, img3Y,
      img4Scale, img4X, img4Y, img5Scale, img5X, img5Y, img6Scale, img6X, img6Y, img7Scale, img7X, img7Y, img8Scale, img8X, img8Y, img9Scale, img9X, img9Y, headMove, snapCaptions])

  // ── Week template image generation ───────────────────────────────────────────
  /* Every template with a Generate Images pipeline. Emails 4 and 5 were built
     with bakes but never added here, so their button was missing. */
  const isWeekTemplate = [10, 11, 13, 16, 17, 18, 19, 20, 23, 24, 25, 31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43].includes(tpl?.id)
  /* Seeded from the store and mirrored back into it, so the baked PNGs outlive
     this component: the welcome flow saves them with the email and hands them
     back when it is reopened. */
  const [weekGenUrls,     setWeekGenUrls]     = useState(() => useCampaignStore.getState().generatedUrls || {})
  /* Mirrored after each change, not inside the state updater: a store write
     during React's render phase is what its "cannot update a component while
     rendering" warning is about. */
  useEffect(() => { useCampaignStore.setState({ generatedUrls: weekGenUrls }) }, [weekGenUrls])
  const [weekGenLoading,  setWeekGenLoading]  = useState(false)
  const [weekGenError,    setWeekGenError]    = useState(null)
  const [weekGenTrigger,  setWeekGenTrigger]  = useState(0)

  /* ── the automatic designs ── */
  /* The header's headline is sized from its real width in the client's font. */
  const [headlineWidths, setHeadlineWidths] = useState(null)
  useEffect(() => {
    if (!design || !generatedCopy?.headlineText || !clientFooter) return
    let live = true
    measureHeader(generatedCopy, designDetails, clientFooter).then(w => { if (live) setHeadlineWidths(w) }).catch(() => {})
    return () => { live = false }
  }, [design, generatedCopy?.headlineText, designDetails?.coverLines, designDetails?.endLines, designDetails?.glassWords, designDetails?.wipe, clientFooter])
  /* The parts measure their words in the client's fonts and look at how bright a
     photo is behind them, so both are read before anything is made from them. */
  const [partFonts, setPartFonts] = useState(null)     // the footer data whose fonts are in
  const [photoLight, setPhotoLight] = useState({})     // by photo address; null when it couldn't be read
  const mixPhotos = isMix && design ? design.slots.map(sl => selectedImages?.[sl.index]).filter(i => i?.url) : []
  const unread = mixPhotos.filter(i => photoLight[i.url] === undefined), unreadKey = unread.map(i => i.url).join('|')
  useEffect(() => {
    if (!isMix || !clientFooter) return
    let live = true
    loadPartFonts(clientFooter).catch(() => {}).then(() => { if (live) setPartFonts(clientFooter) })
    return () => { live = false }
  }, [isMix, clientFooter])
  useEffect(() => {
    if (!unreadKey) return
    let live = true
    readLight(unread).then(all => { if (live) setPhotoLight(was => ({ ...was, ...Object.fromEntries(all.map(i => [i.url, i.light || null])) })) })
    return () => { live = false }
  }, [unreadKey])  // eslint-disable-line react-hooks/exhaustive-deps
  const mixBusy = isMix && (partFonts !== clientFooter || !!unreadKey)
  const designCtx = useMemo(() => {
    if (!design || !generatedCopy) return null
    const ctx = {
      design, copy: generatedCopy, details: designDetails, client: selectedClient, fd: clientFooter, images: isMix ? (selectedImages || []).map(i => (photoLight[i?.url] ? { ...i, light: photoLight[i.url] } : i)) : selectedImages || [],
      adj: [{ x: heroX, y: heroY, s: heroScale }, { x: img1X, y: img1Y, s: img1Scale }, { x: img2X, y: img2Y, s: img2Scale }, { x: img3X, y: img3Y, s: img3Scale }, { x: img4X, y: img4Y, s: img4Scale }, { x: img5X, y: img5Y, s: img5Scale }, { x: img6X, y: img6Y, s: img6Scale }, { x: img7X, y: img7Y, s: img7Scale }, { x: img8X, y: img8Y, s: img8Scale }, { x: img9X, y: img9Y, s: img9Scale }],
      look: { textSize, logoColor, logoTop, logoSize, move: headMove }, widths: headlineWidths,
      urls: bakedImages ? weekGenUrls[tpl?.id] : {},
      href: generatedCopy.ctaUrl || clientFooter?.websiteUrl || '#',
      footerLogo: { url: selectedClient?.logoUrl, color: footerLogoColor, ...logoDims },
    }
    const fd = clientFooter ? { ...clientFooter, logoColor: footerLogoColor, footerLogoSize, footerLogoBox, footerLogoDims: logoDims, footerLogoBakedUrl: footerLogoPicture(ctx) } : null
    const ground = footerBg(design, clientFooter)
    /* no glow round the footer logo (Pooja, 18 December 2026) */
    return { ...ctx, footerHtml: buildFooter(selectedClient, fd, { bgOverride: ground, wfFooter: true, logoEdge: { url: fd?.footerLogoBakedUrl, css: '' } }) }
  }, [design, tpl?.id, generatedCopy, designDetails, selectedClient, clientFooter, selectedImages, heroX, heroY, heroScale, img1X, img1Y, img1Scale, img2X, img2Y, img2Scale,
      img3X, img3Y, img3Scale, img4X, img4Y, img4Scale, img5X, img5Y, img5Scale, img6X, img6Y, img6Scale, img7X, img7Y, img7Scale, img8X, img8Y, img8Scale, img9X, img9Y, img9Scale, headMove, textSize, logoColor, logoTop, logoSize, headlineWidths, weekGenUrls, bakedImages, footerLogoColor, footerLogoSize, footerLogoBox, logoDims, isMix, partFonts, photoLight])
  /* Pictures still to make: not generated yet, or changed since. */
  const designTodo = useMemo(() => {
    if (!designCtx) return []
    const have = weekGenUrls[tpl?.id] || {}
    return (isMix ? mixPictures : designPictures)(designCtx).filter(p => !have[p.key] || have.marks?.[p.key] !== p.mark)
  }, [designCtx, weekGenUrls, tpl?.id])
  useEffect(() => {
    if (!design || weekGenTrigger === 0 || !designTodo.length) return
    const id = tpl.id
    setWeekGenLoading(true); setWeekGenError(null)
    Promise.all(designTodo.map(p => htmlToImage({ html: p.html, width: p.w, height: p.h, transparent: p.transparent, locationId, apiKey: selectedClient?.ghlApiKey }).then(r => [p, r.url])))
      .then(done => setWeekGenUrls(prev => {
        const was = prev[id] || {}
        return { ...prev, [id]: { ...was, ...Object.fromEntries(done.map(([p, url]) => [p.key, url])), marks: { ...was.marks, ...Object.fromEntries(done.map(([p]) => [p.key, p.mark])) } } }
      }))
      .catch(err => setWeekGenError(err.message))
      .finally(() => setWeekGenLoading(false))
  }, [weekGenTrigger])  // eslint-disable-line react-hooks/exhaustive-deps


  /* Welcome Email 1's header photo, read the moment it is picked, whoever's it
     is and whatever is in it. Enough open sky and the headline goes there; for
     any other photo the AI is asked what is near and what is far. The headline's
     font is loaded too, so it can be measured. */
  const wantsBehind = tpl?.id === 31 && headlineBehind
  const wantsLook = wantsBehind || tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 38 || tpl?.id === 34 || tpl?.id === 37 || tpl?.id === 39         // all need the headline's font and the logo's tone
  const photoUrl = wantsBehind || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 38 || tpl?.id === 34 || tpl?.id === 37 ? (selectedImages?.[0]?.url || selectedImages?.[0]?.thumbnailUrl || '') : ''
  const [heroPhoto, setHeroPhoto] = useState(null)        // { url, photo, read } — read: the AI has answered
  const [routeSpot, setRouteSpot] = useState(null)        // Email 4: { url, x, y, what } where the map line starts, or { url, error }
  const [behindFont, setBehindFont] = useState(null)
  const [logoLook, setLogoLook] = useState(undefined)     // undefined until it has been looked at
  useEffect(() => {
    if (!photoUrl) return
    let live = true
    loadPhoto(photoUrl).then(photo => { if (live) setHeroPhoto({ url: photoUrl, photo, read: photo.near !== undefined }) })
    return () => { live = false }
  }, [photoUrl])
  useEffect(() => {
    if (!wantsLook) return
    let live = true
    headlineFont(clientFooter, (tpl?.id === 39 ? chatHeadline(generatedCopy) : generatedCopy?.headlineText) || undefined).then(f => { if (live) setBehindFont(f) })
    return () => { live = false }
  }, [wantsLook, clientFooter?.titleFont, clientFooter?.fontFileLink])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!wantsLook) return
    let live = true
    logoTone(selectedClient?.logoUrl).then(t => { if (live) setLogoLook(t) })
    return () => { live = false }
  }, [wantsLook, selectedClient?.logoUrl])
  useEffect(() => {
    if (!wantsBehind || !allowGenerate) return
    const t = setTimeout(warmDepth, 1500)                 // fetch the AI early, so a first photo waits less
    return () => clearTimeout(t)
  }, [wantsBehind, allowGenerate])

  const heroReady = heroPhoto?.url === photoUrl && !!behindFont
  const behindFit = useMemo(() => {
    if (!wantsBehind || !photoUrl || !heroReady) return null
    const fit = (photo) => layoutBehind({
      photo, font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''),
      brandColor: clientFooter?.secondaryColor || clientFooter?.buttonColor,
      minTop: headlineTop(logoTop, logoSize, generatedCopy?.campaignEyebrow),
      maxBottom: 730,
      sizeBy: textSize / 44, nudge: textTop - 34, x: heroX, y: heroY, zoom: heroScale,
    })
    const b = fit(heroPhoto.photo)
    // until the AI answers, the same header with the headline clear on top
    return b.needsDepth ? { ...fit({ ...heroPhoto.photo, near: null }), needsDepth: true } : b
  }, [photoUrl, heroReady, heroPhoto, behindFont, generatedCopy?.headlineText, generatedCopy?.campaignEyebrow, generatedCopy?.heroCtaText, clientFooter?.secondaryColor, clientFooter?.buttonColor, logoTop, logoSize, textSize, textTop, heroX, heroY, heroScale])
  const needsDepth = !!behindFit?.needsDepth
  useEffect(() => {
    if (!needsDepth || !heroPhoto?.photo) return
    let live = true
    const { url, photo } = heroPhoto
    addDepth(photo).then(() => { if (live) setHeroPhoto(p => p?.url === url ? { url, photo, read: true } : p) })
    return () => { live = false }
  }, [needsDepth, heroPhoto?.url])  // eslint-disable-line react-hooks/exhaustive-deps
  /* Email 2's header: the headline measured in its own font, the logo in a
     colour that reads on the band. */
  const arch = useMemo(() => tpl?.id !== 32 ? null : shiftHead(layoutArch({
    font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''), fd: clientFooter,
    logoTop, logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44,
  }), headMove), [headMove, tpl?.id, behindFont, generatedCopy?.headlineText, clientFooter, logoTop, logoSize, logoLook, logoColor, textSize])
  /* Email 9's header: the question set into the photo's speech bubble. */
  const chat = useMemo(() => tpl?.id !== 39 ? null : shiftHead(layoutChat({
    font: behindFont, headline: chatHeadline(generatedCopy), logoTop, logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44,
  }), headMove), [headMove, tpl?.id, behindFont, generatedCopy?.headlineText, generatedCopy?.subjectLine, logoTop, logoSize, logoLook, logoColor, textSize])  // eslint-disable-line react-hooks/exhaustive-deps
  /* Email 7's header: where the line can run flat in this photo, or under it. */
  const midweek = useMemo(() => tpl?.id !== 37 ? null : shiftHead(layoutMidweek({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''), logoTop, logoSize, logoTone: logoLook, logoColor,
    sizeBy: textSize / 44, lineBy: textTop - 34, x: heroX, y: heroY, zoom: heroScale,
  }), headMove), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy?.headlineText, logoTop, logoSize, logoLook, logoColor, textSize, textTop, heroX, heroY, heroScale])
  /* Email 4's header: the photo, the headline and where the line sets off. */
  /* Email 4: the line's start is free for the AI's answer while the sliders sit at the default, or
     where the last answer put them for an earlier header photo (nobody has moved them by hand). */
  const routeAuto = useRef(null)
  const routeFree = tpl?.id === 34 && ((textLeft === START.x && textTop === START.y) || (!!routeAuto.current && routeAuto.current.url !== photoUrl && textLeft === routeAuto.current.sx && textTop === routeAuto.current.sy))
  const route = useMemo(() => tpl?.id !== 34 ? null : shiftHead(layoutRoute({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''), logoTop, logoSize, logoTone: logoLook, logoColor,
    sizeBy: textSize / 44, startX: textLeft, startY: textTop, x: heroX, y: heroY, zoom: heroScale,
    spot: routeFree && routeSpot?.url === photoUrl && !routeSpot.error ? routeSpot : null,
  }), headMove), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy?.headlineText, logoTop, logoSize, logoLook, logoColor, textSize, textLeft, textTop, heroX, heroY, heroScale, routeSpot, routeFree])
  /* Email 4's map line starts at the property: the AI looks at each header photo once. */
  useEffect(() => {
    if (!routeFree || !photoUrl || routeSpot?.url === photoUrl) return
    let live = true
    const known = ROUTE_SPOTS.get(photoUrl)
    ;(known ? Promise.resolve(known) : routeStart({ imageUrl: photoUrl }).then(r => { const got = r && !r.error ? r : { error: r?.error || 'no answer' }; if (!got.error) ROUTE_SPOTS.set(photoUrl, got); return got }))
      .catch(() => ({ error: 'no answer' }))
      .then(got => { if (live) setRouteSpot({ url: photoUrl, ...got }) })
    return () => { live = false }
  }, [routeFree, photoUrl])  // eslint-disable-line react-hooks/exhaustive-deps
  /* The answer goes into the line's start sliders, which are saved with the email: the start
     stays where it was found, and can still be moved by hand. A new header photo is asked
     again only while the sliders are where the last answer (or the default) put them. */
  useEffect(() => {
    if (tpl?.id !== 34 || !route?.onSpot) return
    routeAuto.current = { url: photoUrl, sx: route.sx, sy: route.sy }
    setTextLeft(route.sx); setTextTop(route.sy)
  }, [tpl?.id, route?.onSpot, route?.sx, route?.sy])  // eslint-disable-line react-hooks/exhaustive-deps
  /* Email 3's header: where the mark and the headline can be painted on this photo. */
  const quote = useMemo(() => tpl?.id !== 33 ? null : layoutQuote({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''), cta: renderBoldMarks(generatedCopy?.ctaText || '').replace(/<[^>]*>/g, ''), logoTop, logoSize, logoTone: logoLook, logoColor,
    sizeBy: textSize / 44, moveBy: textTop - 34, x: heroX, y: heroY, zoom: heroScale, accent: clientFooter?.buttonColor,
  }), [tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy?.headlineText, generatedCopy?.ctaText, logoTop, logoSize, logoLook, logoColor, textSize, textTop, heroX, heroY, heroScale, clientFooter?.buttonColor])
  /* Email 8's header: the arches, the calendar and the snapshots, sized to the words. */
  const arcade = useMemo(() => tpl?.id !== 38 ? null : shiftHead(layoutArcade({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, eyebrow: generatedCopy?.campaignEyebrow, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''),
    calTitle: calendarTitle(generatedCopy), captions: captionsOf(snapCaptions ? { snapshotCaptions: snapCaptions } : generatedCopy), has: [!!selectedImages?.[1]?.url, !!selectedImages?.[2]?.url],
    logoTop, logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44, moveBy: textTop - 34, x: heroX, y: heroY, zoom: heroScale, page: clientFooter?.bgColor || '#ffffff', dark: darkColour(clientFooter),
  }), headMove), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy, selectedImages, logoTop, logoSize, logoLook, logoColor, textSize, textTop, snapCaptions, heroX, heroY, heroScale, clientFooter])
  /* Email 8's phone header: the same words and photos, drawn for a 390px screen. */
  const arcadePhone = useMemo(() => tpl?.id !== 38 ? null : shiftHead(layoutArcade({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, eyebrow: generatedCopy?.campaignEyebrow, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''),
    calTitle: calendarTitle(generatedCopy), captions: captionsOf(snapCaptions ? { snapshotCaptions: snapCaptions } : generatedCopy), has: [!!selectedImages?.[1]?.url, !!selectedImages?.[2]?.url],
    logoTop, logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44, moveBy: Math.round((textTop - 34) * 1.3), x: heroX, y: heroY, zoom: heroScale, page: clientFooter?.bgColor || '#ffffff', dark: darkColour(clientFooter), phone: true,
  }), Math.round(headMove * 1.3)), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy, selectedImages, logoTop, logoSize, logoLook, logoColor, textSize, textTop, snapCaptions, heroX, heroY, heroScale, clientFooter])
  const writeSnapCaptions = (force = false) => {
    const shots = [selectedImages?.[1]?.url, selectedImages?.[2]?.url]
    if (tpl?.id !== 38 || !shots[0] || !shots[1]) return
    const key = shots.join('|')
    if (!force && snapAsked.current === key) return
    snapAsked.current = key
    snapshotCaptions({ photos: shots, words: [generatedCopy?.headlineText, generatedCopy?.subhead, generatedCopy?.bodyText, generatedCopy?.closingLine].filter(Boolean).join('\n') })
      .then(r => { if (r?.first || r?.second) setSnapCaptions([r.first, r.second].map(t => String(t || '').replace(/[,;\n]+/g, ' ').trim()).join(', ')) })
      .catch(() => {})
  }
  useEffect(() => {
    if (tpl?.id !== 38 || !allowGenerate || editorReadyFor !== 38) return
    if (snapCaptions || captionsOf(generatedCopy).length) return
    writeSnapCaptions()
  }, [tpl?.id, allowGenerate, editorReadyFor, snapCaptions, generatedCopy?.snapshotCaptions, selectedImages?.[1]?.url, selectedImages?.[2]?.url])  // eslint-disable-line react-hooks/exhaustive-deps
  /* Email 6's header: the door hanger, sized to its words. */
  const hanger = useMemo(() => tpl?.id !== 36 ? null : shiftHead(layoutHanger({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, headline: (generatedCopy?.headlineText || '').replace(/\.$/, ''), subhead: generatedCopy?.sectionSubhead || generatedCopy?.subhead,
    logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44, x: heroX, y: heroY, zoom: heroScale, band: bandColour(clientFooter),
  }), headMove), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy?.headlineText, generatedCopy?.sectionSubhead, generatedCopy?.subhead, logoSize, logoLook, logoColor, textSize, heroX, heroY, heroScale, clientFooter])
  /* Email 5's header: the guest's first words over its photo. And its last photo, with the closing line on it. */
  const story = useMemo(() => tpl?.id !== 35 ? null : shiftHead(layoutStory({
    photo: heroPhoto?.url === photoUrl ? heroPhoto.photo : null, font: behindFont, words: storyHead(generatedCopy), by: toldBy(generatedCopy), eyebrow: storyBrow(generatedCopy), under: storyUnder(generatedCopy),
    logoTop, logoSize, logoTone: logoLook, logoColor, sizeBy: textSize / 44, x: heroX, y: heroY, zoom: heroScale,
  }), headMove), [headMove, tpl?.id, heroPhoto, photoUrl, behindFont, generatedCopy?.quote, generatedCopy?.headlineText, generatedCopy?.guestFirstName, generatedCopy?.campaignEyebrow, generatedCopy?.sectionSubhead, logoTop, logoSize, logoLook, logoColor, textSize, heroX, heroY, heroScale])
  const lastUrl = tpl?.id === 35 ? (selectedImages?.[9]?.url || selectedImages?.[9]?.thumbnailUrl || '') : ''
  const [lastPhotoRead, setLastPhotoRead] = useState(null)
  useEffect(() => {
    if (!lastUrl) return
    let live = true
    loadPhoto(lastUrl).then(photo => { if (live) setLastPhotoRead({ url: lastUrl, photo }) })
    return () => { live = false }
  }, [lastUrl])
  const lastFit = useMemo(() => !lastUrl ? null : layoutLast({ photo: lastPhotoRead?.url === lastUrl ? lastPhotoRead.photo : null, font: behindFont, text: generatedCopy?.closingLine }), [lastUrl, lastPhotoRead, behindFont, generatedCopy?.closingLine])
  const photoBusy = mixBusy || (routeFree && !!photoUrl && routeSpot?.url !== photoUrl) || (!!photoUrl && (!heroReady || needsDepth)) || (!!lastUrl && lastPhotoRead?.url !== lastUrl) || ((tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 38 || tpl?.id === 34 || tpl?.id === 37 || tpl?.id === 39) && (!behindFont || logoLook === undefined))
  const behind = useMemo(() => {
    if (!wantsBehind || !photoUrl) return null
    if (!behindFit) return { waiting: true }
    return { ...behindFit, italic: behindFont.italic, logoFilter: logoFilterFor(logoColor, logoLook, behindFit) }
  }, [photoUrl, behindFit, behindFont, logoColor, logoLook])

  /* Email 8's footer is the darkest brand colour, so its logo picture is keyed to the colour and background it was drawn for */
  /* 'plain': logo pictures drawn before 18 Dec 2026 carry a glow, so they are drawn again at the next Generate */
  const footLogoKey = DARK_FOOT_TPLS.includes(tpl?.id) ? [selectedClient?.logoUrl, footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)), darkColour(clientFooter), 'dark', 'plain'].join('|')
    : [selectedClient?.logoUrl, footerLogoColor, clientFooter?.bgColor, 'plain'].join('|')
  const baseHtml = useMemo(() => {
    if (design) return designCtx ? outlookHarden(hideFromOutlook(linkAllImages((isMix ? buildMix : buildWeeklyDesign)(designCtx), designCtx.href))) : null
    /* Any copy at all is enough to draw the design. Email 9 has no headline,
       so a headline is not the test of whether there is something to show. */
    const hasCopy = !!generatedCopy && Object.values(generatedCopy).some(v => Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null && typeof v !== 'object')
    if (!hasCopy) return null
    if (!tpl.build) return null  // HCTI template uses image generation, not HTML build
    /* The weekly layouts have five photo places; an automatic design keeps more. */
    let effectiveImages = designDetails && !welcomeFlow ? selectedImages?.slice(0, 5) : selectedImages
    const tplUrls = (bakedImages ? weekGenUrls[tpl?.id] : null) || {}
    if (isWeekTemplate && (tplUrls.hero || tplUrls.sec || tplUrls.ter || tplUrls.card1 || tplUrls.card2 || tplUrls.card3 || tplUrls.card4 || tplUrls.card5)) {
      effectiveImages = [...(selectedImages || [])]
      if (tplUrls.hero)  effectiveImages[0] = { url: tplUrls.hero,  focalX: 50, focalY: 50 }
      /* Email 2 (32) uses card1/card2 for its square phone crops and passes them
         in explicitly, so they must not stand in for its day photos here. */
      if (tpl?.id !== 32 && tpl?.id !== 37 && !([33, 34, 35, 36, 38].includes(tpl?.id) && tplUrls.newLook)) {
        if (tplUrls.card1) effectiveImages[1] = { url: tplUrls.card1, focalX: 50, focalY: 50 }
        if (tplUrls.card2) effectiveImages[2] = { url: tplUrls.card2, focalX: 50, focalY: 50 }
        if (tplUrls.card3) effectiveImages[3] = { url: tplUrls.card3, focalX: 50, focalY: 50 }
      }
      /* Slots 4 and 5 normally hold baked composites — Week 1's story circles,
         a stamp, a pin. Week 3 WF fills its photo grid straight from Sub 1-4,
         so swapping slot 4 would drop a composite into the fourth cell. It used
         to bake circles into that slot, so a stale one can still be sitting in
         weekGenUrls from before the grid replaced them. */
      const usesBakedSecTer = !(tpl?.id === 34 && tplUrls.newLook) && tpl?.id !== 32 && tpl?.id !== 33 && tpl?.id !== 35 && tpl?.id !== 36 && tpl?.id !== 37 && tpl?.id !== 38 && tpl?.id !== 39 && tpl?.id !== 41 && tpl?.id !== 42 && tpl?.id !== 43
      /* Email 1's fourth and fifth stay cards sit at positions 6 and 7, after the story circles */
      if (tpl?.id === 31 && tplUrls.card4) effectiveImages[6] = { url: tplUrls.card4, focalX: 50, focalY: 50 }
      if (tpl?.id === 31 && tplUrls.card5) effectiveImages[7] = { url: tplUrls.card5, focalX: 50, focalY: 50 }
      /* Repeat Booking Emails 2 and 3 have stay cards in Sub 4 and 5 as well, baked as card4/card5 */
      if (tpl?.id === 42 || tpl?.id === 43) {
        if (tplUrls.card4) effectiveImages[4] = { url: tplUrls.card4, focalX: 50, focalY: 50 }
        if (tplUrls.card5) effectiveImages[5] = { url: tplUrls.card5, focalX: 50, focalY: 50 }
      }
      if (usesBakedSecTer && tplUrls.sec) effectiveImages[4] = { url: tplUrls.sec, focalX: 50, focalY: 50 }
      if (usesBakedSecTer && tplUrls.ter) effectiveImages[5] = { url: tplUrls.ter, focalX: 50, focalY: 50 }
    }
    const editorProps = isEditable ? { heroScale, heroX, heroY, textSize, textTop, textLeft, logoColor, logoTop, logoRight, logoSize, img1Scale, img1X, img1Y, img2Scale, img2X, img2Y, img3Scale, img3X, img3Y, img4Scale, img4X, img4Y, img5Scale, img5X, img5Y, img6Scale, img6X, img6Y, img7Scale, img7X, img7Y, img8Scale, img8X, img8Y, img9Scale, img9X, img9Y } : {}
    /* Same list as isWeekTemplate — every template whose hero is baked. A template
       missing here renders its live hero over its own baked PNG: two headlines. */
    const isHeroGenerated = [10, 11, 13, 16, 17, 18, 19, 20, 23, 24, 25, 31, 32, 33, 34, 35, 36, 37, 38, 41, 42, 43].includes(tpl?.id) && !!tplUrls.hero
    // Week 1 WF bakes its two overlapping story circles into one PNG at slot 4
    const isStoryGenerated = (tpl?.id === 31 || tpl?.id === 34) && !!tplUrls.sec
    // ...and each stay photo into its own flat crop, so cardsGenerated[i] tells
    // the builder that images[i+1] is already cropped/zoomed and should render
    // as a plain <img> rather than re-applying position:absolute + a transform
    const cardsGenerated = (tpl?.id === 31 || tpl?.id === 34) ? [!!tplUrls.card1, !!tplUrls.card2, !!tplUrls.card3, !!tplUrls.card4, !!tplUrls.card5]
      : (tpl?.id === 42 || tpl?.id === 43) ? [!!tplUrls.card1, !!tplUrls.card2, !!tplUrls.card3, !!tplUrls.card4, !!tplUrls.card5]
      : [false, false, false]
    const effectiveFooterData = clientFooter
      ? { ...clientFooter, logoColor: footerLogoColor, footerLogoSize, footerLogoBox, footerLogoDims: logoDims, footerLogoAlt: footerAlt,
          footerLogoBakedUrl: footerLogoBaked?.key === footerLogoKey ? footerLogoBaked.url : '' }
      : clientFooter
    console.log('[baseHtml] tplId:', tpl?.id, 'isHeroGenerated:', isHeroGenerated, 'tplUrls:', tplUrls, 'effectiveImages[4]:', effectiveImages?.[4], 'effectiveImages[5]:', effectiveImages?.[5])
    const effectiveCopy = generatedCopy ? withBoldMarks({ ...generatedCopy, headlineText: (generatedCopy.headlineText || '').replace(/\.$/, '') }) : generatedCopy
    const built = tpl.build({ client:selectedClient, copy:effectiveCopy, images:effectiveImages, headerStyle, imageStyle, footerData: effectiveFooterData, isHeroGenerated, isStoryGenerated, cardsGenerated, ...(tpl?.id === 31 ? { behind, newLook: !!tplUrls.newLook, heroBtnImgUrl: tplUrls.heroBtn || null, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 32 ? { footColour: footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)), arch, newLook: !!tplUrls.newLook, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 38 ? { arcade, arcadePhone, footColour: footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)), before: chatBefore, newLook: !!tplUrls.newLook, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 36 ? { footColour: footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)), hanger, before: chatBefore, newLook: !!tplUrls.newLook, hangerBaked: tplUrls.newLook ? { photos: [null, tplUrls.sec, tplUrls.ter, tplUrls.card1], fobs: tplUrls.icons || [] } : {}, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 35 ? { storyFit: story, lastFit, before: chatBefore, newLook: !!tplUrls.newLook, storyBaked: tplUrls.newLook ? { photos: [null, tplUrls.sec, tplUrls.ter, tplUrls.card1, tplUrls.card2, tplUrls.card3, tplUrls.card4, tplUrls.card5, tplUrls.heroMobile], last: tplUrls.closing, icons: tplUrls.icons || [] } : {}, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 33 ? { quote, before: chatBefore, newLook: !!tplUrls.newLook, quoteBaked: tplUrls.newLook ? { photos: [null, tplUrls.sec, tplUrls.ter, tplUrls.card1, tplUrls.card2, tplUrls.card3, tplUrls.card4], mark: tplUrls.icons?.[0] || null, icons: (tplUrls.icons || []).slice(1) } : {}, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 34 ? { footColour: footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)), route, before: chatBefore, newLook: !!tplUrls.newLook, routeBaked: tplUrls.newLook ? { areas: [tplUrls.card1, tplUrls.card2, tplUrls.card3], last: tplUrls.sec, join: tplUrls.ter, back: tplUrls.closing, ring: tplUrls.icons?.[0] || null } : {}, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 37 ? { midweek, before: chatBefore, newLook: !!tplUrls.newLook, midweekBaked: tplUrls.newLook ? Object.assign([tplUrls.sec, tplUrls.ter, tplUrls.card1, tplUrls.card2], { icons: tplUrls.icons || [], calm: tplUrls.closing || null }) : [], footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : tpl?.id === 39 ? { chat, before: chatBefore, newLook: !!tplUrls.newLook, chatHeroUrl: tplUrls.hero || null, chatPhotoUrl: tplUrls.ter || null, footLogoUrl: tplUrls.footLogo?.key === footLogoKey ? tplUrls.footLogo.url : null } : {}), btnImgUrl: tplUrls.btn || null, introBtnImgUrl: tplUrls.introBtn || null, cardBtnImgUrl: tplUrls.cardBtn || null, stampImgUrl: tplUrls.sec || null, pinImgUrl: tplUrls.ter || null, gridImgUrl: ((tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 37 || tpl?.id === 38 || tpl?.id === 39 || tpl?.id === 41) ? tplUrls.sec : null) || null, iconImgUrls: tplUrls.icons || [], heroMobileImgUrl: tplUrls.heroMobile || null, btnMobileImgUrl: tplUrls.btnMobile || null, dayImgUrls: tpl?.id === 32 ? [tplUrls.sec || null, tplUrls.ter || null, ...(tplUrls.newLook ? [tplUrls.card1 || null, tplUrls.card2 || null, tplUrls.card3 || null] : [])] : [], dayImgMobUrls: tpl?.id === 32 && !tplUrls.newLook ? [tplUrls.card1 || null, tplUrls.card2 || null] : [], closingImgUrl: tpl?.id === 32 ? (tplUrls.closing || null) : null, ...editorProps })
    /* The client's own fonts (brand board columns L to P) go on last, over the finished email */
    return outlookHarden(hideFromOutlook(applyBrandFonts(welcomeFlow ? swapBakedLogos(linkWebAddresses(finishBoldMarks(built)), tplUrls.logos) : built, effectiveFooterData, { marked: (tpl?.id === 31 || tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 38 || tpl?.id === 34 || tpl?.id === 37 || tpl?.id === 39) && (!!tplUrls.newLook || !(tplUrls.hero || tplUrls.sec || tplUrls.btn || tplUrls.card1 || (tpl?.id === 39 && tplUrls.icons?.some(Boolean)))) })))
  }, [design, designCtx, active, behind, arch, quote, story, lastFit, hanger, arcade, arcadePhone, route, midweek, chat, chatBefore, welcomeFlow, selectedClient, generatedCopy, selectedImages, headerStyle, imageStyle, clientFooter, footerLogoColor, footerLogoSize, footerLogoBox, footerLogoBaked, footLogoKey, logoDims, weekGenUrls, bakedImages, heroScale, heroX, heroY, textSize, textTop, textLeft, logoColor, logoTop, logoRight, logoSize, img1Scale, img1X, img1Y, img2Scale, img2X, img2Y, img3Scale, img3X, img3Y, img4Scale, img4X, img4Y, img5Scale, img5X, img5Y, img6Scale, img6X, img6Y, img7Scale, img7X, img7Y])

  // Keep store in sync so ApprovalPanel always has the latest HTML
  useEffect(() => {
    if (baseHtml) setRenderedHtml(baseHtml)
  }, [baseHtml])

  // Auto-analyze focal points for selected images that haven't been analyzed yet
  useEffect(() => {
    const images = useCampaignStore.getState().selectedImages
    const { setSelectedImages } = useCampaignStore.getState()
    images.forEach((img, idx) => {
      if (!img || img.focalX != null) return
      const urlToUse = img.url || img.thumbnailUrl
      if (!urlToUse) return
      analyzeImageFocal({ imageUrl: urlToUse })
        .then(({ focalX, focalY }) => {
          const latest = [...useCampaignStore.getState().selectedImages]
          if (latest[idx]?.id === img.id) {
            latest[idx] = { ...latest[idx], focalX, focalY }
            setSelectedImages(latest)
          }
        })
        .catch(() => {})
    })
  }, [selectedImages])

  // Fetch footer data from the brand board sheet whenever the selected client
  // changes and each time the preview mounts. The persisted copy is only a
  // placeholder until this answers: the footer text is copied into the HTML,
  // so a copy kept from earlier would push stale text (Arca, 2026-11-28).
  // Falls back to a mock so templates always show a full footer preview.
  useEffect(() => {
    if (!selectedClient?.name) return
    const mockFooter = {
      found:          true,
      bgColor:        '#1c1c1c',
      buttonColor:    '#e84b8a',
      secondaryColor: '#c8965a',
      contactInfo:  `hello@${(selectedClient.name||'brand').toLowerCase().replace(/\s+/g,'')}.com`,
      footerText:   `© ${new Date().getFullYear()} ${selectedClient.name}. All rights reserved.`,
      instagramUrl: 'https://www.instagram.com/',
      facebookUrl:  'https://www.facebook.com/',
      tiktokUrl:    'https://www.tiktok.com/',
      websiteUrl:   '',
    }
    const load = () => fetchFooterData({ clientName: selectedClient.name })
      .then(data => {
        if (data?.found) setClientFooter(data)
        else setClientFooter(mockFooter)  // sheet has no entry yet → use mock
      })
      .catch(() => setClientFooter(mockFooter))
    load()
    /* Coming back to this tab (from editing the sheet, usually) reloads the
       footer, so the preview on screen never lags the brand board. */
    const onFocus = () => { if (document.visibilityState === 'visible') load() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [selectedClient?.name])  // eslint-disable-line react-hooks/exhaustive-deps

  // Inject zoom into the email body — iframe stays full size, content scales
  const previewHtml = useMemo(() => {
    if (!baseHtml) return null
    return baseHtml.replace('<body', `<body style="zoom:${zoom}"`)
  }, [baseHtml, zoom])

  // Send the rendered email to the fixed test inbox (admin only).
  // Uses baseHtml, not previewHtml — previewHtml carries the zoom wrapper.
  const handleSendTest = useCallback(async () => {
    if (!baseHtml) return
    setSendingTest(true)
    setTestResult(null)
    try {
      const subject = `[TEST] ${selectedClient?.name || 'Template'}: ${tpl?.label?.replace(/^[^\w]+/, '') || 'preview'}`
      const res = await sendTestEmail({ html: baseHtml, subject })
      setTestResult({ ok: true, msg: `Sent to ${res.to}` })
    } catch (e) {
      setTestResult({ ok: false, msg: e.message })
    } finally {
      setSendingTest(false)
      setTimeout(() => setTestResult(null), 8000)
    }
  }, [baseHtml, selectedClient?.name, tpl?.label])

  // Write preview HTML into the iframe without reloading the document so scroll position is preserved
  const iframeRef = useRef(null)
  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe || !previewHtml) return
    const savedY = iframe.contentWindow?.scrollY ?? 0
    iframe.contentDocument.open()
    iframe.contentDocument.write(previewHtml)
    iframe.contentDocument.close()
    paintDark(iframe.contentDocument, inbox)
    if (mobileView) {
      /* A phone lays an email out at its own width. One that can't get that
         narrow is shown whole and smaller, which is what a phone does too. */
      const doc = iframe.contentDocument
      const bar = doc.createElement('style')
      bar.textContent = 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}'
      doc.head?.appendChild(bar)
      iframe.style.width = '390px'
      const need = doc.documentElement.scrollWidth, w = need > 394 ? Math.min(700, need) : 390
      iframe.style.width = `${w}px`
      setPhoneW(w)
    }
    // Two rAFs: first lets the DOM settle, second lets paint finish before restoring scroll
    requestAnimationFrame(() => requestAnimationFrame(() => {
      iframe.contentWindow?.scrollTo(0, savedY)
    }))
  }, [previewHtml, mobileView, inbox])

  const { setHeaderStyle, setImageStyle, setTemplateStyle } = useCampaignStore(s => ({
    setHeaderStyle:  s.setHeaderStyle,
    setImageStyle:   s.setImageStyle,
    setTemplateStyle: s.setTemplateStyle,
  }))
  const [aiLoading,  setAiLoading]  = useState(false)
  const [aiError,    setAiError]    = useState(null)
  const [aiApplied,  setAiApplied]  = useState(false)

  // ── Image Gen (html2image.net) ────────────────────────────────────────────
  const isHcti = tpl?.id === 8
  const [hctiHero,     setHctiHero]     = useState(null)
  const [hctiPolaroid, setHctiPolaroid] = useState(null)
  const [hctiLoading,  setHctiLoading]  = useState(false)
  const [hctiError,    setHctiError]    = useState(null)
  const [hctiEmail,    setHctiEmail]    = useState(null)
  const [hctiTrigger,  setHctiTrigger]  = useState(0)  // manual generate button

  // Seed local state from store on mount (survives tab/step navigation)
  useEffect(() => {
    if (imageGenHtml && !hctiEmail) {
      setHctiEmail(imageGenHtml)
    }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isHcti) return
    if (!generatedCopy?.headlineText) return
    if (hctiTrigger === 0) return  // don't auto-fire — wait for user to click Generate
    const heroImg  = selectedImages?.[0]?.url || selectedImages?.[0]?.thumbnailUrl
    const img1     = selectedImages?.[1]?.url || selectedImages?.[1]?.thumbnailUrl
    const img2     = selectedImages?.[2]?.url || selectedImages?.[2]?.thumbnailUrl
    const logoUrl  = selectedClient?.logoUrl || ''
    const headline = generatedCopy?.headlineText || ''
    const client   = selectedClient?.name || ''

    setHctiLoading(true)
    setHctiError(null)
    setHctiHero(null)
    setHctiPolaroid(null)
    setHctiEmail(null)

    const heroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;900&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px}</style>
</head><body>
<div style="position:relative;width:600px;height:580px;overflow:hidden;">
  ${heroImg ? `<img src="${heroImg}" style="width:100%;height:580px;object-fit:cover;display:block;" />` : `<div style="width:100%;height:580px;background:#c8c0b5;"></div>`}
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.52) 0%,rgba(0,0,0,0.05) 50%,rgba(0,0,0,0.45) 100%);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:28px 40px 72px;text-align:center;">
    ${logoUrl ? `<img src="${logoUrl}" style="height:44px;width:auto;max-width:160px;object-fit:contain;filter:drop-shadow(0 1px 6px rgba(0,0,0,0.5));" />` : `<span style="font-size:14px;letter-spacing:.28em;text-transform:uppercase;color:#fff;font-family:Arial,sans-serif;font-weight:700;text-shadow:0 1px 8px rgba(0,0,0,0.6)">${client}</span>`}
    <div style="font-size:38px;font-weight:900;line-height:1.2;color:#fff;font-family:'Playfair Display',Georgia,serif;text-shadow:0 2px 20px rgba(0,0,0,0.7);letter-spacing:-0.3px;padding:0 8px;">${headline}</div>
  </div>
  <div style="position:absolute;bottom:-1px;left:0;right:0;line-height:0;">
    <svg viewBox="0 0 600 60" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" style="display:block;width:600px;">
      <path d="M0,60 L0,30 C75,52 150,10 225,30 C300,50 375,8 450,26 C525,44 575,14 600,24 L600,60 Z" fill="#ffffff"/>
    </svg>
  </div>
</div>
</body></html>`

    const polaroidHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&display=swap" rel="stylesheet">
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:#faf9f7}</style>
</head><body>
<div style="padding:40px 32px 48px;background:#faf9f7;display:flex;flex-direction:column;align-items:center;">
  <div style="display:flex;align-items:flex-start;justify-content:center;gap:24px;width:100%;">
    <div style="background:#fff;padding:10px 10px 36px;box-shadow:0 4px 20px rgba(0,0,0,0.18);flex:1;max-width:240px;transform:rotate(-4deg);margin-top:20px;">
      ${img1 ? `<img src="${img1}" style="display:block;width:100%;height:190px;object-fit:cover;" />` : `<div style="width:100%;height:190px;background:#ddd;"></div>`}
    </div>
    <div style="background:#fff;padding:10px 10px 36px;box-shadow:0 4px 20px rgba(0,0,0,0.18);flex:1;max-width:240px;transform:rotate(3deg);">
      ${img2 ? `<img src="${img2}" style="display:block;width:100%;height:190px;object-fit:cover;" />` : `<div style="width:100%;height:190px;background:#ddd;"></div>`}
    </div>
  </div>
  <div style="margin-top:36px;font-family:'Dancing Script',cursive;font-size:36px;color:#b07a50;line-height:1.2;">Favorite Memories</div>
</div>
</body></html>`

    Promise.all([
      htmlToImage({ html: heroHtml,     width: 600, height: 620 }),
      htmlToImage({ html: polaroidHtml, width: 600, height: 420 }),
    ])
      .then(([heroRes, polaroidRes]) => {
        setHctiHero(heroRes.url)
        setHctiPolaroid(polaroidRes.url)

        // Build the full email HTML with PNGs embedded — this is what goes to GHL
        const copy    = generatedCopy || {}
        const subhead = copy.subhead     || ''
        const body    = (copy.bodyText   || '').replace(/\n/g, '<br>')
        const cta     = copy.ctaText     || 'Book Now'
        const closing = copy.closingLine || ''
        const b2title = copy.body2Title  || ''
        const b2body  = copy.body2Text   || ''

        const assembledEmail = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:#f5f2ed;font-family:Arial,Helvetica,sans-serif;color:#1c1c1c}
  .wrap{max-width:600px;margin:0 auto;background:#fff}
  .img-block{line-height:0}
  .img-block img{width:100%;display:block}
  .section{padding:40px 48px}
  .subhead{font-size:18px;line-height:1.65;color:#3d3830;margin-bottom:28px;text-align:center;font-family:Arial,Helvetica,sans-serif}
  .body-text{font-size:15px;line-height:1.85;color:#3d3830;margin-bottom:0;font-family:Arial,Helvetica,sans-serif}
  .cta-wrap{margin:28px 0;text-align:center}
  .cta{display:inline-block;padding:14px 40px;background:#3d2314;color:#fff;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;text-decoration:none;border-radius:6px;letter-spacing:.04em}
  .b2-section{padding:36px 48px}
  .b2-title{font-size:16px;font-weight:700;color:#1a1a1a;margin-bottom:12px;font-family:Arial,Helvetica,sans-serif}
  .b2-body{font-size:15px;line-height:1.85;color:#3d3830;margin-bottom:22px;font-family:Arial,Helvetica,sans-serif}
  .closing{font-size:15px;color:#5c5248;font-style:italic;margin-bottom:28px;font-family:Arial,Helvetica,sans-serif}
  .footer{background:#1c1c1c;padding:20px 40px;text-align:center;font-size:10px;color:#6b6458;font-family:Arial,Helvetica,sans-serif;letter-spacing:.1em;text-transform:uppercase}
</style></head><body>
<div class="wrap">

  <!-- 1. Hero PNG -->
  <div class="img-block"><img src="${heroRes.url}" width="600" style="width:100%;display:block;" alt=""/></div>

  <!-- 2. Subhead + CTA + Body -->
  <div class="section">
    ${subhead ? `<p class="subhead">${subhead}</p>` : ''}
    ${cta     ? `<div class="cta-wrap"><a href="#" class="cta">${cta}</a></div>` : ''}
    ${body    ? `<p class="body-text">${body}</p>` : ''}
  </div>

  <!-- 3. Polaroid PNG -->
  <div class="img-block"><img src="${polaroidRes.url}" width="600" style="width:100%;display:block;" alt=""/></div>

  <!-- 4. Body Block 2 + Closing Line + CTA -->
  <div class="b2-section">
    ${b2title  ? `<p class="b2-title">${b2title}</p>` : ''}
    ${b2body   ? `<p class="b2-body">${b2body}</p>` : ''}
    ${closing  ? `<p class="closing">${closing}</p>` : ''}
    ${cta      ? `<div class="cta-wrap"><a href="#" class="cta">${cta}</a></div>` : ''}
  </div>

  <!-- 5. Footer -->
  <div class="footer">© ${new Date().getFullYear()} ${selectedClient?.name || 'Brand'} &nbsp;·&nbsp; <a href="#" style="color:#6b6458">Unsubscribe</a></div>

</div>
</body></html>`

        setRenderedHtml(assembledEmail)
        setHctiEmail(assembledEmail)
        setImageGenHtml(assembledEmail)  // persist to store — survives step/tab navigation
      })
      .catch(err => setHctiError(err.message))
      .finally(() => setHctiLoading(false))
  // Only re-run when URLs or headline actually change, or user clicks Generate
  // NOT on focal point updates (which change selectedImages but not URLs)
  }, [hctiTrigger])

  // Calls html2image.net first; falls back to Puppeteer + GHL upload
  /* Read through a ref so a brand row arriving mid-bake doesn't change renderImage
     and re-run the whole bake effect (it lists renderImage as a dependency). */
  const clientFooterRef = useRef(clientFooter)
  clientFooterRef.current = clientFooter
  const renderImage = useCallback(async ({ html, width, height, transparent, jpeg }) => {
    /* Every bake goes through here, so the client's fonts reach all baked text too */
    const page = applyBrandFonts(welcomeFlow ? finishBoldMarks(html) : html, clientFooterRef.current)
    return await htmlToImage({ html: page, width, height, locationId, apiKey: selectedClient?.ghlApiKey, transparent, jpeg })
  }, [locationId, selectedClient?.ghlApiKey, welcomeFlow])

  /* Bake the recoloured footer logo once per logo and colour. 160px tall with
     a transparent background; the footer sizes it down with height/width.
     Until it lands, the preview keeps the live filter so nothing flickers. */
  useEffect(() => {
    const logoUrl = selectedClient?.logoUrl
    if (design) return   // a design makes its footer logo with its other pictures
    const dims = footerAlt || logoDims
    if (!logoUrl || footerLogoColor === 'original' || !dims?.w || !dims?.h) return
    const key = footerLogoKey
    if (footerLogoBaked?.key === key) return
    const H = 160, W = Math.round(H * dims.w / dims.h)
    const filter = footerAlt ? 'none' : footerLogoColor === 'white' ? 'brightness(0) invert(1)' : 'brightness(0)'
    let gone = false
    renderImage({
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"/></head><body style="margin:0;background:transparent;"><img src="${footerAlt?.src || logoUrl}" style="display:block;width:${W}px;height:${H}px;filter:${filter};"/></body></html>`,
      width: W, height: H, transparent: true,
    }).then(res => { if (!gone && res?.url) setFooterLogoBaked({ key, url: res.url }) })
      .catch(e => console.warn('[footer-logo] bake failed, live filter stays:', e.message))
    return () => { gone = true }
  }, [selectedClient?.logoUrl, footerLogoColor, footerAlt, logoDims, renderImage])  // eslint-disable-line react-hooks/exhaustive-deps

  // Week template image generation effect
  useEffect(() => {
    if (!isWeekTemplate) return
    if (weekGenTrigger === 0) return
    const heroImgUrl = selectedImages?.[0]?.url || selectedImages?.[0]?.thumbnailUrl || ''
    const img1Url    = selectedImages?.[1]?.url || selectedImages?.[1]?.thumbnailUrl || ''
    const img2Url    = selectedImages?.[2]?.url || selectedImages?.[2]?.thumbnailUrl || ''
    const img3Url    = selectedImages?.[3]?.url || selectedImages?.[3]?.thumbnailUrl || ''
    const img4Url    = selectedImages?.[4]?.url || selectedImages?.[4]?.thumbnailUrl || ''
    const img5Url    = selectedImages?.[5]?.url || selectedImages?.[5]?.thumbnailUrl || ''
    const img6Url    = selectedImages?.[6]?.url || selectedImages?.[6]?.thumbnailUrl || ''
    const img7Url    = selectedImages?.[7]?.url || selectedImages?.[7]?.thumbnailUrl || ''
    const logoUrl    = selectedClient?.logoUrl || ''
    const headline   = renderBoldMarks((generatedCopy?.headlineText || '').replace(/\.$/, ''))
    const clientName = selectedClient?.name || ''
    // Week 5 two-font split
    const w5words = headline.trim().split(/\s+/).filter(Boolean)
    const w5First = w5words.length >= 2 ? w5words[0] : ''
    const w5Last  = w5words.length >= 3 ? w5words[w5words.length - 1] : ''
    const w5Main  = w5words.length >= 3 ? w5words.slice(1, -1).join(' ') : w5words.length === 2 ? w5words[1] : w5words[0] || ''
    const midBg      = clientFooter?.bgColor || '#fff'
    const midBgIsLight = (() => { const m = midBg.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i); if (!m) return true; const [r,g,b]=[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]; return (0.299*r+0.587*g+0.114*b) > 128; })()

    setWeekGenLoading(true)
    setWeekGenError(null)

    // Week 2: bake the full arch (image + gradient + headline) into a single PNG
    // Week 3: bake full-bleed hero (image + dark gradient + white fade + logo + headline) + stacked cards
    // Week 4: bake hero inset card + two stacked property card images
    const isWeek2 = tpl?.id === 10
    const isWeek2v2 = tpl?.id === 17
    const isWeek3 = tpl?.id === 11
    const isWeek3v2 = tpl?.id === 16
    const isWeek5 = tpl?.id === 13
    const isWeek6v2  = tpl?.id === 18
    const isWeek4v2b = tpl?.id === 19
    const isWeek9    = tpl?.id === 23
    const isWeek7v2  = tpl?.id === 24
    const isWeek8v2  = tpl?.id === 25
    const isWeek1WF  = tpl?.id === 31
    const isWeek2WF  = tpl?.id === 32
    const isWeek3WF  = tpl?.id === 33
    const isWeek5WF  = tpl?.id === 35
    const isWeek6WF  = tpl?.id === 36
    const isWeek7WF  = tpl?.id === 37
    const isWeek8WF  = tpl?.id === 38
    const isWeek9WF  = tpl?.id === 39
    const isWeek4WF  = tpl?.id === 34
    // Repeat Booking Email 1: Email 7 WF's design, so it takes the welcome-flow buttons too
    const isRB1      = tpl?.id === 41
    // Repeat Booking Email 2: Email 1 WF's design, so it takes its hero, card and button bakes
    const isRB2      = tpl?.id === 42
    // Repeat Booking Email 3: Email 3 WF's hero over Email 1 WF's cards
    const isRB3      = tpl?.id === 43
    const isRBCards  = isRB2 || isRB3
    /* All three welcome templates share the hero and the buttons, so those bakes
       gate on isWFAny. Only Week 1 carries stay cards and the story circles —
       Week 2 is an itinerary and Week 3 is reviews plus a plain photo grid, and
       neither renders either — so those gate on isWFCards. */
    const isWFAny    = isWeek1WF || isWeek2WF || isWeek3WF || isWeek4WF || isWeek5WF || isWeek6WF || isWeek7WF || isWeek8WF || isWeek9WF || isRB1 || isRB2 || isRB3
    const isLook     = isWeek1WF || isWeek2WF || isWeek3WF || isWeek4WF || isWeek5WF || isWeek6WF || isWeek8WF || isWeek7WF || isWeek9WF          // the December 2026 design
    const isWFCards  = isWeek1WF
    const isTest     = tpl?.id === 20
    const renderLogoFilter = logoColor === 'white' ? 'brightness(0) invert(1)' : logoColor === 'black' ? 'brightness(0)' : 'none'
    const logoHtml = logoUrl
      ? `<img src="${logoUrl}" alt="" style="height:${logoSize}px;width:auto;max-width:${logoSize * 5}px;object-fit:contain;object-position:center;display:inline-block;filter:${renderLogoFilter};"/>`
      : `<span style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#fff;">${clientName}</span>`

    const week2ArchHtml = (bg, useLoraFont = false) => `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
${useLoraFont ? '<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>' : ''}
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${bg};}</style>
</head><body>
<div style="width:600px;height:580px;padding:0 36px;background:${bg};box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:528px;height:580px;border-radius:999px 999px 0 0;overflow:hidden;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="width:528px;height:580px;object-fit:cover;display:block;object-position:50% 50%;"/>` : `<div style="width:528px;height:580px;background:#c8c0b5;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 50%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;bottom:32px;left:0;right:0;text-align:center;padding:0 24px;line-height:normal;">
        <div style="font-family:${useLoraFont ? "'Lora',Georgia,serif" : "Georgia,'Times New Roman',serif"};font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.12;text-shadow:0 2px 10px rgba(0,0,0,.3);display:inline-block;max-width:360px;">${headline}</div>
      </div>
    </div>
  </div>
</div>
</body></html>`

    const week2v2LogoHtml = logoUrl
      ? `<img src="${logoUrl}" alt="" style="height:${logoSize}px;width:auto;max-width:${logoSize * 5}px;object-fit:contain;object-position:center;display:inline-block;filter:${renderLogoFilter};"/>`
      : `<span style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#1a1a1a;">${clientName}</span>`

    const week2v2HeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${midBg};}</style>
</head><body>
<div style="background:${midBg};width:600px;padding:${logoTop}px 32px 18px;box-sizing:border-box;line-height:normal;font-size:initial;text-align:center;">
  ${week2v2LogoHtml}
</div>
<div style="width:600px;padding:0 36px;background:${midBg};box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:528px;height:680px;border-radius:999px 999px 0 0;overflow:hidden;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:528px;height:680px;object-fit:cover;display:block;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}"/>` : `<div style="width:528px;height:680px;background:#c8c0b5;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 50%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;bottom:${textTop}px;left:0;right:0;text-align:center;padding:0 ${textLeft}px;line-height:normal;">
        <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.12;text-shadow:0 2px 10px rgba(0,0,0,.3);display:inline-block;max-width:360px;">${headline}</div>
      </div>
    </div>
  </div>
</div>
</body></html>`




    /* Week 1 WF: one full-bleed 600×772 portrait hero carrying the logo, the
       campaign eyebrow and the headline, matching the reference email. The logo
       is forced white here because it now sits on the photograph. */
    const week1wfBg = clientFooter?.bgColor || '#ffffff'
    const week1wfEyebrow = renderBoldMarks(generatedCopy?.campaignEyebrow || '')
    /* Week 2 has no hero CTA field, so its hero pill carries the email's one
       CTA. Week 1 always has heroCtaText, so the fallback never fires there. */
    /* Email 5's hero has no pill, so its bake gets none whatever the copy carries. */
    const week1wfHeroCta = renderBoldMarks(isWeek5WF ? '' : (generatedCopy?.heroCtaText || ((isWeek2WF || isWeek3WF || isWeek6WF) ? (generatedCopy?.ctaText || '') : '')))
    const week1wfLogoHtml = logoUrl
      ? `<img src="${logoUrl}" style="height:${logoSize}px;width:auto;display:inline-block;filter:${renderLogoFilter};"/>`
      : `<span style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.4);">${selectedClient?.name || ''}</span>`
    const week1wfHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${week1wfBg};}</style>
</head><body>
<div style="width:600px;background:${week1wfBg};box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.34) 0%,rgba(0,0,0,0.16) 45%,rgba(0,0,0,0.05) 70%,rgba(0,0,0,0) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;padding:0 ${textLeft}px;line-height:normal;">
        ${week1wfLogoHtml}
        ${week1wfEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#fff;margin-top:30px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${week1wfEyebrow}</div>` : ''}
        ${headline ? `<div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.16;text-shadow:0 2px 12px rgba(0,0,0,.4);margin-top:${textTop}px;display:inline-block;">${headline}</div>` : ''}
        ${week1wfHeroCta ? `<div style="margin-top:30px;">
          <span style="display:inline-block;background:#e2eae8;border-radius:999px;padding:17px 44px;font-family:Arial,sans-serif;font-size:18px;font-weight:600;color:#1f2937;white-space:nowrap;">${week1wfHeroCta}</span>
        </div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>`

    /* Repeat Booking Email 2's hero: a copy of Email 1 WF's bake above, its own
       so either can change alone. No pill: the email's one button is last. */
    const rb2HeroHtml = isRB2 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${week1wfBg};}</style>
</head><body>
<div style="width:600px;background:${week1wfBg};box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.34) 0%,rgba(0,0,0,0.16) 45%,rgba(0,0,0,0.05) 70%,rgba(0,0,0,0) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;padding:0 ${textLeft}px;line-height:normal;">
        ${week1wfLogoHtml}
        ${week1wfEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:17px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#fff;margin-top:30px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${week1wfEyebrow}</div>` : ''}
        ${headline ? `<div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.16;text-shadow:0 2px 12px rgba(0,0,0,.4);margin-top:${textTop}px;display:inline-block;">${headline}</div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>` : null

    /* Two overlapping circles baked flat. Transparent background, and the ring
       around each circle is drawn in the page colour so the smaller one reads as
       cut out of the larger without adding a visible band. */
    const week1wfPageBg = clientFooter?.bgColor || '#ffffff'
    const week1wfStoryHtml = (isWFCards && (img4Url || img5Url)) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:360px;">
  ${img5Url ? `<div style="position:absolute;left:60px;top:150px;width:200px;height:200px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};"><img src="${img5Url}" style="width:100%;height:100%;display:block;${wfCrop(img5X, img5Y, img5Scale)}"/></div>` : ''}
  ${img4Url ? `<div style="position:absolute;left:220px;top:20px;width:320px;height:320px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};"><img src="${img4Url}" style="width:100%;height:100%;display:block;${wfCrop(img4X, img4Y, img4Scale)}"/></div>` : ''}
</div>
</body></html>` : null

    /* Email 2's header: the logo, the photo in its arch and the headline in one
       picture, drawn by the same code as the live one. */
    const week2wfHeroHtml = isWeek2WF && arch
      ? bakePage(archHero({ a: arch, photoUrl: heroImgUrl, crop: wfCrop(heroX, heroY, heroScale), logoUrl, clientName }), 600, arch.H, HEADLINE_LINK)
      : ''

    /* Week 4's hero is a rounded photo with the headline over its top. The
       top bar above it stays live HTML, so the bake is only the photo. Every
       number here matches the on-screen hero or the layout shifts when
       Generate Images runs. */
    /* **marks** print bold in the bake too, as they do in the live design. */
    const week4wfSubRaw  = generatedCopy?.sectionSubhead || generatedCopy?.subhead || ''
    const week4wfSubhead = renderBoldMarks(week4wfSubRaw)
    const week4wfCta     = renderBoldMarks(generatedCopy?.ctaText || '')
    /* The hero is as tall as its content: the photo card, then the subhead, which
       wraps, then the button and its little drop line. It used to be baked at a
       fixed 600, which sliced the button in half whenever the subhead ran on.
       The subhead sits in 512px of Lora italic at 17px, about 70 chars a line. */
    /* The band above the hero keeps its own background and its dark-on-light
       text; it is only baked into the same PNG so the two arrive as one piece
       with no seam between them. Same luminance rule as the template. */
    const week4wfBandBg  = clientFooter?.bgColor || '#ffffff'
    const week4wfBandHex = String(week4wfBandBg).replace('#', '')
    const week4wfBandLum = week4wfBandHex.length >= 6
      ? (0.299 * parseInt(week4wfBandHex.slice(0,2),16) + 0.587 * parseInt(week4wfBandHex.slice(2,4),16) + 0.114 * parseInt(week4wfBandHex.slice(4,6),16))
      : 255
    const week4wfBandText = week4wfBandLum > 160 ? '#1a1a1a' : '#ffffff'
    const week4wfBandH    = logoTop + Math.max(logoSize, 20) + 18

    const week4wfSubLines = week4wfSubhead
      ? Math.max(1, Math.ceil(String(week4wfSubRaw).replace(/\*\*/g, '').length / 70))
      : 0
    const week4wfBlurH = 22 + 480
      + (week4wfSubhead ? 26 + week4wfSubLines * 28 : 0)
      + (week4wfCta ? 20 + 50 + 10 + 28 + 6 : 0)
      + 10
    const week4wfHeroH = week4wfBandH + week4wfBlurH

    const week4wfHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;height:${week4wfBandH}px;background:${week4wfBandBg};padding:${logoTop}px 48px 18px;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
    <tr>
      <td valign="middle" align="left" style="line-height:0;font-size:0;">${logoUrl
        ? `<img src="${logoUrl}" alt="" style="display:inline-block;height:${logoSize}px;width:auto;filter:${renderLogoFilter};"/>`
        : `<span style="font-family:Arial,sans-serif;font-size:16px;line-height:24px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${week4wfBandText};">${clientName}</span>`}</td>
      ${week4wfCta ? `<td valign="middle" align="right"><span style="font-family:Arial,sans-serif;font-size:14px;line-height:20px;font-weight:700;color:${week4wfBandText};text-decoration:underline;">${week4wfCta} &rsaquo;</span></td>` : ''}
    </tr>
  </table>
</div>
<div style="position:relative;width:600px;height:${week4wfBlurH}px;overflow:hidden;">
  ${heroImgUrl
    ? `<img src="${heroImgUrl}" style="position:absolute;top:-30px;left:-30px;width:660px;height:${week4wfBlurH + 60}px;object-fit:cover;object-position:calc(50% + ${heroX}px) calc(50% + ${heroY}px);filter:blur(36px) saturate(1.4) brightness(0.82);transform:scale(${Math.max(1.12, heroScale)});display:block;"/>`
    : `<div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(160deg,#7ab5d8,#6ba87a);"></div>`}
  <div style="position:relative;padding:22px 28px 0;line-height:normal;font-size:initial;">
    <div style="position:relative;width:544px;height:480px;overflow:hidden;border-radius:20px;box-shadow:0 6px 40px rgba(0,0,0,0.3);border:2px solid rgba(255,255,255,0.55);">
      ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:544px;height:480px;object-fit:cover;${wfCrop(heroX, heroY, heroScale)}display:block;"/>` : ''}
      <div style="position:absolute;top:0;left:0;right:0;height:72%;background:linear-gradient(to bottom,rgba(0,0,0,0.52) 0%,rgba(0,0,0,0.16) 65%,rgba(0,0,0,0) 100%);"></div>
      <div style="position:absolute;top:0;left:0;right:0;padding:${textTop}px ${textLeft}px 0;line-height:normal;text-align:center;">
        <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;color:#ffffff;line-height:1.08;text-shadow:0 2px 16px rgba(0,0,0,.3);">${headline}</div>
      </div>
    </div>
    ${week4wfSubhead ? `<div style="padding:26px 16px 0;text-align:center;line-height:normal;">
      <div style="font-family:'Lora',Georgia,serif;font-size:17px;font-style:italic;line-height:1.6;color:#ffffff;text-shadow:0 1px 8px rgba(0,0,0,.25);">${week4wfSubhead}</div>
    </div>` : ''}
    ${week4wfCta ? `<div style="padding:20px 0 0;text-align:center;line-height:normal;">
      <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;display:inline-table;"><tr><td style="background:rgba(255,255,255,0.15);border:2px solid rgba(255,255,255,0.85);border-radius:100px;">
        <span style="display:inline-block;padding:14px 44px;font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#ffffff;letter-spacing:.03em;white-space:nowrap;">${week4wfCta}</span>
      </td></tr></table>
      <div style="margin-top:10px;line-height:0;font-size:0;text-align:center;"><div style="display:inline-block;width:1px;height:28px;background:rgba(255,255,255,0.65);vertical-align:top;"></div><div style="width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:6px solid rgba(255,255,255,0.65);margin:0 auto;"></div></div>
    </div>` : ''}
  </div>
</div>
</body></html>`

    /* Week 3's hero carries Week 5's split headline, so it needs its own bake:
       sharing Week 1's would put the centred version into the PNG and the
       preview would change the moment Generate Images ran. */
    const w3hw = (headline || '').trim().split(/\s+/).filter(Boolean)
    const w3First = w3hw.length >= 2 ? w3hw[0] : ''
    const w3Last  = w3hw.length >= 3 ? w3hw[w3hw.length - 1] : ''
    const w3Main  = w3hw.length >= 3 ? w3hw.slice(1, -1).join(' ') : w3hw.length === 2 ? w3hw[1] : w3hw[0] || ''
    /* The headline is absolutely positioned here, but in the on-screen hero it
       sits in normal flow below the logo — so the bake has to add the logo's
       own offset and height to land in the same place. Without that the text
       jumps 108px the moment Generate Images runs. */
    /* The pill's size for each canvas, from the same helper the live hero uses.
       The phone bake swaps one string for the other, so both come from here. */
    const w3bd = w3PillFit(week1wfHeroCta, 600 - 2 * textLeft, 18, 24, 13)
    const w3bm = w3PillFit(week1wfHeroCta, 600 - 2 * textLeft, 23, 26, 16)
    const w3PillDesk = `border:2px solid #ffffff;border-radius:999px;padding:10px 24px;font-family:Arial,sans-serif;font-size:${w3bd.fs}px;line-height:22px;white-space:${w3bd.wrap ? 'normal' : 'nowrap'};`
    const w3PillMob  = `border:3px solid #ffffff;border-radius:999px;padding:13px 26px;font-family:Arial,sans-serif;font-size:${w3bm.fs}px;line-height:30px;white-space:${w3bm.wrap ? 'normal' : 'nowrap'};`
    const week3wfHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;background:transparent;box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;line-height:normal;">${week1wfLogoHtml}</div>
      <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${logoTop + logoSize + textTop + 210}px;text-align:left;line-height:normal;">
        ${w3First ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize * 0.8)}px;font-style:italic;font-weight:400;color:#fff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.35);margin-bottom:2px;">${w3First}</div>` : ''}
        <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#fff;line-height:1.02;text-shadow:0 2px 20px rgba(0,0,0,.3);">${w3Main}${w3Last ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:capitalize;font-size:${Math.round(textSize * 0.9)}px;">${w3Last}</span>` : ''}</div>
        ${week1wfHeroCta ? `<div style="margin-top:26px;">
          <span style="display:inline-block;${w3PillDesk}font-weight:700;color:#ffffff;background:rgba(0,0,0,0.32);text-align:center;max-width:100%;">${week1wfHeroCta}</span>
        </div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>`

    /* The same hero for a phone, with the pill at its former size: shown at
       0.65 scale a 600-wide PNG made the small desktop pill hard to read. */
    const week3wfHeroMobileHtml = week3wfHeroHtml.replace(w3PillDesk, w3PillMob)

    /* Repeat Booking Email 3's hero: a copy of Email 3 WF's bake above, its own
       so either can change alone, with the campaign eyebrow above the split
       headline and no pill. One bake serves the phone too: Email 3 WF's phone
       bake exists only to enlarge its pill. Same offset as the on-screen hero:
       the logo's top and height, then textTop + 210. */
    const rb3HeroHtml = isRB3 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;background:transparent;box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;line-height:normal;">${week1wfLogoHtml}</div>
      <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${logoTop + logoSize + textTop + 210}px;text-align:left;line-height:normal;">
        ${week1wfEyebrow ? `<div style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#fff;margin-bottom:14px;text-shadow:0 1px 6px rgba(0,0,0,.4);">${week1wfEyebrow}</div>` : ''}
        ${w3First ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize * 0.8)}px;font-style:italic;font-weight:400;color:#fff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.35);margin-bottom:2px;">${w3First}</div>` : ''}
        ${w3Main ? `<div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#fff;line-height:1.02;text-shadow:0 2px 20px rgba(0,0,0,.3);">${w3Main}${w3Last ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:capitalize;font-size:${Math.round(textSize * 0.9)}px;">${w3Last}</span>` : ''}</div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>` : null

    /* Week 3's 2x2 photo grid, baked flat. Transparent, so the 12px corner on
       each cell shows the page through instead of a filled square — the same
       reason its hero is transparent. 600 wide, two rows of 230 plus a 6px
       gutter, which is the 466 the render is asked for. */
    const week3wfGridHtml = (isWeek3WF && (img1Url || img2Url || img3Url || img4Url))
      ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;border-collapse:collapse;background:transparent;">
  ${[[img1Url, img2Url], [img3Url, img4Url]].map((row, r) => `<tr>${row.map((u, c) => { const tf = [[img1X, img1Y, img1Scale], [img2X, img2Y, img2Scale], [img3X, img3Y, img3Scale], [img4X, img4Y, img4Scale]][r * 2 + c]; return `
    <td width="300" valign="top" style="width:300px;padding-top:0;padding-bottom:${r === 0 ? 6 : 0}px;padding-left:${c === 1 ? 3 : 0}px;padding-right:${c === 0 ? 3 : 0}px;line-height:0;font-size:0;">
      ${u
        ? `<div style="width:100%;height:297px;overflow:hidden;border-radius:12px;"><img src="${u}" style="width:100%;height:100%;display:block;${wfCrop(tf[0], tf[1], tf[2])}"/></div>`
        : `<div style="width:100%;height:297px;background:rgba(0,0,0,0.06);border-radius:12px;"></div>`}
    </td>` }).join('')}</tr>`).join('')}
</table>
</body></html>`
      : null

    /* Email 5's hero is Email 3's treatment with its own copy on it: logo, the
       campaign eyebrow, headline, subhead and the pill. The text block is
       absolutely positioned here but in flow on screen, so the offset adds the
       logo's height back in — same reasoning as Email 3's bake. */
    const week5wfHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;background:transparent;box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;border-radius:0 0 20px 20px;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;line-height:normal;">${week1wfLogoHtml}</div>
      <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${logoTop + logoSize + textTop + 170}px;text-align:center;line-height:normal;">
        <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;letter-spacing:.02em;color:#fff;line-height:1.12;text-shadow:0 2px 20px rgba(0,0,0,.3);">${headline}</div>
        ${week1wfHeroCta ? `<div style="margin-top:26px;">
          <span style="display:inline-block;border:2px solid #ffffff;border-radius:999px;padding:10px 28px;font-family:Arial,sans-serif;font-size:18px;line-height:22px;font-weight:700;color:#ffffff;white-space:nowrap;">${week1wfHeroCta}</span>
        </div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>`

    /* The same hero baked again for phones, with a bigger pill. A phone shows
       the hero PNG at about 0.65x, so a pill sized for desktop reads at ~12px
       there; this copy is swapped in by the mobile rules and reads at ~17px.
       Derived from the desktop document so nothing but the pill can differ. */
    const week5wfHeroMobileHtml = week5wfHeroHtml
      .replace('border:2px solid #ffffff;border-radius:999px;padding:10px 28px;font-family:Arial,sans-serif;font-size:18px;line-height:22px;',
               'border:3px solid #ffffff;border-radius:999px;padding:14px 44px;font-family:Arial,sans-serif;font-size:26px;line-height:30px;')

    /* Email 5's mosaic, inset 24px a side: Sub 1 and Sub 2 at 273x240 beside
       each other, Sub 3 wide at 552x306 beneath, 6px gutters — 552 square,
       transparent for the corners and the inset. */
    const week5wfMosaicHtml = (isWeek5WF && (img1Url || img2Url || img3Url))
      ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;padding:0 24px;box-sizing:border-box;background:transparent;">
<table width="552" cellpadding="0" cellspacing="0" border="0" style="width:552px;border-collapse:collapse;background:transparent;">
  <tr>
    ${[img1Url, img2Url].map((u, c) => `<td width="276" valign="top" style="width:276px;padding:${c === 0 ? '0 3px 6px 0' : '0 0 6px 3px'};line-height:0;font-size:0;">
      ${u ? `<div style="width:100%;height:240px;overflow:hidden;border-radius:12px;"><img src="${u}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(c === 0 ? img1X : img2X, c === 0 ? img1Y : img2Y, c === 0 ? img1Scale : img2Scale)}"/></div>` : `<div style="width:100%;height:240px;background:rgba(0,0,0,0.06);border-radius:12px;"></div>`}
    </td>`).join('')}
  </tr>
  <tr>
    <td colspan="2" style="padding:0;line-height:0;font-size:0;">
      ${img3Url ? `<div style="width:552px;height:306px;overflow:hidden;border-radius:12px;"><img src="${img3Url}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img3X, img3Y, img3Scale)}"/></div>` : `<div style="width:552px;height:306px;background:rgba(0,0,0,0.06);border-radius:12px;"></div>`}
    </td>
  </tr>
</table>
</div>
</body></html>`
      : null

    /* Email 6's hero: logo, headline and subhead on the photo, centred, no
       pill. Same offsets as the on-screen hero so nothing shifts on Generate. */
    const week6wfSubhead = renderBoldMarks(generatedCopy?.sectionSubhead || generatedCopy?.subhead || '')
    const week6wfHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;background:transparent;box-sizing:border-box;line-height:0;font-size:0;">
  <div style="position:relative;width:600px;height:772px;overflow:hidden;clip-path:polygon(0 0,100% 0,100% calc(100% - 40px),74% calc(100% - 40px),68% 100%,0 100%);">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:772px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:600px;height:772px;background:#e8eaed;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);">
      <div style="position:absolute;top:${logoTop}px;left:0;right:0;text-align:center;line-height:normal;">${week1wfLogoHtml}</div>
      <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${logoTop + logoSize + textTop + 170}px;text-align:center;line-height:normal;">
        <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.12;text-shadow:0 2px 20px rgba(0,0,0,.3);">${headline}</div>
        ${week6wfSubhead ? `<div style="font-family:Arial,sans-serif;font-size:18px;line-height:28px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.35);margin-top:16px;">${week6wfSubhead}</div>` : ''}
      </div>
    </div>
  </div>
</div>
</body></html>`

    /* The same hero for a phone. One PNG cannot serve both widths: at 600 wide
       it is shown at 0.65 scale on a phone, which leaves the subhead far too
       small to read. So the phone gets its own bake with the subhead at 26/36. */
    const week6wfHeroMobileHtml = week6wfHeroHtml.replace(
      'font-family:Arial,sans-serif;font-size:18px;line-height:28px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.35);margin-top:16px;',
      'font-family:Arial,sans-serif;font-size:26px;line-height:36px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.35);margin-top:20px;')

    /* Email 6's point icons: the same picker and SVGs the template draws, baked
       one per point to a 24x24 transparent PNG, since Gmail drops SVG. */
    const week6wfIconHtml = (key, colour) =>
      `<!DOCTYPE html><html><head><meta charset="UTF-8"/><style>*{margin:0;padding:0}body{width:32px;height:32px;background:transparent;}</style></head><body>${wfIconSvg(key, colour, 32)}</body></html>`
    const week6wfIconKeys = isWeek6WF && Array.isArray(generatedCopy?.points)
      ? wfPickIcons(generatedCopy.points.slice(0, 5))
      : isWeek8WF && Array.isArray(generatedCopy?.objections)
      ? wfPickIcons(generatedCopy.objections.slice(0, 5).map(o => ({ title: o?.objection || '', text: o?.answer || '' })))
      : []

    /* Email 6's pair of tilted photo cards — Week 3 (weekly)'s geometry with
       Email 6's inputs. 600 x 420, transparent, so the tilt and the shadows
       sit on the page rather than on a painted rectangle. */
    const week6wfStack2 = img2Url || img1Url
    const week6wfStackedHtml = (isWeek6WF && img1Url) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:420px;background:transparent;">
  <div style="position:absolute;left:28px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(-3deg);transform-origin:center center;box-shadow:4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:1;">
    <img src="${img1Url}" style="position:absolute;top:0;left:0;width:272px;height:372px;object-fit:cover;display:block;${wfCrop(img1X, img1Y, img1Scale)}"/>
  </div>
  <div style="position:absolute;left:296px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(3deg);transform-origin:center center;box-shadow:-4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:2;">
    <img src="${week6wfStack2}" style="position:absolute;top:0;left:0;width:272px;height:372px;object-fit:cover;display:block;${wfCrop(img2X, img2Y, img2Scale)}"/>
  </div>
</div>
</body></html>` : null

    /* Email 7's hero is only a photo: the logo and headline live on the page,
       so there is nothing here that could drift from the on-screen version. */
    const week7wfStripL = img3Url || img1Url || heroImgUrl
    const week7wfStripR = img4Url || img2Url || heroImgUrl
    const week7wfHeroHtml = isWeek7WF ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:340px;overflow:hidden;line-height:0;font-size:0;">
  ${week7wfStripL ? `<div style="position:absolute;left:-90px;top:37px;width:180px;height:265px;border-radius:14px;overflow:hidden;">
    <img src="${week7wfStripL}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img3X, img3Y, img3Scale)}"/>
  </div>` : ''}
  ${week7wfStripR ? `<div style="position:absolute;left:510px;top:37px;width:180px;height:265px;border-radius:14px;overflow:hidden;">
    <img src="${week7wfStripR}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img4X, img4Y, img4Scale)}"/>
  </div>` : ''}
  <div style="position:absolute;left:105px;top:0;width:390px;height:340px;border-radius:14px;overflow:hidden;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:100%;height:100%;background:#e8eaed;"></div>`}
  </div>
</div>
</body></html>` : null

    /* Repeat Booking Email 1's strip and circles: duplicates of Email 7's two
       bakes above, kept as their own copies so either email can change alone. */
    const rb1StripL = img3Url || img1Url || heroImgUrl
    const rb1StripR = img4Url || img2Url || heroImgUrl
    const rb1HeroHtml = isRB1 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:340px;overflow:hidden;line-height:0;font-size:0;">
  ${rb1StripL ? `<div style="position:absolute;left:-90px;top:37px;width:180px;height:265px;border-radius:14px;overflow:hidden;">
    <img src="${rb1StripL}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img3X, img3Y, img3Scale)}"/>
  </div>` : ''}
  ${rb1StripR ? `<div style="position:absolute;left:510px;top:37px;width:180px;height:265px;border-radius:14px;overflow:hidden;">
    <img src="${rb1StripR}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img4X, img4Y, img4Scale)}"/>
  </div>` : ''}
  <div style="position:absolute;left:105px;top:0;width:390px;height:340px;border-radius:14px;overflow:hidden;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:100%;height:100%;background:#e8eaed;"></div>`}
  </div>
</div>
</body></html>` : null

    /* Same fallback as the template: an empty circle borrows its side's strip photo. */
    const rb1CircleA = img1Url || img3Url
    const rb1CircleB = img2Url || img4Url
    const rb1CircleTfA = img1Url ? wfCrop(img1X, img1Y, img1Scale) : wfCrop(img3X, img3Y, img3Scale)
    const rb1CircleTfB = img2Url ? wfCrop(img2X, img2Y, img2Scale) : wfCrop(img4X, img4Y, img4Scale)
    const rb1CirclesHtml = (isRB1 && (rb1CircleA || rb1CircleB)) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:360px;background:transparent;">
  ${rb1CircleB ? `<div style="position:absolute;left:60px;top:150px;width:200px;height:200px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};">
    <img src="${rb1CircleB}" style="width:100%;height:100%;object-fit:cover;display:block;${rb1CircleTfB}"/>
  </div>` : ''}
  ${rb1CircleA ? `<div style="position:absolute;left:220px;top:20px;width:320px;height:320px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};">
    <img src="${rb1CircleA}" style="width:100%;height:100%;object-fit:cover;display:block;${rb1CircleTfA}"/>
  </div>` : ''}
</div>
</body></html>` : null

    /* Email 8's hero: the photo alone, inset 48 and rounded, on a transparent
       ground so the page shows around it. 600 x 348 = 24 above, 300 of photo, 24 below. */
    const week8wfHeroHtml = isWeek8WF ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;height:300px;padding:0 48px;line-height:0;font-size:0;">
  <div style="position:relative;width:504px;height:300px;border-radius:14px;overflow:hidden;">
    ${heroImgUrl
      ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:504px;height:300px;object-fit:cover;display:block;${wfCrop(heroX, heroY, heroScale)}"/>`
      : `<div style="width:504px;height:300px;background:#e8eaed;"></div>`}
  </div>
</div>
</body></html>` : null

    /* The same photo square for the phone: 504x504 inset 48 on a 600x504 canvas,
       swapped in by the phone media query, so a phone reader gets a 1:1 crop. */
    const week8wfHeroMobileHtml = isWeek8WF ? week8wfHeroHtml
      .replace('<div style="width:600px;height:300px;padding:0 48px;line-height:0;font-size:0;">', '<div style="width:600px;height:504px;padding:0 48px;line-height:0;font-size:0;">')
      .replace('width:504px;height:300px;border-radius:14px;', 'width:504px;height:504px;border-radius:14px;')
      .replace('width:504px;height:300px;object-fit:cover;', 'width:504px;height:504px;object-fit:cover;')
      .replace('width:504px;height:300px;background:#e8eaed;', 'width:504px;height:504px;background:#e8eaed;') : null

    const week8wfCirclesHtml = (isWeek8WF && (img1Url || img2Url)) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:360px;background:transparent;">
  ${img2Url ? `<div style="position:absolute;left:60px;top:150px;width:200px;height:200px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};">
    <img src="${img2Url}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img2X, img2Y, img2Scale)}"/>
  </div>` : ''}
  ${img1Url ? `<div style="position:absolute;left:220px;top:20px;width:320px;height:320px;border-radius:50%;overflow:hidden;border:6px solid ${week1wfPageBg};">
    <img src="${img1Url}" style="width:100%;height:100%;object-fit:cover;display:block;${wfCrop(img1X, img1Y, img1Scale)}"/>
  </div>` : ''}
</div>
</body></html>` : null

    /* Email 2's photos, one per day and then the closing one, cropped to their
       frames with each slot's own sliders. n is the slot, Sub 1 to Sub 5. */
    const week2wfDayCount = isWeek2WF ? Math.min(5, itineraryDays(generatedCopy?.moments).length) : 0
    const week2wfPhoto = (n) => {
      const [url, x, y, sc] = [[img1Url, img1X, img1Y, img1Scale], [img2Url, img2X, img2Y, img2Scale], [img3Url, img3X, img3Y, img3Scale], [img4Url, img4X, img4Y, img4Scale], [img5Url, img5X, img5Y, img5Scale]][n - 1] || []
      if (!isWeek2WF || !url || n > week2wfDayCount + 1) return Promise.resolve(null)
      const [w, h] = n <= week2wfDayCount ? [DAY_W, DAY_H] : [WIDE_W, WIDE_H]
      return renderImage({ html: bakePage(framed(url, wfCrop(x, y, sc), w, h), w, h), width: w, height: h, transparent: false })
    }

    /* Email 4's photos: each block photo cropped to its 528x220 card band, the
       bridge-back photo to 552x240, corners rounded in the PNG. Transparent
       ground so the card tint shows around the corners. */
    const week4wfPhotoHtml = (url, w, hgt, r, x, y, sc) => `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:${w}px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:${w}px;height:${hgt}px;border-radius:${r}px;overflow:hidden;">
  <img src="${url}" style="position:absolute;top:0;left:0;width:${w}px;height:${hgt}px;object-fit:cover;display:block;${wfCrop(x, y, sc)}"/>
</div>
</body></html>`

    /* Email 4's card gallery: the three block photos fanned as on screen, the
       leading one first in `order`. 340x340, transparent around the fan. */
    const week4wfStackHtml = (order) => {
      const urls = [img1Url, img2Url, img3Url], tf = [[img1X, img1Y, img1Scale], [img2X, img2Y, img2Scale], [img3X, img3Y, img3Scale]]
      const present = order.filter(k => urls[k])
      const layers = present.map((k, depth) => ({ k, depth })).reverse().map(({ k, depth }) =>
        `<div style="position:absolute;left:${depth * 40}px;top:${depth * 10}px;width:260px;height:${340 - depth * 20}px;overflow:hidden;border-radius:14px;box-shadow:0 2px 12px rgba(0,0,0,0.14);">
    <img src="${urls[k]}" style="position:absolute;top:0;left:0;width:260px;height:${340 - depth * 20}px;object-fit:cover;display:block;${wfCrop(tf[k][0], tf[k][1], tf[k][2])}"/>
  </div>`).join('')
      return `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:340px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:340px;height:340px;background:transparent;">${layers}</div>
</body></html>`
    }

    const heroHtml = isWeek2
      ? week2ArchHtml(midBg, false)
      : isWeek8WF
      ? week8wfHeroHtml
      : isWeek7WF
      ? week7wfHeroHtml
      : isRB1
      ? rb1HeroHtml
      : isRB2
      ? rb2HeroHtml
      : isRB3
      ? rb3HeroHtml
      : isWeek4WF
      ? week4wfHeroHtml
      : isWeek6WF
      ? week6wfHeroHtml
      : isWeek5WF
      ? week5wfHeroHtml
      : isWeek3WF
      ? week3wfHeroHtml
      : isWeek2WF
      ? week2wfHeroHtml
      : isWFAny
      ? week1wfHeroHtml
      : (isWeek2v2 || isWeek6v2)
      ? week2v2HeroHtml
      : isWeek4v2b
      ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;}</style>
</head><body>
<div style="padding:20px 20px 0;line-height:0;font-size:0;">
  <div style="position:relative;width:560px;height:720px;overflow:hidden;border-radius:16px;background:#1a1a1a;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:560px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:560px;height:720px;background:#2a2a2a;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.38) 45%,rgba(0,0,0,0.05) 75%,rgba(0,0,0,0) 100%);line-height:normal;font-size:initial;">
      <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
      <div style="text-align:center;padding:${textTop}px ${textLeft}px 0;">
        <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;line-height:1.12;color:#fff;">${headline}</div>
      </div>
    </div>
  </div>
</div>
</body></html>`
      : (isWeek3 || isWeek3v2)
      ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;}</style>
</head><body>
<div style="position:relative;width:600px;height:600px;overflow:hidden;border-radius:20px 20px 0 0;background:#1a1a1a;">
  ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:600px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:600px;height:600px;background:#2a2a2a;"></div>`}
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.72) 0%,rgba(0,0,0,0.28) 42%,rgba(0,0,0,0) 65%);">
    <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
    <div style="text-align:center;padding:${textTop}px ${textLeft}px 0;">
      <div style="font-family:'Playfair Display',Georgia,serif;font-size:${textSize}px;font-weight:600;line-height:1.12;color:#fff;text-shadow:0 2px 20px rgba(0,0,0,0.4);">${headline}</div>
    </div>
  </div>
  <div style="position:absolute;bottom:0;left:0;right:0;height:160px;background:linear-gradient(to bottom,${midBg}00,${midBg});"></div>
</div>
</body></html>`
      : `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px}</style>
</head><body>
<div style="position:relative;width:600px;height:400px;overflow:hidden;">
  ${heroImgUrl ? `<img src="${heroImgUrl}" style="width:600px;height:400px;object-fit:cover;display:block;"/>` : `<div style="width:600px;height:400px;background:#c8c0b5;"></div>`}
</div>
</body></html>`

    const card1Fp4  = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const card2Fp4  = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'

    // Right card falls back to img1 if img2 isn't selected
    const card2Url = img2Url || img1Url

    const stackedHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${midBg};}</style>
</head><body>
<div style="position:relative;width:600px;height:420px;background:${midBg};">
  <div style="position:absolute;left:28px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(-3deg);transform-origin:center center;box-shadow:4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:1;">
    ${img1Url ? `<img src="${img1Url}" style="width:272px;height:372px;object-fit:cover;display:block;${weeklyCrop(card1Fp4, img1X, img1Y, img1Scale)}"/>` : ''}
  </div>
  <div style="position:absolute;left:296px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(3deg);transform-origin:center center;box-shadow:-4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:2;">
    ${card2Url ? `<img src="${card2Url}" style="width:272px;height:372px;object-fit:cover;display:block;${weeklyCrop(img2Url ? card2Fp4 : card1Fp4, img2X, img2Y, img2Scale)}"/>` : ''}
  </div>
</div>
</body></html>`

    // Week 3 body image: padded single image with border-radius (ter slot)
    const w3BodySrc = img3Url || img1Url
    const w3BodyFp  = (img3Url ? selectedImages?.[3] : selectedImages?.[1])?.focalX != null
      ? `${(img3Url ? selectedImages[3] : selectedImages[1]).focalX}% ${(img3Url ? selectedImages[3] : selectedImages[1]).focalY}%`
      : '50% 50%'
    const week3BodyHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:${midBg};}</style>
</head><body>
<div style="padding:20px 40px 0;background:${midBg};width:600px;">
  ${w3BodySrc ? `<div style="overflow:hidden;width:520px;height:320px;border-radius:14px;"><img src="${w3BodySrc}" alt="" width="520" style="width:520px;height:320px;object-fit:cover;display:block;${weeklyCrop(w3BodyFp, img3X, img3Y, img3Scale)}"/></div>` : `<div style="width:520px;height:320px;background:#e8e4de;border-radius:14px;"></div>`}
</div>
</body></html>`

    // Week 3 v2 transparent versions (no midBg fill — lets page background show through)
    const w3v2StackedHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:420px;background:transparent;">
  <div style="position:absolute;left:28px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(-3deg);transform-origin:center center;box-shadow:4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:1;">
    ${img1Url ? `<img src="${img1Url}" style="width:272px;height:372px;object-fit:cover;display:block;${weeklyCrop(card1Fp4, img1X, img1Y, img1Scale)}"/>` : ''}
  </div>
  <div style="position:absolute;left:296px;top:24px;width:272px;height:372px;border-radius:20px;transform:rotate(3deg);transform-origin:center center;box-shadow:-4px 0 20px rgba(0,0,0,0.18);overflow:hidden;z-index:2;">
    ${card2Url ? `<img src="${card2Url}" style="width:272px;height:372px;object-fit:cover;display:block;${weeklyCrop(img2Url ? card2Fp4 : card1Fp4, img2X, img2Y, img2Scale)}"/>` : ''}
  </div>
</div>
</body></html>`

    const w3v2BodyHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:20px 40px 0;background:transparent;width:600px;">
  ${w3BodySrc ? `<div style="overflow:hidden;width:520px;height:320px;border-radius:14px;"><img src="${w3BodySrc}" alt="" width="520" style="width:520px;height:320px;object-fit:cover;display:block;${weeklyCrop(w3BodyFp, img3X, img3Y, img3Scale)}"/></div>` : `<div style="width:520px;height:320px;background:#e8e4de;border-radius:14px;"></div>`}
</div>
</body></html>`

    const w3v2AccentColor = clientFooter?.buttonColor || '#1a1a1a'
    const w3v2CtaText     = generatedCopy?.ctaText || 'Book Now'
    const w2v2AccentColor = clientFooter?.buttonColor || '#d4006a'
    const w2v2CtaText     = generatedCopy?.ctaText || 'Book Now'
    const w2v2ButtonHtml  = (isWeek2v2 || isWeek6v2 || isWeek4v2b) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;text-align:center;">
  <div style="display:inline-block;background:${w2v2AccentColor};border-radius:999px;padding:20px 80px;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;color:#ffffff;white-space:nowrap;display:inline-flex;align-items:center;">${w2v2CtaText}<span style="display:inline-flex;align-items:center;margin-left:10px;"><span style="display:inline-block;width:12px;height:2px;background:#ffffff;"></span><span style="display:inline-block;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid #ffffff;"></span></span></span>
  </div>
</div>
</body></html>` : null

    /* Week 1 WF has THREE distinct pieces of button text — the hero pill (baked
       already, into the hero itself), the intro CTA below the intro line, and
       the "View Dates" CTA repeated on every card. The intro and card CTAs say
       different things from the main bottom CTA, so they cannot reuse btnImgUrl
       — each needs its own baked PNG, same spirit as Week 2's single button,
       just one per distinct piece of text instead of one for the whole email. */
    /* Week 1 WF's own main CTA. Kept separate from the shared Week 2 button so
       its full-width pill cannot alter Weeks 2, 4 and 6, which still use the
       centred inline-block version. */
    /* Email 9 asks for a reply: no CTA text means no button, not a stand-in. */
    /* Email 9: a web address in the CTA box bakes as "Book Your Stay", the same
       as the live button, never as the address itself. */
    const wfCtaRaw = (generatedCopy?.ctaText || '').trim()
    const week1wfMainCtaText = renderBoldMarks(
      (isWeek9WF && /^(https?:\/\/|www\.)\S+$/i.test(wfCtaRaw) ? '' : wfCtaRaw) || (isWeek9WF ? 'Book Your Stay' : 'Book Now'))
    const mainBtnW = 600, mainBtnSide = 24
    const week1wfCaps = buttonCaps([generatedCopy?.heroCtaText, generatedCopy?.introCtaText, generatedCopy?.ctaText])
    const week1wfMainBtnHtml = isLook ? bakePage(squareButton(week1wfMainCtaText, { fill: w2v2AccentColor, color: wfButtonText(w2v2AccentColor), caps: week1wfCaps }), BTN_W, BTN_H) : isWFAny ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:${mainBtnW}px;background:transparent;}</style>
</head><body>
<div style="width:${mainBtnW}px;">
  <div style="display:block;background:${w2v2AccentColor};border-radius:999px;padding:23px ${mainBtnSide}px;text-align:center;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;color:${wfButtonText(w2v2AccentColor)};white-space:nowrap;">${week1wfMainCtaText} &rarr;</span>
  </div>
</div>
</body></html>` : null

    const week1wfIntroCtaText = renderBoldMarks((isWeek8WF ? generatedCopy?.heroCtaText : '') || generatedCopy?.introCtaText || '')
    // the outline button takes the page's ink, as its live version does
    const introInk = /^#[0-9a-f]{6}$/i.test(clientFooter?.secondaryColor || '') && midBgIsLight ? clientFooter.secondaryColor : (midBgIsLight ? '#1a1a1a' : '#ffffff')
    const week1wfIntroBtnHtml = (isLook && week1wfIntroCtaText) ? bakePage(squareButton(week1wfIntroCtaText, isWeek2WF || isWeek6WF || isWeek7WF || isWeek8WF
      ? { fill: w2v2AccentColor, color: wfButtonText(w2v2AccentColor), caps: week1wfCaps }      // Email 2's first button, so it is the filled one
      : { color: introInk, page: clientFooter?.bgColor || '#ffffff', caps: week1wfCaps }), BTN_W, BTN_H) : (isWFAny && week1wfIntroCtaText) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;">
  <div style="display:block;background:${w2v2AccentColor};border-radius:999px;padding:23px 24px;text-align:center;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;color:${wfButtonText(w2v2AccentColor)};white-space:nowrap;">${week1wfIntroCtaText} &rarr;</span>
  </div>
</div>
</body></html>` : null

    // identical wording on every card by design (TEMPLATE spec), so one baked
    // image serves all three cards — same idea as Week 2 reusing one button PNG
    /* Repeat Booking Emails 2 and 3's cards carry this button too, labelled "View
       Dates" unless the copy sets one, the same default as its template. */
    const rb2CardCta = generatedCopy?.propertyCards?.[0]?.ctaText
    const week1wfCardCtaText = renderBoldMarks(isRBCards ? (rb2CardCta === undefined ? 'View Dates' : rb2CardCta) : (generatedCopy?.propertyCards?.[0]?.ctaText || ''))
    const week1wfCardBtnHtml = ((isWFCards || isRBCards) && week1wfCardCtaText) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:480px;background:transparent;}</style>
</head><body>
<div style="width:480px;text-align:left;line-height:0;font-size:0;">
  <div style="display:inline-block;background:${w2v2AccentColor};border-radius:999px;padding:24px 80px;line-height:0;">
    <span style="display:inline-block;font-family:Arial,sans-serif;font-size:32px;line-height:32px;font-weight:700;color:${wfButtonText(w2v2AccentColor)};white-space:nowrap;">${week1wfCardCtaText} &rarr;</span>
  </div>
</div>
</body></html>` : null

    /* Each stay's photo, cropped and zoomed exactly as the sliders show it,
       baked flat to a 600×320 PNG. Without this the photo would need
       position:absolute + object-fit:cover live in the email, which Outlook's
       Word engine does not honour — the same reason the hero and the story
       circles are baked instead of left as live CSS crops. */
    const week1wfCardHtml = (url, scale, x, y) => url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:600px;height:320px;overflow:hidden;">
  <img src="${url}" style="position:absolute;top:0;left:0;width:600px;height:320px;object-fit:cover;display:block;${wfCrop(x, y, scale)}"/>
</div>
</body></html>` : null
    /* Email 1's own cards carry the stay's name and details on the photo. The
       plain crop above stays for Repeat Booking's cards. */
    const stays = Array.isArray(generatedCopy?.propertyCards) ? generatedCopy.propertyCards.filter(Boolean) : []
    const stayHtml = (i, url, scale, x, y) => isWFCards && url && stays[i]
      ? bakePage(stayPhoto({ url, crop: wfCrop(x, y, scale), card: stays[i], brandColor: clientFooter?.secondaryColor || clientFooter?.buttonColor || '#1a73e8' }), CARD_W, CARD_H)
      : null
    const week1wfCard1Html = stayHtml(0, img1Url, img1Scale, img1X, img1Y)
    const week1wfCard2Html = stayHtml(1, img2Url, img2Scale, img2X, img2Y)
    const week1wfCard3Html = stayHtml(2, img3Url, img3Scale, img3X, img3Y)
    const week1wfCard4Html = stayHtml(3, img6Url, img6Scale, img6X, img6Y)
    const week1wfCard5Html = stayHtml(4, img7Url, img7Scale, img7X, img7Y)
    /* Repeat Booking Emails 2 and 3's stay photos: the same 600x320 crop as Email 1 WF's
       cards, one per stay type it shows, up to five (Sub 1-5). */
    const rbCardCount = Math.min(5, Array.isArray(generatedCopy?.propertyCards) ? generatedCopy.propertyCards.filter(c => c && (c.name || c.description)).length : 0)
    const rbCardHtmls = isRBCards
      ? [[img1Url, img1Scale, img1X, img1Y], [img2Url, img2Scale, img2X, img2Y], [img3Url, img3Scale, img3X, img3Y],
         [img4Url, img4Scale, img4X, img4Y], [img5Url, img5Scale, img5X, img5Y]]
          .map(([u, s, x, y], i) => (i < rbCardCount ? week1wfCardHtml(u, s, x, y) : null))
      : [null, null, null, null, null]

    const w8v2ButtonHtml  = isWeek8v2 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;text-align:center;">
  <div style="display:inline-block;background:${w2v2AccentColor};border-radius:999px;padding:20px 80px;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;color:#ffffff;white-space:nowrap;display:inline-flex;align-items:center;">${w2v2CtaText}<span style="display:inline-flex;align-items:center;margin-left:10px;"><span style="display:inline-block;width:12px;height:2px;background:#ffffff;"></span><span style="display:inline-block;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid #ffffff;"></span></span></span>
  </div>
</div>
</body></html>` : null

    const w7v2ButtonHtml  = isWeek7v2 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;text-align:center;">
  <div style="display:inline-block;background:${w2v2AccentColor};border-radius:999px;padding:20px 80px;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;color:#ffffff;white-space:nowrap;display:inline-flex;align-items:center;">${w2v2CtaText}<span style="display:inline-flex;align-items:center;margin-left:10px;"><span style="display:inline-block;width:12px;height:2px;background:#ffffff;"></span><span style="display:inline-block;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid #ffffff;"></span></span></span>
  </div>
</div>
</body></html>` : null

    const w3v2ButtonHtml  = isWeek3v2 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;text-align:center;">
  <div style="display:inline-block;background:${w3v2AccentColor};border-radius:999px;padding:20px 80px;">
    <span style="font-family:Arial,sans-serif;font-size:28px;font-weight:700;letter-spacing:0;color:#ffffff;white-space:nowrap;display:inline-flex;align-items:center;gap:10px;">${w3v2CtaText}<span style="display:inline-flex;align-items:center;gap:0;"><span style="display:inline-block;width:12px;height:2px;background:#ffffff;vertical-align:middle;"></span><span style="display:inline-block;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid #ffffff;vertical-align:middle;"></span></span></span>
  </div>
</div>
</body></html>` : null

    const w5AccentColor = clientFooter?.buttonColor || '#1a1a1a'
    const w5CtaText     = generatedCopy?.ctaText || 'Book Now'
    const w5ButtonHtml  = isWeek5 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;text-align:center;">
  <div style="display:inline-block;background:${w5AccentColor};border-radius:999px;padding:20px 80px;">
    <span style="font-family:Arial,sans-serif;font-size:29px;font-weight:700;color:#ffffff;white-space:nowrap;display:inline-flex;align-items:center;">${w5CtaText}<span style="display:inline-flex;align-items:center;margin-left:10px;"><span style="display:inline-block;width:12px;height:2px;background:#ffffff;"></span><span style="display:inline-block;width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid #ffffff;"></span></span></span>
  </div>
</div>
</body></html>` : null

    const polaroidHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:#f5f0e8}</style>
</head><body>
<div style="position:relative;width:600px;height:340px;overflow:hidden;">
  ${img1Url ? `<div style="position:absolute;left:55px;top:28px;width:255px;height:280px;background:#fff;border-radius:8px;transform:rotate(-4deg);box-shadow:0 8px 24px rgba(0,0,0,0.28);overflow:hidden;"><img src="${img1Url}" style="width:100%;height:100%;object-fit:cover;display:block;"/></div>` : ''}
  ${img2Url ? `<div style="position:absolute;right:55px;top:18px;width:255px;height:280px;background:#fff;border-radius:8px;transform:rotate(4deg);box-shadow:0 8px 24px rgba(0,0,0,0.28);overflow:hidden;"><img src="${img2Url}" style="width:100%;height:100%;object-fit:cover;display:block;"/></div>` : ''}
</div>
</body></html>`

    // ── Week 5 hero: full-bleed image + logo top-left + white-fade + headline ──
    // Week 5 hero: same inset card as Week 4 — padded, rounded, centered logo + serif headline
    const heroFp5 = selectedImages?.[0]?.focalX != null ? `${selectedImages[0].focalX}% ${selectedImages[0].focalY}%` : '50% 30%'
    const week5HeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;}</style>
</head><body>
<div style="padding:0 20px 0;background:transparent;line-height:0;font-size:0;">
  <div style="position:relative;width:560px;height:680px;overflow:hidden;border-radius:16px;background:#1a1a1a;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:560px;height:680px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:560px;height:680px;background:#2a2a2a;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.25) 40%,rgba(0,0,0,0.45) 100%);line-height:normal;font-size:initial;">
      <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
      <div style="position:absolute;left:${textLeft}px;right:${textLeft}px;top:${textTop}%;">
        ${w5First ? `<div style="font-family:'Lora',serif;font-size:${Math.round(textSize * 0.8)}px;font-style:italic;font-weight:400;color:#fff;line-height:1;text-shadow:0 2px 12px rgba(0,0,0,.3);margin-bottom:2px;">${w5First}</div>` : ''}
        <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;text-transform:uppercase;color:#fff;line-height:1.0;text-shadow:0 2px 20px rgba(0,0,0,.25);">${w5Main}${w5Last ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;text-transform:none;font-size:${Math.round(textSize*0.9)}px;">${w5Last}</span>` : ''}</div>
      </div>
    </div>
  </div>
</div>
</body></html>`

    // ── Week 5 zigzag grid: 2×2 with narrow|wide / wide|narrow rows (sec slot) ──
    const grid1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const grid2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const grid3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    const grid4Fp = selectedImages?.[4]?.focalX != null ? `${selectedImages[4].focalX}% ${selectedImages[4].focalY}%` : '50% 50%'
    const week5GridHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;border-collapse:collapse;background:transparent;">
  <tr>
    <td width="297" style="width:297px;vertical-align:top;line-height:0;font-size:0;">
      ${img1Url ? `<div style="overflow:hidden;width:297px;height:262px;"><img src="${img1Url}" alt="" width="297" style="width:297px;height:262px;object-fit:cover;display:block;${weeklyCrop(grid1Fp, img1X, img1Y, img1Scale)}"/></div>` : `<div style="width:297px;height:262px;background:#e8e4de;"></div>`}
    </td>
    <td width="6" style="width:6px;line-height:0;font-size:0;"></td>
    <td width="297" style="width:297px;vertical-align:top;line-height:0;font-size:0;">
      ${img2Url ? `<div style="overflow:hidden;width:297px;height:262px;"><img src="${img2Url}" alt="" width="297" style="width:297px;height:262px;object-fit:cover;display:block;${weeklyCrop(grid2Fp, img2X, img2Y, img2Scale)}"/></div>` : `<div style="width:297px;height:262px;background:#e8e4de;"></div>`}
    </td>
  </tr>
  <tr><td colspan="3" height="6" style="height:6px;line-height:0;font-size:0;"></td></tr>
  <tr>
    <td width="297" style="width:297px;vertical-align:top;line-height:0;font-size:0;">
      ${(img4Url || img1Url) ? `<div style="overflow:hidden;width:297px;height:262px;"><img src="${img4Url || img1Url}" alt="" width="297" style="width:297px;height:262px;object-fit:cover;display:block;${weeklyCrop(img4Url ? grid4Fp : grid1Fp, img4X, img4Y, img4Scale)}"/></div>` : `<div style="width:297px;height:262px;background:#e8e4de;"></div>`}
    </td>
    <td width="6" style="width:6px;line-height:0;font-size:0;"></td>
    <td width="297" style="width:297px;vertical-align:top;line-height:0;font-size:0;">
      ${(img3Url || img1Url) ? `<div style="overflow:hidden;width:297px;height:262px;"><img src="${img3Url || img1Url}" alt="" width="297" style="width:297px;height:262px;object-fit:cover;display:block;${weeklyCrop(img3Url ? grid3Fp : grid1Fp, img3X, img3Y, img3Scale)}"/></div>` : `<div style="width:297px;height:262px;background:#e8e4de;"></div>`}
    </td>
  </tr>
</table>
</body></html>`

    // ── Week 6 hero: padded inset image card with left-aligned two-font headline ──
    const heroFp6 = selectedImages?.[0]?.focalX != null ? `${selectedImages[0].focalX}% ${selectedImages[0].focalY}%` : '50% 30%'
    const w6words = headline.trim().split(/\s+/).filter(Boolean)
    const w6Body  = w6words.length > 1 ? w6words.slice(0, -1).join(' ') : w6words[0] || ''
    const w6Last  = w6words.length > 1 ? w6words[w6words.length - 1] : ''
    const w6NavTextColor = midBgIsLight ? '#1a1a1a' : '#ffffff'
    const w6LogoHtml = logoUrl
      ? `<img src="${logoUrl}" alt="" style="height:${logoSize}px;width:auto;max-width:${logoSize * 5}px;object-fit:contain;object-position:center;display:inline-block;filter:${renderLogoFilter};"/>`
      : `<span style="font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${w6NavTextColor};">${clientName}</span>`
    /* The logo bar on top of the Week 6 hero grows with the logo. Its height is
       fixed here and added to the 740px hero below, so the bake is always tall
       enough; a fixed 820 cut off the button's arrow under a big logo. */
    const w6HeaderH = logoTop + logoSize + 20
    const week6HeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;overflow:hidden;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;}</style>
</head><body>
<!-- Header: logo left + nav link right, bg matches email card pageBg -->
<div style="background:${midBg};width:600px;height:${w6HeaderH}px;overflow:hidden;padding:0 0 20px;box-sizing:border-box;line-height:normal;font-size:initial;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;">
    <tr>
      <td style="padding:${logoTop}px 0 0 24px;vertical-align:top;">${w6LogoHtml}</td>
      <td style="text-align:right;vertical-align:middle;padding-right:40px;">
        ${generatedCopy?.ctaText ? `<span style="font-family:Arial,sans-serif;font-size:13px;font-weight:600;color:${w6NavTextColor};letter-spacing:.01em;">${generatedCopy.ctaText} ›</span>` : ''}
      </td>
    </tr>
  </table>
</div>
<!-- Blurred hero section -->
<div style="position:relative;width:600px;height:740px;overflow:hidden;">
  ${heroImgUrl
    ? `<img src="${heroImgUrl}" style="position:absolute;top:-30px;left:-30px;width:660px;height:800px;object-fit:cover;object-position:calc(50% + ${heroX}px) calc(50% + ${heroY}px);filter:blur(36px) saturate(1.4) brightness(0.82);display:block;"/>`
    : `<div style="position:absolute;inset:0;background:linear-gradient(160deg,#7ab5d8,#6ba87a);"></div>`}
  <!-- Inset image card -->
  <div style="position:absolute;left:28px;top:22px;right:28px;">
    <div style="position:relative;width:544px;height:480px;overflow:hidden;border-radius:20px;box-shadow:0 6px 40px rgba(0,0,0,0.3);border:2px solid rgba(255,255,255,0.55);">
      ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:544px;height:480px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : ''}
      <div style="position:absolute;top:0;left:0;right:0;height:72%;background:linear-gradient(to bottom,rgba(0,0,0,0.52) 0%,rgba(0,0,0,0.16) 65%,rgba(0,0,0,0) 100%);"></div>
      <div style="position:absolute;top:0;left:0;right:0;padding:${textTop}px ${textLeft}px 0;line-height:normal;font-size:initial;text-align:center;">
        <!-- Same markup as the live headline: the italic last word runs inline, so it wraps exactly as the preview does -->
        <div style="font-family:'Lora',serif;font-size:${textSize}px;font-weight:700;color:#fff;line-height:1.08;text-shadow:0 2px 16px rgba(0,0,0,.3);">${w6Body}${w6Last ? ` <span style="font-family:'Lora',serif;font-style:italic;font-weight:400;font-size:${Math.round(textSize * 1.17)}px;">${w6Last}</span>` : ''}</div>
      </div>
    </div>
  </div>
  <!-- Subhead on gradient — close to CTA -->
  <div style="position:absolute;top:548px;left:44px;right:44px;text-align:center;line-height:normal;font-size:initial;">
    <p style="font-family:'Lora',serif;font-size:17px;font-style:italic;line-height:1.6;color:#fff;margin:0;text-shadow:0 1px 8px rgba(0,0,0,.25);">${generatedCopy?.subhead || ''}</p>
  </div>
  <!-- CTA on gradient + arrow below -->
  <div style="position:absolute;top:610px;left:0;right:0;text-align:center;line-height:normal;font-size:initial;">
    <div style="display:inline-block;background:rgba(255,255,255,0.15);border:2px solid rgba(255,255,255,0.85);border-radius:100px;padding:14px 44px;">
      <span style="font-family:Arial,sans-serif;font-size:14px;font-weight:700;color:#fff;letter-spacing:.03em;white-space:nowrap;">${generatedCopy?.ctaText || ''}</span>
    </div>
    <div style="margin-top:0;line-height:0;font-size:0;text-align:center;">
      <div style="display:inline-block;width:2px;height:22px;background:rgba(255,255,255,0.7);vertical-align:top;"></div>
      <div style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:10px solid rgba(255,255,255,0.7);margin:0 auto;"></div>
    </div>
  </div>
</div>
</body></html>`

    // ── Week 6 grid: 2-up top row (277+6+277) + 1 full-width bottom (560), padded ──
    const w6grid1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const w6grid2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const w6grid3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    const w6HasTopRow = !!(img1Url || img2Url)
    const w6HasBottom = !!(img3Url || img1Url)
    const w6TopPad = w6HasTopRow ? 32 : 12
    const week6GridHeight = w6TopPad + (w6HasTopRow ? 240 : 0) + (w6HasTopRow && w6HasBottom ? 12 : 0) + (w6HasBottom ? 300 : 0)
    const week6GridHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:${w6TopPad}px 20px 0;background:transparent;width:600px;">
  ${w6HasTopRow ? `<table width="560" cellpadding="0" cellspacing="0" border="0" style="width:560px;border-collapse:collapse;">
    <tr>
      <td width="277" style="width:277px;vertical-align:top;line-height:0;font-size:0;">
        ${img1Url ? `<div style="overflow:hidden;width:277px;height:240px;border-radius:12px;"><img src="${img1Url}" alt="" width="277" style="width:277px;height:240px;object-fit:cover;display:block;${weeklyCrop(w6grid1Fp, img1X, img1Y, img1Scale)}"/></div>` : `<div style="width:277px;height:240px;background:#e0e4ea;border-radius:12px;"></div>`}
      </td>
      <td width="6" style="width:6px;line-height:0;font-size:0;"></td>
      <td width="277" style="width:277px;vertical-align:top;line-height:0;font-size:0;">
        ${img2Url ? `<div style="overflow:hidden;width:277px;height:240px;border-radius:12px;"><img src="${img2Url}" alt="" width="277" style="width:277px;height:240px;object-fit:cover;display:block;${weeklyCrop(w6grid2Fp, img2X, img2Y, img2Scale)}"/></div>` : `<div style="width:277px;height:240px;background:#e0e4ea;border-radius:12px;"></div>`}
      </td>
    </tr>
  </table>` : ''}
  ${w6HasBottom ? `<div style="padding-top:${w6HasTopRow ? 12 : 0}px;line-height:0;font-size:0;"><div style="overflow:hidden;width:560px;height:300px;border-radius:12px;"><img src="${img3Url || img1Url}" alt="" width="560" style="width:560px;height:300px;object-fit:cover;display:block;${weeklyCrop(img3Url ? w6grid3Fp : w6grid1Fp, img3X, img3Y, img3Scale)}"/></div></div>` : ''}
</div>
</body></html>`

    // ── Week 4 v2b Puppeteer HTML — Week 4 inset-card hero style, grid from Week 6 v2 ──
    const week4v2bHeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:wght@700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:20px 20px 0;background:transparent;line-height:0;font-size:0;">
  <div style="position:relative;width:560px;height:720px;overflow:hidden;border-radius:16px;background:#1a1a1a;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:560px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:560px;height:720px;background:#2a2a2a;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.38) 45%,rgba(0,0,0,0.05) 75%,rgba(0,0,0,0) 100%);line-height:normal;font-size:initial;">
      <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
      <div style="text-align:center;padding:${textTop}px ${textLeft}px 0;">
        <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;line-height:1.12;color:#fff;">${headline}</div>
      </div>
    </div>
  </div>
</div>
</body></html>`
    // ── Week 4 v2b: sec PNG = img2 stacked card (ghost+main style) ──
    const w4v2bImg2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const week4v2bGridHeight = 548
    const week4v2bGridHtml = img2Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:20px 72px 0;background:transparent;">
  <div style="position:relative;height:508px;">
    <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;transform:rotate(5deg);transform-origin:center;background:url('${img2Url}') ${w4v2bImg2Fp}/cover no-repeat;opacity:0.45;"></div>
    <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;overflow:hidden;z-index:1;background:url('${img2Url}') ${w4v2bImg2Fp}/cover no-repeat;"></div>
  </div>
</div>
</body></html>` : null

    // ── Week 4 v2b: stacked single-card (Week 4 ghost+main style, ter PNG) ──
    const w4v2bFp1 = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const week4v2bStackedHtml = img1Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:20px 72px 0;background:transparent;">
  <div style="position:relative;height:508px;">
    <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;transform:rotate(5deg);transform-origin:center;background:url('${img1Url}') ${w4v2bFp1}/cover no-repeat;opacity:0.45;"></div>
    <div style="position:absolute;top:24px;left:24px;right:24px;bottom:24px;border-radius:16px;overflow:hidden;z-index:1;background:url('${img1Url}') ${w4v2bFp1}/cover no-repeat;"></div>
  </div>
</div>
</body></html>` : null

    // ── Test template: map-pin hero PNG + stamp card PNG ──
    const testPinBg     = clientFooter?.bgColor    || '#cde8cd'
    const testPinAccent = clientFooter?.buttonColor || '#1a4a3a'
    const testHeroFp    = selectedImages?.[0]?.focalX != null ? `${selectedImages[0].focalX}% ${selectedImages[0].focalY}%` : '50% 50%'
    const testPinHl     = (generatedCopy?.headlineText || '').replace(/\.$/, '')
    const testHeroHtml  = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;-webkit-font-smoothing:antialiased;}</style>
</head><body>
<div style="width:600px;height:520px;background:${testPinBg};position:relative;overflow:hidden;">
  <svg style="position:absolute;width:0;height:0;overflow:hidden;"><defs>
    <clipPath id="pinClip" clipPathUnits="userSpaceOnUse">
      <path d="M265,510 C235,460 171,378 133,273 A140,140 0 1,1 397,273 C359,378 295,460 265,510 Z"/>
    </clipPath>
  </defs></svg>
  <div style="position:absolute;top:0;left:0;width:600px;height:520px;clip-path:url(#pinClip);">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;left:125px;top:85px;width:280px;height:425px;object-fit:cover;object-position:${testHeroFp};display:block;"/>` : `<div style="position:absolute;left:125px;top:85px;width:280px;height:425px;background:#8a9e8a;"></div>`}
  </div>
  <div style="position:absolute;left:225px;top:185px;width:80px;height:80px;border-radius:50%;background:${testPinBg};"></div>
</div>
</body></html>`

    const testFp1 = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const testStampCP = (() => {
      const bR = 8, bStep = 16, nH = 15, nV = 19, eW = 256, eH = 320
      let d = `M ${bR},${bR} `
      for (let i = 0; i < nH; i++) d += `A ${bR} ${bR} 0 0 1 ${bR + (i + 1) * bStep},${bR} `
      for (let i = 0; i < nV; i++) d += `A ${bR} ${bR} 0 0 1 ${eW - bR},${bR + (i + 1) * bStep} `
      for (let i = 0; i < nH; i++) d += `A ${bR} ${bR} 0 0 1 ${eW - bR - (i + 1) * bStep},${eH - bR} `
      for (let i = 0; i < nV; i++) d += `A ${bR} ${bR} 0 0 1 ${bR},${eH - bR - (i + 1) * bStep} `
      return d + 'Z'
    })()
    const stampFrameUrl = `${window.location.origin}/stamp-frame.png`
    const testStampHtml = img1Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,700;1,400&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;-webkit-font-smoothing:antialiased;}</style>
</head><body>
<div style="width:600px;height:500px;background:${clientFooter?.bgColor || '#f5f4f2'};display:flex;align-items:stretch;">
  <div style="position:relative;width:400px;height:500px;overflow:hidden;background:#c8c0b5;border-radius:12px;margin:0 100px;flex-shrink:0;">
    <img src="${img1Url}" style="position:absolute;top:0;left:0;width:400px;height:500px;object-fit:cover;display:block;object-position:${testFp1};"/>
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;">
      <div style="position:relative;width:365px;height:478px;">
        <img src="${stampFrameUrl}" style="position:absolute;top:0;left:0;width:365px;height:478px;object-fit:contain;display:block;z-index:1;"/>
        <div style="position:absolute;top:58px;left:42px;right:42px;bottom:48px;overflow:hidden;z-index:2;">
          <img src="${img1Url}" style="width:100%;height:100%;object-fit:cover;display:block;object-position:${testFp1};"/>
        </div>
        <div style="position:absolute;top:72px;left:50px;right:50px;bottom:58px;display:flex;align-items:center;justify-content:center;text-align:center;z-index:3;">
          ${generatedCopy?.bodyBlock2Title ? `<div style="font-family:'Lora',Georgia,serif;font-size:22px;font-weight:700;line-height:1.25;color:${clientFooter?.secondaryColor || clientFooter?.buttonColor || '#1a1a1a'};text-transform:uppercase;letter-spacing:.04em;">${generatedCopy.bodyBlock2Title}</div>` : ''}
        </div>
      </div>
    </div>
  </div>
</div>
</body></html>` : null

    // ── Week 7: full-width hero (720px) + 3-image strip (268px) as one transparent PNG ──
    // NOTE: these w7* consts are consumed by week7v2HeroHtml / week7v2StampHtml
    const w7img1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const w7img2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const w7img3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    const w7img4Fp = selectedImages?.[4]?.focalX != null ? `${selectedImages[4].focalX}% ${selectedImages[4].focalY}%` : '50% 50%'
    const w7PageBg = clientFooter?.bgColor || '#1e2a4a'
    const w7Subhead = generatedCopy?.subhead || ''
    const w7CtaText = generatedCopy?.ctaText || ''
    const w7CtaUrl  = generatedCopy?.ctaUrl  || '#'

    // ── Week 7v2 — own copy of Week 7's full-bleed hero + 3-up strip ──
    const week7v2HeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@700;900&family=Lora:ital@1&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="width:600px;background:transparent;">
  <div style="position:relative;width:600px;height:720px;overflow:hidden;background:#1a1a1a;">
    ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:600px;height:720px;background:#2a2a2a;"></div>`}
    <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.55) 0%,rgba(0,0,0,0.2) 40%,rgba(0,0,0,0.1) 65%,rgba(0,0,0,0.55) 100%);display:flex;flex-direction:column;justify-content:space-between;">
      <div style="text-align:center;padding-top:${logoTop}px;">${logoHtml}</div>
      <div style="padding:0 ${textLeft}px ${textTop}px;">
        <div style="font-family:'Lato',Arial,sans-serif;font-size:${textSize}px;font-weight:900;line-height:1.12;color:#fff;text-align:left;">${headline}</div>
        ${w7Subhead ? `<div style="font-family:'Lora',Georgia,serif;font-size:24px;font-style:italic;font-weight:700;line-height:1.55;color:rgba(255,255,255,0.9);margin-top:14px;text-align:left;max-width:520px;">${w7Subhead}</div>` : ''}
        ${w7CtaText ? `<div style="margin-top:20px;"><table cellpadding="0" cellspacing="0" border="0"><tr><td style="background:rgba(0,0,0,0.4);border:2px solid rgba(255,255,255,0.85);border-radius:100px;"><a href="${w7CtaUrl}" style="display:inline-block;padding:14px 44px;font-family:Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:.04em;color:#fff;text-decoration:none;white-space:nowrap;">${w7CtaText}</a></td></tr></table></div>` : ''}
      </div>
    </div>
  </div>
  ${(img1Url || img2Url || img3Url) ? `<div style="padding:8px 0 0;background-color:${w7PageBg};line-height:0;font-size:0;">
    <table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;border-collapse:collapse;line-height:0;font-size:0;">
      <tr>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">${img1Url ? `<div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img1Url}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(w7img1Fp, img1X, img1Y, img1Scale)}"/></div>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}</td>
        <td width="6" style="width:6px;padding:0;background-color:${w7PageBg};line-height:0;font-size:0;"> </td>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">${img2Url ? `<div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img2Url}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(w7img2Fp, img2X, img2Y, img2Scale)}"/></div>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}</td>
        <td width="6" style="width:6px;padding:0;background-color:${w7PageBg};line-height:0;font-size:0;"> </td>
        <td width="196" style="width:196px;padding:0;line-height:0;font-size:0;">${(img3Url || img1Url) ? `<div style="position:relative;width:196px;height:260px;overflow:hidden;line-height:0;font-size:0;"><img src="${img3Url || img1Url}" alt="" width="196" style="width:196px;height:260px;object-fit:cover;${weeklyCrop(img3Url ? w7img3Fp : w7img1Fp, img3X, img3Y, img3Scale)}"/></div>` : `<div style="width:196px;height:260px;background:#2a2a2a;"></div>`}</td>
      </tr>
    </table>
  </div>` : ''}
</div>
</body></html>`


    // ── Week 2 v2: img1 (long) and img2/img3 (strip) as separate transparent PNGs ──
    const w2img1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const w2img2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const w2img3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    // ── Week 7v2 — own stamp generator ──
    // Week 7v2 stamp — same construction as Week 7's, sourced from Sub Image 4
    const week7v2StampHtml = img4Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:400px;background:transparent;}</style>
</head><body>
<div style="position:relative;width:400px;height:500px;overflow:hidden;background:#c8c0b5;">
  <img src="${img4Url}" alt="" style="position:absolute;top:0;left:0;width:400px;height:500px;object-fit:cover;display:block;${weeklyCrop(w7img4Fp, img4X, img4Y, img4Scale)}"/>
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;">
    <div style="position:relative;width:365px;height:478px;">
      <img src="${stampFrameUrl}" alt="" style="position:absolute;top:0;left:0;width:365px;height:478px;object-fit:contain;display:block;"/>
      <div style="position:absolute;top:116px;left:94px;width:178px;height:245px;overflow:hidden;">
        <img src="${img4Url}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;object-position:${w7img4Fp};"/>
      </div>
    </div>
  </div>
</div>
</body></html>` : null

    const week2LongImgHtml = img1Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<div style="padding:0 36px 16px;line-height:0;font-size:0;background:transparent;">
  <div style="overflow:hidden;border-radius:8px;height:360px;"><img src="${img1Url}" alt="" style="width:100%;height:360px;object-fit:cover;display:block;${weeklyCrop(w2img1Fp, img1X, img1Y, img1Scale)}"/></div>
</div>
</body></html>` : null
    const week2StripHtml = img2Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:transparent;}</style>
</head><body>
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;table-layout:fixed;background:transparent;">
  <tr>
    <td width="${img3Url ? '50%' : '100%'}" style="width:${img3Url ? '50%' : '100%'};padding:0 4px 24px 36px;vertical-align:top;"><div style="overflow:hidden;border-radius:6px;height:220px;"><img src="${img2Url}" alt="" style="width:100%;height:220px;object-fit:cover;display:block;${weeklyCrop(w2img2Fp, img2X, img2Y, img2Scale)}"/></div></td>
    ${img3Url ? `<td width="50%" style="width:50%;padding:0 36px 24px 4px;vertical-align:top;"><div style="overflow:hidden;border-radius:6px;height:220px;"><img src="${img3Url}" alt="" style="width:100%;height:220px;object-fit:cover;display:block;${weeklyCrop(w2img3Fp, img3X, img3Y, img3Scale)}"/></div></td>` : ''}
  </tr>
</table>
</body></html>` : null


    // NOTE: these w8* consts are consumed by week8v2HeroHtml / PinHtml / GridHtml
    const w8HeroFp  = selectedImages?.[0]?.focalX != null ? `${selectedImages[0].focalX}% ${selectedImages[0].focalY}%` : '50% 50%'
    const w8CtaText = generatedCopy?.ctaText || 'Shop Now'

    // ── Week 8v2 — own copy of Week 8's framed hero ──
    const week8v2HeroHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lato:wght@700;900&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;background:#1a1a1a;-webkit-font-smoothing:antialiased;}</style>
</head><body>
<div style="width:600px;height:680px;position:relative;overflow:hidden;background:#1a1a1a;">
  ${heroImgUrl ? `<img src="${heroImgUrl}" style="position:absolute;top:0;left:0;width:600px;height:680px;object-fit:cover;object-position:${w8HeroFp};display:block;"/>` : `<div style="position:absolute;inset:0;background:#2a2a2a;"></div>`}
  <div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,0.35) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,0) 48%,rgba(0,0,0,0.55) 75%,rgba(0,0,0,0.72) 100%);"></div>
  <div style="position:absolute;top:64px;left:14px;right:44px;bottom:14px;border-left:1px solid rgba(255,255,255,0.55);border-right:1px solid rgba(255,255,255,0.55);border-bottom:1px solid rgba(255,255,255,0.55);"></div>
  <table cellpadding="0" cellspacing="0" border="0" style="position:absolute;top:28px;left:28px;right:52px;width:calc(100% - 80px);border-collapse:collapse;"><tr><td style="white-space:nowrap;padding-right:16px;vertical-align:middle;line-height:0;font-size:0;">${logoHtml}</td><td style="width:100%;vertical-align:middle;"><div style="height:1px;background:rgba(255,255,255,0.55);font-size:0;line-height:0;"></div></td></tr></table>
  <div style="position:absolute;bottom:34px;left:24px;right:60px;">
    <div style="font-family:'Lato',Arial,sans-serif;font-size:${textSize}px;font-weight:900;line-height:1.12;color:#fff;margin-bottom:12px;">${headline}</div>
    <div style="width:320px;height:56px;background:#fff;display:flex;align-items:center;justify-content:center;padding:0 16px;"><span style="font-family:Arial,sans-serif;font-size:15px;font-weight:700;letter-spacing:0.06em;color:#1a1a1a;text-transform:uppercase;white-space:nowrap;">${w8CtaText.toUpperCase()}</span></div>
  </div>
</div>
</body></html>`

    const w8img2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const w8img3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    const w8img4Fp = selectedImages?.[4]?.focalX != null ? `${selectedImages[4].focalX}% ${selectedImages[4].focalY}%` : '50% 50%'

    // ── Week 8v2 — own copy of Week 8's 3-photo grid generator ──
    const week8v2GridHtml = (img2Url || img3Url || img4Url) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:578px;background:transparent;-webkit-font-smoothing:antialiased;}</style>
</head><body>
<table width="578" cellpadding="0" cellspacing="0" border="0" style="width:578px;border-collapse:collapse;background:transparent;">
  <tr>
    <td style="padding:0 4px 0 0;vertical-align:top;line-height:0;font-size:0;"><div style="position:relative;width:190px;height:290px;border-radius:24px;overflow:hidden;">${img2Url ? `<img src="${img2Url}" alt="" style="position:absolute;top:0;left:0;width:190px;height:290px;object-fit:cover;display:block;${weeklyCrop(w8img2Fp, img2X, img2Y, img2Scale)}"/>` : `<div style="width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></td>
    <td style="padding:0 4px;vertical-align:top;line-height:0;font-size:0;"><div style="position:relative;width:190px;height:290px;border-radius:24px;overflow:hidden;">${img3Url ? `<img src="${img3Url}" alt="" style="position:absolute;top:0;left:0;width:190px;height:290px;object-fit:cover;display:block;${weeklyCrop(w8img3Fp, img3X, img3Y, img3Scale)}"/>` : `<div style="width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></td>
    <td style="padding:0 0 0 4px;vertical-align:top;line-height:0;font-size:0;"><div style="position:relative;width:190px;height:290px;border-radius:24px;overflow:hidden;">${img4Url ? `<img src="${img4Url}" alt="" style="position:absolute;top:0;left:0;width:190px;height:290px;object-fit:cover;display:block;${weeklyCrop(w8img4Fp, img4X, img4Y, img4Scale)}"/>` : `<div style="width:190px;height:290px;background:#d0d0d0;border-radius:24px;"></div>`}</div></td>
  </tr>
</table>
</body></html>` : null

    const w8img1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'

    // ── Week 8v2 — own copy of Week 8's map-pin generator ──
    const week8v2PinHtml = img1Url ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;height:435px;background:transparent;overflow:hidden;-webkit-font-smoothing:antialiased;}</style>
</head><body>
<div style="width:600px;overflow:hidden;height:435px;background:transparent;">
  <div style="position:relative;width:600px;height:520px;margin-left:55px;top:-82px;">
    <svg style="position:absolute;width:0;height:0;overflow:hidden;">
      <defs>
        <clipPath id="w8v2PinBaked" clipPathUnits="userSpaceOnUse">
          <path clip-rule="evenodd" d="M265,510 C235,460 171,378 133,273 A140,140 0 1,1 397,273 C359,378 295,460 265,510 Z M225,225 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0 Z"/>
        </clipPath>
      </defs>
    </svg>
    <div style="position:absolute;top:0;left:0;width:600px;height:520px;clip-path:url(#w8v2PinBaked);">
      <img src="${img1Url}" alt="" style="position:absolute;left:125px;top:85px;width:280px;height:425px;object-fit:cover;${weeklyCrop(w8img1Fp, img1X, img1Y, img1Scale)}display:block;"/>
    </div>
  </div>
</div>
</body></html>` : null

    // ── Week 9: full-bleed hero with decorative frame ──
    const w9HeroFp = selectedImages?.[0]?.focalX != null ? `${selectedImages[0].focalX}% ${selectedImages[0].focalY}%` : '50% 50%'
    const w9Subhead = generatedCopy?.subhead || ''
    const w9hLines  = (generatedCopy?.headlineText||'').replace(/\.$/, '').split('\n')
    const w9hLine1  = w9hLines[0] || ''
    const w9hLine2  = w9hLines[1] || ''
    const w9TaglineSize = Math.max(14, Math.round(textSize * 0.26))
    const w9Indent      = Math.round(textSize * 0.55)
    const w9g1Fp = selectedImages?.[1]?.focalX != null ? `${selectedImages[1].focalX}% ${selectedImages[1].focalY}%` : '50% 50%'
    const w9g2Fp = selectedImages?.[2]?.focalX != null ? `${selectedImages[2].focalX}% ${selectedImages[2].focalY}%` : '50% 50%'
    const w9g3Fp = selectedImages?.[3]?.focalX != null ? `${selectedImages[3].focalX}% ${selectedImages[3].focalY}%` : '50% 50%'
    const w9g4Fp = selectedImages?.[4]?.focalX != null ? `${selectedImages[4].focalX}% ${selectedImages[4].focalY}%` : '50% 50%'
    const week9GridHtml = isWeek9 && (img1Url || img2Url || img3Url || img4Url) ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;height:564px;overflow:hidden;background:transparent;}</style>
</head><body>
<table width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;border-collapse:collapse;background:transparent;">
  <tr>
    <td width="298" style="width:298px;vertical-align:top;line-height:0;font-size:0;padding:0;">
      <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
        ${img1Url ? `<img src="${img1Url}" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(w9g1Fp, img1X, img1Y, img1Scale)}"/>` : `<div style="width:298px;height:280px;background:#1a3050;"></div>`}
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
      </div>
    </td>
    <td width="4" style="width:4px;background:transparent;padding:0;line-height:0;font-size:0;"></td>
    <td style="vertical-align:top;line-height:0;font-size:0;padding:0;">
      <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
        ${img2Url ? `<img src="${img2Url}" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(w9g2Fp, img2X, img2Y, img2Scale)}"/>` : `<div style="width:298px;height:280px;background:#1a3050;"></div>`}
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
      </div>
    </td>
  </tr>
  <tr><td colspan="3" style="height:4px;line-height:0;font-size:0;background:transparent;padding:0;"></td></tr>
  <tr>
    <td width="298" style="width:298px;vertical-align:top;line-height:0;font-size:0;padding:0;">
      <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
        ${img3Url ? `<img src="${img3Url}" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(w9g3Fp, img3X, img3Y, img3Scale)}"/>` : `<div style="width:298px;height:280px;background:#1a3050;"></div>`}
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
      </div>
    </td>
    <td width="4" style="width:4px;background:transparent;padding:0;line-height:0;font-size:0;"></td>
    <td style="vertical-align:top;line-height:0;font-size:0;padding:0;">
      <div style="position:relative;overflow:hidden;width:298px;height:280px;background:#1a3050;">
        ${img4Url ? `<img src="${img4Url}" style="position:absolute;top:0;left:0;width:298px;height:280px;object-fit:cover;display:block;${weeklyCrop(w9g4Fp, img4X, img4Y, img4Scale)}"/>` : `<div style="width:298px;height:280px;background:#1a3050;"></div>`}
        <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0) 50%,rgba(0,0,0,0.5) 100%);"></div>
      </div>
    </td>
  </tr>
</table>
</body></html>` : null

    const week9HeroHtml = isWeek9 ? `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,700&display=swap" rel="stylesheet"/>
<style>*{margin:0;padding:0;box-sizing:border-box}body{width:600px;height:720px;overflow:hidden;background:#1a3050;}</style>
</head><body>
<div style="position:relative;width:600px;height:720px;overflow:hidden;">
  ${heroImgUrl ? `<img src="${heroImgUrl}" alt="" style="position:absolute;top:0;left:0;width:600px;height:720px;object-fit:cover;${weeklyCrop('50% 50%', heroX, heroY, heroScale)}display:block;"/>` : `<div style="width:600px;height:720px;background:linear-gradient(135deg,#3d5a80,#1a3050);"></div>`}
  <div style="position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(to bottom,rgba(0,0,0,0.06) 0%,rgba(0,0,0,0) 35%,rgba(0,0,0,0.15) 65%,rgba(0,0,0,0.52) 100%);">
    ${logoUrl ? `<div style="position:absolute;top:${logoTop}px;right:${logoRight}px;"><img src="${logoUrl}" alt="" style="height:${logoSize}px;width:auto;max-width:${logoSize*6}px;object-fit:contain;object-position:center;display:block;filter:brightness(0) invert(1);"/></div>` : `<div style="position:absolute;top:${logoTop}px;right:${logoRight}px;font-family:Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:.15em;text-transform:uppercase;color:#fff;">${clientName}</div>`}
    <div style="position:absolute;top:168px;left:56px;width:392px;height:512px;border:2.5px solid rgba(255,255,255,0.82);border-radius:0 48px 0 0;"></div>
    <div style="position:absolute;bottom:${textTop}px;left:${textLeft}px;">
      ${w9Subhead ? `<div style="font-family:Arial,sans-serif;font-size:${w9TaglineSize}px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,0.92);margin-bottom:8px;text-shadow:0 1px 6px rgba(0,0,0,.3);">${w9Subhead}</div>` : ''}
      <div style="font-family:'Lora',Georgia,serif;font-size:${textSize}px;font-weight:700;font-style:italic;line-height:1.0;color:#fff;text-shadow:0 2px 14px rgba(0,0,0,.38);">${w9hLine1}${w9hLine2 ? `<br/><span style="padding-left:${w9Indent}px;">${w9hLine2}</span>` : ''}</div>
    </div>
  </div>
</div>
</body></html>` : null

    const heroHeight = isWeek9 ? 720 : isWeek2 ? 580 : isWeek8WF ? 300 : (isWeek7WF || isRB1) ? 340 :isWeek4WF ? week4wfHeroH : isWeek2WF ? (arch?.H || 800) : isWFAny ? 772 : isWeek8v2 ? 680 : isWeek7v2 ? ((img1Url || img2Url || img3Url) ? 988 : 720) : isWeek2v2 ? (logoTop + logoSize + 18 + 680) : (isWeek3 || isWeek3v2) ? 600 : isWeek5 ? 720 : isWeek6v2 ? (w6HeaderH + 740) : isWeek4v2b ? 740 : isTest ? 520 : 400
    /* Email 7's four photos, each in its own frame. One photo of the pair alone is drawn wide. */
    const week7wfPhoto = (n) => {
      const photo = { 1: img1Url, 2: img2Url, 3: img3Url, 4: img4Url }[n]
      if (!isWeek7WF || !photo) return Promise.resolve(null)
      const frame = n === 3 ? FRAMES.large : n === 4 || !(img1Url && img2Url) ? FRAMES.wide : FRAMES.pair
      const crop = { 1: wfCrop(img1X, img1Y, img1Scale), 2: wfCrop(img2X, img2Y, img2Scale), 3: wfCrop(img3X, img3Y, img3Scale), 4: wfCrop(img4X, img4Y, img4Scale) }[n]
      return renderImage({ html: bakePage(framed(photo, crop, frame.w, frame.h), ...frame.draw), width: frame.draw[0], height: frame.draw[1], transparent: false, jpeg: true })
    }
    /* Email 4's pictures: the header, the three area photos, the last photo with the line coming in, both curves and the ring. */
    const w4Line = lineColour(clientFooter?.buttonColor || '#1a73e8'), w4Page = clientFooter?.bgColor || '#ffffff', w4EndX = END.x + img5X, w4EndY = END.y + img5Y
    const week4wfHeaderHtml = isWeek4WF ? bakePage(routeHero({ a: route, photoUrl: heroImgUrl, logoUrl, clientName }), 600, route.H, HEADLINE_LINK) : null
    const week4wfArea = (n) => {
      const photo = { 1: img1Url, 2: img2Url, 3: img3Url }[n], crop = { 1: wfCrop(img1X, img1Y, img1Scale), 2: wfCrop(img2X, img2Y, img2Scale), 3: wfCrop(img3X, img3Y, img3Scale) }[n]
      return photo && n <= areaBlocks(generatedCopy).length ? renderImage({ html: bakePage(framed(photo, crop, AREA.w, AREA.h), AREA.w, AREA.h), width: AREA.w, height: AREA.h, transparent: false, jpeg: true }) : Promise.resolve(null)
    }
    /* Email 3's pictures: the header, one photo for each review, the row of the rest, the mark and the icons. */
    const week3wfHeaderHtml = isWeek3WF ? bakePage(quoteHero({ a: quote, photoUrl: heroImgUrl, logoUrl, clientName, cta: renderBoldMarks(generatedCopy?.ctaText || '').replace(/<[^>]*>/g, ''), fill: clientFooter?.buttonColor || '#1a73e8', color: wfButtonText(clientFooter?.buttonColor || '#1a73e8'), caps: buttonCaps([generatedCopy?.ctaText]), baked: true }), 600, quote.H, HEADLINE_LINK) : null
    const week3wfUrls = { 1: img1Url, 2: img2Url, 3: img3Url, 4: img4Url, 5: img5Url, 6: img6Url }, week3wfPlan = isWeek3WF ? notePhotos(generatedCopy, n => !!week3wfUrls[n]) : null
    const week3wfPhoto = (n) => {
      const frame = week3wfPlan && week3wfUrls[n] ? noteFrame(n, week3wfPlan) : null
      if (!frame) return Promise.resolve(null)
      const crop = { 1: wfCrop(img1X, img1Y, img1Scale), 2: wfCrop(img2X, img2Y, img2Scale), 3: wfCrop(img3X, img3Y, img3Scale), 4: wfCrop(img4X, img4Y, img4Scale), 5: wfCrop(img5X, img5Y, img5Scale), 6: wfCrop(img6X, img6Y, img6Scale) }[n]
      return renderImage({ html: bakePage(framed(week3wfUrls[n], crop, frame.w, frame.h), ...frame.draw), width: frame.draw[0], height: frame.draw[1], transparent: false, jpeg: true })
    }
    /* Email 5's pictures: the header, a photo for each part of the story, the stay, and the last photo with its line. The
       stay's photo goes in heroMobile and the last one in closing, the two places this email has no other use for. */
    const week5wfHeaderHtml = isWeek5WF ? bakePage(storyHero({ a: story, photoUrl: heroImgUrl, logoUrl, clientName }), 600, story.H, HEADLINE_LINK) : null
    const img8Url = selectedImages?.[8]?.url || selectedImages?.[8]?.thumbnailUrl || ''
    const week5wfUrls = { 1: img1Url, 2: img2Url, 3: img3Url, 4: img4Url, 5: img5Url, 6: img6Url, 7: img7Url, 8: img8Url, 9: lastUrl }, week5wfParts = isWeek5WF ? storyParts(generatedCopy, n => !!week5wfUrls[n]) : null
    const week5wfPhoto = (n) => {
      const frame = week5wfParts && week5wfUrls[n] ? storyFrame(n, week5wfParts) : null
      if (!frame) return Promise.resolve(null)
      const crop = { 1: wfCrop(img1X, img1Y, img1Scale), 2: wfCrop(img2X, img2Y, img2Scale), 3: wfCrop(img3X, img3Y, img3Scale), 4: wfCrop(img4X, img4Y, img4Scale), 5: wfCrop(img5X, img5Y, img5Scale), 6: wfCrop(img6X, img6Y, img6Scale), 7: wfCrop(img7X, img7Y, img7Scale), 8: wfCrop(img8X, img8Y, img8Scale) }[n]
      return renderImage({ html: bakePage(framed(week5wfUrls[n], crop, frame.w, frame.h), ...frame.draw), width: frame.draw[0], height: frame.draw[1], transparent: false, jpeg: true })
    }
    /* Email 8's one picture: the header, with the calendar and the snapshots in it. */
    const week8wfSnaps = [{ url: img1Url, crop: wfCrop(img1X, img1Y, img1Scale) }, { url: img2Url, crop: wfCrop(img2X, img2Y, img2Scale) }]
    const week8wfArcadeHtml = isWeek8WF ? bakePage(arcadeHero({ a: arcade, photoUrl: heroImgUrl, logoUrl, clientName, snaps: week8wfSnaps }), 600, arcade.H, HEADLINE_LINK) : null
    const week8wfArcadePhoneHtml = isWeek8WF ? bakePage(arcadeHero({ a: arcadePhone, photoUrl: heroImgUrl, logoUrl, clientName, snaps: week8wfSnaps }), 600, arcadePhone.H, HEADLINE_LINK) : null
    /* Email 6's pictures: the header, the three views and a key fob for each point. */
    const week6wfHeaderHtml = isWeek6WF ? bakePage(hangerHero({ a: hanger, photoUrl: heroImgUrl, logoUrl, clientName }), 600, hanger.H, HEADLINE_LINK) : null
    const week6wfUrls = { 1: img1Url, 2: img2Url, 3: img3Url }, week6wfPlan = isWeek6WF ? views(n => !!week6wfUrls[n]) : []
    const week6wfView = (n) => {
      if (!isWeek6WF || !week6wfUrls[n]) return Promise.resolve(null)
      const frame = viewFrame(n, week6wfPlan), crop = { 1: wfCrop(img1X, img1Y, img1Scale), 2: wfCrop(img2X, img2Y, img2Scale), 3: wfCrop(img3X, img3Y, img3Scale) }[n]
      return renderImage({ html: bakePage(framed(week6wfUrls[n], crop, frame.w, frame.h), ...frame.draw), width: frame.draw[0], height: frame.draw[1], transparent: false, jpeg: true })
    }
    const secondaryPromise = isWeek9WF ? Promise.resolve(null)
      : isWeek6WF ? week6wfView(1)
      : isWeek8WF ? Promise.resolve(null)
      : isWeek5WF ? week5wfPhoto(1)
      : isWeek3WF ? week3wfPhoto(1)
      : isWeek7WF ? week7wfPhoto(1)
      : isWeek4WF
      ? img4Url ? renderImage({ html: bakePage(lastPhoto({ url: img4Url, crop: wfCrop(img4X, img4Y, img4Scale), endX: w4EndX, endY: w4EndY }), LAST.w, LAST.h), width: LAST.w, height: LAST.h, transparent: false, jpeg: true }) : Promise.resolve(null)
      : isWeek2WF
      ? (week2wfDayCount >= 1 ? week2wfPhoto(1) : Promise.resolve(null))
      : isWeek8WF && week8wfCirclesHtml
      ? renderImage({ html: week8wfCirclesHtml, width: 600, height: 360, transparent: true })
      : isRB1 && rb1CirclesHtml
      ? renderImage({ html: rb1CirclesHtml, width: 600, height: 360, transparent: true })
      : false && week6wfStackedHtml
      ? renderImage({ html: week6wfStackedHtml, width: 600, height: 420, transparent: true })
      : isWFCards && week1wfStoryHtml
      ? renderImage({ html: week1wfStoryHtml, width: 600, height: 360, transparent: true })
      : isWeek9 && week9GridHtml
      ? renderImage({ html: week9GridHtml, width: 600, height: 564, transparent: true })
      : isWeek2v2 && img1Url
      ? renderImage({ html: week2LongImgHtml, width: 600, height: 376, transparent: true })
      : isWeek8v2 && week8v2GridHtml
      ? renderImage({ html: week8v2GridHtml, width: 578, height: 290, transparent: true })
      : isWeek3v2 && (img1Url || img2Url)
      ? renderImage({ html: w3v2StackedHtml, width: 600, height: 420, transparent: true })
      : isWeek3 && (img1Url || img2Url)
      ? renderImage({ html: stackedHtml, width: 600, height: 420 })
      : isWeek5 && (img1Url || img2Url)
          ? renderImage({ html: week5GridHtml, width: 600, height: 530, transparent: true })
          : isWeek6v2 && (img1Url || img2Url || img3Url)
            ? renderImage({ html: week6GridHtml, width: 600, height: week6GridHeight, transparent: true })
            : isWeek4v2b && week4v2bGridHtml
            ? renderImage({ html: week4v2bGridHtml, width: 600, height: week4v2bGridHeight, transparent: true })
            : isTest && testStampHtml
            ? renderImage({ html: testStampHtml, width: 600, height: 500, transparent: true })
            : (!isWeek2 && !isWeek2v2 && !isWeek7v2 && !isWeek8v2 && !isWeek3 && !isWeek5 && !isTest && (img1Url || img2Url))
              ? renderImage({ html: polaroidHtml, width: 600, height: 340 })
              : Promise.resolve(null)

    const tertiaryPromise = isWeek7WF ? week7wfPhoto(2)
      : isWeek3WF ? week3wfPhoto(2)
      : isWeek5WF ? week5wfPhoto(2)
      : isWeek6WF ? week6wfView(2)
      : isWeek8WF ? Promise.resolve(null)
      : isWeek4WF ? renderImage({ html: bakePage(joinCurve(route, w4Line), 600, JOIN_H), width: 600, height: JOIN_H, transparent: true })
      : isWeek9WF
      ? (img2Url ? renderImage({ html: bakePage(chatPhoto(img2Url, wfCrop(img2X, img2Y, img2Scale)), ...PHOTO_DRAW), width: PHOTO_DRAW[0], height: PHOTO_DRAW[1], transparent: true }) : Promise.resolve(null))
      : isWeek2WF
      ? (week2wfDayCount >= 2 ? week2wfPhoto(2) : Promise.resolve(null))
      : isWeek8v2 && week8v2PinHtml
      ? renderImage({ html: week8v2PinHtml, width: 600, height: 435, transparent: true })
      : isWeek7v2 && img4Url
      ? renderImage({ html: week7v2StampHtml, width: 400, height: 500, transparent: true })
      : isWeek2v2 && img2Url
      ? renderImage({ html: week2StripHtml, width: 600, height: 244, transparent: true })
      : isWeek3v2 && (img3Url || img1Url)
      ? renderImage({ html: w3v2BodyHtml, width: 600, height: 340, transparent: true })
      : isWeek3 && (img3Url || img1Url)
      ? renderImage({ html: week3BodyHtml, width: 600, height: 340 })
      : isWeek4v2b && week4v2bStackedHtml
          ? renderImage({ html: week4v2bStackedHtml, width: 600, height: 548, transparent: true })
          : Promise.resolve(null)

    const buttonPromise = isWFAny && week1wfMainBtnHtml && week1wfMainCtaText
      ? renderImage({ html: week1wfMainBtnHtml, width: mainBtnW, height: isLook ? BTN_H : 88, transparent: true })
      : isWeek8v2 && w8v2ButtonHtml
      ? renderImage({ html: w8v2ButtonHtml, width: 600, height: 88, transparent: true })
      : isWeek7v2 && w7v2ButtonHtml
      ? renderImage({ html: w7v2ButtonHtml, width: 600, height: 88, transparent: true })
      : (isWeek2v2 || isWeek6v2 || isWeek4v2b || isWeek9 || isWFAny) && w2v2ButtonHtml
      ? renderImage({ html: w2v2ButtonHtml, width: 600, height: 88, transparent: true })
      : isWeek3v2 && w3v2ButtonHtml
      ? renderImage({ html: w3v2ButtonHtml, width: 600, height: 88, transparent: true })
      : isWeek5 && w5ButtonHtml
      ? renderImage({ html: w5ButtonHtml, width: 600, height: 88, transparent: true })
      : Promise.resolve(null)

    // Intro CTA and card CTA say different things from the main CTA, so each
    // gets its own render rather than sharing buttonPromise's single slot.
    // These are THUNKS, not promises — Week 1 WF bakes 9 images in total now
    // (hero, story, 3 card photos, 3 buttons, main CTA), and firing all 9 at
    // once means the local dev server tries to launch 9 headless Chromium
    // instances at the same moment. On a laptop that starves for CPU and a
    // couple miss the 30s function timeout. Calling these AFTER wave 1
    // resolves keeps peak concurrency at ~4 Puppeteer launches, matching what
    // every other template has always done.
    const introBtnThunk = () => isWeek9WF || isWeek3WF || isWeek5WF ? Promise.resolve(null)      // one button, at the end; Email 3 repeats its one button
      : (isWeek2WF || isWeek6WF || isWeek7WF || isWeek8WF) && week1wfIntroCtaText === week1wfMainCtaText ? buttonPromise     // same words, same picture
      : isWFAny && week1wfIntroBtnHtml
      ? renderImage({ html: week1wfIntroBtnHtml, width: 600, height: isLook ? BTN_H : 88, transparent: true })
      : Promise.resolve(null)
    const cardBtnThunk = () => isRBCards && week1wfCardBtnHtml    // Email 1's card link is text now
      ? renderImage({ html: week1wfCardBtnHtml, width: 480, height: 80, transparent: true })
      : Promise.resolve(null)
    /* Email 2's third, fourth and fifth days, when the copy has them */
    const week2wfMore = (n) => week2wfDayCount >= n ? week2wfPhoto(n) : Promise.resolve(null)
    const card1Thunk = () => isWeek6WF ? week6wfView(3) : isWeek5WF ? week5wfPhoto(3) : isWeek3WF ? week3wfPhoto(3) : isWeek4WF ? week4wfArea(1) : isWeek7WF ? week7wfPhoto(3) : isWeek2WF ? week2wfMore(3)
      : isWFCards && week1wfCard1Html
      ? renderImage({ html: week1wfCard1Html, width: CARD_W, height: CARD_H, transparent: false })
      : isRBCards && rbCardHtmls[0]
      ? renderImage({ html: rbCardHtmls[0], width: 600, height: 320, transparent: false })
      : Promise.resolve(null)
    const card2Thunk = () => isWeek5WF ? week5wfPhoto(4) : isWeek3WF ? week3wfPhoto(4) : isWeek4WF ? week4wfArea(2) : isWeek7WF ? week7wfPhoto(4) : isWeek2WF ? week2wfMore(4)
      : isWFCards && week1wfCard2Html
      ? renderImage({ html: week1wfCard2Html, width: CARD_W, height: CARD_H, transparent: false })
      : isRBCards && rbCardHtmls[1]
      ? renderImage({ html: rbCardHtmls[1], width: 600, height: 320, transparent: false })
      : Promise.resolve(null)
    const card3Thunk = () => isWeek5WF ? week5wfPhoto(5) : isWeek3WF ? week3wfPhoto(5) : isWeek2WF ? week2wfMore(5)
      : isWeek4WF
      ? week4wfArea(3)
      : isWFCards && week1wfCard3Html
      ? renderImage({ html: week1wfCard3Html, width: CARD_W, height: CARD_H, transparent: false })
      : isRBCards && rbCardHtmls[2]
      ? renderImage({ html: rbCardHtmls[2], width: 600, height: 320, transparent: false })
      : Promise.resolve(null)
    // Repeat Booking Emails 2 and 3 only: their fourth and fifth stay photos
    const card4Thunk = () => isWeek5WF ? week5wfPhoto(6) : isWeek3WF ? week3wfPhoto(6) : isRBCards && rbCardHtmls[3]
      ? renderImage({ html: rbCardHtmls[3], width: 600, height: 320, transparent: false })
      : isWFCards && week1wfCard4Html
      ? renderImage({ html: week1wfCard4Html, width: CARD_W, height: CARD_H, transparent: false })
      : Promise.resolve(null)
    const card5Thunk = () => isWeek5WF ? week5wfPhoto(7)
      : isRBCards && rbCardHtmls[4]
      ? renderImage({ html: rbCardHtmls[4], width: 600, height: 320, transparent: false })
      : isWFCards && week1wfCard5Html
      ? renderImage({ html: week1wfCard5Html, width: CARD_W, height: CARD_H, transparent: false })
      : Promise.resolve(null)

    const week1wfBehindHtml = isWeek1WF && behind?.ok && heroImgUrl
      ? bakePage(behindHero({ b: behind, photoUrl: heroImgUrl, eyebrow: generatedCopy?.campaignEyebrow, logoUrl, logoFilter: behind.logoFilter, logoTop, logoSize, clientName, italic: behind.italic, baked: true }), 600, 772, HEADLINE_LINK)
      : null
    const week7wfHeaderHtml = isWeek7WF
      ? bakePage(midweekHero({ a: midweek, photoUrl: heroImgUrl, logoUrl, clientName, accent: clientFooter?.buttonColor || '#1a73e8' }), 600, midweek.H, HEADLINE_LINK)
      : null
    const week7wfIcons = isWeek7WF ? midweekDay(generatedCopy) : []
    const week9wfHeroHtml = isWeek9WF
      ? bakePage(chatHero({ a: chat, photoUrl: img1Url, crop: wfCrop(img1X, img1Y, img1Scale), logoUrl, clientName, headline: chatHeadline(generatedCopy), colours: chatColours(clientFooter, clientFooter?.bgColor), accent: clientFooter?.buttonColor || '#1a73e8' }), ...CHAT_DRAW, HEADLINE_LINK)
      : null
    const heroHtmlToUse = week1wfBehindHtml ? week1wfBehindHtml : isWeek9 ? week9HeroHtml : isWeek8v2 ? week8v2HeroHtml : isWeek7v2 ? week7v2HeroHtml : isTest ? testHeroHtml : isWeek5 ? week5HeroHtml : isWeek6v2 ? week6HeroHtml : isWeek4v2b ? week4v2bHeroHtml : heroHtml

    ;(async () => {
      try {
        // wave 1 — unchanged from every other template: hero, story/stamp/pin, main CTA
        const [heroRes, secRes, terRes, btnRes] = await Promise.all([
          isWeek8WF ? renderImage({ html: week8wfArcadeHtml, width: 600, height: arcade.H, transparent: false, jpeg: true })
            : isWeek6WF ? renderImage({ html: week6wfHeaderHtml, width: 600, height: hanger.H, transparent: false, jpeg: true })
            : isWeek5WF ? renderImage({ html: week5wfHeaderHtml, width: 600, height: story.H, transparent: false, jpeg: true })
            : isWeek3WF ? renderImage({ html: week3wfHeaderHtml, width: 600, height: quote.H, transparent: false, jpeg: true })
            : isWeek4WF ? renderImage({ html: week4wfHeaderHtml, width: 600, height: route.H, transparent: false, jpeg: true })
            : isWeek7WF ? renderImage({ html: week7wfHeaderHtml, width: 600, height: midweek.H, transparent: midweek.mode === 'under', jpeg: midweek.mode !== 'under' })
            : isWeek9WF ? renderImage({ html: week9wfHeroHtml, width: CHAT_DRAW[0], height: CHAT_DRAW[1], transparent: true }) : renderImage({ html: heroHtmlToUse, width: 600, height: heroHeight, transparent: isWeek7v2 || isWeek3v2 || isWeek5 || isWeek6v2 || isWeek4v2b || isWeek3WF || isWeek4WF || isWeek5WF || isWeek6WF || isWeek7WF || isWeek8WF || isRB1 || isRB3 }),
          secondaryPromise,
          tertiaryPromise,
          buttonPromise,
        ])

        // wave 2 — Week 1 WF only, and only started once wave 1 has finished
        const [introBtnRes, cardBtnRes, card1Res, card2Res, card3Res, heroMobileRes, iconRes, closingRes, card4Res, card5Res, btnMobileRes] = isWFAny
          ? await Promise.all([introBtnThunk(), cardBtnThunk(), card1Thunk(), card2Thunk(), card3Thunk(),
              isWeek5WF ? week5wfPhoto(8)      /* Email 5 keeps the photo of the stay here */
                : isWeek8WF ? renderImage({ html: week8wfArcadePhoneHtml, width: 600, height: arcadePhone.H, transparent: false, jpeg: true })      /* Email 8's phone header */
                : Promise.resolve(null),
              isWeek8WF ? Promise.resolve([])
                : isWeek6WF
                ? Promise.all(points(generatedCopy).map((_, i) => renderImage({ html: bakePage(fob(i + 1), ...FOB), width: FOB[0], height: FOB[1], transparent: true })))
                : isWeek5WF
                ? Promise.all(stayThings(generatedCopy, clientName).map(d => dayIcon(d.icon, stayColours(clientFooter?.buttonColor || '#1a73e8', clientFooter?.bgColor || '#ffffff')))
                  .map(html => renderImage({ html: bakePage(html, DAY_ICON, DAY_ICON), width: DAY_ICON, height: DAY_ICON, transparent: true })))
                : isWeek3WF
                ? Promise.all([bakePage(smallMark(midTone(clientFooter?.buttonColor || '#1a73e8')), ...SMALL_MARK), ...stillTalk(generatedCopy, clientName).map(d => bakePage(dayIcon(d.icon, dayColours(clientFooter, clientFooter?.bgColor)), DAY_ICON, DAY_ICON))]
                  .map((html, i) => renderImage({ html, width: i ? DAY_ICON : SMALL_MARK[0], height: i ? DAY_ICON : SMALL_MARK[1], transparent: true })))
                : isWeek4WF
                ? Promise.all([renderImage({ html: bakePage(ringMark(w4Line, w4Page), RING, RING), width: RING, height: RING, transparent: true })])
                : week7wfIcons.length
                ? Promise.all(week7wfIcons.map(d => renderImage({ html: bakePage(dayIcon(d.icon, dayColours(clientFooter, clientFooter?.bgColor)), DAY_ICON, DAY_ICON), width: DAY_ICON, height: DAY_ICON, transparent: true })))
                : week6wfIconKeys.length
                ? Promise.all(week6wfIconKeys.map(key => renderImage({ html: week6wfIconHtml(key, clientFooter?.secondaryColor || clientFooter?.buttonColor || '#1a73e8'), width: 32, height: 32, transparent: true })))
                : Promise.resolve(null),
              isWeek5WF ? (week5wfParts.last ? renderImage({ html: bakePage(lastScene({ l: lastFit, url: lastUrl, crop: wfCrop(img9X, img9Y, img9Scale) }), 600, lastFit.H, HEADLINE_LINK), width: 600, height: lastFit.H, transparent: false, jpeg: true }) : Promise.resolve(null))
                : isWeek4WF ? renderImage({ html: bakePage(backCurve({ endX: w4EndX, line: w4Line, page: w4Page, photo: !!img4Url }), 600, BACK_H), width: 600, height: BACK_H, transparent: true })
                : isWeek7WF ? renderImage({ html: bakePage(calmLine(clientFooter?.buttonColor || '#1a73e8'), 600, CALM_H), width: 600, height: CALM_H, transparent: true })
                : isWeek2WF && week2wfDayCount < 5 ? week2wfPhoto(week2wfDayCount + 1) : Promise.resolve(null),
              card4Thunk(), card5Thunk(),
              Promise.resolve(null)])
          : [null, null, null, null, null, null, null, null, null, null, null]

        console.log('[WeekGen] both waves resolved:', { tplId: tpl?.id, heroRes, secRes, terRes, btnRes })
        const urls = {
          hero: heroRes?.url || null, sec: secRes?.url || null, ter: terRes?.url || null, btn: btnRes?.url || null,
          introBtn: introBtnRes?.url || null, cardBtn: cardBtnRes?.url || null,
          card1: card1Res?.url || null, card2: card2Res?.url || null, card3: card3Res?.url || null,
          card4: card4Res?.url || null, card5: card5Res?.url || null,
          heroMobile: heroMobileRes?.url || null,
          btnMobile: btnMobileRes?.url || null,
          closing: closingRes?.url || null,
          icons: Array.isArray(iconRes) ? iconRes.map(r => r?.url || null) : null,
        }
        /* Emails 1 to 7 and 9: says which design these pictures belong to, and the words
           baked into them, so a later edit to those words can be pointed out. */
        if (isLook) {
          urls.newLook = true; urls.words = LOOK_WORDS[tpl.id](generatedCopy)
          if (logoUrl && logoDims?.w && logoDims?.h) {
            /* Email 8's footer is the darkest brand colour: its logo is drawn for that, white when it would be lost */
            const darkFoot = DARK_FOOT_TPLS.includes(tpl?.id)
            const footColour = darkFoot ? footLogoColour(footerLogoColor, logoLook, darkColour(clientFooter)) : footerLogoColor
            const w = Math.min(1100, Math.round(FOOT_LOGO_H * logoDims.w / logoDims.h)), recolour = footColour === 'white' ? LOGO_FILTERS.white : footColour === 'black' ? LOGO_FILTERS.black : 'none'
            const res = await renderImage({ html: footLogoHtml(logoUrl, recolour, darkFoot ? darkColour(clientFooter) : clientFooter?.bgColor || '#ffffff', w), width: w + FOOT_LOGO_PAD * 2, height: FOOT_LOGO_H + FOOT_LOGO_PAD * 2, transparent: true }).catch(() => null)
            if (res?.url) urls.footLogo = { key: footLogoKey, url: res.url }
          }
          /* the header's button sits under the photo; the same words as the main button share its picture */
          if (isWeek1WF && week1wfBehindHtml && week1wfHeroCta) {
            urls.heroBtn = week1wfHeroCta === week1wfMainCtaText ? urls.btn
              : (await renderImage({ html: bakePage(squareButton(week1wfHeroCta, { fill: w2v2AccentColor, color: wfButtonText(w2v2AccentColor), caps: week1wfCaps }), BTN_W, BTN_H), width: BTN_W, height: BTN_H, transparent: true }))?.url || null
          }
        }
        /* Generate runs on the live view, so baseHtml still carries the filters
           to bake. The PNG is drawn at the logo's own shape, 240px tall at
           most, and the email keeps its displayed size. */
        if (welcomeFlow) {
          const logos = await Promise.all(filteredLogos(baseHtml).map(async ({ color, src, key }) => {
            const size = await new Promise(resolve => {
              const img = new Image()
              img.onload  = () => resolve(img.naturalWidth && img.naturalHeight ? { w: img.naturalWidth, h: img.naturalHeight } : null)
              img.onerror = () => resolve(null)
              img.src = src
            })
            if (!size) return null
            const h = Math.min(240, size.h)
            const w = Math.max(1, Math.round(size.w * h / size.h))
            const res = await renderImage({
              html: `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>*{margin:0;padding:0}html,body{background:transparent}</style></head><body><img src="${src}" style="display:block;width:${w}px;height:${h}px;filter:${LOGO_FILTERS[color]}"/></body></html>`,
              width: w, height: h, transparent: true,
            }).catch(() => null)  // a logo that will not bake keeps its filter; the rest still bakes
            return res?.url ? [key, res.url] : null
          }))
          urls.logos = Object.fromEntries(logos.filter(Boolean))
        }
        console.log('[WeekGen] Calling setWeekGenUrls with:', urls)
        setWeekGenUrls(prev => {
          const next = { ...prev, [tpl?.id]: urls }
          console.log('[WeekGen] weekGenUrls updated to:', next)
          return next
        })
      } catch (err) {
        console.error('[WeekGen] Error:', err)
        setWeekGenError(err.message)
      } finally {
        setWeekGenLoading(false)
      }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekGenTrigger, renderImage])

  const handleAiRecommend = async () => {
    setAiLoading(true)
    setAiError(null)
    setAiApplied(false)
    try {
      const result = await recommendTemplate({ copy: generatedCopy })
      console.log('[Auto-style] result:', result)
      setTemplateStyle({
        headerStyle: result.headerStyle,
        imageStyle:  result.imageStyle,
        aiReasoning: result.reasoning,
        boldedCopy:  result.boldedCopy,
      })
      setAiApplied(true)
      setTimeout(() => setAiApplied(false), 3000)
    } catch (err) {
      setAiError(err.message)
    } finally {
      setAiLoading(false)
    }
  }

  const accent = dark ? '#f59e0b' : '#3b82f6'

  const HEADER_STYLES = [
    { id: 1, label: '🏔 Mountain',     color: '#2c4a6e' },
    { id: 2, label: '🌲 Forest',       color: '#2d5a27' },
    { id: 3, label: '🌊 Ocean/Water',  color: '#3d2314' },
    { id: 4, label: '🏜 Desert',       color: '#b5622a' },
  ]

  const IMAGE_STYLES = [
    { id: 1, label: '▦ Grid 2×2'  },
    { id: 2, label: '📸 Polaroids' },
    { id: 3, label: '🌀 Overlap'   },
    { id: 4, label: '⭕ Circle'    },
  ]

  if (!previewHtml && !isHcti) {
    return <p style={{ fontSize: 13, color: dark ? 'rgba(255,255,255,0.3)' : '#9ca3af', padding: '16px 0' }}>No copy generated yet. Go back and generate copy first.</p>
  }

  const isHeroHeader = visibleTemplates[active]?.label === 'Hero Header'

  return (
    <div className={isEditable ? `tp-layout${editorOpen ? '' : ' tp-layout-closed'}` : 'tp-layout tp-layout-solo'}>
      {/* ── Editor: its own sticky column left of the preview (it used to float over the page) ── */}
      {isEditable && (
        <>
        {/* Collapsed: small floating toggle button */}
        {!editorOpen && (
          <button onClick={() => setEditorOpen(true)} title="Adjust design" aria-label="Show adjust design" className="tp-editor" style={{
            width: 40, height: 40, borderRadius: 8, border: '1px solid var(--hgm-border-strong)',
            background: dark ? '#1e1e1e' : '#fff',
            boxShadow: dark ? '0 4px 16px rgba(0,0,0,0.5)' : '0 4px 16px rgba(0,0,0,0.12)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--hgm-brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
          </button>
        )}

        {/* Expanded panel */}
        {editorOpen && (
        <div className="tp-editor" style={{
          /* Its top sits 280px down, so it gets the height left below that (plus a
             20px margin): a taller cap pushed the last sections off the screen,
             out of reach of the panel's own scroll (Repeat Booking 2 and 3). */
          maxHeight: 'calc(100vh - 105px)',
          overflowY: 'auto',
          overflowX: 'hidden',
          background: dark ? '#1e1e1e' : '#ffffff',
          border: `1px solid ${dark ? 'rgba(255,255,255,0.07)' : '#e8eaed'}`,
          borderRadius: 12,
          boxShadow: 'var(--hgm-shadow-xs)',
          fontFamily: "'Inter', system-ui, sans-serif",
        }}>
          {/* Panel header */}
          <div style={{
            padding: '12px 16px 10px',
            borderBottom: `1px solid ${dark ? 'rgba(255,255,255,0.07)' : '#f0f1f3'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--hgm-brand)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
              </svg>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--hgm-text)' }}>
                Adjust design
              </span>
            </div>
            {/* Collapse button */}
            <button onClick={() => setEditorOpen(false)} title="Hide panel" style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 2,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: dark ? 'rgba(255,255,255,0.3)' : '#9ca3af',
              borderRadius: 4,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
          </div>

          <div style={{ padding: '10px 16px 16px', display: 'flex', flexDirection: 'column', gap: 0 }}>

          {/* A mixed email's parts sit here, beside the email, so a Shuffle or a
              part changed by hand shows in the preview straight away. */}
          {isMix && designMix && <MixParts ids={designMix} onChange={showMix} disabled={weekGenLoading} side />}

          {/* Section builder */}
          {[
            {
              icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                </svg>
              ),
              key: 'image', label: 'Image', color: '#2563eb', bg: dark ? 'rgba(37,99,235,0.15)' : '#eff6ff',
              controls: [
                { name: 'Left', min: -200, max: 200, step: 4, val: heroX,     set: setHeroX,     unit: 'px' },
                { name: 'Top', ...(() => {
                  /* Emails 3 to 8 move the photo by pixels, so the slider reaches as far as the photo hangs past
                     its frame (Ananya, 18 Dec 2026: a tall drone photo stopped at -200). Never less than before. */
                  const lay = chatBefore ? null : ({ 33: quote, 34: route, 35: story, 36: hanger, 37: midweek, 38: arcade })[tpl?.id]
                  const frame = tpl?.id === 37 ? lay?.photoH : tpl?.id === 38 ? 540 : lay?.H
                  const tall = lay?.photo ? lay.photo.height + (lay.photo.grow ? lay.photo.grow.to - lay.photo.grow.band : 0) : 0
                  const r = Math.max(200, Math.ceil(Math.max(0, tall - (frame || tall)) / 4) * 4)
                  return { min: -r, max: r }
                })(), step: 4, val: heroY,     set: setHeroY,     unit: 'px' },
                { name: 'Zoom',  min: design ? 0.5 : 1, max: 2.5, step: 0.05, val: heroScale, set: setHeroScale, unit: 'x', toDisplay: v => v.toFixed(2) },
              ]
            },
            {
              icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>
                </svg>
              ),
              key: 'headline', label: 'Headline', color: '#059669', bg: dark ? 'rgba(5,150,105,0.15)' : '#ecfdf5',
              controls: (tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36 || tpl?.id === 38 || tpl?.id === 34 || tpl?.id === 37 || tpl?.id === 39) ? [
                { name: 'Size', min: 26, max: 56, step: 1, val: textSize, set: setTextSize, toDisplay: v => `${Math.round(v / 44 * 100)}%` },
                ...([32, 34, 35, 36, 37, 38, 39].includes(tpl?.id) ? [{ name: 'Lift', min: -300, max: 360, step: 2, val: headMove, set: setHeadMove, toDisplay: v => v === 0 ? 'Auto' : v > 0 ? `${v} lower` : `${-v} higher` }] : []),
                ...(tpl?.id === 33 ? [{ name: 'Words', min: -300, max: 400, step: 2, val: textTop, set: setTextTop, toDisplay: v => v === 34 ? 'Auto' : v > 34 ? `${v - 34} lower` : `${34 - v} higher` }] : []),
                ...(tpl?.id === 35 ? [{ name: 'Sun', min: -300, max: 300, step: 2, val: textTop, set: setTextTop, toDisplay: v => v === 34 ? 'Auto' : v > 34 ? `${v - 34} lower` : `${34 - v} higher` }] : []),
              ] : behind?.ok ? [
                /* Set into the photo, both start from the automatic place: the size as a
                   share of it, the spacing as pixels up or down from it. */
                { name: 'Size', min: 26, max: 56,  step: 1, val: textSize, set: setTextSize, toDisplay: v => `${Math.round(v / 44 * 100)}%` },
                { name: 'Top',  min: -200, max: 300, step: 2, val: textTop,  set: setTextTop,  toDisplay: v => v === 34 ? 'Auto' : v > 34 ? `${v - 34} lower` : `${34 - v} higher` },
              ] : [
                { name: 'Size',  min: 18, max: design ? 84 : 56,  step: 1, val: textSize, set: setTextSize, unit: 'px' },
                /* Email 3 WF places its headline 210px below the logo plus this value,
                   so its range reaches below zero: at -200 the headline sits just
                   under the logo. Every other template keeps 10-500. */
                { name: 'Top',   min: (tpl?.id === 33 || tpl?.id === 43) ? -200 : 10, max: 500, step: 4, val: textTop,  set: setTextTop,  unit: 'px' },
                { name: 'Left',  min: 0,  max: 580, step: 4, val: textLeft, set: setTextLeft, unit: 'px' },
              ].filter(c => !design || c.name === 'Size')
                /* A design has its own place for the headline, so this counts from there. */
                .concat(design ? [{ name: 'Move', min: design.move[0], max: design.move[1], step: 2, val: headMove, set: setHeadMove, toDisplay: v => (v === 0 ? 'Auto' : v > 0 ? `${v} lower` : `${-v} higher`) }] : [])
            },
            /* Email 7's week strip and Email 8's calendar and photos, each with its own controls (Pooja, 18 Dec 2026) */
            ...(tpl?.id === 37 ? [{
              icon: (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="3" y="9" width="18" height="7" rx="3.5"/></svg>),
              key: 'week', label: 'Week strip', color: '#B4714A', bg: dark ? 'rgba(180,113,74,0.15)' : '#fdf5f0',
              controls: [{ name: 'Line', min: -300, max: 300, step: 2, val: textTop, set: setTextTop, toDisplay: v => v === 34 ? 'Auto' : v > 34 ? `${v - 34} lower` : `${34 - v} higher` }],
            }] : []),
            ...(tpl?.id === 38 ? [{
              icon: (<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="3" y="5" width="12" height="14" rx="1"/><rect x="13" y="9" width="8" height="10" rx="1"/></svg>),
              key: 'snaps', label: 'Calendar and photos', color: '#B4914E', bg: dark ? 'rgba(180,145,78,0.15)' : '#fbf6ec',
              controls: [{ name: 'Move', min: -300, max: 300, step: 2, val: textTop, set: setTextTop, toDisplay: v => v === 34 ? 'Auto' : v > 34 ? `${v - 34} lower` : `${34 - v} higher` }],
            }] : []),
            /* Email 4's line: the point it leaves from on the header photo, and the point it
               stops at in the last one. Both are put on whatever the photos show. */
            ...(tpl?.id === 34 ? [{
              icon: (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-7H9a3 3 0 0 1 0-7h7"/>
                </svg>
              ),
              key: 'route', label: 'Route line', color: '#B4714A', bg: dark ? 'rgba(180,113,74,0.15)' : '#fdf5f0',
              controls: [
                { name: 'StartX', min: 24, max: 576, step: 4, val: textLeft, set: setTextLeft, toDisplay: v => `${Math.round(v / 6)}%` },
                { name: 'StartY', min: 240, max: 752, step: 4, val: textTop, set: setTextTop, toDisplay: v => `${Math.round(v / 7.77)}%` },
                ...(selectedImages?.[4] ? [
                  { name: 'EndX', min: 72 - END.x, max: 576 - END.x, step: 4, val: img5X, set: setImg5X, toDisplay: v => `${Math.round((v + END.x) / 6)}%` },
                  { name: 'EndY', min: -END.y, max: 740 - END.y, step: 4, val: img5Y, set: setImg5Y, toDisplay: v => `${Math.round((v + END.y) / 8)}%` },
                ] : []),
              ],
            }] : []),
          ].filter(s => !(tpl?.id === 39 && s.key === 'image')).map((section, si) => (
            <div key={section.label} style={{ marginBottom: 4 }}>
              {/* Section pill — clickable accordion toggle */}
              <div onClick={() => setEditorSection(s => s === section.key ? null : section.key)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: editorSection === section.key ? 'var(--hgm-brand-50)' : 'var(--hgm-surface)',
                  color: editorSection === section.key ? 'var(--hgm-brand)' : 'var(--hgm-text-2)',
                  borderRadius: 8, padding: '8px 10px',
                  fontSize: 13, fontWeight: 600, marginBottom: editorSection === section.key ? 10 : 0,
                  marginTop: si === 0 ? 0 : 4,
                  cursor: 'pointer', userSelect: 'none',
                  border: `1px solid ${editorSection === section.key ? '#B2DDFF' : 'var(--hgm-border)'}`,
                  transition: 'all 0.15s',
                }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{section.icon} {section.label}</span>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                  style={{ transform: editorSection === section.key ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </div>
              {editorSection === section.key && <div className="ed-body">
                {section.key === 'headline' && tpl?.id === 31 && (
                  <EdSwitch label="Set into the photo" on={headlineBehind}
                    hint={!headlineBehind ? 'Off uses the older header' : photoBusy ? 'AI is reading the photo…' : !behind?.ok ? 'Add a header photo to use this'
                      : behind.how === 'sky' ? 'Sits behind the hills, trees or roof' : behind.how === 'depth' ? 'Sits behind what is in front in the photo' : 'Nothing in this photo can stand in front, so it sits clear on top'}
                    /* The sliders mean different things each way, so each starts fresh */
                    onChange={v => { setHeadlineBehind(v); setTextSize(44); setTextTop(34) }} />
                )}
                {section.key === 'headline' && tpl?.id === 35 && (
                  <EdChoice label="Line of light" value={LIGHTS[textLeft] || 'auto'} onChange={v => { setTextLeft({ auto: 52, ring: 1, voice: 2 }[v]); setTextTop(34) }}
                    options={[{ key: 'auto', label: 'Auto' }, { key: 'ring', label: 'Sun ring' }, { key: 'voice', label: 'Voice line' }]} />
                )}
                {section.controls.map(ctrl => <EdSlider key={ctrl.name} ctrl={ctrl} {...edMeta(section.key, ctrl.name)} />)}
                {section.key === 'snaps' && (() => {
                  const shown = captionsOf(snapCaptions ? { snapshotCaptions: snapCaptions } : generatedCopy)
                  const put = (i, v) => { const next = [shown[0] || '', shown[1] || '']; next[i] = v.replace(/[,;\n]+/g, ' '); setSnapCaptions(next.join(', ')) }
                  return (
                    <div className="ed-ctrl">
                      <div className="ed-ctrl-top"><span className="ed-ctrl-label">Photo captions</span></div>
                      {[0, 1].map(i => (
                        <input key={i} type="text" value={shown[i] || ''} placeholder={`Caption ${i + 1}`} aria-label={`Caption ${i + 1}`} maxLength={40}
                          onChange={e => put(i, e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', margin: '6px 0 0', padding: '8px 10px', fontSize: 13, border: '1px solid var(--hgm-border)', borderRadius: 8, background: 'var(--hgm-surface)', color: 'var(--hgm-text-1)' }} />
                      ))}
                      <button type="button" onClick={() => writeSnapCaptions(true)} disabled={!selectedImages?.[1]?.url || !selectedImages?.[2]?.url}
                        style={{ marginTop: 8, padding: '8px 12px', minHeight: 36, fontSize: 13, fontWeight: 600, borderRadius: 8, border: '1px solid var(--hgm-border)', background: 'var(--hgm-surface)', color: 'var(--hgm-brand)', cursor: 'pointer' }}>
                        Write captions with AI
                      </button>
                      <div className="ed-ctrl-hint">Written from the two photos. Edit them here, or leave them as the AI wrote them.</div>
                    </div>
                  )
                })()}
              </div>}
            </div>
          ))}

          {/* Logo, then the footer logo as its own section */}
          <EdSection title="Logo" open={editorSection === 'logo'} onToggle={() => setEditorSection(sec => sec === 'logo' ? null : 'logo')}
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/></svg>}>
            {[
              { name: 'Size',  min: 20, max: 160, step: 2, val: logoSize,  set: setLogoSize,  unit: 'px' },
              { name: 'Top',   min: 0,  max: design ? 160 : (tpl?.id >= 31 && tpl?.id <= 39) ? 360 : 60,  step: 2, val: logoTop,   set: setLogoTop,   unit: 'px' },
              ...(!design && tpl?.id !== 18 && tpl?.id !== 19 ? [{ name: 'Right', min: 0, max: 580, step: 4, val: logoRight, set: setLogoRight, unit: 'px' }] : []),
            ].map(ctrl => <EdSlider key={ctrl.name} ctrl={ctrl} {...edMeta('logo', ctrl.name)} />)}
            <EdChoice label="Colour" value={logoColor} onChange={setLogoColor} options={TINTS} />
          </EdSection>

          <EdSection title="Footer logo" open={editorSection === 'footer'} onToggle={() => setEditorSection(sec => sec === 'footer' ? null : 'footer')}
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18"/></svg>}>
            <EdSlider ctrl={{ min: 16, max: 100, step: 2, val: footerLogoSize, set: setFooterLogoSize, unit: 'px' }} label="Size" start={IconMinus} end={IconPlus} />
            <EdChoice label="Colour" value={footerLogoColor} onChange={setFooterLogoColor} options={design ? [...TINTS, { key: 'brand', label: 'Brand', swatch: clientFooter?.buttonColor || '#8b6e5a' }] : TINTS} />
            <EdSwitch label="White box behind the logo" hint="For logos that disappear on the footer colour" on={!!footerLogoBox} onChange={setFooterLogoBox} />
          </EdSection>

          {/* Sub-image adjusters — shown for templates that have sub-images. A welcome
              flow email lists exactly the photos it has, named as the image picker
              names them, from the same list; the weekly templates keep theirs. */}
          {(design || [10, 11, 13, 16, 17, 18, 24, 25, 31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43].includes(tpl?.id)) && ((design || (tpl?.id >= 31 && tpl?.id <= 43))
            ? (design ? design.slots.map((sl, index) => ({ ...sl, index })) : tpl.id >= 41 ? rbImageSlots(tpl.id - 40, generatedCopy) : wfImageSlots(tpl.id - 30, generatedCopy, selectedImages)).filter(sl => sl.index > 0 && sl.index < 10).map(sl => {      // 9 is Welcome Email 5's last photo
                const [color, darkBg, lightBg] = ({
                  1: ['#7c3aed', 'rgba(124,58,237,0.15)', '#f5f3ff'], 2: ['#db2777', 'rgba(219,39,119,0.15)', '#fdf2f8'],
                  3: ['#ea580c', 'rgba(234,88,12,0.15)', '#fff7ed'],  4: ['#0891b2', 'rgba(8,145,178,0.15)', '#ecfeff'],
                  5: ['#16a34a', 'rgba(22,163,74,0.15)', '#f0fdf4'],  6: ['#ca8a04', 'rgba(202,138,4,0.15)', '#fefce8'],
                  7: ['#4f46e5', 'rgba(79,70,229,0.15)', '#eef2ff'],  8: ['#0d9488', 'rgba(13,148,136,0.15)', '#f0fdfa'],
                  9: ['#b45309', 'rgba(180,83,9,0.15)', '#fffbeb'],
                })[sl.index]
                const [x, setX, y, setY, sc, setSc] = ({
                  1: [img1X, setImg1X, img1Y, setImg1Y, img1Scale, setImg1Scale],
                  2: [img2X, setImg2X, img2Y, setImg2Y, img2Scale, setImg2Scale],
                  3: [img3X, setImg3X, img3Y, setImg3Y, img3Scale, setImg3Scale],
                  4: [img4X, setImg4X, img4Y, setImg4Y, img4Scale, setImg4Scale],
                  5: [img5X, setImg5X, img5Y, setImg5Y, img5Scale, setImg5Scale],
                  6: [img6X, setImg6X, img6Y, setImg6Y, img6Scale, setImg6Scale],
                  7: [img7X, setImg7X, img7Y, setImg7Y, img7Scale, setImg7Scale],
                  8: [img8X, setImg8X, img8Y, setImg8Y, img8Scale, setImg8Scale],
                  9: [img9X, setImg9X, img9Y, setImg9Y, img9Scale, setImg9Scale],
                })[sl.index]
                return { key: `sub${sl.index}`, label: sl.label, color, bg: dark ? darkBg : lightBg, controls: [
                  { name: 'Left', min: -200, max: 200, step: 4, val: x,  set: setX,  unit: 'px' },
                  { name: 'Top',  min: -200, max: 200, step: 4, val: y,  set: setY,  unit: 'px' },
                  /* below 1 shows more of the photo, down to all of it (Pooja, 18 December 2026) */
                  { name: 'Zoom', min: 0.5, max: 2.5, step: 0.05, val: sc, set: setSc, unit: 'x', toDisplay: v => v.toFixed(2) },
                ] }
              })
            : [
            { key: 'sub1', label: 'Sub image 1', color: '#7c3aed', bg: dark ? 'rgba(124,58,237,0.15)' : '#f5f3ff',
              controls: [
                { name: 'Left', min: -200, max: 200, step: 4, val: img1X,     set: setImg1X,     unit: 'px' },
                { name: 'Top', min: -200, max: 200, step: 4, val: img1Y,     set: setImg1Y,     unit: 'px' },
                { name: 'Zoom',  min: 1,    max: 2.5, step: 0.05, val: img1Scale, set: setImg1Scale, unit: 'x', toDisplay: v => v.toFixed(2) },
              ]
            },
            { key: 'sub2', label: 'Sub image 2', color: '#db2777', bg: dark ? 'rgba(219,39,119,0.15)' : '#fdf2f8',
              controls: [
                { name: 'Left', min: -200, max: 200, step: 4, val: img2X,     set: setImg2X,     unit: 'px' },
                { name: 'Top', min: -200, max: 200, step: 4, val: img2Y,     set: setImg2Y,     unit: 'px' },
                { name: 'Zoom',  min: 1,    max: 2.5, step: 0.05, val: img2Scale, set: setImg2Scale, unit: 'x', toDisplay: v => v.toFixed(2) },
              ]
            },
            ...(tpl?.id !== 19 ? [{ key: 'sub3', label: 'Sub image 3', color: '#ea580c', bg: dark ? 'rgba(234,88,12,0.15)' : '#fff7ed',
              controls: [
                { name: 'Left', min: -200, max: 200, step: 4, val: img3X,     set: setImg3X,     unit: 'px' },
                { name: 'Top', min: -200, max: 200, step: 4, val: img3Y,     set: setImg3Y,     unit: 'px' },
                { name: 'Zoom',  min: 1,    max: 2.5, step: 0.05, val: img3Scale, set: setImg3Scale, unit: 'x', toDisplay: v => v.toFixed(2) },
              ]
            }] : []),
            ...([13, 23, 24, 25, 37].includes(tpl?.id) ? [{ key: 'sub4', label: 'Sub image 4', color: '#0891b2', bg: dark ? 'rgba(8,145,178,0.15)' : '#ecfeff',
              controls: [
                { name: 'Left', min: -200, max: 200, step: 4, val: img4X,     set: setImg4X,     unit: 'px' },
                { name: 'Top', min: -200, max: 200, step: 4, val: img4Y,     set: setImg4Y,     unit: 'px' },
                { name: 'Zoom',  min: 1,    max: 2.5, step: 0.05, val: img4Scale, set: setImg4Scale, unit: 'x', toDisplay: v => v.toFixed(2) },
              ]
            }] : []),
          ]
          ).map(section => (
            <div key={section.key} style={{ marginBottom: 4 }}>
              <div onClick={() => setEditorSection(s => s === section.key ? null : section.key)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: editorSection === section.key ? 'var(--hgm-brand-50)' : 'var(--hgm-surface)',
                  color: editorSection === section.key ? 'var(--hgm-brand)' : 'var(--hgm-text-2)',
                  borderRadius: 8, padding: '8px 10px',
                  fontSize: 13, fontWeight: 600, marginBottom: editorSection === section.key ? 10 : 0,
                  marginTop: 4,
                  cursor: 'pointer', userSelect: 'none',
                  border: `1px solid ${editorSection === section.key ? '#B2DDFF' : 'var(--hgm-border)'}`,
                  transition: 'all 0.15s',
                }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
                  </svg>
                  {section.label}
                </span>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                  style={{ transform: editorSection === section.key ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </div>
              {editorSection === section.key && <div className="ed-body">{section.controls.map(ctrl => <EdSlider key={ctrl.name} ctrl={ctrl} {...edMeta(section.key, ctrl.name)} />)}</div>}
            </div>
          ))}

          {/* Divider + Reset */}
          <div style={{ height: 1, background: dark ? 'rgba(255,255,255,0.07)' : '#f0f1f3', margin: '12px 0 8px' }} />
          <button onClick={() => {
            setHeadlineBehind(true)
            setHeroScale(1); setHeroX(0); setHeroY(0); setFooterLogoColor('original'); setFooterLogoSize(56); setFooterLogoBox(false)
            setImg8Scale(1); setImg8X(0); setImg8Y(0); setImg9Scale(1); setImg9X(0); setImg9Y(0)
            setImg1Scale(1); setImg1X(0); setImg1Y(0); setImg2Scale(1); setImg2X(0); setImg2Y(0); setImg3Scale(1); setImg3X(0); setImg3Y(0); setImg4Scale(1); setImg4X(0); setImg4Y(0); setImg5Scale(1); setImg5X(0); setImg5Y(0)
            if (design) {
              startDesign(design); setHeadMove(0)
              setImg6Scale(1); setImg6X(0); setImg6Y(0); setImg7Scale(1); setImg7X(0); setImg7Y(0); setImg8Scale(1); setImg8X(0); setImg8Y(0)
            }
            if (tpl?.id === 10 || tpl?.id === 17) { setTextSize(38); setTextTop(32);  setTextLeft(24);  setLogoColor('original'); setLogoTop(32); setLogoRight(200); setLogoSize(40) }
            if (tpl?.id === 11) { setTextSize(40); setTextTop(14);  setTextLeft(52);  setLogoColor('white');    setLogoTop(40); setLogoRight(36);  setLogoSize(44) }
            if (tpl?.id === 13) { setTextSize(52); setTextTop(32);  setTextLeft(36);  setLogoColor('white');    setLogoTop(28); setLogoRight(36);  setLogoSize(40) }
            if (tpl?.id === 16) { setTextSize(40); setTextTop(14);  setTextLeft(52);  setLogoColor('white');    setLogoTop(40); setLogoRight(36);  setLogoSize(44) }
            if (tpl?.id === 18 || tpl?.id === 19) { setTextSize(38); setTextTop(32);  setTextLeft(24);  setLogoColor('original'); setLogoTop(12); setLogoRight(24);  setLogoSize(40) }
            if (tpl?.id === 24) { setTextSize(54); setTextTop(60);  setTextLeft(24);  setLogoColor('original'); setLogoTop(48); setLogoRight(200); setLogoSize(40) }
            if (tpl?.id === 23) { setTextSize(68); setTextTop(80);  setTextLeft(64);  setLogoColor('white');    setLogoTop(28); setLogoRight(28);  setLogoSize(44) }
            if (tpl?.id === 31 || tpl?.id === 32 || tpl?.id === 33 || tpl?.id === 35 || tpl?.id === 36) { setTextSize(44); setTextTop(34);  setTextLeft(52);  setLogoColor('original'); setLogoTop(64); setLogoRight(200); setLogoSize(44) }
            if (tpl?.id === 32) { setTextSize(35); setLogoSize(66) }
            if (tpl?.id === 39) { setTextSize(44); setLogoColor('original'); setLogoTop(50); setLogoSize(54) }
            if (tpl?.id === 37) { setTextSize(44); setTextTop(34); setLogoColor('original'); setLogoTop(30); setLogoSize(60) }
            if (tpl?.id === 33) { setTextSize(44); setTextTop(34); setLogoColor('original'); setLogoTop(26); setLogoSize(52) }
            if (tpl?.id === 35) { setTextSize(44); setLogoColor('original'); setLogoTop(30); setLogoSize(48) }
            if (tpl?.id === 36) { setTextSize(44); setLogoColor('original'); setLogoSize(46) }
    if (tpl?.id === 38) { setTextSize(44); setLogoColor('original'); setLogoTop(30); setLogoSize(44) }
            if (tpl?.id === 34) { setTextSize(44); setTextLeft(START.x); setTextTop(START.y); setLogoColor('original'); setLogoTop(28); setLogoSize(56) }
          }} style={{
            width: '100%', padding: '7px 0', borderRadius: 8, fontSize: 11, fontWeight: 600,
            cursor: 'pointer',
            border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : '#e5e7eb'}`,
            background: dark ? 'rgba(255,255,255,0.04)' : '#f9fafb',
            color: dark ? '#9ca3af' : '#6b7280',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            transition: 'all 0.15s',
          }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.02"/>
            </svg>
            Reset all
          </button>

          </div>
        </div>
        )}
        </>
      )}

      <div className="tp-main">

      {/* Layout switcher — hidden when there is nothing to switch between, and for an
          AI email, which shows the one design made for it (Pooja, 18 December 2026) */}
      {visibleTemplates.length > 1 && !designIds && (
        [['Design', 'Automatic designs', t => t.design], ['Layout', 'Email layout', t => !t.design]]
          .map(([title, name, inRow]) => visibleTemplates.some(inRow) && (
        <div className="tp-toolbar" key={title}>
          <span className="tp-toolbar-label" style={designIds ? { width: 48 } : undefined}>{title}</span>
          <div className="tp-seg" role="tablist" aria-label={name}>
            {visibleTemplates.map((t, i) => inRow(t) && (
              <button key={t.id} type="button" role="tab" aria-selected={active === i}
                className={active === i ? 'tp-seg-on' : ''} disabled={filling === t.id}
                onClick={() => { if (t.design && t.id !== MIX_ID && !filled.includes(t.id)) { if (!filling) fillDesign(t); return } setFillError(''); setActive(i); setMobileView(false); }}>
                {filling === t.id && <IconLoader2 size={14} stroke={2} className="hgm-spin" aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />}
                {String(t.label).replace(/^✅\s*/, '')}
              </button>
            ))}
          </div>
        </div>
          ))
      )}

      {(filling || fillError) && (
        <p role="status" className={`hgm-hint${fillError ? ' hgm-hint-error' : ''}`} style={{ fontSize: 13, margin: '0 0 10px' }}>
          {fillError || `Filling in ${DESIGNS.find(d => d.id === filling)?.name} from the brief and the photos. This usually takes 15 to 25 seconds, and your copy and photos stay as they are.`}
        </p>
      )}

      {isMix && designMix && !(isEditable && editorOpen) && <MixParts ids={designMix} onChange={showMix} disabled={weekGenLoading} />}

      {/* Welcome Emails 1 to 7 and 9 carry some of their words inside the pictures, so
          an edit to those shows only after generating again. */}
      {LOOK_WORDS[tpl?.id] && weekGenUrls[tpl.id]?.words && weekGenUrls[tpl.id].words !== LOOK_WORDS[tpl.id](generatedCopy) && !weekGenLoading && (
        <p role="status" className="hgm-hint" style={{ fontSize: 13, margin: '0 0 10px' }}>
          {tpl.id === 31 ? 'The words on the header or a stay card' : 'The headline or a button'} changed after the pictures were made. Generate the images again to update them.
        </p>
      )}

      {/* Generate Images button — all week templates */}
      {(isWeekTemplate || design) && allowGenerate && (
        <>
        <style>{`
          @keyframes hb-pulse {
            0%, 50%, 100% { box-shadow: 0 0 0 0 rgba(0,102,222,0); }
            25%, 75%      { box-shadow: 0 0 0 6px rgba(0,102,222,0.35); }
          }
          .gen-btn-pulse { animation: hb-pulse 0.6s ease-in-out 3; }
        `}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            key={pulseGenBtn ? 'pulse' : 'idle'}
            type="button"
            className={`hgm-btn tp-gen-btn${pulseGenBtn ? ' gen-btn-pulse' : ''}`}
            onClick={() => setWeekGenTrigger(t => t + 1)}
            disabled={weekGenLoading || photoBusy}
          >
            {photoBusy && !weekGenLoading
              ? <><IconLoader2 size={18} stroke={2} className="hgm-spin" aria-hidden="true" /> Reading the photo…</>
              : weekGenLoading
              ? <><IconLoader2 size={18} stroke={2} className="hgm-spin" aria-hidden="true" /> Generating images…</>
              : <><IconPhotoSpark size={18} stroke={2} aria-hidden="true" /> Generate images</>}
          </button>
          {/* Weekly only. In the welcome flow and Repeat Booking this bar sits on the
              live design, where nothing is generated yet; what was generated
              shows on the Final output tab, so a leftover tick here misleads. */}
          {design && !weekGenLoading && !weekGenError && (
            <span className={`hgm-hint${designTodo.length ? '' : ' hgm-hint-ok'}`} style={{ fontSize: 13 }}>
              {!designTodo.length ? '✓ All pictures are ready'
                : Object.keys(weekGenUrls[tpl?.id]?.marks || {}).length ? `${designTodo.length} picture${designTodo.length > 1 ? 's' : ''} changed. Generate images again before approving.`
                : 'This is the live design. Generate images before approving.'}
            </span>
          )}
          {weekGenUrls[tpl?.id]?.hero && !weekGenLoading && !welcomeFlow && !design && (
            <span className="hgm-hint hgm-hint-ok" style={{ fontSize: 13 }}>
              ✓ Hero
              {weekGenUrls[tpl?.id]?.sec ? ' · Card 1' : ''}
              {weekGenUrls[tpl?.id]?.ter ? ' · Card 2' : ''}
              {' generated'}
            </span>
          )}
          {weekGenError && (
            <span className="hgm-hint hgm-hint-error" style={{ fontSize: 13 }}>
              Couldn't generate the images: {weekGenError}
            </span>
          )}
        </div>
        </>
      )}

      {/* Header + Image style pickers + AI button — only for Hero Header */}
      {isHeroHeader && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Row 1 — Header style */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: dark ? 'rgba(255,255,255,0.28)' : '#a0a6b1', width: 52 }}>
              Header:
            </span>
            {HEADER_STYLES.map(h => {
              const sel = headerStyle === h.id
              return (
                <button key={h.id} onClick={() => setHeaderStyle(h.id)} style={{
                  padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  fontFamily: 'Inter, sans-serif', cursor: 'pointer', transition: 'all 0.15s',
                  background: sel ? h.color : (dark ? 'rgba(255,255,255,0.05)' : '#fff'),
                  color: sel ? '#fff' : (dark ? 'rgba(255,255,255,0.55)' : '#6b7280'),
                  border: `1.5px solid ${sel ? h.color : (dark ? 'rgba(255,255,255,0.1)' : '#e2e4e7')}`,
                }}>
                  {h.label}
                </button>
              )
            })}
          </div>

          {/* Row 2 — Image style */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: dark ? 'rgba(255,255,255,0.28)' : '#a0a6b1', width: 52 }}>
              Images:
            </span>
            {IMAGE_STYLES.map(im => {
              const sel = imageStyle === im.id
              return (
                <button key={im.id} onClick={() => setImageStyle(im.id)} style={{
                  padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  fontFamily: 'Inter, sans-serif', cursor: 'pointer', transition: 'all 0.15s',
                  background: sel ? accent : (dark ? 'rgba(255,255,255,0.05)' : '#fff'),
                  color: sel ? (dark ? '#111827' : '#fff') : (dark ? 'rgba(255,255,255,0.55)' : '#6b7280'),
                  border: `1.5px solid ${sel ? accent : (dark ? 'rgba(255,255,255,0.1)' : '#e2e4e7')}`,
                  boxShadow: sel ? `0 2px 8px ${dark ? 'rgba(245,158,11,0.2)' : 'rgba(59,130,246,0.18)'}` : 'none',
                }}>
                  {im.label}
                </button>
              )
            })}

            {/* AI recommend button */}
            <button
              onClick={handleAiRecommend}
              disabled={aiLoading}
              style={{
                marginLeft: 8, padding: '6px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700,
                fontFamily: 'Inter, sans-serif', cursor: aiLoading ? 'wait' : 'pointer',
                background: aiApplied ? '#16a34a' : aiLoading ? (dark ? '#2a2a2a' : '#f3f4f6') : 'linear-gradient(135deg,#7c3aed,#4f46e5)',
                color: aiLoading ? (dark ? '#666' : '#aaa') : '#fff',
                border: 'none',
                boxShadow: aiApplied ? '0 2px 10px rgba(22,163,74,0.35)' : aiLoading ? 'none' : '0 2px 10px rgba(79,70,229,0.35)',
                transition: 'all 0.2s',
              }}
            >
              {aiLoading ? '✨ Thinking…' : aiApplied ? '✅ Applied!' : '✨ Auto-style'}
            </button>
          </div>

          {/* AI reasoning chip */}
          {aiRecommendDone && aiReasoning && (
            <div style={{
              display: 'flex', alignItems: 'flex-start', gap: 8,
              padding: '8px 14px', borderRadius: 8,
              background: dark ? 'rgba(124,58,237,0.12)' : 'rgba(124,58,237,0.06)',
              border: `1px solid ${dark ? 'rgba(124,58,237,0.25)' : 'rgba(124,58,237,0.18)'}`,
              fontSize: 12, color: dark ? 'rgba(255,255,255,0.55)' : '#6b7280',
              fontFamily: 'Inter, sans-serif', lineHeight: 1.5,
            }}>
              <span style={{ fontSize: 14 }}>🤖</span>
              <span>{aiReasoning}</span>
            </div>
          )}

          {/* AI error */}
          {aiError && (
            <div style={{ fontSize: 11, color: '#ef4444', fontFamily: 'Inter, sans-serif' }}>
              AI error: {aiError}
            </div>
          )}

        </div>
      )}

      </div>

      {/* Browser chrome + iframe. Sits in the editor's row, so the Adjust design panel lines up with its top. */}
      <div className="tp-frame" style={{
        border: '1px solid var(--hgm-border)',
        borderRadius: 12,
        overflow: 'hidden',
        background: 'var(--hgm-surface)',
        boxShadow: 'var(--hgm-shadow-xs)',
      }}>
        {/* Title bar + zoom controls */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 16px',
          background: 'var(--hgm-surface)',
          borderBottom: '1px solid var(--hgm-border)',
        }}>
          {/* Traffic lights + label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--hgm-text-2)' }}>
              {selectedClient?.name}
            </span>
            <span style={{ fontSize: 14, color: 'var(--hgm-text-4)' }}>· {String(tpl.label).replace(/^✅\s*/, '')}</span>
          </div>

          {/* Zoom + view controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Send test email — admin only */}
            {isAdmin && (
              <>
                {testResult && (
                  <span style={{
                    fontSize: 11, fontFamily: 'Inter, sans-serif', maxWidth: 260,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    color: testResult.ok ? '#16a34a' : '#dc2626',
                  }} title={testResult.msg}>
                    {testResult.ok ? '✓ ' : '✕ '}{testResult.msg}
                  </span>
                )}
                <button
                  onClick={handleSendTest}
                  disabled={sendingTest || !baseHtml}
                  title={baseHtml ? 'Send this email to the test inbox' : 'Generate a template first'}
                  style={{
                    height: 26, padding: '0 10px', borderRadius: 6, border: 'none',
                    cursor: (sendingTest || !baseHtml) ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: 5,
                    background: dark ? 'rgba(59,130,246,0.35)' : '#dbeafe',
                    color: '#3b82f6', opacity: (sendingTest || !baseHtml) ? 0.5 : 1,
                    fontSize: 11, fontWeight: 600, fontFamily: 'Inter, sans-serif',
                    marginRight: 4,
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"/>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                  </svg>
                  {sendingTest ? 'Sending…' : 'Send test'}
                </button>
              </>
            )}
            {/* Light or dark inbox. Preview only, the email is never changed. */}
            {inbox !== 'light' && (
              <select value={inbox} onChange={e => setInbox(e.target.value)} aria-label="Which inbox's dark mode"
                title="A close guide. Each inbox picks its own exact colours."
                style={{ height: 26, borderRadius: 6, border: '1px solid var(--hgm-border)', background: 'var(--hgm-surface)', color: 'var(--hgm-text-2)', fontSize: 12, fontFamily: 'Inter, sans-serif', padding: '0 6px' }}>
                <option value="partial">Dark: Gmail on Android, Outlook</option>
                <option value="full">Dark: Gmail on iPhone</option>
              </select>
            )}
            <button type="button" onClick={() => setInbox(v => v === 'light' ? 'partial' : 'light')} aria-pressed={inbox !== 'light'}
              aria-label="See it in dark mode" title={inbox === 'light' ? 'See it in dark mode' : 'Back to light mode'}
              style={{ width: 26, height: 26, borderRadius: 6, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', background: inbox !== 'light' ? '#dbeafe' : '#e5e6e8', color: inbox !== 'light' ? '#3b82f6' : '#555' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800z"/></svg>
            </button>
            {/* Mobile view toggle */}
            <button
              onClick={() => setMobileView(v => !v)}
              title={mobileView ? 'Switch to desktop view' : 'Switch to mobile view'}
              style={{
                width: 26, height: 26, borderRadius: 6, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: mobileView ? (dark ? 'rgba(59,130,246,0.35)' : '#dbeafe') : (dark ? 'rgba(255,255,255,0.08)' : '#e5e6e8'),
                color: mobileView ? '#3b82f6' : (dark ? 'rgba(255,255,255,0.7)' : '#555'),
                marginRight: 4,
              }}
            >
              {/* Phone icon SVG */}
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
                <line x1="12" y1="18" x2="12.01" y2="18"/>
              </svg>
            </button>
            {[
              { label: '−', action: () => setZoom(z => Math.max(0.4, +(z - 0.1).toFixed(1))) },
              { label: '+', action: () => setZoom(z => Math.min(1.0, +(z + 0.1).toFixed(1))) },
            ].map(({ label, action }) => (
              <button key={label} onClick={action} style={{
                width: 26, height: 26, borderRadius: 6, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: dark ? 'rgba(255,255,255,0.08)' : '#e5e6e8',
                color: dark ? 'rgba(255,255,255,0.7)' : '#555',
                fontSize: 16, fontWeight: 700, lineHeight: 1, fontFamily: 'Inter, sans-serif',
              }}>{label}</button>
            ))}
            <button onClick={() => setZoom(1)} style={{
              minWidth: 42, padding: '3px 6px', borderRadius: 6, border: 'none', cursor: 'pointer',
              background: dark ? 'rgba(255,255,255,0.06)' : '#e5e6e8',
              color: dark ? 'rgba(255,255,255,0.5)' : '#666',
              fontSize: 11, fontWeight: 600, fontFamily: 'Inter, sans-serif',
            }}>{Math.round(zoom * 100)}%</button>
          </div>
        </div>

        {isHcti ? (
          hctiLoading ? (
            /* ── Image Gen: loading ── */
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '80px 0', background: dark ? '#111' : '#fff', color: dark ? 'rgba(255,255,255,0.4)' : '#9ca3af', fontFamily: 'Inter, sans-serif', fontSize: 13 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', border: `3px solid ${dark ? 'rgba(255,255,255,0.1)' : '#e5e7eb'}`, borderTopColor: accent, animation: 'spin 0.8s linear infinite' }} />
              <span>Generating images via html2image.net…</span>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            </div>
          ) : hctiError ? (
            /* ── Image Gen: error ── */
            <div style={{ padding: '40px 32px', background: dark ? '#111' : '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <span style={{ fontSize: 32 }}>⚠️</span>
              <p style={{ color: '#ef4444', fontSize: 13, fontFamily: 'Inter, sans-serif', textAlign: 'center' }}>{hctiError}</p>
              <button onClick={() => setHctiTrigger(t => t + 1)} style={{ padding: '8px 20px', borderRadius: 8, border: 'none', cursor: 'pointer', background: accent, color: '#fff', fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
                Try again
              </button>
            </div>
          ) : hctiEmail ? (
            /* ── Image Gen: result ── */
            <div style={{ position: 'relative' }}>
              <iframe
                key="hcti-email"
                title="Image Gen Email Preview"
                srcDoc={hctiEmail}
                style={{ width: '100%', height: 860, border: 'none', display: 'block' }}
                sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
              />
              {/* Regenerate button bottom-right */}
              <div style={{ position: 'absolute', bottom: 16, right: 16 }}>
                <button onClick={() => setHctiTrigger(t => t + 1)} style={{ padding: '7px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', background: dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)', color: dark ? 'rgba(255,255,255,0.6)' : '#555', fontSize: 12, fontWeight: 600, fontFamily: 'Inter, sans-serif', backdropFilter: 'blur(4px)' }}>
                  ↻ Regenerate
                </button>
              </div>
            </div>
          ) : (
            /* ── Image Gen: idle — show Generate button ── */
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '80px 0', background: dark ? '#111' : '#fff', fontFamily: 'Inter, sans-serif' }}>
              <span style={{ fontSize: 40 }}>🖼</span>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: dark ? 'rgba(255,255,255,0.7)' : '#374151', marginBottom: 4 }}>
                  Ready to generate
                </div>
                <div style={{ fontSize: 12, color: dark ? 'rgba(255,255,255,0.3)' : '#9ca3af', marginBottom: 20 }}>
                  Creates a hero image + polaroid gallery via html2image.net
                </div>
                <button
                  onClick={() => setHctiTrigger(t => t + 1)}
                  disabled={!(generatedCopy?.headlineText || tpl?.id === 39)}
                  style={{
                    padding: '10px 28px', borderRadius: 8, border: 'none',
                    cursor: (generatedCopy?.headlineText || tpl?.id === 39) ? 'pointer' : 'not-allowed',
                    background: (generatedCopy?.headlineText || tpl?.id === 39) ? accent : (dark ? '#2a2a2a' : '#e5e7eb'),
                    color: (generatedCopy?.headlineText || tpl?.id === 39) ? '#fff' : (dark ? '#555' : '#aaa'),
                    fontSize: 13, fontWeight: 700,
                  }}
                >
                  Generate Images
                </button>
              </div>
            </div>
          )
        ) : mobileView ? (
          /* ── Mobile view: phone frame at 390px ── */
          <div style={{
            background: dark ? '#111' : '#f0f2f5',
            padding: '32px 0 40px',
            display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
            minHeight: 860,
          }}>
            <div style={{
              width: 410, borderRadius: 40,
              background: dark ? '#1a1a1a' : '#1a1a1a',
              boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
              padding: '14px 10px',
              position: 'relative',
            }}>
              {/* Notch */}
              <div style={{
                width: 120, height: 28, borderRadius: 20,
                background: '#000', margin: '0 auto 10px',
              }} />
              {/* Screen */}
              <div style={{
                borderRadius: 28, overflow: 'hidden',
                width: 390, height: 780,
                background: '#fff',
                position: 'relative',
              }}>
                <iframe
                  key={`${active}-mobile-${weekGenUrls[tpl?.id]?.hero || 'none'}-${bakedImages ? 'baked' : 'live'}`}
                  ref={iframeRef}
                  title="Email Preview Mobile"
                  style={{
                    minWidth: phoneW === 390 ? undefined : phoneW,
                    width: phoneW,
                    height: Math.ceil(780 * phoneW / 390),
                    border: 'none',
                    display: 'block',
                    transform: phoneW === 390 ? undefined : `scale(${390 / phoneW})`,
                    transformOrigin: 'top left',
                  }}
                  sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                />
              </div>
              {/* Home bar */}
              <div style={{
                width: 120, height: 4, borderRadius: 4,
                background: 'rgba(255,255,255,0.3)', margin: '10px auto 0',
              }} />
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={`${active}-${weekGenUrls[tpl?.id]?.hero || 'none'}-${bakedImages ? 'baked' : 'live'}`}
            title="Email Preview"
            style={{ width: '100%', height: 860, border: 'none', display: 'block' }}
            sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          />
        )}
      </div>
    </div>
  )
}
