import { motion } from 'framer-motion'
import { MapPin, CloudSun } from 'lucide-react'

export default function WeatherCard() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden"
      style={{
        borderRadius: 24,
        border: '1px solid rgba(120, 160, 255, 0.22)',
        boxShadow: `
          inset 0 1px 0 rgba(255,255,255,0.08),
          0 24px 64px rgba(0,0,0,0.4),
          0 0 40px rgba(79,140,255,0.06)
        `,
      }}
    >
      {/* 玻璃底层 */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            linear-gradient(180deg, rgba(12,20,55,0.85) 0%, rgba(18,22,70,0.75) 40%, rgba(35,28,80,0.6) 70%, rgba(45,32,65,0.55) 100%)
          `,
          backdropFilter: 'blur(24px)',
        }}
      />

      {/* 星空层 - 随机星点 */}
      <div className="absolute inset-0 pointer-events-none">
        {[
          { t: '12%', l: '15%', s: 1.5, o: 0.5, d: 0 },
          { t: '8%', l: '45%', s: 1, o: 0.3, d: 1.2 },
          { t: '18%', l: '70%', s: 2, o: 0.4, d: 2.5 },
          { t: '5%', l: '82%', s: 1, o: 0.25, d: 0.8 },
          { t: '22%', l: '25%', s: 1.5, o: 0.35, d: 3.1 },
          { t: '15%', l: '55%', s: 1, o: 0.45, d: 1.8 },
          { t: '10%', l: '90%', s: 1.5, o: 0.3, d: 2.2 },
          { t: '28%', l: '8%', s: 1, o: 0.2, d: 0.5 },
        ].map((star, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              top: star.t,
              left: star.l,
              width: star.s,
              height: star.s,
              background: 'white',
              opacity: star.o,
              boxShadow: `0 0 ${star.s * 2}px rgba(255,255,255,0.3)`,
              animation: `starTwinkle ${3 + i * 0.5}s ease-in-out infinite`,
              animationDelay: `${star.d}s`,
            }}
          />
        ))}
      </div>

      {/* 顶部蓝色星辉 */}
      <div
        className="absolute top-0 left-0 right-0 pointer-events-none"
        style={{
          height: '45%',
          background: 'radial-gradient(ellipse 80% 70% at 50% 0%, rgba(79,140,255,0.12) 0%, transparent 70%)',
        }}
      />

      {/* 紫橙色地平线渐变 */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: '55%',
          background: `
            linear-gradient(180deg,
              transparent 0%,
              rgba(139,92,246,0.06) 30%,
              rgba(167,139,250,0.1) 50%,
              rgba(251,146,60,0.08) 70%,
              rgba(245,158,11,0.04) 100%
            )
          `,
        }}
      />

      {/* 右下山体 silhouette */}
      <div
        className="absolute bottom-0 right-0 pointer-events-none"
        style={{
          width: '75%',
          height: '30%',
          background: `
            radial-gradient(ellipse 70% 90% at 85% 100%, rgba(18,12,35,0.75) 0%, transparent 55%),
            radial-gradient(ellipse 50% 70% at 60% 100%, rgba(22,16,42,0.55) 0%, transparent 50%)
          `,
        }}
      />

      {/* 底部湖面反光 */}
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-none"
        style={{
          height: '12%',
          background: `
            linear-gradient(180deg,
              rgba(79,140,255,0.06) 0%,
              rgba(139,92,246,0.04) 50%,
              transparent 100%
            )
          `,
          filter: 'blur(8px)',
        }}
      />

      {/* 暖色光晕 */}
      <div
        className="absolute pointer-events-none"
        style={{
          bottom: '-10px',
          right: '-10px',
          width: 140,
          height: 90,
          background: 'radial-gradient(ellipse, rgba(251,146,60,0.12) 0%, rgba(167,139,250,0.05) 40%, transparent 70%)',
          filter: 'blur(18px)',
        }}
      />

      {/* 卡片边缘高光 */}
      <div
        className="absolute inset-0 rounded-[24px] pointer-events-none"
        style={{
          boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.1), inset 0 0 0 1px rgba(120,160,255,0.15)',
        }}
      />

      {/* 内容层 */}
      <div className="relative z-10 p-6">
        <motion.div
          className="text-6xl font-extralight text-text-primary tracking-tighter"
          animate={{ opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          20:45
        </motion.div>
        <div className="text-sm text-text-secondary mt-1.5 font-light tracking-wide">
          5月20日 星期一
        </div>

        <div className="flex items-end gap-4 mt-7">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <CloudSun size={34} className="text-amber-300" style={{ filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.4))' }} />
            </motion.div>
            <div className="text-3xl font-extralight text-text-primary">23°C</div>
          </div>
          <div className="text-sm text-text-secondary mb-1 font-light">多云</div>
        </div>

        <div className="flex items-center gap-1.5 mt-3.5 text-xs text-text-muted">
          <MapPin size={12} />
          <span>上海市</span>
        </div>
      </div>

      <style>{`
        @keyframes starTwinkle {
          0%, 100% { opacity: 0.2; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </motion.div>
  )
}
