import { Metadata } from "next";
import React from "react";

import { PostDetailClient } from "@/components/post";
import { DEFAULT_META_IMAGE, createOpenGraphMetadata } from "@/constants";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const decodedSlug = decodeURIComponent(resolvedParams.slug || "");
  const title = `${decodedSlug} | Giới thiệu về Pháp Môn Tâm Linh | Phật Pháp`;
  const description = `Nội dung bài viết Giới thiệu về Pháp Môn Tâm Linh: ${decodedSlug}`;

  return {
    title,
    description,
    ...createOpenGraphMetadata({
      title,
      description,
      imageUrl: DEFAULT_META_IMAGE,
    }),
  };
}

export default function GioiThieuPostDetailPage() {
  return <PostDetailClient />;
}
