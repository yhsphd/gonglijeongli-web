defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    summary: "내 정보 조회",
    description:
      "현재 로그인된 사용자의 세션 정보를 반환합니다. 인증 쿠키가 없거나 유효하지 않으면 401 에러를 반환합니다.",
    responses: {
      200: { description: "로그인된 사용자 정보" },
      401: { description: "인증되지 않음 (로그인 필요)" },
    },
  },
});

export default defineEventHandler(async (event) => {
  const session = await requireUserSession(event);

  return {
    isAdmin: session.user.isAdmin,
    username: session.user.username,
  };
});
