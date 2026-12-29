import type { Metadata } from "next";
import React, { Suspense } from "react";

import { DEFAULT_META_IMAGE, createOpenGraphMetadata } from "@/constants";
import { GioiThieuClient } from "./gioi-thieu-client";

export const metadata: Metadata = {
  title: "Giới thiệu về Pháp Môn Tâm Linh | Phật Pháp",
  description:
    "Tìm hiểu căn bản về Pháp Môn Tâm Linh, phương pháp tu học và hành trì trong đời sống hằng ngày.",
  ...createOpenGraphMetadata({
    title: "Giới thiệu về Pháp Môn Tâm Linh | Phật Pháp",
    description:
      "Tìm hiểu căn bản về Pháp Môn Tâm Linh, phương pháp tu học và hành trì trong đời sống hằng ngày.",
    imageUrl: DEFAULT_META_IMAGE,
  }),
};

export default function GioiThieuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
        </div>
      }
    >
      <GioiThieuClient />
    </Suspense>
  );
}
