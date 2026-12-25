import { MOVES, WIN_SCORE, result, readHand, mostSeen } from './game.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const $ = id => document.getElementById(id);
const { body } = document;
const video = $('video');
const lines = $('lines');
const pen = lines.getContext('2d');
const NAMES = { rock: 'Rock', paper: 'Paper', scissors: 'Scissors' };

const sounds = Object.fromEntries(
  Object.entries({ win: 'win.wav', lose: 'loose.wav', draw: 'draw.mp3', gameWin: 'winner.mp3', gameLose: 'loser.mp3' })
    .map(([name, file]) => {
      const audio = new Audio(`assets/${file}`);
      audio.preload = 'none';
      return [name, audio];
    })
);
let soundOn = true;
let playing = null;

let hands = null;      // the hand reader, loaded once
let links = [];        // which hand points to join up
let mode = null;       // 'camera' or 'tap'
let run = 0;           // goes up to cancel whatever round is in progress
let score = { you: 0, them: 0 };
let seen = null;       // the move in front of the camera right now
let samples = null;    // moves collected while a throw is being read

const wait = ms => new Promise(done => setTimeout(done, ms));

function play(name) {
  playing?.pause();
  if (!soundOn) return;
  playing = sounds[name];
  playing.currentTime = 0;
  playing.play().catch(() => {}); // the game is fine without sound
}

function say(text) {
  const call = $('call');
  call.textContent = text;
  call.classList.remove('beat');
  void call.offsetWidth; // restarts the animation
  call.classList.add('beat');
}

function show(side, move) {
  const el = $(side);
  el.classList.remove('flood');
  if (move) el.dataset.move = move;
  else delete el.dataset.move;
  $(`${side}Caption`).textContent = move ? NAMES[move] : '';
}

function showScore() {
  $('youScore').textContent = score.you;
  $('themScore').textContent = score.them;
}

function setPicks(enabled) {
  $('moves').querySelectorAll('button').forEach(b => { b.disabled = !enabled; });
}

function panel(title, message, phase) {
  run++;
  body.dataset.phase = phase;
  $('title').textContent = title;
  $('message').textContent = message;
  $('moves').hidden = $('tools').hidden = true;
  $('cameraStart').disabled = $('tapStart').disabled = false;
  $('cameraStart').textContent = 'Play with camera';
}

// Plays one round. Returns true when it was finished and the game goes on.
async function round(id, picked) {
  const beat = picked ? 320 : 650;
  show('you', null);
  show('them', null);
  for (const move of MOVES) {
    say(NAMES[move]);
    await wait(beat);
    if (id !== run) return false;
  }
  const them = MOVES[Math.floor(Math.random() * MOVES.length)];
  say('Shoot!');
  let you = picked;
  if (!picked) {
    samples = [];
    await wait(500);
    if (id !== run) return false;
    you = mostSeen(samples);
    samples = null;
  }

  if (!you) {
    say('No move seen');
    $('youCaption').textContent = 'Hold your whole hand in the circle';
    await wait(1600);
    return id === run;
  }

  show('you', you);
  show('them', them);
  await wait(450);
  if (id !== run) return false;

  const outcome = result(you, them);
  if (outcome !== 'lose') $('you').classList.add('flood');
  if (outcome !== 'win') $('them').classList.add('flood');
  if (outcome === 'win') score.you++;
  if (outcome === 'lose') score.them++;
  showScore();
  say({ win: 'You win', lose: 'You lose', draw: 'Draw' }[outcome]);

  const over = Math.max(score.you, score.them) >= WIN_SCORE;
  play(over ? (outcome === 'win' ? 'gameWin' : 'gameLose') : outcome);
  await wait(over ? 1100 : 1500);
  if (id !== run) return false;
  if (over) {
    const won = score.you > score.them;
    panel(won ? 'You won the game' : 'Computer won the game', `Final score: you ${score.you}, computer ${score.them}. Play again?`, 'over');
    return false;
  }
  return true;
}

async function cameraRounds() {
  const id = ++run;
  while (await round(id));
}

async function tapRound(move) {
  setPicks(false);
  if (await round(++run, move)) setPicks(true);
}

