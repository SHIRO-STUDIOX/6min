export type LofiLessonStatus = "active" | "open" | "locked" | "coming-soon";

export type LofiExerciseKind =
  | "choice"
  | "vocabulary-match"
  | "grammar-order"
  | "fill-blank"
  | "context-response";

export interface LofiOption {
  id: string;
  text: string;
}

export interface LofiMatchPair {
  id: string;
  de: string;
  fa: string;
}

export interface LofiFillSlot {
  id: string;
  label: string;
  mode: "choice" | "text";
  options?: LofiOption[];
  correctValue: string;
}

export interface LofiDialogueTurn {
  speaker: string;
  text: string;
}

export interface LofiBaseExercise {
  id: string;
  kind: LofiExerciseKind;
  lupiIntroFa: string;
  promptFa: string;
  promptDe?: string;
  correctFeedbackFa: string;
  wrongFeedbackFa: string;
}

export interface LofiChoiceExercise extends LofiBaseExercise {
  kind: "choice";
  options: LofiOption[];
  correctOptionId: string;
}

export interface LofiVocabularyMatchExercise extends LofiBaseExercise {
  kind: "vocabulary-match";
  pairs: LofiMatchPair[];
}

export interface LofiGrammarOrderExercise extends LofiBaseExercise {
  kind: "grammar-order";
  tokens: LofiOption[];
  acceptedOrders: string[][];
}

export interface LofiFillBlankExercise extends LofiBaseExercise {
  kind: "fill-blank";
  templateDe: string;
  slots: LofiFillSlot[];
}

export interface LofiContextResponseExercise extends LofiBaseExercise {
  kind: "context-response";
  dialogue: LofiDialogueTurn[];
  placeholderDe: string;
  acceptedKeywords: string[];
  sampleAnswerDe: string;
}

export type LofiExercise =
  | LofiChoiceExercise
  | LofiVocabularyMatchExercise
  | LofiGrammarOrderExercise
  | LofiFillBlankExercise
  | LofiContextResponseExercise;

export interface LofiLesson {
  number: number;
  titleFa: string;
  subtitleDe: string;
  durationSec: number;
  status: LofiLessonStatus;
  lupiWelcome: string[];
  exercises: LofiExercise[];
  closingSummaryFa: string;
  isFullSample: boolean;
}

export interface LofiUserMessage {
  id: string;
  role: "user";
  kind: "text" | "voice" | "answer";
  text: string;
  ltrText?: string;
  durationSec?: number;
  isCorrect?: boolean;
}

export interface LofiLupiMessage {
  id: string;
  role: "lupi";
  text: string;
  ltrText?: string;
  tone?: "neutral" | "success" | "error";
}

export type LofiChatBubble = LofiUserMessage | LofiLupiMessage;

export interface LofiLessonState {
  videoProgress: number;
  isPlaying: boolean;
  videoCompleted: boolean;
  stepIndex: number;
  completedExerciseIds: string[];
  failedAttemptCount: Record<string, number>;
  bubblesByStep: Record<string, LofiChatBubble[]>;
  freeMessages: LofiChatBubble[];
  lessonFinished: boolean;
}

export function padLessonNumber(num: number): string {
  return String(num).padStart(2, "0");
}

export function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const min = Math.floor(safe / 60);
  const sec = safe % 60;

  return `${min}:${String(sec).padStart(2, "0")}`;
}

export function createInitialLessonState(
  lessonNumber: number,
): LofiLessonState {
  return {
    videoProgress: lessonNumber === 1 ? 18 : 0,
    isPlaying: false,
    videoCompleted: false,
    stepIndex: 0,
    completedExerciseIds: [],
    failedAttemptCount: {},
    bubblesByStep: {},
    freeMessages: [],
    lessonFinished: false,
  };
}

export function normalizeGermanText(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[.!?,;:]+$/g, "")
    .replace(/\s+/g, " ");
}

