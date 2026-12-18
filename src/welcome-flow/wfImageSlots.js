/**
 * wfImageSlots.js — which photos each welcome flow email actually uses.
 *
 * The picker used to offer the same six slots for all nine emails, labelled for
 * Email 1's stay cards and story circles. Only Email 1 uses six. The rest use
 * two to five, so people chose photos that went nowhere, and Email 9 — which has
 * no hero — led with a "Hero Image" slot that never appears in the email.
 *
 * Each slot keeps its position in the email's image list (`index`), because the
 * templates read by position: Email 9's photos are positions 1 and 2, not 0
 * and 1. That also means an email's existing choices stay exactly where they
 * were. Labels say where the photo lands in that email.
 *
 * `optional` marks a slot the template can do without — it falls back to
 * another photo. The picker still offers it; it just does not need filling.
 */

import { midweekParts } from '../lib/wfEmail7Look'
import { areaBlocks, places } from '../lib/wfEmail4Look'
import { guestNotes } from '../lib/wfEmail3Look'
import { storyParts } from '../lib/wfEmail5Look'

const hero = (desc = 'Main banner at the top') => ({ index: 0, label: 'Hero image', desc })

/* Email 2 has one photo per day, then one full-width photo before the last
   paragraph. How many days is up to the copy: "Day One, Afternoon" and "Day
   One, Evening" are one day. Same grouping the template uses. */
function email2Days(copy) {
  const moments = Array.isArray(copy?.moments) ? copy.moments.filter(m => m && (m.label || m.momentCopy)) : []
  const days = []
  for (const m of moments) {
    const day = (String(m.label || '').split(',')[0] || '').trim().toLowerCase() || `day ${days.length + 1}`
    if (!days.includes(day)) days.push(day)
  }
  return days.length || 2
}

/* The image list has eight positions, 0 to 7. Positions 6 and 7 are Email 1's
   fourth and fifth stay cards, added after the story circles had taken 4 and
   5. Every other email stops at 5. */
const LAST_INDEX = 9      // Email 5 uses all ten: the header, seven story photos, the stay and the last photo
const EMAIL2_LAST = 5

