/**
 * The second source in the image pickers: the client's carousel photos, next
 * to their GoHighLevel media. Shared by the weekly ImagePicker and by
 * SlotImagePicker (welcome flow and repeat booking).
 *
 * A carousel photo is picked exactly like a GHL one: it is the same
 * { id, name, url, thumbnailUrl } object, with a description added. The links
 * are resized copies in the photo library's own storage; nothing is uploaded
 * to GHL here. Generate images bakes the photo into its section as usual, and
 * a photo left outside a section is copied to GHL on push (_photosToGhl.js).
 */
import { useEffect, useMemo, useState } from 'react'
import { IconCheck, IconSearch } from '@tabler/icons-react'
import { fetchCarouselImages } from '../lib/api'

const SOURCES = [['ghl', 'GoHighLevel'], ['carousel', 'Carousel photos']]
const PAGE = 60

export function PhotoSourceTabs({ source, onChange }) {
  return (
    <div className="tp-seg ip-sources" role="group" aria-label="Where the photos come from">
      {SOURCES.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={source === key} className={source === key ? 'tp-seg-on' : ''} onClick={() => onChange(key)}>{label}</button>
      ))}
    </div>
  )
}

/* One photo. Its box is held open until the photo arrives so the columns do not
   jump. A photo whose file is missing from storage is shown from its Google
   Drive copy, and left out if that will not open either. no-referrer because
   Google refuses some of a whole grid's worth of photos when it is sent one. */
function Tile({ img, tag, disabled, onPick }) {
  const [drive, setDrive]   = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [gone, setGone]     = useState(false)
  if (gone) return null

  function handleError() {
    if (!drive && img.fallbackThumb) setDrive(true)
    else setGone(true)
  }
  function pick() {
    const { fallbackUrl, fallbackThumb, search, similar, ...photo } = img
    onPick(drive ? { ...photo, url: fallbackUrl, thumbnailUrl: fallbackThumb } : photo)
  }
  return (
    <button type="button" onClick={pick} disabled={disabled} aria-pressed={!!tag}
      title={disabled ? 'Every slot is filled, remove one first' : `${img.description || img.name}\n\n${img.name}`}
      className={`ip-tile ${tag ? 'ip-tile-on' : ''}`}>
      <span className="ip-tile-img" style={loaded ? undefined : { aspectRatio: '2 / 3' }}>
        <img src={drive ? img.fallbackThumb : img.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)} onError={handleError} />
      </span>
      {img.property && <span className="ip-tile-prop">{img.property}</span>}
      <span className="ip-tile-desc">{img.description || img.name}</span>
      {tag && <span className="ip-tile-tag"><IconCheck size={12} stroke={3} aria-hidden="true" /> {tag}</span>}
    </button>
  )
}

/**
 *   tagOf(img)  the label of the slot this photo is in, or undefined
 *   allFull     every slot is taken, so only the chosen photos can be clicked
 *   onPick(img) the same handler the GHL tiles use
 */
export function CarouselPhotos({ locationId, tagOf, allFull, onPick }) {
  const [data, setData]   = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [property, setProperty] = useState('')
  const [showSimilar, setShowSimilar] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  useEffect(() => {
    let gone = false
    setData(null); setError(''); setQuery(''); setProperty('')
    if (!locationId) return
    fetchCarouselImages({ locationId })
      .then(d => { if (!gone) setData(d) })
      .catch(e => { if (!gone) setError(e.message) })
    return () => { gone = true }
  }, [locationId])

  useEffect(() => { setLimit(PAGE) }, [query, property, showSimilar, locationId])

  const images  = data?.images || []
  const similar = images.filter(i => i.similar).length
  const properties = useMemo(() => {
    const count = new Map()
    for (const i of images) if (i.property && (showSimilar || !i.similar)) count.set(i.property, (count.get(i.property) || 0) + 1)
    return [...count].sort((a, b) => a[0].localeCompare(b[0]))
  }, [data, showSimilar])   // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <p className="hgm-hint hgm-hint-error" style={{ padding: '24px 0' }}>{error}</p>
  if (!data) return <p className="hgm-hint" style={{ padding: '24px 0' }}>Loading the carousel photos…</p>
  if (!images.length) return <p className="hgm-hint" style={{ padding: '24px 0' }}>There are no carousel photos for this client yet. Use the GoHighLevel tab.</p>

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = images.filter(i =>
    (showSimilar || !i.similar || tagOf(i)) && (!property || i.property === property) && words.every(w => i.search.includes(w)))

  return (
    <>
      <div className="ip-filters">
        <label className="ip-search">
          <IconSearch size={18} stroke={2} aria-hidden="true" />
          <input type="search" className="hgm-input" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search descriptions, like hot tub or snow" aria-label="Search the photo descriptions" />
        </label>
        {properties.length > 1 && (
          <select className="hgm-input ip-property" value={property} onChange={e => setProperty(e.target.value)} aria-label="Property">
            <option value="">All properties</option>
            {properties.map(([name, n]) => <option key={name} value={name}>{name} ({n})</option>)}
          </select>
        )}
        {similar > 0 && (
          <label className="ip-toggle">
            <input type="checkbox" checked={showSimilar} onChange={e => setShowSimilar(e.target.checked)} />
            Show near-identical photos ({similar})
          </label>
        )}
        <span className="hgm-hint">{shown.length} {shown.length === 1 ? 'photo' : 'photos'}</span>
      </div>

      {!shown.length && <p className="hgm-hint" style={{ padding: '24px 0' }}>No photos match. Try a different word or property.</p>}

      <div className="ip-grid">
        {shown.slice(0, limit).map(img => {
          const tag = tagOf(img)
          return <Tile key={img.id} img={img} tag={tag} disabled={!tag && allFull} onPick={onPick} />
        })}
      </div>
      {shown.length > limit && (
        <div className="ip-more">
          <button type="button" className="hgm-btn hgm-btn-secondary" onClick={() => setLimit(n => n + PAGE)}>
            Show {Math.min(PAGE, shown.length - limit)} more
          </button>
        </div>
      )}
    </>
  )
}
