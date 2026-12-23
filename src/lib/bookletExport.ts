export interface BookletData {
  title: string;
  subtitle: string;
  studentName: string;
  grade: string;
  countryName: string;
  curriculumLabel: string;
  subjectName?: string;
  isLtr?: boolean;
  badgeText?: string;
  sections: {
    heading: string;
    body?: string;
    bullets?: string[];
    accent?: "royal" | "teal" | "amber" | "emerald";
  }[];
  footerNote?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      out.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        out.push(current);
        current = words[i];
      }
    }
    out.push(current);
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildPdfFromJpegPages(
  pages: { bytes: Uint8Array; width: number; height: number }[]
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  const offsets: number[] = [0]; // 1-indexed object offsets

  pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

  const startObj = (id: number) => {
    offsets[id] = offset;
    pushStr(`${id} 0 obj\n`);
  };

  // Reserve IDs: 1 = Catalog, 2 = Pages, then 3 objects per page (Image, Content, Page)
  const pageIds: number[] = [];
  const totalObjects = 2 + pages.length * 3;
  for (let i = 0; i < pages.length; i += 1) {
    pageIds.push(3 + i * 3 + 2);
  }

  startObj(1);
  pushStr("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  startObj(2);
  pushStr(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`
  );

  // A4 dimensions in PDF points
  const pdfW = 595.28;
  const pdfH = 841.89;

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    const imgObjId = 3 + i * 3;
    const contentObjId = imgObjId + 1;
    const pageObjId = imgObjId + 2;

    startObj(imgObjId);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.bytes.length} >>\nstream\n`
    );
    pushBytes(page.bytes);
    pushStr("\nendstream\nendobj\n");

    const streamContent = `q\n${pdfW.toFixed(2)} 0 0 ${pdfH.toFixed(2)} 0 0 cm\n/Im${i} Do\nQ\n`;
    startObj(contentObjId);
    pushStr(`<< /Length ${encoder.encode(streamContent).length} >>\nstream\n${streamContent}endstream\nendobj\n`);

    startObj(pageObjId);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pdfW.toFixed(2)} ${pdfH.toFixed(2)}] /Resources << /XObject << /Im${i} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjects + 1}\n`);
  pushStr("0000000000 65535 f \n");
  for (let i = 1; i <= totalObjects; i += 1) {
    const padded = String(offsets[i] || 0).padStart(10, "0");
    pushStr(`${padded} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

const ACCENT_STYLES = {
  royal: { bg: "#eff6ff", border: "#1d4ed8", title: "#1e3a8a", dot: "#2563eb" },
  teal: { bg: "#f0fdfa", border: "#0f766e", title: "#115e59", dot: "#0d9488" },
  amber: { bg: "#fffbeb", border: "#d97706", title: "#92400e", dot: "#d97706" },
  emerald: { bg: "#ecfdf5", border: "#059669", title: "#065f46", dot: "#10b981" },
};

/**
 * Renders an RTL/LTR Arabic-shaped study booklet onto A4 Canvas pages and
 * packages them into a real multi-page downloadable PDF without popup blockers.
 */
