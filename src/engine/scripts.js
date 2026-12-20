// Character keys the animation can draw
export const CHARACTERS = {
  rabbit:   { name: 'Rabbit',   color: '#f1f3f5', ears: 'long',  voicePitch: 1.4, voiceRate: 1.0 },
  lion:     { name: 'Lion',     color: '#ffb347', ears: 'round', mane: '#e8590c', voicePitch: 0.8, voiceRate: 0.95 },
  elephant: { name: 'Elephant', color: '#7fb6ea', ears: 'big',   voicePitch: 0.9, voiceRate: 0.95 },
  parrot:   { name: 'Parrot',   color: '#2f9e44', ears: 'none',  voicePitch: 1.2, voiceRate: 1.05 },
  narrator: { name: 'Narrator', color: null,      ears: null,    voicePitch: 1.0, voiceRate: 1.0 },
};

// Demo script used when no AI key is configured (works fully offline)
export const DEMO_SCRIPT = [
  { speaker: 'narrator', text: 'Hello, little friends! Welcome to our colorful learning adventure!' },
  { speaker: 'rabbit',   text: 'Red!' },
  { speaker: 'lion',     text: 'Blue!' },
  { speaker: 'elephant', text: 'Yellow!' },
  { speaker: 'parrot',   text: 'Green, green, leaves so green!' },
  { speaker: 'narrator', text: 'Great job! Can you say the colors with us?' },
];

// Words that set the scene location
const PLACES = {
  jungle: ['jungle', 'forest', 'animal', 'जंगल'],
  home: ['home', 'house', 'room', 'घर'],
  park: ['park', 'garden', 'पार्क'],
  sea: ['sea', 'river', 'beach', 'समुद्र', 'नदी'],
  night: ['night', 'moon', 'रात'],
};
export function detectPlace(text, fallback = 'jungle') {
  const low = (text || '').toLowerCase();
  for (const [place, words] of Object.entries(PLACES)) {
    if (words.some((w) => low.includes(w))) return place;
  }
  return fallback;
}

// Convert the AI/demo lines into scene-aware lines with a place for each line
export function attachPlaces(lines, startPlace = 'jungle') {
  let place = startPlace;
  return lines.map((l) => {
    place = detectPlace(l.text, place);
    return { ...l, place };
  });
}

// Count the time the script will take (rough estimate in seconds)
export function estimateSeconds(lines) {
  return lines.reduce((sum, l) => sum + Math.max(2, l.text.length / 13), 0);
}
