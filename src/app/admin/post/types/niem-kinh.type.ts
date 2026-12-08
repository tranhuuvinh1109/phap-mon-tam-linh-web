export interface NiemKinhStepImageItem {
  id: string;
  url: string;
  key?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  caption?: string;
}

export interface NiemKinhStepImageButton {
  id: string;
  title: string;
  images: NiemKinhStepImageItem[];
}

export interface NiemKinhStepItem {
  id: string;
  title: string;
  content: string;
  imageButtons?: NiemKinhStepImageButton[];
}

export interface NiemKinhContentData {
  type: "niem_kinh_steps";
  subtitle?: string;
  steps: NiemKinhStepItem[];
}

/**
 * Default steps matching the template shown in the daily recitation guidelines
 */
export const DEFAULT_NIEM_KINH_DATA: NiemKinhContentData = {
  type: "niem_kinh_steps",
  subtitle: "(Cho người mới bắt đầu)",
  steps: [
    {
      id: "step-1",
      title: "Bước 1",
      content:
        '<p><strong style="color: rgb(122, 28, 22);">Niệm “Tịnh Khẩu Nghiệp Chân Ngôn” 7 Biến – Trang 1</strong></p><p><em style="color: rgb(194, 65, 12);">Sách Kinh (Phật Giáo Niệm Tụng Hợp Tập)</em></p>',
    },
    {
      id: "step-2",
      title: "Bước 2",
      content: "",
    },
  ],
};

/**
 * Generic default step data for any category configured as step-type
 */
export const DEFAULT_GENERIC_STEP_DATA: NiemKinhContentData = {
  type: "niem_kinh_steps",
  subtitle: "",
  steps: [
    {
      id: "step-1",
      title: "Bước 1",
      content: "",
    },
    {
      id: "step-2",
      title: "Bước 2",
      content: "",
    },
  ],
};

/**
 * Type guard to check if an object is NiemKinhContentData
 */
export function isNiemKinhContentData(val: unknown): val is NiemKinhContentData {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    obj.type === "niem_kinh_steps" &&
    Array.isArray(obj.steps) &&
    obj.steps.every(
      (s) => s && typeof s === "object" && typeof (s as Record<string, unknown>).title === "string"
    )
  );
}

export const DEFAULT_R2_PUBLIC_URL = "https://cdn.quantheambotat-pmtl.com";

/**
 * Resolves a permanent public R2 CDN URL for an uploaded or existing image
 * so it can be stored directly in the database without runtime key signing.
 */
export function buildPublicR2ImageUrl(url: string, key?: string, publicBaseUrl?: string): string {
  const base = (publicBaseUrl ?? process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? DEFAULT_R2_PUBLIC_URL)
    .trim()
    .replace(/\/+$/, "");

  const cleanKey = key?.trim().replace(/^\/+/, "");
  if (cleanKey) {
    return `${base}/${cleanKey}`;
  }

  const trimmedUrl = (url || "").trim();
  if (!trimmedUrl) return "";
  if (trimmedUrl.startsWith("data:") || trimmedUrl.startsWith("blob:")) {
    return trimmedUrl;
  }

  if (!trimmedUrl.startsWith("http://") && !trimmedUrl.startsWith("https://")) {
    return `${base}/${trimmedUrl.replace(/^\/+/, "")}`;
  }

  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.hostname.endsWith(".r2.cloudflarestorage.com")) {
      let cleanPath = parsed.pathname.replace(/^\/+/, "");
      const segments = cleanPath.split("/");
      if (segments.length > 1 && ["image", "mp3", "pdf", "uploads"].includes(segments[1])) {
        cleanPath = segments.slice(1).join("/");
      }
      return `${base}/${cleanPath}`;
    }
  } catch {
    return trimmedUrl;
  }

  return trimmedUrl;
}

/**
 * Sanitizes an unknown array into valid NiemKinhStepImageButton[]
 */
export function sanitizeStepImageButtons(raw: unknown): NiemKinhStepImageButton[] {
  if (!Array.isArray(raw)) return [];

  const result: NiemKinhStepImageButton[] = [];
  raw.forEach((entry, btnIdx) => {
    if (!entry || typeof entry !== "object") return;
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    const title = typeof obj.title === "string" ? obj.title.trim() : "";
    if (!id || !title || !Array.isArray(obj.images)) return;

    const images: NiemKinhStepImageItem[] = [];
    obj.images.forEach((img, imgIdx) => {
      if (!img || typeof img !== "object") return;
      const imgObj = img as Record<string, unknown>;
      const url = typeof imgObj.url === "string" ? imgObj.url.trim() : "";
      if (!url) return;

      images.push({
        id:
          typeof imgObj.id === "string" && imgObj.id.trim()
            ? imgObj.id.trim()
            : `${id}-img-${imgIdx + 1}`,
        url,
        ...(typeof imgObj.key === "string" && imgObj.key.trim() ? { key: imgObj.key.trim() } : {}),
        ...(typeof imgObj.fileName === "string" && imgObj.fileName.trim()
          ? { fileName: imgObj.fileName.trim() }
          : {}),
        ...(typeof imgObj.fileSize === "number" && Number.isFinite(imgObj.fileSize)
          ? { fileSize: imgObj.fileSize }
          : {}),
        ...(typeof imgObj.mimeType === "string" && imgObj.mimeType.trim()
          ? { mimeType: imgObj.mimeType.trim() }
          : {}),
        ...(typeof imgObj.caption === "string" && imgObj.caption.trim()
          ? { caption: imgObj.caption.trim() }
          : {}),
      });
    });

    if (images.length === 0) return;
    result.push({
      id: id || `btn-${btnIdx + 1}`,
      title,
      images,
    });
  });

  return result;
}

