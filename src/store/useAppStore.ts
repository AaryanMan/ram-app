import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Types for our app state
export interface Message {
  id: string
  type: 'user' | 'ai'
  content: string
  timestamp: Date | string // Can be Date or string after persistence
  isTyping?: boolean
  attachments?: {
    type: 'image' | 'video' | 'pdf' | 'csv'
    name: string
    url: string
    preview?: string
  }[]
}

export interface VoiceSettings {
  isEnabled: boolean
  language: 'en-US' | 'hi-IN'
  rate: number
  pitch: number
  volume: number
}

interface AppStore {
  // Theme state
  isDarkMode: boolean
  toggleTheme: () => void
  
  // Chat state
  messages: Message[]
  isLoading: boolean
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void
  updateMessage: (id: string, updates: Partial<Message>) => void
  clearMessages: () => void
  setIsLoading: (loading: boolean) => void
  
  // Voice state
  voiceSettings: VoiceSettings
  isRecording: boolean
  isSpeaking: boolean
  updateVoiceSettings: (settings: Partial<VoiceSettings>) => void
  setIsRecording: (recording: boolean) => void
  setIsSpeaking: (speaking: boolean) => void
  
  // File upload state
  draggedFiles: File[]
  setDraggedFiles: (files: File[]) => void
  
  // Current input state
  currentInput: string
  setCurrentInput: (input: string) => void
  
  // Error handling
  error: string | null
  setError: (error: string | null) => void
}

const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      // Theme
      isDarkMode: false,
      toggleTheme: () => set((state) => ({ 
        isDarkMode: !state.isDarkMode 
      })),
      
      // Chat
      messages: [],
      isLoading: false,
      addMessage: (message) => {
        const newMessage: Message = {
          ...message,
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date(),
        }
        set((state) => ({
          messages: [...state.messages, newMessage]
        }))
      },
      updateMessage: (id, updates) => {
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === id ? { ...msg, ...updates } : msg
          )
        }))
      },
      clearMessages: () => set({ messages: [] }),
      setIsLoading: (loading) => set({ isLoading: loading }),
      
      // Voice
      voiceSettings: {
        isEnabled: true,
        language: 'en-US',
        rate: 1,
        pitch: 1,
        volume: 0.8,
      },
      isRecording: false,
      isSpeaking: false,
      updateVoiceSettings: (settings) => 
        set((state) => ({
          voiceSettings: { ...state.voiceSettings, ...settings }
        })),
      setIsRecording: (recording) => set({ isRecording: recording }),
      setIsSpeaking: (speaking) => set({ isSpeaking: speaking }),
      
      // File upload
      draggedFiles: [],
      setDraggedFiles: (files) => set({ draggedFiles: files }),
      
      // Current input
      currentInput: '',
      setCurrentInput: (input) => set({ currentInput: input }),
      
      // Error handling
      error: null,
      setError: (error) => set({ error }),
    }),
    {
      name: 'ram-app-storage',
      partialize: (state) => ({
        isDarkMode: state.isDarkMode,
        voiceSettings: state.voiceSettings,
        messages: state.messages,
      }),
    }
  )
)

export { useAppStore }