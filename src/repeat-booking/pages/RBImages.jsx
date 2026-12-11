/**
 * Repeat Booking — images (step 3).
 *
 * The welcome flow's picker: named slots on the left, the client's GHL media
 * library on the right, click to fill the next empty slot. Only the location
 * is sent; fetch-ghl-images and upload-logo resolve the GHL key server side.
 */

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRepeatBookingStore } from '../store/repeatBookingStore'
import { useWfTheme, WfStepNav } from '../../welcome-flow/components/wfUi'
import { rbImageSlots, RB_IMAGE_POSITIONS } from '../rbImageSlots'
import { fetchGhlImages, uploadLogo, analyzeImageFocal } from '../../lib/api'
import SlotImagePicker from '../../components/SlotImagePicker'
import { useRbEmail, rbPath, RBMissing } from '../components/rbShared'

export default function RBImages() {
  const navigate = useNavigate()
  const t = useWfTheme()
  const { clientId, emailId, client, email, navEmail } = useRbEmail()
  const { updateEmail, updateClient } = useRepeatBookingStore()

  const slotList  = rbImageSlots(email?.email, email?.copy)
  const positions = slotList.map(x => x.index)

  const [folders, setFolders] = useState([])
  const [images,  setImages]  = useState([])
  const [generated, setGenerated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)
  const [folderStack, setFolderStack] = useState([])
  const activeFolder = folderStack[folderStack.length - 1] ?? null
  const [slots, setSlots] = useState(() => Array(RB_IMAGE_POSITIONS).fill(null))

  const [logoUrl, setLogoUrl]             = useState('')
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoMsg, setLogoMsg]             = useState('')
  const [logoStatus, setLogoStatus]       = useState('')

  const locationId = client?.locationId

  useEffect(() => { setLogoUrl(client?.logoUrl || '') }, [client?.logoUrl])

  useEffect(() => {
    if (!email) return
    const saved = email.selectedImages || []
    setSlots(Array.from({ length: RB_IMAGE_POSITIONS }, (_, i) => saved[i] ?? null))
  }, [email?.id])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!locationId) { setError('This client has no GHL location.'); setLoading(false); return }
    setError(null); setLoading(true)
    fetchGhlImages({ locationId, folderId: activeFolder?.id })
      .then(d => { setFolders(d.folders || []); setImages(d.images || []); setGenerated(d.generated || []) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [locationId, activeFolder?.id])

  const save = useCallback((next) => {
    setSlots(next)
    updateEmail(clientId, emailId, { selectedImages: next })
  }, [clientId, emailId, updateEmail])

  if (!client || !email) return <RBMissing />

  function handleImageClick(img) {
    const at = positions.find(i => slots[i]?.id === img.id)
    if (at !== undefined) { const next = [...slots]; next[at] = null; save(next); return }
    const empty = positions.find(i => !slots[i])
    if (empty === undefined) return
    const next = [...slots]; next[empty] = img; save(next)

    const url = img.url || img.thumbnailUrl
    if (!url) return
    analyzeImageFocal({ imageUrl: url })
      .then(({ focalX, focalY }) => {
        setSlots(cur => {
          const idx = cur.findIndex(s => s?.id === img.id)
          if (idx === -1) return cur
          const updated = [...cur]
          updated[idx] = { ...updated[idx], focalX, focalY }
          updateEmail(clientId, emailId, { selectedImages: updated })
          return updated
        })
      })
      .catch(() => {})
  }

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0]
    if (!file || !locationId) return
    setLogoUploading(true); setLogoStatus(''); setLogoMsg('')
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload  = () => resolve(reader.result.split(',')[1])
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      const result = await uploadLogo({ base64, mimeType: file.type, fileName: file.name, locationId })
      setLogoUrl(result.logoUrl)
      setLogoStatus('success'); setLogoMsg('Logo saved!')
      updateClient(clientId, { logoUrl: result.logoUrl })
    } catch (err) {
      setLogoStatus('error'); setLogoMsg(err.message || 'Upload failed')
    } finally {
      setLogoUploading(false)
    }
  }

  const firstSlot   = slotList[0]

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '28px 24px 64px' }}>
      <WfStepNav
        email={navEmail} step={3}
        backLabel="Copy"
        onBack={() => navigate(rbPath(clientId, emailId, 'copy'))}
        nextLabel={slots[firstSlot.index] ? 'Next: Preview' : `Pick the ${firstSlot.label.toLowerCase()}`}
        nextDisabled={!slots[firstSlot.index]}
        onNext={() => navigate(rbPath(clientId, emailId, 'preview'))}
      />

      <SlotImagePicker
        underStepNav
        slotList={slotList} slots={slots}
        onPick={handleImageClick}
        onRemove={(i) => { const next = [...slots]; next[i] = null; save(next) }}
        logoUrl={logoUrl} logoUploading={logoUploading} logoMsg={logoMsg} logoStatus={logoStatus} onLogoFile={handleLogoUpload}
        folders={folders} images={images} generated={generated} loading={loading} error={error}
        folderStack={folderStack} setFolderStack={setFolderStack}
      />
    </div>
  )
}
