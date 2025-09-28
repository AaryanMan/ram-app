// Voice utilities for speech-to-text and text-to-speech using Web Speech API
/// <reference path="../types/speech.d.ts" />

export interface VoiceRecognitionResult {
  text: string
  confidence: number
  isFinal: boolean
}

export interface SpeechSynthesisOptions {
  text: string
  language?: 'en-US' | 'hi-IN' | 'en-IN'
  rate?: number
  pitch?: number
  volume?: number
}

class VoiceService {
  private recognition: SpeechRecognition | null = null
  private synthesis: SpeechSynthesis
  private isSupported: boolean

  constructor() {
    // Check if Web Speech API is supported
    this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
    this.synthesis = window.speechSynthesis
    
    if (this.isSupported) {
      // @ts-ignore
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      this.recognition = new SpeechRecognition()
      this.setupRecognition()
    }
  }

  /**
   * Check if voice features are supported in the browser
   */
  isVoiceSupported(): boolean {
    return this.isSupported && 'speechSynthesis' in window
  }

  /**
   * Setup speech recognition configuration
   */
  private setupRecognition() {
    if (!this.recognition) return

    this.recognition.continuous = false
    this.recognition.interimResults = true
    this.recognition.maxAlternatives = 1
    
    // Default to English, but can be changed
    this.recognition.lang = 'en-US'
  }

  /**
   * Start voice recording and return a promise with the result
   */
  startRecording(language: 'en-US' | 'hi-IN' = 'en-US'): Promise<VoiceRecognitionResult> {
    return new Promise((resolve, reject) => {
      if (!this.recognition) {
        reject(new Error('Speech recognition not supported'))
        return
      }

      // Set language for recognition
      this.recognition.lang = language
      
      let finalResult = ''
      let hasResult = false

      this.recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = ''
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          const transcript = result[0].transcript
          
          if (result.isFinal) {
            finalResult += transcript
            hasResult = true
          } else {
            interimTranscript += transcript
          }
        }
        
        // Return interim results for real-time feedback
        if (interimTranscript && !hasResult) {
          resolve({
            text: interimTranscript,
            confidence: event.results[event.resultIndex][0].confidence || 0.8,
            isFinal: false
          })
        }
      }

      this.recognition.onend = () => {
        if (hasResult && finalResult.trim()) {
          resolve({
            text: finalResult.trim(),
            confidence: 0.9,
            isFinal: true
          })
        } else if (!hasResult) {
          reject(new Error('No speech was detected'))
        }
      }

      this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        let errorMessage = 'Speech recognition error'
        
        switch (event.error) {
          case 'no-speech':
            errorMessage = 'No speech was detected'
            break
          case 'audio-capture':
            errorMessage = 'Audio capture failed'
            break
          case 'not-allowed':
            errorMessage = 'Microphone access denied'
            break
          case 'network':
            errorMessage = 'Network error occurred'
            break
          default:
            errorMessage = `Speech recognition error: ${event.error}`
        }
        
        reject(new Error(errorMessage))
      }

      // Start recognition
      try {
        this.recognition.start()
      } catch (error) {
        reject(new Error('Failed to start speech recognition'))
      }
    })
  }

  /**
   * Stop voice recording
   */
  stopRecording() {
    if (this.recognition) {
      this.recognition.stop()
    }
  }

  /**
   * Convert text to speech
   */
  async speak(options: SpeechSynthesisOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.synthesis) {
        reject(new Error('Speech synthesis not supported'))
        return
      }

      // Cancel any ongoing speech
      this.synthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(options.text)
      
      // Set voice properties
      utterance.rate = options.rate || 1
      utterance.pitch = options.pitch || 1
      utterance.volume = options.volume || 0.8
      
      // Try to find appropriate voice based on language
      const voices = this.synthesis.getVoices()
      const preferredLanguage = options.language || 'en-US'
      
      let selectedVoice = voices.find(voice => voice.lang === preferredLanguage)
      
      // Fallback to any voice that matches the language prefix
      if (!selectedVoice) {
        const langPrefix = preferredLanguage.split('-')[0]
        selectedVoice = voices.find(voice => voice.lang.startsWith(langPrefix))
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      utterance.onend = () => resolve()
      utterance.onerror = (event) => {
        reject(new Error(`Speech synthesis error: ${event.error}`))
      }

      this.synthesis.speak(utterance)
    })
  }

  /**
   * Stop current speech
   */
  stopSpeaking() {
    if (this.synthesis) {
      this.synthesis.cancel()
    }
  }

  /**
   * Get available voices
   */
  getAvailableVoices(): SpeechSynthesisVoice[] {
    return this.synthesis ? this.synthesis.getVoices() : []
  }

  /**
   * Get voices for specific language
   */
  getVoicesForLanguage(language: string): SpeechSynthesisVoice[] {
    const voices = this.getAvailableVoices()
    return voices.filter(voice => voice.lang.startsWith(language))
  }

  /**
   * Detect appropriate language for speech based on text content
   */
  detectSpeechLanguage(text: string): 'en-US' | 'hi-IN' | 'en-IN' {
    const hindiPattern = /[\u0900-\u097F]/
    const hasHindi = hindiPattern.test(text)
    
    if (hasHindi) {
      // Check if we have mixed content (Hinglish)
      const englishPattern = /[a-zA-Z]/
      const hasEnglish = englishPattern.test(text)
      
      if (hasEnglish) {
        return 'en-IN' // Indian English for Hinglish
      } else {
        return 'hi-IN' // Pure Hindi
      }
    }
    
    return 'en-US' // Default to US English
  }

  /**
   * Request microphone permission
   */
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop()) // Clean up
      return true
    } catch (error) {
      console.error('Microphone permission denied:', error)
      return false
    }
  }
}

export const voiceService = new VoiceService()