import type { InsuranceDocument } from '@/types'
import { getDocumentById, updateDocument, saveExtractedData } from './storage'
import { extractInsuranceData } from './extraction'
import { analyzeImageQuality } from './scanQuality'

async function processPDFFileFromUrl(fileUrl: string, fileName: string): Promise<string> {
  const response = await fetch(fileUrl)
  const blob = await response.blob()
  const file = new File([blob], fileName, { type: 'application/pdf' })
  
  const { getDocument } = await import('pdfjs-dist')
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()
  
  const pdf = await getDocument({ data: await file.arrayBuffer() }).promise
  let fullText = ''
  
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 2 })
    
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    canvas.height = viewport.height
    canvas.width = viewport.width
    
    if (!context) throw new Error('Failed to get canvas context')
    
    await page.render({ canvasContext: context, viewport, canvas }).promise
    
    const imageBase64 = canvas.toDataURL('image/png').split(',')[1]
    const { createWorker } = await import('tesseract.js')
    const worker = await createWorker('eng')
    const result = await worker.recognize(`data:image/png;base64,${imageBase64}`)
    fullText += `\n--- Page ${pageNum} ---\n${result.data.text}\n`
  }
  
  return fullText.trim() || 'No text extracted from PDF'
}

async function processImageFileFromUrl(fileUrl: string): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng')
  const result = await worker.recognize(fileUrl)
  return result.data.text
}

export interface RetryConfig {
  maxRetries: number
  baseDelay: number
  backoffMultiplier: number
}

export interface RetryState {
  attempt: number
  lastAttempt: string | null
  nextRetryAt: string | null
  status: 'idle' | 'scheduled' | 'in_progress' | 'completed' | 'failed'
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  baseDelay: 2000,
  backoffMultiplier: 2,
}

export function calculateRetryDelay(
  attempt: number,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): number {
  return config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1)
}

export function getNextRetryTime(
  attempt: number,
  config: RetryConfig = DEFAULT_RETRY_CONFIG
): Date {
  const delay = calculateRetryDelay(attempt, config)
  return new Date(Date.now() + delay)
}

export function canRetry(attempt: number, maxRetries: number = 3): boolean {
  return attempt < maxRetries
}

export function getRetryState(doc: InsuranceDocument): RetryState {
  const now = new Date()
  const lastAttempt = doc.last_retry_at ? new Date(doc.last_retry_at) : null
  const nextRetry = doc.next_retry_at ? new Date(doc.next_retry_at) : null

  let status: RetryState['status'] = 'idle'
  
  if (doc.status === 'failed') {
    if (nextRetry && nextRetry > now) {
      status = 'scheduled'
    } else if (doc.retry_count !== undefined && doc.retry_count < (doc.max_retries || 3)) {
      status = 'idle'
    } else {
      status = 'failed'
    }
  } else if (doc.status === 'processing' && doc.retry_count !== undefined && doc.retry_count > 0) {
    status = 'in_progress'
  } else if (doc.status === 'completed') {
    status = 'completed'
  }

  return {
    attempt: doc.retry_count || 0,
    lastAttempt: lastAttempt?.toISOString() || null,
    nextRetryAt: nextRetry?.toISOString() || null,
    status,
  }
}

