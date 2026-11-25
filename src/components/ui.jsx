import { useEffect, useState } from 'react';
import {
  AccessibilityInfo, ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, serif, space, styles } from './theme';

export { colors, styles } from './theme';

export function usePageGutters() {
  const { width } = useWindowDimensions();
  if (width >= 600) return space.xxl;
  return width < 375 ? space.lg : space.xl;
}

export function Page({ children, top = false, narrow = false }) {
  const paddingHorizontal = usePageGutters();
  return <SafeAreaView edges={top ? ['top', 'bottom', 'left', 'right'] : ['bottom', 'left', 'right']} style={styles.page}>
    <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal }, narrow && local.narrow]}
      contentInsetAdjustmentBehavior="never" automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
      {children}
    </ScrollView>
  </SafeAreaView>;
}

// A simplified cloth spine and page lines echo the Folio wordmark.
export function BookMark({ small = false }) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[local.mark, small && local.smallMark]}>
    <View style={local.bookLine} /><View style={[local.bookLine, local.shortLine]} />
  </View>;
}

export function Brand() {
  return <View accessible accessibilityLabel="Folio" style={local.brand}>
    <BookMark small /><Text style={local.wordmark}>Folio</Text>
  </View>;
}

const tones = {
  primary: { fill: colors.green, text: colors.white },
  accent: { fill: colors.gold, text: colors.ink },
  secondary: { fill: colors.tint, text: colors.green },
  link: { fill: 'transparent', text: colors.green },
  danger: { fill: 'transparent', text: colors.error },
};

export function Button({ children, onPress, busy = false, tone = 'primary', disabled = false }) {
  const { fill, text } = tones[tone];
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || disabled, busy }}
    disabled={busy || disabled} onPress={onPress}
    style={({ pressed }) => [local.button, { backgroundColor: fill }, tone === 'link' && local.link,
      disabled && local.disabled, pressed && local.pressed]}>
    {busy && <ActivityIndicator accessible={false} color={text} />}
    <Text style={[local.buttonText, { color: text }]}>{children}</Text>
  </Pressable>;
}

export function Field({ label, inputRef, style, ...props }) {
  const [focused, setFocused] = useState(false);
  return <View style={local.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <TextInput ref={inputRef} accessibilityLabel={label} placeholderTextColor={colors.muted}
      selectionColor={Platform.OS === 'android' ? '#B4D6BC' : colors.green} cursorColor={colors.green}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={[local.field, focused && local.focused, style]} {...props} />
  </View>;
}

export function Notice({ children, info = false }) {
  // Android observes the live region. VoiceOver needs an announcement for an inline update.
  useEffect(() => {
    if (children && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(children, { queue: true });
  }, [children]);
  if (!children) return null;
  return <View style={[local.notice, info && local.infoNotice]}>
    <Text accessibilityRole={info ? 'text' : 'alert'} accessibilityLiveRegion="polite"
      style={[styles.copy, { color: info ? colors.green : colors.error }]}>{children}</Text>
  </View>;
}

export function Loading({ label }) {
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityState={{ busy: true }} accessibilityLiveRegion="polite" style={local.loading}>
    <ActivityIndicator color={colors.green} /><Text style={styles.copy}>{label}</Text>
  </View>;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const local = StyleSheet.create({
  narrow: { maxWidth: 520 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wordmark: { color: colors.ink, fontFamily: serif, fontSize: 29 },
  mark: { width: 38, height: 46, paddingLeft: 6, paddingTop: 10, gap: 4, backgroundColor: colors.cream,
    borderRadius: 4, borderWidth: 1, borderLeftWidth: 5, borderColor: colors.green, transform: [{ rotate: '-6deg' }] },
  smallMark: { width: 22, height: 27, paddingLeft: 3, paddingTop: 6, gap: 2, borderLeftWidth: 4 },
  bookLine: { height: 1, width: '65%', backgroundColor: colors.green },
  shortLine: { width: '40%' },
  button: { minHeight: 48, paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.control,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, maxWidth: '100%' },
  buttonText: { flexShrink: 1, textAlign: 'center', fontSize: 16, lineHeight: 22, fontWeight: '600' },
  link: { paddingHorizontal: space.sm },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.76 },
  fieldGroup: { gap: space.sm },
  field: { minHeight: 52, paddingHorizontal: space.md, paddingVertical: space.md, borderWidth: 2,
    borderColor: colors.inputBorder, backgroundColor: colors.white, borderRadius: radius.control, color: colors.ink, fontSize: 17 },
  focused: { borderColor: colors.green, backgroundColor: colors.paper },
  notice: { borderLeftWidth: 3, borderColor: colors.error, borderRadius: 6, backgroundColor: colors.errorPaper,
    paddingHorizontal: space.lg, paddingVertical: space.md },
  infoNotice: { borderColor: colors.green, backgroundColor: colors.tint },
  loading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.md,
    padding: space.xl, backgroundColor: colors.tint, borderRadius: radius.sheet },
});
