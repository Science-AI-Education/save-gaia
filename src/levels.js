/**
 * Terra Guard: Island Rescue - Curated Level Suite
 *
 * Matrix Legend:
 *  ~ = Animated impassable ocean water (forms island coastline)
 *  . = Walkable land / meadow tile (renders 2.5D cliff-face depth along southern water borders)
 *  # = Stationary volcanic obstacle / ancient rock crag / dense trees
 *  S = Pushable heavy granite boulder
 *  F = Active wildfire (lethal to touch, smothered when boulder pushed onto it)
 *  P = Chibi Earth starting position
 *  A = Charred ash tile (result of smothered fire, walkable)
 *
 * Invariant:
 *  In every level, Number of Boulders (N_S) >= Number of Wildfires (N_F).
 */

export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Ignition Atoll',
    subtitle: 'Push granite boulders to smother spreading wildfires!',
    hint: 'Swipe or tap keys to push rocks onto fires!',
    grid: [
      '~~~~~~~',
      '~P..~~~',
      '~....~~',
      '~~~S..~',
      '~~~F.~~',
      '~~~~.~~',
      '~~~~~~~'
    ],
    fact: 'Fires need oxygen to burn—pushing a heavy rock smothers the flames!',
    parMoves: 4
  },
  {
    id: 2,
    name: 'Level 2: Coral Ridge',
    subtitle: 'Coordinate your pushes along narrow coastal reefs!',
    hint: 'Push boulders carefully around shoreline reefs!',
    grid: [
      '~~~~~~~~',
      '~~...~~~',
      '~.P.S.~~',
      '~..~F..~',
      '~~S~..~~',
      '~~~~F.~~',
      '~~~~~~~~'
    ],
    fact: 'Keeping plastic out of the ocean helps coral reefs and reef fish thrive!',
    parMoves: 6
  },
  {
    id: 3,
    name: 'Level 3: Basalt Shoals',
    subtitle: 'Navigate volcanic crags and clear tight shoreline corridors!',
    hint: 'Steer boulders around trees and mountain peaks!',
    grid: [
      '~~~~~~~~',
      '~~P..~~~',
      '~~#.S.~~',
      '~~S.F..~',
      '~.F.#..~',
      '~~..S.~~',
      '~..F.~~~',
      '~~~~~~~~'
    ],
    fact: 'Green trees absorb carbon dioxide and release fresh oxygen into our air!',
    parMoves: 24
  },
  {
    id: 4,
    name: 'Level 4: Gaia Sanctuary',
    subtitle: 'Flank obstacles across central meadows to save the sanctuary!',
    hint: 'Keep center paths open to flank every fire!',
    grid: [
      '~~~~~~~~',
      '~~~~..~~',
      '~~P.S.~~',
      '~~S.#.F~',
      '~.F.S..~',
      '~~.#.F.~',
      '~~~~..~~',
      '~~~~~~~~'
    ],
    fact: 'Turning off unused lights and taps saves energy and fresh water daily!',
    parMoves: 18
  },
  {
    id: 5,
    name: 'Level 5: Archipelago Labyrinth',
    subtitle: 'Master looping archipelago paths without cornering stones!',
    hint: 'Use outer trails to get behind each boulder!',
    grid: [
      '~~~~~~~~',
      '~..#~.~~',
      '~.P.S.~~',
      '~..#F..~',
      '~.S.F.~~',
      '~~~#..~~',
      '~~~~.~~~',
      '~~~~~~~~'
    ],
    fact: 'Recycling paper, cans, and bottles cuts waste and protects wild habitats!',
    parMoves: 42
  }
];
