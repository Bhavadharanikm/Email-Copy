/**
 * campaignStore.js
 * Global state for the active campaign being built.
 * Uses Zustand with localStorage persistence — state survives navigation
 * and is only cleared when the user explicitly clicks "+ New Campaign".
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const INITIAL_STATE = {
  // Step 1 — client
  selectedClient: null,

  // Step 1 — GHL template (URL pasted by user, ID + locationId extracted)
  templateUrl: '',
  templateId:  '',
  locationId:  '',

  // Step 1 — GHL folder (URL pasted by user, folderId extracted)
  folderUrl: '',
  folderId:  '',

  // Step 1 — the client's website: saved per client, and the CTA URL when the copy has none
  websiteUrl: '',

  // Step 2 — free-text prompt sent directly to n8n
  prompt: '',

  // Step 3 — all variations returned by n8n (array of 3)
  variations: [],
  selectedVariation: 0,

  // The active copy — starts as variation[0], editable after selection
  generatedCopy: {
    subjectLine:     '',
    previewText:     '',
    headlineText:    '',
    subhead:         '',
    bodyText:        '',
    bodyBlock2Title: '',
    bodyBlock2:      '',
    ctaText:         '',
    ctaUrl:          '',
    closingLine:     '',
  },

  // Step 4 — images
  selectedImages: [],

  // Step 4b — AI template recommendation
  headerStyle:      1,   // 1–4
  imageStyle:       2,   // 1–4
  aiReasoning:      '',
  aiRecommendDone:  false,

  // Step 4c — selected template label (e.g. "Week 1", "Week 2")
  templateLabel: '',

  // Step 5 — rendered HTML
  renderedHtml:   '',
  generatedUrls:  {},   // { [templateId]: { hero, sec, ter, btn, ... } } — the baked PNGs, kept so an email reopens with them
  imageGenHtml:   '',   // html2image.net assembled email — persists across nav

  // Step 6 — approval
  approvalStatus: 'pending',
  approvalNotes:  '',

  // Step 7 — push result
  ghlPushResult: null,

  // Footer data fetched from brand board sheet
  clientFooter: null,

  // Step 4 — which template the preview was on, and its Adjust Design values,
  // so going back a step or reopening a saved email puts them back
  previewTemplateId: null,
  editorSettings:    null,

  // The saved copy of this email in weekly_emails (weekly-data), once saved
  weeklyEmailId:   null,
  weeklyEmailCode: '',
  weeklySavedAt:   null,

  // UI state — NOT persisted (always reset on page load)
  currentStep:  1,
  isGenerating: false,
  isSaving:     false,
  error:        null,
}

/* What a saved email keeps: the whole draft, minus UI flags and the record's
   own id. The client's GHL key never goes into the database; it is looked up
   again from the client list when the email is opened. */
export const DRAFT_KEYS = [
  'selectedClient', 'templateUrl', 'templateId', 'locationId', 'folderUrl', 'folderId', 'websiteUrl',
  'prompt', 'variations', 'selectedVariation', 'generatedCopy', 'selectedImages',
  'headerStyle', 'imageStyle', 'aiReasoning', 'aiRecommendDone', 'templateLabel',
  'generatedUrls', 'imageGenHtml', 'approvalStatus', 'approvalNotes', 'ghlPushResult',
  'previewTemplateId', 'editorSettings', 'currentStep',
]  // clientFooter is not persisted: it is fetched fresh from the sheet on every preview mount
export function pickDraft(state) {
  const out = {}
  for (const k of DRAFT_KEYS) if (state[k] !== undefined) out[k] = state[k]
  if (out.selectedClient) { const { ghlApiKey, ...client } = out.selectedClient; out.selectedClient = client }
  return out
}

