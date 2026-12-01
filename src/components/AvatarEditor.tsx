import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ACCS, ANIM_MS, ANIMS, avatarOffsets, avatarSprite, HAIRS, SHIRTS, SKINS, STYLES, type AvatarConfig } from '@/pixel/avatar';
import { C, F } from '@/theme';
import { PixelSprite } from './PixelSprite';
import { PixelButton, PText } from './ui';
import { useNow } from './useNow';

function LiveAvatar({ avatar, playAt, scale }: { avatar: AvatarConfig; playAt: number; scale: number }) {
  const now = useNow(100);
  const play = now - playAt < ANIM_MS ? now - playAt : -1;
  const off = avatarOffsets(avatar, play);
  return (
    <View style={{ paddingTop: 6 * scale }}>
      <PixelSprite grid={avatarSprite(avatar, now, play)} scale={scale} flip={off.flip} lean={off.lean} leanBelow={27}
        style={{ transform: [{ translateY: off.dy * scale }] }} />
    </View>
  );
}

function Swatches({ list, value, onPick, label }: { list: string[]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <View style={st.row}>
      {list.map((c) => (
        <Pressable key={c} onPress={() => onPick(c)} accessibilityRole="button" accessibilityLabel={`${label} ${c}`}
          accessibilityState={{ selected: value === c }}
          style={[st.sw, { backgroundColor: c }, value === c && st.swOn]} />
      ))}
    </View>
  );
}

function Options<T extends string>({ list, value, onPick }: { list: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <View style={st.row}>
      {list.map(([v, l]) => (
        <PixelButton key={v} label={l} size="small" variant={value === v ? 'selected' : 'normal'} onPress={() => onPick(v)} />
      ))}
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <PText style={st.label}>{label}</PText>
      {children}
    </View>
  );
}

type Props = {
  name: string;
  onName: (v: string) => void;
  avatar: AvatarConfig;
  onAvatar: (a: AvatarConfig) => void;
};

export function AvatarEditor({ name, onName, avatar, onAvatar }: Props) {
  const [playAt, setPlayAt] = useState(0);
  const up = (patch: Partial<AvatarConfig>) => onAvatar({ ...avatar, ...patch });
  return (
    <View style={{ gap: 16 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={st.stage}>
          <LiveAvatar avatar={avatar} playAt={playAt} scale={5} />
        </View>
        <PText style={{ color: C.kibble, fontSize: 11 }}>{(name.trim() || 'SEU NOME').toUpperCase()}</PText>
        <PixelButton label="TESTAR ANIMAÇÃO" size="small" onPress={() => setPlayAt(Date.now())} />
      </View>
      <Field label="NOME">
        <TextInput defaultValue={name} onChangeText={(v) => onName(v.slice(0, 14))} placeholder="Seu nome" placeholderTextColor={C.muted}
          maxLength={14} style={st.input} autoCapitalize="words" />
      </Field>
      <Field label="PELE"><Swatches label="Pele" list={SKINS} value={avatar.skin} onPick={(skin) => up({ skin })} /></Field>
      <Field label="CABELO"><Options list={STYLES} value={avatar.style} onPick={(style) => up({ style })} /></Field>
      <Field label="COR DO CABELO"><Swatches label="Cabelo" list={HAIRS} value={avatar.hair} onPick={(hair) => up({ hair })} /></Field>
      <Field label="CAMISETA"><Swatches label="Camiseta" list={SHIRTS} value={avatar.shirt} onPick={(shirt) => up({ shirt })} /></Field>
      <Field label="ACESSÓRIO"><Options list={ACCS} value={avatar.acc} onPick={(acc) => up({ acc })} /></Field>
      <Field label="ANIMAÇÃO AO SERVIR">
        <Options list={ANIMS} value={avatar.anim} onPick={(anim) => { up({ anim }); setPlayAt(Date.now()); }} />
      </Field>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sw: { width: 38, height: 38, borderRadius: 3, borderWidth: 3, borderColor: C.line },
  swOn: { borderColor: C.kibble, transform: [{ scale: 1.08 }] },
  label: { fontSize: 8, color: C.muted, letterSpacing: 0.5 },
  stage: { backgroundColor: C.panel2, borderRadius: 3, paddingHorizontal: 12, paddingBottom: 6 },
  input: {
    fontFamily: F.term, fontSize: 24, color: C.ink, backgroundColor: C.panel2, borderColor: C.line,
    borderWidth: 3, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 6,
  },
});
