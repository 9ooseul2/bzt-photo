import { ROOM_1_CAVE, ROOM_1_CONFIG, ROOM_1_FLOOR_MARKS, ROOM_1_PORTALS } from './room1/room1Config.ts'
import { ROOM_1_ARTWORKS, ROOM_1_WALL_TEXTS } from './room1/room1Content.ts'
import { ROOM_2_CONFIG, ROOM_2_FLOOR_MARKS, ROOM_2_PORTALS } from './room2/room2Config.ts'
import { ROOM_2_ARTWORKS, ROOM_2_WALL_TEXTS } from './room2/room2Content.ts'
import { ROOM_3_CONFIG, ROOM_3_FLOOR_MARKS, ROOM_3_PORTALS } from './room3/room3Config.ts'
import { ROOM_3_ARTWORKS, ROOM_3_WALL_TEXTS } from './room3/room3Content.ts'
import { ROOM_4_BENCHES, ROOM_4_CONFIG, ROOM_4_FLOOR_MARKS, ROOM_4_PORTALS } from './room4/room4Config.ts'
import { ROOM_4_ARTWORKS, ROOM_4_WALL_TEXTS } from './room4/room4Content.ts'
import { PART_1_APPEARANCE, PART_1_LIGHTING, PART_2_APPEARANCE, PART_2_LIGHTING } from './shared/partStyles.ts'
import type { ExhibitionRoomDefinition } from './types.ts'
import { VIDEO_ROOM_APPEARANCE, VIDEO_ROOM_CINEMA, VIDEO_ROOM_CONFIG, VIDEO_ROOM_LIGHTING, VIDEO_ROOM_PORTALS } from './videoRoom/videoRoomConfig.ts'

/*
 * 전시 공간 = 혼자 감상하는 전시실 4개 + 함께 있는 공유 공간 2개(방명록 · 영상관)
 * 1관 → 2관 → 3관 → 4관 → (4관 끝) 방명록 · 영상관
 * 방명록은 별도 장면(GuestbookScene)이라 이 목록에는 없다.
 */

const ROOM_1: ExhibitionRoomDefinition = {
  id: 'room-1',
  displayName: '1관 · 나',
  config: ROOM_1_CONFIG,
  portals: ROOM_1_PORTALS,
  floorMarks: ROOM_1_FLOOR_MARKS,
  artworks: ROOM_1_ARTWORKS,
  cave: ROOM_1_CAVE,
  intros: [],
  wallTexts: ROOM_1_WALL_TEXTS,
  appearance: PART_1_APPEARANCE,
  lighting: PART_1_LIGHTING,
}

const ROOM_2: ExhibitionRoomDefinition = {
  id: 'room-2',
  displayName: '2관 · 한 사람',
  config: ROOM_2_CONFIG,
  portals: ROOM_2_PORTALS,
  floorMarks: ROOM_2_FLOOR_MARKS,
  artworks: ROOM_2_ARTWORKS,
  intros: [],
  wallTexts: ROOM_2_WALL_TEXTS,
  appearance: PART_1_APPEARANCE,
  lighting: PART_1_LIGHTING,
}

const ROOM_3: ExhibitionRoomDefinition = {
  id: 'room-3',
  displayName: '3관 · 곁의 사람들',
  config: ROOM_3_CONFIG,
  portals: ROOM_3_PORTALS,
  floorMarks: ROOM_3_FLOOR_MARKS,
  artworks: ROOM_3_ARTWORKS,
  intros: [],
  wallTexts: ROOM_3_WALL_TEXTS,
  appearance: PART_2_APPEARANCE,
  lighting: PART_2_LIGHTING,
}

const ROOM_4: ExhibitionRoomDefinition = {
  id: 'room-4',
  displayName: '4관 · 세계',
  config: ROOM_4_CONFIG,
  portals: ROOM_4_PORTALS,
  floorMarks: ROOM_4_FLOOR_MARKS,
  artworks: ROOM_4_ARTWORKS,
  intros: [],
  wallTexts: ROOM_4_WALL_TEXTS,
  benches: ROOM_4_BENCHES,
  appearance: PART_2_APPEARANCE,
  lighting: PART_2_LIGHTING,
}

const VIDEO_ROOM: ExhibitionRoomDefinition = {
  id: 'video-room',
  displayName: '영상관',
  config: VIDEO_ROOM_CONFIG,
  portals: VIDEO_ROOM_PORTALS,
  artworks: [],
  intros: [],
  appearance: VIDEO_ROOM_APPEARANCE,
  lighting: VIDEO_ROOM_LIGHTING,
  cinema: VIDEO_ROOM_CINEMA,
}

/** The only list that needs an entry when a new exhibition room is added. */
export const EXHIBITION_ROOMS: readonly ExhibitionRoomDefinition[] = [ROOM_1, ROOM_2, ROOM_3, ROOM_4, VIDEO_ROOM]

export function getExhibitionRoom(roomId: string): ExhibitionRoomDefinition | undefined {
  return EXHIBITION_ROOMS.find((room) => room.id === roomId)
}
