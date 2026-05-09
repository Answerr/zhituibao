/// <reference types="vite/client" />

declare const __APP_VERSION__: string

interface Window {
  api: {
    minimize(): void
    maximize(): void
    close(): void
    getStats(): Promise<any>
    getLogs(): Promise<any[]>
    onNewLog(cb: (log: { time: string; msg: string }) => void): () => void

    // Xiaohongshu
    xhsCheckLogin(): Promise<{ ok: boolean; loggedIn: boolean }>
    xhsLogin(): Promise<{ ok: boolean; error?: string }>
    xhsPublish(data: any): Promise<{ ok: boolean; error?: string; noteId?: string }>
    xhsSearchFeeds(keyword: string, sort?: string): Promise<{ ok: boolean; feeds?: any[]; error?: string }>
    xhsPostComment(noteId: string, content: string): Promise<{ ok: boolean; error?: string }>
    xhsLikeFeed(noteId: string): Promise<{ ok: boolean; error?: string }>

    // Content Generation
    generateCopy(params: { keywords: string; platform: string; style: string; location?: string; contact?: string }): Promise<{ ok: boolean; content?: string; error?: string }>

    // SEO
    seoAudit(url: string): Promise<{ ok: boolean; report?: any; error?: string }>
    seoOptimize(content: string, keywords: string[]): Promise<{ ok: boolean; optimized?: string; suggestions?: string[]; error?: string }>

    // Auto operations
    startAutoComment(config: any): Promise<{ ok: boolean; error?: string }>
    startAutoReply(config: any): Promise<{ ok: boolean; error?: string }>
    stopTask(): Promise<void>

    // File
    pickImages(): Promise<{ ok: boolean; paths?: string[]; error?: string }>

    // DB
    getPublishHistory(page: number, size: number): Promise<any>
    getCommentHistory(page: number, size: number): Promise<any>
  }
}
