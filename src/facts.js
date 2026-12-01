/**
 * Terra Guard: Island Rescue - Environmental Science Facts Database
 * Simple, clear, easy-to-read environmental facts linked to everyday environmental issues.
 *
 * Interface Contract:
 *  - export const ECO_FACTS: Array<{ topic: string, title: string, text: string }>
 *  - export function getRandomFact(excludeTopic): { topic: string, title: string, text: string }
 *  - export function getFactForEvent(eventType): { topic: string, title: string, text: string }
 */

export const ECO_FACTS = [
  // Wildfire Ecology & Global Warming
  {
    topic: 'wildfire_ecology',
    title: 'How Smothering Stops Fires',
    text: 'Fire needs oxygen to burn; a heavy boulder cuts off air and stops flames!'
  },
  {
    topic: 'wildfire_ecology',
    title: 'Wildfires & Global Warming',
    text: 'Wildfires release CO2 smoke that traps heat and warms our Earth.'
  },
  {
    topic: 'wildfire_ecology',
    title: 'Preventing Forest Fires',
    text: 'Clearing dry leaves and watching campfires prevents most forest fires!'
  },

  // Soil Regeneration & Healthy Land
  {
    topic: 'soil_regeneration',
    title: 'Healthy Soil Grows Life',
    text: 'Mineral-rich island soil helps fresh grass and young trees grow strong!'
  },
  {
    topic: 'soil_regeneration',
    title: 'Tree Roots Hold the Soil',
    text: 'Deep tree roots grip island soil tightly so heavy rain cannot wash it out.'
  },
  {
    topic: 'soil_regeneration',
    title: 'Composting Saves Soil',
    text: 'Composting kitchen scraps enriches garden soil and reduces landfill waste!'
  },

  // Island Biodiversity & Wildlife Protection
  {
    topic: 'island_biodiversity',
    title: 'Saving Island Animals',
    text: 'Many rare birds and sea turtles live only on fragile tropical islands!'
  },
  {
    topic: 'island_biodiversity',
    title: 'Keep Plastic Out of the Sea',
    text: 'Keeping trash off beaches stops plastic from harming turtles and seabirds!'
  },
  {
    topic: 'island_biodiversity',
    title: 'Every Tree Is a Home',
    text: 'Every healthy tree provides cool shade, food, and shelter for wildlife!'
  },

  // Coral Reefs & Clean Oceans
  {
    topic: 'coral_reefs',
    title: 'Coral Reefs Protect Shores',
    text: 'Coral reefs act like underwater shields that calm huge ocean waves!'
  },
  {
    topic: 'coral_reefs',
    title: 'Homes for Colourful Fish',
    text: 'A quarter of all ocean fish rely on healthy coral reefs for food and safety!'
  },
  {
    topic: 'coral_reefs',
    title: 'Warming Seas Hurt Corals',
    text: 'Cutting air pollution keeps ocean waters cool so vibrant corals survive!'
  },

  // Carbon Sequestration & Clean Air
  {
    topic: 'carbon_sequestration',
    title: 'Trees Clean Our Air',
    text: 'Forests breathe in carbon dioxide pollution and give us clean oxygen!'
  },
  {
    topic: 'carbon_sequestration',
    title: 'Save Energy Every Day',
    text: 'Switching off idle lights and screens saves electricity and cleans our air!'
  },
  {
    topic: 'carbon_sequestration',
    title: 'Coastal Trees Store Carbon',
    text: 'Coastal mangrove trees store four times more carbon than inland forests!'
  },

  // Sustainable Forestry & Recycling
  {
    topic: 'sustainable_forestry',
    title: 'Shade Keeps Forests Cool',
    text: 'Shady forest canopies keep the ground cool and damp against wildfires!'
  },
  {
    topic: 'sustainable_forestry',
    title: 'Recycle Paper, Save Trees',
    text: 'Recycling paper and cardboard at school helps save tall forest trees!'
  },
  {
    topic: 'sustainable_forestry',
    title: 'Planting Diverse Trees',
    text: 'Planting diverse native trees keeps island forests resilient to storms!'
  },

  // Water Conservation
  {
    topic: 'water_conservation',
    title: 'Every Drop of Water Counts',
    text: 'Turning off the tap while brushing your teeth saves litres of fresh water!'
  },
  {
    topic: 'water_conservation',
    title: 'Forests Filter Rainwater',
    text: 'Volcanic rock and forest soil naturally filter rainwater into clean streams!'
  },
  {
    topic: 'water_conservation',
    title: 'Clean Rivers, Clean Ocean',
    text: 'Keeping rivers free of trash keeps coastal waters clear for reef fish!'
  }
];

/**
 * Returns a random environmental science fact from the database.
 * @param {string} [excludeTopic] Optional topic to exclude from selection.
 * @returns {{ topic: string, title: string, text: string }}
 */
export function getRandomFact(excludeTopic) {
  let pool = ECO_FACTS;
  if (excludeTopic && typeof excludeTopic === 'string') {
    const filtered = ECO_FACTS.filter((fact) => fact.topic !== excludeTopic);
    if (filtered.length > 0) {
      pool = filtered;
    }
  }
  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}

/**
 * Event-to-topic mapping for gameplay triggers.
 */
const EVENT_TOPIC_MAP = {
  smother: ['wildfire_ecology', 'soil_regeneration'],
  fire_extinguished: ['wildfire_ecology', 'soil_regeneration'],
  wildfire: ['wildfire_ecology'],
  fire: ['wildfire_ecology'],
  soil: ['soil_regeneration'],
  ash: ['soil_regeneration'],
  basalt: ['soil_regeneration'],
  coral: ['coral_reefs'],
  ocean: ['coral_reefs'],
  water: ['water_conservation'],
  rain: ['water_conservation'],
  mangrove: ['carbon_sequestration'],
  carbon: ['carbon_sequestration'],
  forest: ['sustainable_forestry'],
  tree: ['sustainable_forestry'],
  island: ['island_biodiversity'],
  biodiversity: ['island_biodiversity'],
  win: ['island_biodiversity', 'soil_regeneration', 'sustainable_forestry'],
  level_clear: ['island_biodiversity', 'soil_regeneration', 'sustainable_forestry'],
  victory: ['island_biodiversity', 'sustainable_forestry'],
  intro: ['wildfire_ecology', 'island_biodiversity'],
  level_start: ['wildfire_ecology', 'island_biodiversity']
};

/**
 * Returns a contextual environmental science fact for a given game event.
 * @param {string} eventType e.g. 'smother', 'level_start', 'win', 'coral', etc.
 * @returns {{ topic: string, title: string, text: string }}
 */
export function getFactForEvent(eventType) {
  if (!eventType || typeof eventType !== 'string') {
    return getRandomFact();
  }

  const normalized = eventType.toLowerCase().trim();
  const matchedTopics = EVENT_TOPIC_MAP[normalized];

  if (matchedTopics && matchedTopics.length > 0) {
    const selectedTopic = matchedTopics[Math.floor(Math.random() * matchedTopics.length)];
    const topicFacts = ECO_FACTS.filter((f) => f.topic === selectedTopic);
    if (topicFacts.length > 0) {
      return topicFacts[Math.floor(Math.random() * topicFacts.length)];
    }
  }

  const directTopicFacts = ECO_FACTS.filter((f) => f.topic === normalized);
  if (directTopicFacts.length > 0) {
    return directTopicFacts[Math.floor(Math.random() * directTopicFacts.length)];
  }

  return getRandomFact();
}
