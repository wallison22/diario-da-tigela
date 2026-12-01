import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { normalizeCode, useStore } from '@/data/store';
import { friendlyError } from '@/data/firebase';
import { randomAvatar } from '@/pixel/avatar';
import { catSprite, JACKS, PINGUINHA } from '@/pixel/cats';
import { C, F } from '@/theme';
import { AvatarEditor } from './AvatarEditor';
import { PixelSprite } from './PixelSprite';
import { Screen, useToast } from './Screen';
import { Panel, PixelButton, PText, TText } from './ui';
import { useNow } from './useNow';

function Cats() {
  const now = useNow(120);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <PixelSprite grid={catSprite(PINGUINHA, now)} scale={4} />
        <PText style={{ fontSize: 8 }}>PINGUINHA</PText>
      </View>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <PixelSprite grid={catSprite(JACKS, now + 900)} scale={4} />
        <PText style={{ fontSize: 8 }}>JACKS</PText>
      </View>
    </View>
  );
}

export function Welcome() {
  const { createHouse, joinHouse } = useStore();
  const showToast = useToast();
  const [mode, setMode] = useState<'create' | 'join'>('join');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(randomAvatar);
  const [busy, setBusy] = useState(false);

  const canGo = !!name.trim() && (mode === 'create' || normalizeCode(code).length === 6) && !busy;
  const go = async () => {
    setBusy(true);
    try {
      if (mode === 'create') await createHouse(name, avatar);
      else await joinHouse(code, name, avatar);
    } catch (e) {
      showToast(friendlyError(e));
      setBusy(false);
    }
  };

  return (
    <Screen title="DIÁRIO DA TIGELA">
      <Cats />
      <TText style={{ color: C.muted, textAlign: 'center' }}>
        Registre cada vez que servir ração. A casa toda fica sabendo e ninguém cai no miado dramático.
      </TText>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <PixelButton label="TENHO UM CÓDIGO" size="small" variant={mode === 'join' ? 'selected' : 'normal'} onPress={() => setMode('join')} style={{ flex: 1 }} />
        <PixelButton label="CRIAR CASA NOVA" size="small" variant={mode === 'create' ? 'selected' : 'normal'} onPress={() => setMode('create')} style={{ flex: 1 }} />
      </View>

      {mode === 'join' ? (
        <Panel>
          <PText style={{ fontSize: 10 }}>CÓDIGO DE CONVITE</PText>
          <TextInput
            value={code}
            onChangeText={(v) => setCode(normalizeCode(v))}
            placeholder="EX: K7MP2Q"
            placeholderTextColor={C.muted}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            style={{
              fontFamily: F.pixel, fontSize: 22, letterSpacing: 4, color: C.kibble, textAlign: 'center',
              backgroundColor: C.panel2, borderColor: C.line, borderWidth: 3, borderRadius: 3, paddingVertical: 12,
            }}
          />
          <TText style={{ color: C.muted, fontSize: 19 }}>Peça o código para quem já usa o app: fica na aba CASA.</TText>
        </Panel>
      ) : (
        <TText style={{ color: C.muted, fontSize: 19 }}>Só uma pessoa cria a casa. Depois, ela passa o código para os outros moradores.</TText>
      )}

      <Panel>
        <PText style={{ fontSize: 10 }}>QUEM É VOCÊ?</PText>
        <AvatarEditor name={name} onName={setName} avatar={avatar} onAvatar={setAvatar} />
      </Panel>

      <PixelButton
        label={busy ? 'CONECTANDO...' : mode === 'create' ? 'CRIAR MINHA CASA' : 'ENTRAR NA CASA'}
        variant="primary" size="big" disabled={!canGo} onPress={go}
      />
    </Screen>
  );
}
