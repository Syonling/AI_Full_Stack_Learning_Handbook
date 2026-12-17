import { defineConfig } from 'vitepress'

// GitHub Pages 项目站点部署在 /<仓库名>/ 路径下。
// deploy.yml 会自动注入 DOCS_BASE=/<仓库名>/；本地开发默认 '/'，无需任何修改。
const base = process.env.DOCS_BASE || '/'

export default defineConfig({
  lang: 'zh-CN',
  title: 'AI 全栈学习手册',
  description:
    'FastAPI · SQLite · Python 后端 · AI Agent —— 0 基础全栈学习系统（教程 + 速查 + 实践）',
  base,

  // docs/ 正文保留了指向站点之外的相对链接（如 ../demo/），按约定不修改正文
  ignoreDeadLinks: true,

  // 隐藏（不删除）的章节：文件仍保留在仓库里，但不参与站点构建、不出现在目录和搜索中。
  // 恢复方法：从这里删掉对应文件名，并把 sidebar 里注释掉的分组取消注释。
  srcExclude: [
    '21-audio-overview.md',
    '22-audio-playback.md',
    '23-audio-upload-recording.md',
    '24-ai-voice-synthesis.md',
    '25-audio-timeline.md',
  ],

  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}logo.svg` }]],

  // 代码高亮：VitePress 内置 Shiki，原生支持 python / js / html / bash / json 等
  markdown: {
    lineNumbers: false,
    // ```gitignore 代码块不在 Shiki 内置语言里，按 ini 语法高亮（注释/键值格式一致）
    languageAlias: { gitignore: 'ini' },
  },

  themeConfig: {
    // ── 顶部导航 ─────────────────────────────
    nav: [
      { text: '首页', link: '/' },
      { text: '教程', link: '/01-python-backend-basics', activeMatch: '^/\\d' },
      // Code Search：docs/public/handbook.html（构建时从根 handbook.html 复制）
      // 以 / 开头的链接主题会自动补 base 前缀；target: '_blank' 让浏览器直接打开而不走 SPA 路由
      { text: 'Code Search', link: '/handbook.html', target: '_blank' },
    ],

    // ── 左侧目录（顺序 = 文件编号 = 学习顺序）──
    sidebar: [
      {
        text: '基础工具',
        collapsed: false,
        items: [
          { text: '01 · Python 后端基础', link: '/01-python-backend-basics' },
          { text: '02 · Git 版本控制', link: '/02-git-basics' },
          { text: '03 · 日志与调试', link: '/03-logging-and-debugging' },
          // 后插入的章节放组末，保持组内编号升序
          { text: '28 · Poetry 与 Docker 入门', link: '/28-poetry-and-docker' },
          { text: '29 · AI 编程助手与 Harness', link: '/29-ai-coding-harness' },
          { text: '30 · VS Code 插件推荐', link: '/30-vscode-extensions' },
        ],
      },
      {
        text: '后端主线',
        collapsed: false,
        items: [
          { text: '04 · FastAPI 入门', link: '/04-fastapi-basics' },
          { text: '05 · SQLite 基础', link: '/05-sqlite-basics' },
          { text: '06 · FastAPI 进阶', link: '/06-fastapi-advanced' },
          { text: '07 · 整合实战：CRUD API', link: '/07-fastapi-sqlite-crud' },
        ],
      },
      {
        text: '工程化落地',
        collapsed: false,
        items: [
          { text: '08 · 配置与环境变量', link: '/08-config-and-env' },
          { text: '09 · FastAPI 工程化', link: '/09-fastapi-engineering' },
          { text: '10 · 测试与项目结构', link: '/10-testing-and-structure' },
          { text: '11 · 部署入门', link: '/11-deployment' },
          // 后插入的章节放组末，保持组内编号升序（章内文标注了建议阅读位置）
          { text: '20 · 后端代码组织', link: '/20-backend-engineering' },
          { text: '27 · 用户登录与身份认证', link: '/27-user-authentication' },
        ],
      },
      {
        text: '进阶选修',
        collapsed: false,
        items: [
          { text: '12 · AI Agent 开发', link: '/12-ai-agents' },
          { text: '33 · 2026 技术新动向', link: '/33-whats-new-2026' },
        ],
      },
      {
        text: '前端开发',
        collapsed: false,
        items: [
          { text: '13 · HTML 基础', link: '/13-html-basics' },
          { text: '14 · CSS 基础', link: '/14-css-basics' },
          { text: '15 · JavaScript 基础', link: '/15-javascript-basics' },
          { text: '16 · JS 网络与联调', link: '/16-js-network-and-integration' },
          { text: '17 · Vue 3 入门', link: '/17-vue-basics' },
          { text: '18 · 前端工程组织', link: '/18-frontend-engineering' },
          { text: '19 · 设计美学：Apple 风格', link: '/19-apple-design' },
        ],
      },
      {
        text: '项目实践：从 0 写 Agent',
        collapsed: false,
        items: [
          { text: '31 · 手写带记忆的 Agent', link: '/31-agent-from-scratch' },
          { text: '32 · 用官方 SDK 写 Agent', link: '/32-agent-with-sdk' },
        ],
      },
      // ── 已隐藏：项目实践·音频应用（文件保留，见上方 srcExclude）──
      // {
      //   text: '项目实践：音频应用',
      //   collapsed: false,
      //   items: [
      //     { text: '21 · 音频应用总览与选型', link: '/21-audio-overview' },
      //     { text: '22 · 音频播放与播放器', link: '/22-audio-playback' },
      //     { text: '23 · 素材入库：上传与录音', link: '/23-audio-upload-recording' },
      //     { text: '24 · AI 语音合成', link: '/24-ai-voice-synthesis' },
      //     { text: '25 · 时间轴编辑器（毕业项目）', link: '/25-audio-timeline' },
      //   ],
      // },
      {
        text: '附录',
        collapsed: false,
        items: [{ text: '26 · 终端命令速查与实战', link: '/26-terminal-cheatsheet' }],
      },
    ],

    // ── 上一章 / 下一章（按 sidebar 顺序自动生成）──
    docFooter: { prev: '上一章', next: '下一章' },

    // ── 右侧本页目录（TOC）──
    outline: { level: [2, 3], label: '本页目录' },

    // ── 本地全文搜索（零依赖，支持中文）──
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '没有找到结果',
            resetButtonTitle: '清空关键词',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },

    // ── 界面文案汉化 ──
    darkModeSwitchLabel: '深色模式',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '目录',
    returnToTopLabel: '回到顶部',
    langMenuLabel: '语言',
    externalLinkIcon: true,

    footer: {
      message: 'AI 全栈学习手册 · 用 VitePress 构建',
    },

    // 上传 GitHub 后，把下面的链接换成你的仓库地址即可在导航栏显示 GitHub 图标
    socialLinks: [{ icon: 'github', link: 'https://github.com/Syonling/AI_Full_Stack_Learning_Handbook' }],
  },
})
