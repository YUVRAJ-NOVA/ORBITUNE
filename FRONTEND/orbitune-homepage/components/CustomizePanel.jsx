"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Settings, Palette, Sliders, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function CustomizePanel({ config, onConfigChange }) {
  const [isOpen, setIsOpen] = useState(false)

  // Load saved config from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('orbitune-grid-config')
    if (saved) {
      try {
        onConfigChange(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to load saved config:', e)
      }
    }
  }, [onConfigChange])

  // Save config to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('orbitune-grid-config', JSON.stringify(config))
  }, [config])

  const handleChange = (key, value) => {
    onConfigChange({ ...config, [key]: value })
  }

  const resetToDefault = () => {
    const defaultConfig = {
      sensitivity: 0.55,
      lineThickness: 1,
      linesColor: '#392e4e',
      gridScale: 0.1,
      scanColor: '#FF9FFC',
      scanOpacity: 0.4,
      lineJitter: 0.1,
      scanGlow: 0.5,
      scanSoftness: 2,
      enablePost: true,
      bloomIntensity: 0.6,
      chromaticAberration: 0.002,
      noiseIntensity: 0.01,
    }
    onConfigChange(defaultConfig)
  }

  return (
    <>
      {/* Customize Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="interactive hover-scale h-8 w-8 sm:h-9 sm:w-9 p-0"
      >
        <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </Button>

      {/* Side Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: 380 }}
            animate={{ x: 0 }}
            exit={{ x: 380 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-16 bottom-0 w-80 bg-gradient-to-b from-black/80 via-black/70 to-black/80 backdrop-blur-xl border-l border-white/20 shadow-2xl z-40 overflow-hidden pointer-events-auto"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-primary/20 to-pink-500/20 border-b border-white/10 px-5 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold font-orbitron gradient-text flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    GRID CONTROL
                  </h2>
                  <p className="text-xs font-electrolize text-muted-foreground mt-1">Customize your experience</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                  className="hover:bg-red-500/20 hover:text-red-500 transition-all h-9 w-9 p-0 rounded-full"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div 
              className="h-[calc(100%-140px)] overflow-y-auto px-5 py-5 space-y-6"
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(139, 92, 246, 0.6) rgba(0, 0, 0, 0.3)'
              }}
            >
              {/* Colors Section */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <h3 className="text-sm font-bold font-orbitron text-primary uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Palette className="h-4 w-4" />
                  Colors
                </h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium font-electrolize text-foreground/80 mb-2 block">Grid Lines</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={config.linesColor}
                        onChange={(e) => handleChange('linesColor', e.target.value)}
                        className="w-12 h-12 rounded-lg border-2 border-white/20 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={config.linesColor}
                        onChange={(e) => handleChange('linesColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs font-mono focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium font-electrolize text-foreground/80 mb-2 block">Scan Wave</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={config.scanColor}
                        onChange={(e) => handleChange('scanColor', e.target.value)}
                        className="w-12 h-12 rounded-lg border-2 border-white/20 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={config.scanColor}
                        onChange={(e) => handleChange('scanColor', e.target.value)}
                        className="flex-1 px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-xs font-mono focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Parameters Section */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <h3 className="text-sm font-bold font-orbitron text-primary uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Sliders className="h-4 w-4" />
                  Parameters
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Line Thickness</span>
                      <span className="font-mono text-primary">{config.lineThickness.toFixed(1)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.1"
                      max="3"
                      step="0.1"
                      value={config.lineThickness}
                      onChange={(e) => handleChange('lineThickness', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Grid Scale</span>
                      <span className="font-mono text-primary">{config.gridScale.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.05"
                      max="0.5"
                      step="0.01"
                      value={config.gridScale}
                      onChange={(e) => handleChange('gridScale', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Line Jitter</span>
                      <span className="font-mono text-primary">{config.lineJitter.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={config.lineJitter}
                      onChange={(e) => handleChange('lineJitter', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Scan Opacity</span>
                      <span className="font-mono text-primary">{config.scanOpacity.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={config.scanOpacity}
                      onChange={(e) => handleChange('scanOpacity', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Scan Glow</span>
                      <span className="font-mono text-primary">{config.scanGlow.toFixed(1)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.1"
                      max="2"
                      step="0.1"
                      value={config.scanGlow}
                      onChange={(e) => handleChange('scanGlow', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Scan Softness</span>
                      <span className="font-mono text-primary">{config.scanSoftness.toFixed(1)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="5"
                      step="0.1"
                      value={config.scanSoftness}
                      onChange={(e) => handleChange('scanSoftness', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                </div>
              </div>

              {/* Effects Section */}
              <div className="bg-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                <h3 className="text-sm font-bold font-orbitron text-primary uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Sparkles className="h-4 w-4" />
                  Effects
                </h3>

                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2">
                    <span className="text-xs font-medium font-electrolize text-foreground/80">Post-Processing</span>
                    <button
                      onClick={() => handleChange('enablePost', !config.enablePost)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${config.enablePost ? 'bg-primary' : 'bg-gray-600'}`}
                    >
                      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${config.enablePost ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Bloom Intensity</span>
                      <span className="font-mono text-primary">{config.bloomIntensity.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={config.bloomIntensity}
                      onChange={(e) => handleChange('bloomIntensity', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Chromatic Aberration</span>
                      <span className="font-mono text-primary">{config.chromaticAberration.toFixed(4)}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="0.01"
                      step="0.0001"
                      value={config.chromaticAberration}
                      onChange={(e) => handleChange('chromaticAberration', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div>
                    <label className="flex justify-between text-xs font-medium font-electrolize text-foreground/80 mb-2">
                      <span>Noise Intensity</span>
                      <span className="font-mono text-primary">{config.noiseIntensity.toFixed(3)}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="0.05"
                      step="0.001"
                      value={config.noiseIntensity}
                      onChange={(e) => handleChange('noiseIntensity', parseFloat(e.target.value))}
                      className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 bg-black/90 backdrop-blur-xl p-4">
              <Button
                onClick={resetToDefault}
                className="w-full gradient-bg text-white font-electrolize font-bold tracking-wider py-3 text-sm hover:shadow-lg hover:shadow-primary/50 transition-all"
              >
                RESET TO DEFAULT
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
