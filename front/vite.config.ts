import { fileURLToPath, URL } from "node:url";
import { execSync } from "node:child_process";

import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { ElementPlusResolver } from "unplugin-vue-components/resolvers";
import type { Plugin } from "vite";

// 로컬 테스트용 SEO 봇 프록시 플러그인 (Nginx map 블록 역할 모방)
const seoBotProxyPlugin = (): Plugin => ({
  name: "seo-bot-proxy",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const userAgent = req.headers["user-agent"] || "";
      const isBot = /twitterbot|facebookexternalhit|discordbot|slackbot|kakaotalk|yeti|naver|daum|googlebot/i.test(userAgent);

      // 크롤러 봇 인증 + API/정적 자산이 아닌 경로 접근 시 (예: /news/2)
      if (isBot && req.url && !req.url.startsWith("/api") && !req.url.startsWith("/uploads") && !req.url.startsWith("/@")) {
        // 요청 URL을 백엔드 SEO 라우터로 변경
        req.url = `/api/seo${req.url}`;
      }
      next();
    });
  },
});

// Get git commit hash and build time
let commitHash = "";
try {
  commitHash = execSync("git rev-parse --short HEAD").toString().trim();
} catch {
  commitHash = "unknown";
}
const buildTime = new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });

// https://vite.dev/config/
export default defineConfig({
  define: {
    __COMMIT_HASH__: JSON.stringify(commitHash),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  plugins: [
    vue(),
    vueDevTools(),
    seoBotProxyPlugin(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: true,
    allowedHosts: true,
    proxy: {
      // /api/* 요청을 백엔드 서버로 프록시
      // 프론트: /api/events → 백엔드: http://localhost:3000/api/events
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      // /uploads/* 요청도 백엔드 서버로 프록시 (업로드된 이미지 파일 서빙)
      "/uploads": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 5173,
  },
});
