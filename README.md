# Rock Paper Scissors with your hand

Show your hand to the camera and play rock paper scissors against the computer. First to 10 wins.

**[Play it in your browser](https://rock-paper-scissor-two-beta.vercel.app)**

[![The game after a round: paper beats rock](assets/cover.jpg)](https://rock-paper-scissor-two-beta.vercel.app)

## How to play

1. Choose **Play with camera** and allow the camera.
2. On "Shoot!", hold up a fist, a flat hand or two fingers.
3. No camera? Choose **Play by tapping** and pick a move.

Press `R` or **Start again** to restart. The hand reader is about 20 MB, so the first start takes a few seconds.

## How it works

- [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) finds 21 points on your hand in each video frame.
- `game.js` works out which fingers are up by comparing how far each fingertip and its middle joint are from the wrist. This works for left, right and tilted hands.
- The computer picks its move before your hand is read, and your move is the one seen most often in the half second after "Shoot!".
- Everything runs in your browser. Your video is never uploaded.

## Run it on your computer

Web version, no build step:

```
npx serve
```

Rule tests:

```
npm test
```

Original desktop version, with Python 3.9 to 3.12:

```
pip install -r desktop/requirements.txt
python desktop/game.py
```

## Built with

JavaScript, HTML, CSS, MediaPipe and Vercel. The desktop version uses Python, OpenCV and pygame.