const LIGHTWEIGHT_TOPICS: Array<{
  fa: string;
  de: string;
  choicePrompt: string;
  correct: string;
  wrong: string;
}> = [
  {
    fa: "اعداد ۱ تا ۲۰",
    de: "Zahlen 1–20",
    choicePrompt: "کدام عدد به معنای «پنج» است؟",
    correct: "fünf",
    wrong: "vier",
  },
  {
    fa: "روزهای هفته",
    de: "Wochentage",
    choicePrompt: "«دوشنبه» به آلمانی کدام است؟",
    correct: "Montag",
    wrong: "Sonntag",
  },
  {
    fa: "ساعت و زمان",
    de: "Uhrzeit",
    choicePrompt: "برای پرسیدن ساعت چه می‌گوییم؟",
    correct: "Wie spät ist es?",
    wrong: "Wo wohnst du?",
  },
  {
    fa: "اهل کجا هستی؟",
    de: "Herkunft",
    choicePrompt: "پاسخ درست به «Woher kommst du?» کدام است؟",
    correct: "Ich komme aus Iran.",
    wrong: "Ich bin müde.",
  },
  {
    fa: "شغل و کار",
    de: "Beruf",
    choicePrompt: "«من مهندس هستم» کدام جمله است؟",
    correct: "Ich bin Ingenieur.",
    wrong: "Ich habe Ingenieur.",
  },
  {
    fa: "اعضای خانواده",
    de: "Familie",
    choicePrompt: "معنی «die Schwester» چیست؟",
    correct: "خواهر",
    wrong: "برادر",
  },
  {
    fa: "حرف تعریف der/die/das",
    de: "Artikel",
    choicePrompt: "حرف تعریف «Buch» کدام است؟",
    correct: "das Buch",
    wrong: "die Buch",
  },
  {
    fa: "سفارش در کافه",
    de: "Im Café",
    choicePrompt: "مؤدبانه‌ترین جمله برای سفارش قهوه چیست؟",
    correct: "Einen Kaffee, bitte.",
    wrong: "Gib mir Kaffee.",
  },
  {
    fa: "خرید و قیمت",
    de: "Einkaufen",
    choicePrompt: "برای پرسیدن قیمت چه می‌گوییم؟",
    correct: "Was kostet das?",
    wrong: "Wie alt ist das?",
  },
  {
    fa: "فعل‌های کمکی",
    de: "Modalverben",
    choicePrompt: "در جمله «Ich ___ Deutsch lernen» کدام گزینه درست است؟",
    correct: "möchte",
    wrong: "möchtest",
  },
  {
    fa: "برنامهٔ روزانه",
    de: "Tagesablauf",
    choicePrompt: "برای گفتن «صبح‌ها» از کدام واژه استفاده می‌کنیم؟",
    correct: "morgens",
    wrong: "gestern",
  },
  {
    fa: "آدرس و مسیر",
    de: "Wegbeschreibung",
    choicePrompt: "معنی «links» چیست؟",
    correct: "سمت چپ",
    wrong: "مستقیم",
  },
  {
    fa: "آب‌وهوا",
    de: "Wetter",
    choicePrompt: "«باران می‌بارد» به آلمانی کدام است؟",
    correct: "Es regnet.",
    wrong: "Es heißt.",
  },
  {
    fa: "حالت و سلامتی",
    de: "Gesundheit",
    choicePrompt: "پاسخ رایج به «Wie geht es dir?» چیست؟",
    correct: "Mir geht es gut.",
    wrong: "Ich heiße gut.",
  },
  {
    fa: "قرار ملاقات",
    de: "Termine",
    choicePrompt: "«فردا وقت داری؟» کدام گزینه است؟",
    correct: "Hast du morgen Zeit?",
    wrong: "Bist du morgen Zeit?",
  },
  {
    fa: "خانه و اتاق‌ها",
    de: "Wohnen",
    choicePrompt: "«آشپزخانه» به آلمانی چیست؟",
    correct: "die Küche",
    wrong: "der Keller",
  },
  {
    fa: "غذا و خوراکی",
    de: "Essen & Trinken",
    choicePrompt: "برای «من گرسنه‌ام» کدام درست است؟",
    correct: "Ich habe Hunger.",
    wrong: "Ich bin Hunger.",
  },
  {
    fa: "لباس و رنگ‌ها",
    de: "Kleidung & Farben",
    choicePrompt: "معنی «blau» چیست؟",
    correct: "آبی",
    wrong: "زرد",
  },
  {
    fa: "حمل‌ونقل",
    de: "Verkehrsmittel",
    choicePrompt: "«با قطار» در آلمانی کدام است؟",
    correct: "mit dem Zug",
    wrong: "bei dem Zug",
  },
  {
    fa: "سرگرمی و ورزش",
    de: "Hobbys",
    choicePrompt: "«من فوتبال دوست دارم» کدام گزینه است؟",
    correct: "Ich spiele gern Fußball.",
    wrong: "Ich habe gern Fußball.",
  },
  {
    fa: "فعل haben و sein",
    de: "haben & sein",
    choicePrompt: "جای خالی «Wir ___ Zeit.» با کدام فعل پر می‌شود؟",
    correct: "haben",
    wrong: "sind",
  },
  {
    fa: "منفی‌کردن با nicht/kein",
    de: "Negation",
    choicePrompt: "«من کتاب ندارم» کدام جمله است؟",
    correct: "Ich habe kein Buch.",
    wrong: "Ich habe nicht Buch.",
  },
  {
    fa: "سفر و هتل",
    de: "Reisen",
    choicePrompt: "برای رزرو اتاق چه می‌گوییم؟",
    correct: "Ich möchte ein Zimmer buchen.",
    wrong: "Ich gehe ein Zimmer.",
  },
  {
    fa: "تلفن و ایمیل",
    de: "Kontakt",
    choicePrompt: "در پایان ایمیل رسمی چه می‌نویسیم؟",
    correct: "Mit freundlichen Grüßen",
    wrong: "Tschüss!",
  },
  {
    fa: "تعطیلات آخر هفته",
    de: "Wochenende",
    choicePrompt: "معنی «das Wochenende» چیست؟",
    correct: "آخر هفته",
    wrong: "وسط هفته",
  },
  {
    fa: "مقایسهٔ ساده",
    de: "Komparativ",
    choicePrompt: "صورت تفضیلی «schnell» چیست؟",
    correct: "schneller",
    wrong: "schnellst",
  },
  {
    fa: "مرور پایانی بخش اول",
    de: "Wiederholung A1",
    choicePrompt: "«می‌شود کمکم کنید؟» کدام است؟",
    correct: "Können Sie mir helfen?",
    wrong: "Kommen Sie mir helfen?",
  },
];

