import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { space, styles } from './theme';
import { usePageGutters } from './ui';

export function NoteFormLayout({ children, actions }) {
  const headerHeight = useHeaderHeight();
  const paddingHorizontal = usePageGutters();
  const [height, setHeight] = useState(0);
  const [actionHeight, setActionHeight] = useState(0);
  const scroll = useRef(null);
  const offset = useRef(0);
  const visibleHeight = useRef(0);
  const contentHeight = useRef(0);

  // If pinning the actions would crowd out the fields, scroll the entire form.
  const fieldSpace = height - actionHeight - space.xxl;
  const inline = height > 0 && fieldSpace < 160;
  const available = inline ? height : fieldSpace;

  function revealFocusedInput() {
    const input = TextInput.State.currentlyFocusedInput();
    const inner = scroll.current?.getInnerViewRef();
    if (!input || !inner) return;
    input.measureLayout(inner, (_x, top, _width, inputHeight) => {
      if (!input.isFocused() || !visibleHeight.current) return;
      const current = offset.current;
      const bottom = top + inputHeight + space.sm;
      let target = current;
      if (top < current) target = Math.max(0, top - space.sm);
      else if (bottom > current + visibleHeight.current) target = bottom - visibleHeight.current;
      if (Math.abs(target - current) > 1) scroll.current?.scrollTo({ y: target, animated: false });
    });
  }

  function onScrollLayout(event) {
    const next = event.nativeEvent.layout.height;
    const previous = visibleHeight.current;
    visibleHeight.current = next;
    if (previous && next < previous) revealFocusedInput();
  }

  const buttons = <View style={local.actions} onLayout={event => setActionHeight(event.nativeEvent.layout.height)}>
    {actions}
  </View>;

  const content = <View style={local.fill} onLayout={event => setHeight(event.nativeEvent.layout.height)}>
    <ScrollView ref={scroll} style={local.scroll}
      contentContainerStyle={[styles.content, { paddingHorizontal }, !inline && local.aboveActions]}
      contentInsetAdjustmentBehavior="never" automaticallyAdjustKeyboardInsets={false}
      keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
      onScroll={event => { offset.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}
      onLayout={onScrollLayout} onFocus={revealFocusedInput}
      onContentSizeChange={(_width, next) => {
        const previous = contentHeight.current;
        contentHeight.current = next;
        if (previous && next > previous) revealFocusedInput();
      }}>
      {children(height ? Math.max(64, available - 2 * space.lg) : undefined)}
      {inline && buttons}
    </ScrollView>
    {!inline && <View style={[styles.content, local.footer, { paddingHorizontal }]}>{buttons}</View>}
  </View>;

  return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.page}>
    {Platform.OS === 'ios'
      ? <KeyboardAvoidingView style={local.fill} behavior="padding" keyboardVerticalOffset={headerHeight}>
        {content}
      </KeyboardAvoidingView>
      : content}
  </SafeAreaView>;
}

const local = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  actions: { gap: space.xl },
  aboveActions: { paddingBottom: space.xl },
  footer: { paddingTop: 0, flexShrink: 0 },
});
