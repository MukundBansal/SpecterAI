/**
 * Pure client-side PDF generator fallback (valid %PDF-1.4) used if the remote
 * PDF endpoint is unavailable or returns an upstream error.
 */

function toPdfAscii(text: string): string {
  return (text || "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\u2022/g, "-")
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u2194/g, "<->")
    .replace(/\u20b9/g, "Rs. ")
    .replace(/\u00a7/g, "Sec. ")
    .replace(/[^\x20-\x7E\n]/g, " ");
}

function escapePdfString(str: string): string {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLines(text: string, maxChars = 84): string[] {
  const out: string[] = [];
  for (const rawLine of text.split("\n")) {
    const trimmed = rawLine.trimEnd();
    if (!trimmed) {
      out.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word.length > maxChars ? word.slice(0, maxChars) : word;
      } else if ((current + " " + word).length <= maxChars) {
        current += " " + word;
      } else {
        out.push(current);
        current = word.length > maxChars ? word.slice(0, maxChars) : word;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

export function buildSimplePdfBytes(title: string, content: string): Uint8Array {
  const safeTitle = toPdfAscii(title || "SpecterAI Legal Document")
    .replace(/\n+/g, " ")
    .trim()
    .slice(0, 90);
  const bodyLines = wrapLines(toPdfAscii(content), 84);
  const linesPerPage = 48;
  const pages: string[][] = [];

  for (let i = 0; i < bodyLines.length; i += linesPerPage) {
    pages.push(bodyLines.slice(i, i + linesPerPage));
  }
  if (pages.length === 0) pages.push([""]);

  // Objects:
  // 1: Catalog
  // 2: Pages
  // 3: Font Helvetica
  // 4: Font Helvetica-Bold
  // 5..4+2*P: Page objects + Content stream objects
  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  addObj(""); // 1: Catalog placeholder
  addObj(""); // 2: Pages placeholder
  const fontRegularId = addObj(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  );
  const fontBoldId = addObj(
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  );

  const pageIds: number[] = [];
  pages.forEach((lines, pageIndex) => {
    const cmds: string[] = [
      "BT",
      `/F2 9 Tf 56 792 Td (${escapePdfString("SPECTERAI | LEGAL DOCUMENTATION")}) Tj`,
      "ET",
      "0.8 w 56 782 m 539 782 l S",
    ];

    let y = 758;
    if (pageIndex === 0) {
      cmds.push(
        "BT",
        `/F2 14 Tf 56 ${y} Td (${escapePdfString(safeTitle)}) Tj`,
        "ET",
      );
      y -= 24;
    }

    cmds.push("BT", `/F1 10 Tf 56 ${y} Td 14 TL`);
    for (const line of lines) {
      cmds.push(`(${escapePdfString(line)}) Tj T*`);
    }
    cmds.push("ET");

    const footerLabel = `SpecterAI Legal Intelligence - Page ${pageIndex + 1} of ${pages.length}`;
    cmds.push(
      "BT",
      `/F1 8 Tf 56 32 Td (${escapePdfString(footerLabel)}) Tj`,
      "ET",
    );

    const streamStr = cmds.join("\n");
    const streamId = addObj(
      `<< /Length ${new TextEncoder().encode(streamStr).length} >>\nstream\n${streamStr}\nendstream`,
    );
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${streamId} 0 R >>`,
    );
    pageIds.push(pageId);
  });

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;

  const pushText = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushText("%PDF-1.4\n");
  const offsets: number[] = [0];

  objects.forEach((objBody, idx) => {
    offsets.push(byteOffset);
    pushText(`${idx + 1} 0 obj\n${objBody}\nendobj\n`);
  });

  const xrefOffset = byteOffset;
  pushText(`xref\n0 ${objects.length + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  const merged = new Uint8Array(byteOffset);
  let pos = 0;
  for (const c of chunks) {
    merged.set(c, pos);
    pos += c.length;
  }
  return merged;
}

export function buildClientPdfBlob(
  title: string,
  content: string,
  fallbackFilename = "specterai_legal_document.pdf",
): { blob: Blob; filename: string } {
  const bytes = buildSimplePdfBytes(title, content);
  const safeSlug = (title || "")
    .replace(/[^a-zA-Z0-9 _-]+/g, "_")
    .replace(/[\s_]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 64);
  const filename = safeSlug ? `${safeSlug}.pdf` : fallbackFilename;
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  return { blob, filename };
}

export function triggerClientPdfDownload(
  title: string,
  content: string,
  fallbackFilename = "specterai_legal_document.pdf",
) {
  const { blob, filename } = buildClientPdfBlob(title, content, fallbackFilename);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
