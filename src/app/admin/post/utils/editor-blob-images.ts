import { buildPublicR2ImageUrl } from "../types/niem-kinh.type";

/**
 * Matches browser `blob:` URLs inside both raw HTML (`src="blob:..."`)
 * and JSON-serialized step content (`src=\"blob:...\"`).
 * Excludes backslash (`\`) so JSON escape characters before quotes are never captured.
 */
const BLOB_URL_REGEX = /blob:[^\s"'\\>)]+/g;

export interface UploadedEditorBlobAttachment {
  blobUrl: string;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export interface UploadEditorImageResponse {
  url: string;
  key?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
}

/**
 * Extracts unique active `blob:` URLs from HTML or JSON-serialized post content.
 */
export function extractBlobUrls(content?: string | null): string[] {
  if (!content) return [];
  return Array.from(new Set(content.match(BLOB_URL_REGEX) || []));
}

/**
 * Merges incoming pending image entries into an existing map without dropping
 * files previously added in other steps or tabs.
 */
export function mergePendingImageMaps(
  prev: Map<string, File>,
  incoming: Map<string, File>
): Map<string, File> {
  if (incoming.size === 0) return prev;
  const merged = new Map(prev);
  incoming.forEach((file, blobUrl) => {
    merged.set(blobUrl, file);
  });
  return merged;
}

/**
 * Uploads all resolvable `blob:` URLs found in `content` to R2 in parallel,
 * resolves permanent public CDN URLs via `buildPublicR2ImageUrl`,
 * and replaces them in `content`.
 */
export async function uploadAndReplaceBlobImages(params: {
  content: string;
  pendingImagesMap: Map<string, File>;
  uploadImage: (file: File) => Promise<UploadEditorImageResponse>;
}): Promise<{
  content: string;
  uploadedAttachments: UploadedEditorBlobAttachment[];
  unresolvedBlobUrls: string[];
}> {
  const { content, pendingImagesMap, uploadImage } = params;
  const activeBlobUrls = extractBlobUrls(content);

  if (activeBlobUrls.length === 0) {
    return {
      content,
      uploadedAttachments: [],
      unresolvedBlobUrls: [],
    };
  }

  const resolvableEntries: Array<{ blobUrl: string; file: File }> = [];
  const unresolvedBlobUrls: string[] = [];

  activeBlobUrls.forEach((blobUrl) => {
    const file = pendingImagesMap.get(blobUrl);
    if (file) {
      resolvableEntries.push({ blobUrl, file });
    } else {
      unresolvedBlobUrls.push(blobUrl);
    }
  });

  if (resolvableEntries.length === 0) {
    return {
      content,
      uploadedAttachments: [],
      unresolvedBlobUrls,
    };
  }

  const uploadedAttachments = await Promise.all(
    resolvableEntries.map(async ({ blobUrl, file }) => {
      const res = await uploadImage(file);
      const publicUrl = buildPublicR2ImageUrl(res.url, res.key);
      return {
        blobUrl,
        fileUrl: publicUrl,
        fileName: res.fileName || file.name,
        fileSize: res.fileSize ?? file.size,
        mimeType: res.mimeType || file.type || "image/jpeg",
      };
    })
  );

  let updatedContent = content;
  uploadedAttachments.forEach(({ blobUrl, fileUrl }) => {
    updatedContent = updatedContent.split(blobUrl).join(fileUrl);
  });

  return {
    content: updatedContent,
    uploadedAttachments,
    unresolvedBlobUrls,
  };
}
