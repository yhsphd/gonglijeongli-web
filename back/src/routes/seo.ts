import { Router } from "express";
import fs from "fs";
import { prisma } from "../prisma";
import { env } from "../config/env";

const router = Router();

import { Request } from "express";

// HTML 삽입 유틸리티 함수
const injectOgTags = (html: string, tags: Record<string, string>) => {
  const ogTagsHtml = Object.entries(tags)
    .filter(([_, value]) => value) // 값이 있는 것만
    .map(([key, value]) => {
      // twitter:, description 등은 name, 나머지는 property
      const attr = key.startsWith("twitter:") || key === "description" ? "name" : "property";
      // XSS 방지를 위한 이스케이프
      const safeValue = value.replace(/"/g, '&quot;');
      return `<meta ${attr}="${key}" content="${safeValue}" />`;
    })
    .join("\n    ");

  return html.replace("</head>", `\n    <!-- SEO Dynamic Tags -->\n    ${ogTagsHtml}\n</head>`);
};

// 프로덕션 index.html 경로 (환경 변수 또는 Nginx 경로 또는 로컬 dist)
const getIndexHtmlPath = () => {
  return env.FRONTEND_INDEX_PATH || "/var/www/gonglijeongli/index.html";
};

// 기본 FALLBACK HTML 생성기 (baseUrl을 동적으로 받기 위함)
const getFallbackHtml = (title: string = "공리와정리") => `<!DOCTYPE html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>`;

const getBaseHtml = () => {
  try {
    const indexPath = getIndexHtmlPath();
    if (fs.existsSync(indexPath)) {
      return fs.readFileSync(indexPath, "utf-8");
    }
  } catch (e) {
    console.error("Index HTML 읽기 실패:", e);
  }
  return getFallbackHtml();
};

const getBaseUrl = (req: Request) => {
  return env.FRONTEND_URL || `${req.protocol}://${req.get("host")}`;
};

// Tiptap JSON 구조에서 순수 텍스트만 추출하는 유틸리티
interface TiptapNode {
  type: string;
  text?: string;
  content?: TiptapNode[];
}

const extractTextFromTiptap = (contentStr: string): string => {
  try {
    const data = JSON.parse(contentStr);
    let text = "";
    
    const extract = (node: TiptapNode) => {
      if (node.type === "text" && node.text) {
        text += node.text;
      } else if (node.type === "paragraph" || node.type === "heading") {
        text += " "; // 문단이나 제목 뒤에 띄어쓰기 추가
      }
      if (Array.isArray(node.content)) {
        node.content.forEach(extract);
      }
    };
    
    extract(data);
    return text.trim().replace(/\s+/g, ' ');
  } catch {
    // 파싱 실패(일반 텍스트나 HTML일 경우) 대비
    return contentStr.replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' ');
  }
};

// 동적 SEO 라우팅 - News
router.get("/news/:id", async (req, res) => {
  const newsId = Number(req.params.id);
  if (isNaN(newsId)) return res.status(404).send("Not Found");

  const news = await prisma.news.findUnique({ where: { id: newsId } });
  if (!news) return res.status(404).send("Not Found");

  // HTML 파일 가져오기
  const html = getBaseHtml();

  // 썸네일 URL 생성 (상대 경로인 경우 절대 경로로 변환)
  const baseUrl = getBaseUrl(req);
  const imageUrl = news.thumbnail ? (news.thumbnail.startsWith("http") ? news.thumbnail : `${baseUrl}${news.thumbnail}`) : `${baseUrl}/assets/logo.png`; // TODO: 기본 이미지 설정

  // Tiptap JSON 구조에서 텍스트만 추출하여 150자로 자름
  const plainTextDescription = extractTextFromTiptap(news.content).substring(0, 150) || "공리정리 공지사항 및 소식";

  const injectedHtml = injectOgTags(html, {
    "og:title": `${news.title} | 공리정리`,
    "og:description": plainTextDescription,
    "description": plainTextDescription,
    "og:image": imageUrl,
    "twitter:card": "summary_large_image",
  });

  res.send(injectedHtml);
});

// 동적 SEO 라우팅 - Works
router.get("/works/:id", async (req, res) => {
  const workId = Number(req.params.id);
  if (isNaN(workId)) return res.status(404).send("Not Found");

  const work = await prisma.work.findUnique({ where: { id: workId } });
  if (!work) return res.status(404).send("Not Found");

  const html = getBaseHtml();
  const baseUrl = getBaseUrl(req);
  const imageUrl = work.thumb ? (work.thumb.startsWith("http") ? work.thumb : `${baseUrl}${work.thumb}`) : `${baseUrl}/assets/logo.png`;

  const injectedHtml = injectOgTags(html, {
    "og:title": `${work.title} | 공리와정리 작품`,
    "og:description": work.description || "공리와정리 작품",
    "description": work.description || "공리와정리 작품",
    "og:image": imageUrl,
    "twitter:card": "summary_large_image",
  });

  res.send(injectedHtml);
});

// 동적 SEO 라우팅 - Events
router.get("/events/:id", async (req, res) => {
  const eventId = Number(req.params.id);
  if (isNaN(eventId)) return res.status(404).send("Not Found");

  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) return res.status(404).send("Not Found");

  const html = getBaseHtml();
  const baseUrl = getBaseUrl(req);
  const imageUrl = event.thumb ? (event.thumb.startsWith("http") ? event.thumb : `${baseUrl}${event.thumb}`) : `${baseUrl}/assets/logo.png`;

  const injectedHtml = injectOgTags(html, {
    "og:title": `${event.title} | 동방 프로젝트 서클 공리와정리`,
    "og:description": `${event.date} - ${event.location}`,
    "description": `${event.date} - ${event.location}`,
    "og:image": imageUrl,
    "twitter:card": "summary_large_image",
  });

  res.send(injectedHtml);
});

export default router;