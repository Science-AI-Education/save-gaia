/**
 * Save Gaia: Educational Edition - Creative Stages (Stages 6-30)
 *
 * 3-Act Strategic Progression across 25 curated, BFS-verified islands:
 *   - Act 1 (Stages 1-10): Classic stone smothering (S -> F)
 *   - Act 2 (Stages 11-20): Pushable 3x3 Aqua Splash Orbs (B) + Stones (S)
 *       Pushing B beside any active fire bursts a 3x3 splash wave drenching all 9 tiles!
 *   - Act 3 (Stages 21-30): Shallow Crossing Streams (=) -> Stepping-Stone Bridges (+) + B + S
 *       Pushing a stone S onto shallow water = turns it into a walkable bridge +!
 */

/**
 * Optional friendly Act 1 overrides for Stages 3-5 used in live gameplay
 * (keeps src/levels.js untouched so BFS unit tests remain 100% compatible).
 */
export const EASY_ACT1_OVERRIDES = {
  3: {
    id: 3,
    name: 'Level 3: Basalt Shoals',
    subtitle: 'Guide coastal boulders calmly around maple trees and mountain peaks!',
    hint: 'Walk above each boulder and push it straight onto the glowing campfire!',
    grid: [
      '~~~~~~~~',
      '~~P..~~~',
      '~~#.S.~~',
      '~~..F..~',
      '~..S..#~',
      '~~.F..~~',
      '~~....~~',
      '~~~~~~~~'
    ],
    fact: 'Green trees absorb carbon dioxide and release fresh oxygen into our air!',
    parMoves: 6
  },
  4: {
    id: 4,
    name: 'Level 4: Gaia Sanctuary',
    subtitle: 'Circle around sanctuary blossoms to quench every campfire safely!',
    hint: 'Loop around open meadow tiles to get behind each boulder!',
    grid: [
      '~~~~~~~~',
      '~..P...~',
      '~..S.F.~',
      '~.#...#~',
      '~.S..F.~',
      '~...S..~',
      '~~..F.~~',
      '~~~~~~~~'
    ],
    fact: 'Turning off unused lights and taps saves energy and fresh water daily!',
    parMoves: 11
  },
  5: {
    id: 5,
    name: 'Level 5: Archipelago Labyrinth',
    subtitle: 'Follow sunny island trails past crystal mountains to smother each fire!',
    hint: 'Push the upper boulder south first, then circle around the east trail!',
    grid: [
      '~~~~~~~~',
      '~P....~~',
      '~..S#..~',
      '~..F...~',
      '~#..S.#~',
      '~...F..~',
      '~~....~~',
      '~~~~~~~~'
    ],
    fact: 'Recycling paper, cans, and bottles cuts waste and protects wild habitats!',
    parMoves: 6
  }
};

