const ORIGIN_STYLE_COLOR = "rgb(41, 41, 41)";
const ORIGIN_STYLE_BG = "rgb(255, 255, 255)";

const VALID_ORIGIN_COLORS = new Set(["rgb(41,41,41)", "#292929"]);
const VALID_ORIGIN_BACKGROUNDS = new Set([
  "rgb(255,255,255)",
  "#ffffff",
  "#fff",
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizePlainText(htmlOrText: string): string {
  return htmlOrText
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\u00a0/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCssProperties(html: string): Map<string, string> {
  const props = new Map<string, string>();
  const styleAttrRegex = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let match: RegExpExecArray | null;

  while ((match = styleAttrRegex.exec(html)) !== null) {
    const rawStyle = match[1] ?? match[2] ?? "";
    rawStyle.split(";").forEach((declaration) => {
      const colonIdx = declaration.indexOf(":");
      if (colonIdx === -1) return;
      const key = declaration.slice(0, colonIdx).trim().toLowerCase();
      const val = declaration
        .slice(colonIdx + 1)
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "");
      if (key && val) {
        props.set(key, val);
      }
    });
  }

  return props;
}

/**
 * Checks whether a leading `<p>...</p>` block matches the formatted origin line signature:
 * - Single-line text paragraph (no `<br>` or `<img>`)
 * - Entire visible text is wrapped inside `<strong>` or `<b>`
 * - Has both signature origin `color` and `background-color` styles (any order, rgb or hex)
 */
function hasOriginStyleSignature(paragraphHtml: string): boolean {
  if (/<br\s*\/?>/i.test(paragraphHtml) || /<img\b/i.test(paragraphHtml)) {
    return false;
  }

  const innerMatch = paragraphHtml.match(/^<p\b[^>]*>([\s\S]*?)<\/p>$/i);
  if (!innerMatch) return false;
  const innerHtml = innerMatch[1];

  if (!/<(strong|b)\b/i.test(innerHtml)) {
    return false;
  }

  // Ensure there is no visible text outside of <strong>/<b> tags (e.g. "<strong>Hỏi:</strong> ...")
  const outsideBold = innerHtml.replace(
    /<(strong|b)\b[^>]*>[\s\S]*?<\/\1>/gi,
    ""
  );
  if (normalizePlainText(outsideBold).length > 0) {
    return false;
  }

  const cssProps = extractCssProperties(paragraphHtml);
  const color = cssProps.get("color");
  const bg = cssProps.get("background-color");

  return Boolean(
    color &&
      bg &&
      VALID_ORIGIN_COLORS.has(color) &&
      VALID_ORIGIN_BACKGROUNDS.has(bg)
  );
}

/**
 * Builds the canonical HTML paragraph for a post's origin line.
 * Uses Quill's canonical style property order (`color` before `background-color`)
 * and escapes HTML special characters.
 */
export function buildOriginHtml(origin: string): string {
  const trimmed = origin.trim();
  if (!trimmed) return "";
  return `<p><strong style="color: ${ORIGIN_STYLE_COLOR}; background-color: ${ORIGIN_STYLE_BG};">${escapeHtml(trimmed)}</strong></p>`;
}

/**
 * Synchronizes the leading origin paragraph in post HTML content.
 * - Replaces an existing leading origin paragraph if it matches:
 *   1. The signature origin style (regardless of CSS property order, rgb/hex, or nested `<span>`), OR
 *   2. The normalized plain text of `previousOrigin` (e.g. legacy posts without exact inline styles), OR
 *   3. The normalized plain text of `newOrigin` (prevents duplicates if already present in content).
 * - Removes the leading origin paragraph when `newOrigin` is empty.
 * - Prepends the formatted origin paragraph when `newOrigin` is non-empty and no leading origin exists.
 */
export function syncOriginInContent(
  content: string,
  newOrigin: string,
  previousOrigin?: string | null
): string {
  const rawContent = content || "";
  const trimmedOrigin = newOrigin.trim();
  const originHtml = buildOriginHtml(trimmedOrigin);

  // Never corrupt structured JSON step content (e.g. Niệm Kinh)
  const trimmedStart = rawContent.trimStart();
  if (trimmedStart.startsWith("{") && trimmedStart.includes("niem_kinh_steps")) {
    return rawContent;
  }

  const leadingParagraphRegex = /^\s*(<p\b[^>]*>[\s\S]*?<\/p>)/i;
  const match = rawContent.match(leadingParagraphRegex);

  if (match) {
    const fullMatch = match[0];
    const firstParagraph = match[1];
    const firstParagraphText = normalizePlainText(firstParagraph);
    const normalizedPrev = previousOrigin
      ? normalizePlainText(previousOrigin)
      : "";
    const normalizedNew = trimmedOrigin ? normalizePlainText(trimmedOrigin) : "";

    const matchesStyle = hasOriginStyleSignature(firstParagraph);
    const matchesPrevText =
      Boolean(normalizedPrev) && firstParagraphText === normalizedPrev;
    const matchesNewText =
      Boolean(normalizedNew) && firstParagraphText === normalizedNew;

    if (matchesStyle || matchesPrevText || matchesNewText) {
      const rest = rawContent.slice(fullMatch.length);
      return originHtml ? `${originHtml}${rest}` : rest;
    }
  }

  if (!originHtml) {
    return rawContent;
  }

  return rawContent ? `${originHtml}${rawContent}` : originHtml;
}
