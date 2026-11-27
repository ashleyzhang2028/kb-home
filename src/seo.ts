/**
 * Per-route document title and meta description. Hash routes share one
 * document, so titles/descriptions are updated on navigation — search
 * engines that execute JS pick these up, and users get proper bookmarks.
 */

type SeoInfo = {title: string; description: string};

const DEFAULT_TITLE = '跬步 Kuibu · 每天进步一点点';
const DEFAULT_DESCRIPTION =
  '专为中小学生打造的语文、数学、英语、科学和 AI 学习乐园：口算冲关、Takuzu (Binary / Binairo) 等趣味小游戏，中英双语，无需登录。';

export function setPageMeta(
  info: SeoInfo | null,
  lang: 'zh' | 'en' = 'zh',
): void {
  const site = lang === 'en' ? 'Kuibu' : '跬步 Kuibu';
  document.title = info ? `${info.title} · ${site}` : DEFAULT_TITLE;
  const description = info?.description ?? DEFAULT_DESCRIPTION;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', description);
}
