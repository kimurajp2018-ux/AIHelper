import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface PremiumGlassCardProps {
  children: ReactNode
  className?: string
  onClick?: () => void
  disabled?: boolean
  whileHover?: { scale?: number; y?: number }
}

export default function PremiumGlassCard({
  children,
  className = '',
  onClick,
  disabled = false,
  whileHover = { scale: 1.005, y: -2 },
}: PremiumGlassCardProps) {
  return (
    <motion.div
      whileHover={disabled ? undefined : whileHover}
      whileTap={disabled ? undefined : { scale: 0.99 }}
      onClick={disabled ? undefined : onClick}
      className={`premium-glass ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {children}
    </motion.div>
  )
}
