<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { ElMessage } from "element-plus";
import {
  fetchPlatformPosts,
  triggerPlatformSync,
  linkPlatformPost,
  unlinkPlatformPost,
  type PlatformPost,
} from "@/api/platformPosts";
import { fetchWorks, type WorkItem } from "@/api/works";

const posts = ref<PlatformPost[]>([]);
const works = ref<WorkItem[]>([]);
const isLoading = ref(false);
const isSyncing = ref(false);

// Filters & Search
const activePlatform = ref<"all" | "twitter" | "pixiv">("all");
const activeStatus = ref<"all" | "linked" | "unlinked">("all");
const searchQuery = ref("");

// Load posts and works
const loadData = async () => {
  isLoading.value = true;
  try {
    // Load works to populate dropdowns (fetch first 100 works)
    const worksRes = await fetchWorks(1, 100);
    works.value = worksRes.items;

    // Load all platform posts
    const params: any = {};
    if (activePlatform.value !== "all") params.platform = activePlatform.value;
    if (activeStatus.value === "unlinked") params.unlinked = true;

    const postsRes = await fetchPlatformPosts(params);
    posts.value = postsRes.items;
  } catch (error: any) {
    console.error("데이터 로드 실패:", error);
    ElMessage.error(error.message || "데이터를 불러오는 데 실패했습니다.");
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  loadData();
});

// Trigger crawler sync
const handleSync = async () => {
  isSyncing.value = true;
  ElMessage.info("외부 플랫폼 동기화를 시작합니다. 잠시만 기다려주세요...");
  try {
    const res = await triggerPlatformSync();
    if (res.success) {
      ElMessage.success({
        message: `동기화가 완료되었습니다!\n트위터: 새 포스트 ${res.twitter_new}개 수집\n픽시브: 새 포스트 ${res.pixiv_new}개 수집`,
        duration: 5000,
      });
      await loadData();
    }
  } catch (error: any) {
    console.error("동기화 실패:", error);
    ElMessage.error(error.message || "동기화 중 오류가 발생했습니다. 크롤러 서버 상태를 확인하세요.");
  } finally {
    isSyncing.value = false;
  }
};

// Handle link update
const handleLinkChange = async (post: PlatformPost, workId: number | null) => {
  try {
    if (workId === null || workId === 0) {
      // Unlink
      await unlinkPlatformPost(post.platform, post.post_id);
      ElMessage.success("포스트와 작품의 연동을 해제했습니다.");
    } else {
      // Link
      await linkPlatformPost(post.platform, post.post_id, workId);
      const targetWork = works.value.find((w) => w.id === workId);
      ElMessage.success(`[${targetWork?.title}] 작품에 포스트를 연결했습니다.`);
    }
    // Update local post state instead of full reload to prevent flicker
    post.work_id = workId;
  } catch (error: any) {
    console.error("연동 실패:", error);
    ElMessage.error(error.message || "연동 설정에 실패했습니다.");
    // Revert change
    loadData();
  }
};

// Client-side filtering for text search and "linked" status if API doesn't support it directly
const filteredPosts = computed(() => {
  return posts.value.filter((post) => {
    // 1. Status Filter
    if (activeStatus.value === "linked" && post.work_id === null) return false;
    if (activeStatus.value === "unlinked" && post.work_id !== null) return false;

    // 2. Search Query Filter
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase();
      const titleMatch = post.title?.toLowerCase().includes(q) || false;
      const idMatch = post.post_id.includes(q);
      return titleMatch || idMatch;
    }

    return true;
  });
});

// Construct original post URL
const getOriginalUrl = (post: PlatformPost) => {
  if (post.platform === "twitter") {
    return `https://twitter.com/i/status/${post.post_id}`;
  } else if (post.platform === "pixiv") {
    return `https://www.pixiv.net/artworks/${post.post_id}`;
  }
  return "#";
};
</script>

