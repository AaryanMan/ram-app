// Test AI Pipe API directly with fetch
export const testAIPipeDirect = async () => {
  const token = import.meta.env.VITE_AIPIPE_TOKEN
  
  if (!token) {
    console.error('❌ No AI Pipe token found')
    return 'No token configured'
  }

  console.log('🧪 Testing AI Pipe with direct fetch...')
  console.log('🔑 Token (first 20 chars):', token.substring(0, 20) + '...')
  
  // Try different endpoint variations
  const endpoints = [
    'https://aipipe.org/api/v1/chat/completions',
    'https://aipipe.org/openrouter/v1/chat/completions', 
    'https://aipipe.org/openrouter/v1/responses',
    'https://aipipe.org/api/openrouter/v1/responses',
    'https://aipipe.org/api/v1/responses'
  ]
  
  for (const endpoint of endpoints) {
    try {
      console.log(`🔍 Trying endpoint: ${endpoint}`)
      
      // Try with OpenAI format first
      let payload: any = {
        "model": "openai/gpt-4o-mini",
        "messages": [
          {"role": "system", "content": "You are a helpful assistant."},
          {"role": "user", "content": "What is 2 + 2?"}
        ]
      }
      
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { 
          Authorization: `Bearer ${token}`, 
          "Content-Type": "application/json" 
        },
        body: JSON.stringify(payload)
      })
      
      console.log(`📡 ${endpoint} - Status:`, response.status)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.log(`❌ ${endpoint} - Error:`, response.status, errorText.substring(0, 200))
        
        // If it's a 404, try the input format
        if (response.status === 404 && endpoint.includes('responses')) {
          payload = {
            "model": "openai/gpt-4o-mini",
            "input": "What is 2 + 2?"
          }
          
          console.log(`� Retrying ${endpoint} with input format...`)
          const retryResponse = await fetch(endpoint, {
            method: "POST",
            headers: { 
              Authorization: `Bearer ${token}`, 
              "Content-Type": "application/json" 
            },
            body: JSON.stringify(payload)
          })
          
          if (retryResponse.ok) {
            const data = await retryResponse.json()
            console.log(`✅ Success with ${endpoint} (input format):`, data)
            return { endpoint, format: 'input', data }
          }
        }
        continue
      }
      
      const data = await response.json()
      console.log(`✅ Success with ${endpoint}:`, data)
      return { endpoint, format: 'messages', data }
      
    } catch (error) {
      console.log(`💥 ${endpoint} failed:`, error instanceof Error ? error.message : 'Unknown error')
      continue
    }
  }
  
  throw new Error('All endpoints failed')
}