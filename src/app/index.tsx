import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { PixelSprite } from '@/components/PixelSprite';
import { Scene } from '@/components/Scene';
import { Screen, useToast } from '@/components/Screen';
import { Chip, Panel, PixelButton, PixelDialog, PText, TText } from '@/components/ui';
import { useNow } from '@/components/useNow';
import { pinguinhaWeight, punishedUntil } from '@/data/penalties';
import { ago, classify, hm, startOfDay, todaySlots, verdict, type SlotState } from '@/data/schedule';
import { useStore } from '@/data/store';
import type { Feeding, Member } from '@/data/types';
import { avatarSprite } from '@/pixel/avatar';
import { catSprite, PINGUINHA } from '@/pixel/cats';
import { C } from '@/theme';

const STATE_CHIP: Record<SlotState, { label: string; color: string; bg: string }> = {
  served: { label: 'SERVIDO', color: C.bg, bg: C.ok },
  now: { label: 'AGORA', color: C.bg, bg: C.kibble },
  missed: { label: 'PASSOU', color: C.muted, bg: C.panel2 },
  later: { label: 'MAIS TARDE', color: C.muted, bg: C.panel2 },
};
const CONFESS_MAX_MS = 12 * 3600e3;
// depois de 10 min não dá mais pra apagar (senão todo mundo foge do chapéu kkk)
const UNDO_MS = 10 * 60e3;
const LEVEL_COLOR = { 'EM FORMA': C.ok, NORMAL: C.ink, GORDINHA: C.warn, ROLINHA: C.bad } as const;

function MiniAvatar({ member, punished = false, scale = 1.25 }: { member: Member | null; punished?: boolean; scale?: number }) {
  const grid = useMemo(() => (member ? avatarSprite(member.avatar, 1000, -1, punished) : null), [member, punished]);
  if (!grid) return <View style={{ width: 32 * scale, height: 32 * scale }} />;
  return <PixelSprite grid={grid} scale={scale} />;
}

