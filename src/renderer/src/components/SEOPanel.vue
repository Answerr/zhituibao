<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">SEO 优化</h2>

    <!-- SEO 分析 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 class="text-sm font-medium text-gray-700">内容 SEO 分析</h3>

      <div>
        <label class="block text-xs text-gray-500 mb-1.5">待优化文案</label>
        <textarea v-model="content" rows="5" :disabled="analyzing"
                  placeholder="粘贴你的文案内容，AI 将分析并给出 SEO 优化建议..."
                  class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50 resize-none" />
      </div>

      <div>
        <label class="block text-xs text-gray-500 mb-1.5">目标关键词（逗号分隔）</label>
        <input v-model="keywordsInput" :disabled="analyzing"
               placeholder="例如：北京美甲, 美甲推荐, 北京探店"
               class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
      </div>

      <button @click="doAnalyze" :disabled="analyzing || !content.trim()"
              class="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg text-sm font-medium hover:from-blue-600 hover:to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2">
        <span v-if="analyzing" class="spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
        {{ analyzing ? '分析中...' : '🔍 分析并优化' }}
      </button>
    </div>

    <!-- 优化建议 -->
    <div v-if="suggestions.length" class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 class="text-sm font-medium text-gray-700">优化建议</h3>
      <div class="space-y-2">
        <div v-for="(s, i) in suggestions" :key="i"
             class="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
          <span class="w-6 h-6 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center shrink-0 mt-0.5">{{ i + 1 }}</span>
          <span class="text-sm text-gray-700">{{ s }}</span>
        </div>
      </div>
    </div>

    <!-- SEO 策略指南 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
      <h3 class="text-sm font-medium text-gray-700">排名提升策略</h3>
      <div class="grid grid-cols-2 gap-3">
        <div v-for="tip in seoTips" :key="tip.title"
             class="p-3 border border-gray-100 rounded-lg">
          <div class="flex items-center gap-2 mb-1">
            <span>{{ tip.icon }}</span>
            <span class="text-sm font-medium text-gray-700">{{ tip.title }}</span>
          </div>
          <p class="text-xs text-gray-500 leading-relaxed">{{ tip.desc }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ isRunning: boolean }>()

const content = ref('')
const keywordsInput = ref('')
const analyzing = ref(false)
const suggestions = ref<string[]>([])

const seoTips = [
  { icon: '🏷️', title: '标题关键词', desc: '标题前 10 个字包含核心关键词，使用数字和 emoji 提升点击率' },
  { icon: '📝', title: '内容密度', desc: '正文中自然融入 3-5 次关键词，避免堆砌，保持阅读流畅' },
  { icon: '#️⃣', title: '话题标签', desc: '使用 5-10 个相关话题标签，混合热门标签和长尾标签' },
  { icon: '📍', title: '地理定位', desc: '添加精确定位（北京+区域），提升本地搜索排名和推荐权重' },
  { icon: '⏰', title: '发布时间', desc: '北京女性活跃时段：午休12:00-13:30、晚间20:00-22:00' },
  { icon: '💬', title: '互动引导', desc: '文末加入评论引导语，提升互动率，间接提升搜索排名' },
  { icon: '🖼️', title: '图片优化', desc: '首图高质量，尺寸 3:4 竖版，添加文字标题覆盖' },
  { icon: '🔄', title: '持续更新', desc: '保持稳定更新频率（每天 1-3 篇），提升账号权重' },
]

async function doAnalyze() {
  analyzing.value = true
  suggestions.value = []
  try {
    const keywords = keywordsInput.value.split(/[,，]/).map(k => k.trim()).filter(Boolean)
    const r = await window.api?.seoOptimize(content.value, keywords)
    if (r?.ok && r.suggestions) {
      suggestions.value = r.suggestions
    }
  } finally {
    analyzing.value = false
  }
}
</script>
