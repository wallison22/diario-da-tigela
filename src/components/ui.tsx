import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { C, F } from '@/theme';

// a fonte Press Start 2P não tem maiúscula com acento, então tiro (o Ç funciona)
const ACCENTS: Record<string, string> = {
  Á: 'A', À: 'A', Â: 'A', Ã: 'A', É: 'E', Ê: 'E', Í: 'I', Ó: 'O', Ô: 'O', Õ: 'O', Ú: 'U',
  á: 'a', à: 'a', â: 'a', ã: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', õ: 'o', ú: 'u',
};
const plain = (v: ReactNode): ReactNode =>
  typeof v === 'string' ? v.replace(/[ÁÀÂÃÉÊÍÓÔÕÚáàâãéêíóôõú]/g, (c) => ACCENTS[c] ?? c) : Array.isArray(v) ? v.map(plain) : v;

export function PText({ style, children, ...p }: TextProps & { style?: StyleProp<TextStyle> }) {
  return <Text {...p} style={[s.pixel, style]}>{plain(children)}</Text>;
}

export function TText({ style, ...p }: TextProps & { style?: StyleProp<TextStyle> }) {
  return <Text {...p} style={[s.term, style]} />;
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

type BtnProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'normal' | 'danger' | 'selected';
  size?: 'big' | 'normal' | 'small';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const VARIANTS = {
  primary: { bg: C.kibble, border: C.kibbleDark, fg: C.bg },
  selected: { bg: C.kibble, border: C.kibbleDark, fg: C.bg },
  normal: { bg: C.panel2, border: C.line, fg: C.ink },
  danger: { bg: '#5A2436', border: C.bad, fg: C.ink },
};
const SIZES = { big: { fs: 15, pv: 16, ph: 18 }, normal: { fs: 10, pv: 11, ph: 12 }, small: { fs: 8, pv: 8, ph: 9 } };

export function PixelButton({ label, onPress, variant = 'normal', size = 'normal', disabled, style, accessibilityLabel }: BtnProps) {
  const v = VARIANTS[variant];
  const z = SIZES[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected: variant === 'selected' }}
      style={[{ marginTop: 3, marginLeft: 3, opacity: disabled ? 0.45 : 1 }, style]}
    >
      {({ pressed }) => (
        <View style={{ backgroundColor: C.shadow, borderRadius: 3 }}>
          <View
            style={{
              backgroundColor: v.bg, borderColor: v.border, borderWidth: 3, borderRadius: 3,
              paddingVertical: z.pv, paddingHorizontal: z.ph, alignItems: 'center',
              transform: [{ translateX: pressed ? 0 : -3 }, { translateY: pressed ? 0 : -3 }],
            }}
          >
            <PText style={{ color: v.fg, fontSize: z.fs, lineHeight: z.fs * 1.5, textAlign: 'center' }}>{label}</PText>
          </View>
        </View>
      )}
    </Pressable>
  );
}

export function Chip({ label, color = C.muted, bg = C.panel2 }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <PText style={{ fontSize: 7, lineHeight: 11, color }}>{label}</PText>
    </View>
  );
}

type Action = { label: string; onPress: () => void; variant?: BtnProps['variant'] };

export function PixelDialog({ visible, title, message, actions, onClose, children }: {
  visible: boolean; title: string; message?: string; actions: Action[]; onClose: () => void; children?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Fechar">
        <Pressable style={[s.panel, { width: '100%', maxWidth: 420, gap: 14 }]} onPress={() => {}}>
          <PText style={{ color: C.kibble, fontSize: 12, lineHeight: 18 }}>{title}</PText>
          {message ? <TText style={{ fontSize: 22, lineHeight: 24 }}>{message}</TText> : null}
          {children}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
            {actions.map((a) => (
              <PixelButton key={a.label} label={a.label} onPress={a.onPress} variant={a.variant} />
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Toast({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={s.toast} pointerEvents="none" accessibilityLiveRegion="polite">
      <TText style={{ color: C.bg, fontSize: 21, lineHeight: 22 }}>{text}</TText>
    </View>
  );
}

const s = StyleSheet.create({
  pixel: { fontFamily: F.pixel, color: C.ink, fontSize: 11, lineHeight: 17 },
  term: { fontFamily: F.term, color: C.ink, fontSize: 21, lineHeight: 23 },
  panel: { backgroundColor: C.panel, borderColor: C.line, borderWidth: 3, borderRadius: 4, padding: 14, gap: 10 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,6,18,0.7)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  toast: {
    position: 'absolute', left: 16, right: 16, bottom: 84, backgroundColor: C.ink, borderRadius: 3,
    paddingVertical: 10, paddingHorizontal: 12, borderWidth: 3, borderColor: C.kibble, zIndex: 50, elevation: 12,
  },
});
