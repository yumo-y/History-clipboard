# CLAUDE.md — 历史粘贴板项目 AI 助手指引

## 项目简介

这是一个 Windows 桌面历史粘贴板应用，基于 Electron 构建。后台监听剪贴板，记录文字和图片，支持搜索、置顶、删除、设置保留天数。

## 标准文档路径

在开始任何开发工作前，请先阅读以下文档以理解项目全貌：

| 文档 | 路径 | 说明 |
|------|------|------|
| 需求文档 | [docs/requirements.md](docs/requirements.md) | 功能需求清单、用户故事 |
| 技术选型 | [docs/tech-stack.md](docs/tech-stack.md) | 框架与依赖说明、技术决策理由 |
| 设计规范 | [docs/design-spec.md](docs/design-spec.md) | UI 配色、布局、组件、动画规范 |
| 执行步骤 | [docs/execution-plan.md](docs/execution-plan.md) | 分阶段实施计划与验收标准 |
| 架构设计 | [docs/architecture.md](docs/architecture.md) | 进程模型、模块划分、数据流、IPC 接口 |

## 开发日志

每日开发完成后，在 [dev-logs/](dev-logs/) 目录下生成当天的日志文件（`YYYY-MM-DD.md`），包含：

- **完成事项**：当日已完成的任务
- **待办事项**：遗留问题和下一步计划
- **遇到的问题**：阻塞问题及解决思路

## 工作原则

1. **分阶段执行**：严格按照 [execution-plan.md](docs/execution-plan.md) 的 5 个阶段推进，每个阶段完成后验证再进入下一阶段
2. **先读文档再动手**：修改代码前先确认相关模块的架构和设计规范
3. **保持简洁**：单窗口应用，不过度设计，不引入不需要的依赖
4. **安全第一**：preload.js 使用 contextBridge 隔离，不暴露 node API 到渲染进程
5. **用户视角**：用户是不懂代码的小白，所有交互要直观、有反馈

## 技术约束

- 框架：Electron（main.js 主进程 + renderer/ 渲染进程）
- 数据库：better-sqlite3（同步 API，database.js 封装）
- 设置存储：electron-store
- 打包：electron-builder → Windows NSIS .exe
- UI：原生 HTML/CSS/JS，不引入 React/Vue
- 主色调：#4A9EFF（淡蓝色）
