import { z } from "zod";

defineRouteMeta({
  openAPI: {
    tags: ["Banners"],
    summary: "배너 삭제",
    description:
      "특정 배너와 해당 배너가 참조하는 이미지 기록을 삭제합니다. 관리자 권한이 필요합니다.",
    parameters: [
      {
        name: "id",
        in: "path",
        description: "삭제할 배너의 ID",
        required: true,
        schema: { type: "integer" },
      },
    ],
    responses: {
      204: { description: "배너 삭제 성공" },
      400: { description: "잘못된 입력값" },
      401: { description: "로그인 필요" },
      403: { description: "관리자 권한 필요" },
      404: { description: "해당 배너를 찾을 수 없음" },
    },
  },
});

const routerParamSchema = z.object({
  id: z.coerce.number(),
});

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { id } = await getValidatedRouterParams(event, routerParamSchema.parse);

  // 1. 배너 존재 여부 확인
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw createError({
      statusCode: 404,
      message: "해당 배너를 찾을 수 없습니다.",
    });
  }

  // 2. 배너 삭제
  await prisma.banner.delete({ where: { id } });

  // 3. 연관된 이미지 참조 모두 삭제
  await prisma.imageReference.deleteMany({
    where: { targetType: "banners", targetId: id },
  });

  return { statusCode: 204 };
});
