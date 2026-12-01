import { useEffect, useMemo, useState } from 'react';
import { Share, View } from 'react-native';
import { PixelSprite } from '@/components/PixelSprite';
import { Screen, useToast } from '@/components/Screen';
import { Chip, Panel, PixelButton, PixelDialog, PText, TText } from '@/components/ui';
import { getRemindersEnabled, registerForPush, sendPush, setRemindersEnabled, syncReminders } from '@/data/notifications';
import { punishedUntil } from '@/data/penalties';
import { useStore } from '@/data/store';
import type { Member } from '@/data/types';
import { avatarSprite } from '@/pixel/avatar';
import { C } from '@/theme';

function MemberRow({ m, isMe, punished = false, onRemove }: { m: Member; isMe: boolean; punished?: boolean; onRemove?: () => void }) {
  const grid = useMemo(() => avatarSprite(m.avatar, 1000, -1, punished), [m.avatar, punished]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8, opacity: m.active ? 1 : 0.5 }}>
      <PixelSprite grid={grid} scale={1.5} />
      <View style={{ flex: 1, gap: 4 }}>
        <TText>{m.name}</TText>
        {isMe ? <Chip label="VOCÊ" color={C.bg} bg={C.kibble} /> : null}
        {!m.active ? <Chip label="SAIU DA CASA" /> : null}
      </View>
      {onRemove ? <PixelButton label="REMOVER" size="small" onPress={onRemove} /> : null}
    </View>
  );
}

export default function Casa() {
  const { house, me, removeMember, leaveHouse, setPushToken } = useStore();
  const [reminders, setReminders] = useState<boolean | null>(null);
  useEffect(() => { getRemindersEnabled().then(setReminders); }, []);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [leaving, setLeaving] = useState(false);
  const showToast = useToast();
  if (!house || !me) return null;
  const active = house.members.filter((m) => m.active);
  const former = house.members.filter((m) => !m.active);
  const count = (id: string) => house.feedings.filter((f) => f.by === id).length;

  return (
    <Screen title="CASA">
      <Panel>
        <PText style={{ fontSize: 10 }}>CÓDIGO DE CONVITE</PText>
        <PText style={{ fontSize: 28, lineHeight: 40, color: C.kibble, letterSpacing: 4, textAlign: 'center' }}>{house.inviteCode}</PText>
        <TText style={{ color: C.muted }}>Quem chegar na casa instala o app, toca em TENHO UM CÓDIGO e digita este código.</TText>
        <PixelButton label="COMPARTILHAR CONVITE" onPress={() => {
          Share.share({ message: `Entra na casa da Pinguinha e do Jacks no Diário da Tigela! Código: ${house.inviteCode}` }).catch(() => {});
        }} />
      </Panel>

      <Panel>
        <PText style={{ fontSize: 10 }}>MORADORES ({active.length})</PText>
        {active.map((m) => (
          <MemberRow key={m.id} m={m} isMe={m.id === me.id} punished={punishedUntil(m.id, house.feedings, Date.now()) !== null} onRemove={m.id === me.id ? undefined : () => setRemoving(m)} />
        ))}
        {former.length ? <PText style={{ fontSize: 8, color: C.muted, marginTop: 6 }}>JÁ MORARAM AQUI</PText> : null}
        {former.map((m) => <MemberRow key={m.id} m={m} isMe={false} />)}
      </Panel>

      <Panel>
        <PText style={{ fontSize: 10 }}>NOTIFICAÇÕES</PText>
        <TText style={{ color: me.pushToken ? C.ok : C.warn }}>
          {me.pushToken
            ? 'Este celular recebe um aviso quando alguém da casa serve os gatos.'
            : 'Este celular ainda não recebe avisos. Toque em ATIVAR e permita as notificações.'}
        </TText>
        {me.pushToken ? (
          <PixelButton label="TESTAR AVISO" size="small" onPress={() => {
            sendPush([me.pushToken as string], '🐾 Teste do Diário da Tigela', 'Se você está lendo isto, os avisos estão funcionando!');
            showToast('Aviso de teste enviado. Deve chegar em segundos.');
          }} />
        ) : (
          <PixelButton label="ATIVAR AVISOS" variant="primary" size="small" onPress={async () => {
            const t = await registerForPush();
            if (t) { setPushToken(t); showToast('Avisos ativados!'); }
            else showToast('Sem permissão. Libere as notificações do app nas configurações do Android.');
          }} />
        )}
        <TText style={{ color: C.muted, marginTop: 6 }}>Lembrete neste celular em cada horário do cronograma:</TText>
        {reminders !== null ? (
          <PixelButton
            label={reminders ? 'LEMBRETES LIGADOS' : 'LEMBRETES DESLIGADOS'}
            variant={reminders ? 'selected' : 'normal'}
            size="small"
            onPress={() => {
              const on = !reminders;
              setReminders(on);
              setRemindersEnabled(on);
              syncReminders(house.slots, on);
              showToast(on ? 'Lembretes ligados.' : 'Lembretes desligados neste celular.');
            }}
          />
        ) : null}
      </Panel>

      <PixelButton label="SAIR DA CASA" variant="danger" onPress={() => setLeaving(true)} />

      <PixelDialog
        visible={!!removing}
        title="REMOVER MORADOR?"
        message={removing ? `${removing.name} sai da casa e para de receber avisos. Os ${count(removing.id)} registros dessa pessoa continuam no histórico.` : ''}
        onClose={() => setRemoving(null)}
        actions={[
          { label: 'CANCELAR', onPress: () => setRemoving(null) },
          { label: 'REMOVER', variant: 'danger', onPress: () => { if (removing) { removeMember(removing.id); showToast(`${removing.name} saiu da casa.`); } setRemoving(null); } },
        ]}
      />
      <PixelDialog
        visible={leaving}
        title="SAIR DA CASA?"
        message="Você para de receber avisos e some da lista de moradores. Seus registros continuam no histórico. Para voltar, use o código de convite."
        onClose={() => setLeaving(false)}
        actions={[
          { label: 'FICAR', variant: 'primary', onPress: () => setLeaving(false) },
          { label: 'SAIR', variant: 'danger', onPress: () => { setLeaving(false); leaveHouse(); } },
        ]}
      />
    </Screen>
  );
}
