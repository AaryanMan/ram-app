import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from './store/useAppStore'
import { checkEnvConfig } from './utils/envChecker'
import Header from './components/Header.tsx'
import ChatArea from './components/ChatArea.tsx'
import InputSection from './components/InputSection.tsx'
import BackgroundParticles from './components/BackgroundParticles.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import DebugPanel from './components/DebugPanel.tsx'

function App() {
  const { isDarkMode, error } = useAppStore()

  // Check environment configuration on startup
  useEffect(() => {
    checkEnvConfig()
  }, [])

  // Apply dark mode class to document
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [isDarkMode])

  return (
    <ErrorBoundary>
      <div 
        className={`min-h-screen transition-colors duration-500 relative ${
          isDarkMode 
            ? 'text-white' 
            : 'text-gray-900'
        }`}
        style={{
          backgroundImage: `url('./back.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* Background overlay for better readability */}
        <div className={`absolute inset-0 ${
          isDarkMode 
            ? 'bg-gray-900/80' 
            : 'bg-white/60'
        } transition-colors duration-500`} />
        {/* Background particles for visual appeal */}
        <BackgroundParticles />
        
        {/* Debug Panel for development */}
        {import.meta.env.DEV && <DebugPanel />}
        
        {/* Main app layout */}
        <div className="relative z-10 flex flex-col min-h-screen">
          {/* Header with title and theme toggle */}
          <Header />
          
          {/* Main content area */}
          <main className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 py-6">
            {/* Chat area */}
            <div className="flex-1 mb-6">
              <ChatArea />
            </div>
            
            {/* Input section at bottom */}
            <div className="flex-shrink-0">
              <InputSection />
            </div>
          </main>
        </div>
        
        {/* Global error toast */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="fixed bottom-4 right-4 z-50 max-w-sm"
            >
              <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-lg">
                <div className="flex items-center justify-between">
                  <p className="text-sm">{error}</p>
                  <button
                    onClick={() => useAppStore.getState().setError(null)}
                    className="ml-3 text-white hover:text-red-200"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  )
}

export default App