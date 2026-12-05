import { get } from "svelte/store";
import { musicPlayer, recordings } from "../../data/recordings";

// Load with the piano scene so decoding can start before the first tap.
// The bank holds seven seconds per minor third from A0. See piano-credits.txt.
const sampleSeconds = 7;
const samples = fetch("/music/piano.mp3")
  .then((response) => response.arrayBuffer())
  .then((bytes) => new OfflineAudioContext(1, 1, 32000).decodeAudioData(bytes));

export function createPianoVoice() {
  const context = new AudioContext({ latencyHint: "interactive" });
  const output = context.createGain();
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 5;
  limiter.ratio.value = 10;
  output.connect(limiter).connect(context.destination);

  const player = get(musicPlayer)?.audio;
  function followVolume() {
    // Remove the per-song loudness correction to keep the keys at one volume.
    const track = get(musicPlayer)?.track ?? 0;
    const level = player?.muted ? 0 : (player?.volume ?? 0.25) / recordings[track].gain;
    output.gain.setTargetAtTime(level, context.currentTime, 0.012);
  }
  output.gain.value = 0;
  followVolume();
  player?.addEventListener("volumechange", followVolume);

  async function strike(midi: number, velocity: number) {
    const buffer = await samples;
    if (context.state === "closed") return;
    const index = Math.round((midi - 21) / 3);
    const root = 21 + index * 3;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** ((midi - root) / 12);

    // Softer hammer strikes have less high-frequency energy.
    const tone = context.createBiquadFilter();
    const pitch = 440 * 2 ** ((midi - 69) / 12);
    tone.frequency.value = Math.min(19000, 2 * pitch + 900 + 12000 * velocity ** 2);
    tone.Q.value = -3;
    const gain = context.createGain();
    gain.gain.value = velocity * 1.25;
    const pan = context.createStereoPanner();
    pan.pan.value = (midi - 64) * 0.007;
    source.connect(tone).connect(gain).connect(pan).connect(output);
    source.onended = () => pan.disconnect();
    const start = context.currentTime;
    source.start(start, index * sampleSeconds, sampleSeconds - 0.05);

    return () => {
      // The highest strings on a grand have no dampers.
      if (midi >= 89) return;
      const lift = Math.max(context.currentTime, start + 0.08);
      const decay = 0.06 + (89 - midi) * 0.0012;
      gain.gain.setTargetAtTime(0, lift, decay);
      source.stop(lift + 7 * decay);
    };
  }

  // Queue the damper behind the strike even if a tap ends during decoding.
  const held = new Map<number, ReturnType<typeof strike>>();
  function release(midi: number) {
    void held.get(midi)?.then((damp) => damp?.());
    held.delete(midi);
  }

  return {
    press(midi: number, velocity: number) {
      if (context.state !== "running") void context.resume();
      release(midi);
      held.set(midi, strike(midi, velocity));
    },
    release,
    dispose() {
      player?.removeEventListener("volumechange", followVolume);
      held.clear();
      void context.close();
    },
  };
}
