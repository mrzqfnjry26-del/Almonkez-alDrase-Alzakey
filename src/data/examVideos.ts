/**
 * =========================================================================
 *  إعدادات فيديوهات "فيديو لا يخلو منه امتحان" لكل مادة دراسية
 * =========================================================================
 *  لإضافة رابط فيديو يوتيوب لأي مادة مستقبلاً:
 *  الصق رابط الفيديو بين علامتي التنصيص "" أمام اسم أو معرف المادة.
 *  يدعم أي صيغة لروابط يوتيوب:
 *    - https://www.youtube.com/watch?v=VIDEO_ID
 *    - https://youtu.be/VIDEO_ID
 *    - https://www.youtube.com/shorts/VIDEO_ID
 *    - https://www.youtube.com/embed/VIDEO_ID
 *    - أو VIDEO_ID مباشرة (11 حرف)
 * =========================================================================
 */

export const YOUTUBE_CHANNEL_URL = "https://youtube.com/@maged_almonqez";

export const EXAM_VIDEO_LINKS: Record<string, string> = {
  // === المواد الأساسية (بالعربية) ===
  "اللغة العربية": "",
  "الرياضيات": "",
  "العلوم": "",
  "اللغة الإنجليزية": "",
  "الدراسات الاجتماعية": "",
  "التربية الدينية": "",
  "التربية الدينية الإسلامية": "",
  "التربية الدينية المسيحية": "",
  "تكنولوجيا المعلومات والاتصالات (ICT)": "",
  "تكنولوجيا المعلومات": "",
  "المهارات المهنية": "",

  // === المرحلة الثانوية والعلمي والأدبي ===
  "الفيزياء": "",
  "الكيمياء": "",
  "الأحياء": "",
  "الجيولوجيا": "",
  "التاريخ": "",
  "الجغرافيا": "",
  "الفلسفة والمنطق": "",
  "علم النفس والاجتماع": "",
  "اللغة الفرنسية": "",
  "اللغة الألمانية": "",
  "اللغة الإيطالية": "",
  "اللغة الإسبانية": "",
  "العلوم المتكاملة": "",
  "الرياضيات البحتة": "",
  "الرياضيات التطبيقية": "",

  // === مناهج اللغات والدولية ===
  "English": "",
  "Mathematics": "",
  "Math": "",
  "Science": "",
  "Physics": "",
  "Chemistry": "",
  "Biology": "",
  "French": "",
  "Français": "",

  // === مفاتيح إضافية اختيارية بمعرّف المادة (subject.id) ===
  // "ar": "",
  // "math": "",
  // "sci": "",
};

/**
 * Extracts a clean YouTube embed URL from any YouTube link or 11-char video ID.
 */
export function getYouTubeEmbedUrl(rawUrl?: string | null): string | null {
  const input = String(rawUrl || "").trim();
  if (!input) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return `https://www.youtube.com/embed/${input}?rel=0&modestbranding=1`;
  }

  try {
    const parsed = new URL(input);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
      }
    }

    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{6,15}$/.test(v)) {
        return `https://www.youtube.com/embed/${v}?rel=0&modestbranding=1`;
      }
      const parts = parsed.pathname.split("/").filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === "embed" || p === "shorts" || p === "live");
      if (markerIdx >= 0 && parts[markerIdx + 1]) {
        return `https://www.youtube.com/embed/${parts[markerIdx + 1]}?rel=0&modestbranding=1`;
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Looks up the configured YouTube exam review video for a subject by ID or Arabic/English name.
 */
export function getExamVideoForSubject(
  subjectId: string,
  subjectName: string
): { rawUrl: string; embedUrl: string | null } {
  const cleanName = subjectName.trim();
  const candidates = [
    EXAM_VIDEO_LINKS[subjectId],
    EXAM_VIDEO_LINKS[cleanName],
    ...Object.entries(EXAM_VIDEO_LINKS)
      .filter(([key, val]) => Boolean(val?.trim()) && (cleanName.includes(key) || key.includes(cleanName)))
      .map(([, val]) => val),
  ];

  const rawUrl = (candidates.find((c) => Boolean(c && c.trim())) || "").trim();
  return {
    rawUrl,
    embedUrl: getYouTubeEmbedUrl(rawUrl),
  };
}
