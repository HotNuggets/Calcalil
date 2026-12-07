import { useCallback, useEffect, useState } from 'react'

export type ToggleKey =
  | 'contrast'
  | 'grayscale'
  | 'invert'
  | 'links'
  | 'readable'
  | 'spacing'
  | 'noAnim'
  | 'bigCursor'
  | 'focus'

export type AccessibilitySettings = Record<ToggleKey, boolean> & {
  textScale: number
}

export const TEXT_SCALE_MIN = 1
export const TEXT_SCALE_MAX = 1.5
export const TEXT_SCALE_STEP = 0.1

const STORAGE_KEY = 'calcalil-a11y'

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  textScale: 1,
  contrast: false,
  grayscale: false,
  invert: false,
  links: false,
  readable: false,
  spacing: false,
  noAnim: false,
  bigCursor: false,
  focus: false,
}

const CLASS_MAP: Record<ToggleKey, string> = {
  contrast: 'a11y-contrast',
  grayscale: 'a11y-grayscale',
  invert: 'a11y-invert',
  links: 'a11y-links',
  readable: 'a11y-readable',
  spacing: 'a11y-spacing',
  noAnim: 'a11y-no-anim',
  bigCursor: 'a11y-big-cursor',
  focus: 'a11y-focus',
}

const loadSettings = (): AccessibilitySettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

const round = (n: number) => Math.round(n * 10) / 10

export const useAccessibilitySettings = () => {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings)

  useEffect(() => {
    const html = document.documentElement
    ;(Object.keys(CLASS_MAP) as ToggleKey[]).forEach((key) => {
      html.classList.toggle(CLASS_MAP[key], settings[key])
    })

    const root = document.getElementById('root')
    if (root) {
      root.style.zoom = settings.textScale === 1 ? '' : String(settings.textScale)
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      /* storage unavailable – settings still apply for this session */
    }
  }, [settings])

  const toggle = useCallback((key: ToggleKey) => {
    setSettings((s) => {
      const next = { ...s, [key]: !s[key] }
      // Contrast, grayscale and invert are mutually exclusive colour modes
      if (next[key] && (key === 'contrast' || key === 'grayscale' || key === 'invert')) {
        ;(['contrast', 'grayscale', 'invert'] as const).forEach((k) => {
          if (k !== key) next[k] = false
        })
      }
      return next
    })
  }, [])

  const increaseText = useCallback(() => {
    setSettings((s) => ({ ...s, textScale: round(Math.min(TEXT_SCALE_MAX, s.textScale + TEXT_SCALE_STEP)) }))
  }, [])

  const decreaseText = useCallback(() => {
    setSettings((s) => ({ ...s, textScale: round(Math.max(TEXT_SCALE_MIN, s.textScale - TEXT_SCALE_STEP)) }))
  }, [])

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), [])

  const isModified = JSON.stringify(settings) !== JSON.stringify(DEFAULT_SETTINGS)

  return { settings, toggle, increaseText, decreaseText, reset, isModified }
}
