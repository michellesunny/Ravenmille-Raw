export interface NewsArticle {
  id: string;
  title: string;
  category?: string | null;
  kategori?: string | null;
  tags?: string | string[] | null;
  tag?: string | null;
  keywords?: string | string[] | null;
  excerpt?: string | null;
  content: string;
  image_url?: string | null;
  is_active?: boolean;
  created_at?: string | null;
  updated_at?: string | null;
  author?: string | null;
}

export const SITE_BASE_URL = 'https://ravenmille.my.id';
export const DEFAULT_ARTICLE_IMAGE =
  SITE_BASE_URL + '/assets/aistudio/41e99c64-bb56-4a49-b805-25ba389725f0_removalai_preview_e589ba91.png';

const SUPABASE_URL = 'https://ibrynhidfiqbvirasqul.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_SU67SAN1WwLBQK94-srzPA_LxV1mfuo';

const STOP_WORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'pada', 'dengan', 'atau', 'ini', 'itu',
  'saat', 'sebelum', 'sesudah', 'lebih', 'mana', 'apa', 'cara', 'agar', 'supaya',
  'kamu', 'anda', 'kita', 'adalah', 'bisa', 'dapat', 'vs', 'the', 'of', 'to', 'in',
  'and', 'for', 'cek', 'hal', 'arti', 'wajib', 'perlu'
]);

export function escapeHtml(str: unknown): string {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      default: return ch;
    }
  });
}

export function cleanWhitespace(text: unknown): string {
  return String(text == null ? '' : text)
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;|&#160;/gi, ' ');
}

