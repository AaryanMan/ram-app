import * as pdfjsLib from 'pdfjs-dist'
import Papa from 'papaparse'

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

/**
 * Extract text content from PDF file
 */
export async function extractPDFText(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    
    let fullText = ''
    
    // Extract text from each page
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ')
      
      fullText += `Page ${i}:\n${pageText}\n\n`
    }
    
    return fullText.trim()
  } catch (error) {
    console.error('Error extracting PDF text:', error)
    throw new Error('Failed to extract text from PDF')
  }
}

/**
 * Parse CSV file and create a summary
 */
export async function parseCSVFile(file: File): Promise<{
  data: any[]
  summary: string
  columns: string[]
  rowCount: number
}> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        try {
          const data = result.data as any[]
          const columns = Object.keys(data[0] || {})
          const rowCount = data.length
          
          // Generate a summary of the CSV data
          let summary = `CSV Summary:\n`
          summary += `- Total rows: ${rowCount}\n`
          summary += `- Columns (${columns.length}): ${columns.join(', ')}\n\n`
          
          // Add sample data (first 3 rows)
          if (data.length > 0) {
            summary += 'Sample data:\n'
            const sampleRows = data.slice(0, 3)
            sampleRows.forEach((row, index) => {
              summary += `Row ${index + 1}: ${JSON.stringify(row)}\n`
            })
          }
          
          // Add basic statistics for numeric columns
          const numericStats = generateNumericStats(data, columns)
          if (numericStats.length > 0) {
            summary += '\nNumeric column statistics:\n'
            summary += numericStats
          }
          
          resolve({
            data,
            summary,
            columns,
            rowCount
          })
        } catch (error) {
          reject(error)
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing error: ${error.message}`))
      }
    })
  })
}

/**
 * Generate basic statistics for numeric columns
 */
function generateNumericStats(data: any[], columns: string[]): string {
  let stats = ''
  
  columns.forEach(column => {
    const values = data
      .map(row => parseFloat(row[column]))
      .filter(val => !isNaN(val))
    
    if (values.length > 0) {
      const sum = values.reduce((a, b) => a + b, 0)
      const avg = sum / values.length
      const min = Math.min(...values)
      const max = Math.max(...values)
      
      stats += `${column}: avg=${avg.toFixed(2)}, min=${min}, max=${max}\n`
    }
  })
  
  return stats
}

/**
 * Get file preview URL for images and videos
 */
export function getFilePreviewURL(file: File): string | null {
  if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
    return URL.createObjectURL(file)
  }
  return null
}

/**
 * Format file size in human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Validate file type and size
 */
export function validateFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 50 * 1024 * 1024 // 50MB
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/ogg',
    'application/pdf',
    'text/csv', 'application/vnd.ms-excel'
  ]
  
  if (file.size > maxSize) {
    return {
      valid: false,
      error: `File size must be less than ${formatFileSize(maxSize)}`
    }
  }
  
  if (!allowedTypes.includes(file.type) && !file.name.endsWith('.csv')) {
    return {
      valid: false,
      error: 'File type not supported. Please upload images, videos, PDFs, or CSV files.'
    }
  }
  
  return { valid: true }
}

/**
 * Detect text language (simple heuristic)
 */
export function detectTextLanguage(text: string): 'en' | 'hi' | 'hinglish' {
  const hindiPattern = /[\u0900-\u097F]/
  const englishPattern = /[a-zA-Z]/
  
  const hasHindi = hindiPattern.test(text)
  const hasEnglish = englishPattern.test(text)
  
  if (hasHindi && hasEnglish) {
    return 'hinglish'
  } else if (hasHindi) {
    return 'hi'
  }
  return 'en'
}