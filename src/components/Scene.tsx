import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { ANIM_MS, avatarOffsets, avatarSprite, type AvatarConfig } from '@/pixel/avatar';
import { catSprite, JACKS, PINGUINHA } from '@/pixel/cats';
import { bowlSprite, heartSprite } from '@/pixel/props';
import { SpriteLayer } from './PixelSprite';
import { useNow } from './useNow';

const W = 128, H = 60;
const EAT_MS = 12000;
const HEART_PINK = heartSprite('#FF6B9A');
const HEART_GOLD = heartSprite('#FFCC4D');

type Props = {
  avatar: AvatarConfig;
  // quando começou a animação (Date.now), null = parado
  playAt: number | null;
  content: boolean;
  // -1 magra, 1 rolinha
  fat?: number;
  punished?: boolean;
};

// cena da sala: avatar + tigela + gatos (roda a 10fps)
export function Scene({ avatar, playAt, content, fat = 0, punished = false }: Props) {
  const now = useNow(100);
  const since = playAt ? now - playAt : Infinity;
  const eating = since < EAT_MS;
  const fill = eating ? Math.max(0, 1 - Math.max(0, since - 1200) / (EAT_MS - 1200)) : 0;
  const play = since < ANIM_MS ? since : -1;
  const off = avatarOffsets(avatar, play);
  const approach = eating ? Math.min(1, since / 900) : 0;
  const back = eating && since > EAT_MS - 900 ? (since - (EAT_MS - 900)) / 900 : 0;
  const k = approach - back;
  const munching = eating && since > 900 && since < EAT_MS - 900;
  const bob = munching ? Math.floor(now / 260) % 2 : 0;
  const pingX = 76 + (36 - 76) * k;
  const jacksX = 98 + (64 - 98) * k;
  const r = Math.floor(since / 180);

  return (
    <View style={{ width: '100%', aspectRatio: W / H, borderWidth: 3, borderColor: '#4A4580', borderRadius: 3, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Rect x={0} y={0} width={W} height={H} fill="#26233F" />
        {Array.from({ length: 16 }, (_, i) => <Rect key={'w' + i} x={i * 8} y={0} width={1} height={44} fill="#2E2A4D" />)}
        <Rect x={96} y={6} width={22} height={16} fill="#3B3766" />
        <Rect x={98} y={8} width={8} height={12} fill="#5B6FD6" />
        <Rect x={108} y={8} width={8} height={12} fill="#5B6FD6" />
        <Rect x={112} y={10} width={2} height={2} fill="#F2EEFC" />
        <Rect x={0} y={44} width={W} height={16} fill="#3A3560" />
        {Array.from({ length: 11 }, (_, i) => <Rect key={'f' + i} x={i * 12} y={44} width={6} height={1} fill="#46407A" />)}
        <SpriteLayer grid={avatarSprite(avatar, now, play, punished)} x={10} y={24 + off.dy} flip={off.flip} lean={off.lean} leanBelow={27} />
        <SpriteLayer grid={catSprite(PINGUINHA, now, { happy: eating || content, fat })} x={pingX} y={27 + bob} flip={k > 0.05} />
        <SpriteLayer grid={catSprite(JACKS, now + 700, { happy: eating || content })} x={jacksX} y={27 + (munching ? 1 - bob : 0)} flip={k > 0.05} />
        <SpriteLayer grid={bowlSprite(fill)} x={55} y={41} />
        {eating && since < 2600 ? <SpriteLayer grid={HEART_PINK} x={pingX + 12} y={22 - (r % 4)} /> : null}
        {eating && since < 2600 ? <SpriteLayer grid={HEART_GOLD} x={jacksX + 14} y={21 - ((r + 2) % 4)} /> : null}
      </Svg>
    </View>
  );
}