<template>
  <div class="platform-posts-view">
    <!-- Header Card -->
    <el-card class="header-card" shadow="never">
      <div class="header-content">
        <div>
          <h2>외부 플랫폼 포스트 연동</h2>
          <p class="description">
            트위터(X) 및 픽시브에서 크롤링한 포스트 목록을 확인하고 포트폴리오 작품(Work)에 연동합니다.
          </p>
        </div>
        <el-button type="primary" :loading="isSyncing" @click="handleSync">
          <el-icon><i-ep-refresh /></el-icon> &nbsp; 외부 플랫폼 동기화 실행
        </el-button>
      </div>
    </el-card>

    <!-- Filter Card -->
    <el-card class="filter-card" shadow="never">
      <div class="filters-container">
        <!-- Platform Filter -->
        <el-radio-group v-model="activePlatform" @change="loadData">
          <el-radio-button label="all">전체</el-radio-button>
          <el-radio-button label="twitter">Twitter</el-radio-button>
          <el-radio-button label="pixiv">Pixiv</el-radio-button>
        </el-radio-group>

        <!-- Link Status Filter -->
        <el-radio-group v-model="activeStatus">
          <el-radio-button label="all">전체 상태</el-radio-button>
          <el-radio-button label="linked">연동됨</el-radio-button>
          <el-radio-button label="unlinked">연동 대기</el-radio-button>
        </el-radio-group>

        <!-- Search Input -->
        <el-input
          v-model="searchQuery"
          placeholder="제목 또는 ID 검색..."
          clearable
          style="width: 280px"
        >
          <template #prefix>
            <el-icon><i-ep-search /></el-icon>
          </template>
        </el-input>
      </div>
    </el-card>

    <!-- Posts Grid -->
    <div v-loading="isLoading" class="posts-list-container">
      <el-row v-if="filteredPosts.length > 0" :gutter="20">
        <el-col
          v-for="post in filteredPosts"
          :key="post.id"
          :xs="24"
          :sm="12"
          :md="8"
          :lg="6"
          class="post-col"
        >
          <el-card class="post-card" :body-style="{ padding: '0px' }" shadow="hover">
            <!-- Card Image -->
            <div class="card-image-wrapper">
              <el-image
                :src="post.media_urls[0]"
                fit="cover"
                lazy
                class="post-image"
                :preview-src-list="post.media_urls"
                preview-teleported
              />
              <el-tag
                :type="post.platform === 'twitter' ? 'info' : 'primary'"
                class="platform-badge"
                effect="dark"
              >
                {{ post.platform === "twitter" ? "Twitter" : "Pixiv" }}
              </el-tag>
              <div v-if="post.media_urls.length > 1" class="image-count">
                +{{ post.media_urls.length - 1 }}
              </div>
            </div>

            <!-- Card Body -->
            <div class="card-body">
              <p class="post-title">{{ post.title || "(텍스트 없음)" }}</p>
              <div class="post-meta">
                <span class="post-date">
                  {{ new Date(post.posted_at).toLocaleDateString() }}
                </span>
                <el-link :href="getOriginalUrl(post)" target="_blank" type="primary" :underline="false">
                  원문 보기
                </el-link>
              </div>

              <el-divider style="margin: 12px 0" />

              <!-- Binding Select -->
              <div class="link-action">
                <span class="link-label">연동 작품:</span>
                <el-select
                  :model-value="post.work_id"
                  placeholder="연동 안 됨"
                  clearable
                  @change="(val: any) => handleLinkChange(post, val)"
                  style="width: 100%"
                >
                  <el-option :value="0" label="연결 없음" />
                  <el-option v-for="work in works" :key="work.id" :label="work.title" :value="work.id" />
                </el-select>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- Empty State -->
      <el-empty v-else description="크롤링된 포스트가 없거나 필터 조건에 맞는 항목이 없습니다.">
        <el-button v-if="posts.length === 0" type="primary" @click="handleSync">
          플랫폼 포스트 동기화하기
        </el-button>
      </el-empty>
    </div>
  </div>
</template>

<style scoped>
.platform-posts-view {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.header-card {
  border: 1px solid #ebeef5;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.header-content h2 {
  margin: 0 0 8px 0;
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.description {
  margin: 0;
  color: #909399;
  font-size: 14px;
}

.filters-container {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.posts-list-container {
  min-height: 200px;
}

.post-col {
  margin-bottom: 20px;
}

.post-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.card-image-wrapper {
  position: relative;
  height: 200px;
  background-color: #f5f7fa;
  overflow: hidden;
}

.post-image {
  width: 100%;
  height: 100%;
  cursor: pointer;
  transition: transform 0.3s;
}

.post-image:hover {
  transform: scale(1.05);
}

.platform-badge {
  position: absolute;
  top: 10px;
  left: 10px;
}

.image-count {
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  padding: 2px 6px;
  font-size: 12px;
  border-radius: 4px;
}

.card-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 1;
}

.post-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin: 0 0 10px 0;
  height: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-height: 1.4;
}

.post-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.post-date {
  font-size: 12px;
  color: #909399;
}

.link-action {
  display: flex;
  align-items: center;
  gap: 8px;
}

.link-label {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}
</style>
