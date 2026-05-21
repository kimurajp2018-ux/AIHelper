# NVIDIA Parakeet ASR 研究文档

**日期**: 2026-05-17
**研究目标**: 确认 NVIDIA Parakeet ASR 是否支持 HTTPS REST 调用，以及推荐接入路线

---

## 1. 概述

NVIDIA Parakeet ASR 是 NVIDIA NeMo 语音识别模型系列的一员，可通过 NVIDIA NIM (NVIDIA Inference Microservices) 容器化部署。

## 2. 三条可用路径

### 路径 A: NVIDIA hosted Build API / NVCF gRPC

| 项目 | 说明 |
|------|------|
| 协议 | gRPC |
| 环境 | NVIDIA hosted（通过 NVCF - NVIDIA Cloud Functions） |
| 鉴权 | `Authorization: Bearer <NVIDIA-API-KEY>` |
| 典型 endpoint | `grpc.nvcf.nvidia.com:443` |
| 示例 | `functionId: 71203149-d3b7-4460-8231-1be2543a1fca` |

这是当前 SettingsPanel 中 `nvidia-parakeet-asr` provider 配置指向的方式。
NVIDIA 官方提供 Riva ASR gRPC API Reference，但 Electron main process 直接接入 gRPC 成本较高。

### 路径 B: Self-hosted NVIDIA ASR NIM — HTTP Offline Transcription

| 项目 | 说明 |
|------|------|
| 协议 | HTTPS REST |
| 环境 | 自部署 NVIDIA ASR NIM 容器 |
| endpoint | `POST /v1/audio/transcriptions` |
| 音频格式 | WAV (16kHz mono 16-bit PCM) |
| 鉴权 | API Key（取决于部署配置） |
| 接口风格 | OpenAI Whisper 兼容 |

这是**最容易实现的路径**，与现有 `whisper-compatible` provider 逻辑高度重合。

### 路径 C: Self-hosted NVIDIA ASR NIM — Realtime WebSocket

| 项目 | 说明 |
|------|------|
| 协议 | WebSocket |
| 环境 | 自部署 NVIDIA ASR NIM 容器 |
| endpoint | `GET /v1/realtime?intent=transcription` |
| 用途 | 流式语音识别 |
| 注意 | 需要维护长连接，复杂度较高，当前阶段不建议实现 |

## 3. REST 支持总结

| 路径 | REST 可用？ | 说明 |
|------|-------------|------|
| A: NVIDIA hosted / NVCF | ❌ 否 | 仅 gRPC |
| B: Self-hosted NIM HTTP | ✅ 是 | `POST /v1/audio/transcriptions` |
| C: Self-hosted NIM WebSocket | ⚠️ WebSocket | 非 REST，适合流式 |

## 4. 请求音频格式要求

| 参数 | 要求 |
|------|------|
| 采样率 | 16 kHz |
| 声道 | Mono |
| 格式 | 16-bit PCM WAV（v0.3.4a 已输出此格式） |
| 语言 | `zh-CN` / `en-US` 等 ISO 639 language code |

## 5. gRPC 接入说明

NVIDIA Speech NIM 文档公开了 Riva ASR gRPC API Reference，可以基于 Riva ASR proto/API 参考实现 Node gRPC client。

**但当前阶段不建议马上实现 gRPC，原因**：
- Electron main process 直接使用 `grpc-js` 需要处理 TLS、proto 加载、stream 等复杂逻辑
- hosted API (NVCF) 和 self-hosted NIM 部署形态不同，proto 可能不完全兼容
- 路径 B 的 REST 接口已可满足当前测试需求

## 6. 推荐路线 v0.3.4c

**优先实现 `openai-compatible-stt` provider**（路径 B）：

```
录音 (recordWav) → base64 WAV → openai-compatible-stt provider → /v1/audio/transcriptions → 识别结果
```

具体实现：
- 使用 `multipart/form-data` 上传 `audio/wav`
- 默认 endpoint 可配置为 `/v1/audio/transcriptions`
- 支持 `baseUrl`、`apiKey`、`model`、`language` 参数
- 与现有 `whisper-compatible` 逻辑基本一致，可以复用

**保留 `nvidia-parakeet-asr` provider**：
- 保持存根状态，标注为 `experimental`
- 不删除，避免破坏现有 UI 配置

## 6. 已实现 v0.3.4c：openai-compatible-stt provider

**实现状态**：已完成。

**provider 名称**：`openai-compatible-stt`

**配置参数**：

| 参数 | 说明 | 示例 |
|------|------|------|
| `baseUrl` | NIM 容器地址 | `https://your-nim-host/v1` |
| `endpointPath` | 上传路径，默认 `/v1/audio/transcriptions` | `/v1/audio/transcriptions` |
| `apiKey` | 鉴权密钥（可选，无密钥时不带 Authorization） | `nvapi-xxxx` |
| `model` | 模型名称 | `parakeet-ctcletter-zh` |
| `language` | 语言代码 | `zh-CN` |

**音频要求**：

| 参数 | 值 |
|------|-----|
| 格式 | 16-bit PCM WAV |
| 采样率 | 16 kHz |
| 声道 | Mono |
| 文件名 | `audio.wav` |

**请求方式**：
- `POST {baseUrl}{endpointPath}`
- `multipart/form-data`
- `Authorization: Bearer {apiKey}`（仅当 apiKey 非空时）
- 超时 60 秒

**响应解析**：
- 优先读取 `response.text`
- 空文本返回 `STT_EMPTY_TRANSCRIPT`
- HTTP 错误返回 `STT_REQUEST_FAILED`
- 缺少配置返回 `STT_PROVIDER_NOT_CONFIGURED`

**保留 `nvidia-parakeet-asr` provider**：
- 标注为 `experimental`
- 保持存根状态，不实现 gRPC

## 7. 推荐路线 v0.3.5

| 优先级 | 行动 |
|--------|------|
| P0 | 验证 `openai-compatible-stt` + 真实 ASR 服务完整链路 |
| P1 | LLM → TTS 整合 |
| P2 | gRPC 接入（需进一步研究路径 A proto 兼容性） |

## 8. 参考链接

- NVIDIA NeMo: https://docs.nvidia.com/deeplearning/nemo/
- NVIDIA Riva ASR gRPC API Reference: https://docs.nvidia.com/deeplearning/riva/speech-recognition/docs/
- NVIDIA NIM: https://developer.nvidia.com/nim
- NVIDIA NGC Parakeet: https://catalog.ngc.nvidia.com/
- NVIDIA ASR NIM (self-hosted): https://docs.nvidia.com/nemo/speech-recognition/2.%20NVIDIA_NIM_for_ASR.html

---

**结论**：NVIDIA Parakeet ASR 在 self-hosted NIM 部署下支持 REST（路径 B），建议 v0.3.4c 优先实现路径 B 的 REST 接入，暂不实现 gRPC。