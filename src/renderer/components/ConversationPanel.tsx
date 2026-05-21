import { motion } from 'framer-motion'
import type { Message } from '../types/assistant'

interface ConversationPanelProps {
  messages: Message[]
}

export default function ConversationPanel({ messages }: ConversationPanelProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-text-primary">对话</h2>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-hide space-y-4 pr-2">
        {messages.map((message, index) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.2), ease: [0.22, 1, 0.36, 1] }}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-4 py-3 rounded-2xl ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-accent-cyan/25 to-accent-violet/20 border border-accent-cyan/25 text-text-primary rounded-br-md bubble-user-shine'
                  : 'bg-white/[0.07] border border-white/[0.1] text-text-primary rounded-bl-md bubble-ai-glow'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-5 h-5 rounded-full orb-gradient" />
                  <span className="text-xs text-accent-violet font-medium">Aura</span>
                </div>
              )}
              <p className="text-sm leading-relaxed whitespace-pre-line">{message.content}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}