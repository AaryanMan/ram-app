import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAppStore, type Message } from '../store/useAppStore'
import { voiceService } from '../utils/voiceUtils'

interface ChatBubbleProps {
  message: Message
}

const ChatBubble = ({ message }: ChatBubbleProps) => {
  const { isDarkMode, voiceSettings, isSpeaking, setIsSpeaking } = useAppStore()
  const [displayText, setDisplayText] = useState('')
  const [isTyping, setIsTyping] = useState(false)

  // Typing animation effect for AI messages
  useEffect(() => {
    if (message.type === 'ai' && message.isTyping !== false) {
      setIsTyping(true)
      setDisplayText('')
      
      let index = 0
      const typingInterval = setInterval(() => {
        if (index < message.content.length) {
          setDisplayText(message.content.slice(0, index + 1))
          index++
        } else {
          setIsTyping(false)
          clearInterval(typingInterval)
          
          // Update message to mark typing as complete
          useAppStore.getState().updateMessage(message.id, { isTyping: false })
        }
      }, 30) // Adjust typing speed here

      return () => clearInterval(typingInterval)
    } else {
      setDisplayText(message.content)
    }
  }, [message.content, message.isTyping, message.id])

  // Handle text-to-speech
  const handleSpeak = async () => {
    if (isSpeaking) {
      voiceService.stopSpeaking()
      setIsSpeaking(false)
      return
    }

    try {
      setIsSpeaking(true)
      const language = voiceService.detectSpeechLanguage(message.content)
      
      await voiceService.speak({
        text: message.content,
        language,
        rate: voiceSettings.rate,
        pitch: voiceSettings.pitch,
        volume: voiceSettings.volume,
      })
    } catch (error) {
      console.error('Speech synthesis error:', error)
      useAppStore.getState().setError('Failed to play voice message')
    } finally {
      setIsSpeaking(false)
    }
  }

  const formatTimestamp = (timestamp: Date | string) => {
    try {
      const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'Just now'
      }
      
      return new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)
    } catch (error) {
      console.error('Error formatting timestamp:', error)
      return 'Just now'
    }
  }

  return (
    <div className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex max-w-[80%] ${message.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <motion.div
          whileHover={{ scale: 1.05 }}
          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium text-white ${
            message.type === 'user'
              ? 'ml-2'
              : 'mr-2'
          }`}
          style={{
            background: message.type === 'user'
              ? 'var(--navy-blue)'
              : 'linear-gradient(135deg, var(--persian-indigo), var(--metallic-violet))'
          }}
        >
          {message.type === 'user' ? 'U' : 'R'}
        </motion.div>

        {/* Message bubble */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            type: "spring", 
            stiffness: 500, 
            damping: 30 
          }}
          className={`chat-bubble relative px-4 py-3 rounded-2xl shadow-md ${
            message.type === 'user'
              ? 'text-white'
              : isDarkMode
                ? 'text-white border border-gray-600'
                : 'text-gray-900 border border-gray-200'
          }`}
          style={{
            background: message.type === 'user'
              ? isDarkMode
                ? 'var(--persian-indigo)'
                : 'var(--navy-blue)'
              : isDarkMode
                ? '#374151'
                : '#ffffff'
          }}
        >
          {/* Message content */}
          <div className="text-sm leading-relaxed">
            {message.type === 'ai' && isTyping ? (
              <span className="typing-indicator">{displayText}</span>
            ) : (
              displayText
            )}
          </div>

          {/* Attachments */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2 space-y-2">
              {message.attachments.map((attachment, index) => (
                <div key={index} className="text-xs opacity-75">
                  📎 {attachment.name} ({attachment.type})
                </div>
              ))}
            </div>
          )}

          {/* Timestamp and actions */}
          <div className={`flex items-center justify-between mt-2 text-xs ${
            message.type === 'user' 
              ? 'text-blue-100' 
              : isDarkMode 
                ? 'text-gray-400' 
                : 'text-gray-500'
          }`}>
            <span>{formatTimestamp(message.timestamp)}</span>
            
            {/* Voice button for AI messages */}
            {message.type === 'ai' && voiceService.isVoiceSupported() && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={handleSpeak}
                className={`ml-2 p-1 rounded hover:bg-opacity-20 hover:bg-white transition-colors ${
                  isSpeaking ? 'text-green-400' : ''
                }`}
                disabled={isTyping}
              >
                {isSpeaking ? '⏸️' : '🔊'}
              </motion.button>
            )}
          </div>

          {/* Speech bubble tail */}
          <div className={`absolute top-4 w-0 h-0 ${
            message.type === 'user'
              ? 'right-[-8px] border-l-[8px] border-t-[8px] border-b-[8px] border-t-transparent border-b-transparent'
              : 'left-[-8px] border-r-[8px] border-t-[8px] border-b-[8px] border-t-transparent border-b-transparent'
          }`} 
          style={{
            borderLeftColor: message.type === 'user' 
              ? isDarkMode 
                ? 'var(--persian-indigo)' 
                : 'var(--navy-blue)'
              : undefined,
            borderRightColor: message.type === 'ai' 
              ? isDarkMode 
                ? '#374151' 
                : '#ffffff'
              : undefined
          }} />
        </motion.div>
      </div>
    </div>
  )
}

export default ChatBubble