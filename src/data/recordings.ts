import { writable } from "svelte/store";

// Both About and the persistent player follow this one media clock.
export const musicPlayer = writable<{
  audio: HTMLAudioElement;
  track: number;
  start: () => void;
  toggle: () => void;
  choose: (index: number) => void;
} | null>(null);

export const recordings = [
  {
    en: "Baby Girl",
    zh: "Baby Girl",
    src: "/music/baby_girl.mp3",
    gain: 1,
  },
  {
    en: "Love Love Love",
    zh: "爱爱爱",
    src: "/music/aiaiai.mp3",
    gain: 0.631,
  },
  {
    en: "The Singer and the Model",
    zh: "歌手与模特儿",
    src: "/music/3.mp3",
    gain: 0.596,
  },
];
