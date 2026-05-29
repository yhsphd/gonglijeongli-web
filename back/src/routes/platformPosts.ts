import { Router, Request, Response } from "express";
import axios from "axios";
import { env } from "../config/env";
import { requireAdmin } from "../middleware/auth";

const router = Router();

// Helper to make authorized requests to the Python crawler service
const crawlerApi = axios.create({
  baseURL: env.CRAWLER_SERVER_URL,
  headers: {
    "X-API-Key": env.CRAWLER_API_KEY,
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 seconds (crawling can take some time)
});

/**
 * GET /api/platform-posts
 * Public endpoint to retrieve crawled posts. Used by the Gallery view and Works portfolio view.
 * Query Parameters:
 *  - work_id: filter by linked work ID
 *  - platform: 'twitter' or 'pixiv'
 *  - unlinked: 'true' or 'false'
 */
router.get("/", async (req: Request, res: Response) => {
  // #swagger.tags = ['Platform Posts']
  // #swagger.summary = '크롤링된 플랫폼 포스트 목록 조회'
  try {
    const { work_id, platform, unlinked } = req.query;
    const params: Record<string, any> = {};

    if (work_id) params.work_id = parseInt(work_id as string);
    if (platform) params.platform = platform;
    if (unlinked === "true") params.unlinked = true;

    const response = await crawlerApi.get("/posts", { params });
    res.json(response.data);
  } catch (error: any) {
    console.error("GET /api/platform-posts error forwarding to crawler:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ message: "크롤러 서버가 작동하지 않고 있습니다." });
    } else {
      res.status(error.response?.status || 500).json({
        message: error.response?.data?.detail || "크롤링 데이터를 가져오는 데 실패했습니다.",
      });
    }
  }
});

/**
 * GET /api/platform-posts/artworks/:filename
 * Public endpoint to stream archived artwork images from the crawler.
 */
router.get("/artworks/:filename", async (req: Request, res: Response) => {
  // #swagger.tags = ['Platform Posts']
  // #swagger.summary = '아카이빙된 원본 작품 이미지 파일 조회'
  try {
    const { filename } = req.params;
    const response = await crawlerApi.get(`/artworks/${filename}`, {
      responseType: "stream",
    });
    const contentType = (response.headers["content-type"] as string) || "image/jpeg";
    res.setHeader("Content-Type", contentType);
    response.data.pipe(res);
  } catch (error: any) {
    console.error("GET /api/platform-posts/artworks error streaming image:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ message: "크롤러 서버가 작동하지 않고 있습니다." });
    } else {
      res.status(error.response?.status || 404).send("Artwork image not found");
    }
  }
});

/**
 * POST /api/platform-posts/sync
 * Admin only endpoint to trigger synchronization on the crawler.
 */
router.post("/sync", requireAdmin, async (req: Request, res: Response) => {
  // #swagger.tags = ['Platform Posts']
  // #swagger.summary = '크롤링 수동 실행 (관리자)'
  // #swagger.security = [{ "cookieAuth": [] }]
  try {
    const response = await crawlerApi.post("/sync", req.body);
    res.json(response.data);
  } catch (error: any) {
    console.error("POST /api/platform-posts/sync error forwarding to crawler:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ message: "크롤러 서버가 작동하지 않고 있습니다." });
    } else {
      res.status(error.response?.status || 500).json({
        message: error.response?.data?.detail || "크롤링 동기화 요청에 실패했습니다.",
      });
    }
  }
});

/**
 * POST /api/platform-posts/link
 * Admin only endpoint to link a platform post to a Work.
 */
router.post("/link", requireAdmin, async (req: Request, res: Response) => {
  // #swagger.tags = ['Platform Posts']
  // #swagger.summary = '포스트와 작품 연동 (관리자)'
  // #swagger.security = [{ "cookieAuth": [] }]
  try {
    const response = await crawlerApi.post("/link", req.body);
    res.json(response.data);
  } catch (error: any) {
    console.error("POST /api/platform-posts/link error forwarding to crawler:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ message: "크롤러 서버가 작동하지 않고 있습니다." });
    } else {
      res.status(error.response?.status || 500).json({
        message: error.response?.data?.detail || "연동 요청에 실패했습니다.",
      });
    }
  }
});

/**
 * POST /api/platform-posts/unlink
 * Admin only endpoint to unlink a platform post.
 */
router.post("/unlink", requireAdmin, async (req: Request, res: Response) => {
  // #swagger.tags = ['Platform Posts']
  // #swagger.summary = '포스트와 작품 연동 해제 (관리자)'
  // #swagger.security = [{ "cookieAuth": [] }]
  try {
    const response = await crawlerApi.post("/unlink", req.body);
    res.json(response.data);
  } catch (error: any) {
    console.error("POST /api/platform-posts/unlink error forwarding to crawler:", error.message);
    if (error.code === "ECONNREFUSED") {
      res.status(502).json({ message: "크롤러 서버가 작동하지 않고 있습니다." });
    } else {
      res.status(error.response?.status || 500).json({
        message: error.response?.data?.detail || "연동 해제 요청에 실패했습니다.",
      });
    }
  }
});

export default router;
export { crawlerApi }; // Export helper for use in other routes (like works)
