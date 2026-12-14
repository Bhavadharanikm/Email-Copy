/**
 * ImagePicker — Step 3
 * Top: the selection strip (logo, Hero, Sub 1–4), kept in view while the
 * library scrolls; positions stay fixed when an image is removed.
 * Below: the media library at full width. The studio's own generated sections
 * (email-section-…) are hidden unless asked for.
 */
import { useEffect, useState, useRef } from 'react'
import { useCampaignStore } from '../store/campaignStore'
import { fetchGhlImages, uploadLogo, analyzeImageFocal } from '../lib/api'
import { IconFolder, IconChevronRight, IconArrowLeft, IconX, IconUpload, IconPhoto, IconCheck } from '@tabler/icons-react'

const SLOTS = [
  { key: 'hero', label: 'Hero',        tag: 'Hero', desc: 'Banner at the top' },
  { key: 'sub1', label: 'Sub image 1', tag: '1',    desc: 'Body image'        },
  { key: 'sub2', label: 'Sub image 2', tag: '2',    desc: 'Body image'        },
  { key: 'sub3', label: 'Sub image 3', tag: '3',    desc: 'Grid image'        },
  { key: 'sub4', label: 'Sub image 4', tag: '4',    desc: 'Grid image'        },
]

export default function ImagePicker() {
  const [folders,  setFolders]  = useState([])
  const [images,   setImages]   = useState([])
  const [generated, setGenerated] = useState([])
  const [showGenerated, setShowGenerated] = useState(false)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)

  // Folder navigation — stack for breadcrumb ([] = root)
  const [folderStack, setFolderStack] = useState([])
  const activeFolder = folderStack[folderStack.length - 1] ?? null

  const [logoUploading, setLogoUploading] = useState(false)
  const [logoStatus, setLogoStatus]       = useState('')
  const [logoMsg, setLogoMsg]             = useState('')
  const [clientLogoUrl, setClientLogoUrl] = useState('')
  const logoInputRef = useRef(null)

  const { selectedClient, locationId: storeLocationId, selectedImages, setSelectedImages, setClient } = useCampaignStore((s) => ({
    selectedClient:    s.selectedClient,
    locationId:        s.locationId,
    selectedImages:    s.selectedImages,
    setSelectedImages: s.setSelectedImages,
    setClient:         s.setClient,
  }))

  // Always prefer the client's own locationId from the sheet; fall back to whatever the store has
  const locationId = selectedClient?.ghl?.locationId || storeLocationId

  useEffect(() => {
    setClientLogoUrl(selectedClient?.logoUrl || '')
  }, [selectedClient])


  useEffect(() => {
    const apiKey = selectedClient?.ghlApiKey
    if (!selectedClient) { setError('Select a client on Step 1.'); setLoading(false); return }
    if (!locationId)     { setError('No Location ID found for this client. Check the Google Sheet (Column C).'); setLoading(false); return }
    if (!apiKey)         { setError('No API key found for this client.'); setLoading(false); return }
    setError(null)
    setLoading(true)
    fetchGhlImages({ locationId, apiKey, folderId: activeFolder?.id })
      .then(d => {
        setFolders(d.folders || [])
        setImages(d.images   || [])
        setGenerated(d.generated || [])
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [locationId, selectedClient, folderStack])

  const slots = [
    selectedImages[0] ?? null,
    selectedImages[1] ?? null,
    selectedImages[2] ?? null,
    selectedImages[3] ?? null,
    selectedImages[4] ?? null,
  ]

  function save(next) { setSelectedImages(next) }

  function handleImageClick(img) {
    const slotIndex = slots.findIndex(s => s?.id === img.id)
    if (slotIndex !== -1) {
      // Deselect
      const next = [...slots]; next[slotIndex] = null; save(next)
    } else {
      const emptyIndex = slots.findIndex(s => s === null)
      if (emptyIndex === -1) return
      // Place image immediately, then enrich with focal point in background
      const next = [...slots]; next[emptyIndex] = img; save(next)
      const urlToAnalyze = img.url || img.thumbnailUrl
      if (urlToAnalyze) {
        analyzeImageFocal({ imageUrl: urlToAnalyze })
          .then(({ focalX, focalY }) => {
            // Re-read current slots from store and update this slot
            const current = useCampaignStore.getState().selectedImages
            const updated = [...current]
            // Find the slot that still has this image id
            const idx = updated.findIndex(s => s?.id === img.id)
            if (idx !== -1) {
              updated[idx] = { ...updated[idx], focalX, focalY }
              setSelectedImages(updated)
            }
          })
          .catch(() => {}) // fail silently — default centering is fine
      }
    }
  }

  function removeSlot(i) {
    const next = [...slots]; next[i] = null; save(next)
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file || !selectedClient) return
    setLogoUploading(true); setLogoStatus(''); setLogoMsg('')
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload  = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const rowIndex = selectedClient.sheetRow
      const result = await uploadLogo({
        base64, mimeType: file.type, fileName: file.name,
        locationId: selectedClient.ghl?.locationId,
        apiKey: selectedClient.ghlApiKey,
        clientRowIndex: rowIndex,
      })
      setClientLogoUrl(result.logoUrl)
      setLogoStatus('success')
      setLogoMsg('Logo saved')
      setClient({ ...selectedClient, logoUrl: result.logoUrl })
    } catch (err) {
      setLogoStatus('error')
      setLogoMsg(err.message || 'Upload failed')
    } finally {
      setLogoUploading(false)
      if (logoInputRef.current) logoInputRef.current.value = ''
    }
  }

  if (error) return <div className="wc-alert" role="alert">{error}</div>
  if (loading && !images.length && !folders.length) return <p className="hgm-hint">Loading the client's media library…</p>

  const allFull   = slots.every(s => s !== null)
  const filled    = slots.filter(Boolean).length
  const nextEmpty = slots.findIndex(s => s === null)
  const shown     = showGenerated ? [...images, ...generated] : images
  const nice      = (name) => String(name || '').replace(/\.[^.]+$/, '')

  return (
    <div className="ip">

      {/* ── Selection: logo + five slots, stays in view ── */}
      <section className="hgm-card ip-selection" aria-label="Your selection">
        <div className="ip-head">
          <div>
            <h2 className="ip-title">Your selection</h2>
            <p className="hgm-hint">{allFull ? 'All five slots are filled. Click a photo below to swap it out.' : 'Click a photo below to put it in the next empty slot.'}</p>
          </div>
          <span className="hgm-badge">{filled} of 5 chosen</span>
        </div>

        <div className="ip-slots">
          {/* Logo */}
          <div className="ip-slot">
            <div className="ip-thumb ip-logo">
              {clientLogoUrl
                ? <img src={clientLogoUrl} alt="Client logo" />
                : <span className="hgm-hint">No logo yet</span>}
              <button type="button" className="ip-thumb-action" onClick={() => logoInputRef.current?.click()} disabled={logoUploading}
                title={clientLogoUrl ? 'Replace the logo' : 'Upload a logo'} aria-label={clientLogoUrl ? 'Replace the logo' : 'Upload a logo'}>
                <IconUpload size={14} stroke={2} aria-hidden="true" />
              </button>
            </div>
            <div className="ip-slot-label">Logo</div>
            <div className={`ip-slot-sub ${logoStatus === 'error' ? 'hgm-hint-error' : logoStatus === 'success' ? 'hgm-hint-ok' : ''}`}>
              {logoUploading ? 'Uploading…' : logoMsg || 'From the client list'}
            </div>
            <input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{ display: 'none' }} onChange={handleLogoUpload} />
          </div>

          {SLOTS.map((slot, i) => {
            const img = slots[i]
            return (
              <div key={slot.key} className="ip-slot">
                <div className={`ip-thumb ${img ? '' : 'ip-empty'} ${!img && i === nextEmpty ? 'ip-next' : ''}`}>
                  {img ? (
                    <>
                      <img src={img.thumbnailUrl} alt={nice(img.name)} />
                      <button type="button" className="ip-thumb-action" onClick={() => removeSlot(i)} title="Remove" aria-label={`Remove ${slot.label}`}>
                        <IconX size={14} stroke={2.4} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <span className="ip-empty-mark">{i === nextEmpty ? 'Next' : <IconPhoto size={20} stroke={1.75} aria-hidden="true" />}</span>
                  )}
                </div>
                <div className="ip-slot-label">{slot.label}</div>
                <div className={img ? 'ip-slot-sub' : 'ip-slot-sub ip-slot-desc'} title={img ? img.name : undefined}>{img ? nice(img.name) : slot.desc}</div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── Media library ── */}
      <section className="hgm-card ip-library" aria-label="Media library">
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
            <span className="hgm-hint" style={{ marginLeft: 8 }}>{shown.length} photos</span>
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

        {loading && <p className="hgm-hint" style={{ marginBottom: 12 }}>Loading…</p>}
        {!loading && !shown.length && (
          <p className="hgm-hint" style={{ padding: '24px 0' }}>
            {folderStack.length ? 'No photos in this folder.' : 'No photos found. Upload photos in GHL media storage.'}
          </p>
        )}

        <div className="ip-grid">
          {shown.map(img => {
            const slotIndex = slots.findIndex(s => s?.id === img.id)
            const isSelected = slotIndex !== -1
            const isDisabled = !isSelected && allFull
            return (
              <button key={img.id} type="button" onClick={() => handleImageClick(img)} disabled={isDisabled}
                title={img.name} aria-pressed={isSelected}
                className={`ip-tile ${isSelected ? 'ip-tile-on' : ''}`}>
                <span className="ip-tile-img"><img src={img.thumbnailUrl} alt="" loading="lazy" /></span>
                <span className="ip-tile-name">{nice(img.name)}</span>
                {isSelected && <span className="ip-tile-tag"><IconCheck size={12} stroke={3} aria-hidden="true" /> {SLOTS[slotIndex].tag}</span>}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
