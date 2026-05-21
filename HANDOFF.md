# Aura Voice Assistant - v0.2.3 版本交接文档

## 当前版本

**v0.2.3 真实语音输入**

## 打包状态

- typecheck: passed
- vite build: passed
- electron-builder packaging: pending (release/win-unpacked/resources/app.asar 被 Windows 文件锁占用)
- 下一歩: 重启后删除 release 目录，重新 build，然后打 tag v0.2.3

## 已完成模块

| 模块 | 状态 | 说明 |
|------|------|------|
| MiniMax TTS Provider | ✓ | 使用 speech-2.8-hd 模型，t2a_v2 端点 |
| Steinberg UR22mkII 麦克风白名单 | ✓ | 只允许 steinberg/ur22 关键词匹配 |
| 音频电平可视化 | ✓ | visualGain=60，noiseFloor=0.002 |
| ManualTextSTTProvider | ✓ | 手动输入文本，用于调试 |
| WebSpeechSTTProvider | ✓ | interimResults + finalTranscript，zh-CN |
| OpenAICompatibleLLMProvider | ✓ | 支持 MiniMax/OpenAI/Ollama |
| ConversationOrchestrator | ✓ | 串联 STT→LLM→TTS |
| 结构化 JSON 回复解析 | ✓ | parseStructuredAssistantResponse |
| TTS speech 字段播报 | ✓ | 只播报 JSON speech 字段，不再播报思考过程 |
| 配置持久化 | ✓ | LLM/TTS/STT 配置保存到 main process (Electron userData)，key 为 aura_settings |
| AudioPlayerController | ✓ | 统一音频播放控制器，支持 play/stop/onStarted/onEnded/onError |
| TTS 字符限制 | ✓ | speechText 超过 80 中文字符自动截断 |
| 分阶段错误码 | ✓ | CONFIG_FAILED / STT_FAILED / LLM_FAILED / TTS_FAILED / AUDIO_PLAYBACK_FAILED |
| TTS 测试按钮 | ✓ | 单独测试 TTS，不经过 LLM |
| LLM 测试按钮 | ✓ | 单独测试 LLM，不经过 TTS |
| 完整链路测试按钮 | ✓ | ManualText → LLM → JSON解析 → TTS → 播放 |
| API Key 安全存储 | ✓ | API Key 存储在 main process，不在 renderer |
| IPC 架构 | ✓ | window.auraAPI 通过 preload IPC 调用 main process |
| LLM/TTS 服务迁移 | ✓ | LLM/TTS HTTP 请求在 main process 执行 |
| **真实语音输入** | ✓ | WebSpeechSTTProvider → transcript → IPC → LLM → TTS → 播放 |
| **WebSpeech API 检测** | ✓ | isWebSpeechSupported() 检测，不可用时显示 fallback |
| **Steinberg 白名单强制** | ✓ | WebSpeech 在 STRICT_STEINBERG_ONLY 模式下被禁用，因无法绑定指定设备 |

## 当前可用链路

```
真实语音 (WebSpeechSTT) → transcript → window.auraAPI.runManualTextTurn
    → main process LLM → parseStructuredResponse → TTS audioBase64
    → renderer AudioPlayer 播放 → idle
```

## WebSpeech STT 配置

- language: zh-CN
- interimResults: true
- continuous: false
- maxAlternatives: 1
- **STRICT_STEINBERG_ONLY: true** - WebSpeech 在此模式下被禁用，因为 Web Speech API 无法绑定到指定 deviceId

## Steinberg 白名单强制策略

Web Speech API 使用浏览器默认音频输入，无法绑定到特定 `deviceId`。在 `STRICT_STEINBERG_ONLY=true` 模式下：
- WebSpeechSTTProvider.start() 直接返回错误
- 错误码: `STT_FAILED`
- 错误消息: "STRICT_DEVICE_MODE: WebSpeech API cannot bind to Steinberg UR22mkII..."
- UI 提示: "当前 WebSpeech API 无法绑定指定输入设备。为了保证只使用 Steinberg UR22mkII，语音识别已禁用。请使用手动输入，或在后续版本接入云端 STT。"

