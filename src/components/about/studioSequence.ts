export const handoffs = [
  [0.32, 0.87], // Signature dots resolve onto the globe.
  [1.24, 1.79], // Globe to EmoPus.
  [2.40, 2.92], // EmoPus to Glitter.
  [3.40, 3.91], // Glitter to AlignMate.
  [4.40, 4.92], // AlignMate to the training curves.
  [5.43, 5.92], // Training curves to the transport model.
  [6.45, 6.94], // Transport model to microphone.
] as const;

export const musicPhase = handoffs.length;

export function studioPoster(phase: number, city: string, zh: boolean) {
  const language = zh ? "zh" : "en";
  const frames = ["signature", city, "grasp", "glitter-" + language,
    "alignmate-" + language, "training-" + language, "transport", "vocal"];
  const crossing = handoffs.findIndex(([from, to]) => phase < (from + to) / 2);
  return frames[crossing < 0 ? musicPhase : crossing];
}