export function stripHtmlTags(html: string): string {
  const withoutTags = String(html || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return cleanWhitespace(decodeBasicEntities(withoutTags));
}

function countWords(text: string): number {
  return cleanWhitespace(text)
    .replace(/[|–—\-:/,.;!?()[\]"]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

function truncateWordBoundary(text: string, maxLen: number): string {
  const clean = cleanWhitespace(text);
  if (clean.length <= maxLen) return clean;
  let cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace >= Math.floor(maxLen * 0.55)) {
    cut = cut.slice(0, lastSpace);
  }
  return cut.replace(/[,:;.\-–—]+$/, '').trim();
}

export function buildSeoTitle(rawTitle: string, category?: string | null): string {
  const title = cleanWhitespace(rawTitle) || 'Panduan Analisis Otomotif Indonesia';
  const cat = cleanWhitespace(category).toUpperCase();
  const suffix = ' | Ravenmille';
  const branded = title + suffix;

  if (countWords(branded) >= 6 && branded.length <= 66) {
    return branded;
  }

  if (countWords(branded) < 6) {
    const contextMap: Record<string, string> = {
      ANALISIS: 'Analisis Biaya & Kepemilikan Mobil',
      TIPS: 'Panduan Inspeksi & Beli Mobil Bekas',
      PANDUAN: 'Panduan Lengkap Pemilik Kendaraan',
      BERITA: 'Berita & Riset Otomotif Indonesia'
    };
    const addition = contextMap[cat] || 'Panduan Hitung Biaya & Risiko Mobil';
    const expanded = `${title}: ${addition}${suffix}`;
    if (expanded.length <= 68 && countWords(expanded) >= 6) {
      return expanded;
    }
    const shorterExpanded = `${title} – Panduan Otomotif Indonesia${suffix}`;
    if (shorterExpanded.length <= 68 && countWords(shorterExpanded) >= 6) {
      return shorterExpanded;
    }
    return `${title} – Panduan Otomotif${suffix}`;
  }

  if (countWords(title) >= 6 && title.length <= 60) {
    return title;
  }

  const maxPart = 66 - suffix.length;
  return truncateWordBoundary(title, maxPart) + suffix;
}

function formatTopicDisplay(val: string): string {
  const clean = cleanWhitespace(val);
  if (!clean) return '';
  if (clean === clean.toUpperCase()) {
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  return clean;
}

export function extractArticleTopic(article: NewsArticle): string {
  const candidates: unknown[] = [
    article.keywords,
    article.tags,
    article.tag,
    article.category,
    article.kategori
  ];
  for (const raw of candidates) {
    if (Array.isArray(raw)) {
      const joined = raw.map((item) => cleanWhitespace(item)).filter(Boolean).slice(0, 2).join(', ');
      if (joined) return joined;
    } else if (typeof raw === 'string') {
      const cleaned = cleanWhitespace(raw);
      if (cleaned) {
        if (cleaned.includes(',')) {
          return cleaned.split(',').map((s) => cleanWhitespace(s)).filter(Boolean).slice(0, 2).join(', ');
        }
        return cleaned;
      }
    }
  }
  return '';
}

export function buildMetaDescription(article: NewsArticle, plainText: string): string {
  const excerpt = cleanWhitespace(article.excerpt || '');
  let body = cleanWhitespace(plainText || '');
  const normTitle = cleanWhitespace(article.title || '');
  const topic = extractArticleTopic(article);

  if (normTitle && body.toLowerCase().startsWith(normTitle.toLowerCase())) {
    body = cleanWhitespace(body.slice(normTitle.length));
  }
  body = body.replace(/^https?:\/\/\S+\s*/i, '').trim();

  let combined = excerpt;
  if (!combined) {
    combined = body;
  } else if (combined.length < 135 && body) {
    combined = combined.replace(/[.!?]+$/, '') + '. ' + body;
  }

  if (!combined) {
    combined =
      'Pelajari analisis biaya kepemilikan kendaraan (TCO), inspeksi mobil bekas, dan tips objektif di Ravenmille Indonesia.';
  }

  if (topic && !combined.slice(0, 150).toLowerCase().includes(topic.toLowerCase())) {
    combined = `${formatTopicDisplay(topic)}: ${combined}`;
  }

  if (combined.length < 120) {
    combined = combined.replace(/[.!?]+$/, '') + '. Baca panduan lengkap di Ravenmille Indonesia.';
  }

  if (combined.length <= 160) return combined;
  return truncateWordBoundary(combined, 157) + '...';
}

export function extractArticleKeywords(article: NewsArticle): string[] {
  const tokens = cleanWhitespace(article.title || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const t of tokens) {
    if (!seen.has(t)) {
      seen.add(t);
      keywords.push(t);
    }
    if (keywords.length >= 5) break;
  }
  const cat = cleanWhitespace(article.category || '');
  if (cat && !seen.has(cat.toLowerCase())) {
    keywords.push(cat);
  }
  return keywords;
}

export function resolveAbsoluteImageUrl(article: NewsArticle): string {
  const direct = cleanWhitespace(article.image_url || '');
  if (direct && !/^data:/i.test(direct)) {
    if (/^https?:\/\//i.test(direct)) return direct;
    if (direct.startsWith('/')) return SITE_BASE_URL + direct;
    return SITE_BASE_URL + '/' + direct.replace(/^\.\//, '');
  }

  const imgMatches = [...String(article.content || '').matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)];
  for (const m of imgMatches) {
    const src = cleanWhitespace(m[1] || '');
    if (!src || /^data:/i.test(src)) continue;
    if (/^https?:\/\//i.test(src)) return src;
    if (src.startsWith('/')) return SITE_BASE_URL + src;
    return SITE_BASE_URL + '/' + src.replace(/^\.\//, '');
  }

  return DEFAULT_ARTICLE_IMAGE;
}

export function formatDateID(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta'
    });
  } catch {
    return '';
  }
}

function rewriteLegacyUrl(rawHref: string): { href: string; isExternal: boolean; isLegacyKalkulator: boolean; isLegacyArticle: boolean } {
  const href = cleanWhitespace(decodeBasicEntities(rawHref));
  if (!href || /^(?:javascript|vbscript|data):/i.test(href)) {
    return { href: '', isExternal: false, isLegacyKalkulator: false, isLegacyArticle: false };
  }

  const legacyMatch = href.match(/^https?:\/\/michellesunny\.github\.io\/Ravenmille-Raw\/(.*)$/i);
  if (legacyMatch) {
    let rel = (legacyMatch[1] || 'index.html').replace(/^\/+/, '');
    const isLegacyKalkulator = /^kalkulator\.html(?:\?|#|$)/i.test(rel);
    const isLegacyArticle = /^detail-berita\.html(?:\?|#|$)/i.test(rel);
    if (isLegacyKalkulator) {
      rel = rel.replace(/^kalkulator\.html/i, 'kalkulator-tco.html');
    }
    return {
      href: rel || 'index.html',
      isExternal: false,
      isLegacyKalkulator,
      isLegacyArticle
    };
  }

  const isRavenmilleDomain = /^https?:\/\/(?:www\.)?ravenmille\.my\.id\b/i.test(href);
  const isExternal = /^https?:\/\//i.test(href) && !isRavenmilleDomain;
  return { href, isExternal, isLegacyKalkulator: false, isLegacyArticle: false };
}

export function sanitizeArticleBodyHtml(rawContent: string, articleTitle: string): string {
  let html = String(rawContent || '').trim();
  if (!html) return '';

  const hasTags = /<(?:p|h[1-6]|ul|ol|li|table|div|blockquote|img|strong|b|em|i|a)\b/i.test(html);
  if (!hasTags) {
    return html
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');
  }

  // Strip potentially dangerous blocks & inline event handlers
  html = html
    .replace(/<(script|style|iframe|object|embed|svg|form|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/<h1(\b[^>]*)>/gi, '<h2$1>')
    .replace(/<\/h1>/gi, '</h2>');

  // Remove duplicate article-title heading at top, normalize skipped heading levels & empty headings
  const normTitle = cleanWhitespace(articleTitle).toLowerCase();
  let prevHeadingLevel = 1;
  let prevHeadingText = '';
  let seenFirstBlock = false;
  let currentContext = cleanWhitespace(articleTitle);

  html = html.replace(/<h([2-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (_full, lvlStr, attrs, inner) => {
    const innerText = stripHtmlTags(inner);
    if (!innerText) return '';

    const isFirstHeading = !seenFirstBlock;
    seenFirstBlock = true;
    if (isFirstHeading && normTitle && innerText.toLowerCase() === normTitle) {
      return '';
    }
    if (innerText.toLowerCase() === prevHeadingText.toLowerCase()) {
      return '';
    }

    let level = Math.min(4, parseInt(lvlStr, 10));
    if (level > prevHeadingLevel + 1) {
      level = prevHeadingLevel + 1;
    }
    prevHeadingLevel = level;
    prevHeadingText = innerText;
    currentContext = innerText;

    const classMatch = String(attrs || '').match(/\bclass=["']([^"']+)["']/i);
    const clsAttr = classMatch ? ` class="${escapeHtml(classMatch[1])}"` : '';
    return `<h${level}${clsAttr}>${inner}</h${level}>`;
  });

  // Remove empty paragraphs created by Google Docs blank lines & split double <br> into separate <p> blocks
  html = html.replace(/(<p\b[^>]*>)([\s\S]*?)<\/p>/gi, (_m, openTag, inner) => {
    if (/(?:<br\s*\/?>\s*){2,}/i.test(inner)) {
      return inner
        .split(/(?:<br\s*\/?>\s*){2,}/i)
        .map((part: string) => part.trim())
        .filter(Boolean)
        .map((part: string) => `${openTag}${part}</p>`)
        .join('');
    }
    return `${openTag}${inner}</p>`;
  });
  html = html.replace(/<p\b[^>]*>(?:\s|&nbsp;|&#160;)*<\/p>/gi, '');

  // Rewrite legacy Ravenmille GitHub Pages anchors & keep meaningful anchor text
  html = html.replace(/<a\b([^>]*?)href=["']([^"']+)["']([^>]*)>([\s\S]*?)<\/a>/gi, (_full, _pre, rawHref, _post, inner) => {
    const resolved = rewriteLegacyUrl(rawHref);
    if (!resolved.href) return inner;
    const innerText = stripHtmlTags(inner);
    let finalInner = inner;
    if (/michellesunny\.github\.io/i.test(innerText)) {
      if (resolved.isLegacyKalkulator) finalInner = 'Kalkulator TCO';
      else if (resolved.isLegacyArticle) finalInner = 'Artikel Terkait';
    }
    const extraAttrs = resolved.isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeHtml(resolved.href)}"${extraAttrs}>${finalInner}</a>`;
  });

  // Improve descriptive alt attributes on body images using nearest article topic/heading context
  let imgIndex = 0;
  const headingPositions: Array<{ pos: number; text: string }> = [];
  for (const hm of html.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)) {
    const txt = stripHtmlTags(hm[1] || '');
    if (txt && hm.index != null) headingPositions.push({ pos: hm.index, text: txt });
  }

  html = html.replace(/<img\b([^>]*)>/gi, (_full, rawAttrs, offset) => {
    const srcMatch = String(rawAttrs).match(/\bsrc=["']([^"']+)["']/i);
    if (!srcMatch || !srcMatch[1]) return '';
    const src = srcMatch[1];
    if (/^(?:javascript|vbscript):/i.test(src.trim())) return '';

    imgIndex += 1;
    let nearestHeading = currentContext;
    for (const h of headingPositions) {
      if (h.pos < offset) nearestHeading = h.text;
      else break;
    }

    const altMatch = String(rawAttrs).match(/\balt=["']([^"']*)["']/i);
    let altText = altMatch ? cleanWhitespace(decodeBasicEntities(altMatch[1])) : '';
    if (!altText || /^(ilustrasi artikel|image|gambar|foto)$/i.test(altText)) {
      const base = nearestHeading && nearestHeading !== cleanWhitespace(articleTitle)
        ? `Ilustrasi ${nearestHeading} – ${cleanWhitespace(articleTitle)}`
        : `Ilustrasi ${cleanWhitespace(articleTitle) || 'artikel otomotif Ravenmille'}`;
      altText = (imgIndex > 1 && base.length < 110 ? `${base} (Gambar ${imgIndex})` : base).slice(0, 150);
    }

    const clsMatch = String(rawAttrs).match(/\bclass=["']([^"']+)["']/i);
    const cls = clsMatch ? clsMatch[1] : 'rm-img-center';
    return `<img src="${escapeHtml(decodeBasicEntities(src))}" alt="${escapeHtml(altText)}" loading="lazy" referrerpolicy="no-referrer" class="${escapeHtml(cls)}">`;
  });

  // Wrap tables cleanly if not wrapped
  html = html.replace(/(?<!<div class="rm-table-wrap">)<table\b([\s\S]*?)<\/table>/gi, '<div class="rm-table-wrap"><table$1</table></div>');

  return html;
}

export async function fetchArticleById(id: string): Promise<NewsArticle | null> {
  const cleanId = cleanWhitespace(id);
  if (!cleanId || cleanId.length > 80 || !/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
    return null;
  }

  const endpoint =
    `${SUPABASE_URL}/rest/v1/news?select=*` +
    `&id=eq.${encodeURIComponent(cleanId)}` +
    `&is_active=eq.true&limit=1`;

  const res = await fetch(endpoint, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(5000)
  });

  if (!res.ok) return null;
  const rows = (await res.json()) as NewsArticle[];
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

export async function fetchRelatedArticles(excludeId: string): Promise<NewsArticle[]> {
  const endpoint =
    `${SUPABASE_URL}/rest/v1/news?select=id,title,category,excerpt,image_url,created_at` +
    `&is_active=eq.true&id=neq.${encodeURIComponent(excludeId)}` +
    `&order=created_at.desc&limit=2`;

  try {
    const res = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as NewsArticle[];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

export async function fetchAllActiveArticles(): Promise<NewsArticle[]> {
  const endpoint =
    `${SUPABASE_URL}/rest/v1/news?select=*` +
    `&is_active=eq.true&order=created_at.desc`;

  const res = await fetch(endpoint, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) return [];
  const rows = (await res.json()) as NewsArticle[];
  return Array.isArray(rows) ? rows : [];
}

function renderRelatedSectionHtml(related: NewsArticle[]): string {
  if (!related.length) {
    return '<section id="artikel-terkait-section" aria-label="Artikel otomotif terkait" style="display: none;"></section>';
  }

  const cards = related
    .slice(0, 2)
    .map((item) => {
      const cat = cleanWhitespace(item.category || 'BERITA').toUpperCase();
      const href = `detail-berita.html?id=${encodeURIComponent(item.id)}`;
      const excerpt = truncateWordBoundary(item.excerpt || '', 120);
      return (
        '<article class="kartu-utama berita-card" style="padding: 0; overflow: hidden;">' +
          '<div class="berita-card-body">' +
            '<div class="meta-row">' +
              `<span>${escapeHtml(cat)}</span>` +
              '<span aria-hidden="true">·</span>' +
              `<span>${escapeHtml(formatDateID(item.created_at))}</span>` +
            '</div>' +
            `<h3 class="berita-card-title" style="font-size: 1rem;">${escapeHtml(item.title)}</h3>` +
            (excerpt ? `<p class="berita-card-excerpt">${escapeHtml(excerpt)}</p>` : '') +
            `<a href="${href}" class="berita-read-more berita-stretched-link" aria-label="Baca artikel ${escapeHtml(item.title)}">Baca<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></a>` +
          '</div>' +
        '</article>'
      );
    })
    .join('');

  return (
    '<section id="artikel-terkait-section" aria-label="Artikel otomotif terkait" style="display: flex; flex-direction: column; gap: 16px;">' +
      '<div>' +
        '<span class="meta-kicker">Baca Juga.</span>' +
        '<h2 class="judul-seksi" style="margin-top: 4px;">Ulasan Mobil Lain.</h2>' +
      '</div>' +
      `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">${cards}</div>` +
    '</section>'
  );
}

export function renderArticleIntoTemplate(
  templateHtml: string,
  article: NewsArticle,
  related: NewsArticle[]
): string {
  const plainText = stripHtmlTags(article.content || '');
  const seoTitle = buildSeoTitle(article.title, article.category);
  const metaDesc = buildMetaDescription(article, plainText);
  const canonicalUrl = `${SITE_BASE_URL}/detail-berita.html?id=${encodeURIComponent(article.id)}`;
  const ogImage = resolveAbsoluteImageUrl(article);
  const publishedIso = article.created_at ? new Date(article.created_at).toISOString() : '';
  const modifiedIso = article.updated_at || article.created_at
    ? new Date(article.updated_at || article.created_at!).toISOString()
    : publishedIso;
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const sectionName = cleanWhitespace(article.category || 'Otomotif');
  const authorName = cleanWhitespace(article.author || '') || 'Tim Editorial Ravenmille';
  const keywords = extractArticleKeywords(article);

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: cleanWhitespace(article.title),
    description: metaDesc,
    image: [ogImage],
    datePublished: publishedIso || undefined,
    dateModified: modifiedIso || undefined,
    articleSection: sectionName,
    inLanguage: 'id-ID',
    wordCount: wordCount > 0 ? wordCount : undefined,
    keywords: keywords.length ? keywords.join(', ') : undefined,
    author: {
      '@type': 'Organization',
      name: authorName,
      url: SITE_BASE_URL + '/'
    },
    publisher: {
      '@type': 'Organization',
      name: 'Ravenmille Indonesia',
      url: SITE_BASE_URL + '/',
      logo: {
        '@type': 'ImageObject',
        url: DEFAULT_ARTICLE_IMAGE
      }
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl
    }
  };

  const renderedBody = sanitizeArticleBodyHtml(article.content || '', article.title || '');
  const formattedDate = formatDateID(article.created_at);
  const categoryUpper = sectionName.toUpperCase();

  const heroImgHtml = article.image_url
    ? '<div class="kendaraan-image-wrapper" style="max-height: 420px; border-bottom: 2px solid #162447;">' +
        `<img class="kendaraan-image" src="${escapeHtml(resolveAbsoluteImageUrl(article))}" alt="${escapeHtml('Ilustrasi ' + cleanWhitespace(article.title))}" loading="eager" referrerpolicy="no-referrer">` +
      '</div>'
    : '';

  const articleSectionHtml =
    `<article id="detail-berita-artikel" data-ssr-article-id="${escapeHtml(article.id)}">` +
      '<div class="kartu-utama" style="padding: 0; overflow: hidden;">' +
        heroImgHtml +
        '<div class="artikel-detail-body">' +
          '<header>' +
            '<div class="meta-row" style="margin-bottom: 12px;">' +
              `<span>${escapeHtml(categoryUpper)}</span>` +
              '<span aria-hidden="true">·</span>' +
              `<time datetime="${escapeHtml(publishedIso)}">${escapeHtml(formattedDate)}</time>` +
            '</div>' +
            `<h1 class="judul-halaman">${escapeHtml(cleanWhitespace(article.title))}</h1>` +
          '</header>' +
          `<div class="artikel-isi-paragraf">${renderedBody}</div>` +
        '</div>' +
      '</div>' +
    '</article>';

  const relatedSectionHtml = renderRelatedSectionHtml(related);
  const topicLower = extractArticleTopic(article).toLowerCase();
  let aboutIntro: string;
  if (topicLower) {
    aboutIntro = formattedDate
      ? `Ulasan bertopik ${topicLower} ini terbit pada ${formattedDate}.`
      : `Ulasan bertopik ${topicLower} ini dibuat untuk bantu Anda beli mobil.`;
  } else {
    aboutIntro = formattedDate
      ? `Ulasan ini terbit pada ${formattedDate} untuk bantu Anda.`
      : 'Teks ini dibuat khusus untuk bantu Anda saat mau beli mobil.';
  }
  const aboutParagraph =
    `${aboutIntro} Anda bisa cek hitung biaya rutin mobil tiap bulan sejak awal. ` +
    'Kabar di dalam teks ini bantu Anda nilai harga pasar mobil. ' +
    'Pakai poin ini agar Anda tidak salah pilih unit bekas bagus. ' +
    'Baca tiap tips penting dulu saat Anda mau cek fisik unit. ' +
    'Tiap ulasan hadir agar niat beli mobil jadi jauh lebih aman.';
  const aboutSectionHtml =
    '<section id="tentang-artikel-ini" class="kartu-utama" aria-labelledby="tentang-artikel-heading">' +
      '<h2 id="tentang-artikel-heading" class="judul-seksi" style="font-size: 1.1rem;">Tentang artikel ini</h2>' +
      `<p id="tentang-artikel-paragraf" style="margin-top: 10px; font-size: 0.9375rem; line-height: 1.65; color: #334155;">${escapeHtml(aboutParagraph)}</p>` +
    '</section>';

  let out = templateHtml;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seoTitle)}</title>`);
  out = out.replace(
    /<meta name="description" content="[^"]*">/i,
    `<meta name="description" content="${escapeHtml(metaDesc)}">`
  );
  out = out.replace(/<link rel="canonical" href="[^"]*">\s*/gi, '');
  out = out.replace(
    /<meta name="robots" content="[^"]*">/i,
    `<meta name="robots" content="index, follow">\n  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">`
  );
  out = out.replace(
    /<meta property="og:url" content="[^"]*">/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`
  );
  out = out.replace(
    /<meta property="og:title" content="[^"]*">/i,
    `<meta property="og:title" content="${escapeHtml(seoTitle)}">`
  );
  out = out.replace(
    /<meta property="og:description" content="[^"]*">/i,
    `<meta property="og:description" content="${escapeHtml(metaDesc)}">`
  );
  out = out.replace(
    /<meta property="og:image" content="[^"]*">/i,
    `<meta property="og:image" content="${escapeHtml(ogImage)}">`
  );
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*">/i,
    `<meta name="twitter:title" content="${escapeHtml(seoTitle)}">`
  );
  out = out.replace(
    /<meta name="twitter:description" content="[^"]*">/i,
    `<meta name="twitter:description" content="${escapeHtml(metaDesc)}">`
  );
  out = out.replace(
    /<meta name="twitter:image" content="[^"]*">/i,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`
  );

  const extraArticleMeta =
    (publishedIso ? `\n  <meta property="article:published_time" content="${escapeHtml(publishedIso)}">` : '') +
    (modifiedIso ? `\n  <meta property="article:modified_time" content="${escapeHtml(modifiedIso)}">` : '') +
    `\n  <meta property="article:section" content="${escapeHtml(sectionName)}">`;

  out = out.replace(/(<meta property="og:image" content="[^"]*">)/i, `$1${extraArticleMeta}`);
  out = out.replace(
    /<script id="article-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="article-jsonld" type="application/ld+json">\n  ${JSON.stringify(schema, null, 2).replace(/\n/g, '\n  ')}\n  </script>`
  );

  out = out.replace(/<article id="detail-berita-artikel"[\s\S]*?<\/article>/i, articleSectionHtml);
  out = out.replace(/<section id="tentang-artikel-ini"[\s\S]*?<\/section>/i, aboutSectionHtml);
  out = out.replace(/<section id="artikel-terkait-section"[\s\S]*?<\/section>/i, relatedSectionHtml);

  return out;
}

export function renderNotFoundIntoTemplate(templateHtml: string): string {
  const notFoundArticle =
    '<article id="detail-berita-artikel" data-ssr-article-id="not-found">' +
      '<div class="kartu-utama artikel-detail-body" style="text-align: center;">' +
        '<h1 class="judul-halaman" style="margin-bottom: 10px;">Artikel Tidak Ditemukan</h1>' +
        '<p class="teks-pengantar" style="margin: 0 auto 18px;">Teks tidak ada. Pos ini belum terbit atau sudah dihapus.</p>' +
        '<div class="mobile-stack-actions" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;">' +
          '<a href="berita-otomotif.html" class="btn btn-primary">Berita</a>' +
          '<a href="kalkulator-tco.html" class="btn btn-secondary">Kalkulator</a>' +
        '</div>' +
      '</div>' +
    '</article>';

  let out = templateHtml;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, '<title>Artikel Tidak Ditemukan | Ravenmille Indonesia</title>');
  out = out.replace(
    /<meta name="description" content="[^"]*">/i,
    '<meta name="description" content="Artikel yang Anda cari tidak tersedia. Jelajahi panduan TCO dan berita otomotif lainnya di Ravenmille Indonesia.">'
  );
  out = out.replace(/<meta name="robots" content="[^"]*">/i, '<meta name="robots" content="noindex, nofollow">');
  out = out.replace(/<link rel="canonical" href="[^"]*">\s*/gi, '');
  out = out.replace(/<script id="article-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>\s*/i, '');
  out = out.replace(/<article id="detail-berita-artikel"[\s\S]*?<\/article>/i, notFoundArticle);
  out = out.replace(/<section id="tentang-artikel-ini"[\s\S]*?<\/section>\s*/i, '');
  return out;
}

