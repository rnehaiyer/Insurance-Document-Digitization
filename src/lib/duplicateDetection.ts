import type { InsuranceDocument } from '@/types'
import { getDocuments } from './storage'

export interface DuplicateCheck {
  isDuplicate: boolean
  duplicateOf?: string
  similarity: number
  message: string
}

export function extractFileSignature(file: File): {
  name: string
  size: number
  type: string
  lastModified: number
} {
  return {
    name: file.name.toLowerCase().trim(),
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
  }
}

function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().replace(/[^a-z0-9]/g, '')
  const s2 = str2.toLowerCase().replace(/[^a-z0-9]/g, '')
  
  if (s1 === s2) return 100
  
  const longer = s1.length > s2.length ? s1 : s2
  const shorter = s1.length > s2.length ? s2 : s1
  
  if (longer.length === 0) return 100
  
  const editDistance = levenshteinDistance(longer, shorter)
  return Math.round(((longer.length - editDistance) / longer.length) * 100)
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = []
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i]
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1]
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        )
      }
    }
  }
  
  return matrix[str2.length][str1.length]
}

export async function checkForDuplicate(
  file: File,
  userId?: string
): Promise<DuplicateCheck> {
  const signature = extractFileSignature(file)
  const existingDocs = await getDocuments(userId)
  
  for (const doc of existingDocs) {
    const docName = doc.file_name.toLowerCase().trim()
    const similarity = calculateSimilarity(signature.name, docName)
    
    if (similarity === 100 && signature.size === doc.file_size) {
      return {
        isDuplicate: true,
        duplicateOf: doc.id,
        similarity: 100,
        message: `Exact duplicate of "${doc.file_name}"`,
      }
    }
    
    if (similarity >= 90 && signature.size === doc.file_size) {
      return {
        isDuplicate: true,
        duplicateOf: doc.id,
        similarity,
        message: `Very similar to "${doc.file_name}" (${similarity}% match)`,
      }
    }
    
    if (similarity >= 75) {
      return {
        isDuplicate: true,
        duplicateOf: doc.id,
        similarity,
        message: `Similar to "${doc.file_name}" (${similarity}% match)`,
      }
    }
  }
  
  return {
    isDuplicate: false,
    similarity: 0,
    message: 'No duplicates found',
  }
}

export async function findDuplicates(
  userId?: string
): Promise<{ doc1: InsuranceDocument; doc2: InsuranceDocument; similarity: number }[]> {
  const docs = await getDocuments(userId)
  const duplicates: { doc1: InsuranceDocument; doc2: InsuranceDocument; similarity: number }[] = []
  const checked = new Set<string>()
  
  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      const key = `${docs[i].id}-${docs[j].id}`
      if (checked.has(key)) continue
      checked.add(key)
      
      const similarity = calculateSimilarity(
        docs[i].file_name.toLowerCase(),
        docs[j].file_name.toLowerCase()
      )
      
      if (similarity >= 75) {
        duplicates.push({
          doc1: docs[i],
          doc2: docs[j],
          similarity,
        })
      }
    }
  }
  
  return duplicates.sort((a, b) => b.similarity - a.similarity)
}

export function getDuplicateStatusText(similarity: number): {
  text: string
  variant: 'success' | 'warning' | 'destructive'
} {
  if (similarity >= 95) {
    return { text: 'Exact Duplicate', variant: 'destructive' }
  }
  if (similarity >= 85) {
    return { text: 'Very Similar', variant: 'warning' }
  }
  return { text: 'Similar', variant: 'warning' }
}