export default function Home() {
  const { house, me, serve, confess, beg, removeFeeding } = useStore();
  const now = useNow(15000);
  const [playAt, setPlayAt] = useState<number | null>(null);
  const [confirm, setConfirm] = useState<Feeding | null>(null);
  const [toDelete, setToDelete] = useState<Feeding | null>(null);
  const [confessAt, setConfessAt] = useState<number | null>(null);
  const showToast = useToast();
  if (!house || !me) return null;

  const member = (id: string) => house.members.find((m) => m.id === id) ?? null;
  const nameOf = (id: string) => (id === me.id ? 'Você' : member(id)?.name ?? 'Alguém');
  const isPunished = (id: string) => punishedUntil(id, house.feedings, now) !== null;
  const v = verdict(house.slots, house.feedings, now);
  const t0 = startOfDay(now);
  const todayFeedings = house.feedings.filter((f) => f.at >= t0).sort((a, b) => b.at - a.at);
  const begsToday = house.begs.filter((b) => b.at >= t0).length;
  const slotsToday = todaySlots(house.slots, house.feedings, now);
  const weight = pinguinhaWeight(house.feedings, now);
  const corner = house.members
    .filter((m) => m.active)
    .map((m) => ({ m, until: punishedUntil(m.id, house.feedings, now) }))
    .filter((x): x is { m: Member; until: number } => x.until !== null);

  const doServe = () => {
    setConfirm(null);
    const f = serve();
    if (!f) return;
    setPlayAt(Date.now());
    showToast(f.repeated ? 'Refeição repetida! Chapéu de burro por 24h.' : `Registrado às ${hm(f.at)}. A casa vai ser avisada.`);
  };
  const onServe = () => {
    const c = classify(house.slots, house.feedings, Date.now());
    if (c.repeated && c.previous) setConfirm(c.previous);
    else doServe();
  };
  const doConfess = () => {
    if (confessAt === null) return;
    const f = confess(confessAt);
    setConfessAt(null);
    if (!f) return;
    showToast(f.repeated ? 'Confessado. Era repetida: chapéu de burro por 12h.' : `Confessado: refeição das ${hm(f.at)} registrada.`);
  };
  const confessPreview = confessAt !== null ? classify(house.slots, house.feedings, confessAt) : null;

  let title: string, titleColor: string, lines: string[];
  if (v.kind === 'served') {
    title = 'JÁ COMERAM';
    titleColor = C.ok;
    lines = [`${nameOf(v.by.by)} serviu às ${hm(v.by.at)} (${ago(v.by.at, now)}).`];
    if (v.next) lines.push(`Próximo horário: ${v.next.slot.time}.`);
    lines.push('Não caia no miado dramático.');
  } else if (v.kind === 'due') {
    title = 'HORA DE SERVIR';
    titleColor = C.kibble;
    lines = [`Ninguém serviu no horário das ${v.occ.slot.time} ainda.`];
    if (v.next) lines.push(`Depois, só às ${v.next.slot.time}.`);
  } else {
    title = 'PODE SERVIR';
    titleColor = C.kibble;
    lines = [v.last ? `Última vez: ${nameOf(v.last.by)} às ${hm(v.last.at)} (${ago(v.last.at, now)}).` : 'Nenhum registro ainda.'];
    if (!house.slots.some((s) => s.enabled)) lines.push('Dica: crie horários na aba HORÁRIOS.');
  }

  return (
    <Screen title="DIÁRIO DA TIGELA" right={<MiniAvatar member={me} punished={isPunished(me.id)} scale={1.1} />}>
      <Scene avatar={me.avatar} playAt={playAt} content={v.kind === 'served'} fat={weight.fat} punished={isPunished(me.id)} />

      <Panel>
        <PText style={{ fontSize: 15, lineHeight: 24, color: titleColor }}>{title}</PText>
        {lines.map((l) => <TText key={l}>{l}</TText>)}
      </Panel>

      <PixelButton label="SERVI!" variant="primary" size="big" onPress={onServe} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <PixelButton label="ESQUECI DE REGISTRAR" size="small" onPress={() => setConfessAt(Date.now() - 30 * 60e3)} />
        <PixelButton label="ELA PEDIU, MAS JÁ COMEU" size="small" onPress={() => { beg(); showToast('Drama anotado. Segura firme!'); }} />
      </View>
      <TText style={{ color: C.muted }}>{begsToday} {begsToday === 1 ? 'pedido falso' : 'pedidos falsos'} hoje</TText>

      <Panel>
        <PText style={{ fontSize: 10 }}>BALANÇA DA PINGUINHA</PText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PixelSprite grid={catSprite(PINGUINHA, 1000, { fat: weight.fat })} scale={2.2} />
          <View style={{ flex: 1, gap: 4 }}>
            <PText style={{ fontSize: 13, lineHeight: 20, color: LEVEL_COLOR[weight.level] }}>{weight.level}</PText>
            <TText style={{ fontSize: 19 }}>
              {weight.repeatsThisWeek === 0 ? 'Nenhuma repetida nos últimos 7 dias.' : `${weight.repeatsThisWeek} repetida${weight.repeatsThisWeek > 1 ? 's' : ''} nos últimos 7 dias.`}
            </TText>
            {weight.culpritId ? <TText style={{ fontSize: 19, color: C.bad }}>Último culpado: {nameOf(weight.culpritId)}</TText> : null}
            <TText style={{ fontSize: 19, color: C.muted }}>{weight.cleanDays} {weight.cleanDays === 1 ? 'dia seguido' : 'dias seguidos'} sem repetida</TText>
          </View>
        </View>
      </Panel>

      {corner.length ? (
        <Panel style={{ borderColor: C.bad }}>
          <PText style={{ fontSize: 10, color: C.bad }}>CANTINHO DO CASTIGO</PText>
          {corner.map(({ m, until }) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <MiniAvatar member={m} punished />
              <TText style={{ flex: 1 }}>{m.id === me.id ? 'Você' : m.name} · de castigo até {startOfDay(until) > startOfDay(now) ? 'amanhã ' : ''}{hm(until)}</TText>
            </View>
          ))}
        </Panel>
      ) : null}

      <Panel>
        <PText style={{ fontSize: 10 }}>HORÁRIOS DE HOJE</PText>
        {slotsToday.length === 0 ? <TText style={{ color: C.muted }}>Nenhum horário hoje.</TText> : null}
        {slotsToday.map(({ occ, state, first, repeats }) => {
          const chip = STATE_CHIP[state];
          return (
            <View key={occ.slot.id + occ.start} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }}>
              <PText style={{ fontSize: 11, width: 56 }}>{occ.slot.time}</PText>
              <View style={{ flex: 1, gap: 2 }}>
                <Chip {...chip} />
                {first ? <TText style={{ fontSize: 19 }}>{nameOf(first.by)} às {hm(first.at)}</TText> : null}
                {repeats > 0 ? <TText style={{ fontSize: 19, color: C.bad }}>+{repeats} repetida{repeats > 1 ? 's' : ''}</TText> : null}
              </View>
            </View>
          );
        })}
      </Panel>

      <Panel>
        <PText style={{ fontSize: 10 }}>REGISTROS DE HOJE</PText>
        {todayFeedings.length === 0 ? <TText style={{ color: C.muted }}>Nada servido hoje. Quem servir primeiro, toca em SERVI!</TText> : null}
        {todayFeedings.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 }}>
            <MiniAvatar member={member(f.by)} punished={isPunished(f.by)} />
            <View style={{ flex: 1, gap: 4 }}>
              <TText>{nameOf(f.by)} · {hm(f.at)}</TText>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {f.repeated ? <Chip label="REPETIDA" color={C.ink} bg="#5A2436" /> : null}
                {f.confessed ? <Chip label="CONFESSADA" color={C.bg} bg={C.warn} /> : null}
              </View>
            </View>
            {f.by === me.id && now - f.createdAt < UNDO_MS ? <PixelButton label="APAGAR" size="small" onPress={() => setToDelete(f)} /> : null}
          </View>
        ))}
      </Panel>

      <PixelDialog
        visible={!!confirm}
        title="JÁ SERVIRAM!"
        message={confirm ? `${nameOf(confirm.by)} já serviu às ${hm(confirm.at)} neste horário. Se servir de novo, conta como repetida: a Pinguinha engorda e você fica 24h de chapéu de burro.` : ''}
        onClose={() => setConfirm(null)}
        actions={[
          { label: 'NÃO SERVIR', onPress: () => setConfirm(null), variant: 'primary' },
          { label: 'SERVIR MESMO ASSIM', onPress: doServe, variant: 'danger' },
        ]}
      />
      <PixelDialog
        visible={confessAt !== null}
        title="ESQUECI DE REGISTRAR"
        message="Que horas você serviu? Confessar é melhor do que esconder: se tiver sido repetida, a punição cai pela metade."
        onClose={() => setConfessAt(null)}
        actions={[
          { label: 'CANCELAR', onPress: () => setConfessAt(null) },
          { label: 'CONFESSAR', variant: 'primary', onPress: doConfess },
        ]}
      >
        {confessAt !== null ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <View style={{ gap: 4 }}>
                <PixelButton label="-1H" size="small" onPress={() => setConfessAt(Math.max(Date.now() - CONFESS_MAX_MS, confessAt - 3600e3))} />
                <PixelButton label="-5M" size="small" onPress={() => setConfessAt(Math.max(Date.now() - CONFESS_MAX_MS, confessAt - 5 * 60e3))} />
              </View>
              <PText style={{ fontSize: 26, lineHeight: 36, color: C.kibble, minWidth: 150, textAlign: 'center' }}>{hm(confessAt)}</PText>
              <View style={{ gap: 4 }}>
                <PixelButton label="+1H" size="small" onPress={() => setConfessAt(Math.min(Date.now(), confessAt + 3600e3))} />
                <PixelButton label="+5M" size="small" onPress={() => setConfessAt(Math.min(Date.now(), confessAt + 5 * 60e3))} />
              </View>
            </View>
            {confessPreview?.repeated && confessPreview.previous ? (
              <TText style={{ fontSize: 19, color: C.bad }}>
                {nameOf(confessPreview.previous.by)} também serviu nesse horário ({hm(confessPreview.previous.at)}). Vai contar como repetida confessada: 12h de castigo.
              </TText>
            ) : (
              <TText style={{ fontSize: 19, color: C.muted }}>Ninguém tinha servido nesse horário. Sem punição.</TText>
            )}
          </View>
        ) : null}
      </PixelDialog>
      <PixelDialog
        visible={!!toDelete}
        title="APAGAR REGISTRO?"
        message={toDelete ? `O registro das ${hm(toDelete.at)} some para todo mundo.` : ''}
        onClose={() => setToDelete(null)}
        actions={[
          { label: 'CANCELAR', onPress: () => setToDelete(null) },
          { label: 'APAGAR', variant: 'danger', onPress: () => { if (toDelete) removeFeeding(toDelete.id); setToDelete(null); showToast('Registro apagado.'); } },
        ]}
      />
    </Screen>
  );
}
