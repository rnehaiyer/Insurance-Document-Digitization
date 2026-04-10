import { createWorker } from 'tesseract.js'
import type { Worker } from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist'
import JSZip from 'jszip'
import type { InsuranceDocument, ExtractedData } from '@/types'
import { extractInsuranceData } from './extraction'
import { saveDocument, updateDocument, saveExtractedData } from './storage'
import { analyzeImageQuality } from './scanQuality'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

export interface ProcessingResult {
  document: InsuranceDocument
  extracted: ExtractedData | null
  error?: string
}

let worker: Worker | null = null

async function getWorker(): Promise<Worker> {
  if (!worker) {
    worker = await createWorker('eng', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`)
        }
      },
    })
  }
  return worker
}

async function extractTextFromImage(imageBase64: string): Promise<{ text: string; confidence: number }> {
  const w = await getWorker()
  const response = await fetch(`data:image/png;base64,${imageBase64}`)
  const blob = await response.blob()
  const result = await w.recognize(blob)
  
  return {
    text: result.data.text,
    confidence: result.data.confidence / 100,
  }
}

async function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(',')[1]
        const result = await extractTextFromImage(base64)
        resolve(result.text)
      } catch (error) {
        reject(error)
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

async function processPDFFile(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  
  let fullText = ''
  
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: 2 })
    
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    canvas.height = viewport.height
    canvas.width = viewport.width
    
    if (!context) {
      throw new Error('Failed to get canvas context')
    }
    
    await page.render({ canvasContext: context, viewport, canvas }).promise
    
    const imageBase64 = canvas.toDataURL('image/png').split(',')[1]
    
    try {
      const result = await extractTextFromImage(imageBase64)
      fullText += `\n--- Page ${pageNum} ---\n${result.text}\n`
    } catch (error) {
      console.error(`Error processing page ${pageNum}:`, error)
    }
  }
  
  return fullText.trim() || 'No text extracted from PDF'
}

export async function processFile(file: File, onProgress?: (progress: number) => void): Promise<ProcessingResult> {
  const userId = 'demo-user'
  const fileType = file.type === 'application/pdf' ? 'pdf' : 
                   file.name.toLowerCase().endsWith('.zip') ? 'zip' : 'image'
  
  onProgress?.(10)
  
  const fileUrl = URL.createObjectURL(file)
  
  const doc = await saveDocument({
    user_id: userId,
    file_name: file.name,
    file_url: fileUrl,
    file_type: fileType,
    status: 'processing',
    ocr_text: null,
    raw_text: null,
    processed_at: null,
    error_message: null,
  })
  
  onProgress?.(30)
  
  let ocrText = ''
  
  try {
    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.zip')) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file)
        const pdfFiles: { name: string; text: string }[] = []
        
        const zipFiles = Object.keys(zip.files).filter(f => f.toLowerCase().endsWith('.pdf'))
        let processed = 0
        
        for (const zipPath of zipFiles) {
          const fileData = zip.files[zipPath]
          const pdfBlob = await fileData.async('blob')
          const pdfFile = new File([pdfBlob], zipPath.split('/').pop() || 'document.pdf', { type: 'application/pdf' })
          
          const text = await processPDFFile(pdfFile)
          pdfFiles.push({ name: zipPath, text })
          
          processed++
          onProgress?.(30 + Math.round((processed / zipFiles.length) * 40))
        }
        
        ocrText = pdfFiles.map(p => `--- ${p.name} ---\n${p.text}`).join('\n\n')
      } else {
        ocrText = await processPDFFile(file)
      }
    } else {
      ocrText = await processImageFile(file)
    }
    
    onProgress?.(80)
    
    await updateDocument(doc.id, {
      status: 'completed',
      ocr_text: ocrText,
      raw_text: ocrText,
      processed_at: new Date().toISOString(),
    })
    
    let qualityResult = null
    if (file.type.startsWith('image/')) {
      try {
        qualityResult = await analyzeImageQuality(fileUrl)
        await updateDocument(doc.id, {
          quality_score: qualityResult.overallScore,
          quality_issues: qualityResult.issues.map(i => i.message),
        })
      } catch (e) {
        console.warn('Quality analysis failed:', e)
      }
    }
    
    const extracted = extractInsuranceData(ocrText, doc.id)
    
    if (extracted.confidence_score === null && qualityResult) {
      extracted.confidence_score = qualityResult.overallScore / 100
    }
    
    await saveExtractedData(extracted)
    
    onProgress?.(100)
    
    return {
      document: { ...doc, status: 'completed', ocr_text: ocrText, processed_at: new Date().toISOString() },
      extracted,
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    await updateDocument(doc.id, {
      status: 'failed',
      error_message: errorMessage,
    })
    
    return {
      document: { ...doc, status: 'failed', error_message: errorMessage },
      extracted: null,
      error: errorMessage,
    }
  }
}

export async function processFiles(
  files: File[],
  onFileProgress?: (fileName: string, progress: number) => void,
  onComplete?: (result: ProcessingResult) => void
): Promise<ProcessingResult[]> {
  const results: ProcessingResult[] = []
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    
    const result = await processFile(file, (progress) => {
      onFileProgress?.(file.name, progress)
    })
    
    results.push(result)
    onComplete?.(result)
  }
  
  return results
}

export async function terminateWorker() {
  if (worker) {
    await worker.terminate()
    worker = null
  }
}
