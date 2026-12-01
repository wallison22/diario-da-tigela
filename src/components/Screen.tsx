import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/theme';
import { PText, Toast } from './ui';

export function Screen({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 40 }}>
          <PText style={{ color: C.kibble, fontSize: 14, lineHeight: 22, flexShrink: 1 }}>{title}</PText>
          {right}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const ToastCtx = createContext<(text: string) => void>(() => {});

// toast global, fica em cima da tab bar
export function ToastProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const show = useCallback((t: string) => {
    setText(t);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      <View style={{ flex: 1 }}>
        {children}
        <Toast text={text} />
      </View>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
