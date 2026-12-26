// The shoes of the player: a recording with eight steps, one after another. All of them last the same.
const STEPS = 8;
const STEP_SECONDS = 0.38;

// "getRecording" returns nothing until the file is ready.
export function createFootsteps(context, output, getRecording) {
  let next = 0;

  return function playStep(isRunning) {
    const recording = getRecording();
    if (!recording) return;
    const step = context.createBufferSource();
    step.buffer = recording;
    // A runner steps faster and harder. The small change makes each step different from the last time.
    step.playbackRate.value = (isRunning ? 1.12 : 1) * (0.96 + Math.random() * 0.08);
    const loudness = context.createGain();
    loudness.gain.value = (isRunning ? 0.88 : 0.7) * (0.9 + Math.random() * 0.2);
    step.connect(loudness).connect(output);
    // In order, so the left foot always comes after the right one.
    step.start(0, next * STEP_SECONDS, STEP_SECONDS);
    next = (next + 1) % STEPS;
  };
}
