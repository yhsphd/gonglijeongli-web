import { z } from "zod";

defineRouteMeta({
  openAPI: {
    tags: ["Banners"],
    summary: "배너 목록 조회",
    description: "홈페이지 메인의 hero carousel의 배너 목록을 조회합니다.",
    parameters: [
      {
        name: "activeOnly",
        in: "query",
        description: "활성화된 배너만 조회할지 여부 (기본값: false)",
        schema: {
          type: "boolean",
        },
      },
    ],
    responses: {
      200: {
        description: "배너 목록 조회 성공",
        content: {
          "application/json": {
            schema: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer", description: "배너 ID" },
                  ...bannerCoreOasSchema.properties,
                  createdAt: { type: "string", format: "date-time", description: "생성 일자" },
                  updatedAt: { type: "string", format: "date-time", description: "최근 수정 일자" }, // bannerFullSchema
                },
              },
            },
          },
        },
      },
      500: {
        description: "서버 내부 오류",
      },
    },
  },
});

/**
 * TODO
 * 현재는 admin 아니어도 activeOnly = false 주면 숨겨진 배너 열람 가능함.
 * admin 아닌 경우 inactive 배너들은 애초에 안 보이도록 수정할 것!
 * navbar 탭과 비슷하게 작동, query string 삭제
 */

const querySchema = z.object({
  activeOnly: z.stringbool().default(false),
});

export default defineEventHandler(async (event) => {
  const { activeOnly } = await getValidatedQuery(event, querySchema.parse);

  try {
    return await prisma.banner.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: { displayOrder: "asc" },
    });
  } catch {
    throw createError({
      status: 500,
      message: "배너 목록을 불러오는 중 오류가 발생했습니다.",
    });
  }
});
