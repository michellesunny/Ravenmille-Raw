import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  fetchAllActiveArticles,
  fetchArticleById,
  fetchRelatedArticles,
  generateSitemapXml,
  renderArticleIntoTemplate,
  renderNotFoundIntoTemplate,
} from './src/seo/articleSeo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const vite = isProd
    ? null
    : await createViteServer({
        server: { middlewareMode: true },
        appType: 'mpa',
      });

  function readDetailTemplate(): string {
    const filePath = isProd
      ? path.resolve(__dirname, 'dist', 'detail-berita.html')
      : path.resolve(__dirname, 'detail-berita.html');
    return fs.readFileSync(filePath, 'utf-8');
  }

  app.get('/detail-berita.html', async (req, res, next) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';

    try {
      let template = readDetailTemplate();
      if (vite) {
        template = await vite.transformIndexHtml(req.originalUrl, template);
      }

      if (!rawId) {
        const bareHtml = template.replace(
          /<meta name="robots" content="[^"]*">/i,
          '<meta name="robots" content="noindex, follow">'
        );
        res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(bareHtml);
        return;
      }

      const article = await fetchArticleById(rawId);
      if (!article) {
        if (isProd) {
          const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
          const prerenderPath = path.resolve(__dirname, 'dist', 'prerendered', `${safeId}.html`);
          if (safeId && fs.existsSync(prerenderPath)) {
            res.status(200).sendFile(prerenderPath);
            return;
          }
        }
        const notFoundHtml = renderNotFoundIntoTemplate(template);
        res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8').send(notFoundHtml);
        return;
      }

      const related = await fetchRelatedArticles(article.id);
      const renderedHtml = renderArticleIntoTemplate(template, article, related);
      res
        .status(200)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=600')
        .send(renderedHtml);
    } catch (err) {
      if (vite) vite.ssrFixStacktrace(err as Error);
      next(err);
    }
  });

  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const articles = await fetchAllActiveArticles();
      const xml = generateSitemapXml(articles);
      res
        .status(200)
        .setHeader('Content-Type', 'application/xml; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300')
        .send(xml);
    } catch {
      const fallbackPath = isProd
        ? path.resolve(__dirname, 'dist', 'sitemap.xml')
        : path.resolve(__dirname, 'public', 'sitemap.xml');
      if (fs.existsSync(fallbackPath)) {
        res.status(200).setHeader('Content-Type', 'application/xml; charset=utf-8').sendFile(fallbackPath);
        return;
      }
      res.status(500).send('Sitemap unavailable');
    }
  });

  if (vite) {
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { extensions: ['html'] }));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ravenmille server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ravenmille server:', err);
  process.exit(1);
});
