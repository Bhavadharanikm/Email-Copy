/**
 * SlotImagePicker — the image step for the welcome flow and repeat booking,
 * in the same layout as the weekly campaign's ImagePicker: the chosen photos
 * across the top (logo first), the client's photos below (their GHL media
 * library or their carousel photos, one tab each), every photo shown whole
 * (no cropping).
 *
 * It only draws. Each page keeps its own data: which slots its template uses
 * (slotList), what is in them (slots, by position), the media it fetched, and
 * what a click or upload does.
 */
import { useRef, useState } from 'react'
import {
  IconUpload, IconX, IconPhoto, IconChevronRight, IconArrowLeft, IconFolder, IconCheck,
} from '@tabler/icons-react'
import { PhotoSourceTabs, CarouselPhotos } from './CarouselPhotos'

const nice = (name = '') => String(name).replace(/\.[^.]+$/, '')

export default function SlotImagePicker({
  slotList, slots, onPick, onRemove,
  logoUrl, logoUploading, logoMsg, logoStatus, onLogoFile,
  folders = [], images = [], generated = [], loading, error,
  folderStack, setFolderStack, locationId,
  underStepNav = false,
}) {
  const logoInputRef = useRef(null)
  const [showGenerated, setShowGenerated] = useState(false)
  const [source, setSource] = useState('ghl')   // which library is showing

  const positions = slotList.map(s => s.index)
  const filled    = positions.filter(i => slots[i]).length
  const allFull   = positions.every(i => slots[i])
  const nextEmpty = positions.find(i => !slots[i])
  const shown     = showGenerated ? [...images, ...generated] : images

  return (
    <div className="ip">

      {/* ── Selection: logo + this email's slots, stays in view ── */}
      <section className={`hgm-card ip-selection${underStepNav ? ' ip-selection-wf' : ''}`} aria-label="Your selection">
        <div className="ip-head">
          <div>
            <h2 className="ip-title">Your selection</h2>
            <p className="hgm-hint">{allFull ? 'Every slot is filled. Remove one to swap it out.' : 'Click a photo below to put it in the next empty slot.'}</p>
          </div>
          <span className="hgm-badge">{filled} of {slotList.length} chosen</span>
        </div>

        <div className="ip-slots" style={{ '--ip-cols': slotList.length + 1 }}>
          {/* Logo */}
          <div className="ip-slot">
            <div className="ip-thumb ip-logo">
              {logoUrl
                ? <img src={logoUrl} alt="Client logo" />
                : <span className="hgm-hint">No logo yet</span>}
              <button type="button" className="ip-thumb-action" onClick={() => logoInputRef.current?.click()} disabled={logoUploading}
                title={logoUrl ? 'Replace the logo' : 'Upload a logo'} aria-label={logoUrl ? 'Replace the logo' : 'Upload a logo'}>
                <IconUpload size={14} stroke={2} aria-hidden="true" />
              </button>
            </div>
            <div className="ip-slot-label">Logo</div>
            <div className={`ip-slot-sub ${logoStatus === 'error' ? 'hgm-hint-error' : logoStatus === 'success' ? 'hgm-hint-ok' : ''}`}>
              {logoUploading ? 'Uploading…' : logoMsg || 'From the client list'}
            </div>
            <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{ display: 'none' }}
              onChange={(e) => { onLogoFile(e); e.target.value = '' }} />
          </div>

          {slotList.map(slot => {
            const img = slots[slot.index]
            const isNext = !img && slot.index === nextEmpty
            return (
              <div key={slot.index} className="ip-slot">
                <div className={`ip-thumb ${img ? '' : 'ip-empty'} ${isNext ? 'ip-next' : ''}`}>
                  {img ? (
                    <>
                      <img src={img.thumbnailUrl || img.url} alt={nice(img.name)} />
                      <button type="button" className="ip-thumb-action" onClick={() => onRemove(slot.index)} title="Remove" aria-label={`Remove ${slot.label}`}>
                        <IconX size={14} stroke={2.4} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <span className="ip-empty-mark">{isNext ? 'Next' : <IconPhoto size={20} stroke={1.75} aria-hidden="true" />}</span>
                  )}
                </div>
                <div className="ip-slot-label">{slot.label}{slot.optional && !img && <span className="ap-empty"> · optional</span>}</div>
                <div className={img ? 'ip-slot-sub' : 'ip-slot-sub ip-slot-desc'} title={img ? img.name : undefined}>{img ? nice(img.name) : slot.desc}</div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Media library ── */}
      <section className="hgm-card ip-library" aria-label="Media library">
        <PhotoSourceTabs source={source} onChange={setSource} />

        {source === 'carousel' ? (
          <CarouselPhotos locationId={locationId} allFull={allFull} onPick={onPick}
            tagOf={img => slotList.find(s => slots[s.index]?.id === img.id)?.label} />
        ) : (<>
        <div className="ip-head" style={{ marginBottom: 12 }}>
          <nav className="ip-crumbs" aria-label="Folder">
            <button type="button" onClick={() => setFolderStack([])} disabled={!folderStack.length}
              className={folderStack.length ? 'ip-crumb' : 'ip-crumb ip-crumb-current'}>Media library</button>
            {folderStack.map((f, i) => (
              <span key={f.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <IconChevronRight size={16} stroke={2} aria-hidden="true" style={{ color: 'var(--hgm-text-4)' }} />
                <button type="button" onClick={() => setFolderStack(folderStack.slice(0, i + 1))} disabled={i === folderStack.length - 1}
                  className={i === folderStack.length - 1 ? 'ip-crumb ip-crumb-current' : 'ip-crumb'}>{f.name}</button>
              </span>
            ))}
            {!loading && !error && <span className="hgm-hint" style={{ marginLeft: 8 }}>{shown.length} photos</span>}
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {generated.length > 0 && (
              <label className="ip-toggle">
                <input type="checkbox" checked={showGenerated} onChange={(e) => setShowGenerated(e.target.checked)} />
                Show generated sections ({generated.length})
              </label>
            )}
            {folderStack.length > 0 && (
              <button type="button" className="hgm-btn hgm-btn-secondary" style={{ height: 36 }} onClick={() => setFolderStack(st => st.slice(0, -1))}>
                <IconArrowLeft size={16} stroke={2} aria-hidden="true" /> Up a folder
              </button>
            )}
          </div>
        </div>

        {folders.length > 0 && (
          <div className="ip-folders">
            {folders.map(folder => (
              <button key={folder.id} type="button" className="ip-folder" onClick={() => setFolderStack(st => [...st, folder])}>
                <IconFolder size={16} stroke={2} aria-hidden="true" /> {folder.name}
              </button>
            ))}
          </div>
        )}

        {error && <p className="hgm-hint hgm-hint-error" style={{ padding: '24px 0' }}>{error}</p>}
        {!error && loading && <p className="hgm-hint" style={{ marginBottom: 12 }}>Loading…</p>}
        {!error && !loading && !shown.length && (
          <p className="hgm-hint" style={{ padding: '24px 0' }}>
            {folderStack.length ? 'No photos in this folder.' : 'No photos found. Upload photos in GHL media storage.'}
          </p>
        )}

        {!error && (
          <div className="ip-grid">
            {shown.map(img => {
              const slot = slotList.find(s => slots[s.index]?.id === img.id)
              const isSelected = !!slot
              const isDisabled = !isSelected && allFull
              return (
                <button key={img.id} type="button" onClick={() => onPick(img)} disabled={isDisabled}
                  title={isDisabled ? 'Every slot is filled, remove one first' : img.name} aria-pressed={isSelected}
                  className={`ip-tile ${isSelected ? 'ip-tile-on' : ''}`}>
                  <span className="ip-tile-img"><img src={img.thumbnailUrl || img.url} alt="" loading="lazy" /></span>
                  <span className="ip-tile-name">{nice(img.name)}</span>
                  {isSelected && <span className="ip-tile-tag"><IconCheck size={12} stroke={3} aria-hidden="true" /> {slot.label}</span>}
                </button>
              )
            })}
          </div>
        )}
        </>)}
      </section>
    </div>
  )
}
