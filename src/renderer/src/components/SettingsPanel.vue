<template>
  <div class="space-y-5">
    <h2 class="text-lg font-bold text-gray-800">设置</h2>

    <!-- 小红书账号 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 class="text-sm font-medium text-gray-700 flex items-center gap-2">
        <span class="text-lg">📕</span> 小红书账号
      </h3>
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span :class="xhsLoggedIn ? 'text-green-500' : 'text-gray-300'">●</span>
          <span class="text-sm text-gray-600">{{ xhsLoggedIn ? '已登录' : '未登录' }}</span>
        </div>
        <button @click="doXhsLogin" :disabled="loggingIn"
                class="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                :class="xhsLoggedIn
                  ? 'border border-gray-300 text-gray-600 hover:bg-gray-50'
                  : 'bg-red-500 text-white hover:bg-red-600'">
          {{ loggingIn ? '登录中...' : (xhsLoggedIn ? '重新登录' : '扫码登录') }}
        </button>
        <button v-if="xhsLoggedIn" @click="doXhsCheck"
                class="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
          检查状态
        </button>
      </div>
      <p class="text-xs text-gray-400">首次登录会弹出 Chrome 浏览器窗口，请使用小红书 App 扫码登录</p>
    </div>

    <!-- 抖音账号 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 class="text-sm font-medium text-gray-700 flex items-center gap-2">
        <span class="text-lg">🎵</span> 抖音账号
      </h3>
      <div class="flex items-center gap-4">
        <div class="flex items-center gap-2">
          <span class="text-gray-300">●</span>
          <span class="text-sm text-gray-600">未登录</span>
        </div>
        <button class="px-4 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium hover:bg-gray-900">
          扫码登录
        </button>
      </div>
      <p class="text-xs text-gray-400">抖音登录功能开发中，敬请期待</p>
    </div>

    <!-- 推广配置 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
      <h3 class="text-sm font-medium text-gray-700">默认推广配置</h3>
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">目标城市</label>
          <input v-model="defaultCity" placeholder="北京"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">目标人群</label>
          <input v-model="defaultAudience" placeholder="女性"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">默认联系方式</label>
          <input v-model="defaultContact" placeholder="微信号 / 电话"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400" />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1.5">店铺名称</label>
          <input v-model="shopName" placeholder="你的店铺名称"
                 class="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-rose-400" />
        </div>
      </div>
      <button @click="saveSettings"
              class="px-4 py-2 bg-rose-500 text-white rounded-lg text-sm hover:bg-rose-600">
        保存设置
      </button>
    </div>

    <!-- 关于 -->
    <div class="bg-white rounded-xl border border-gray-200 p-5">
      <h3 class="text-sm font-medium text-gray-700 mb-3">关于智推宝</h3>
      <div class="text-xs text-gray-500 space-y-1">
        <p>版本：v{{ appVersion }}</p>
        <p>用途：抖音、小红书店铺/产品图文推广工具</p>
        <p>精准定位：北京女性用户群体</p>
        <p>技术栈：Electron + Vue 3 + Tailwind CSS</p>
        <p>SEO 引擎：claude-seo</p>
        <p>小红书自动化：xiaohongshu-skills</p>
        <p>视频生成：Pixelle-Video</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  'xhs-login-changed': [loggedIn: boolean]
}>()

const appVersion = __APP_VERSION__
const xhsLoggedIn = ref(false)
const loggingIn = ref(false)
const defaultCity = ref('北京')
const defaultAudience = ref('女性')
const defaultContact = ref('')
const shopName = ref('')

async function doXhsLogin() {
  loggingIn.value = true
  try {
    const result = await window.api?.xhsLogin()
    xhsLoggedIn.value = result?.ok ?? false
    emit('xhs-login-changed', xhsLoggedIn.value)
  } finally {
    loggingIn.value = false
  }
}

async function doXhsCheck() {
  const result = await window.api?.xhsCheckLogin()
  xhsLoggedIn.value = result?.loggedIn ?? false
  emit('xhs-login-changed', xhsLoggedIn.value)
}

function saveSettings() {
  localStorage.setItem('zhituibao_settings', JSON.stringify({
    defaultCity: defaultCity.value,
    defaultAudience: defaultAudience.value,
    defaultContact: defaultContact.value,
    shopName: shopName.value,
  }))
}

// Load saved settings
try {
  const saved = JSON.parse(localStorage.getItem('zhituibao_settings') || '{}')
  if (saved.defaultCity) defaultCity.value = saved.defaultCity
  if (saved.defaultAudience) defaultAudience.value = saved.defaultAudience
  if (saved.defaultContact) defaultContact.value = saved.defaultContact
  if (saved.shopName) shopName.value = saved.shopName
} catch {}
</script>
