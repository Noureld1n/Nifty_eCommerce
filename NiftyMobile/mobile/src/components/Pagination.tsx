import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useScrollToTop } from './AppShell';
import { Button } from './ui';
import { useAppTheme } from '../ThemeProvider';

export function Pagination({
  page,
  totalPages,
  onChange,
  scrollsToTop = false,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** For screens where the paged list is the main content. */
  scrollsToTop?: boolean;
}) {
  const scrollToTop = useScrollToTop();
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  if (totalPages <= 1) {
    return null;
  }

  function change(nextPage: number) {
    onChange(nextPage);
    if (scrollsToTop) {
      scrollToTop();
    }
  }

  return (
    <View style={styles.row}>
      <Button
        title="Previous"
        variant="secondary"
        disabled={page <= 0}
        onPress={() => change(page - 1)}
      />
      <Text style={styles.label}>
        {page + 1} of {totalPages}
      </Text>
      <Button
        title="Next"
        variant="secondary"
        disabled={page + 1 >= totalPages}
        onPress={() => change(page + 1)}
      />
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>['theme']) {
  return StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    color: theme.colors.muted,
    fontSize: 13,
  },
  });
}
