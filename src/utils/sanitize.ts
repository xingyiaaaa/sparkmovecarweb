/**
 * XSS 防护工具函数集
 *
 * 设计原则：
 * 1. 纯字符串操作，不依赖 DOM/Browser API（可在 Node.js/Worker 中使用）
 * 2. 防御性编程：对非字符串输入有容错处理
 * 3. 性能优先：使用简单的字符替换而非完整的 HTML Parser
 * 4. 可测试性：每个函数都是纯函数，易于单元测试
 */

/**
 * 转义 HTML 特殊字符，防止 XSS 攻击
 *
 * 转义规则（与 Vue 3 的内部转义一致）：
 *   & → &amp;
 *   < → &lt;
 *   > → &gt;
 *   " → &quot;
 *   ' → &#39;
 *   / → &#x2F;（防止 "</script>" 注入攻击）
 *
 * @param value 需要转义的输入值（任意类型）
 * @returns 转义后的安全字符串
 */
export function escapeHtml(value: unknown): string {
  if (value == null) return ''
  if (typeof value !== 'string') {
    try {
      return escapeHtml(String(value))
    } catch {
      return '[无法显示]'
    }
  }

  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#x2F;')
}

/**
 * 净化 ROS 日志消息 —— 专用于 /rosout 话题的消息处理
 */
export function sanitizeRosoutMessage(
  rawName: unknown,
  rawMsg: unknown,
  level: string
): string {
  const safeName = escapeHtml(rawName)
  const safeMsg = escapeHtml(rawMsg)
  const safeLevel = escapeHtml(level)

  return `[${safeLevel}] [${safeName}] ${safeMsg}`
}

/**
 * 净化通用日志输入 —— 用于 addLog() 的统一入口包装
 */
export function sanitizeLogText(text: string): string {
  return escapeHtml(text)
}

/**
 * 检测字符串是否包含潜在的 XSS payload（仅用于开发调试/告警，不替代转义）
 */
export function containsSuspiciousPattern(value: string): boolean {
  if (!value || typeof value !== 'string') return false

  const suspiciousPatterns = [
    /<script[\s\/]*>/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /expression\s*\(/i,
    /vbscript:/i,
    /data:\s*text\/html/i,
  ]

  return suspiciousPatterns.some(pattern => pattern.test(value))
}
