<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">自动评论/点赞</h2>

    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <!-- 搜索关键词 -->
      <div>
        <label class="block text-xs text-gray-500 mb-1.5">搜索关键词 <span class="text-red-400">*</span></label>
        <input v-model="keyword" :disabled="running"
               placeholder="输入要搜索的关键词，系统将自动找到相关笔记并评论"
               class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
      </div>

      <!-- 评论模板 -->
      <div>
        <div class="flex items-center justify-between mb-1.5">
          <label class="text-xs text-gray-500">评论模板（随机选择）</label>
          <button @click="addTemplate" class="text-xs text-rose-500 hover:text-rose-600">+ 添加模板</button>
        </div>
        <div class="space-y-2">
          <div v-for="(_, i) in commentTemplates" :key="i" class="flex gap-2">
            <input v-model="commentTemplates[i]" :disabled="running"
                   :placeholder="`评论模板 ${i + 1}`"
                   class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
            <button @click="removeTemplate(i)" :disabled="running || commentTemplates.length <= 1"
                    class="px-2 text-gray-400 hover:text-red-500 disabled:opacity-30">×</button>
          </div>
        </div>
      </div>

      <!-- 配置 -->
      <div class="grid grid-cols-3 gap-4">
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">最大评论数</label>
          <input v-model.number="maxCount" :disabled="running" type="number" min="1" max="100"
                 class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">评论间隔（秒）</label>
          <input v-model.number="interval" :disabled="running" type="number" min="10" max="300"
                 class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
        </div>
        <div class="flex items-end">
          <label class="flex items-center gap-2 cursor-pointer select-none">
            <input type="checkbox" v-model="autoLike" :disabled="running" class="w-4 h-4 accent-rose-500" />
            <span class="text-sm text-gray-600">同时点赞</span>
          </label>
        </div>
      </div>

      <!-- 买家秀评论 -->
      <div class="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <label class="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" v-model="useBuyerShow" :disabled="running" class="w-4 h-4 accent-amber-500" />
          <span class="text-sm text-amber-700 font-medium">启用买家秀图片评论</span>
        </label>
        <p class="text-xs text-amber-600 mt-1 ml-6">自动生成真实风格的买家秀图片作为评论配图</p>
      </div>

      <!-- 操作按钮 -->
      <div class="flex gap-3">
        <button @click="doStart" :disabled="running || !keyword.trim()"
                class="px-6 py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white rounded-lg text-sm font-medium hover:from-rose-600 hover:to-pink-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2">
          <span v-if="running" class="spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
          {{ running ? `评论中... (${commented}/${maxCount})` : '🚀 开始自动评论' }}
        </button>
        <button v-if="running" @click="doStop"
                class="px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          停止
        </button>
      </div>
    </div>

    <!-- 评论历史 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5">
      <h3 class="text-sm font-medium text-gray-700 mb-3">评论记录</h3>
      <div v-if="!history.length" class="text-xs text-gray-400 text-center py-6">暂无评论记录</div>
      <div v-else class="space-y-2">
        <div v-for="(h, i) in history" :key="i"
             class="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg text-xs">
          <div class="flex items-center gap-3">
            <span class="text-green-500">✓</span>
            <span class="text-gray-600">{{ h.title }}</span>
          </div>
          <span class="text-gray-400">{{ h.time }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  start: []
  stop: []
}>()

const keyword = ref('')
const commentTemplates = ref([
  '好棒！已收藏 ❤️',
  '这个太好看了吧！求地址～',
  '姐妹推荐得好！下次去试试',
  '拍得好美！请问在哪里呀？',
])
const maxCount = ref(20)
const interval = ref(30)
const autoLike = ref(true)
const useBuyerShow = ref(false)
const running = ref(false)
const commented = ref(0)
const history = ref<{ title: string; time: string }[]>([])

function addTemplate() {
  commentTemplates.value.push('')
}

function removeTemplate(i: number) {
  commentTemplates.value.splice(i, 1)
}

async function doStart() {
  running.value = true
  commented.value = 0
  emit('start')
  try {
    await window.api?.startAutoComment({
      keyword: keyword.value,
      commentTemplates: commentTemplates.value.filter(t => t.trim()),
      maxCount: maxCount.value,
      interval: interval.value,
      autoLike: autoLike.value,
    })
  } finally {
    running.value = false
    emit('stop')
  }
}

async function doStop() {
  await window.api?.stopTask()
  running.value = false
  emit('stop')
}
</script>
