import { Platform, StyleSheet } from 'react-native';

export const colors = {
  paper: '#FAF8F2', ink: '#172F2B', muted: '#55645F', green: '#184C42',
  border: '#D5DCD4', white: '#FFFFFF', gold: '#F4C887', error: '#8D342C',
  tint: '#EAF1EB', cream: '#F6EAD4', paleInk: '#DCE8DE',
  inputBorder: '#839188', errorPaper: '#FAECE7',
};
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { control: 12, sheet: 18 };
export const serif = Platform.select({ ios: 'Georgia', android: 'serif' });

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingTop: space.lg, paddingBottom: space.xxl, gap: space.xl },
  heading: { color: colors.ink, fontFamily: serif, fontSize: 36, lineHeight: 44 },
  subheading: { color: colors.ink, fontFamily: serif, fontSize: 26, lineHeight: 34 },
  copy: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  meta: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  label: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  reading: { color: colors.ink, fontFamily: serif, fontSize: 19, lineHeight: 30 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  sheet: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.sheet, padding: space.lg, gap: space.lg },
  rule: { height: 1, backgroundColor: colors.border },
});
