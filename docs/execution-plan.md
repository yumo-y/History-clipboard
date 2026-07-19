# 执行步骤

## 阶段 1：项目初始化 + 文档搭建

**目标**：搭建项目骨架，编写全部标准文档，安装依赖。

- [ ] 初始化 npm 项目（package.json）
- [ ] 安装依赖（electron, better-sqlite3, electron-store, electron-builder）
- [ ] 创建目录结构（docs/, dev-logs/, renderer/, assets/）
- [ ] 编写 docs/requirements.md
- [ ] 编写 docs/tech-stack.md
- [ ] 编写 docs/design-spec.md
- [ ] 编写 docs/execution-plan.md（本文件）
- [ ] 编写 docs/architecture.md
- [ ] 编写 CLAUDE.md
- [ ] 创建基础文件占位（main.js, preload.js, renderer/index.html 等）

## 阶段 2：数据库 + 核心后台

**目标**：实现数据层和主进程核心逻辑，让剪贴板监听可以工作。

- [ ] 实现 database.js -> 初始化、建表、插入、查询、删除、置顶、清理过期
- [ ] 实现 main.js app 生命周期
- [ ] 实现系统托盘（图标 + 右键菜单）
- [ ] 实现剪贴板轮询监听（文字 + 图片 + 去重）
- [ ] 实现全局快捷键 Ctrl+Shift+V
- [ ] 实现 IPC handlers（对应 preload.js 的 6 个接口）
- [ ] 实现 preload.js

**验证标准**：启动应用后能在托盘看到图标，复制文字能在数据库中查到记录。

## 阶段 3：主窗口 UI

**目标**：实现可视化界面，能看到历史记录并点击复制。

- [ ] 编写 index.html 布局结构
- [ ] 编写 style.css（按设计规范）
- [ ] 实现 app.js 卡片列表渲染
- [ ] 实现点击卡片复制到剪贴板
- [ ] 联调 IPC 通信

**验证标准**：打开主窗口能看到历史卡片列表，点击卡片可复制回剪贴板。

## 阶段 4：交互功能

**目标**：完成所有交互功能，包括搜索、置顶、删除、设置。

- [ ] 搜索框实时过滤
- [ ] 置顶/取消置顶
- [ ] 删除确认 + 删除
- [ ] 设置弹窗 UI
- [ ] 保留天数设置保存 + 自动清理触发
- [ ] 开机自启动开关

**验证标准**：所有交互功能正常运作，设置可保存和生效。

## 阶段 5：打包 + 验收测试

**目标**：打包为可发布的安装程序，端到端验收。

- [ ] 创建应用图标（assets/icon.png）
- [ ] 配置 electron-builder（Windows NSIS）
- [ ] 打包生成 .exe 安装程序
- [ ] 安装测试（全新安装、启动、功能验收）
- [ ] 修复发现的问题

**验证标准**：安装包可正常安装，软件功能完整可用。
