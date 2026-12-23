import { useEffect, useState } from "react";

const COLORS = [
  "#2563eb",
  "#0d9488",
  "#f59e0b",
  "#10b981",
  "#f97316",
  "#eab308",
  "#ec4899",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  kind: "star" | "ribbon" | "circle" | "square" | "spark";
}

export default function CelebrationOverlay({ triggerKey }: { triggerKey: number }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!triggerKey) return;
    const kinds: Piece["kind"][] = ["ribbon", "star", "circle", "square", "spark"];
    const batch = Array.from({ length: 58 }, (_, i) => ({
      id: triggerKey * 1000 + i,
      left: Math.random() * 98 + 1,
      delay: Math.random() * 0.75,
      duration: 2.3 + Math.random() * 1.4,
      color: COLORS[i % COLORS.length],
      size: 8 + Math.round(Math.random() * 9),
      kind: kinds[i % kinds.length],
    }));
    setPieces(batch);
    const t = window.setTimeout(() => setPieces([]), 4200);
    return () => window.clearTimeout(t);
  }, [triggerKey]);

  if (!pieces.length) return null;

  return (
    <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => {
        const isGlyph = p.kind === "star" || p.kind === "spark";
        const width = p.kind === "ribbon" ? `${p.size * 0.65}px` : `${p.size}px`;
        const height = p.kind === "ribbon" ? `${p.size * 1.8}px` : `${p.size}px`;
        return (
          <span
            key={p.id}
            className="confetti-piece"
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              width: isGlyph ? undefined : width,
              height: isGlyph ? undefined : height,
              borderRadius: p.kind === "circle" ? "50%" : p.kind === "ribbon" ? "3px" : "2px",
              backgroundColor: isGlyph ? "transparent" : p.color,
              color: isGlyph ? p.color : undefined,
              fontSize: isGlyph ? `${p.size + 8}px` : undefined,
              textShadow: isGlyph ? "0 1px 4px rgba(0,0,0,0.2)" : undefined,
            }}
          >
            {p.kind === "star" ? "★" : p.kind === "spark" ? "✦" : ""}
          </span>
        );
      })}
    </div>
  );
}
