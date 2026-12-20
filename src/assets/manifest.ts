import type { Action } from '../simulation/game.ts'

export const environment = {
  player: 'player',
  room: 'bedroom',
  bay: 'bay-terrace',
  bridge: 'bay-bridge',
  skyline: 'bay-skyline',
  bed: 'bed',
  desk: 'desk',
  laptop: 'laptop',
  books: 'bookshelf',
} as const

export const interactions: Partial<Record<string, Action>> = {
  [environment.bed]: 'rest',
  [environment.desk]: 'study',
  [environment.books]: 'study',
  [environment.laptop]: 'code',
}
