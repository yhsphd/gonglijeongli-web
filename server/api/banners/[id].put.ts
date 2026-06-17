import { z } from "zod";
const { required, ...putOasSchema } = bannerCoreOasSchema;

defineRouteMeta({
  openAPI: {
    tags: ["Banners"],
    summary: "배너 수정",
    description: "특정 배너의 정보를 부분적으로 수정합니다. 관리자 권한이 필요합니다.",
    parameters: [
      {
        name: "id",
        in: "path",
        description: "수정할 배너의 ID",
        required: true,
        schema: { type: "integer" },
      },
    ],
    requestBody: {
      content: {
        "application/json": {
          schema: putOasSchema,
        },
      },
    },
    responses: {
      200: { description: "배너 수정 성공" },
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

const bodySchema = bannerCoreSchema.partial(); // 모두 optional

export default defineEventHandler(async (event) => {
  await requireAdmin(event);

  const { id } = await getValidatedRouterParams(event, routerParamSchema.parse);
  const body = await readValidatedBody(event, bodySchema.parse);

  // 1. 기존 배너 존재 여부 확인
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    throw createError({ statusCode: 404, message: "해당 배너를 찾을 수 없습니다." });
  }

  // 2. 부분 업데이트 수행 (body 객체의 변경된 속성만 덮어씀)
  const banner = await prisma.banner.update({
    where: { id },
    data: body,
  });

  // 3. 이미지가 변경되었을 때만 트래커 동기화
  if (body.imageUrl !== undefined) {
    const urlsToTrack = extractLocalImageUrls(banner.imageUrl);
    await syncImageReferences("banners", banner.id, urlsToTrack);
  }

  return banner;
});
