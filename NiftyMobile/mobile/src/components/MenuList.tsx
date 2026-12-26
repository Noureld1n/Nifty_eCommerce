import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useAppTheme } from '../ThemeProvider';
import { Chevron } from './Chevron';

export function MenuList({ items }: { items: { label: string; href: Href }[] }) {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <Pressable
          accessibilityRole="link"
          key={item.label}
          onPress={() => router.push(item.href)}
          style={({ pressed }) => [
            styles.row,
            index > 0 && styles.divider,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.label}>{item.label}</Text>
          <Chevron direction="right" />
        </Pressable>
      ))}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    list: {
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.colors.line,
      borderRadius: theme.radius.card,
      backgroundColor: theme.colors.surface,
    },
    row: {
      minHeight: 54,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    divider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.line,
    },
    pressed: {
      backgroundColor: theme.colors.surfaceAlt,
    },
    label: {
      flex: 1,
      color: theme.colors.ink,
      fontSize: 16,
      fontWeight: '600',
    },
  });
}
