# 架构设计

## 进程模型

```
┌─────────────────────────────────────────────────┐
│                   Electron App                    │
│                                                   │
│  ┌──────────────┐         ┌──────────────────┐   │
│  │  主进程        │  IPC    │  渲染进程          │   │
│  │  main.js      │◄──────►│  renderer/        │   │
│  │               │         │  index.html       │   │
│  │ • app 生命周期  │         │  style.css        │   │
│  │ • 系统托盘      │         │  app.js           │   │
│  │ • 剪贴板监听    │         │                   │   │
│  │ • 全局快捷键    │         │ • 卡片列表渲染     │   │
│  │ • 窗口管理      │         │ • 搜索过滤        │   │
│  │               │         │ • 置顶/删除操作    │   │
│  │               │         │ • 设置弹窗         │   │
│  └──────┬────────┘         └──────────────────┘   │
│         │                                          │
│  ┌──────┴────────┐                                │
│  │  database.js   │                                │
│  │  SQLite        │                                │
│  │  clips 表      │                                │
│  │  settings 表   │                                │
│  └───────────────┘                                │
└─────────────────────────────────────────────────┘
```

## 模块划分

### 1. main.js — 主进程

职责：
- Electron app 生命周期管理（ready / window-all-closed / activate）
- 创建系统托盘图标和右键菜单
- 注册全局快捷键 Ctrl+Shift+V
- 每 500ms 轮询剪贴板，检测变化后写入数据库
- 处理来自渲染进程的 IPC 请求
- 管理设置（保留天数、开机自启动）

### 2. preload.js — 预加载脚本

职责：
- 通过 contextBridge 安全暴露 clipboardAPI 给渲染进程
- 封装所有 ipcRenderer.invoke 调用

### 3. database.js — 数据层

职责：
- 初始化 SQLite 数据库，建表
- clips 表 CRUD：插入、查询（支持搜索和排序）、置顶切换、删除
- settings 表读写
- 过期数据清理

### 4. renderer/ — 渲染进程

职责：
- index.html：页面结构
- style.css：样式
- app.js：调用 clipboardAPI 获取数据，渲染卡片，处理用户交互

## 数据流

### 记录复制内容

```
用户按 Ctrl+C
    ↓
main.js 轮询检测剪贴板变化
    ↓
判断内容类型（文字/图片）
    ↓
去重检查（与上一条内容比较）
    ↓
写入 database.js → clips 表
```

### 查看历史

```
用户按 Ctrl+Shift+V → 窗口显示
    ↓
renderer/app.js 调用 clipboardAPI.getClips()
    ↓
preload.js → IPC → main.js
    ↓
database.js 查询 clips 表
    ↓
返回数据 → 渲染卡片列表
```

### 再次粘贴

```
用户点击卡片
    ↓
app.js 调用 clipboardAPI.copyToClipboard(id)
    ↓
main.js 读取记录内容，写入系统剪贴板
    ↓
界面显示 "已复制" 反馈
```

### 设置保存

```
用户修改设置 → app.js 调用 saveSettings()
    ↓
main.js 写入 electron-store
    ↓
如需调整（如开机自启动）→ 调用 Electron API
```

## IPC 接口定义

```javascript
// preload.js 暴露的 API
window.clipboardAPI = {
  getClips(search)          // → { id, type, content, pinned, created_at }[]
  copyToClipboard(id)       // → void（写回系统剪贴板）
  togglePin(id)             // → void
  deleteClip(id)            // → void
  getSettings()             // → { retentionDays, autoStart }
  saveSettings(settings)    // → void
  onNewClip(callback)       // → 监听新记录推送到前端（可选优化）
}
```

## 文件存储路径

- 数据库文件：`%APPDATA%/clipboard-history/data.db`
- 图片存储：`%APPDATA%/clipboard-history/images/`
- 用户设置：electron-store 自动管理在 `%APPDATA%/clipboard-history/config.json`