function normalizeNiemKinhData(data: NiemKinhContentData): NiemKinhContentData {
  return {
    type: "niem_kinh_steps",
    ...(typeof data.subtitle === "string" ? { subtitle: data.subtitle } : {}),
    steps: data.steps.map((step) => {
      const sanitizedButtons = sanitizeStepImageButtons(step.imageButtons);
      return {
        id: step.id,
        title: step.title,
        content: typeof step.content === "string" ? step.content : "",
        ...(sanitizedButtons.length > 0 ? { imageButtons: sanitizedButtons } : {}),
      };
    }),
  };
}

/**
 * Safely parses string or object to NiemKinhContentData
 */
export function parseNiemKinhContent(content: unknown): NiemKinhContentData | null {
  if (!content) return null;

  if (isNiemKinhContentData(content)) {
    return normalizeNiemKinhData(content);
  }

  if (typeof content === "string") {
    const trimmed = content.trim();
    if (trimmed.startsWith("{") && trimmed.includes('"niem_kinh_steps"')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (isNiemKinhContentData(parsed)) {
          return normalizeNiemKinhData(parsed);
        }
      } catch {
        return null;
      }
    }
  }

  return null;
}

/**
 * Serializes NiemKinhContentData into a JSON string
 */
export function serializeNiemKinhContent(data: NiemKinhContentData): string {
  return JSON.stringify(data);
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Finds the full [start, end) range of a <span ... data-step-btn-id="buttonId" ...>...</span>
 * element using balanced <span> depth counting so Quill's nested
 * <span contenteditable="false">...</span> wrapper is handled accurately.
 */
function findStepButtonSpanRange(
  html: string,
  buttonId: string
): { start: number; end: number; openTag: string } | null {
  if (!html || !buttonId) return null;

  const openTagRegex = new RegExp(
    `<span\\b[^>]*\\bdata-step-btn-id=["']${escapeRegExp(buttonId)}["'][^>]*>`,
    "i"
  );
  const match = openTagRegex.exec(html);
  if (!match) return null;

  const start = match.index;
  const openTag = match[0];
  const tagScanner = /<\/?span\b[^>]*>/gi;
  tagScanner.lastIndex = start + openTag.length;

  let depth = 1;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = tagScanner.exec(html)) !== null) {
    if (tagMatch[0].startsWith("</")) {
      depth -= 1;
      if (depth === 0) {
        return {
          start,
          end: tagMatch.index + tagMatch[0].length,
          openTag,
        };
      }
    } else if (!tagMatch[0].endsWith("/>")) {
      depth += 1;
    }
  }

  return null;
}

/**
 * Extracts all embedded step image button IDs (data-step-btn-id) in HTML order
 */
export function extractStepImageButtonIdsFromHtml(html: string): string[] {
  if (!html) return [];
  const regex = /\bdata-step-btn-id=["']([^"']+)["']/gi;
  const ids: string[] = [];
  const seen = new Set<string>();
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    const id = match[1]?.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }

  return ids;
}

/**
 * Updates an embedded step image button's title and count attributes & inner text inside HTML
 */
export function updateStepImageButtonHtml(html: string, button: NiemKinhStepImageButton): string {
  if (!html || !button.id) return html;

  let updated = html;
  let searchFrom = 0;

  while (searchFrom < updated.length) {
    const slice = updated.slice(searchFrom);
    const range = findStepButtonSpanRange(slice, button.id);
    if (!range) break;

    const absStart = searchFrom + range.start;
    const absEnd = searchFrom + range.end;
    const safeAttrTitle = escapeHtmlAttr(button.title);
    const safeTextTitle = escapeHtmlText(button.title);
    const countStr = String(button.images.length);

    let nextOpenTag = range.openTag;
    if (/\bdata-step-btn-title=["'][^"']*["']/i.test(nextOpenTag)) {
      nextOpenTag = nextOpenTag.replace(
        /\bdata-step-btn-title=["'][^"']*["']/i,
        `data-step-btn-title="${safeAttrTitle}"`
      );
    } else {
      nextOpenTag = nextOpenTag.replace(/>$/, ` data-step-btn-title="${safeAttrTitle}">`);
    }

    if (/\bdata-step-btn-count=["'][^"']*["']/i.test(nextOpenTag)) {
      nextOpenTag = nextOpenTag.replace(
        /\bdata-step-btn-count=["'][^"']*["']/i,
        `data-step-btn-count="${countStr}"`
      );
    } else {
      nextOpenTag = nextOpenTag.replace(/>$/, ` data-step-btn-count="${countStr}">`);
    }

    const replacement = `${nextOpenTag}<span contenteditable="false">${safeTextTitle}</span></span>`;
    updated = updated.slice(0, absStart) + replacement + updated.slice(absEnd);
    searchFrom = absStart + replacement.length;
  }

  return updated;
}

/**
 * Removes all occurrences of an embedded step image button from HTML
 */
export function removeStepImageButtonHtml(html: string, buttonId: string): string {
  if (!html || !buttonId) return html;

  let updated = html;
  while (true) {
    const range = findStepButtonSpanRange(updated, buttonId);
    if (!range) break;
    updated = updated.slice(0, range.start) + updated.slice(range.end);
  }

  return updated;
}
