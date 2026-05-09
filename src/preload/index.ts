import { contextBridge, ipcRenderer } from 'electron'

const api = {
  minimize: () => ipcRenderer.invoke('minimize'),
  maximize: () => ipcRenderer.invoke('maximize'),
  close: () => ipcRenderer.invoke('close'),

  getLogs: () => ipcRenderer.invoke('get-logs'),
  getStats: () => ipcRenderer.invoke('get-stats'),
  onNewLog: (cb: (log: { time: string; msg: string }) => void) => {
    const handler = (_e: Electron.IpcRendererEvent, log: { time: string; msg: string }) => cb(log)
    ipcRenderer.on('new-log', handler)
    return () => ipcRenderer.removeListener('new-log', handler)
  },

  // Xiaohongshu
  xhsCheckLogin: () => ipcRenderer.invoke('xhs-check-login'),
  xhsLogin: () => ipcRenderer.invoke('xhs-login'),
  xhsPublish: (data: any) => ipcRenderer.invoke('xhs-publish', data),
  xhsSearchFeeds: (keyword: string, sort?: string) => ipcRenderer.invoke('xhs-search-feeds', keyword, sort),
  xhsPostComment: (noteId: string, content: string) => ipcRenderer.invoke('xhs-post-comment', noteId, content),
  xhsLikeFeed: (noteId: string) => ipcRenderer.invoke('xhs-like-feed', noteId),

  // Content generation
  generateCopy: (params: any) => ipcRenderer.invoke('generate-copy', params),

  // SEO
  seoAudit: (url: string) => ipcRenderer.invoke('seo-audit', url),
  seoOptimize: (content: string, keywords: string[]) => ipcRenderer.invoke('seo-optimize', content, keywords),

  // Auto operations
  startAutoComment: (config: any) => ipcRenderer.invoke('start-auto-comment', config),
  startAutoReply: (config: any) => ipcRenderer.invoke('start-auto-reply', config),
  stopTask: () => ipcRenderer.invoke('stop-task'),

  // File
  pickImages: () => ipcRenderer.invoke('pick-images'),

  // History
  getPublishHistory: (page: number, size: number) => ipcRenderer.invoke('get-publish-history', page, size),
  getCommentHistory: (page: number, size: number) => ipcRenderer.invoke('get-comment-history', page, size),
}

contextBridge.exposeInMainWorld('api', api)