export const EXTRA_STAGES = [
  // =========================================================================
  // ACT 1 FINALE (STAGES 6-10): Pure Classic Stone Strategy
  // =========================================================================
  {
    id: 6,
    biomeId: 'sakura_onsen',
    name: 'Level 6: Emerald Causeway',
    subtitle: 'Navigate a narrow volcanic causeway stretching across the spring!',
    hint: 'Push both boulders cleanly southward along the narrow volcanic causeway!',
    grid: [
      '~~~~~~',
      '~P..~~',
      '~..S.~',
      '~~.F.~',
      '~~..~~',
      '~..S.~',
      '~.#..~',
      '~..F.~',
      '~~..~~',
      '~~~~~~'
    ],
    fact: 'Coastal mangroves and sea-grasses protect narrow islands from storm erosion!',
    parMoves: 9
  },
  {
    id: 7,
    biomeId: 'starlight_reef',
    name: 'Level 7: Ring of Reefs',
    subtitle: 'Loop around the glowing central lagoon to flank each blaze!',
    hint: 'Travel around the ring to push each boulder gently into a fire!',
    grid: [
      '~~~~~~~~~',
      '~~..P..~~',
      '~..S.#..~',
      '~..F~~..~',
      '~..~~~S.~',
      '~..~~~F.~',
      '~.#....~~',
      '~~.....~~',
      '~~~~~~~~~'
    ],
    fact: 'Coral atolls form living rings around shallow lagoons that shelter baby reef fish!',
    parMoves: 9
  },
  {
    id: 8,
    biomeId: 'lavender_isle',
    name: 'Level 8: Twin Bridges',
    subtitle: 'Cross twin sandbridges between two islands to quench every fire!',
    hint: 'Push the northern boulder across to the east fire, then smother the western blaze!',
    grid: [
      '~~~~~~~~~~',
      '~...~~...~',
      '~P.S...F.~',
      '~....~...~',
      '~..S.....~',
      '~..F~~#..~',
      '~...~~...~',
      '~~~~~~~~~~'
    ],
    fact: 'Natural sandbars and coral bridges connect habitats for migrating coastal wildlife!',
    parMoves: 9
  },
  {
    id: 9,
    biomeId: 'aurora_fjord',
    name: 'Level 9: Crescent Cove',
    subtitle: 'Curve around an icy crescent cove and clear both campfires cleanly!',
    hint: 'Push the upper stone east toward the bay fire, then steer the lower stone east into the lower fire!',
    grid: [
      '~~~~~~~~~',
      '~~~...~~~',
      '~~P.S..~~',
      '~..#F...~',
      '~....~~~~',
      '~.S.F.~~~',
      '~.#...~~~',
      '~~....~~~',
      '~~~~~~~~~'
    ],
    fact: 'Sheltered crescent bays act as nurseries for sea turtles and coastal seabirds!',
    parMoves: 6
  },
  {
    id: 10,
    biomeId: 'desert_oasis',
    name: 'Level 10: Sunken Spire',
    subtitle: 'Thread boulders past scenic oasis pools in this breezy Act 1 finale!',
    hint: 'Smother the upper oasis fire first, then guide both lower stones gently onto the flames!',
    grid: [
      '~~~~~~~~~',
      '~~~P..~~~',
      '~~..S..~~',
      '~#..~F..~',
      '~..S....~',
      '~..F~S..~',
      '~~..#F.~~',
      '~~~...~~~',
      '~~~~~~~~~'
    ],
    fact: 'Healthy island ecosystems store carbon in forests, soil, and coastal seagrass beds!',
    parMoves: 12
  },

  // =========================================================================
  // ACT 2 (STAGES 11-20): Pushable 3x3 Aqua Splash Orbs (B)
  // =========================================================================
  {
    id: 11,
    biomeId: 'sakura_onsen',
    name: 'Level 11: Sakura Hot Spring',
    subtitle: 'New Mechanic: Push the glowing Aqua Orb between twin fires for a 3x3 splash!',
    hint: 'Walk above the glowing blue Aqua Orb and push it south between the two fires across the water!',
    grid: [
      '~~~~~~~~~',
      '~~P...~~~',
      '~~~.B.~~~',
      '~~.~.~.~~',
      '~~~F~F~~~',
      '~~~~~~~~~'
    ],
    fact: 'Geothermal hot springs create unique warm microclimates that support rare mosses and ferns!',
    parMoves: 3
  },
  {
    id: 12,
    biomeId: 'sunset_atoll',
    name: 'Level 12: Sunset Lighthouse',
    subtitle: 'Guide granite stones along golden sunset reefs and lighthouse coves!',
    hint: 'Clear the western channel first so you can loop behind the eastern boulder!',
    grid: [
      '~~~~~~~~~~',
      '~~P...~~~~',
      '~..S..#..~',
      '~..F~~..S~',
      '~~...~..F~',
      '~~~..S...~',
      '~~~~..F..~',
      '~~~~~~~~~~'
    ],
    fact: 'Reducing light pollution near coastal lighthouses helps hatchling sea turtles reach the sea!',
    parMoves: 20
  },
  {
    id: 13,
    biomeId: 'starlight_reef',
    name: 'Level 13: Starlight Lagoon',
    subtitle: 'Use the starlight Aqua Orb to quench twin reef blazes across the pool!',
    hint: 'Push the granite boulder east into the northern fire, then push the glowing Aqua Orb south between both bottom fires!',
    grid: [
      '~~~~~~~~~',
      '~P.S..F.~',
      '~..~~~..~',
      '~#.~~~..~',
      '~.B....#~',
      '~F.F~...~',
      '~~~~~~~~~'
    ],
    fact: 'Bioluminescent plankton glow bright cyan when disturbed, signaling healthy clean lagoon waters!',
    parMoves: 10
  },
  {
    id: 14,
    biomeId: 'autumn_maple',
    name: 'Level 14: Autumn Waterwheel',
    subtitle: 'Shield crimson maple terraces and the wooden waterwheel from sparks!',
    hint: 'Keep the center stone from pinning the southern walkway!',
    grid: [
      '~~~~~~~~~',
      '~~~..P~~~',
      '~~..S..~~',
      '~.S.#.F.~',
      '~..F..S.~',
      '~~...F.~~',
      '~~~...~~~',
      '~~~~~~~~~'
    ],
    fact: 'Fallen autumn leaves decompose into rich forest humus that holds moisture and stops soil erosion!',
    parMoves: 16
  },
  {
    id: 15,
    biomeId: 'lavender_isle',
    name: 'Level 15: Lavender Windmill',
    subtitle: 'Slide an Aqua Orb into the central pocket to splash twin fires!',
    hint: 'Steer the glowing Aqua Orb down and east into the central meadow between twin fires, then push the stone!',
    grid: [
      '~~~~~~~~~~',
      '~P..~~~..~',
      '~.B...S.F~',
      '~...~.~..~',
      '~..F.F#..~',
      '~~......~~',
      '~~~~~~~~~~'
    ],
    fact: 'Pollinator meadows of lavender and wild herbs sustain bees and butterflies across dry summers!',
    parMoves: 39
  },
  {
    id: 16,
    biomeId: 'jungle_ruins',
    name: 'Level 16: Jade Cenote Ruins',
    subtitle: 'Guard ancient temple steps and deep emerald cenote waters!',
    hint: 'Leave a return path around the central cenote gap before pushing south!',
    grid: [
      '~~~~~~~~~',
      '~..P..~~~',
      '~..S.#..~',
      '~..~~S..~',
      '~.F~~.F.~',
      '~...S...~',
      '~~..F...~',
      '~~~~~~~~~'
    ],
    fact: 'Limestone cenotes filter rainwater naturally into crystal-clear underground freshwater aquifers!',
    parMoves: 25
  },
  {
    id: 17,
    biomeId: 'aurora_fjord',
    name: 'Level 17: Aurora Ice Arch',
    subtitle: 'Push the Aqua Orb onto the narrow glacial pier to quench twin icy blazes!',
    hint: 'Smother the western flame with your stone, then guide the glowing Aqua Orb between the twin eastern fires!',
    grid: [
      '~~~~~~~~~',
      '~~P...~~~',
      '~..S.B..~',
      '~....~..~',
      '~F..F~F.~',
      '~.......~',
      '~~~~~~~~~'
    ],
    fact: 'Arctic sea ice reflects sunlight back into space, helping regulate Earths global climate!',
    parMoves: 43
  },
  {
    id: 18,
    biomeId: 'desert_oasis',
    name: 'Level 18: Red Canyon Oasis',
    subtitle: 'Save date palms and desert springs nestled inside red sandstone cliffs!',
    hint: 'Use the southern canyon shelf to swing behind the middle boulders!',
    grid: [
      '~~~~~~~~~~',
      '~~~P...~~~',
      '~~..S..~~~',
      '~.#...S..~',
      '~..F~~F..~',
      '~..S.....~',
      '~~..F.#.~~',
      '~~~~~~~~~~'
    ],
    fact: 'Deep-rooted oasis date palms tap underground water tables and cool the desert air by several degrees!',
    parMoves: 27
  },
  {
    id: 19,
    biomeId: 'bamboo_cloud',
    name: 'Level 19: Bamboo Cloud Bridge',
    subtitle: 'Combine mountain stones and a glowing Aqua Orb across twin sky bridges!',
    hint: 'Push boulders into the western and southern fires, and slide the Aqua Orb beside the eastern flames!',
    grid: [
      '~~~~~~~~~~',
      '~...~~~..~',
      '~P.S..B..~',
      '~..#~~~.F~',
      '~~.F..#.F~',
      '~..S..F..~',
      '~...~~~..~',
      '~~~~~~~~~~'
    ],
    fact: 'Bamboo is one of the fastest-growing plants on Earth and absorbs carbon dioxide rapidly!',
    parMoves: 37
  },
  {
    id: 20,
    biomeId: 'bamboo_cloud',
    name: 'Level 20: Grand Cloud Sanctuary',
    subtitle: 'Master both boulders and the Aqua Splash Orb high above the cloud sea!',
    hint: 'Steer the Aqua Orb cleanly between the eastern twin flames and guide both stones to the southern fires!',
    grid: [
      '~~~~~~~~~~',
      '~~~P..~~~~',
      '~~..S..~~~',
      '~..~~~.B.~',
      '~..S.....~',
      '~.F~~~F~F~',
      '~~..S.F..~',
      '~~~...#..~',
      '~~~~~~~~~~'
    ],
    fact: 'Mountain cloud forests capture mist directly from passing clouds to feed entire river basins!',
    parMoves: 56
  },

  // =========================================================================
  // ACT 3 (STAGES 21-30): Sunken Pit Holes (O -> X) + Aqua Orbs (B) + Stones (S)
  // =========================================================================
  {
    id: 21,
    biomeId: 'mangrove_sanctuary',
    name: 'Level 21: Mangrove Tidal Walkway',
    subtitle: 'New Mechanic: Choose the right Pit Hole (O) to fill and watch out for the decoy Aqua Orb!',
    hint: 'Ignore the western trap pit and decoy orb—push the stone east and south into the eastern Pit Hole, then push the eastern Aqua Orb south onto all three flames!',
    grid: [
      '~~~~~~~~~',
      '~P....~~~',
      '~..S..~~~',
      '~#O##O##~',
      '~.B#.B..~',
      '~..#....~',
      '~..#FFF.~',
      '~~~~~~~~~'
    ],
    fact: 'Mangrove roots trap silt, absorb storm waves, and shelter baby fish along tropical coasts!',
    parMoves: 9
  },
  {
    id: 22,
    biomeId: 'sunflower_mill',
    name: 'Level 22: Sunflower Windmill Brook',
    subtitle: 'Bridge the vertical brook fissure and coordinate twin Aqua Orbs across four flames!',
    hint: 'Push a western boulder into one of the brook Pit Holes, step across to the eastern meadow, and use the Aqua Orbs to drench all four fires!',
    grid: [
      '~~~~~~~~~~',
      '~P..#....~',
      '~.S.#.B.F~',
      '~...O...F~',
      '~..##.B.F~',
      '~.S.O....~',
      '~...#.F..~',
      '~~......~~',
      '~~~~~~~~~~'
    ],
    fact: 'Windmills convert clean air currents into renewable mechanical and electrical power!',
    parMoves: 16
  },
  {
    id: 23,
    biomeId: 'amethyst_cove',
    name: 'Level 23: Amethyst Crystal Cove',
    subtitle: 'Cross the crystal weir with twin pits, three boulders, two Aqua Orbs, and five flames!',
    hint: 'Fill a weir Pit Hole with a western stone, cross east to align the Aqua Orbs beside the fiery clusters, and smother any remaining blaze with a boulder!',
    grid: [
      '~~~~~~~~~~~',
      '~P..#....F~',
      '~.S.#.B..F~',
      '~...O....F~',
      '~..###..#.~',
      '~.S.#.B.S.~',
      '~...O...F.~',
      '~...#...F.~',
      '~~~~~~~~~~~'
    ],
    fact: 'Protected mineral springs filter rainwater underground through porous crystal and limestone!',
    parMoves: 18
  },
  {
    id: 24,
    biomeId: 'coral_atoll',
    name: 'Level 24: Living Coral Sanctuary',
    subtitle: 'Climb northward from the southern reef! Watch out for the extra decoy Aqua Orb below!',
    hint: 'Push a southern boulder north into the central reef Pit Hole, climb to the northern terrace, push the upper Aqua Orb north onto three flames, and roll the eastern stone north!',
    grid: [
      '~~~~~~~~~~',
      '~.FFF..F.~',
      '~...#....~',
      '~.#.B.#S.~',
      '~.....#..~',
      '~#####O#O~',
      '~..B.....~',
      '~..#S..S.~',
      '~P....#..~',
      '~~~~~~~~~~'
    ],
    fact: 'Healthy coral reefs cover under 1% of the ocean floor yet support 25% of all marine species!',
    parMoves: 23
  },
  {
    id: 25,
    biomeId: 'alpine_terrace',
    name: 'Level 25: Alpine Edelweiss Ridge',
    subtitle: 'Bridge TWO ridge pits and ignore the decoy northern orb to clear all five alpine flames!',
    hint: 'Fill the upper Pit Hole to reach the split ridge, splash the three western fires with the lower Aqua Orb, and coordinate the eastern stones and second pit to quench the rest!',
    grid: [
      '~~~~~~~~~~',
      '~~P...B#~~',
      '~..S..#..~',
      '~####O###~',
      '~......~.~',
      '~..B.#S..~',
      '~....#..F~',
      '~FFF.#.SF~',
      '~.....O..~',
      '~~~~~~~~~~'
    ],
    fact: 'Alpine meadows store seasonal snowmelt gently, preventing floods and nourishing valley streams!',
    parMoves: 26
  },
  {
    id: 26,
    biomeId: 'mangrove_sanctuary',
    name: 'Level 26: Egret Tidepool Shoal',
    subtitle: 'Steer around the coastal crag to pick the right pit—one Aqua Orb is a distraction!',
    hint: 'Loop around the upper rock to fill the western Pit Hole, cross south, splash the eastern fires with the right Aqua Orb, and smother the lower flame with the second stone!',
    grid: [
      '~~~~~~~~~~',
      '~.....P~~~',
      '~..#S..~~~',
      '~......~~~',
      '~#O###O##~',
      '~..B...F.~',
      '~...#.BF.~',
      '~..S...F.~',
      '~...F....~',
      '~~~~~~~~~~'
    ],
    fact: 'White egrets and herons depend on quiet mangrove estuaries to raise chicks safely!',
    parMoves: 27
  },
  {
    id: 27,
    biomeId: 'sunflower_mill',
    name: 'Level 27: Golden Pollinator Weir',
    subtitle: 'Navigate three pits, a decoy orb, and twin chambers across the golden canyon!',
    hint: 'Push the upper boulder west into the western Pit Hole, splash the three western fires with the Aqua Orb, then fill the southern pit to clear the final pair of flames!',
    grid: [
      '~~~~~~~~~~',
      '~#B##...P~',
      '~...##S..~',
      '~........~',
      '~#O####O#~',
      '~F....##.~',
      '~F..B....~',
      '~F..#.S..~',
      '~######O#~',
      '~......S.~',
      '~~....FF.~',
      '~~~~~~~~~~'
    ],
    fact: 'Flowering strips around farms boost wild bee populations and naturally pollinate food crops!',
    parMoves: 32
  },
  {
    id: 28,
    biomeId: 'amethyst_cove',
    name: 'Level 28: Amethyst Geode Bridge',
    subtitle: 'Cross THREE islands by filling two lagoon pits in sequence—skip the decoy orb and pit!',
    hint: 'Bridge the first channel to the middle islet, bridge the second channel to the eastern island, smother the northern flame with a stone, and splash the three southern fires with the Aqua Orb!',
    grid: [
      '~~~~~~~~~~~~',
      '~P.#...#..F~',
      '~.S#.S.#..S~',
      '~..#...#...~',
      '~..O...O..#~',
      '~..#..B#B..~',
      '~..#...#...~',
      '~~.O...#FFF~',
      '~~~~~~~~~~~~'
    ],
    fact: 'Restoring connected wildlife corridors helps island species thrive even across fragmented terrain!',
    parMoves: 36
  },
  {
    id: 29,
    biomeId: 'coral_atoll',
    name: 'Level 29: Sea Turtle Lagoon Arch',
    subtitle: 'Route a boulder beneath the central tidepool, then chain orbs and pits across five flames!',
    hint: 'Push the upper stone south and east under the central tidepool into the eastern Pit Hole, clear the western 3-fire wall with the Aqua Orb, and conquer the southern sanctuary!',
    grid: [
      '~~~~~~~~~~',
      '~.......P~',
      '~.S.~~~..~',
      '~....B...~',
      '~######O#~',
      '~F...#...~',
      '~F..B.S..~',
      '~F...#...~',
      '~...#O###~',
      '~~..S.FF.~',
      '~~~~~~~~~~'
    ],
    fact: 'Clean dark sandy beaches and thriving seagrass lagoons keep green sea turtles returning to nest!',
    parMoves: 48
  },
  {
    id: 30,
    biomeId: 'alpine_terrace',
    name: 'Level 30: Grand Gaia Summit',
    subtitle: 'Final Summit: Master 3 pits, 4 boulders, a decoy orb, and 5 summit flames across 3 tiers!',
    hint: 'Fill the northeastern pit to reach the middle terrace, quench the middle flame while steering a boulder into the southwestern pit, then clear the final summit fires!',
    grid: [
      '~~~~~~~~~~~',
      '~P...#..#B~',
      '~.S..#....~',
      '~........#~',
      '~###O###O#~',
      '~...#.....~',
      '~....S.S.F~',
      '~#O#######~',
      '~....#...F~',
      '~..B..S..F~',
      '~....#F..F~',
      '~~~~~~~~~~~'
    ],
    fact: 'Every ecosystem—from ocean reefs to mountain peaks—is linked in one living planetary biosphere!',
    parMoves: 54
  }
];
