// medals.js - 12 medal categories x 8 tiers = 96 medals, all tracked from
// real battle statistics. Bronze to Tideforged: every tier is a threshold on
// a counter the game actually increments, so the medal wall never lies.

export const MEDAL_TIERS = ['Bronze', 'Silver', 'Gold', 'Pearl', 'Coral', 'Amber', 'Lantern', 'Tideforged'];

export const MEDAL_CATEGORIES = [
  { id: 'victories', name: 'Victories', stat: 'victories', thresholds: [1, 2, 3, 5, 8, 12, 20, 32],
    text: 'Win battles against the Drowned Court.' },
  { id: 'bosses', name: 'Bosses Felled', stat: 'bossesFelled', thresholds: [1, 2, 3, 4, 6, 8, 12, 16],
    text: 'Bring down named bosses of the Court.' },
  { id: 'highShots', name: 'High-Ground Shots', stat: 'highShots', thresholds: [3, 8, 15, 25, 40, 60, 90, 140],
    text: 'Hit targets from higher ground.' },
  { id: 'floodKills', name: 'Flood Kills', stat: 'floodKills', thresholds: [1, 3, 6, 10, 16, 24, 36, 55],
    text: 'Let the tide finish what you started.' },
  { id: 'pushes', name: 'Tide Pushes', stat: 'pushes', thresholds: [2, 5, 10, 18, 28, 42, 64, 96],
    text: 'Push or pull enemies out of position.' },
  { id: 'marks', name: 'Marks Cashed', stat: 'marksCashed', thresholds: [2, 5, 10, 16, 25, 38, 56, 84],
    text: 'Hit a marked enemy for bonus damage.' },
  { id: 'heals', name: 'Lantern Mends', stat: 'heals', thresholds: [2, 5, 9, 14, 22, 32, 48, 72],
    text: 'Heal the crew back from the edge.' },
  { id: 'flanks', name: 'Flanking Hits', stat: 'flanks', thresholds: [2, 6, 12, 20, 32, 48, 72, 110],
    text: 'Hit enemies your allies are already crowding.' },
  { id: 'noLoss', name: 'No One Drowned', stat: 'noLossWins', thresholds: [1, 2, 3, 4, 6, 8, 11, 15],
    text: 'Win with the whole crew standing.' },
  { id: 'underPar', name: 'Beat the Tide', stat: 'underParWins', thresholds: [1, 2, 3, 4, 6, 8, 11, 15],
    text: 'Win inside the map par rounds.' },
  { id: 'kinds', name: 'Kinds Defeated', stat: 'kindsDefeated', thresholds: [2, 4, 7, 10, 14, 18, 21, 24],
    text: 'Defeat distinct kinds of the 24 in the Court.' },
  { id: 'score', name: 'Score', stat: 'bestScore', thresholds: [50000, 150000, 300000, 600000, 1000000, 1600000, 2400000, 3600000],
    text: 'Best single-battle score, in points.' },
];

// Flattened 96 medals: category-major, tier ascending.
export const MEDALS = [];
for (const category of MEDAL_CATEGORIES) {
  category.thresholds.forEach((threshold, tierIndex) => {
    MEDALS.push({
      id: category.id + '-' + (tierIndex + 1),
      category: category.id,
      categoryName: category.name,
      tier: MEDAL_TIERS[tierIndex],
      tierIndex,
      stat: category.stat,
      threshold,
      text: category.text,
    });
  });
}

export function emptyStats() {
  return {
    victories: 0, bossesFelled: 0, highShots: 0, floodKills: 0, pushes: 0,
    marksCashed: 0, heals: 0, flanks: 0, noLossWins: 0, underParWins: 0,
    kindsDefeated: 0, bestScore: 0,
    kindsSeen: {},
  };
}

export function earnedMedals(stats) {
  return MEDALS.filter((medal) => (stats[medal.stat] || 0) >= medal.threshold);
}

export function medalCount(stats) {
  return earnedMedals(stats).length;
}

// Highest tier earned per category, for the medal wall display.
export function medalWallRows(stats) {
  return MEDAL_CATEGORIES.map((category) => {
    const value = stats[category.stat] || 0;
    let earned = 0;
    for (const threshold of category.thresholds) {
      if (value >= threshold) earned += 1;
    }
    const next = earned < 8 ? category.thresholds[earned] : null;
    return { category, value, earned, next };
  });
}
