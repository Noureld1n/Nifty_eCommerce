import Svg, { Path } from 'react-native-svg';
import { useAppTheme } from '../ThemeProvider';

export function Chevron({ direction }: { direction: 'down' | 'right' }) {
  const { theme } = useAppTheme();
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path
        d={direction === 'down' ? 'm4 6 4 4 4-4' : 'm6 4 4 4-4 4'}
        stroke={theme.colors.muted}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
