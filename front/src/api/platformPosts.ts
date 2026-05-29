import { api } from "./client";

export interface PlatformPost {
  id: string;
  platform: "twitter" | "pixiv";
  post_id: string;
  title: string | null;
  media_urls: string[];
  posted_at: string;
  work_id: number | null;
  created_at: string;
}

export interface SyncResponse {
  success: boolean;
  twitter_new: number;
  twitter_total: number;
  pixiv_new: number;
  pixiv_total: number;
  twitter_error?: string;
  pixiv_error?: string;
}

/**
 * 외부 플랫폼 포스트 목록을 조회합니다.
 */
export async function fetchPlatformPosts(
  params: {
    work_id?: number;
    platform?: string;
    unlinked?: boolean;
  } = {}
): Promise<{ items: PlatformPost[]; total: number }> {
  const queryParams: Record<string, string | number> = {};
  if (params.work_id !== undefined) queryParams.work_id = params.work_id;
  if (params.platform) queryParams.platform = params.platform;
  if (params.unlinked !== undefined) queryParams.unlinked = String(params.unlinked);

  return api("/platform-posts", { params: queryParams });
}

/**
 * 크롤링 수동 동기화를 실행합니다.
 */
export async function triggerPlatformSync(): Promise<SyncResponse> {
  return api("/platform-posts/sync", { method: "POST" });
}

/**
 * 특정 포스트를 작품(Work)에 연결합니다.
 */
export async function linkPlatformPost(
  platform: string,
  post_id: string,
  work_id: number
): Promise<{ success: boolean }> {
  return api("/platform-posts/link", {
    method: "POST",
    body: JSON.stringify({ platform, post_id, work_id }),
  });
}

/**
 * 포스트와 작품(Work)의 연결을 해제합니다.
 */
export async function unlinkPlatformPost(
  platform: string,
  post_id: string
): Promise<{ success: boolean }> {
  return api("/platform-posts/unlink", {
    method: "POST",
    body: JSON.stringify({ platform, post_id }),
  });
}
