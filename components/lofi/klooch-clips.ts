export type KloochState =
  | "welcome"
  | "idle"
  | "asking"
  | "waiting"
  | "thinking"
  | "listening"
  | "talking"
  | "correct"
  | "incorrect"
  | "encouraging"
  | "celebrating"
  | "sleeping"
  | "wake-up"
  | "look-down"
  | "lets-go";

export type KloochClip = {
  id: KloochState;
  label: string;
  durationSec: number;
  loop: boolean;
  alpha: string;
  white: string;
  /** Default state to transition into when a one-shot clip finishes. */
  next?: KloochState;
  /** Likely upcoming states to softly preload without fetching all 15 clips at once. */
  preload?: KloochState[];
};

/**
 * Production 15-clip Klooch mascot manifest.
 * Uses upgraded 02-Remakes assets for: thinking (05), correct (08), incorrect (09), encouraging (10).
 */
export const KLOOCH_CLIPS: Record<KloochState, KloochClip> = {
  welcome: {
    id: "welcome",
    label: "خوشامدگویی",
    durationSec: 5,
    loop: false,
    alpha: "/mascot/klooch/alpha/01-welcome.webm",
    white: "/mascot/klooch/white/01-welcome.mp4",
    next: "talking",
    preload: ["talking", "idle", "lets-go"],
  },
  idle: {
    id: "idle",
    label: "استراحت",
    durationSec: 3,
    loop: true,
    alpha: "/mascot/klooch/alpha/02-idle.webm",
    white: "/mascot/klooch/white/02-idle.mp4",
    preload: ["lets-go", "asking"],
  },
  asking: {
    id: "asking",
    label: "پرسش",
    durationSec: 3,
    loop: false,
    alpha: "/mascot/klooch/alpha/03-asking.webm",
    white: "/mascot/klooch/white/03-asking.mp4",
    next: "waiting",
    preload: ["waiting", "listening", "thinking"],
  },
  waiting: {
    id: "waiting",
    label: "انتظار",
    durationSec: 3,
    loop: true,
    alpha: "/mascot/klooch/alpha/04-waiting.webm",
    white: "/mascot/klooch/white/04-waiting.mp4",
    preload: ["thinking", "celebrating"],
  },
  thinking: {
    id: "thinking",
    label: "فکر کردن",
    durationSec: 3,
    loop: true,
    alpha: "/mascot/klooch/alpha/05-thinking.webm",
    white: "/mascot/klooch/white/05-thinking.mp4",
    preload: ["correct", "incorrect"],
  },
  listening: {
    id: "listening",
    label: "گوش دادن",
    durationSec: 3,
    loop: true,
    alpha: "/mascot/klooch/alpha/06-listening.webm",
    white: "/mascot/klooch/white/06-listening.mp4",
    preload: ["thinking"],
  },
  talking: {
    id: "talking",
    label: "صحبت کردن",
    durationSec: 2,
    loop: true,
    alpha: "/mascot/klooch/alpha/07-talking.webm",
    white: "/mascot/klooch/white/07-talking.mp4",
    preload: ["lets-go", "idle"],
  },
  correct: {
    id: "correct",
    label: "پاسخ درست",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/08-correct.webm",
    white: "/mascot/klooch/white/08-correct.mp4",
    next: "idle",
    preload: ["asking", "celebrating"],
  },
  incorrect: {
    id: "incorrect",
    label: "پاسخ اشتباه",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/09-incorrect.webm",
    white: "/mascot/klooch/white/09-incorrect.mp4",
    next: "encouraging",
    preload: ["encouraging"],
  },
  encouraging: {
    id: "encouraging",
    label: "دلگرمی",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/10-encouraging.webm",
    white: "/mascot/klooch/white/10-encouraging.mp4",
    next: "waiting",
    preload: ["waiting", "thinking"],
  },
  celebrating: {
    id: "celebrating",
    label: "جشن",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/11-celebrating.webm",
    white: "/mascot/klooch/white/11-celebrating.mp4",
    next: "idle",
    preload: ["idle", "asking"],
  },
  sleeping: {
    id: "sleeping",
    label: "خواب",
    durationSec: 2,
    loop: true,
    alpha: "/mascot/klooch/alpha/12-sleeping.webm",
    white: "/mascot/klooch/white/12-sleeping.mp4",
    preload: ["wake-up"],
  },
  "wake-up": {
    id: "wake-up",
    label: "بیدار شدن",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/13-wake-up.webm",
    white: "/mascot/klooch/white/13-wake-up.mp4",
    next: "idle",
    preload: ["idle"],
  },
  "look-down": {
    id: "look-down",
    label: "نگاه به پایین",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/14-look-down.webm",
    white: "/mascot/klooch/white/14-look-down.mp4",
    next: "waiting",
    preload: ["waiting"],
  },
  "lets-go": {
    id: "lets-go",
    label: "شروع درس",
    durationSec: 2,
    loop: false,
    alpha: "/mascot/klooch/alpha/15-lets-go.webm",
    white: "/mascot/klooch/white/15-lets-go.mp4",
    next: "look-down",
    preload: ["look-down", "waiting"],
  },
};
