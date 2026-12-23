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
    "سلام! من لوپی هستم. توی این درس خیلی کوتاه یاد می‌گیری چطور مؤدبانه یا دوستانه خودت رو معرفی کنی.",
    "هر وقت ویدیو رو دیدی یا دکمهٔ شبیه‌سازی ۸۰٪ رو زدی، تمرین‌های داخل همین چت باز می‌شن.",
  ],
  exercises: [
    {
      id: "l01-choice",
      kind: "choice",
      lupiIntroFa: "تمرین اول: حواست به لحن رسمی و غیررسمی باشه.",
      promptFa:
        "برای پرسیدن اسم یک فرد غریبه در محیط رسمی، کدام عبارت درست است؟",
      options: [
        { id: "du", text: "Wie heißt du?" },
        { id: "sie", text: "Wie heißen Sie?" },
      ],
      correctOptionId: "sie",
      correctFeedbackFa:
        "دقیقاً! در حالت رسمی از «Sie» و صرف «heißen» استفاده می‌کنیم.",
      wrongFeedbackFa:
        "«Wie heißt du?» دوستانه است. برای مخاطب رسمی از «Wie heißen Sie?» استفاده کن.",
    },
    {
      id: "l01-context",
      kind: "context-response",
      lupiIntroFa: "تمرین دوم: حالا از نوار پایین پیام بده یا ویس تستی بفرست.",
      promptFa:
        "خودت را در پاسخ به بهنام معرفی کن (مثلاً: Hallo, ich heiße ...).",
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
      correctFeedbackFa: "آفرین! پاسخ طبیعی و درستی فرستادی.",
      wrongFeedbackFa:
        "کافی است با «Ich heiße ...» یا «Ich bin ...» خودت را معرفی کنی.",
    },
  ],
  closingSummaryFa: "درس ۰۱ تمام شد! پایهٔ سلام و معرفی را عالی پیش بردی.",
};

const LESSON_12: LofiLesson = {
  number: 12,
  titleFa: "جایگاه دوم فعل",
  subtitleDe: "Verbposition (V2)",
  durationSec: 360,
  status: "open",
  isFullSample: true,
  lupiWelcome: [
    "خوش اومدی به درس ۱۲! راز جمله‌های خبری آلمانی فقط یک قانونه: فعل صرف‌شده همیشه جایگاه دوم می‌مونه.",
  ],
  exercises: [
    {
      id: "l12-choice",
      kind: "choice",
      lupiIntroFa: "اول یک تشخیص سریع بزنیم:",
      promptFa: "در جملهٔ «Heute ich lerne Deutsch» مشکل کجاست؟",
      options: [
        { id: "verb-pos", text: "فعل «lerne» در جایگاه سوم قرار گرفته است." },
        { id: "capital", text: "کلمهٔ «Deutsch» نباید با حرف بزرگ شروع شود." },
        { id: "no-issue", text: "هیچ مشکلی ندارد." },
      ],
      correctOptionId: "verb-pos",
      correctFeedbackFa:
        "درسته! وقتی «Heute» اول جمله می‌آید، «lerne» باید جایگاه دوم باشد: Heute lerne ich Deutsch.",
      wrongFeedbackFa:
        "نکتهٔ اصلی اینجاست که در جملهٔ خبری آلمانی، فعل صرف‌شده باید در جایگاه دوم بنشیند.",
    },
    {
      id: "l12-order",
      kind: "grammar-order",
      lupiIntroFa:
        "حالا با این ۴ کلمه یک جملهٔ درست بساز (دو ترتیب مختلف قبوله):",
      promptFa: "جملهٔ «من امروز آلمانی یاد می‌گیرم» را مرتب کن.",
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
      correctFeedbackFa: "عالی! هر دو ترتیبِ جایگاه دوم فعل کاملاً درست هستند.",
      wrongFeedbackFa:
        "دقت کن فعل «lerne» حتماً دومین چیپ باشد: «Ich lerne heute Deutsch» یا «Heute lerne ich Deutsch».",
    },
  ],
  closingSummaryFa: "درس ۱۲ کامل شد! قاعدهٔ V2 را خوب تثبیت کردی.",
};

const LESSON_25: LofiLesson = {
  number: 25,
  titleFa: "افعال جداشدنی",
  subtitleDe: "Trennbare Verben",
  durationSec: 360,
  status: "open",
  isFullSample: true,
  lupiWelcome: [
    "توی درس ۲۵ با افعال جداشدنی آلمانی کار می‌کنیم؛ یعنی پیشوند فعل آخر جمله می‌نشیند.",
    "سه تمرین کوتاه داری: تطبیق واژه، پر کردن دو جای خالی و یک پاسخ کوتاه در مکالمه.",
  ],
  exercises: [
    {
      id: "l25-vocab",
      kind: "vocabulary-match",
      lupiIntroFa: "تمرین اول: هر فعل جداشدنی را به معنی فارسی‌اش وصل کن.",
      promptFa: "ابتدا یک واژهٔ آلمانی و سپس معادل فارسی آن را لمس کن.",
      pairs: [
        { id: "p-aufstehen", de: "aufstehen", fa: "بیدار شدن" },
        { id: "p-einkaufen", de: "einkaufen", fa: "خرید کردن" },
        { id: "p-anrufen", de: "anrufen", fa: "تلفن زدن" },
      ],
      correctFeedbackFa: "عالی! معنی هر سه فعل جداشدنی را درست جفت کردی.",
      wrongFeedbackFa:
        "بعضی جفت‌ها اشتباه است. یک‌بار دیگر بررسی کن: aufstehen = بیدار شدن، einkaufen = خرید کردن، anrufen = تلفن زدن.",
    },
    {
      id: "l25-fill",
      kind: "fill-blank",
      lupiIntroFa:
        "تمرین دوم: جای خالی اول را با چیپ و دومی را با تایپ کوتاه کامل کن.",
      promptFa: "جملهٔ «من ساعت ۷ بیدار می‌شوم» را کامل کن.",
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
          label: "پیشوند آخر جمله",
          mode: "text",
          correctValue: "auf",
        },
      ],
      correctFeedbackFa:
        "آفرین! «stehe» در جایگاه دوم و پیشوند «auf» در پایان جمله آمد.",
      wrongFeedbackFa:
        "برای «ich» صرف فعل «stehe» است و پیشوند فعل «aufstehen» در آخر جمله می‌شود «auf».",
    },
    {
      id: "l25-context",
      kind: "context-response",
      lupiIntroFa: "تمرین سوم: حالا از نوار پایین به سؤال دوستمون جواب بده.",
      promptFa: "بگو ساعت ۷ بیدار می‌شوی (با فعل جداشدنی در پاسخ).",
      dialogue: [{ speaker: "Lina", text: "Wann stehst du morgens auf?" }],
      placeholderDe: "Ich stehe um 7 Uhr auf.",
      acceptedKeywords: ["stehe", "auf"],
      sampleAnswerDe: "Ich stehe um 7 Uhr auf.",
      correctFeedbackFa:
        "خیلی خوب! پیشوند «auf» را درست در انتهای جمله گذاشتی.",
      wrongFeedbackFa:
        "سعی کن هم «stehe» و هم پیشوند «auf» در انتهای جمله‌ات باشد.",
    },
  ],
  closingSummaryFa: "درس ۲۵ کامل شد! الگوی افعال جداشدنی را کاملاً تمرین کردی.",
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
