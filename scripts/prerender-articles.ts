import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  fetchAllActiveArticles,
  generateSitemapXml,
  renderArticleIntoTemplate,
} from '../src/seo/articleSeo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'detail-berita.html');
const prerenderDir = path.join(distDir, 'prerendered');

async function main() {
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/detail-berita.html not found. Run vite build first.');
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf-8');
  let articles = [];
  try {
    articles = await fetchAllActiveArticles();
  } catch (err) {
    console.warn('[prerender] Could not fetch articles from Supabase:', (err as Error).message);
    return;
  }

  if (!articles.length) {
    console.warn('[prerender] No active articles found to prerender.');
    return;
  }

  fs.mkdirSync(prerenderDir, { recursive: true });

  for (const article of articles) {
    const safeId = String(article.id || '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeId) continue;
    const related = articles.filter((a) => a.id !== article.id).slice(0, 3);
    const fullHtml = renderArticleIntoTemplate(templateHtml, article, related);
    fs.writeFileSync(path.join(prerenderDir, `${safeId}.html`), fullHtml, 'utf-8');
  }

  const sitemapXml = generateSitemapXml(articles);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');
  fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), sitemapXml, 'utf-8');

  console.log(`[prerender] Generated ${articles.length} static article snapshots and updated sitemap.xml`);
}

main().catch((err) => {
  console.error('[prerender] Error:', err);
  process.exit(1);
});
