import { useBigScreen } from './useBigScreen';
import { useListLayout } from './useListLayout';
import { useResumeSetting } from './useResumeSetting';
import { useTheme } from './useTheme';

/** The viewer's settings and their setters, as the settings window takes them. */
export function useSettings() {
  const [theme, onTheme] = useTheme();
  const [listLayout, onListLayout] = useListLayout();
  const [isBigScreen, onBigScreen] = useBigScreen();
  const [resume, onResume] = useResumeSetting();
  return {
    theme,
    onTheme,
    listLayout,
    onListLayout,
    isBigScreen,
    onBigScreen,
    resume,
    onResume,
  };
}
