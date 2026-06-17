defineRouteMeta({
  openAPI: {
    tags: ["Banners"],
    summary: "새 배너 생성",
    description:
      "홈페이지 메인의 hero carousel에 노출될 새로운 배너를 생성합니다. 관리자 권한이 필요합니다.",
    requestBody: {
      content: {
        "application/json": {
          schema: bannerCoreOasSchema,
        },
      },
    },
    responses: {
      201: { description: "배너 생성 성공" },
      400: { description: "잘못된 입력값 (유효성 검사 실패)" },
      401: { description: "로그인이 필요함" },
      403: { description: "관리자 권한이 필요함" },
    },
  },
});

const bodySchema = bannerCoreSchema;

export default defineEventHandler(async (event) => {
  // 1. Feature Guard: 관리자 권한 검증 (실패 시 401/403 예외 발생 후 즉시 종료)
  await requireAdmin(event);

  // 2. Body 데이터 검증 (zod 스키마를 통해 안전한 데이터만 추출)
  const { imageUrl, linkUrl, displayOrder, isActive } = await readValidatedBody(
    event,
    bodySchema.parse
  );

  if (!imageUrl) {
    throw createError({
      status: 400,
      message: "imageUrl은 필수입니다.",
    });
  }

  const banner = await prisma.banner.create({
    data: {
      imageUrl,
      linkUrl,
      displayOrder: typeof displayOrder === "number" ? displayOrder : 0,
      isActive: isActive !== undefined ? isActive : true,
    },
  });

  // 이미지 경로 동기화 (고아 이미지 방지용)
  const urlsToTrack = extractLocalImageUrls(banner.imageUrl);
  await syncImageReferences("banners", banner.id, urlsToTrack);

  return {
    statusCode: 201,
    ...banner,
  };
});
