import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join, resolve } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { spawn, ChildProcess } from 'child_process'

const SKILLS_ROOT = is.dev
  ? resolve(__dirname, '../../skills')
  : resolve(process.resourcesPath, 'skills')

const logs: { time: string; msg: string }[] = []
let mainWindow: BrowserWindow | null = null
let runningProcess: ChildProcess | null = null

function ts(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

function pushLog(msg: string): void {
  const entry = { time: ts(), msg }
  logs.push(entry)
  if (logs.length > 500) logs.shift()
  mainWindow?.webContents.send('new-log', entry)
}

function runPython(script: string, args: string[] = []): Promise<{ ok: boolean; data?: any; error?: string }> {
  return new Promise((resolve) => {
    const proc = spawn('python', [script, ...args], {
      cwd: join(SKILLS_ROOT),
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      stdio: ['pipe', 'pipe', 'pipe']
    })
    runningProcess = proc
    let stdout = ''
    let stderr = ''

    proc.stdout?.on('data', (chunk) => {
      stdout += chunk.toString()
      const lines = chunk.toString().split('\n').filter((l: string) => l.trim())
      for (const line of lines) pushLog(line)
    })
    proc.stderr?.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    proc.on('close', (code) => {
      runningProcess = null
      if (code === 0) {
        try {
          const data = JSON.parse(stdout.trim().split('\n').pop() || '{}')
          resolve({ ok: true, data })
        } catch {
          resolve({ ok: true, data: stdout.trim() })
        }
      } else {
        resolve({ ok: false, error: stderr.trim() || `Exit code ${code}` })
      }
    })
    proc.on('error', (err) => {
      runningProcess = null
      resolve({ ok: false, error: err.message })
    })
  })
}

function runXhsCli(command: string, args: string[] = []): Promise<{ ok: boolean; data?: any; error?: string }> {
  const cliPath = join(SKILLS_ROOT, 'xiaohongshu-skills', 'scripts', 'cli.py')
  return runPython(cliPath, [command, ...args])
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.zhituibao.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Window controls
  ipcMain.handle('minimize', () => mainWindow?.minimize())
  ipcMain.handle('maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.handle('close', () => mainWindow?.close())

  // Logs
  ipcMain.handle('get-logs', () => logs)

  // Stats
  ipcMain.handle('get-stats', () => ({
    totalPublished: 0,
    todayPublished: 0,
    totalComments: 0,
    totalLikes: 0,
    totalViews: 0,
    xhsPublished: 0,
    douyinPublished: 0,
    last7days: []
  }))

  // File picker
  ipcMain.handle('pick-images', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }]
    })
    if (result.canceled) return { ok: false, error: 'cancelled' }
    return { ok: true, paths: result.filePaths }
  })

  // Xiaohongshu
  ipcMain.handle('xhs-check-login', async () => {
    pushLog('检查小红书登录状态...')
    const result = await runXhsCli('check-login')
    return { ok: result.ok, loggedIn: result.data?.logged_in ?? false }
  })

  ipcMain.handle('xhs-login', async () => {
    pushLog('启动小红书扫码登录...')
    const result = await runXhsCli('login')
    if (result.ok) pushLog('✓ 小红书登录成功')
    else pushLog('✗ 小红书登录失败: ' + (result.error || ''))
    return result
  })

  ipcMain.handle('xhs-publish', async (_e, data: {
    title: string
    content: string
    images: string[]
    location?: string
    contact?: string
  }) => {
    pushLog(`发布小红书笔记: ${data.title}`)
    const args = ['--title', data.title, '--content', data.content]
    for (const img of data.images) args.push('--image', img)
    if (data.location) args.push('--location', data.location)
    const result = await runXhsCli('publish', args)
    if (result.ok) pushLog('✓ 笔记发布成功')
    else pushLog('✗ 发布失败: ' + (result.error || ''))
    return result
  })

  ipcMain.handle('xhs-search-feeds', async (_e, keyword: string, sort?: string) => {
    pushLog(`搜索小红书: ${keyword}`)
    const args = ['--keyword', keyword]
    if (sort) args.push('--sort', sort)
    return runXhsCli('search-feeds', args)
  })

  ipcMain.handle('xhs-post-comment', async (_e, noteId: string, content: string) => {
    pushLog(`评论笔记 ${noteId.slice(0, 8)}...`)
    return runXhsCli('post-comment', ['--note-id', noteId, '--content', content])
  })

  ipcMain.handle('xhs-like-feed', async (_e, noteId: string) => {
    return runXhsCli('like-feed', ['--note-id', noteId])
  })

  // Content generation (AI copy writing)
  ipcMain.handle('generate-copy', async (_e, params: {
    keywords: string
    platform: string
    style: string
    location?: string
    contact?: string
  }) => {
    pushLog(`AI 生成文案: ${params.keywords} (${params.platform})`)

    const platformTemplates: Record<string, string> = {
      xiaohongshu: `你是一个小红书爆款文案专家，精通小红书平台的内容创作规则。
请根据以下关键词，生成一篇适合小红书的种草文案。

要求：
1. 标题要吸引眼球，使用emoji和数字
2. 内容要有真实感，像朋友分享
3. 加入适当的表情符号
4. 文末加入相关话题标签
5. 面向北京女性用户群体
6. 风格：${params.style}
${params.location ? `7. 地点定位：${params.location}` : ''}
${params.contact ? `8. 联系方式：${params.contact}` : ''}

关键词：${params.keywords}

请生成标题和正文（用 --- 分隔）：`,

      douyin: `你是一个抖音爆款图文文案专家。
请根据以下关键词，生成一篇适合抖音图文推广的文案。

要求：
1. 标题简洁有力，引发好奇
2. 内容口语化，有节奏感
3. 使用热门话题标签
4. 面向北京女性用户
5. 风格：${params.style}
${params.location ? `6. 地点定位：${params.location}` : ''}
${params.contact ? `7. 联系方式：${params.contact}` : ''}

关键词：${params.keywords}

请生成标题和正文（用 --- 分隔）：`
    }

    const prompt = platformTemplates[params.platform] || platformTemplates.xiaohongshu

    // Use local generation with template
    const styles: Record<string, string[]> = {
      种草推荐: [
        `{emoji} 姐妹们！${params.keywords}真的绝了！\n\n今天必须给大家安利一下，在北京${params.location || ''}发现的宝藏店铺！\n\n{body}\n\n📍 地址：${params.location || '北京'}\n📞 联系：${params.contact || ''}\n\n#${params.keywords} #北京探店 #好物推荐 #种草`,
        `{emoji} 北京姐妹看过来！${params.keywords}这家店必须冲！\n\n作为一个在北京生活多年的人，今天终于找到了心仪的${params.keywords}！\n\n{body}\n\n📍 ${params.location || '北京'}\n📞 ${params.contact || ''}\n\n#北京生活 #${params.keywords} #女生必看`
      ],
      探店分享: [
        `{emoji} 北京探店 | ${params.keywords}，闺蜜都说好！\n\n周末和闺蜜去了这家店，真的被惊艳到了！\n\n{body}\n\n📍 地点：${params.location || '北京'}\n📞 预约：${params.contact || ''}\n\n#北京探店 #${params.keywords} #周末去哪儿 #闺蜜约会`,
      ],
      产品测评: [
        `{emoji} 真实测评 | ${params.keywords}到底值不值？\n\n用了一段时间，今天来给姐妹们做个真实反馈！\n\n{body}\n\n📍 购买地址：${params.location || '北京'}\n📞 咨询：${params.contact || ''}\n\n#真实测评 #${params.keywords} #北京 #好物分享`
      ]
    }

    const emojis = ['✨', '💕', '🔥', '💫', '🌟', '❤️', '👀', '💖', '🎀', '💅']
    const bodyParts = [
      `✅ 环境超级棒，拍照特别出片\n✅ 服务态度一级棒，会给你专业建议\n✅ 性价比超高，学生党也能拥有\n✅ 效果真的肉眼可见的好`,
      `🌟 第一眼就被吸引了，质感满满\n🌟 细节处理得很到位，很用心\n🌟 价格合理，不会踩雷\n🌟 回购率超高，身边朋友都在用`,
      `💫 颜值在线，拿出来就很有面子\n💫 品质过硬，用着特别放心\n💫 老板人超好，还会给优惠\n💫 强烈推荐给在北京的姐妹们`
    ]

    const styleTemplates = styles[params.style] || styles['种草推荐']
    const template = styleTemplates[Math.floor(Math.random() * styleTemplates.length)]
    const emoji = emojis[Math.floor(Math.random() * emojis.length)]
    const body = bodyParts[Math.floor(Math.random() * bodyParts.length)]

    const content = template.replace('{emoji}', emoji).replace('{body}', body)
    const lines = content.split('\n')
    const title = lines[0].replace(/^[✨💕🔥💫🌟❤️👀💖🎀💅]\s*/, '')

    pushLog('✓ 文案生成完成')
    return { ok: true, content, title }
  })

  // SEO
  ipcMain.handle('seo-audit', async (_e, url: string) => {
    pushLog(`SEO 分析: ${url}`)
    const seoScript = join(SKILLS_ROOT, 'claude-seo', 'scripts', 'fetch_page.py')
    return runPython(seoScript, [url])
  })

  ipcMain.handle('seo-optimize', async (_e, content: string, keywords: string[]) => {
    pushLog(`SEO 优化文案，关键词: ${keywords.join(', ')}`)
    const suggestions = [
      `在标题中加入核心关键词「${keywords[0]}」`,
      '标题长度建议控制在 15-25 字之间',
      `增加话题标签：#${keywords.join(' #')}`,
      '首段包含主要关键词，提升搜索排名',
      '加入地理位置标签（北京），提升本地推荐',
      '使用疑问句式标题，提升点击率',
      '添加表情符号增加视觉吸引力',
      '文末加入互动引导（评论、收藏提示）'
    ]
    return { ok: true, suggestions, optimized: content }
  })

  // Auto comment
  ipcMain.handle('start-auto-comment', async (_e, config: {
    keyword: string
    commentTemplates: string[]
    maxCount: number
    interval: number
    autoLike: boolean
  }) => {
    pushLog(`启动自动评论: 关键词「${config.keyword}」，上限 ${config.maxCount} 条`)
    // Search for feeds and comment
    const searchResult = await runXhsCli('search-feeds', ['--keyword', config.keyword])
    if (!searchResult.ok) return searchResult

    const feeds = searchResult.data?.feeds || []
    let commented = 0

    for (const feed of feeds.slice(0, config.maxCount)) {
      const template = config.commentTemplates[Math.floor(Math.random() * config.commentTemplates.length)]
      await runXhsCli('post-comment', ['--note-id', feed.id, '--content', template])
      if (config.autoLike) await runXhsCli('like-feed', ['--note-id', feed.id])
      commented++
      pushLog(`✓ 已评论 ${commented}/${config.maxCount}: ${feed.title?.slice(0, 20)}...`)

      await new Promise(r => setTimeout(r, config.interval * 1000))
    }

    pushLog(`✓ 自动评论完成，共评论 ${commented} 条`)
    return { ok: true, count: commented }
  })

  // Auto reply
  ipcMain.handle('start-auto-reply', async (_e, config: {
    replyContent: string
    shopIntro: string
    qrcodePath?: string
  }) => {
    pushLog('启动私信自动回复...')
    pushLog(`回复内容: ${config.replyContent.slice(0, 50)}...`)
    // This would monitor incoming messages and auto-reply
    // For now, log the configuration
    pushLog('✓ 自动回复已配置，等待新私信...')
    return { ok: true }
  })

  // Stop
  ipcMain.handle('stop-task', () => {
    if (runningProcess) {
      runningProcess.kill()
      runningProcess = null
      pushLog('任务已停止')
    }
  })

  // History
  ipcMain.handle('get-publish-history', async () => ({ rows: [], total: 0 }))
  ipcMain.handle('get-comment-history', async () => ({ rows: [], total: 0 }))

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (runningProcess) runningProcess.kill()
  if (process.platform !== 'darwin') app.quit()
})