export async function retryDocument(
  documentId: string,
  onProgress?: (progress: number) => void
): Promise<{ success: boolean; error?: string }> {
  const doc = await getDocumentById(documentId)
  
  if (!doc) {
    return { success: false, error: 'Document not found' }
  }

  if (doc.status !== 'failed') {
    return { success: false, error: 'Document is not in failed state' }
  }

  const maxRetries = doc.max_retries || 3
  const currentAttempt = doc.retry_count || 0

  if (!canRetry(currentAttempt, maxRetries)) {
    return { success: false, error: `Maximum retry attempts (${maxRetries}) reached` }
  }

  await updateDocument(documentId, {
    status: 'processing',
    retry_count: currentAttempt + 1,
    last_retry_at: new Date().toISOString(),
  })

    try {
      onProgress?.(10)

      let ocrText = ''
      
      if (doc.file_type === 'pdf') {
        ocrText = await processPDFFileFromUrl(doc.file_url, doc.file_name)
      } else {
        ocrText = await processImageFileFromUrl(doc.file_url)
      }

      onProgress?.(60)

    if (doc.file_type !== 'pdf') {
      const qualityResult = await analyzeImageQuality(doc.file_url)
      if (qualityResult.overallScore < 30) {
        console.warn(`Document quality is poor: ${qualityResult.issues.map(i => i.message).join(', ')}`)
      }
    }

    const extracted = extractInsuranceData(ocrText, doc.id)
    
    if (extracted.confidence_score === null) {
      extracted.confidence_score = 0.7
    }

    await saveExtractedData(extracted)
    
    onProgress?.(90)

    await updateDocument(documentId, {
      status: 'completed',
      ocr_text: ocrText,
      raw_text: ocrText,
      processed_at: new Date().toISOString(),
      error_message: null,
      next_retry_at: null,
    })

    onProgress?.(100)

    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const newAttempt = currentAttempt + 1
    
    if (canRetry(newAttempt, maxRetries)) {
      const nextRetry = getNextRetryTime(newAttempt)
      
      await updateDocument(documentId, {
        status: 'failed',
        error_message: errorMessage,
        retry_count: newAttempt,
        last_retry_at: new Date().toISOString(),
        next_retry_at: nextRetry.toISOString(),
      })
      
      return { 
        success: false, 
        error: `Retry ${newAttempt}/${maxRetries} failed: ${errorMessage}. Next retry at ${nextRetry.toLocaleTimeString()}` 
      }
    } else {
      await updateDocument(documentId, {
        status: 'failed',
        error_message: `All ${maxRetries} retries failed. Last error: ${errorMessage}`,
        retry_count: newAttempt,
        last_retry_at: new Date().toISOString(),
        next_retry_at: null,
      })
      
      return { success: false, error: `All ${maxRetries} retry attempts failed: ${errorMessage}` }
    }
  }
}

export async function retryAllFailed(
  documents: InsuranceDocument[],
  onProgress?: (completed: number, total: number) => void
): Promise<{ succeeded: number; failed: number; results: { docId: string; success: boolean; error?: string }[] }> {
  const failedDocs = documents.filter(d => d.status === 'failed')
  const results: { docId: string; success: boolean; error?: string }[] = []
  let succeeded = 0
  let failed = 0

  for (let i = 0; i < failedDocs.length; i++) {
    const doc = failedDocs[i]
    const retryResult = await retryDocument(doc.id)
    
    results.push({
      docId: doc.id,
      success: retryResult.success,
      error: retryResult.error,
    })

    if (retryResult.success) {
      succeeded++
    } else {
      failed++
    }

    onProgress?.(i + 1, failedDocs.length)

    if (i < failedDocs.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  return { succeeded, failed, results }
}

export function formatRetryInfo(doc: InsuranceDocument): string {
  const state = getRetryState(doc)
  
  if (state.status === 'completed') {
    return 'Completed successfully'
  }
  
  if (state.status === 'idle') {
    if (state.attempt > 0) {
      return `Ready to retry (attempt ${state.attempt + 1}/${doc.max_retries || 3})`
    }
    return 'Ready to retry'
  }
  
  if (state.status === 'scheduled') {
    const nextRetry = state.nextRetryAt ? new Date(state.nextRetryAt) : null
    if (nextRetry) {
      const minutes = Math.ceil((nextRetry.getTime() - Date.now()) / 60000)
      if (minutes > 0) {
        return `Retry scheduled in ${minutes} minute(s)`
      }
      return 'Retry available now'
    }
  }
  
  if (state.status === 'in_progress') {
    return 'Retrying...'
  }
  
  if (state.status === 'failed') {
    return `Max retries (${doc.max_retries || 3}) reached`
  }
  
  if (doc.error_message) {
    return `Error: ${doc.error_message}`
  }
  
  return 'Unknown status'
}
