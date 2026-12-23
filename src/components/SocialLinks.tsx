export const FACEBOOK_URL = "https://www.facebook.com/share/1Fk6fMg3mP/";
export const YOUTUBE_URL = "https://youtube.com/@maged_almonqez?si=6vXzjB5Iy7yDwN-2";

function FacebookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
    </svg>
  );
}

function YouTubeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.3-1.9.5-3.8.5-5.8s-.2-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
    </svg>
  );
}

interface SocialLinksProps {
  variant?: "compact" | "full" | "stacked";
  className?: string;
}

export default function SocialLinks({ variant = "full", className = "" }: SocialLinksProps) {
  if (variant === "compact") {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="تابع صفحتنا على فيسبوك"
          aria-label="تابع صفحتنا على فيسبوك"
          className="h-8 px-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs transition-colors whitespace-nowrap"
        >
          <FacebookIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">تابع صفحتنا</span>
        </a>
        <a
          href={YOUTUBE_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="اشترك في قناة ماجد المنقذ على يوتيوب"
          aria-label="اشترك في قناة ماجد المنقذ على يوتيوب"
          className="h-8 px-2.5 rounded-xl bg-[#FF0000] hover:bg-[#DC0000] text-white text-[11px] font-bold inline-flex items-center gap-1 shadow-xs transition-colors whitespace-nowrap"
        >
          <YouTubeIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">ماجد المنقذ</span>
        </a>
      </div>
    );
  }

  const layoutCls = variant === "stacked" ? "flex flex-col gap-2.5" : "flex flex-wrap items-center justify-center gap-3";

  return (
    <div className={`${layoutCls} ${className}`}>
      <a
        href={FACEBOOK_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="h-11 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
      >
        <FacebookIcon className="w-4 h-4 shrink-0" />
        <span>تابع صفحتنا على فيسبوك</span>
      </a>
      <a
        href={YOUTUBE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="h-11 px-4 rounded-xl bg-[#FF0000] hover:bg-[#DC0000] text-white font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
      >
        <YouTubeIcon className="w-4 h-4 shrink-0" />
        <span>اشترك في قناة ماجد المنقذ على يوتيوب</span>
      </a>
    </div>
  );
}
