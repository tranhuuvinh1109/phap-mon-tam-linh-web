import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  AudioUpload,
  extractAudioDisplayName,
  MAX_AUDIO_FILE_SIZE_BYTES,
  validateMp3AudioFile,
} from "./audio-upload";

describe("AudioUpload helpers & edit-mode rendering", () => {
  it("extracts display filename cleanly from R2 public or presigned URLs", () => {
    expect(
      extractAudioDisplayName(
        "https://cdn.pmtl.com/mp3/173456-tap-40-quyen-2.mp3?X-Amz-Signature=abc123"
      )
    ).toBe("173456-tap-40-quyen-2.mp3");

    expect(extractAudioDisplayName("")).toBe("Tệp âm thanh hiện tại.mp3");
  });

  it("validates .mp3 file extension/MIME type and 30 MB limit", () => {
    expect(
      validateMp3AudioFile({
        name: "tap-40-quyen-2.mp3",
        type: "audio/mpeg",
        size: 15 * 1024 * 1024,
      })
    ).toBeNull();

    expect(
      validateMp3AudioFile({
        name: "bai-giang.wav",
        type: "audio/wav",
        size: 5 * 1024 * 1024,
      })
    ).toContain(".mp3");

    expect(
      validateMp3AudioFile({
        name: "too-large.mp3",
        type: "audio/mpeg",
        size: MAX_AUDIO_FILE_SIZE_BYTES + 1,
      })
    ).toContain("30 MB");
  });

  it("renders existing R2 MP3 player and Replace button when editing a Bach Thoai post", () => {
    const html = renderToStaticMarkup(
      <AudioUpload
        audioFile={null}
        existingAudioUrl="https://cdn.pmtl.com/mp3/tap-40-quyen-2.mp3"
        existingDuration={785}
        existingFileSize={8 * 1024 * 1024}
        submitActionLabel="Lưu thay đổi"
        onChange={vi.fn()}
      />
    );

    expect(html).toContain("tap-40-quyen-2.mp3");
    expect(html).toContain("Đang lưu trên R2");
    expect(html).toContain("Thay thế file MP3");
    expect(html).toContain("8.00 MB");
    expect(html).toContain('src="https://cdn.pmtl.com/mp3/tap-40-quyen-2.mp3"');
    expect(html).toContain("Lưu thay đổi");
  });

  it("renders replacement MP3 badge and Keep Old File undo button when a new file is selected in edit mode", () => {
    const mockFile = {
      name: "tap-40-quyen-2-moi.mp3",
      size: 10 * 1024 * 1024,
      type: "audio/mpeg",
    } as File;

    const html = renderToStaticMarkup(
      <AudioUpload
        audioFile={mockFile}
        duration={920}
        existingAudioUrl="https://cdn.pmtl.com/mp3/tap-40-quyen-2.mp3"
        submitActionLabel="Lưu thay đổi"
        onChange={vi.fn()}
      />
    );

    expect(html).toContain("tap-40-quyen-2-moi.mp3");
    expect(html).toContain("Tệp MP3 mới thay thế");
    expect(html).toContain("Giữ file cũ");
    expect(html).toContain("10.00 MB");
  });
});