export function wfImageSlots(week, copy, images) {
  switch (Number(week)) {
    case 1: return [
      hero(),
      { index: 1, label: 'Stay card 1', desc: 'First featured stay' },
      { index: 2, label: 'Stay card 2', desc: 'Second featured stay' },
      { index: 3, label: 'Stay card 3', desc: 'Third featured stay' },
      /* Only once the copy has a fourth or fifth stay. */
      ...((copy?.propertyCards || []).filter(Boolean).length >= 4
        ? [{ index: 6, label: 'Stay card 4', desc: 'Fourth featured stay' }] : []),
      ...((copy?.propertyCards || []).filter(Boolean).length >= 5
        ? [{ index: 7, label: 'Stay card 5', desc: 'Fifth featured stay' }] : []),
      { index: 4, label: 'Story, large circle', desc: 'The bigger of the two circles' },
      { index: 5, label: 'Story, small circle', desc: 'The smaller circle beside it' },
    ]
    case 2: {
      const days = Math.min(email2Days(copy), EMAIL2_LAST)
      const out = [hero('The arch at the top')]
      for (let d = 1; d <= days; d++) out.push({ index: d, label: `Day ${d} photo`, desc: `Wide, above day ${d}'s moments` })
      if (days + 1 <= EMAIL2_LAST) out.push({ index: days + 1, label: 'Closing photo', desc: 'Full width, before the last paragraph' })
      return out
    }
    case 3: {
      /* One photo for each review, showing what that guest talks about, then up to three in a row. */
      const notes = guestNotes(copy), short = (t) => { const s = String(t || '').replace(/\*\*/g, ''); return s.length > 120 ? `${s.slice(0, 118).replace(/\s+\S*$/, '')}\u2026` : s }
      return [
        hero('The words are painted on this photo. A plain wall or an open sky suits it best'),
        ...(notes.length ? notes : [{}, {}, {}]).map((n, i) => ({ index: i + 1, label: n.name ? `${n.name}\u2019s review` : `Review ${i + 1}`, desc: n.quote ? `Show what they talk about: \u201c${short(n.quote)}\u201d` : 'Above the review of the same number' })),
        ...[1, 2, 3].map(i => ({ index: (notes.length || 3) + i, label: `Row photo ${i}`, desc: `In the row${copy?.bodyBlock2Title ? ` under \u201c${copy.bodyBlock2Title}\u201d` : ' near the end'}. One photo fills the width`, ...(i > 1 ? { optional: true } : {}) })),
      ]
    }
    case 4: return [
      hero('The route line starts here. Best is the stay from above, or a wide view with calm sky or water at the top'),
      ...[0, 1, 2].map(i => {
        const b = areaBlocks(copy)[i], names = places(b?.entries).map(p => p.name).join(', ')
        return { index: i + 1, label: `Area photo ${i + 1}`, desc: b ? `${b.blockHeader ? `\u201c${b.blockHeader}\u201d. ` : ''}Show one of: ${names}` : 'Leads the area block of the same number', ...(b || i < 1 ? {} : { optional: true }) }
      }),
      { index: 4, label: 'Last photo', desc: `The route line ends here${copy?.bodyBlock2Title ? `, above \u201c${copy.bodyBlock2Title}\u201d` : ''}` },
    ]
    case 5: {
      /* The story is shared out between however many photos there are, so each slot
         says which of the guest's words it would sit beside, with the ones already picked. */
      const has = (n) => !!images?.[n], short = (t) => { const s = String(t || '').replace(/\*\*/g, ''); return s.length > 120 ? `${s.slice(0, 118).replace(/\s+\S*$/, '')}\u2026` : s }
      const beside = (n) => storyParts(copy, (k) => k === n || (images ? has(k) : k <= 7)).rows.flat().find(x => x.photo === n)?.words
      return [
        hero('The guest\u2019s first words go over the top of this photo, so a calm sky or wall up there suits it best'),
        ...[1, 2, 3, 4, 5, 6, 7].map(n => { const words = beside(n); return { index: n, label: `Story photo ${n}`, desc: words ? `Show what they say here: \u201c${short(words)}\u201d` : n <= 5 ? 'Needed: Email 5 always shows at least five story photos' : 'Not needed, this story is short', ...(n > 5 ? { optional: true } : {}) } }),
        { index: 8, label: 'The stay', desc: copy?.bodyBlock2Title ? `Above \u201c${copy.bodyBlock2Title}\u201d` : 'After the story', optional: true },
        { index: 9, label: 'Last photo', desc: `The closing line goes on this one${copy?.closingLine ? `: \u201c${short(copy.closingLine)}\u201d` : ''}`, optional: true },
      ]
    }
    case 6: return [
      hero('The door hanger hangs on the right, so keep what matters on the left of this photo'),
      { index: 1, label: 'Large view',        desc: 'The big photo of the place, after the points' },
      { index: 2, label: 'Small view, left',  desc: 'Under the large view, beside the right one', optional: true },
      { index: 3, label: 'Small view, right', desc: 'Under the large view, beside the left one', optional: true },
    ]
    case 7: {
      /* Each photo sits with its own sentences, so the slot says which. */
      const { pair, large } = midweekParts(copy), words = (t, where) => { const s = String(t || '').replace(/\*\*/g, ''); return s ? `${where}: \u201c${s.length > 110 ? `${s.slice(0, 108).replace(/\s+\S*$/, '')}\u2026` : s}\u201d` : where }
      return [
        hero('A wide view with open sky suits it best: the line runs along its horizon'),
        { index: 1, label: 'Left photo',  desc: words(pair[0], 'Above') },
        { index: 2, label: 'Right photo', desc: words(pair[1], 'Above') },
        { index: 3, label: 'Large photo', desc: words(large[0], 'Above') },
        { index: 4, label: 'Wide photo',  desc: words(large[1], 'Above') },
      ]
    }
    case 8: return [
      hero('Seen through three arches under the headline. A wide view with open sky suits it best'),
      { index: 1, label: 'Snapshot 1', desc: 'The upper snapshot beside the calendar', optional: true },
      { index: 2, label: 'Snapshot 2', desc: 'The lower snapshot beside the calendar', optional: true },
    ]
    case 9: return [
      /* Positions 1 and 2, where its two photos have always been. */
      { index: 1, label: 'Top photo, in the big bubble', desc: 'Inside the big speech bubble at the top' },
      { index: 2, label: 'Photo lower down the chat', desc: 'Sent like a picture, under the last answer' },
    ]
    default: return [0, 1, 2, 3, 4, 5].map(i => i === 0 ? hero() : { index: i, label: `Image ${i + 1}`, desc: '' })
  }
}

export const WF_IMAGE_POSITIONS = LAST_INDEX + 1
