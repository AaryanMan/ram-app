import { motion } from 'framer-motion'
import { useAppStore } from '../store/useAppStore'

const LoadingIndicator = () => {
  const { isDarkMode } = useAppStore()

  return (
    <div className="flex justify-start mb-4">
      <div className="flex max-w-[80%]">
        {/* Avatar */}
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-sm font-medium text-white mr-2">
          R
        </div>

        {/* Loading bubble */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className={`relative px-4 py-3 rounded-2xl shadow-md ${
            isDarkMode
              ? 'bg-gray-700 border border-gray-600'
              : 'bg-white border border-gray-200'
          }`}
        >
          <div className="flex items-center space-x-1">
            <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              RAM is thinking
            </span>
            
            {/* Animated dots */}
            <div className="flex space-x-1">
              {[0, 1, 2].map((index) => (
                <motion.div
                  key={index}
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 1, 0.5],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    delay: index * 0.2,
                    ease: "easeInOut"
                  }}
                  className={`w-1 h-1 rounded-full ${
                    isDarkMode ? 'bg-gray-400' : 'bg-gray-500'
                  }`}
                />
              ))}
            </div>
          </div>
          
          {/* Thinking animation */}
          <motion.div
            animate={{ 
              rotate: [0, 360] 
            }}
            transition={{ 
              duration: 2, 
              repeat: Infinity, 
              ease: "linear" 
            }}
            className="mt-2"
          >
            <div className="w-4 h-4 border-2 border-purple-200 border-t-purple-500 rounded-full" />
          </motion.div>

          {/* Speech bubble tail */}
          <div className={`absolute left-[-8px] top-4 w-0 h-0 border-r-[8px] border-t-[8px] border-b-[8px] border-t-transparent border-b-transparent ${
            isDarkMode ? 'border-r-gray-700' : 'border-r-white'
          }`} />
        </motion.div>
      </div>
    </div>
  )
}

export default LoadingIndicator