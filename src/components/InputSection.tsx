import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useAppStore } from '../store/useAppStore'
import { voiceService } from '../utils/voiceUtils'
import { aiService } from '../services/aiService'
import { validateFile, extractPDFText, parseCSVFile, getFilePreviewURL } from '../utils/fileUtils'

const InputSection = () => {
  const {
    currentInput,
    setCurrentInput,
    addMessage,
    isLoading,
    setIsLoading,
    isRecording,
    setIsRecording,
    voiceSettings,
    setError,
    isDarkMode
  } = useAppStore()

  const [attachments, setAttachments] = useState<File[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Handle text input
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCurrentInput(e.target.value)
    adjustTextareaHeight()
  }

  // Auto-resize textarea
  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }

  // Handle voice recording
  const handleVoiceToggle = async () => {
    if (isRecording) {
      voiceService.stopRecording()
      setIsRecording(false)
      return
    }

    try {
      const hasPermission = await voiceService.requestMicrophonePermission()
      if (!hasPermission) {
        setError('Microphone access is required for voice input')
        return
      }

      setIsRecording(true)
      setError(null)

      const result = await voiceService.startRecording(voiceSettings.language)
      
      if (result.isFinal) {
        setCurrentInput(currentInput + (currentInput ? ' ' : '') + result.text)
        setIsRecording(false)
      }
    } catch (error) {
      setIsRecording(false)
      setError(error instanceof Error ? error.message : 'Voice recording failed')
    }
  }

  // Handle file drop
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const validFiles = acceptedFiles.filter(file => {
      const validation = validateFile(file)
      if (!validation.valid) {
        setError(validation.error || 'Invalid file')
        return false
      }
      return true
    })

    setAttachments(prev => [...prev, ...validFiles])
  }, [setError])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    noClick: true,
    multiple: true,
  })

  // Remove attachment
  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  // Handle message submission
  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    
    if ((!currentInput.trim() && attachments.length === 0) || isLoading) {
      return
    }

    const messageText = currentInput.trim()
    const messageAttachments = [...attachments]

    // Clear input and attachments
    setCurrentInput('')
    setAttachments([])
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    // Add user message
    const userMessage = {
      type: 'user' as const,
      content: messageText || 'Sent files',
      attachments: messageAttachments.map(file => ({
        type: file.type.startsWith('image/') ? 'image' as const :
              file.type.startsWith('video/') ? 'video' as const :
              file.type === 'application/pdf' ? 'pdf' as const : 'csv' as const,
        name: file.name,
        url: getFilePreviewURL(file) || '',
        preview: getFilePreviewURL(file) || undefined,
      }))
    }

    addMessage(userMessage)
    setIsLoading(true)
    setError(null)

    try {
      // Process attachments for AI analysis
      let processedAttachments = []
      let contextFromFiles = ''

      for (const file of messageAttachments) {
        try {
          if (file.type === 'application/pdf') {
            const pdfText = await extractPDFText(file)
            contextFromFiles += `\n\nPDF Content (${file.name}):\n${pdfText}`
          } else if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
            const csvData = await parseCSVFile(file)
            contextFromFiles += `\n\nCSV Analysis (${file.name}):\n${csvData.summary}`
          }

          // Add file to processed attachments for API
          const processedFile = await aiService.fileToBase64(file)
          processedAttachments.push({
            type: file.type.startsWith('image/') ? 'image' as const :
                  file.type.startsWith('video/') ? 'video' as const :
                  file.type === 'application/pdf' ? 'pdf' as const : 'csv' as const,
            data: processedFile,
            filename: file.name,
          })
        } catch (error) {
          console.error(`Error processing ${file.name}:`, error)
        }
      }

      // Create AI request
      const aiRequest = {
        text: messageText + contextFromFiles,
        attachments: processedAttachments,
        language: 'en' as const, // Will be auto-detected by AI
      }

      // Get AI response
      const aiResponse = await aiService.generateResponse(aiRequest)

      // Add AI message with typing animation
      addMessage({
        type: 'ai',
        content: aiResponse.text,
        isTyping: true,
      })

    } catch (error) {
      console.error('Error getting AI response:', error)
      setError(error instanceof Error ? error.message : 'Failed to get AI response')
      
      // Add fallback message
      addMessage({
        type: 'ai',
        content: 'I apologize, but I encountered an error processing your request. Please try again.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle Enter key
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="relative" {...getRootProps()}>
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full"
      >
      {/* Drag overlay */}
      <AnimatePresence>
        {isDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex items-center justify-center border-2 border-dashed rounded-xl"
            style={{
              background: 'rgba(10, 0, 104, 0.1)',
              borderColor: 'var(--navy-blue)'
            }}
          >
            <div className="text-center">
              <div className="text-4xl mb-2">📁</div>
              <p className="font-medium" style={{ color: 'var(--navy-blue)' }}>
                Drop files here to upload
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attachments preview */}
      <AnimatePresence>
        {attachments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`mb-3 p-3 rounded-lg ${
              isDarkMode ? 'bg-gray-800' : 'bg-gray-50'
            }`}
          >
            <div className="flex flex-wrap gap-2">
              {attachments.map((file, index) => (
                <motion.div
                  key={index}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
                    isDarkMode ? 'bg-gray-700' : 'bg-white'
                  } border border-gray-200 dark:border-gray-600`}
                >
                  <span className="text-sm">
                    {file.type.startsWith('image/') ? '🖼️' :
                     file.type.startsWith('video/') ? '🎥' :
                     file.type === 'application/pdf' ? '📄' : '📊'}
                  </span>
                  <span className="text-sm truncate max-w-[100px]">
                    {file.name}
                  </span>
                  <button
                    onClick={() => removeAttachment(index)}
                    className="text-red-500 hover:text-red-700 text-xs"
                  >
                    ✕
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="relative">
        <div className={`relative rounded-xl border-2 transition-all duration-300 ${
          isDarkMode
            ? 'bg-gray-800 border-gray-600 focus-within:border-blue-400'
            : 'bg-white border-gray-200 focus-within:border-blue-400'
        } ${isDragActive ? 'border-blue-400' : ''}`}>
          {/* Text input */}
          <textarea
            ref={textareaRef}
            value={currentInput}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type your message... (Shift+Enter for new line)"
            className={`w-full px-4 py-3 pr-32 resize-none rounded-xl border-none outline-none text-sm ${
              isDarkMode 
                ? 'bg-gray-800 text-white placeholder-gray-400' 
                : 'bg-white text-gray-900 placeholder-gray-500'
            }`}
            rows={1}
            maxLength={2000}
            disabled={isLoading}
          />

          {/* Control buttons */}
          <div className="absolute right-2 bottom-2 flex items-center space-x-1">
            {/* File upload button */}
            <input
              ref={fileInputRef}
              {...getInputProps()}
              type="file"
              multiple
              className="hidden"
            />
            
            <motion.button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`p-2 rounded-lg transition-colors focus-ring ${
                isDarkMode
                  ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
              }`}
              disabled={isLoading}
            >
              📎
            </motion.button>

            {/* Voice button */}
            {voiceService.isVoiceSupported() && (
              <motion.button
                type="button"
                onClick={handleVoiceToggle}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`p-2 rounded-lg transition-colors focus-ring ${
                  isRecording
                    ? 'text-red-500 recording-pulse'
                    : isDarkMode
                      ? 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                }`}
                disabled={isLoading}
              >
                {isRecording ? '⏹️' : '🎤'}
              </motion.button>
            )}

            {/* Send button */}
            <motion.button
              type="submit"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={(!currentInput.trim() && attachments.length === 0) || isLoading}
              className={`p-2 rounded-lg font-medium transition-all focus-ring text-white ${
                (!currentInput.trim() && attachments.length === 0) || isLoading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'shadow-lg hover:shadow-xl custom-send-btn'
              }`}
              style={(!currentInput.trim() && attachments.length === 0) || isLoading 
                ? {} 
                : {
                  background: isDarkMode
                    ? 'var(--metallic-violet)'
                    : 'var(--navy-blue)'
                }
              }
            >
              {isLoading ? (
                <div className="animate-spin">
                  ⏳
                </div>
              ) : (
                '🚀'
              )}
            </motion.button>
          </div>
        </div>

        {/* Character counter */}
        {currentInput.length > 0 && (
          <div className={`text-xs mt-1 text-right ${
            currentInput.length > 1800 ? 'text-red-500' : 'text-gray-400'
          }`}>
            {currentInput.length}/2000
          </div>
        )}
      </form>
      </motion.div>
    </div>
  )
}

export default InputSection