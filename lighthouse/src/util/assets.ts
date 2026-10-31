/* 单文件试玩版会把音频和界面图片内嵌到 window.__INLINE_ASSETS（见 vite.single.config.ts），
   普通版本没有这个表，直接按相对路径加载 public/ 下的文件 */
const INLINE: Record<string, string> | undefined = (typeof window !== 'undefined' && (window as any).__INLINE_ASSETS) || undefined;

export const hasInline = !!INLINE;
export function assetUrl(path: string) {
  return (INLINE && INLINE[path]) || path;
}
