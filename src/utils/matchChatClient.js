/**
 * @param {object} dog
 * @returns {object}
 */
function serializeDog(dog) {
  return {
    id: dog.id,
    name: dog.name,
    breed: dog.breed,
    blurb: dog.blurb,
    traits: dog.traits,
  };
}

/**
 * Heuristic replies when /api/match-chat is unavailable (production static build or missing API key).
 * @param {object} dog
 * @param {string} userMessage
 */
export function buildFallbackReply(dog, userMessage) {
  const last = userMessage.trim();
  const lower = last.toLowerCase();
  let focus = '';

  if (/exercise|walk|run|active|energy|play|hike/.test(lower)) {
    const en = dog.traits.energyNeed;
    const band = en > 0.66 ? 'fairly high' : en > 0.4 ? 'moderate' : 'on the lower side';
    focus = `On our demo scale, ${dog.name}'s exercise need looks ${band} (${Math.round(en * 100)}%). Aim for consistent daily outlets that fit the real dog you meet—walks, play, and mental games all count.`;
  } else if (/alone|work|away|separation|crate/.test(lower)) {
    focus = `${dog.name}'s profile suggests ${Math.round(dog.traits.aloneTolerance * 100)}% tolerance for solo time on our quiz scale. Build up alone-time gradually; young or anxious dogs often need patient routines.`;
  } else if (/groom|brush|shed|coat|haircut/.test(lower)) {
    focus = `Grooming load is roughly ${Math.round(dog.traits.groomNeed * 100)}% on our demo scale for this breed snapshot. Budget brushing, baths, and sometimes professional grooming depending on the real dog's coat.`;
  } else if (/train|beginner|first\s*time|experience|puppy/.test(lower)) {
    focus = `We ranked novice-friendliness around ${Math.round(dog.traits.noviceFriendly * 100)}% for this profile. Short, positive sessions and a good class or trainer help most guardians—especially with bright or high-drive breeds.`;
  } else if (/space|apartment|yard|home|live/.test(lower)) {
    focus = `Space needs in this demo sit near ${Math.round(dog.traits.spaceNeed * 100)}%. What matters most is management, enrichment, and safe exercise—not only square footage.`;
  } else if (/kid|children|baby|cat|pet/.test(lower)) {
    focus = `Social tolerance is about ${Math.round(dog.traits.socialTolerance * 100)}% in this mock profile. Every individual differs: slow introductions and supervision are key with kids or other pets.`;
  }

  const intro = `Here's what we can say from ${dog.name}'s demo profile (${dog.breed}): ${dog.blurb}`;
  const bridge = focus
    ? focus
    : 'Ask about exercise, time alone, grooming, training, or how they might fit your home—specific questions get clearer answers.';

  const note =
    '\n\n(This reply is from the on-device helper because the AI service is not connected. For full conversational answers in local development, add OPENAI_API_KEY. For a real adoption, always talk to the shelter or rescue about the individual dog.)';

  return `${intro}\n\n${bridge}${note}`;
}

/**
 * @param {{ dog: object, user: object, rationaleBullets?: string[], messages: { role: string, content: string }[] }} payload
 * @returns {Promise<{ reply: string, source: 'ai' | 'fallback' }>}
 */
export async function requestMatchChatReply({ dog, user, rationaleBullets = [], messages }) {
  const body = {
    dog: serializeDog(dog),
    user,
    rationaleBullets,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
  };

  try {
    const res = await fetch('/api/match-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && typeof data.reply === 'string' && data.reply.trim()) {
      return { reply: data.reply.trim(), source: 'ai' };
    }
  } catch {
    /** dev server off or network error */
  }

  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = lastUser?.content ?? '';
  return { reply: buildFallbackReply(dog, text), source: 'fallback' };
}
