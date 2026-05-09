<template>
  <div class="h-screen flex flex-col bg-gray-100 overflow-hidden text-sm">

    <!-- 标题栏 -->
    <div class="drag-region flex items-center justify-between px-4 h-10 bg-gradient-to-r from-rose-500 to-pink-500 text-white">
      <div class="no-drag flex items-center gap-2">
        <span class="text-lg">🚀</span>
        <span class="font-bold tracking-wide">智推宝</span>
        <span class="text-xs opacity-70">v{{ appVersion }}</span>
      </div>
      <div class="flex items-center gap-3 no-drag">
        <span :class="isRunning ? 'text-green-200' : 'text-white/50'" class="text-xs">
          {{ isRunning ? '● 运行中' : '○ 空闲' }}
        </span>
        <button @click="win.minimize()" class="text-white/70 hover:text-white w-5 h-5 flex items-center justify-center">─</button>
        <button @click="win.maximize()" class="text-white/70 hover:text-white w-5 h-5 flex items-center justify-center">□</button>
        <button @click="win.close()" class="text-white/70 hover:text-red-200 w-5 h-5 flex items-center justify-center">✕</button>
      </div>
    </div>

    <!-- 正文区 -->
    <div class="flex-1 flex overflow-hidden">

      <!-- 左侧导航 -->
      <div class="w-48 bg-white border-r border-gray-200 flex flex-col py-2 shrink-0">
        <button v-for="item in navItems" :key="item.id"
                @click="currentTab = item.id"
                :class="['flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors mx-2 rounded-lg',
                         currentTab === item.id
                           ? 'bg-rose-50 text-rose-600 font-medium'
                           : 'text-gray-600 hover:bg-gray-50']">
          <span class="text-base">{{ item.icon }}</span>
          <span>{{ item.label }}</span>
        </button>

        <!-- 底部状态 -->
        <div class="mt-auto px-4 py-3 border-t border-gray-100">
          <div class="flex items-center gap-2 text-xs text-gray-400">
            <span :class="xhsLoggedIn ? 'text-green-500' : 'text-gray-300'">●</span>
            <span>小红书 {{ xhsLoggedIn ? '已登录' : '未登录' }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧内容 -->
      <div class="flex-1 overflow-y-auto p-5">

        <!-- 数据看板 -->
        <DashboardPage v-if="currentTab === 'dashboard'" />

        <!-- 文案生成 -->
        <ContentGenerator v-else-if="currentTab === 'content'"
          :is-running="isRunning"
          @generated="onCopyGenerated" />

        <!-- 图文发布 -->
        <PublishPanel v-else-if="currentTab === 'publish'"
          :is-running="isRunning"
          :generated-content="generatedContent"
          :generated-title="generatedTitle"
          @published="onPublished" />

        <!-- SEO 优化 -->
        <SEOPanel v-else-if="currentTab === 'seo'"
          :is-running="isRunning" />

        <!-- 自动评论 -->
        <AutoComment v-else-if="currentTab === 'comment'"
          :is-running="isRunning"
          @start="isRunning = true"
          @stop="isRunning = false" />

        <!-- 自动回复 -->
        <AutoReply v-else-if="currentTab === 'reply'"
          :is-running="isRunning"
          @start="isRunning = true"
          @stop="isRunning = false" />

        <!-- 设置 -->
        <SettingsPanel v-else-if="currentTab === 'settings'"
          @xhs-login-changed="v => xhsLoggedIn = v" />

      </div>
    </div>

    <!-- 底部日志栏 -->
    <div class="bg-white border-t border-gray-200">
      <div class="flex items-center justify-between px-4 py-1.5 border-b border-gray-100">
        <span class="text-xs text-gray-500">运行日志</span>
        <div class="flex gap-2">
          <button v-if="isRunning" @click="doStop"
                  class="text-xs text-red-500 hover:text-red-600">停止任务</button>
          <button @click="logs=[]" class="text-xs text-gray-400 hover:text-gray-600">清空</button>
        </div>
      </div>
      <div ref="logEl" class="h-28 overflow-y-auto px-4 py-1.5 font-mono text-xs space-y-0.5 bg-gray-50">
        <div v-if="!logs.length" class="text-gray-400">等待任务...</div>
        <div v-for="(l,i) in logs" :key="i" :class="logColor(l.msg)">
          <span class="text-gray-400 mr-2">{{ l.time }}</span>{{ l.msg }}
        </div>
      </div>
    </div>

    <!-- 提示条 -->
    <Transition name="fade">
      <div v-if="tip.show"
           class="fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg text-sm text-white z-50"
           :class="tip.ok ? 'bg-green-500' : 'bg-red-500'">
        {{ tip.msg }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import DashboardPage from './components/DashboardPage.vue'
import ContentGenerator from './components/ContentGenerator.vue'
import PublishPanel from './components/PublishPanel.vue'
import SEOPanel from './components/SEOPanel.vue'
import AutoComment from './components/AutoComment.vue'
import AutoReply from './components/AutoReply.vue'
import SettingsPanel from './components/SettingsPanel.vue'

const appVersion = __APP_VERSION__

const navItems = [
  { id: 'dashboard', icon: '📊', label: '数据看板' },
  { id: 'content',   icon: '✍️', label: '文案生成' },
  { id: 'publish',   icon: '📤', label: '图文发布' },
  { id: 'seo',       icon: '🔍', label: 'SEO优化' },
  { id: 'comment',   icon: '💬', label: '自动评论' },
  { id: 'reply',     icon: '📩', label: '私信回复' },
  { id: 'settings',  icon: '⚙️', label: '设置' },
]

const currentTab = ref('dashboard')
const isRunning = ref(false)
const xhsLoggedIn = ref(false)
const logs = ref<{ time: string; msg: string }[]>([])
const logEl = ref<HTMLDivElement>()
const generatedContent = ref('')
const generatedTitle = ref('')
const tip = reactive({ show: false, ok: true, msg: '' })

const win = {
  minimize: () => window.api?.minimize(),
  maximize: () => window.api?.maximize(),
  close: () => window.api?.close(),
}

function showTip(msg: string, ok = true) {
  Object.assign(tip, { show: true, ok, msg })
  setTimeout(() => tip.show = false, 3000)
}

function logColor(msg: string) {
  if (msg.includes('✓') || msg.includes('成功') || msg.includes('完成')) return 'text-green-600'
  if (msg.includes('✗') || msg.includes('失败') || msg.includes('错误')) return 'text-red-600'
  return 'text-gray-700'
}

function onCopyGenerated(data: { title: string; content: string }) {
  generatedTitle.value = data.title
  generatedContent.value = data.content
  showTip('文案已生成，可前往「图文发布」使用')
}

function onPublished() {
  showTip('发布成功！')
}

async function doStop() {
  await window.api?.stopTask()
  isRunning.value = false
  showTip('任务已停止')
}

let off: (() => void) | undefined

onMounted(async () => {
  const init = await window.api?.getLogs()
  if (init) logs.value = init

  off = window.api?.onNewLog(l => {
    logs.value.push(l)
    if (logs.value.length > 500) logs.value.shift()
    nextTick(() => { if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight })
  })

  const loginStatus = await window.api?.xhsCheckLogin()
  xhsLoggedIn.value = loginStatus?.loggedIn ?? false
})

onUnmounted(() => { off?.() })
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
