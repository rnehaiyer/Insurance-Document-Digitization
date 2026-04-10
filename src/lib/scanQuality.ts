export interface ScanQualityResult {
  isGoodQuality: boolean
  issues: ScanIssue[]
  overallScore: number
  recommendations: string[]
}

export interface ScanIssue {
  type: 'blur' | 'low_resolution' | 'dark' | 'light' | 'noise' | 'skewed' | 'cropped'
  severity: 'low' | 'medium' | 'high'
  message: string
}

export async function analyzeImageQuality(imageData: string): Promise<ScanQualityResult> {
  const issues: ScanIssue[] = []
  const recommendations: string[] = []
  let overallScore = 100

  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve({
          isGoodQuality: false,
          issues: [{ type: 'low_resolution', severity: 'high', message: 'Could not analyze image' }],
          overallScore: 0,
          recommendations: ['Please upload a clearer image'],
        })
        return
      }

      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      const imageDataObj = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageDataObj.data

      let totalBrightness = 0
      let darkPixels = 0
      let lightPixels = 0
      let edges = 0
      const pixelCount = data.length / 4

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const brightness = (r + g + b) / 3
        totalBrightness += brightness

        if (brightness < 50) darkPixels++
        if (brightness > 220) lightPixels++

        if (i > 4 && i < data.length - 4) {
          const nextR = data[i + 4]
          const nextG = data[i + 5]
          const nextB = data[i + 6]
          const diff = Math.abs(r - nextR) + Math.abs(g - nextG) + Math.abs(b - nextB)
          if (diff > 30) edges++
        }
      }

      const avgBrightness = totalBrightness / pixelCount
      const edgeRatio = edges / pixelCount
      const darkRatio = darkPixels / pixelCount
      const lightRatio = lightPixels / pixelCount

      if (avgBrightness < 60) {
        issues.push({
          type: 'dark',
          severity: 'high',
          message: `Image is too dark (brightness: ${Math.round(avgBrightness)})`,
        })
        recommendations.push('Image appears too dark - try rescanning with better lighting')
        overallScore -= 30
      } else if (avgBrightness > 200) {
        issues.push({
          type: 'light',
          severity: 'high',
          message: `Image is too light (brightness: ${Math.round(avgBrightness)})`,
        })
        recommendations.push('Image appears overexposed - try rescanning with less light')
        overallScore -= 30
      }

      if (edgeRatio < 0.05) {
        issues.push({
          type: 'blur',
          severity: 'high',
          message: `Image appears blurred (edge ratio: ${(edgeRatio * 100).toFixed(1)}%)`,
        })
        recommendations.push('Image is blurry - please upload a sharper scan')
        overallScore -= 35
      }

      if (img.width < 800 || img.height < 600) {
        issues.push({
          type: 'low_resolution',
          severity: 'medium',
          message: `Low resolution (${img.width}x${img.height})`,
        })
        recommendations.push('Image resolution is low - try scanning at higher DPI')
        overallScore -= 20
      }

      if (darkRatio > 0.3) {
        issues.push({
          type: 'noise',
          severity: 'medium',
          message: `High dark pixel ratio (${(darkRatio * 100).toFixed(1)}%)`,
        })
        recommendations.push('Image has noise - try rescanning with cleaner background')
        overallScore -= 15
      }

      if (lightRatio > 0.2) {
        issues.push({
          type: 'cropped',
          severity: 'low',
          message: `Possible cropping issues (${(lightRatio * 100).toFixed(1)}% light areas)`,
        })
        recommendations.push('Check if document edges are properly captured')
        overallScore -= 10
      }

      overallScore = Math.max(0, overallScore)

      const highSeverityCount = issues.filter(i => i.severity === 'high').length

      resolve({
        isGoodQuality: highSeverityCount === 0 && overallScore >= 50,
        issues,
        overallScore,
        recommendations,
      })
    }

    img.onerror = () => {
      resolve({
        isGoodQuality: false,
        issues: [{ type: 'low_resolution', severity: 'high', message: 'Could not load image' }],
        overallScore: 0,
        recommendations: ['Please upload a valid image file'],
      })
    }

    img.src = imageData
  })
}

export function getQualityThreshold(ocrConfidence: number, extractedFields: number): {
  isAcceptable: boolean
  warnings: string[]
} {
  const warnings: string[] = []
  
  if (ocrConfidence < 0.3) {
    warnings.push('Very low OCR confidence - document may be unreadable')
  } else if (ocrConfidence < 0.5) {
    warnings.push('Low OCR confidence - results may be inaccurate')
  }
  
  if (extractedFields < 5) {
    warnings.push('Very few fields extracted - document may be poor quality')
  }
  
  return {
    isAcceptable: ocrConfidence >= 0.3 && extractedFields > 0,
    warnings,
  }
}

export function getQualityColor(score: number): string {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#eab308'
  if (score >= 40) return '#f97316'
  return '#ef4444'
}

export function getQualityLabel(score: number): string {
  if (score >= 80) return 'Excellent'
  if (score >= 60) return 'Good'
  if (score >= 40) return 'Fair'
  return 'Poor'
}

export const QUALITY_THRESHOLDS = {
  EXCELLENT: 80,
  GOOD: 60,
  FAIR: 40,
  MINIMUM_ACCEPTABLE: 30,
}
