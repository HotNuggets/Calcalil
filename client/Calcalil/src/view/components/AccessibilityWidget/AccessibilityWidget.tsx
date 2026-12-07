import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import styles from './AccessibilityWidget.module.scss'
import {
  TEXT_SCALE_MAX,
  TEXT_SCALE_MIN,
  useAccessibilitySettings,
  type ToggleKey,
} from './useAccessibilitySettings'

const TOGGLES: { key: ToggleKey; label: string; icon: string }[] = [
  { key: 'contrast', label: 'ניגודיות גבוהה', icon: '◐' },
  { key: 'grayscale', label: 'גווני אפור', icon: '▨' },
  { key: 'invert', label: 'היפוך צבעים', icon: '⇄' },
  { key: 'links', label: 'הדגשת קישורים', icon: '🔗' },
  { key: 'readable', label: 'גופן קריא', icon: 'Aa' },
  { key: 'spacing', label: 'ריווח טקסט', icon: '↕' },
  { key: 'noAnim', label: 'עצירת אנימציות', icon: '⏸' },
  { key: 'bigCursor', label: 'סמן גדול', icon: '➤' },
  { key: 'focus', label: 'הדגשת פוקוס', icon: '▣' },
]

const PANEL_ID = 'a11y-panel'

const AccessibilityWidget = () => {
  const [open, setOpen] = useState(false)
  const { settings, toggle, increaseText, decreaseText, reset, isModified } = useAccessibilitySettings()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    panelRef.current?.querySelector<HTMLElement>('button, a')?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
        return
      }
      // Keep keyboard focus inside the open panel
      if (e.key === 'Tab' && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, close])

  const textPercent = Math.round(settings.textScale * 100)

  return createPortal(
    <div className={styles.widget} dir="rtl" lang="he">
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.trigger} ${isModified ? styles.active : ''}`}
        aria-label="תפריט נגישות"
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false">
          <circle cx="12" cy="4" r="2" fill="currentColor" />
          <path
            fill="currentColor"
            d="M19 8.5c0 .55-.45 1-1 1h-4v3.2l2.9 6.4a1 1 0 1 1-1.82.82L12.4 14h-.8l-2.68 5.92a1 1 0 1 1-1.82-.82L10 12.7V9.5H6a1 1 0 0 1 0-2h12c.55 0 1 .45 1 1z"
          />
        </svg>
        <span className={styles.triggerText}>נגישות</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={PANEL_ID}
          className={styles.panel}
          role="dialog"
          aria-modal="false"
          aria-labelledby="a11y-panel-title"
        >
          <div className={styles.header}>
            <h2 id="a11y-panel-title" className={styles.title}>
              נגישות
            </h2>
            <button type="button" className={styles.closeBtn} aria-label="סגירת תפריט נגישות" onClick={close}>
              ✕
            </button>
          </div>

          <div className={styles.textSize} role="group" aria-label="גודל טקסט">
            <span className={styles.textSizeLabel}>גודל טקסט</span>
            <div className={styles.textSizeControls}>
              <button
                type="button"
                className={styles.sizeBtn}
                onClick={decreaseText}
                disabled={settings.textScale <= TEXT_SCALE_MIN}
                aria-label="הקטנת טקסט"
              >
                א−
              </button>
              <span className={styles.sizeValue} aria-live="polite">
                {textPercent}%
              </span>
              <button
                type="button"
                className={styles.sizeBtn}
                onClick={increaseText}
                disabled={settings.textScale >= TEXT_SCALE_MAX}
                aria-label="הגדלת טקסט"
              >
                א+
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {TOGGLES.map(({ key, label, icon }) => (
              <button
                key={key}
                type="button"
                className={`${styles.option} ${settings[key] ? styles.optionOn : ''}`}
                aria-pressed={settings[key]}
                onClick={() => toggle(key)}
              >
                <span className={styles.optionIcon} aria-hidden="true">
                  {icon}
                </span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button type="button" className={styles.resetBtn} onClick={reset} disabled={!isModified}>
            ↺ איפוס הגדרות נגישות
          </button>

          <Link to="/accessibility" className={styles.statementLink} onClick={() => setOpen(false)}>
            הצהרת נגישות
          </Link>
        </div>
      )}
    </div>,
    document.body,
  )
}

export default AccessibilityWidget