export const useCampaignStore = create(
  persist(
    (set) => ({
      ...INITIAL_STATE,

      // Actions
      setClient:         (client)   => set((s) => ({
        selectedClient: client,
        // Seed locationId from the sheet so images load without needing a template URL
        locationId: s.locationId || client?.ghl?.locationId || '',
      })),
      setTemplateUrl:    (url)      => {
        // Extract templateId (24-char hex) and locationId from GHL URL
        const templateMatch  = url.match(/([a-f0-9]{24})/i)
        const locationMatch  = url.match(/\/location\/([A-Za-z0-9]+)/)
        set({
          templateUrl: url,
          templateId:  templateMatch ? templateMatch[1] : '',
          locationId:  locationMatch ? locationMatch[1] : '',
        })
      },
      setFolderUrl:      (url)      => {
        // Extract folderId from GHL folder URL
        // Handles: ?folderId=abc123  OR  /folders/abc123  OR  /folder/abc123
        const qsMatch      = url.match(/[?&]folderId=([A-Za-z0-9_-]+)/)
        const pathMatch    = url.match(/\/folders?\/([A-Za-z0-9_-]+)/)
        const folderId     = (qsMatch || pathMatch)?.[1] || ''
        // Also extract locationId from folder URL as fallback
        const locationMatch = url.match(/\/location\/([A-Za-z0-9]+)/)
        const locFromFolder = locationMatch?.[1] || ''
        set((s) => ({
          folderUrl: url,
          folderId,
          // Use locationId from folder URL only if no template URL has set it yet
          locationId: s.locationId || locFromFolder,
        }))
      },
      setPrompt:         (prompt)   => set({ prompt }),
      setWebsiteUrl:     (websiteUrl) => set({ websiteUrl }),
      /* A variation with no CTA URL links to the client's website. */
      setVariations:     (variations) => set((s) => {
        const site = (s.websiteUrl || '').trim()
        const filled = site ? variations.map(v => (v && !String(v.ctaUrl || '').trim() ? { ...v, ctaUrl: site } : v)) : variations
        return { variations: filled, selectedVariation: 0, generatedCopy: filled[0] || {} }
      }),
      pickVariation:     (index)    => set((s) => ({
        selectedVariation: index,
        generatedCopy: { ...s.variations[index] },
      })),
      /* Edits land in the chosen variation too, so step 2 and the preview never
         show different copy, and a saved draft reopens with the edited text. */
      setGeneratedCopy:  (copy)     => set((s) => ({
        generatedCopy: copy,
        variations: s.variations.map((v, i) => i === s.selectedVariation ? { ...v, ...copy } : v),
      })),
      updateVariation:   (index, field, value) => set((s) => ({
        variations: s.variations.map((v, i) => i === index ? { ...v, [field]: value } : v),
        ...(index === s.selectedVariation ? { generatedCopy: { ...s.generatedCopy, [field]: value } } : {}),
      })),
      setSelectedImages: (images)   => set({ selectedImages: images }),
      setTemplateStyle:  ({ headerStyle, imageStyle, aiReasoning, boldedCopy }) =>
        set((s) => ({
          headerStyle,
          imageStyle,
          aiReasoning,
          aiRecommendDone: true,
          // Merge bolded copy fields over the existing generatedCopy
          generatedCopy: {
            ...s.generatedCopy,
            ...(boldedCopy || {}),
          },
        })),
      setHeaderStyle:    (v) => set({ headerStyle: v }),
      setImageStyle:     (v) => set({ imageStyle: v }),
      setTemplateLabel:  (label)    => set({ templateLabel: label }),
      setRenderedHtml:   (html)     => set({ renderedHtml: html }),
      setImageGenHtml:   (html)     => set({ imageGenHtml: html }),
      setApproval:       (status, notes) => set({ approvalStatus: status, approvalNotes: notes }),
      setGhlPushResult:  (result)   => set({ ghlPushResult: result }),
      setClientFooter:   (footer)   => set({ clientFooter: footer }),
      setStep:           (step)     => set({ currentStep: step }),
      setGenerating:     (val)      => set({ isGenerating: val }),
      setSaving:         (val)      => set({ isSaving: val }),
      setError:          (err)      => set({ error: err }),

      // Only called when user explicitly clicks "+ New Campaign"
      resetCampaign: () => set(INITIAL_STATE),

      /* A saved email opened from Saved emails replaces the whole draft. */
      loadSavedEmail: ({ id, code, updatedAt, state, renderedHtml, client }) => set(() => {
        const draft = pickDraft(state || {})
        /* Emails saved before edits were written back to the variation: the
           preview's copy is the edited one, so put it into the chosen variation. */
        const sel = draft.selectedVariation ?? 0
        if (Array.isArray(draft.variations) && draft.variations[sel] && draft.generatedCopy && Object.keys(draft.generatedCopy).length) {
          draft.variations = draft.variations.map((v, i) => i === sel ? { ...v, ...draft.generatedCopy } : v)
        }
        return {
        ...INITIAL_STATE,
        ...draft,
        ...(client ? { selectedClient: client } : {}),
        renderedHtml:    renderedHtml || state?.renderedHtml || '',
        weeklyEmailId:   id,
        weeklyEmailCode: code,
        weeklySavedAt:   updatedAt || null,
        currentStep:     state?.currentStep || 4,
        }
      }),
      markSaved: ({ id, code, updatedAt }) => set({ weeklyEmailId: id, weeklyEmailCode: code, weeklySavedAt: updatedAt || new Date().toISOString() }),
    }),
    {
      name: 'hgm-campaign-v2',  // localStorage key (v2 clears old stale client config)
      // Don't persist transient UI state
      partialize: (state) => {
        const { isGenerating, isSaving, error, ...rest } = state
        return rest
      },
    }
  )
)
