import { z } from "zod";

/**
 * !! OasSchema 작성 시 !!
 * `type` 속성에 `as const`를 붙여야만 TS가 이를 단순 문자열(string)이 아닌
 * 정확한 리터럴 타입("object")으로 추론하여 `defineRouteMeta`에서 타입 에러가 발생하지 않음.
 */

/**
 * [Banner API] Banner 핵심 데이터 스키마 (Zod 데이터 유효성 검증용)
 */
export const bannerCoreSchema = z.object({
  imageUrl: z.url(),
  // Prisma 스키마상 linkUrl은 String? 이므로 빈 문자열이나 생략을 허용함
  linkUrl: z.httpUrl().optional().or(z.literal("")),
  displayOrder: z.number(),
  isActive: z.boolean(),
});

/**
 * [Banner API] Banner 핵심 데이터 스키마 (OpenAPI 문서 생성용)
 */
export const bannerCoreOasSchema = {
  type: "object" as const,
  properties: {
    imageUrl: { type: "string" as const, description: "이미지의 URL 경로" },
    linkUrl: { type: "string" as const, description: "클릭 시 이동할 링크 URL", nullable: true },
    displayOrder: { type: "integer" as const, description: "배너 노출 순서" },
    isActive: { type: "boolean" as const, description: "메인 페이지 노출 여부" },
  },
  // PUT 요청 등에서 부분 수정을 지원하려면 이 객체를 가져다 분해 할당으로 required만 제외하고 쓰면 됨
  required: ["imageUrl", "displayOrder", "isActive"],
};
