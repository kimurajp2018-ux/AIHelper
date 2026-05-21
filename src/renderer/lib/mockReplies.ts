import type { Message } from '../types/assistant'

export const mockReplies: Record<string, string> = {
  '帮我总结文档': '好的，这是今天的会议要点：\n\n1. 项目进度正常，预计下周交付\n2. 发现的两个小问题已安排人员处理\n3. 下周三再开个同步会\n\n还有其他需要了解的吗？',
  '制定学习计划': '为你制定了一周学习计划：\n\n周一：HTML/CSS 基础\n周二：JavaScript 核心概念\n周三：React 入门\n周四：实践项目\n周五：状态管理与路由\n周末：休息整理\n\n需要我细化某个部分吗？',
  '翻译这段话': '翻译完成：\n\n"The best way to predict the future is to create it."\n\n未来最好的预言方式，就是去创造它。',
  '查天气': '今天天气多云转晴，气温 18 到 25 度，空气质量良好，适合出行。记得带一件薄外套，早晚温差有点大。',
}

export const defaultReplies = [
  '好的，我来帮你查一下。',
  '明白了，稍等片刻。',
  '嗯，我听清楚了。',
  '了解，我会帮你处理。',
  '好的，这个问题我来回答。',
]

export function getMockReply(prompt?: string): string {
  if (prompt && mockReplies[prompt]) {
    return mockReplies[prompt]
  }
  return defaultReplies[Math.floor(Math.random() * defaultReplies.length)]
}

export function createMessage(role: 'user' | 'assistant', content: string): Message {
  return {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    role,
    content,
    timestamp: new Date(),
  }
}