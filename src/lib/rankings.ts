import matter from 'gray-matter';

// Build-time source of truth: only actual published pages, never a maintained link array.
// Astro lists must use a literal `const title = '...'` (or literal Base title).
// Markdown/MDX lists use frontmatter title; draft: true excludes an unpublished page.
const pages = import.meta.glob('../pages/**/*.{astro,md,mdx}', {
  eager: true, query: '?raw', import: 'default',
});
export const rankingLabel = '3 Best Rated';
export const rankingHubPath = '/3-best-rated/';
export interface RankingList { title: string; href: string; description: string }
const discovered: RankingList[] = [];
let hubExists = false;
for (const [file, raw] of Object.entries(pages)) {
  const href = file.replace('../pages', '').replace(/\.(astro|md|mdx)$/, '').replace(/\/index$/, '') + '/';
  if (href !== rankingHubPath && !href.startsWith(rankingHubPath)) continue;
  // Dynamic route templates and private files are not concrete, published list URLs.
  if (/[\[\]]/.test(href) || href.split('/').some(part => part.startsWith('_'))) continue;
  const source = raw as string;
  const markdown = /\.(md|mdx)$/.test(file);
  const data = markdown ? matter(source).data : {};
  if (data.draft === true || /export\s+const\s+draft\s*=\s*true\b/.test(source)) continue;
  if (href === rankingHubPath) { hubExists = true; continue; }
  const title = markdown ? data.title : (
    source.match(/const\s+(?:rankingTitle|title)\s*=\s*(["'`])([^\r\n]*?)\1\s*;/)?.[2]
    ?? source.match(/<Base\b[^>]*\btitle=(["'])(.*?)\1/s)?.[2]
    ?? source.match(/<h1[^>]*>([^<{]+)<\/h1>/)?.[1]
  );
  // Methodology and other supporting pages are not ranking lists.
  if (typeof title !== 'string' || !title.startsWith(rankingLabel + ' ')) continue;
  const description = markdown && typeof data.description === 'string' ? data.description : (
    source.match(/const\s+description\s*=\s*(["'`])([^\r\n]*?)\1\s*;/)?.[2] ?? ''
  );
  discovered.push({ title, href, description });
}
export const rankingLists = discovered.sort((a, b) => a.title.localeCompare(b.title) || a.href.localeCompare(b.href));
export const rankingsAvailable = hubExists || rankingLists.length > 0;
