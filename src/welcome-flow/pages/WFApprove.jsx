/**
 * Welcome Flow — approve & push (step 5 of a WF email).
 *
 * Same shape and same endpoints as the Weekly Email Campaign's ApprovalPanel:
 * review summary, then save to the database, push to GHL, or a test push.
 * Approve calls push-html-to-ghl (creates or updates a GHL email template,
 * moves it into the client's folder) then notifyChat (non-fatal).
 *
 * The one difference is the API key: the weekly campaign sends it from the
 * browser, Welcome Flow never holds it, so client.ghlApiKey is omitted and
 * push-html-to-ghl resolves it server-side from the location id.
 *
 * Test Push to GHL sends the same rendered email to GHL as a separate "TEST ·"
 * template and saves nothing: no database row, no status change, no Google
 * Chat. It never touches the email's real template, and it goes around the
 * store, because every store change is saved to the database. Repeat test
 * pushes update the same test template, remembered only in this tab.
 */

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { IconCheck, IconFlask, IconDatabase, IconExternalLink, IconArrowBackUp, IconLoader2 } from '@tabler/icons-react'
import { useWelcomeFlowStore } from '../store/welcomeFlowStore'
import { useWfTheme, WfCard, WfButton, WfStepNav, WfHoverTip } from '../components/wfUi'
import { pushHtmlToGHL, notifyChat, wfPushEmail } from '../../lib/api'
import { emailSig } from '../wfStage'
import CopyButton from '../../components/CopyButton'
import OutlookWarning from '../../components/OutlookWarning'

