import type { H3Event } from "h3";

/**
 * 사용자 세션을 확인하고, 관리자(admin) 권한이 있는지 검증합니다.
 * - 로그인이 되어있지 않다면 `401 Unauthorized` 에러를 발생시킵니다.
 * - 관리자가 아니라면 `403 Forbidden` 에러를 발생시킵니다.
 *
 * @param event H3Event 객체
 * @throws {H3Error} 권한이 없는 경우 에러를 던져 요청 처리를 즉시 중단합니다.
 */
export async function requireAdmin(event: H3Event) {
  const session = await requireUserSession(event);

  if (!session.user.isAdmin)
    throw createError({ statusCode: 403, message: "관리자만 접근 가능합니다." });
}