const LESSON_01: LofiLesson = {
  number: 1,
  titleFa: "سلام و معرفی",
  subtitleDe: "Begrüßung & Vorstellung",
  durationSec: 360,
  status: "active",
  isFullSample: true,
  lupiWelcome: [
    "اینجا یاد می‌گیری تو آلمانی چطور شیک یا رفاقتی خودت رو معرفی کنی ✨",
  ],
  exercises: [
    {
      id: "l01-choice",
      kind: "choice",
      lupiIntroFa: "یه تست سریع! 😎 به یه غریبه تو محیط رسمی چی می‌گی؟",
      promptFa: "کدوم عبارت برای پرسیدن اسم در حالت رسمیه؟",
      options: [
        { id: "du", text: "Wie heißt du?" },
        { id: "sie", text: "Wie heißen Sie?" },
      ],
      correctOptionId: "sie",
      correctFeedbackFa: "ایول، دقیق زدی! 🎯 با «Sie» همیشه محترمانه و شیکه.",
      wrongFeedbackFa:
        "اوه نزدیک بود! 😅 «du» برای رفیق‌هاست؛ حالت رسمی «Wie heißen Sie?» می‌شه.",
    },
    {
      id: "l01-context",
      kind: "context-response",
      lupiIntroFa: "حالا نوبت توئه! بهنام منتظر جوابه 👇",
      promptFa: "یه سلام کوتاه بده و اسمت رو بگو (مثلاً: Hallo, ich heiße ...).",
      dialogue: [
        { speaker: "Behnam", text: "Hallo, ich heiße Behnam. Und du?" },
      ],
      placeholderDe: "Hallo, ich heiße ...",
      acceptedKeywords: [
        "ich heiße",
        "ich heisse",
        "ich bin",
        "mein name",
        "hallo",
      ],
      sampleAnswerDe: "Hallo, ich heiße Sara!",
      correctFeedbackFa: "دمت گرم! خیلی طبیعی جواب دادی 🙌",
      wrongFeedbackFa:
        "فقط کافیه با «Ich heiße ...» یا «Ich bin ...» خودت رو معرفی کنی 😉",
    },
  ],
  closingSummaryFa: "هورااا! 🎉 درس ۰۱ رفت تو جیب! بزن بریم بعدی؟",
};

