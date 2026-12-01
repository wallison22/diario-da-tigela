import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen, useToast } from '@/components/Screen';
import { Panel, PixelButton, PixelDialog, PText, TText } from '@/components/ui';
import { fromMin, toMin } from '@/data/schedule';
import { useStore } from '@/data/store';
import type { Slot } from '@/data/types';
import { C } from '@/theme';

const DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function TimeStepper({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <View style={{ gap: 4 }}>
        <PixelButton label="+1H" size="small" onPress={() => onChange(value + 60)} />
        <PixelButton label="-1H" size="small" onPress={() => onChange(value - 60)} />
      </View>
      <PText style={{ fontSize: 26, lineHeight: 36, color: C.kibble, minWidth: 150, textAlign: 'center' }}>{fromMin(value)}</PText>
      <View style={{ gap: 4 }}>
        <PixelButton label="+5M" size="small" onPress={() => onChange(value + 5)} />
        <PixelButton label="-5M" size="small" onPress={() => onChange(value - 5)} />
      </View>
    </View>
  );
}

function SlotRow({ slot, onEdit }: { slot: Slot; onEdit: () => void }) {
  const { updateSlot } = useStore();
  const toggleDay = (d: number) => {
    const days = slot.days.includes(d) ? slot.days.filter((x) => x !== d) : [...slot.days, d].sort();
    updateSlot(slot.id, { days });
  };
  return (
    <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10, opacity: slot.enabled ? 1 : 0.55 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Editar horário ${slot.time}`}>
          <PText style={{ fontSize: 20, lineHeight: 30 }}>{slot.time}</PText>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <PixelButton label={slot.enabled ? 'LIGADO' : 'DESLIGADO'} size="small" variant={slot.enabled ? 'selected' : 'normal'}
            onPress={() => updateSlot(slot.id, { enabled: !slot.enabled })} />
          <PixelButton label="EDITAR" size="small" onPress={onEdit} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {DAYS.map((d, i) => {
          const on = slot.days.includes(i);
          return (
            <Pressable key={i} onPress={() => toggleDay(i)} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              accessibilityLabel={DAY_NAMES[i]}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 3, borderWidth: 2,
                borderColor: on ? C.kibbleDark : C.line, backgroundColor: on ? C.kibble : C.panel2 }}>
              <PText style={{ fontSize: 9, color: on ? C.bg : C.muted }}>{d}</PText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function Horarios() {
  const { house, addSlot, updateSlot, removeSlot } = useStore();
  const [editing, setEditing] = useState<{ id: string | null; min: number } | null>(null);
  const showToast = useToast();
  if (!house) return null;
  const slots = [...house.slots].sort((a, b) => toMin(a.time) - toMin(b.time));

  const save = () => {
    if (!editing) return;
    const time = fromMin(editing.min);
    if (house.slots.some((s) => s.time === time && s.id !== editing.id)) { showToast(`Já existe um horário às ${time}.`); return; }
    if (editing.id) updateSlot(editing.id, { time });
    else addSlot(time);
    setEditing(null);
    showToast(`Horário das ${time} salvo para a casa toda.`);
  };

  return (
    <Screen title="HORÁRIOS">
      <TText style={{ color: C.muted }}>
        Cada horário vale até o próximo começar. Quem servir primeiro nesse intervalo cumpre o horário, e o lembrete some para os outros. Dá para servir fora do horário também.
      </TText>
      <PixelButton label="+ NOVO HORÁRIO" variant="primary" onPress={() => setEditing({ id: null, min: 12 * 60 })} />
      <Panel>
        <PText style={{ fontSize: 10 }}>{slots.length} {slots.length === 1 ? 'HORÁRIO' : 'HORÁRIOS'}</PText>
        {slots.length === 0 ? <TText style={{ color: C.muted }}>Sem horários. Toque em NOVO HORÁRIO.</TText> : null}
        {slots.map((s) => <SlotRow key={s.id} slot={s} onEdit={() => setEditing({ id: s.id, min: toMin(s.time) })} />)}
      </Panel>

      <PixelDialog
        visible={!!editing}
        title={editing?.id ? 'EDITAR HORÁRIO' : 'NOVO HORÁRIO'}
        onClose={() => setEditing(null)}
        actions={[
          ...(editing?.id ? [{ label: 'REMOVER', variant: 'danger' as const, onPress: () => { if (editing.id) removeSlot(editing.id); setEditing(null); showToast('Horário removido.'); } }] : []),
          { label: 'CANCELAR', onPress: () => setEditing(null) },
          { label: 'SALVAR', variant: 'primary', onPress: save },
        ]}
      >
        {editing ? <TimeStepper value={editing.min} onChange={(m) => setEditing({ ...editing, min: ((m % 1440) + 1440) % 1440 })} /> : null}
      </PixelDialog>
    </Screen>
  );
}
