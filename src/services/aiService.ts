import axios from 'axios'

// AI Pipe API configuration using environment variables
const AIPIPE_TOKEN = import.meta.env.VITE_AIPIPE_TOKEN || 'your-aipipe-token-here'
const BASE_URL = import.meta.env.VITE_AI_BASE_URL || 'https://aipipe.org'
const AI_MODEL = import.meta.env.VITE_AI_MODEL || 'openai/gpt-4o-mini'
const MAX_TOKENS = parseInt(import.meta.env.VITE_AI_MAX_TOKENS || '300')
const TEMPERATURE = parseFloat(import.meta.env.VITE_AI_TEMPERATURE || '0.7')

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${AIPIPE_TOKEN}`
  },
  timeout: 30000, // 30 second timeout
})

export interface AIRequest {
  text?: string
  attachments?: Array<{
    type: 'image' | 'video' | 'pdf' | 'csv'
    data: string
    filename: string
  }>
  context?: string
  language?: 'en' | 'hi' | 'hinglish'
}

export interface AIResponse {
  text: string
  language: 'en' | 'hi' | 'hinglish'
  confidence?: number
  processingTime?: number
}

class AIService {
  /**
   * Generate AI response using the working AI Pipe endpoint
   */
  async generateResponse(request: AIRequest): Promise<AIResponse> {
    console.log('🚀 Starting AI request with:', request)
    
    try {
      return await this.callAIPipeAPI(request)
    } catch (error) {
      console.error('� AI Pipe API failed:', error)
      throw error
    }
  }

  /**
   * Call AI Pipe's working endpoint: /openrouter/v1/chat/completions
   */
  private async callAIPipeAPI(request: AIRequest): Promise<AIResponse> {
    let userPrompt = request.text || 'Hello'
    
    // Add attachment context if provided
    if (request.attachments && request.attachments.length > 0) {
      userPrompt += `\n\nI have uploaded ${request.attachments.length} file(s): ${request.attachments.map(a => a.filename).join(', ')}`
    }

    const payload = {
      model: AI_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are RAM, a helpful AI assistant that can communicate in English, Hindi, and Hinglish. Be concise, friendly, and helpful. Adapt your language based on the user\'s input language.'
        },
        {
          role: 'user',
          content: userPrompt
        }
      ],
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURE
    }

    console.log('� AI Pipe API Request:', {
      url: `${BASE_URL}/openrouter/v1/chat/completions`,
      payload: payload,
      token: AIPIPE_TOKEN ? 'Set' : 'Missing'
    })

    const response = await apiClient.post('/openrouter/v1/chat/completions', payload)
    
    console.log('🤖 AI Pipe Response:', response.data)
    
    // Extract response using the correct format from your test
    const aiText = response.data.choices?.[0]?.message?.content || 'I received your message but could not generate a response.'
    
    return {
      text: aiText,
      language: this.detectLanguage(aiText),
      confidence: 0.9,
      processingTime: 0
    }
  }

  /**
   * Simple language detection based on character patterns
   */
  private detectLanguage(text: string): 'en' | 'hi' | 'hinglish' {
    const hindiCharPattern = /[\u0900-\u097F]/
    const englishCharPattern = /[a-zA-Z]/
    
    const hasHindi = hindiCharPattern.test(text)
    const hasEnglish = englishCharPattern.test(text)
    
    if (hasHindi && hasEnglish) {
      return 'hinglish'
    } else if (hasHindi) {
      return 'hi'
    } else {
      return 'en'
    }
  }

  /**
   * Convert file to base64 for API transmission
   */
  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const result = reader.result as string
        // Remove data URL prefix (data:image/jpeg;base64,)
        const base64 = result.split(',')[1]
        resolve(base64)
      }
      reader.onerror = (error) => reject(error)
    })
  }

  /**
   * Process multiple attachments
   */
  async processAttachments(files: File[]) {
    const processedFiles = []
    
    for (const file of files) {
      try {
        const base64Data = await this.fileToBase64(file)
        processedFiles.push({
          type: file.type.startsWith('image/') ? 'image' as const :
                file.type.startsWith('video/') ? 'video' as const :
                file.type === 'application/pdf' ? 'pdf' as const : 'csv' as const,
          data: base64Data,
          filename: file.name,
        })
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
      }
    }
    
    return processedFiles
  }
}

// Create and export a singleton instance
export const aiService = new AIService()
export default aiService