const LESSON_12: LofiLesson = {
  number: 12,
  titleFa: "جایگاه دوم فعل",
  subtitleDe: "Verbposition (V2)",
  durationSec: 360,
  status: "open",
  isFullSample: true,
  lupiWelcome: [
    "خوش اومدی به درس ۱۲! 🧠 راز آلمانی اینه: فعل همیشه صندلی دوم می‌شینه!",
  ],
  exercises: [
    {
      id: "l12-choice",
      kind: "choice",
      lupiIntroFa: "یه نگاه سریع بنداز 👀",
      promptFa: "تو جملهٔ «Heute ich lerne Deutsch» چی جابه‌جا شده؟",
      options: [
        { id: "verb-pos", text: "فعل «lerne» رفته جایگاه سوم." },
        { id: "capital", text: "«Deutsch» نباید با حرف بزرگ باشه." },
        { id: "no-issue", text: "هیچ مشکلی نداره." },
      ],
      correctOptionId: "verb-pos",
      correctFeedbackFa:
        "آفرین! وقتی «Heute» اول میاد، «lerne» میاد دوم: Heute lerne ich Deutsch. ⚡",
      wrongFeedbackFa:
        "حواست به فعل باشه! تو جملهٔ خبری آلمانی، جایگاه دوم مال فعله 😉",
    },
    {
      id: "l12-order",
      kind: "grammar-order",
      lupiIntroFa: "حالا با این ۴ تا کلمه پازل بساز 🧩 (دو جواب قبوله!)",
      promptFa: "«من امروز آلمانی یاد می‌گیرم» رو بچین.",
      promptDe: "Heute lerne ich Deutsch / Ich lerne heute Deutsch",
      tokens: [
        { id: "ich", text: "Ich" },
        { id: "lerne", text: "lerne" },
        { id: "heute", text: "heute" },
        { id: "deutsch", text: "Deutsch" },
      ],
      acceptedOrders: [
        ["ich", "lerne", "heute", "deutsch"],
        ["heute", "lerne", "ich", "deutsch"],
      ],
      correctFeedbackFa: "بی‌نقص! هر دو ترتیبِ جایگاه دوم فعل عالین 🔥",
      wrongFeedbackFa:
        "بذار «lerne» حتماً دومین چیپ باشه — الان تقریباً حله! 💪",
    },
  ],
  closingSummaryFa: "دمت گرم! درس ۱۲ رو قشنگ قورت دادی 🎉",
};

const LESSON_25: LofiLesson = {
  number: 25,
  titleFa: "افعال جداشدنی",
  subtitleDe: "Trennbare Verben",
  durationSec: 360,
  status: "open",
  isFullSample: true,
  lupiWelcome: [
    "تو درس ۲۵ فعل‌ها دو تیکه می‌شن! ✂️ پیشوند می‌پره ته جمله!",
  ],
  exercises: [
    {
      id: "l25-vocab",
      kind: "vocabulary-match",
      lupiIntroFa: "اول این سه تا رفیق جداشدنی رو جفت کن 🔗",
      promptFa: "یه کلمه آلمانی، بعد معنی فارسیش!",
      pairs: [
        { id: "p-aufstehen", de: "aufstehen", fa: "بیدار شدن" },
        { id: "p-einkaufen", de: "einkaufen", fa: "خرید کردن" },
        { id: "p-anrufen", de: "anrufen", fa: "تلفن زدن" },
      ],
      correctFeedbackFa: "ایول! هر سه تا رو تمیز جفت کردی 🌟",
      wrongFeedbackFa:
        "یه دور دیگه چک کن: aufstehen = بیدار شدن، einkaufen = خرید کردن، anrufen = تلفن زدن 😊",
    },
    {
      id: "l25-fill",
      kind: "fill-blank",
      lupiIntroFa: "اولی با چیپ، دومی با تایپ کوتاه ✍️",
      promptFa: "«من ساعت ۷ بیدار می‌شوم» رو کامل کن.",
      templateDe: "Ich {{s1}} um 7 Uhr {{s2}}.",
      slots: [
        {
          id: "s1",
          label: "فعل صرف‌شده",
          mode: "choice",
          options: [
            { id: "stehe", text: "stehe" },
            { id: "stehst", text: "stehst" },
          ],
          correctValue: "stehe",
        },
        {
          id: "s2",
          label: "پیشوند آخر",
          mode: "text",
          correctValue: "auf",
        },
      ],
      correctFeedbackFa: "عالییی! «stehe» دوم و «auf» آخر جمله نشست 🎯",
      wrongFeedbackFa: "برای «ich» می‌گیم «stehe» و ته جمله هم «auf» میاد 😉",
    },
    {
      id: "l25-context",
      kind: "context-response",
      lupiIntroFa: "و آخرین چالش! لینا منتظر جوابه 👇",
      promptFa: "بگو ساعت ۷ بیدار می‌شی (با فعل جداشدنی!).",
      dialogue: [{ speaker: "Lina", text: "Wann stehst du morgens auf?" }],
      placeholderDe: "Ich stehe um 7 Uhr auf.",
      acceptedKeywords: ["stehe", "auf"],
      sampleAnswerDe: "Ich stehe um 7 Uhr auf.",
      correctFeedbackFa: "عااالی! پیشوند «auf» رو دقیق گذاشتی آخر 🙌",
      wrongFeedbackFa: "فقط یادت نره هم «stehe» و هم «auf» تو جمله‌ت باشن ✨",
    },
  ],
  closingSummaryFa: "ترکوندی! 🚀 درس ۲۵ هم رفت تو کارنامه!",
};

