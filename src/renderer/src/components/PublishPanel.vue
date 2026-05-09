<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">图文发布</h2>

    <div class="grid grid-cols-2 gap-5">
      <!-- 左侧：编辑区 -->
      <div class="space-y-4">
        <!-- 平台选择 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
          <label class="block text-xs text-gray-500 mb-2">发布平台</label>
          <div class="flex gap-2">
            <label v-for="p in platforms" :key="p.value"
                   :class="['flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition-all',
                            selectedPlatforms.includes(p.value)
                              ? 'border-rose-400 bg-rose-50 text-rose-600 shadow-sm'
                              : 'border-gray-200 hover:bg-gray-50']">
              <input type="checkbox" v-model="selectedPlatforms" :value="p.value" class="hidden" />
              <span>{{ p.icon }}</span>
              <span class="text-sm">{{ p.label }}</span>
            </label>
          </div>
        </div>

        <!-- 标题 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
          <label class="block text-xs text-gray-500 mb-1.5">笔记标题 <span class="text-red-400">*</span></label>
          <input v-model="title" :disabled="publishing"
                 placeholder="输入吸引眼球的标题..."
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
          <div class="text-xs text-gray-400 mt-1 text-right">{{ title.length }}/25</div>
        </div>

        <!-- 正文 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
          <label class="block text-xs text-gray-500 mb-1.5">正文内容 <span class="text-red-400">*</span></label>
          <textarea v-model="content" :disabled="publishing" rows="8"
                    placeholder="输入推广文案内容..."
                    class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50 resize-none" />
        </div>

        <!-- 定位和联系 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-gray-500 mb-1.5">📍 定位地址</label>
              <input v-model="location" :disabled="publishing"
                     placeholder="北京市朝阳区..."
                     class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
            </div>
            <div>
              <label class="block text-xs text-gray-500 mb-1.5">📞 联系方式</label>
              <input v-model="contactInfo" :disabled="publishing"
                     placeholder="微信/电话..."
                     class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：图片上传 + 预览 -->
      <div class="space-y-4">
        <!-- 图片上传 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
          <div class="flex items-center justify-between mb-3">
            <label class="text-xs text-gray-500">产品/店铺照片 <span class="text-red-400">*</span></label>
            <span class="text-xs text-gray-400">{{ images.length }}/9 张</span>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div v-for="(img, i) in images" :key="i"
                 class="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group">
              <img :src="'file://' + img" class="w-full h-full object-cover" />
              <button @click="removeImage(i)"
                      class="absolute top-1 right-1 w-5 h-5 bg-black/50 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                ×
              </button>
            </div>
            <button v-if="images.length < 9" @click="pickImages"
                    class="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-rose-400 hover:text-rose-400 transition-colors">
              <span class="text-2xl">+</span>
              <span class="text-xs mt-1">添加图片</span>
            </button>
          </div>
        </div>

        <!-- 预览卡片 -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
          <h3 class="text-xs text-gray-500 mb-3">发布预览</h3>
          <div class="border border-gray-100 rounded-lg overflow-hidden">
            <div v-if="images.length" class="aspect-video bg-gray-100">
              <img :src="'file://' + images[0]" class="w-full h-full object-cover" />
            </div>
            <div class="p-3">
              <div class="font-medium text-sm text-gray-800 mb-1">{{ title || '标题预览...' }}</div>
              <div class="text-xs text-gray-500 line-clamp-3">{{ content || '正文预览...' }}</div>
              <div v-if="location" class="text-xs text-blue-500 mt-2">📍 {{ location }}</div>
            </div>
          </div>
        </div>

        <!-- 发布按钮 -->
        <button @click="doPublish" :disabled="publishing || !canPublish"
                class="w-full py-3 bg-gradient-to-r from-rose-500 to-pink-500 text-white rounded-xl text-sm font-bold hover:from-rose-600 hover:to-pink-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
          <span v-if="publishing" class="spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
          {{ publishing ? '发布中...' : '🚀 一键发布' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = defineProps<{
  isRunning: boolean
  generatedContent?: string
  generatedTitle?: string
}>()

const emit = defineEmits<{ published: [] }>()

const platforms = [
  { value: 'xiaohongshu', icon: '📕', label: '小红书' },
  { value: 'douyin', icon: '🎵', label: '抖音' },
]

const selectedPlatforms = ref(['xiaohongshu'])
const title = ref('')
const content = ref('')
const location = ref('北京')
const contactInfo = ref('')
const images = ref<string[]>([])
const publishing = ref(false)

const canPublish = computed(() =>
  title.value.trim() &&
  content.value.trim() &&
  images.value.length > 0 &&
  selectedPlatforms.value.length > 0
)

watch(() => props.generatedContent, (v) => { if (v) content.value = v })
watch(() => props.generatedTitle, (v) => { if (v) title.value = v })

async function pickImages() {
  const result = await window.api?.pickImages()
  if (result?.ok && result.paths) {
    const remaining = 9 - images.value.length
    images.value.push(...result.paths.slice(0, remaining))
  }
}

function removeImage(i: number) {
  images.value.splice(i, 1)
}

async function doPublish() {
  publishing.value = true
  try {
    for (const platform of selectedPlatforms.value) {
      if (platform === 'xiaohongshu') {
        const finalContent = contactInfo.value
          ? `${content.value}\n\n📞 ${contactInfo.value}`
          : content.value

        await window.api?.xhsPublish({
          title: title.value,
          content: finalContent,
          images: images.value,
          location: location.value || undefined,
          contact: contactInfo.value || undefined,
        })
      }
    }
    emit('published')
  } finally {
    publishing.value = false
  }
}
</script>
