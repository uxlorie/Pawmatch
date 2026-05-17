/** Axis labels for rationale copy */
export const AXIS_KEYS = [
  'activity',
  'livingSpace',
  'awayOften',
  'householdBusy',
  'groomWilling',
  'experience',
];

const AXIS_LABELS = {
  activity: 'activity level',
  livingSpace: 'living space',
  awayOften: 'time alone',
  householdBusy: 'kids and other pets',
  groomWilling: 'grooming routine',
  experience: 'training experience',
};

/** Tunable weights for squared-error distance */
export const DEFAULT_WEIGHTS = {
  activity: 1.15,
  livingSpace: 1.0,
  awayOften: 1.2,
  householdBusy: 1.05,
  groomWilling: 0.85,
  experience: 1.0,
};

/**
 * @param {Record<string, number>} user - quiz vector 0–1
 * @param {typeof import('../data/dogs.js').DOGS[0]} dog
 * @param {Record<string, number>} [weights]
 */
export function distanceForDog(user, dog, weights = DEFAULT_WEIGHTS) {
  const supportNeed = 1 - user.experience;
  const dogVec = {
    activity: dog.traits.energyNeed,
    livingSpace: dog.traits.spaceNeed,
    awayOften: dog.traits.aloneTolerance,
    householdBusy: dog.traits.socialTolerance,
    groomWilling: dog.traits.groomNeed,
    experience: dog.traits.noviceFriendly,
  };

  let sum = 0;
  for (const key of AXIS_KEYS) {
    const u = key === 'experience' ? supportNeed : user[key];
    const du = u - dogVec[key];
    sum += weights[key] * du * du;
  }
  return sum;
}

/**
 * Per-axis contribution to distance (weighted squared diff), for rationale.
 * @param {Record<string, number>} user
 * @param {typeof import('../data/dogs.js').DOGS[0]} dog
 */
export function axisContributions(user, dog, weights = DEFAULT_WEIGHTS) {
  const supportNeed = 1 - user.experience;
  const dogVec = {
    activity: dog.traits.energyNeed,
    livingSpace: dog.traits.spaceNeed,
    awayOften: dog.traits.aloneTolerance,
    householdBusy: dog.traits.socialTolerance,
    groomWilling: dog.traits.groomNeed,
    experience: dog.traits.noviceFriendly,
  };

  return AXIS_KEYS.map((key) => {
    const u = key === 'experience' ? supportNeed : user[key];
    return {
      key,
      label: AXIS_LABELS[key],
      contribution: weights[key] * (u - dogVec[key]) ** 2,
    };
  }).sort((a, b) => b.contribution - a.contribution);
}

/**
 * @param {Record<string, number>} user
 * @param {typeof import('../data/dogs.js').DOGS} dogs
 * @returns {{ ranked: Array<{ dog: typeof dogs[0], distance: number }>, top: typeof dogs[0], runnersUp: typeof dogs[0][] }}
 */
export function matchDogs(user, dogs, weights = DEFAULT_WEIGHTS) {
  const ranked = dogs
    .map((dog) => ({ dog, distance: distanceForDog(user, dog, weights) }))
    .sort((a, b) => a.distance - b.distance);

  const top = ranked[0]?.dog;
  const runnersUp = ranked.slice(1, 4).map((r) => r.dog);

  return { ranked, top, runnersUp };
}

/**
 * Human-readable bullets for the top match (smallest contributions = best aligned axes).
 * @param {Record<string, number>} user
 * @param {typeof import('../data/dogs.js').DOGS[0]} dog
 */
export function rationaleBullets(user, dog, weights = DEFAULT_WEIGHTS, count = 3) {
  const contrib = axisContributions(user, dog, weights);
  const best = [...contrib].sort((a, b) => a.contribution - b.contribution).slice(0, count);

  const lines = [];
  for (const { key } of best) {
    if (key === 'activity') {
      lines.push(`Your activity level lines up well with this dog’s exercise needs.`);
    } else if (key === 'livingSpace') {
      lines.push(`Your home setup fits this breed’s space expectations.`);
    } else if (key === 'awayOften') {
      lines.push(`Your usual schedule matches how this dog handles time alone.`);
    } else if (key === 'householdBusy') {
      lines.push(`This dog’s temperament fits your household energy and companions.`);
    } else if (key === 'groomWilling') {
      lines.push(`The grooming you’re open to matches this coat’s upkeep.`);
    } else if (key === 'experience') {
      lines.push(`Your training experience suits what this dog needs from a guardian.`);
    }
  }
  return lines;
}
