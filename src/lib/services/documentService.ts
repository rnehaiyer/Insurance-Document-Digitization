import type { InsuranceDocument, ExtractedData } from '@/types'
import { 
  getDocuments, 
  updateDocument, 
  deleteDocument,
  getExtractedData,
  getAllExtractedData
} from '../storage'
import { processFile } from '../ocr'
import { checkForDuplicate, findDuplicates, type DuplicateCheck } from '../duplicateDetection'
import { analyzeImageQuality, getQualityThreshold, type ScanQualityResult } from '../scanQuality'
import { retryDocument, retryAllFailed, getRetryState, formatRetryInfo, type RetryState } from '../retry'

export * from '../storage'
export * from '../ocr'
export * from '../duplicateDetection'
export * from '../scanQuality'
export * from '../retry'

export interface ProcessingOptions {
  skipDuplicateCheck?: boolean
  skipQualityCheck?: boolean
  maxRetries?: number
}

export interface ProcessedDocument {
  document: InsuranceDocument
  extracted: ExtractedData | null
  duplicateCheck?: DuplicateCheck
  qualityResult?: ScanQualityResult
}

export class DocumentService {
  private userId: string

  constructor(userId: string = 'demo-user') {
    this.userId = userId
  }

  async uploadDocument(
    file: File,
    onProgress?: (progress: number) => void,
    options?: ProcessingOptions
  ): Promise<{ 
    success: boolean 
    result?: ProcessedDocument 
    error?: string 
    duplicate?: DuplicateCheck
  }> {
    const startTime = Date.now()

    if (!options?.skipDuplicateCheck) {
      const duplicateCheck = await checkForDuplicate(file, this.userId)
      
      if (duplicateCheck.isDuplicate && duplicateCheck.similarity >= 95) {
        return {
          success: false,
          error: duplicateCheck.message,
          duplicate: duplicateCheck,
        }
      }

      if (duplicateCheck.isDuplicate && duplicateCheck.similarity >= 75) {
        console.warn(`Duplicate detected: ${duplicateCheck.message}`)
      }
    }

    const result = await processFile(file, onProgress)

    if (result.error && !options?.skipQualityCheck) {
      const qualityResult = await analyzeImageQuality(result.document.file_url)
      
      await updateDocument(result.document.id, {
        quality_score: qualityResult.overallScore,
        quality_issues: qualityResult.issues.map(i => i.message),
      })
    }

    const processingTime = Date.now() - startTime
    await updateDocument(result.document.id, {
      processing_time_ms: processingTime,
    })

    const extracted = result.extracted ? await getExtractedData(result.document.id) : null

    return {
      success: !result.error,
      result: {
        document: result.document,
        extracted,
      },
      error: result.error,
    }
  }

  async uploadDocuments(
    files: File[],
    onFileProgress?: (fileName: string, progress: number) => void,
    onOverallProgress?: (completed: number, total: number) => void,
    options?: ProcessingOptions
  ): Promise<{ succeeded: number; failed: number; results: ProcessedDocument[] }> {
    const results: ProcessedDocument[] = []
    let succeeded = 0
    let failed = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      const result = await this.uploadDocument(
        file,
        (progress) => onFileProgress?.(file.name, progress),
        options
      )

      if (result.success) {
        succeeded++
        if (result.result) {
          results.push(result.result)
        }
      } else {
        failed++
      }

      onOverallProgress?.(i + 1, files.length)
    }

    return { succeeded, failed, results }
  }

  async getDocumentWithDetails(id: string): Promise<{
    document: InsuranceDocument | null
    extracted: ExtractedData | null
    retryState: RetryState | null
    qualityWarnings: string[]
  }> {
    const docs = await getDocuments(this.userId)
    const document = docs.find(d => d.id === id) || null
    
    if (!document) {
      return {
        document: null,
        extracted: null,
        retryState: null,
        qualityWarnings: [],
      }
    }

    const extracted = await getExtractedData(id)
    const retryState = getRetryState(document)
    
    const qualityWarnings: string[] = []
    if (extracted?.confidence_score !== null && extracted?.confidence_score !== undefined) {
      const threshold = getQualityThreshold(extracted.confidence_score, Object.keys(extracted).filter(k => extracted[k as keyof ExtractedData]).length)
      qualityWarnings.push(...threshold.warnings)
    }
    if (document.quality_issues && document.quality_issues.length > 0) {
      qualityWarnings.push(...document.quality_issues)
    }

    return {
      document,
      extracted,
      retryState,
      qualityWarnings,
    }
  }

  async getAllDocumentsWithDetails(): Promise<{
    documents: (InsuranceDocument & { extracted?: ExtractedData | null; retryState?: RetryState })[]
    stats: {
      total: number
      processed: number
      pending: number
      failed: number
      duplicates: number
    }
  }> {
    const docs = await getDocuments(this.userId)
    const allExtracted = await getAllExtractedData(this.userId)
    
    const documents = await Promise.all(
      docs.map(async (doc) => {
        const extracted = allExtracted.find(e => e.document_id === doc.id)
        const retryState = doc.status === 'failed' ? getRetryState(doc) : undefined
        
        return {
          ...doc,
          extracted,
          retryState,
        }
      })
    )

    const stats = {
      total: docs.length,
      processed: docs.filter(d => d.status === 'completed').length,
      pending: docs.filter(d => d.status === 'pending' || d.status === 'processing').length,
      failed: docs.filter(d => d.status === 'failed').length,
      duplicates: docs.filter(d => d.is_duplicate).length,
    }

    return { documents, stats }
  }

  async retryFailedDocument(documentId: string, onProgress?: (progress: number) => void): Promise<{
    success: boolean
    error?: string
  }> {
    return retryDocument(documentId, onProgress)
  }

  async retryAllFailedDocuments(
    onProgress?: (completed: number, total: number) => void
  ): Promise<{
    succeeded: number
    failed: number
  }> {
    const docs = await getDocuments(this.userId)
    const result = await retryAllFailed(docs, onProgress)
    return {
      succeeded: result.succeeded,
      failed: result.failed,
    }
  }

  async findDocumentDuplicates(): Promise<{
    duplicates: { doc1: InsuranceDocument; doc2: InsuranceDocument; similarity: number }[]
  }> {
    const duplicates = await findDuplicates(this.userId)
    return { duplicates }
  }

  async deleteDocument(id: string): Promise<boolean> {
    return deleteDocument(id)
  }

  getRetryInfo(doc: InsuranceDocument): string {
    return formatRetryInfo(doc)
  }
}

export const documentService = new DocumentService()
