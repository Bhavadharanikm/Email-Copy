/**
 * Welcome Flow — images (step 3 of a WF email).
 *
 * Same shape as the Weekly Email Campaign's ImagePicker: named slots down the
 * left, the client's GHL media library on the right, click to fill the next
 * empty slot. Five slots — one hero, four subs — plus the logo, which lives
 * here in the weekly campaign too.
 *
 * The one difference is how the media library is reached. The weekly campaign
 * passes the GHL key from the browser; Welcome Flow never holds it, so it sends
 * only the location and fetch-ghl-images / upload-logo resolve the key server
 * side from Email_Client_API.
 */

import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { IconArrowLeft } from '@tabler/icons-react'
import { useWelcomeFlowStore } from '../store/welcomeFlowStore'
import { newDesignsFor } from '../designWall'
import WFImagesClassic from '../classic/WFImagesClassic'
import { useWfTheme, WfCard, WfButton, WfStepNav } from '../components/wfUi'
import { wfImageSlots, WF_IMAGE_POSITIONS } from '../wfImageSlots'
import { fetchGhlImages, uploadLogo, analyzeImageFocal } from '../../lib/api'
import SlotImagePicker from '../../components/SlotImagePicker'


function WFImagesNew() {
  const { clientId, emailId } = useParams()
  const navigate = useNavigate()
  const t = useWfTheme()
  const { getClient, getEmails, updateEmail, updateClient, ensureClients, ensureEmails, loadingClients, clientsLoaded, loadedEmails } = useWelcomeFlowStore()

  // clients are not persisted — refetch after a reload on this deep route
  useEffect(() => { ensureClients() }, [ensureClients])
  useEffect(() => { ensureEmails(clientId) }, [ensureEmails, clientId])

  const client = getClient(clientId)
  const email  = (getEmails(clientId) || []).find(e => e.id === emailId)
  /* The slots this email actually uses, at the positions its template reads.
     The full six-position list is still what is saved, so a photo chosen for
     a slot this email does not show is kept rather than thrown away. */
  const slotList  = wfImageSlots(email?.week, email?.copy)
  const positions = slotList.map(x => x.index)

  const [folders, setFolders] = useState([])
  const [images,  setImages]  = useState([])
  const [generated, setGenerated] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const [folderStack, setFolderStack] = useState([])
  const activeFolder = folderStack[folderStack.length - 1] ?? null

  const [slots, setSlots] = useState(() => Array(WF_IMAGE_POSITIONS).fill(null))

  const [logoUrl, setLogoUrl]             = useState('')
  const [logoUploading, setLogoUploading] = useState(false)
  const [logoMsg, setLogoMsg]             = useState('')
  const [logoStatus, setLogoStatus]       = useState('')

  const locationId = client?.locationId

  useEffect(() => { setLogoUrl(client?.logoUrl || '') }, [client?.logoUrl])

  useEffect(() => {
    if (!email) return
    const saved = email.selectedImages || []
    setSlots(Array.from({ length: WF_IMAGE_POSITIONS }, (_, i) => saved[i] ?? null))
  }, [email?.id])   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!locationId) { setError('This client has no GHL location.'); setLoading(false); return }
    setError(null)
    setLoading(true)
    // no apiKey — the function resolves it from the location
    fetchGhlImages({ locationId, folderId: activeFolder?.id })
      .then(d => { setFolders(d.folders || []); setImages(d.images || []); setGenerated(d.generated || []) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [locationId, activeFolder?.id])

  const save = useCallback((next) => {
    setSlots(next)
    updateEmail(clientId, emailId, { selectedImages: next })
  }, [clientId, emailId, updateEmail])

  function handleImageClick(img) {
    const at = positions.find(i => slots[i]?.id === img.id)
    if (at !== undefined) { const next = [...slots]; next[at] = null; save(next); return }

    const empty = positions.find(i => !slots[i])
    if (empty === undefined) return
    const next = [...slots]; next[empty] = img; save(next)

    // enrich with a focal point in the background — default centring is fine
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
      // no apiKey — resolved server side from the location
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

  /* Still fetching: the client list, or this client's emails from the database.
     Not the 'not found' screen — that is only right once loading has finished. */
  if (!clientsLoaded || loadingClients || (client && !email && !loadedEmails[clientId])) {
    return (
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px' }}>
        <WfCard style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: t.muted }}>Loading…</div>
        </WfCard>
      </div>
    )
  }

  if (!client || !email) {
    return (
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px' }}>
        <WfCard style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: t.text }}>That email no longer exists</div>
          <WfButton variant="ghost" style={{ marginTop: 14 }} onClick={() => navigate('/welcome-flow')}>
            <IconArrowLeft size={15} /> All clients
          </WfButton>
        </WfCard>
      </div>
    )
  }

  const firstSlot   = slotList[0]

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '28px 24px 64px' }}>
      <WfStepNav
        email={email} step={3}
        backLabel="Copy"
        onBack={() => navigate(`/welcome-flow/${clientId}/email/${emailId}/copy`)}
        nextLabel={slots[firstSlot.index] ? 'Next: Preview' : `Pick the ${firstSlot.label.toLowerCase()}`}
        nextDisabled={!slots[firstSlot.index]}
        onNext={() => navigate(`/welcome-flow/${clientId}/email/${emailId}/preview`)}
      />

      <SlotImagePicker
        underStepNav
        slotList={slotList} slots={slots}
        onPick={handleImageClick}
        onRemove={(i) => { const next = [...slots]; next[i] = null; save(next) }}
        logoUrl={logoUrl} logoUploading={logoUploading} logoMsg={logoMsg} logoStatus={logoStatus} onLogoFile={handleLogoUpload}
        folders={folders} images={images} generated={generated} loading={loading} error={error}
        folderStack={folderStack} setFolderStack={setFolderStack} locationId={locationId}
      />
    </div>
  )
}

/* The design wall: a client Pooja has not opened up to the December 2026 designs gets
   today's live page, unchanged (see designWall.js). Nothing renders until the client
   list has loaded, so neither page can save anything for the wrong client. */
export default function WFImages() {
  const { clientId } = useParams()
  const { getClient, ensureClients, clientsLoaded } = useWelcomeFlowStore()
  useEffect(() => { ensureClients() }, [ensureClients])
  if (!clientsLoaded) return <div data-designs="waiting" style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px', fontSize: 13, color: '#667085', textAlign: 'center' }}>Loading…</div>
  const client = getClient(clientId)
  return newDesignsFor(client) ? <div data-designs="new"><WFImagesNew /></div> : <div data-designs="classic"><WFImagesClassic /></div>
}
