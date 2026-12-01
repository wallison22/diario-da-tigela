import { useEffect, useState } from 'react';
import { AvatarEditor } from '@/components/AvatarEditor';
import { Screen, useToast } from '@/components/Screen';
import { Panel, PixelButton } from '@/components/ui';
import { useStore } from '@/data/store';

export default function AvatarScreen() {
  const { me, saveProfile } = useStore();
  const [name, setName] = useState(me?.name ?? '');
  const [avatar, setAvatar] = useState(me?.avatar);
  const showToast = useToast();
  useEffect(() => { if (me) { setName(me.name); setAvatar(me.avatar); } }, [me?.id]);
  if (!me || !avatar) return null;
  const dirty = name.trim() !== me.name || JSON.stringify(avatar) !== JSON.stringify(me.avatar);
  return (
    <Screen title="MEU AVATAR">
      <Panel>
        <AvatarEditor name={name} onName={setName} avatar={avatar} onAvatar={setAvatar} />
      </Panel>
      <PixelButton label={dirty ? 'SALVAR' : 'SALVO'} variant="primary" size="big" disabled={!dirty || !name.trim()}
        onPress={() => { saveProfile({ name: name.trim(), avatar }); showToast('Avatar salvo. A casa vai ver o novo visual.'); }} />
    </Screen>
  );
}
