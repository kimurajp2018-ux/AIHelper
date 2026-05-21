# Aura Voice Assistant

高端桌面 AI 语音助手原型，使用 Electron + React + TypeScript + Vite + Tailwind CSS 构建。

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 28 + React 18 |
| 语言 | TypeScript 5 |
| 构建 | Vite 5 + vite-plugin-electron |
| 样式 | Tailwind CSS 3 + Framer Motion 11 |
| 图标 | 内联 SVG（当前未使用 lucide-react） |

## 目录结构

```
src/
├── main/
│   └── index.ts          # Electron 主进程（窗口管理、IPC）
├── preload/
│   └── index.ts          # Preload 脚本（安全的 IPC 桥接）
└── renderer/
    ├── App.tsx           # 主组件（三区布局）
    ├── main.tsx          # React 入口
    ├── styles/
    │   └── globals.css   # Tailwind + 玻璃拟态样式
    ├── components/
    │   ├── Sidebar.tsx       # 左侧导航栏
    │   ├── TopBar.tsx        # 顶部状态栏
    │   ├── VoiceOrb.tsx      # 中央语音 Orb 动画
    │   ├── MicButton.tsx     # 麦克风按钮
    │   ├── ConversationPanel.tsx  # 右侧对话面板
    │   ├── StatusCards.tsx   # 底部状态卡片
    │   └── QuickActions.tsx  # 快捷操作按钮
    ├── hooks/
    │   └── useVoiceAssistantState.ts  # 状态机 + 消息管理
    ├── lib/
    │   ├── assistantBehavior.ts  # AI 行为配置（预留）
    │   └── mockReplies.ts        # 模拟回复数据
    └── types/
        ├── assistant.ts    # 类型定义
        └── electron.d.ts   # Electron API 类型声明
```

## npm 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动 Vite dev server + Electron（开发模式）|
| `npm run typecheck` | 运行 TypeScript 类型检查 |
| `npm run build` | 编译 TypeScript + Vite 构建 + electron-builder 打包 |
| `npm run preview` | 预览 Vite 构建结果 |

## 状态机说明

```
idle ──点击麦克风──▶ listening ──点击麦克风──▶ thinking ──点击麦克风──▶ idle
                                            │
                                            │ (自动进入)
                                            ▼
                                         speaking
                                            │
                                            │ (自动进入 或 打断)
                                            ▼
                                          idle
```

**状态规则：**
- `idle` → 点击麦克风 → `listening`
- `listening` → 点击麦克风 → `thinking`
- `thinking` → 点击麦克风 → `idle`（取消思考）
- `speaking` → 点击麦克风 → `listening`（打断 AI 回复）

**快捷按钮**：自动追加用户消息 → `thinking` → 1秒后追加 AI 回复 → `speaking` → 2秒后 `idle`

## 后续预留接口

当前为 UI 原型，以下接口位置已预留，待 v0.2+ 接入真实服务：

```typescript
// 语音转文本 provider（Web Speech API / Whisper / 商业服务）
interface SpeechToTextProvider {
  start(): Promise<void>
  stop(): Promise<string>
  abort(): void
}

// 文本转语音 provider（Web Speech API / 商业 TTS 服务）
interface TextToSpeechProvider {
  speak(text: string): Promise<void>
  abort(): void
}

// LLM provider（OpenAI / Claude / 本地模型）
interface LLMProvider {
  chat(messages: Message[]): Promise<string>
  stream(messages: Message[], onChunk: (chunk: string) => void): void
}

// 唤醒词检测（Porcupine / 商业服务）
interface WakeWordDetector {
  start(): void
  stop(): void
  onWakeWord(callback: () => void): void
}

//打断控制器
interface InterruptionController {
  requestInterruption(): void
  onInterruptionGranted(callback: () => void): void
}
```

位置：`src/renderer/hooks/useVoiceAssistantState.ts`、`src/renderer/types/assistant.ts`

## Windows 构建注意事项

`npm run build` 在 Windows 上可能因 electron-builder 签名步骤失败：
- **原因**：electron-builder 需要创建符号链接（symlink），Windows 默认禁止普通用户创建符号链接
- **表现**：7-Zip 解压 winCodeSign 失败，错误信息包含 "Cannot create symbolic link"
- **影响**：不影响 `dist/` 和 `dist-electron/` 的构建，仅打包步骤失败
- **解决方案**：
  1. 以管理员身份运行 PowerShell/CMD
  2. 或在 PowerShell 中执行：`Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` 后再构建
  3. 或暂时跳过打包，仅使用 `npm run dev` 开发

## 设计原则

- 只使用生活化语言，不输出代码或技术术语
- 玻璃拟态 + 蓝紫青粉渐变风格
- 快速响应，可随时打断
- 低误触发，不对环境杂音作出回复