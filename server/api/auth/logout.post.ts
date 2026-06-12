defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    summary: "관리자 로그아웃",
    description: "현재 로그인된 관리자 세션을 종료하고 세션 쿠키를 삭제합니다.",
    responses: {
      200: {
        description: "로그아웃 성공",
      },
      500: {
        description: "로그아웃 처리 중 서버 에러 발생",
      },
    },
  },
});

export default defineEventHandler(async (event) => {
  if (await clearUserSession(event)) return { message: "로그아웃 되었습니다." };

  throw createError({
    status: 500,
    message: "로그아웃 중 오류가 발생했습니다.",
  });
});
