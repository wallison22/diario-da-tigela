import type { AvatarConfig } from '@/pixel/avatar';

export type Member = {
  id: string;
  name: string;
  avatar: AvatarConfig;
  joinedAt: number;
  // false = saiu da casa (histórico fica)
  active: boolean;
  pushToken: string | null;
};

export type Slot = {
  id: string;
  // "HH:MM"
  time: string;
  // 0 = domingo
  days: number[];
  enabled: boolean;
};

export type Feeding = {
  id: string;
  at: number;
  by: string;
  repeated: boolean;
  // veio do "esqueci de registrar", castigo pela metade
  confessed: boolean;
  // quando foi registrado (na confissão é diferente do at)
  createdAt: number;
  slotId: string | null;
};

// botão "ela pediu mas já comeu"
export type Beg = { id: string; at: number; by: string };

export type House = {
  id: string;
  name: string;
  inviteCode: string;
  members: Member[];
  slots: Slot[];
  feedings: Feeding[];
  begs: Beg[];
};