function begin() {
  run++;
  score = { you: 0, them: 0 };
  samples = null;
  showScore();
  show('you', null);
  show('them', null);
  body.dataset.phase = 'play';
  body.classList.toggle('camera', mode === 'camera');
  $('moves').hidden = mode !== 'tap';
  $('tools').hidden = false;
  if (mode === 'camera') {
    cameraRounds();
  } else {
    setPicks(true);
    say('Pick a move');
  }
}

async function loadHands() {
  const { FilesetResolver, HandLandmarker } = await import(`${LIB}/vision_bundle.mjs`);
  const files = await FilesetResolver.forVisionTasks(`${LIB}/wasm`);
  const make = delegate => HandLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: 'VIDEO',
    numHands: 1,
  });
  links = HandLandmarker.HAND_CONNECTIONS;
  return make('GPU').catch(() => make('CPU'));
}

function drawHand(points) {
  if (lines.width !== video.videoWidth) lines.width = video.videoWidth;
  if (lines.height !== video.videoHeight) lines.height = video.videoHeight;
  pen.clearRect(0, 0, lines.width, lines.height);
  if (!points) return;
  pen.strokeStyle = '#fff';
  pen.lineWidth = lines.height / 60;
  pen.lineCap = 'round';
  pen.beginPath();
  for (const { start, end } of links) {
    pen.moveTo(points[start].x * lines.width, points[start].y * lines.height);
    pen.lineTo(points[end].x * lines.width, points[end].y * lines.height);
  }
  pen.stroke();
}

let lastFrame = -1;
function watch() {
  if (!video.srcObject) return;
  if (video.currentTime !== lastFrame && video.videoWidth) {
    lastFrame = video.currentTime;
    const found = hands.detectForVideo(video, performance.now());
    drawHand(found.landmarks[0]);
    seen = found.worldLandmarks[0] ? readHand(found.worldLandmarks[0]) : null;
    samples?.push(seen);
    if (body.dataset.phase === 'play' && !$('you').dataset.move && $('call').textContent !== 'No move seen') {
      const text = seen ? NAMES[seen] : 'Show your hand';
      if ($('youCaption').textContent !== text) $('youCaption').textContent = text;
    }
  }
  requestAnimationFrame(watch);
}

function stopCamera() {
  video.srcObject?.getTracks().forEach(t => t.stop());
  video.srcObject = null;
}

const CAMERA_PROBLEMS = {
  NotAllowedError: 'The camera is blocked. Allow it in your browser settings, or play by tapping.',
  NotFoundError: 'No camera was found. Plug one in, or play by tapping.',
  NotReadableError: 'Another app is using the camera. Close it, or play by tapping.',
};

async function startCamera() {
  $('cameraStart').disabled = $('tapStart').disabled = true;
  $('cameraStart').textContent = 'Getting ready';
  try {
    if (!navigator.mediaDevices) throw new DOMException('', 'NotFoundError');
    if (!video.srcObject) {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } } });
      stream.getVideoTracks()[0].onended = () => {
        stopCamera();
        panel('Camera stopped', 'The camera was disconnected. Start it again, or play by tapping.', 'over');
      };
      video.srcObject = stream;
      await video.play();
    }
    const first = !hands;
    hands ??= await loadHands();
    if (first || !watching) { watching = true; watch(); }
    mode = 'camera';
    begin();
  } catch (error) {
    console.error(error);
    stopCamera();
    watching = false;
    panel('Rock Paper Scissors', CAMERA_PROBLEMS[error.name] ?? 'The hand reader did not load. Check your connection and try again, or play by tapping.', 'intro');
  }
}
let watching = false;

$('cameraStart').onclick = startCamera;
$('tapStart').onclick = () => {
  stopCamera();
  watching = false;
  mode = 'tap';
  begin();
};
$('reset').onclick = begin;
$('sound').onclick = () => {
  soundOn = !soundOn;
  if (!soundOn) playing?.pause();
  $('sound').textContent = soundOn ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', soundOn);
};
$('moves').onclick = e => { if (e.target.dataset.pick) tapRound(e.target.dataset.pick); };
addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && body.dataset.phase === 'play') begin();
});

// Rounds stop while the tab is hidden, so the computer cannot win against an empty chair.
document.addEventListener('visibilitychange', () => {
  if (mode !== 'camera' || body.dataset.phase !== 'play') return;
  if (document.hidden) { run++; samples = null; } else cameraRounds();
});
