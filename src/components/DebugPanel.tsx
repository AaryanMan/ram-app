// Debug component to test AI service
import { useState } from 'react'
import { aiService } from '../services/aiService'
import { voiceService } from '../utils/voiceUtils'
import { testAIPipeDirect } from '../utils/testAIPipe'

const DebugPanel = () => {
  const [testResult, setTestResult] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [micPermission, setMicPermission] = useState<boolean | null>(null)

  const testDirectAPI = async () => {
    setIsLoading(true)
    setTestResult('Testing direct AI Pipe API...')
    
    try {
      const response = await testAIPipeDirect()
      setTestResult(`✅ DIRECT API SUCCESS: ${JSON.stringify(response, null, 2)}`)
      console.log('🎉 Direct API test successful:', response)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      setTestResult(`❌ DIRECT API ERROR: ${errorMessage}`)
      console.error('💥 Direct API test failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const testAIConnection = async () => {
    setIsLoading(true)
    setTestResult('Testing AI service wrapper...')
    
    try {
      console.log('🧪 Testing AI Pipe connection through service')
      const response = await aiService.generateResponse({
        text: 'Hello, can you hear me?',
        language: 'en'
      })
      
      setTestResult(`✅ AI SERVICE SUCCESS: ${response.text}`)
      console.log('🎉 AI Service test successful:', response)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      setTestResult(`❌ AI SERVICE ERROR: ${errorMessage}`)
      console.error('💥 AI Service test failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const testMicrophonePermission = async () => {
    try {
      console.log('🎤 Testing microphone permission')
      const hasPermission = await voiceService.requestMicrophonePermission()
      setMicPermission(hasPermission)
      console.log('🎙️ Microphone permission:', hasPermission ? 'Granted' : 'Denied')
    } catch (error) {
      console.error('🚫 Microphone test failed:', error)
      setMicPermission(false)
    }
  }

  return (
    <div className="fixed top-4 right-4 bg-gray-800 text-white p-4 rounded-lg shadow-lg max-w-sm z-50 space-y-2">
      <h3 className="font-bold mb-2">🔧 Debug Panel</h3>
      
      <button
        onClick={testDirectAPI}
        disabled={isLoading}
        className="w-full bg-red-500 hover:bg-red-600 disabled:bg-gray-500 px-3 py-1 rounded text-sm"
      >
        {isLoading ? 'Testing...' : 'Test Direct API'}
      </button>
      
      <button
        onClick={testAIConnection}
        disabled={isLoading}
        className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-500 px-3 py-1 rounded text-sm"
      >
        {isLoading ? 'Testing...' : 'Test AI Service'}
      </button>
      
      <button
        onClick={testMicrophonePermission}
        className="w-full bg-green-500 hover:bg-green-600 px-3 py-1 rounded text-sm"
      >
        Test Microphone
      </button>
      
      {testResult && (
        <div className="text-xs bg-gray-700 p-2 rounded whitespace-pre-wrap max-h-32 overflow-y-auto">
          {testResult}
        </div>
      )}
      
      <div className="text-xs space-y-1 border-t border-gray-600 pt-2">
        <div className="grid grid-cols-2 gap-1">
          <span>Token:</span>
          <span className={import.meta.env.VITE_AIPIPE_TOKEN ? 'text-green-400' : 'text-red-400'}>
            {import.meta.env.VITE_AIPIPE_TOKEN ? '✅' : '❌'}
          </span>
          
          <span>Voice:</span>
          <span className={voiceService.isVoiceSupported() ? 'text-green-400' : 'text-red-400'}>
            {voiceService.isVoiceSupported() ? '✅' : '❌'}
          </span>
          
          <span>Mic:</span>
          <span className={
            micPermission === null ? 'text-yellow-400' : 
            micPermission ? 'text-green-400' : 'text-red-400'
          }>
            {micPermission === null ? '❓' : micPermission ? '✅' : '❌'}
          </span>
        </div>
        
        <div className="text-yellow-300 text-xs mt-1">
          Base URL: {import.meta.env.VITE_AI_BASE_URL || 'Default'}
        </div>
        <div className="text-yellow-300 text-xs">
          Model: {import.meta.env.VITE_AI_MODEL || 'Default'}
        </div>
      </div>
    </div>
  )
}

export default DebugPanel