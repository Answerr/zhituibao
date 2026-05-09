<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">AI 爆款文案生成</h2>

    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <!-- 关键词输入 -->
      <div>
        <label class="block text-xs text-gray-500 mb-1.5">推广关键词 <span class="text-red-400">*</span></label>
        <input v-model="keywords" :disabled="generating"
               placeholder="例如：美甲店、瑜伽馆、烘焙工作室、美容院..."
               class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
      </div>

      <!-- 平台选择 -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">发布平台</label>
          <div class="flex gap-2">
            <label v-for="p in platforms" :key="p.value"
                   :class="['flex items-center gap-2 px-4 py-2.5 rounded-lg border cursor-pointer transition-colors',
                            platform === p.value ? 'border-rose-400 bg-rose-50 text-rose-600' : 'border-gray-200 hover:bg-gray-50']">
              <input type="radio" v-model="platform" :value="p.value" class="hidden" />
              <span>{{ p.icon }}</span>
              <span class="text-sm">{{ p.label }}</span>
            </label>
          </div>
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">文案风格</label>
          <select v-model="style" :disabled="generating"
                  class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400">
            <option value="种草推荐">种草推荐</option>
            <option value="探店分享">探店分享</option>
            <option value="产品测评">产品测评</option>
          </select>
        </div>
      </div>

      <!-- 定位和联系方式 -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">店铺定位/地址</label>
          <input v-model="location" :disabled="generating"
                 placeholder="例如：北京市朝阳区三里屯太古里"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">联系方式</label>
          <input v-model="contact" :disabled="generating"
                 placeholder="例如：微信 zhituibao666 / 电话 138xxxx"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
        </div>
      </div>

      <!-- 生成按钮 -->
      <div class="flex gap-3">
        <button @click="doGenerate" :disabled="generating || !keywords.trim()"
                class="px-6 py-2.5 bg-gradient-to-r from-rose-500 to-pink-500 text-white rounded-lg text-sm font-medium hover:from-rose-600 hover:to-pink-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2">
          <span v-if="generating" class="spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
          {{ generating ? '生成中...' : '🚀 一键生成爆款文案' }}
        </button>
        <button v-if="result" @click="regenerate"
                class="px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          🔄 重新生成
        </button>
      </div>
    </div>

    <!-- 生成结果 -->
    <div v-if="result" class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-medium text-gray-700">生成结果</h3>
        <div class="flex gap-2">
          <button @click="copyToClipboard" class="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600">
            📋 复制文案
          </button>
          <button @click="sendToPublish" class="text-xs px-3 py-1.5 rounded-lg bg-rose-500 text-white hover:bg-rose-600">
            📤 去发布
          </button>
        </div>
      </div>
      <div class="bg-gray-50 rounded-lg p-4 whitespace-pre-wrap text-sm text-gray-800 leading-relaxed border border-gray-100">{{ result }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  generated: [data: { title: string; content: string }]
}>()

const keywords = ref('')
const platform = ref('xiaohongshu')
const style = ref('种草推荐')
const location = ref('北京')
const contact = ref('')
const generating = ref(false)
const result = ref('')
const resultTitle = ref('')

const platforms = [
  { value: 'xiaohongshu', icon: '📕', label: '小红书' },
  { value: 'douyin', icon: '🎵', label: '抖音' },
]

async function doGenerate() {
  generating.value = true
  result.value = ''
  try {
    const r = await window.api?.generateCopy({
      keywords: keywords.value,
      platform: platform.value,
      style: style.value,
      location: location.value || undefined,
      contact: contact.value || undefined,
    })
    if (r?.ok) {
      result.value = r.content || ''
      resultTitle.value = r.title || ''
    }
  } finally {
    generating.value = false
  }
}

function regenerate() {
  doGenerate()
}

function copyToClipboard() {
  navigator.clipboard.writeText(result.value)
}

function sendToPublish() {
  emit('generated', { title: resultTitle.value, content: result.value })
}
</script>
