import { useMemo, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '../ThemeProvider';

/** A product photo that falls back to the Nifty initial when it is missing or fails to load. */
export function ProductImage({
  uri,
  label,
  style,
}: {
  uri: string | null | undefined;
  label: string;
  style: StyleProp<ViewStyle>;
}) {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View style={[styles.frame, style]}>
      {uri && uri !== failedUri ? (
        <Image
          accessibilityLabel={label}
          onError={() => setFailedUri(uri)}
          resizeMode="cover"
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Text style={styles.fallback}>N</Text>
      )}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    frame: {
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: theme.colors.infoBackground,
    },
    fallback: {
      color: theme.colors.skyDeep,
      fontSize: 32,
      fontWeight: '800',
    },
  });
}
