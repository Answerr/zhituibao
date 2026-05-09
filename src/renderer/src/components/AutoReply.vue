<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">私信自动回复</h2>

    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <div class="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700">
        <p class="font-medium mb-1">💡 功能说明</p>
        <p>当有用户通过私信联系你时，系统将自动发送预设的店铺介绍和二维码图片，引导用户添加微信。</p>
      </div>

      <!-- 店铺介绍 -->
      <div>
        <label class="block text-xs text-gray-500 mb-1.5">店铺介绍（自动回复内容）</label>
        <textarea v-model="shopIntro" :disabled="running" rows="5"
                  placeholder="您好！感谢关注我们的店铺 ❤️&#10;&#10;🏪 店铺名称：XXX&#10;📍 地址：北京市朝阳区XXX&#10;📞 电话：138XXXX&#10;&#10;欢迎添加微信了解更多优惠信息！"
                  class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50 resize-none" />
      </div>

      <!-- 推荐加私信话术 -->
      <div>
        <label class="block text-xs text-gray-500 mb-1.5">引导话术（追加在回复末尾）</label>
        <input v-model="guidanceText" :disabled="running"
               placeholder="👆 扫码添加微信，获取独家优惠～"
               class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400 disabled:bg-gray-50" />
      </div>

      <!-- 二维码上传 -->
      <div>
        <label class="block text-xs text-gray-500 mb-1.5">微信二维码图片</label>
        <div class="flex items-center gap-4">
          <div v-if="qrcodePath"
               class="w-24 h-24 rounded-lg border border-gray-200 overflow-hidden relative group">
            <img :src="'file://' + qrcodePath" class="w-full h-full object-cover" />
            <button @click="qrcodePath = ''"
                    class="absolute inset-0 bg-black/40 text-white text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              移除
            </button>
          </div>
          <button @click="pickQrcode" :disabled="running"
                  class="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40">
            📷 上传二维码
          </button>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="flex gap-3">
        <button @click="doStart" :disabled="running || !shopIntro.trim()"
                class="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-lg text-sm font-medium hover:from-blue-600 hover:to-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2">
          <span v-if="running" class="spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
          {{ running ? '自动回复运行中...' : '📩 启动自动回复' }}
        </button>
        <button v-if="running" @click="doStop"
                class="px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          停止
        </button>
      </div>
    </div>

    <!-- 回复记录 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5">
      <h3 class="text-sm font-medium text-gray-700 mb-3">回复记录</h3>
      <div class="text-xs text-gray-400 text-center py-6">启动自动回复后，回复记录将显示在这里</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  start: []
  stop: []
}>()

const shopIntro = ref(`您好！感谢关注智推宝推荐的店铺 ❤️

🏪 我们提供最优质的产品和服务
📍 地址：北京市朝阳区
📞 联系方式：微信 zhituibao666

欢迎添加微信了解更多优惠信息！`)

const guidanceText = ref('👆 扫码添加微信，获取独家优惠～')
const qrcodePath = ref('')
const running = ref(false)

async function pickQrcode() {
  const result = await window.api?.pickImages()
  if (result?.ok && result.paths?.length) {
    qrcodePath.value = result.paths[0]
  }
}

async function doStart() {
  running.value = true
  emit('start')
  try {
    const fullReply = guidanceText.value
      ? `${shopIntro.value}\n\n${guidanceText.value}`
      : shopIntro.value

    await window.api?.startAutoReply({
      replyContent: fullReply,
      shopIntro: shopIntro.value,
      qrcodePath: qrcodePath.value || undefined,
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