## 已知限制

- WebSpeechSTT 因无法绑定 Steinberg 设备已被禁用
- 真实语音输入需要后续接入云端 STT（如 Whisper）或 MediaRecorder 方案
- API Key 明文存储在 JSON 文件（下一版本可换 keytar）
- 打断控制未完成 - 下一版本 v0.3
- WakeWord 未完成 - 后续版本
ManualTextSTT → LLM (MiniMax-M2.7) → response parser (JSON) → MiniMax TTS (speech-2.8-hd) → Audio Playback
```

真实语音输入到 LLM 的链路尚未最终确认（WebSpeechSTT 未完整验收）。

## 当前推荐配置

| 配置项 | 值 |
|--------|-----|
| LLM Base URL | https://api.minimaxi.com/v1 |
| LLM Model | MiniMax-M2.7 |
| TTS Endpoint | https://api.minimaxi.com/v1/t2a_v2 |
| TTS Model | speech-2.8-hd |
| Voice ID | female-yujie 或 female-tianmei |

## 已知限制

- WebSpeechSTT 尚未完整验收（真实语音输入未确认）
- API Key 已迁移到 main process，但仍使用 JSON 明文存储（下一版本可换 keytar）
- 打断控制未完成 - 下一版本 v0.3
- WakeWord 未完成 - 后续版本

## API 安全架构

```
Renderer (UI only)
    ↓ window.auraAPI (IPC)
Preload (contextBridge)
    ↓ ipcRenderer.invoke
Main Process (secure storage)
    ↓ calls
MiniMax / LLM HTTP APIs
```

Renderer 不持有完整 API Key，不直接调用外部 API。

## IPC Channels

| Channel | Direction | Purpose |
|---------|-----------|---------|
| settings:get | renderer → main | 获取安全设置（key suffix only） |
| settings:save | renderer → main | 保存设置（apiKey 如果输入了则更新） |
| llm:test | renderer → main | 测试 LLM（main process 调用） |
| tts:test | renderer → main | 测试 TTS（main process 调用） |
| conversation:manual-turn | renderer → main | 完整链路（main process 执行） |

## 日志标签（保留）

- `[Conversation]` - 对话链路状态
- `[LLM]` - LLM 请求和响应
- `[Sanitizer]` - JSON 解析和清洗
- `[TTS]` - TTS 请求
- `[AudioPlayer]` - 音频播放
- `[Aura Mic]` - 麦克风状态

音频 RMS 日志已节流（每 1 秒一次）。

## 配置分离确认

| 配置项 | 允许值 |
|--------|--------|
| LLM_MODEL | MiniMax-M2.7 / Ollama 模型 / OpenAI-compatible 模型 |
| TTS_MODEL | speech-2.8-hd / speech-2.6-hd 等 speech 模型 |
| LLM 读取 TTS model | ✗ 不允许 |
| TTS 读取 LLM model | ✗ 不允许 |
| API Key 打印 | ✗ 只显示最后 6 位 |

## 下一阶段

| 版本 | 目标 |
|------|------|
| v0.2.4 | 稳定化续：真实语音输入验收、keytar 替换明文存储 |
| v0.3 | 打断控制、WakeWord（Porcupine） |

## 构建命令

```bash
npm run typecheck  # TypeScript 类型检查
npm run build      # 完整构建（需 Windows 管理员权限处理 symlink）
npm run dev        # 开发模式
```

## 版本历史

- v0.2.3.1 - Hotfix: 禁用 WebSpeech STT（因无法绑定 Steinberg 设备），强制 Steinberg 白名单
- v0.2.3 - 真实语音输入：WebSpeechSTTProvider + interim/final transcript + IPC 完整链路
- v0.2.2 - API Key 迁移到 main process，IPC 架构，LLM/TTS 服务迁移到 main process
- v0.2.1 - 稳定化：配置持久化、AudioPlayerController、TTS字符限制80、分阶段错误码、LLM/TTS单独测试
- v0.2.0 - MVP 对话链路完成，MiniMax TTS 接通，结构化 JSON 回复
- v0.1.x - UI 原型基础框架