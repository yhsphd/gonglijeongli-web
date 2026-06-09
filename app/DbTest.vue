<template>
  <div>
    <h1>Prisma DB Test (News)</h1>
    <ul v-if="news && news.length">
      <li v-for="item in news" :key="item.id">
        <h3>{{ item.title }}</h3>
        <p>작성일: {{ item.date }} | 조회수: {{ item.views }} | 좋아요: {{ item.likes }}</p>
      </li>
    </ul>
    <p v-else>데이터가 없습니다. (시드 스크립트를 먼저 실행해 주세요)</p>
  </div>
</template>

<script setup>
const { data: news } = await useFetch("/api/dbtest");
</script>
