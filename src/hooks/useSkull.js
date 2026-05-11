import { useTheme } from '../context/ThemeContext';

/**
 * Returns the correct skull image path for the current theme.
 * skull-light.png = white reaper (for dark backgrounds)
 * skull-dark.png  = black reaper (for light backgrounds)
 */
export function useSkull() {
  const { theme } = useTheme();
  return theme === 'dark' ? '/skull-light.png' : '/skull-dark.png';
}
