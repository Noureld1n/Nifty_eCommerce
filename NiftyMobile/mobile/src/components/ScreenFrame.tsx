import { useMemo, type PropsWithChildren } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useAppTheme } from '../ThemeProvider';
import { useScreenTitle } from './AppShell';
import { Alert } from './ui';

/** Title, subtitle and the result of the last action, the same on every account and admin screen. */
export function ScreenFrame({
  title,
  subtitle,
  error,
  notice,
  children,
}: PropsWithChildren<{
  title: string;
  subtitle: string;
  error?: string;
  notice?: string;
}>) {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  useScreenTitle(title);
  return (
    <>
      <Text style={styles.subtitle}>{subtitle}</Text>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {children}
    </>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
    subtitle: {
      color: theme.colors.muted,
      fontSize: 15,
      lineHeight: 22,
    },
  });
}
