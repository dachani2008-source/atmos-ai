export type HapticPattern = 'light' | 'soft' | 'medium' | 'success' | 'warning';

const PATTERNS: Record<HapticPattern, number | number[]> = {
  light: 8,
  soft: 12,
  medium: 20,
  success: [12, 35, 18],
  warning: [22, 40, 22],
};

/**
 * Triggers restrained mobile haptic feedback when supported by the browser,
 * automatically respecting prefers-reduced-motion and falling back silently.
 */
export function triggerHaptic(pattern: HapticPattern): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return;
  }

  if (
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(PATTERNS[pattern]);
    } catch {
      // Ignore browser permission restrictions on vibration API
    }
  }
}
