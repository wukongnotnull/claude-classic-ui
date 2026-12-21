/**
 * Tailwind CSS Theme Extension — Claude Desktop Classic UI (1.x)
 * Pair with:
 *   @import "./claude-classic.css";
 *   @import "./claude-classic-prose.css";
 *   @import "./claude-classic-components.css";
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', '[data-mode="dark"]'],
  theme: {
    extend: {
      colors: {
        clay: {
          DEFAULT: 'var(--cds-clay, #d97757)',
          brand: 'var(--brand, #c6613f)',
          hover: 'var(--cds-clay-hover, #cc5a36)',
          light: 'var(--cds-clay-light, #fbf3ef)',
        },
        ivory: '#faf9f5',
        slateInk: '#141413',
        oat: 'var(--cds-oat, #e3dacc)',
        surface: {
          0: 'var(--cds-surface-0)',
          1: 'var(--cds-surface-1)',
          2: 'var(--cds-surface-2)',
          3: 'var(--cds-surface-3)',
          popover: 'var(--cds-surface-popover)',
          user: 'var(--cds-bg-user-message)',
          code: 'var(--cds-code-bg)',
        },
        ink: {
          primary: 'var(--cds-text-primary)',
          secondary: 'var(--cds-text-secondary)',
          muted: 'var(--cds-text-muted)',
        },
        borderToken: {
          DEFAULT: 'var(--cds-border)',
          strong: 'var(--cds-border-strong)',
        },
        accent: 'var(--cds-accent)',
        danger: 'var(--cds-danger)',
        success: 'var(--cds-success)',
        warning: 'var(--cds-warning)',
      },
      fontFamily: {
        sans: ['var(--cds-font-sans)'],
        serif: ['var(--cds-font-serif)'],
        prose: ['var(--cds-font-prose)'],
        voice: ['var(--cds-font-serif)'],
        mono: ['var(--cds-font-mono)'],
        dyslexic: ['var(--cds-font-dyslexic)'],
      },
      borderRadius: {
        xs: 'var(--radius-xs, 2px)',
        sm: 'var(--radius-sm, 4px)',
        md: 'var(--radius-md, 6px)',
        lg: 'var(--radius-lg, 8px)',
        panel: 'var(--cds-panel-radius, 10px)',
        xl: 'var(--radius-xl, 12px)',
        card: 'var(--radius-card, 12px)',
        '2xl': 'var(--radius-2xl, 16px)',
        bubble: 'var(--cds-message-bubble-radius, 18px)',
        composer: 'var(--cds-radius-composer, 20px)',
        pill: 'var(--cds-radius-pill, 9999px)',
      },
      boxShadow: {
        sm: 'var(--cds-shadow-sm)',
        md: 'var(--cds-shadow-md)',
        lg: 'var(--cds-shadow-lg)',
        popover: 'var(--cds-shadow-popover)',
        'floating-sidebar': 'var(--cds-shadow-floating-sidebar)',
        panel: 'var(--cds-panel-shadow)',
        'panel-hover': 'var(--cds-panel-shadow-hover)',
        composer: 'var(--cds-shadow-composer)',
        'composer-hover': 'var(--cds-shadow-composer-hover)',
        'composer-focus': 'var(--cds-shadow-composer-focus)',
        'focus-clay': 'var(--cds-focus-shadow)',
        'drop-glow': 'var(--cds-shadow-drop-glow)',
      },
      transitionTimingFunction: {
        swift: 'var(--cds-ease-swift)',
        expand: 'var(--cds-ease-expand)',
        snap: 'var(--cds-ease-snap)',
        overshoot: 'var(--cds-ease-overshoot)',
        pop: 'var(--cds-ease-pop)',
      },
      transitionDuration: {
        fast: '60ms',
        snap: '120ms',
        base: '200ms',
        sheet: '300ms',
        slow: '450ms',
      },
      animation: {
        'message-fade-up': 'cds-message-fade-up 0.42s cubic-bezier(0.34, 1.3, 0.64, 1)',
        'spark-generate': 'cds-spark-generate 3.2s linear infinite',
        'stream-cursor': 'cds-stream-cursor 0.9s ease-in-out infinite',
        'quiet-dot': 'timeline-quiet-dot 1.9s cubic-bezier(0.4, 0, 0.2, 1) infinite',
        'clay-breathe': 'dframe-clay-breathe 3s ease-in-out infinite',
        'skeleton-sweep': 'cds-skeleton-sweep 2s linear infinite',
        'saved-decay': 'saved-check-decay 0.35s cubic-bezier(0.165, 0.84, 0.44, 1) 2.2s forwards',
      },
    },
  },
  plugins: [],
};