export const LOFI_LESSONS: LofiLesson[] = Array.from(
  { length: 60 },
  (_, idx) => {
    const num = idx + 1;

    if (num === 1) return LESSON_01;
    if (num === 12) return LESSON_12;
    if (num === 25) return LESSON_25;

    if (num >= 31) {
      return {
        number: num,
        titleFa: `بخش دوم · درس ${padLessonNumber(num)}`,
        subtitleDe: `Phase 2 · Lektion ${padLessonNumber(num)}`,
        durationSec: 360,
        status: "coming-soon",
        isFullSample: false,
        lupiWelcome: [],
        exercises: [],
        closingSummaryFa: "",
      };
    }

    // Lessons 02..30 (excluding 12 and 25)
    const topicIdx = num < 12 ? num - 2 : num < 25 ? num - 3 : num - 4;
    const topic = LIGHTWEIGHT_TOPICS[topicIdx % LIGHTWEIGHT_TOPICS.length]!;
    const isLocked = num === 30;
    const swapped = num % 2 === 0;
    const options = swapped
      ? [
          { id: "wrong", text: topic.wrong },
          { id: "correct", text: topic.correct },
        ]
      : [
          { id: "correct", text: topic.correct },
          { id: "wrong", text: topic.wrong },
        ];

    return {
      number: num,
      titleFa: topic.fa,
      subtitleDe: topic.de,
      durationSec: 360,
      status: isLocked ? "locked" : "open",
      isFullSample: false,
      lupiWelcome: [
        `این پیش‌نمایش سبک درس ${padLessonNumber(num)} (${topic.fa}) است.`,
      ],
      exercises: [
        {
          id: `l${padLessonNumber(num)}-choice`,
          kind: "choice",
          lupiIntroFa: "یک تمرین نمونه برای تست جریان چت:",
          promptFa: topic.choicePrompt,
          options,
          correctOptionId: "correct",
          correctFeedbackFa: `درست بود! پاسخ صحیح «${topic.correct}» است.`,
          wrongFeedbackFa: `این‌بار درست نبود. گزینهٔ صحیح «${topic.correct}» است.`,
        },
      ],
      closingSummaryFa: `تمرین نمونهٔ درس ${padLessonNumber(num)} تکمیل شد.`,
    };
  },
);

export const QUICK_JUMP_LESSONS = [1, 12, 25, 30, 31, 60] as const;

export const LOFI_DAILY_GOALS = [
  { id: "5m", label: "۵ دقیقه ⚡" },
  { id: "10m", label: "۱۰ دقیقه 🔥" },
  { id: "chill", label: "هرچی شد 😎" },
] as const;

export function pickPlayfulLoopyReply(userName?: string, seed = 0): string {
  const who = userName?.trim() ? ` ${userName.trim()}` : " رفیق";
  const pool = [
    `گرفتمش${who}! 💌 لوپی همیشه گوش به زنگه!`,
    `هه هه باحال بود${who}! 😄 بزن یه تمرین بترکونیم؟`,
    `دمت گرم${who}! ✨ آماده‌ای ادامه بدیم؟`,
  ];

  return pool[Math.abs(seed) % pool.length]!;
}
