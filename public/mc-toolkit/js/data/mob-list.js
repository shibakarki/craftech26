/* Registry of every mob in the game: [id, display name, group].
   Mobs that have a 3D model in js/mobs.js use that; the rest show as "coming soon" placeholders.
   To add a mob later: define it in js/mobs.js (same id) and it replaces its placeholder. */
window.MC_MOB_LIST = [
  // Passive
  ['allay', 'Allay', 'Passive'], ['armadillo', 'Armadillo', 'Passive'], ['bat', 'Bat', 'Passive'], ['camel', 'Camel', 'Passive'],
  ['cat', 'Cat', 'Passive'], ['chicken', 'Chicken', 'Passive'], ['cow', 'Cow', 'Passive'], ['copper_golem', 'Copper Golem', 'Passive'],
  ['donkey', 'Donkey', 'Passive'], ['fox', 'Fox', 'Passive'], ['frog', 'Frog', 'Passive'], ['happy_ghast', 'Happy Ghast', 'Passive'],
  ['horse', 'Horse', 'Passive'], ['mooshroom', 'Mooshroom', 'Passive'], ['mule', 'Mule', 'Passive'], ['ocelot', 'Ocelot', 'Passive'],
  ['parrot', 'Parrot', 'Passive'], ['pig', 'Pig', 'Passive'], ['rabbit', 'Rabbit', 'Passive'], ['sheep', 'Sheep', 'Passive'],
  ['sniffer', 'Sniffer', 'Passive'], ['snow_golem', 'Snow Golem', 'Passive'], ['tadpole', 'Tadpole', 'Passive'],
  ['villager', 'Villager', 'Passive'], ['wandering_trader', 'Wandering Trader', 'Passive'],
  // Neutral
  ['bee', 'Bee', 'Neutral'], ['enderman', 'Enderman', 'Neutral'], ['goat', 'Goat', 'Neutral'], ['iron_golem', 'Iron Golem', 'Neutral'],
  ['llama', 'Llama', 'Neutral'], ['trader_llama', 'Trader Llama', 'Neutral'], ['panda', 'Panda', 'Neutral'], ['polar_bear', 'Polar Bear', 'Neutral'],
  ['spider', 'Spider', 'Neutral'], ['cave_spider', 'Cave Spider', 'Neutral'], ['wolf', 'Wolf', 'Neutral'],
  // Hostile
  ['blaze', 'Blaze', 'Hostile'], ['breeze', 'Breeze', 'Hostile'], ['creaking', 'Creaking', 'Hostile'], ['creeper', 'Creeper', 'Hostile'],
  ['endermite', 'Endermite', 'Hostile'], ['ghast', 'Ghast', 'Hostile'], ['phantom', 'Phantom', 'Hostile'], ['shulker', 'Shulker', 'Hostile'],
  ['silverfish', 'Silverfish', 'Hostile'], ['slime', 'Slime', 'Hostile'], ['sulfur_cube', 'Sulfur Cube', 'Hostile'], ['vex', 'Vex', 'Hostile'],
  ['warden', 'Warden', 'Hostile'], ['witch', 'Witch', 'Hostile'],
  // Illagers
  ['evoker', 'Evoker', 'Illager'], ['illusioner', 'Illusioner', 'Illager'], ['pillager', 'Pillager', 'Illager'],
  ['ravager', 'Ravager', 'Illager'], ['vindicator', 'Vindicator', 'Illager'],
  // Undead
  ['zombie', 'Zombie', 'Undead'], ['husk', 'Husk', 'Undead'], ['drowned', 'Drowned', 'Undead'], ['zombie_villager', 'Zombie Villager', 'Undead'],
  ['skeleton', 'Skeleton', 'Undead'], ['stray', 'Stray', 'Undead'], ['bogged', 'Bogged', 'Undead'], ['parched', 'Parched', 'Undead'],
  ['wither_skeleton', 'Wither Skeleton', 'Undead'], ['skeleton_horse', 'Skeleton Horse', 'Undead'], ['zombie_horse', 'Zombie Horse', 'Undead'],
  // Aquatic
  ['axolotl', 'Axolotl', 'Aquatic'], ['cod', 'Cod', 'Aquatic'], ['dolphin', 'Dolphin', 'Aquatic'], ['elder_guardian', 'Elder Guardian', 'Aquatic'],
  ['glow_squid', 'Glow Squid', 'Aquatic'], ['guardian', 'Guardian', 'Aquatic'], ['nautilus', 'Nautilus', 'Aquatic'], ['pufferfish', 'Pufferfish', 'Aquatic'],
  ['salmon', 'Salmon', 'Aquatic'], ['squid', 'Squid', 'Aquatic'], ['tropical_fish', 'Tropical Fish', 'Aquatic'], ['turtle', 'Turtle', 'Aquatic'],
  ['zombie_nautilus', 'Zombie Nautilus', 'Aquatic'],
  // Nether
  ['hoglin', 'Hoglin', 'Nether'], ['magma_cube', 'Magma Cube', 'Nether'], ['piglin', 'Piglin', 'Nether'], ['piglin_brute', 'Piglin Brute', 'Nether'],
  ['strider', 'Strider', 'Nether'], ['zoglin', 'Zoglin', 'Nether'], ['zombified_piglin', 'Zombified Piglin', 'Nether'],
  // Bosses
  ['ender_dragon', 'Ender Dragon', 'Boss'], ['wither', 'Wither', 'Boss'],
];