export function generateSitemapXml(articles: NewsArticle[]): string {
  const today = new Date().toISOString().slice(0, 10);
  const staticUrls = [
    { loc: `${SITE_BASE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_BASE_URL}/kalkulator-tco.html`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_BASE_URL}/analisis-risiko.html`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_BASE_URL}/komparasi-kendaraan.html`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_BASE_URL}/masalah-kendaraan.html`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_BASE_URL}/bengkel-inspektor.html`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_BASE_URL}/berita-otomotif.html`, lastmod: today, changefreq: 'daily', priority: '0.8' },
    { loc: `${SITE_BASE_URL}/langganan.html`, lastmod: today, changefreq: 'monthly', priority: '0.8' }
  ];

  const articleUrls = articles.map((a) => ({
    loc: `${SITE_BASE_URL}/detail-berita.html?id=${encodeURIComponent(a.id)}`,
    lastmod: (a.updated_at || a.created_at || today).slice(0, 10),
    changefreq: 'monthly',
    priority: '0.7'
  }));

  const entries = [...staticUrls, ...articleUrls]
    .map(
      (u) =>
        `  <url>\n` +
        `    <loc>${escapeHtml(u.loc)}</loc>\n` +
        `    <lastmod>${escapeHtml(u.lastmod)}</lastmod>\n` +
        `    <changefreq>${u.changefreq}</changefreq>\n` +
        `    <priority>${u.priority}</priority>\n` +
        `  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}
