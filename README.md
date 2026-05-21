# Aura AI Voice Assistant

高端桌面 AI 语音助手，支持语音对话、文本输入、智能回复与语音播报。

![UI Preview](UI.png)

## 特性

- **Compact Mode** — 启动默认小型浮窗（420×150），常驻桌面边缘，随时唤起对话
- **Dashboard Mode** — 完整大屏控制中心，包含语音球、建议问题、最近对话、天气、设置等
- **窗口自动吸附** — Compact 浮窗拖动后自动吸附屏幕边缘，支持多显示器
- **语音交互** — 按住空格或点击麦克风，语音输入 → AI 思考 → 语音播报
- **TTS 音色切换** — 支持 MiniMax 多音色（甜美、御姐、青年、霸道等）
- **双窗口模式切换** — Compact 与 Dashboard 一键切换，位置和大小独立记忆
- **深色玻璃拟态 UI** — 蓝紫青渐变风格，高级材质感

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 28 + React 18 |
| 语言 | TypeScript 5 |
| 构建 | Vite 5 + vite-plugin-electron |
| 样式 | Tailwind CSS 3 + Framer Motion 11 |
| 图标 | Lucide React + 内联 SVG |

## 目录结构

```
src/
├── main/                    # Electron 主进程
│   ├── index.ts             # 窗口管理、IPC、模式切换、边缘吸附
│   ├── settingsStore.ts     # 本地配置持久化
│   ├── llmService.ts        # LLM 服务（OpenAI Compatible）
│   ├── ttsService.ts        # MiniMax TTS 服务
│   └── sttService.ts        # STT 服务接口
├── preload/
│   └── index.ts             # 安全 IPC 桥接
└── renderer/                # React 前端
    ├── App.tsx              # 模式切换壳（Compact / Dashboard）
    ├── main.tsx             # React 入口
    ├── components/
    │   ├── CompactAssistant.tsx      # 紧凑浮窗（默认启动）
    │   ├── DashboardAssistant.tsx    # 完整大屏首页
    │   ├── VoiceOrb.tsx              # 中央语音球动画
    │   ├── Sidebar.tsx               # 左侧导航
    │   ├── SettingsPanel.tsx         # 设置面板
    │   ├── BottomInputBar.tsx        # 底部输入栏
    │   ├── WeatherCard.tsx            # 天气卡片
    │   └── ...                      # 其他 UI 组件
    ├── hooks/
    │   └── useVoiceAssistantState.ts  # 状态机 + 消息管理
    ├── lib/
    │   ├── minimaxTTS.ts            # MiniMax TTS 调用
    │   └── providers/               # 对话编排、LLM/STT/TTS Provider
    └── styles/
        └── globals.css            # Tailwind + 玻璃拟态样式
```

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式（Vite + Electron）
npm run dev

# TypeScript 类型检查
npm run typecheck

# 构建生产版本
npm run build
```

## 窗口模式

### Compact Mode（默认启动）

- 尺寸：420 × 150 px
- 特性：
  - `alwaysOnTop: true` — 始终置顶
  - `skipTaskbar: true` — 不显示在任务栏
  - `resizable: false` — 不可调整大小
  - 拖动后自动吸附屏幕边缘（阈值 24px）
  - 位置自动保存

### Dashboard Mode

- 尺寸：1600 × 950 px（默认），可调整
- 特性：
  - `alwaysOnTop: false`
  - `skipTaskbar: false`
  - `resizable: true`
  - 窗口大小和位置自动保存

### 切换方式

- Compact → Dashboard：点击展开按钮，或双击小 Orb
- Dashboard → Compact：点击右上角收起按钮

## 配置

设置保存在 `~/AppData/Roaming/aura-voice-assistant/aura-settings.json`（Windows）或对应平台 userData 目录。

包含字段：

- `llm` — 模型提供商、API Key、Base URL
- `tts` — MiniMax TTS endpoint、音色 voiceId、API Key
- `stt` — 语音识别提供商配置
- `window.mode` — `compact` | `dashboard`
- `window.compactBounds` — 浮窗位置和大小
- `window.dashboardBounds` — 大屏位置和大小
- `window.dockEdge` — 吸附边缘 `left` | `right` | `top` | `bottom`

## API 预留接口

当前为 UI 原型，以下接口已预留位置：

- `SpeechToTextProvider` — Web Speech API / Whisper / 商业服务
- `TextToSpeechProvider` — MiniMax / Edge TTS / 商业服务
- `LLMProvider` — OpenAI / Codex / 本地模型
- `WakeWordDetector` — 唤醒词检测
- `InterruptionController` — 打断控制器

## 设计原则

- 只使用生活化语言，不输出代码或技术术语
- 玻璃拟态 + 蓝紫青粉渐变风格
- 快速响应，可随时打断
- 低误触发，不对环境杂音作出回复

## License

MIT