export default function WFApprove() {
  const { clientId, emailId } = useParams()
  const navigate = useNavigate()
  const t = useWfTheme()
  const { getClient, getEmails, updateEmail, ensureClients, ensureEmails, loadingClients, clientsLoaded, loadedEmails } = useWelcomeFlowStore()

  useEffect(() => { ensureClients() }, [ensureClients])
  useEffect(() => { ensureEmails(clientId) }, [ensureEmails, clientId])

  const client = getClient(clientId)
  const email  = (getEmails(clientId) || []).find(e => e.id === emailId)

  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [dbSaving, setDbSaving] = useState(false)
  const [dbMsg, setDbMsg]       = useState('')
  const [dbErr, setDbErr]       = useState('')
  const [done, setDone]       = useState(false)
  const [chatOk, setChatOk]   = useState(true)
  const [previewUrl, setPreviewUrl] = useState('')
  const [testing, setTesting]   = useState(false)
  const [testMsg, setTestMsg]   = useState(null)   // { ok, text, url }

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
            All clients
          </WfButton>
        </WfCard>
      </div>
    )
  }

  const copy = email.copy || {}

  /** Save this email — all three variations plus both HTML versions — into
   *  email_wf_emails. Re-pushing updates the same row rather than adding one. */
  async function handlePushDatabase() {
    setDbSaving(true); setDbErr(''); setDbMsg('')
    try {
      /* Marked before sending, so the row itself records that this version
         went to the database. The status is passed through unchanged: pushing
         to the database says nothing about GHL. */
      const pushMarks = { ...(email.pushMarks || {}), dbAt: new Date().toISOString(), dbSig: emailSig(email) }
      const res = await wfPushEmail({
        clientId:   clientId,
        clientName: client.name,
        position:   email.position,
        week:       email.week ?? null,
        dbId:       email.dbId || null,
        email:      { ...email, pushMarks },
      })
      updateEmail(clientId, emailId, { dbId: res.id, pushMarks, status: email.status })
      setDbMsg(`${res.action === 'updated' ? 'Updated' : 'Saved'}: ${res.variations} variations, ${(res.renderedBytes/1024).toFixed(1)} KB of HTML`)
    } catch (e) {
      setDbErr(e.message)
    } finally {
      setDbSaving(false)
    }
  }

  async function handleApprove() {
    setLoading(true); setError('')
    try {
      const result = await pushHtmlToGHL({
        client: { name: client.name, ghl: { locationId: client.locationId } }, // no ghlApiKey — resolved server side
        renderedHtml:  email.renderedHtml,
        generatedCopy: copy,
        templateId:    email.ghlTemplateId || null,
        locationId:    client.locationId,
        folderId:      client.folderId,
        templateLabel: email.templateLabel || `Email ${email.position}`,
      })
      const pushedAt = new Date().toISOString()
      /* GHL now has this exact version; Approve saves it to the database too. */
      const sig = emailSig(email)
      const pushMarks = { ...(email.pushMarks || {}), ghlAt: pushedAt, ghlSig: sig, dbAt: pushedAt, dbSig: sig }
      updateEmail(clientId, emailId, {
        status: 'pushed',
        ghlTemplateId: result.templateId || email.ghlTemplateId || null,
        pushedAt, pushMarks,
      })

      /* Approving also stores the work, so a client page always has something
         to come back to. Keyed on the week, so a second run of the same week
         replaces that row rather than stacking another one.

         Deliberately non-fatal: the GHL push has already succeeded by this
         point, and failing the whole approve because the database was
         unreachable would misreport what actually happened. The separate Push
         to Database button stays for a manual retry. */
      try {
        const saved = await wfPushEmail({
          clientId,
          clientName: client.name,
          position:   email.position,
          week:       email.week ?? null,
          dbId:       email.dbId || null,
          email: { ...email, status: 'pushed', pushedAt, pushMarks,
                   ghlTemplateId: result.templateId || email.ghlTemplateId || null },
        })
        updateEmail(clientId, emailId, { dbId: saved.id, status: 'pushed' })
      } catch (dbe) {
        console.warn('[WFApprove] GHL push succeeded but the database save did not:', dbe.message)
        setDbErr(`Pushed to GHL, but saving to the database failed: ${dbe.message}`)
      }
      setPreviewUrl(client.folderUrl || result.previewUrl || '')
      try {
        await notifyChat({ clientName: client.name, previewUrl: result.previewUrl, approvedBy: 'Welcome Flow' })
      } catch { setChatOk(false) /* non-fatal — the push already succeeded */ }
      setDone(true)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  /** Push to GHL for a look, nothing saved. See the header. */
  async function handleTestPush() {
    const key = `wf-test-ghl-template:${emailId}`
    let testTemplateId = null
    try { testTemplateId = sessionStorage.getItem(key) } catch { /* storage blocked: a new test template each time */ }
    setTesting(true); setTestMsg(null)
    try {
      const result = await pushHtmlToGHL({
        client: { name: client.name, ghl: { locationId: client.locationId } },
        renderedHtml:  email.renderedHtml,
        generatedCopy: copy,
        templateId:    testTemplateId,
        locationId:    client.locationId,
        folderId:      client.folderId,
        templateLabel: `TEST · ${email.templateLabel || `Email ${email.position}`}`,
      })
      if (result.templateId) { try { sessionStorage.setItem(key, result.templateId) } catch { /* fine */ } }
      setTestMsg({ ok: true, text: 'Test template pushed to GHL. Nothing was saved here.', url: client.folderUrl || result.previewUrl || '' })
    } catch (e) {
      setTestMsg({ ok: false, text: e.message })
    } finally {
      setTesting(false)
    }
  }

  const value = (v) => v || <span className="ap-empty">Not set</span>
  const spin = <IconLoader2 size={18} stroke={2} aria-hidden="true" style={{ animation: 'hgm-spin 1s linear infinite' }} />

  if (done) {
    return (
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px' }}>
        <div className="hgm-card ap-result">
          <span className="ap-result-icon ap-result-ok"><IconCheck size={20} stroke={2.5} aria-hidden="true" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="ap-result-title">Pushed to the database and GHL</h2>
            <p className="hgm-hint">{chatOk ? 'Google Chat has been notified.' : "The Google Chat message didn't send, so let the team know yourself."}</p>
          </div>
          <button type="button" className="hgm-btn hgm-btn-secondary" onClick={() => navigate(`/welcome-flow/${clientId}`)}>
            Back to {client.name}
          </button>
          {previewUrl && (
            <a href={previewUrl} target="_blank" rel="noopener noreferrer" className="hgm-btn hgm-btn-primary">
              Open in GHL <IconExternalLink size={18} stroke={2} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    )
  }

  if (email.status === 'needs_update') {
    return (
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 24px' }}>
        <div className="hgm-card ap-result">
          <span className="ap-result-icon"><IconArrowBackUp size={20} stroke={2} aria-hidden="true" /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="ap-result-title">Sent back for revision</h2>
            <p className="hgm-hint">{email.reviewNotes ? `Notes: ${email.reviewNotes}` : 'No notes added.'}</p>
          </div>
          <button type="button" className="hgm-btn hgm-btn-secondary" onClick={() => updateEmail(clientId, emailId, { status: 'ready' })}>Re-open</button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '28px 24px 64px' }}>
      <WfStepNav email={email} step={5} backLabel="Preview" onBack={() => navigate(`/welcome-flow/${clientId}/email/${emailId}/preview`)} />

      <div className="ap-stack">
        <div className="hgm-card">
          <dl className="ap-summary">
            <dt>Client</dt><dd>{value(client.name)}</dd><span />
            <dt>Subject</dt><dd>{value(copy.subjectLine)}</dd><CopyButton text={copy.subjectLine} />
            <dt>Preview</dt><dd>{value(copy.previewText)}</dd><CopyButton text={copy.previewText} />
            <dt>Button</dt><dd>{value(copy.ctaText)}</dd><span />
          </dl>
        </div>

        <OutlookWarning html={email.renderedHtml} style={{ marginTop: 0 }} />

        {!email.renderedHtml && (
          <div className="hgm-notice hgm-notice-error">No rendered preview yet. Open the preview and let it load before pushing.</div>
        )}
        {error && <div className="hgm-notice hgm-notice-error" role="alert">{error}</div>}

        {/* Test on the left; the two real saves on the right, the main one last */}
        <div className="ap-actions ap-actions-split">
          <WfHoverTip id="wf-test-push-tip" text="Sends a TEST copy to GHL. Nothing is saved.">
            <button type="button" className="hgm-btn hgm-btn-secondary" onClick={handleTestPush}
              disabled={testing || loading || !email.renderedHtml} aria-describedby="wf-test-push-tip">
              {testing ? spin : <IconFlask size={18} stroke={2} aria-hidden="true" />} {testing ? 'Pushing test…' : 'Test push to GHL'}
            </button>
          </WfHoverTip>
          <div className="ap-actions">
            <WfHoverTip id="wf-db-push-tip" text={`Saves all ${(email.variations || []).length || 0} variations and the HTML to the database only, not GHL. You can then view it in the client portal.`}>
              <button type="button" className="hgm-btn hgm-btn-secondary" onClick={handlePushDatabase}
                disabled={dbSaving} aria-describedby="wf-db-push-tip">
                {dbSaving ? spin : <IconDatabase size={18} stroke={2} aria-hidden="true" />} {dbSaving ? 'Saving…' : 'Push to database'}
              </button>
            </WfHoverTip>
            <WfHoverTip id="wf-push-both-tip" text="Saves to the database and pushes to GHL.">
              <button type="button" className="hgm-btn hgm-btn-primary" onClick={handleApprove}
                disabled={loading || !email.renderedHtml} aria-describedby="wf-push-both-tip">
                {loading ? spin : <IconCheck size={18} stroke={2.5} aria-hidden="true" />} {loading ? 'Pushing…' : 'Push to database and GHL'}
              </button>
            </WfHoverTip>
          </div>
        </div>

        {(dbMsg || dbErr || testMsg) && (
          <div className="ap-status">
            {dbMsg && <span className="hgm-hint hgm-hint-ok">{dbMsg}</span>}
            {dbErr && <span className="hgm-hint hgm-hint-error">{dbErr}</span>}
            {testMsg && (
              <span className={`hgm-hint ${testMsg.ok ? 'hgm-hint-ok' : 'hgm-hint-error'}`}>
                {testMsg.text}
                {testMsg.ok && testMsg.url && <> <a href={testMsg.url} target="_blank" rel="noopener noreferrer" className="hgm-link">Open in GHL</a></>}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
