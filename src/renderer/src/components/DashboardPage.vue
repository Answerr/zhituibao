<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">数据看板</h2>

    <!-- KPI 卡片 -->
    <div class="grid grid-cols-4 gap-4">
      <div v-for="kpi in kpis" :key="kpi.label"
           class="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
        <div class="flex items-center justify-between mb-3">
          <span class="text-2xl">{{ kpi.icon }}</span>
          <span class="text-xs px-2 py-0.5 rounded-full"
                :class="kpi.trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'">
            {{ kpi.trend >= 0 ? '+' : '' }}{{ kpi.trend }}%
          </span>
        </div>
        <div class="text-2xl font-bold text-gray-800">{{ kpi.value.toLocaleString() }}</div>
        <div class="text-xs text-gray-400 mt-1">{{ kpi.label }}</div>
      </div>
    </div>

    <!-- 平台分布 -->
    <div class="grid grid-cols-2 gap-4">
      <div class="bg-white rounded-xl border border-gray-200 p-5">
        <h3 class="text-sm font-medium text-gray-600 mb-4">平台发布统计</h3>
        <div class="space-y-3">
          <div class="flex items-center gap-3">
            <span class="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center text-base">📕</span>
            <div class="flex-1">
              <div class="flex justify-between text-xs mb-1">
                <span class="text-gray-600">小红书</span>
                <span class="font-medium text-gray-800">{{ stats.xhsPublished }}</span>
              </div>
              <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div class="h-full bg-red-400 rounded-full transition-all"
                     :style="{ width: barWidth(stats.xhsPublished) }" />
              </div>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <span class="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-base">🎵</span>
            <div class="flex-1">
              <div class="flex justify-between text-xs mb-1">
                <span class="text-gray-600">抖音</span>
                <span class="font-medium text-gray-800">{{ stats.douyinPublished }}</span>
              </div>
              <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div class="h-full bg-gray-700 rounded-full transition-all"
                     :style="{ width: barWidth(stats.douyinPublished) }" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-gray-200 p-5">
        <h3 class="text-sm font-medium text-gray-600 mb-4">互动数据</h3>
        <div class="grid grid-cols-2 gap-4">
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <div class="text-xl font-bold text-rose-500">{{ stats.totalComments }}</div>
            <div class="text-xs text-gray-400 mt-1">评论数</div>
          </div>
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <div class="text-xl font-bold text-pink-500">{{ stats.totalLikes }}</div>
            <div class="text-xs text-gray-400 mt-1">点赞数</div>
          </div>
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <div class="text-xl font-bold text-purple-500">{{ stats.totalViews }}</div>
            <div class="text-xs text-gray-400 mt-1">浏览量</div>
          </div>
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <div class="text-xl font-bold text-blue-500">{{ stats.todayPublished }}</div>
            <div class="text-xs text-gray-400 mt-1">今日发布</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 快速操作 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5">
      <h3 class="text-sm font-medium text-gray-600 mb-3">精准定位</h3>
      <div class="flex items-center gap-3 text-xs">
        <span class="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-full font-medium">📍 北京</span>
        <span class="px-3 py-1.5 bg-pink-50 text-pink-600 rounded-full font-medium">👩 女性用户</span>
        <span class="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-full font-medium">📕 小红书</span>
        <span class="px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full font-medium">🎵 抖音</span>
        <span class="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full font-medium">🖼️ 图文推广</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

const stats = reactive({
  totalPublished: 0,
  todayPublished: 0,
  totalComments: 0,
  totalLikes: 0,
  totalViews: 0,
  xhsPublished: 0,
  douyinPublished: 0,
})

const kpis = ref([
  { icon: '📤', label: '总发布量', value: 0, trend: 0 },
  { icon: '👁️', label: '总浏览量', value: 0, trend: 0 },
  { icon: '💬', label: '总评论数', value: 0, trend: 0 },
  { icon: '❤️', label: '总点赞数', value: 0, trend: 0 },
])

function barWidth(value: number) {
  const max = Math.max(stats.xhsPublished, stats.douyinPublished, 1)
  return `${(value / max) * 100}%`
}

async function refresh() {
  const s = await window.api?.getStats()
  if (s) {
    Object.assign(stats, s)
    kpis.value[0].value = s.totalPublished
    kpis.value[1].value = s.totalViews
    kpis.value[2].value = s.totalComments
    kpis.value[3].value = s.totalLikes
  }
}

onMounted(refresh)
</script>