export async function downloadBookletPdf(data: BookletData, fileBaseName?: string): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const pageW = 1240;
  const pageH = 1754;
  const padX = 76;
  const contentW = pageW - padX * 2;
  const isLtr = Boolean(data.isLtr);
  const align: CanvasTextAlign = isLtr ? "left" : "right";
  const textX = isLtr ? padX + 28 : pageW - padX - 28;
  const innerW = contentW - 56;

  const canvases: HTMLCanvasElement[] = [];

  const createFreshPage = (pageNum: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = pageW;
    canvas.height = pageH;
    const ctx = canvas.getContext("2d")!;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pageW, pageH);

    // Subtle decorative frame
    drawRoundedRect(ctx, 32, 32, pageW - 64, pageH - 64, 24);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top banner gradient
    const headerH = pageNum === 1 ? 245 : 112;
    const grad = ctx.createLinearGradient(0, 0, pageW, 0);
    grad.addColorStop(0, "#172554");
    grad.addColorStop(0.55, "#1e40af");
    grad.addColorStop(1, "#0f766e");
    drawRoundedRect(ctx, 48, 48, pageW - 96, headerH, 22);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.direction = isLtr ? "ltr" : "rtl";
    ctx.textAlign = align;
    const hx = isLtr ? padX + 18 : pageW - padX - 18;

    if (pageNum === 1) {
      ctx.fillStyle = "#fcd34d";
      ctx.font = 'bold 26px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(
        data.badgeText || "المُنقذ الدراسي الذكي · مذكرة تعليمية جاهزة للطباعة",
        hx,
        106
      );

      ctx.fillStyle = "#ffffff";
      ctx.font = '900 44px "Cairo", "Tajawal", sans-serif';
      const titleLines = wrapTextLines(ctx, data.title, contentW - 50).slice(0, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, hx, 166 + idx * 54);
      });

      ctx.fillStyle = "#dbeafe";
      ctx.font = '600 22px "Cairo", "Tajawal", sans-serif';
      const meta = `${data.studentName} · ${data.grade} · ${data.countryName} · ${new Date().toLocaleDateString("ar-EG")}`;
      ctx.fillText(meta, hx, 272);
    } else {
      ctx.fillStyle = "#fcd34d";
      ctx.font = 'bold 22px "Cairo", "Tajawal", sans-serif';
      ctx.fillText("المُنقذ الدراسي الذكي", hx, 92);

      ctx.fillStyle = "#ffffff";
      ctx.font = 'bold 30px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.title.slice(0, 56), hx, 134);
    }

    // Bottom footer bar
    ctx.fillStyle = "#94a3b8";
    ctx.font = '600 20px "Cairo", "Tajawal", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(
      data.footerNote || `المُنقذ الدراسي الذكي — ${data.curriculumLabel} — صفحة ${pageNum}`,
      pageW / 2,
      pageH - 58
    );

    ctx.textAlign = align;
    canvases.push(canvas);
    return { canvas, ctx, cursorY: pageNum === 1 ? 330 : 196 };
  };

  let page = createFreshPage(1);
  const bottomLimit = pageH - 110;

  for (const section of data.sections) {
    const palette = ACCENT_STYLES[section.accent || "royal"];
    const ctxMeasure = page.ctx;
    ctxMeasure.font = '600 26px "Cairo", "Tajawal", sans-serif';

    const bodyLines = section.body ? wrapTextLines(ctxMeasure, section.body, innerW) : [];
    const bulletWrapped = (section.bullets || []).map((b) =>
      wrapTextLines(ctxMeasure, b, innerW - 34)
    );

    const headingH = 54;
    const bodyH = bodyLines.reduce((acc, l) => acc + (l === "" ? 16 : 40), 0);
    const bulletsH =
      bulletWrapped.reduce((acc, arr) => acc + arr.length * 40 + 10, 0) +
      (bulletWrapped.length ? 6 : 0);
    const cardH = Math.max(110, headingH + bodyH + bulletsH + 42);

    if (page.cursorY + cardH > bottomLimit && page.cursorY > 360) {
      page = createFreshPage(canvases.length + 1);
    }

    const { ctx } = page;
    const cardY = page.cursorY;

    drawRoundedRect(ctx, padX, cardY, contentW, Math.min(cardH, bottomLimit - cardY), 20);
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent side bar
    const barX = isLtr ? padX + 8 : pageW - padX - 16;
    drawRoundedRect(ctx, barX, cardY + 14, 8, Math.min(cardH, bottomLimit - cardY) - 28, 4);
    ctx.fillStyle = palette.border;
    ctx.fill();

    ctx.direction = isLtr ? "ltr" : "rtl";
    ctx.textAlign = align;
    ctx.fillStyle = palette.title;
    ctx.font = '900 30px "Cairo", "Tajawal", sans-serif';
    let ly = cardY + 50;
    ctx.fillText(section.heading, textX, ly);
    ly += 44;

    ctx.fillStyle = "#0f172a";
    ctx.font = '600 25px "Cairo", "Tajawal", sans-serif';
    for (const line of bodyLines) {
      if (ly > bottomLimit - 28) {
        page = createFreshPage(canvases.length + 1);
        ly = page.cursorY + 34;
        page.ctx.direction = isLtr ? "ltr" : "rtl";
        page.ctx.textAlign = align;
        page.ctx.fillStyle = "#0f172a";
        page.ctx.font = '600 25px "Cairo", "Tajawal", sans-serif';
      }
      if (line === "") {
        ly += 16;
        continue;
      }
      page.ctx.fillText(line, textX, ly);
      ly += 40;
    }

    bulletWrapped.forEach((bLines) => {
      bLines.forEach((line, li) => {
        if (ly > bottomLimit - 28) {
          page = createFreshPage(canvases.length + 1);
          ly = page.cursorY + 34;
          page.ctx.direction = isLtr ? "ltr" : "rtl";
          page.ctx.textAlign = align;
          page.ctx.fillStyle = "#0f172a";
          page.ctx.font = '600 25px "Cairo", "Tajawal", sans-serif';
        }
        if (li === 0) {
          const dotX = isLtr ? padX + 36 : pageW - padX - 36;
          page.ctx.fillStyle = palette.dot;
          page.ctx.beginPath();
          page.ctx.arc(dotX, ly - 8, 6, 0, Math.PI * 2);
          page.ctx.fill();
        }
        page.ctx.fillStyle = "#0f172a";
        const bx = isLtr ? textX + 24 : textX - 24;
        page.ctx.fillText(line, bx, ly);
        ly += 40;
      });
      ly += 10;
    });

    page.cursorY = Math.max(cardY + cardH + 26, ly + 22);
  }

  const jpegPages = canvases.map((c) => {
    const dataUrl = c.toDataURL("image/jpeg", 0.9);
    const b64 = dataUrl.split(",")[1];
    return {
      bytes: base64ToBytes(b64),
      width: c.width,
      height: c.height,
    };
  });

  const pdfBlob = buildPdfFromJpegPages(jpegPages);
  const url = URL.createObjectURL(pdfBlob);
  const safeName = (fileBaseName || data.title || "مذكرة")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 60);

  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
