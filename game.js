export const MOVES = ['rock', 'paper', 'scissors'];
export const WIN_SCORE = 10;

const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

export function result(you, them) {
  if (you === them) return 'draw';
  return BEATS[you] === them ? 'win' : 'lose';
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Takes the 21 hand points. A finger is up when its tip is further from the wrist than its
// middle joint, so tilted, upside-down and left hands all work. The thumb is ignored because
// people tuck it differently in every move.
export function readHand(points) {
  const [index, middle, ring, little] = [8, 12, 16, 20].map(
    tip => dist(points[tip], points[0]) > dist(points[tip - 2], points[0]) * 1.1
  );
  if (index && middle && ring && little) return 'paper';
  if (index && middle && !ring && !little) return 'scissors';
  if (!index && !middle && !ring && !little) return 'rock';
  return null;
}

// The move seen most often, or null when no move was seen in at least half of the samples.
export function mostSeen(samples) {
  const best = MOVES.map(m => [m, samples.filter(s => s === m).length]).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 && best[1] * 2 >= samples.length ? best[0] : null;
}
