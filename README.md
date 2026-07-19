# 历史粘贴板 (Clipboard History)

> Windows 桌面剪贴板历史管理工具 — 静默监听系统剪贴板，记录文字和图片，支持搜索、点击回贴。

## 技术栈

- **Electron 35** — 桌面框架（窗口、托盘、全局快捷键）
- **better-sqlite3** — 本地 SQLite 数据库
- **electron-store** — 用户配置持久化
- **原生 HTML/CSS/JS** — 渲染进程 UI（无框架）
- **electron-builder** — 打包为 Windows .exe 安装程序

## 运行

```bash
# 安装依赖
npm install

# 开发模式启动
npm start

# 打包为 Windows 安装程序
npm run build
```

## 项目结构

```
├── main.js           # Electron 主进程
├── preload.js        # 安全的 IPC 桥接
├── database.js       # SQLite 数据库层
├── renderer/         # 前端 UI
│   ├── index.html
│   ├── app.js
│   └── style.css
├── assets/           # 图标资源
├── docs/             # 需求与技术文档
└── scripts/          # 构建辅助脚本
```
