import { router, usePathname, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/theme';
import { PText } from './ui';

const TABS: { href: Href; path: string; label: string }[] = [
  { href: '/', path: '/', label: 'INÍCIO' },
  { href: '/horarios', path: '/horarios', label: 'HORÁRIOS' },
  { href: '/avatar', path: '/avatar', label: 'AVATAR' },
  { href: '/casa', path: '/casa', label: 'CASA' },
];

export function TabBar() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.panel, borderTopWidth: 3, borderTopColor: C.line, paddingBottom: insets.bottom }}>
      {TABS.map((t) => {
        const on = path === t.path;
        return (
          <Pressable key={t.path} onPress={() => router.navigate(t.href)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 14, backgroundColor: on ? C.panel2 : 'transparent' }}>
            <PText style={{ fontSize: 8, color: on ? C.kibble : C.muted }}>{t.label}</PText>
          </Pressable>
        );
      })}
    </View>
  );
}
