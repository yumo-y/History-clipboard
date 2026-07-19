# 技术选型

## 运行时环境

- **Node.js**: >=18.x（Electron 内置）
- **Electron**: 最新稳定版，提供桌面壳和系统 API

## 依赖清单

| 包名 | 版本 | 用途 |
|------|------|------|
| electron | ^42.x | 桌面框架，提供系统托盘、剪贴板、快捷键、窗口管理 |
| better-sqlite3 | ^12.x | 同步 SQLite 数据库，存储剪贴板历史 |
| electron-store | ^11.x | 键值对持久化存储，用于保存用户设置 |
| electron-builder | ^26.x | 打包工具，生成 Windows .exe 安装程序 |

## 技术决策理由

### 为什么用 Electron 而不是原生 Windows 开发？

- HTML/CSS 做卡片式 UI 更简单灵活
- 跨平台基础，未来可扩展 Mac/Linux
- 丰富的 npm 生态（better-sqlite3、electron-store 开箱即用）

### 为什么用 better-sqlite3 而不是 JSON 文件？

- 支持搜索查询（LIKE 模糊匹配）
- 支持排序、分页
- 同步 API，代码简洁
- 数据量大时性能优于 JSON 文件

### 为什么用原生 HTML/CSS/JS 而不是 React/Vue？

- 项目只有一个主窗口，组件树简单
- 避免额外的构建步骤（webpack/vite）
- 减少依赖和安全漏洞面
- 代码量少，维护成本低

### 为什么轮询剪贴板而不是 Hook 原生 API？

- Electron 不提供跨平台的剪贴板变化事件
- 轮询 500ms 间隔对 CPU 影响可忽略（每次只比较文本哈希）
- 实现简单，不依赖原生 Node 模块
