import type { CountryId, CurriculumLang } from "../types";

export interface DialectProfile {
  countryId: CountryId;
  lang: CurriculumLang;
  /** BCP-47 locale for audio routing (e.g. ar-EG, ar-SA, en-US, en-GB, fr-FR) */
  speechLang: string;
  /** Short badge describing active voice dialect */
  dialectLabel: string;
  /** Instant warm greeting when "رن على المستر" picks up */
  callGreeting: string;
  /** Warm farewell spoken when student hangs up the call */
  callFarewell: string;
  /** Greeting spoken right after onboarding */
  welcomeMessage: (studentName: string, curriculumLabel: string, grade: string) => string;
  /** Audio status summary triggered from top bar */
  statusSummary: (args: {
    studentName: string;
    countryName: string;
    grade: string;
    rank: string;
    xp: number;
    coins: number;
    hearts: number;
    completedCount: number;
    certCount: number;
  }) => string;
  /** Teacher lifeline hint in Millionaire */
  millionaireHint: (correctOption: string) => string;
  /** Celebratory voice message on winning Millionaire */
  millionaireWin: string;
  /** Sample voice preview in profile settings */
  voicePreview: (studentName: string) => string;
  /** Default fallback reply if teacher-call returns empty */
  callFallbackReply: string;
}

