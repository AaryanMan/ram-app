// Development utility to check environment variables
// Remove this in production

export const checkEnvConfig = () => {
  if (import.meta.env.DEV) {
    console.log('🔧 Environment Configuration Check:')
    console.log('AI Pipe Token set:', import.meta.env.VITE_AIPIPE_TOKEN ? '✅ Yes' : '❌ No')
    console.log('Base URL:', import.meta.env.VITE_AI_BASE_URL || 'Using default')
    console.log('AI Model:', import.meta.env.VITE_AI_MODEL || 'Using default')
    console.log('Max Tokens:', import.meta.env.VITE_AI_MAX_TOKENS || 'Using default')
    console.log('Temperature:', import.meta.env.VITE_AI_TEMPERATURE || 'Using default')
    
    if (!import.meta.env.VITE_AIPIPE_TOKEN || import.meta.env.VITE_AIPIPE_TOKEN === 'your-aipipe-token-here') {
      console.warn('⚠️  Please set your VITE_AIPIPE_TOKEN in the .env file')
    }
  }
}