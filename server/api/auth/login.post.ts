import { z } from "zod";

defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    summary: "관리자 로그인",
    description:
      "서버 환경 변수로 등록된 credentials와의 일치 여부를 확인하여 관리자 인증을 수행합니다.",
    requestBody: {
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["username", "password"],
            properties: {
              username: { type: "string", description: "관리자 아이디" },
              password: { type: "string", description: "관리자 비밀번호" },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: "로그인 성공",
      },
      401: {
        description: "아이디 또는 비밀번호가 올바르지 않습니다.",
      },
    },
  },
});

const bodySchema = z.object({
  username: z.string(),
  password: z.string(),
});

export default defineEventHandler(async (event) => {
  const { username, password } = await readValidatedBody(event, bodySchema.parse);

  // 1. 런타임 설정 불러오기
  const config = useRuntimeConfig();

  if (username === config.adminUsername && password === config.adminPassword) {
    await setUserSession(event, {
      user: {
        isAdmin: true,
        username: username,
      },
    });
    return { message: "로그인 성공" };
  }
  throw createError({
    status: 401,
    message: "아이디 또는 비밀번호가 올바르지 않습니다.",
  });
});