export function getDialectProfile(countryId: CountryId | string): DialectProfile {
  switch (countryId) {
    case "saudi":
    case "uae":
    case "kuwait": {
      const speechLang = countryId === "uae" ? "ar-AE" : countryId === "kuwait" ? "ar-KW" : "ar-SA";
      return {
        countryId,
        lang: "ar",
        speechLang,
        dialectLabel: "لهجة سعودية / خليجية ودودة",
        callGreeting:
          "هلا والله يا بطل، حياك الله! معاك الأستاذ، علّمني وش اللي واقف معاك في المنهج وأنا معاك خطوة بخطوة؟",
        callFarewell: "في أمان الله يا بطل! كفو والله وموفق دايماً!",
        welcomeMessage: (name, curr, grade) =>
          `هلا والله يا بطل يا ${name}، حياك الله في المُنقذ الدراسي الذكي! جهزنالك ${curr}، ${grade}. فالِك التفوق والدرجات العالية!`,
        statusSummary: ({ studentName, countryName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `هلا والله يا بطل يا ${studentName}! إنت في ${countryName}، ${grade}. مستواك الحالي ${rank}، عندك ${xp} نقطة خبرة، و${coins} عملة ذهبية، و${hearts} قلوب، وخلّصت ${completedCount} درس، وعندك ${certCount} شهادة تفوق. كفو والله وكمّل بنفس الهمة!`,
        millionaireHint: (opt) => `اسمعني يا بطل، الإجابة الصح قريبة جداً من «${opt}». ركّز وتوكل على الله!`,
        millionaireWin: "كفو والله يا أسطورة! وصلت للمليون وأثبت إنك بطل!",
        voicePreview: (name) =>
          `هلا والله يا ${name}! معاك أستاذك في المُنقذ الدراسي الذكي، جاهزين اليوم نفهم كل درس بكل بساطة!`,
        callFallbackReply: "معاك يا بطل، علّمني أي جزئية تحتاج شرحها وأبشر بالشرح المبسط!",
      };
    }

    case "jordan":
    case "other_arab": {
      const speechLang = countryId === "jordan" ? "ar-JO" : "ar-EG";
      return {
        countryId,
        lang: "ar",
        speechLang,
        dialectLabel: countryId === "jordan" ? "لهجة أردنية / شامية ودودة" : "عربية بيضاء ودودة",
        callGreeting:
          "أهلاً وسهلاً يا بطل! معاك الأستاذ، خبرني شو الدرس اللي بدك نشرحه مع بعض اليوم؟",
        callFarewell: "بالتوفيق يا بطل، الله يعطيك العافية وبأمان الله!",
        welcomeMessage: (name, curr, grade) =>
          `أهلاً وسهلاً يا بطل يا ${name} في المُنقذ الدراسي الذكي! جهزنالك ${curr}، ${grade}. يلا نبدأ رحلة التفوق مع بعض!`,
        statusSummary: ({ studentName, countryName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `أهلاً يا بطل يا ${studentName}! إنت في ${countryName}، ${grade}. مستواك الحالي ${rank}، معاك ${xp} نقطة خبرة، و${coins} عملة ذهبية، و${hearts} قلوب، وأنهيت ${completedCount} درس، وعندك ${certCount} شهادة تفوق. ممتاز وكمّل بنفس الهمة!`,
        millionaireHint: (opt) => `ركز يا بطل، الإجابة الصحيحة قريبة من «${opt}». اختار بثقة!`,
        millionaireWin: "مبروك يا أسطورة! وصلت للمليون وأبدعت!",
        voicePreview: (name) =>
          `أهلاً وسهلاً يا ${name}! معاك أستاذك في المُنقذ الدراسي الذكي، جاهزين اليوم نتعلم ونفهم ببساطة.`,
        callFallbackReply: "معاك يا بطل، خبرني أي نقطة صعبة وبنبسّطها مع بعض خطوة بخطوة!",
      };
    }

    case "american":
      return {
        countryId: "american",
        lang: "en",
        speechLang: "en-US",
        dialectLabel: "American English (US)",
        callGreeting: "Hello champion! How can I help you with your lessons today?",
        callFarewell: "Goodbye champion, keep up the great work!",
        welcomeMessage: (name, curr, grade) =>
          `Welcome champion ${name}! Your ${curr} workspace for ${grade} is ready. Let's crush your study goals today!`,
        statusSummary: ({ studentName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `Hello champion ${studentName}! You are studying ${grade}. Your rank is ${rank} with ${xp} XP, ${coins} gold coins, ${hearts} hearts, ${completedCount} completed lessons, and ${certCount} certificates. Keep up the great work!`,
        millionaireHint: (opt) => `Listen closely, champion! The right answer is very close to "${opt}". Trust yourself!`,
        millionaireWin: "Congratulations champion! You won the million! Incredible job!",
        voicePreview: (name) =>
          `Hello ${name}! This is your tutor from Smart Study Savior, ready to help you master every lesson step by step.`,
        callFallbackReply: "I am right here with you, champion! Tell me which topic you want to review.",
      };

    case "british":
      return {
        countryId: "british",
        lang: "en",
        speechLang: "en-GB",
        dialectLabel: "British English (UK)",
        callGreeting: "Hello champion! How can I help you with your studies today?",
        callFarewell: "Goodbye champion, keep up the brilliant work!",
        welcomeMessage: (name, curr, grade) =>
          `Welcome champion ${name}! Your ${curr} lessons for ${grade} are all set. Brilliant progress awaits!`,
        statusSummary: ({ studentName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `Hello ${studentName}! You are studying ${grade}. Your rank is ${rank} with ${xp} XP, ${coins} coins, ${hearts} hearts, ${completedCount} lessons completed, and ${certCount} certificates. Keep up the brilliant work!`,
        millionaireHint: (opt) => `Pay close attention, champion — the correct answer is right around "${opt}". Well done so far!`,
        millionaireWin: "Absolutely brilliant, champion! You have won the million!",
        voicePreview: (name) =>
          `Hello ${name}! Your tutor is here to guide you through every topic clearly and calmly.`,
        callFallbackReply: "Right here with you, champion! Tell me which topic we should look at together.",
      };

    case "international":
      return {
        countryId: "international",
        lang: "en",
        speechLang: "en-US",
        dialectLabel: "International English (IB)",
        callGreeting: "Hello champion! How can I help you with your IB studies today?",
        callFarewell: "Goodbye champion, keep up the great work!",
        welcomeMessage: (name, curr, grade) =>
          `Welcome champion ${name}! Your ${curr} space for ${grade} is ready. Let's inquire and excel together!`,
        statusSummary: ({ studentName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `Hello ${studentName}! You are in ${grade}. Your rank is ${rank}, with ${xp} XP, ${coins} gold coins, ${hearts} hearts, ${completedCount} completed lessons, and ${certCount} certificates. Keep exploring!`,
        millionaireHint: (opt) => `Good thinking! The best choice is closely aligned with "${opt}". Go for it!`,
        millionaireWin: "Amazing achievement, champion! You reached the million!",
        voicePreview: (name) =>
          `Hello ${name}! I am your IB tutor, ready to help you understand any concept clearly.`,
        callFallbackReply: "I am here to help, champion! Which IB concept would you like to explore?",
      };

    case "french":
      return {
        countryId: "french",
        lang: "fr",
        speechLang: "fr-FR",
        dialectLabel: "Français naturel",
        callGreeting: "Allô champion ! C'est ton professeur. Comment puis-je t'aider aujourd'hui ?",
        callFarewell: "Au revoir champion, continue ton excellent travail !",
        welcomeMessage: (name, curr, grade) =>
          `Bienvenue champion ${name} ! Ton espace ${curr} pour ${grade} est prêt. On avance ensemble !`,
        statusSummary: ({ studentName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `Bonjour champion ${studentName} ! Tu es en ${grade}. Ton niveau est ${rank} avec ${xp} XP, ${coins} pièces d'or, ${hearts} cœurs, ${completedCount} leçons terminées et ${certCount} certificats. Continue comme ça !`,
        millionaireHint: (opt) => `Écoute bien champion ! La bonne réponse est très proche de « ${opt} ». Fais-toi confiance !`,
        millionaireWin: "Bravo champion ! Tu as gagné le million ! Travail extraordinaire !",
        voicePreview: (name) =>
          `Bonjour ${name} ! Je suis ton professeur, prêt à t'expliquer chaque leçon avec clarté.`,
        callFallbackReply: "Je suis là pour toi, champion ! Dis-moi quelle leçon tu veux réviser.",
      };

    case "egypt":
    default:
      return {
        countryId: "egypt",
        lang: "ar",
        speechLang: "ar-EG",
        dialectLabel: "لهجة مصرية دافئة",
        callGreeting: "ألو، أهلاً بيك يا بطل! معاك المستر، قولي عاوز تفهم إيه النهاردة؟",
        callFarewell: "سلام يا بطل، بالتوفيق!",
        welcomeMessage: (name, curr, grade) =>
          `أهلاً بيك يا بطل يا ${name} في المُنقذ الدراسي الذكي! جهزنالك ${curr}، ${grade}. يلا بينا نبدأ رحلة التفوق!`,
        statusSummary: ({ studentName, countryName, grade, rank, xp, coins, hearts, completedCount, certCount }) =>
          `أهلاً بيك يا بطل يا ${studentName}! إنت في ${countryName}، ${grade}. مستواك الحالي ${rank}، معاك ${xp} نقطة خبرة، و${coins} عملة ذهبية، و${hearts} قلوب، وخلّصت ${completedCount} درس، وعندك ${certCount} شهادة تفوق. عاش جداً وكمّل بنفس الحماس!`,
        millionaireHint: (opt) => `اسمعني يا بطل، الإجابة الصح قريبة جداً من «${opt}». ركّز واختار بثقة!`,
        millionaireWin: "مليون مبروك يا أسطورة! وصلت للمليون وأثبت إنك عبقري!",
        voicePreview: (name) =>
          `أهلاً بيك يا ${name}! معاك معلمك في المُنقذ الدراسي الذكي، جاهزين النهاردة نقفل الدرس ونفهم كل تفصيلة ببساطة.`,
        callFallbackReply: "معاك يا بطل، قولّي إيه الجزئية اللي واقفة معاك وهفهمهالك خطوة بخطوة!",
      };
  }
}
