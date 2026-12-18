/* ==========================================================================
   Ravenmille – Detail Artikel Otomotif & Dynamic SEO Engine
   ========================================================================== */

(function () {
  'use strict';

  var BASE_URL = 'https://ravenmille.my.id';
  var DEFAULT_IMAGE = BASE_URL + '/assets/aistudio/41e99c64-bb56-4a49-b805-25ba389725f0_removalai_preview_e589ba91.png';

  function cleanWhitespace(text) {
    return String(text || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function truncateWordBoundary(text, maxLen) {
    var clean = cleanWhitespace(text);
    if (clean.length <= maxLen) return clean;
    var cut = clean.slice(0, maxLen);
    var lastSpace = cut.lastIndexOf(' ');
    if (lastSpace >= Math.floor(maxLen * 0.6)) {
      cut = cut.slice(0, lastSpace);
    }
    return cut.replace(/[,:;.\-–—]+$/, '').trim();
  }

  function countWords(text) {
    return cleanWhitespace(text)
      .replace(/[|–—\-:/,.;!?()[\]"]+/g, ' ')
      .split(/\s+/)
      .filter(Boolean).length;
  }

  function buildSeoTitle(rawTitle, category) {
    var title = cleanWhitespace(rawTitle) || 'Panduan Analisis Otomotif Indonesia';
    var cat = cleanWhitespace(category).toUpperCase();
    var suffix = ' | Ravenmille';
    var branded = title + suffix;

    if (countWords(branded) >= 6 && branded.length <= 66) {
      return branded;
    }

    if (countWords(branded) < 6) {
      var map = {
        ANALISIS: 'Analisis Biaya & Kepemilikan Mobil',
        TIPS: 'Panduan Inspeksi & Beli Mobil Bekas',
        PANDUAN: 'Panduan Lengkap Pemilik Kendaraan',
        BERITA: 'Berita & Riset Otomotif Indonesia'
      };
      var addition = map[cat] || 'Panduan Hitung Biaya & Risiko Mobil';
      var expanded = title + ': ' + addition + suffix;
      if (expanded.length <= 68 && countWords(expanded) >= 6) return expanded;
      return title + ' – Panduan Otomotif Indonesia' + suffix;
    }

    if (countWords(title) >= 6 && title.length <= 60) {
      return title;
    }

    return truncateWordBoundary(title, 66 - suffix.length) + suffix;
  }

  function formatTopicDisplay(val) {
    var clean = cleanWhitespace(val);
    if (!clean) return '';
    if (clean === clean.toUpperCase()) {
      return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
    }
    return clean;
  }

  function extractArticleTopic(article) {
    if (!article || typeof article !== 'object') return '';
    var candidates = [article.keywords, article.tags, article.tag, article.category, article.kategori];
    for (var i = 0; i < candidates.length; i++) {
      var raw = candidates[i];
      if (Array.isArray(raw)) {
        var joined = raw.map(cleanWhitespace).filter(Boolean).slice(0, 2).join(', ');
        if (joined) return joined;
      } else if (typeof raw === 'string') {
        var cleaned = cleanWhitespace(raw);
        if (cleaned) {
          if (cleaned.indexOf(',') !== -1) {
            return cleaned.split(',').map(cleanWhitespace).filter(Boolean).slice(0, 2).join(', ');
          }
          return cleaned;
        }
      }
    }
    return '';
  }

  function buildMetaDescription(article, plainText) {
    var excerpt = cleanWhitespace(article.excerpt);
    var bodyText = cleanWhitespace(plainText);
    var topic = extractArticleTopic(article);

    // Avoid repeating title or raw URL at the beginning of body text fallback
    if (bodyText && article.title) {
      var normTitle = cleanWhitespace(article.title);
      if (bodyText.toLowerCase().indexOf(normTitle.toLowerCase()) === 0) {
        bodyText = cleanWhitespace(bodyText.slice(normTitle.length));
      }
    }
    bodyText = bodyText.replace(/^https?:\/\/\S+\s*/i, '').trim();

    var combined = excerpt;
    if (!combined) {
      combined = bodyText;
    } else if (combined.length < 135 && bodyText) {
      combined = combined.replace(/[.!?]+$/, '') + '. ' + bodyText;
    }

    if (!combined) {
      combined = 'Pelajari analisis biaya kepemilikan kendaraan (TCO), inspeksi mobil bekas, dan tips objektif di Ravenmille Indonesia.';
    }

    if (topic && combined.slice(0, 150).toLowerCase().indexOf(topic.toLowerCase()) === -1) {
      combined = formatTopicDisplay(topic) + ': ' + combined;
    }

    if (combined.length < 120) {
      combined = combined.replace(/[.!?]+$/, '') + '. Baca panduan lengkap di Ravenmille Indonesia.';
    }

    if (combined.length <= 160) {
      return combined;
    }

    return truncateWordBoundary(combined, 157) + '...';
  }

  function resolveAbsoluteUrl(url) {
    var val = cleanWhitespace(url);
    if (!val || /^data:/i.test(val)) return '';
    if (/^https?:\/\//i.test(val)) return val;
    if (val.charAt(0) === '/') return BASE_URL + val;
    return BASE_URL + '/' + val.replace(/^\.\//, '');
  }

  function resolveArticleImage(article, ui) {
    var direct = resolveAbsoluteUrl(article.image_url);
    if (direct) return direct;
    var firstImg = ui && typeof ui.extractFirstImageUrl === 'function'
      ? ui.extractFirstImageUrl(article.content || '')
      : '';
    var fromContent = resolveAbsoluteUrl(firstImg);
    if (fromContent) return fromContent;
    return DEFAULT_IMAGE;
  }

  function setOrCreateMeta(attrName, attrVal, content) {
    if (!content) return;
    var selector = 'meta[' + attrName + '="' + attrVal + '"]';
    var tag = document.head.querySelector(selector);
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attrName, attrVal);
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', content);
  }

  function removeMeta(attrName, attrVal) {
    var tag = document.head.querySelector('meta[' + attrName + '="' + attrVal + '"]');
    if (tag) tag.remove();
  }

  function setCanonicalUrl(url) {
    var existing = document.head.querySelectorAll('link[rel="canonical"]');
    for (var i = existing.length - 1; i >= 1; i--) {
      existing[i].remove();
    }
    var link = existing[0] || null;
    if (!url) {
      if (link) link.remove();
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  function setJsonLd(data) {
    var script = document.getElementById('article-jsonld');
    if (!data) {
      if (script) script.remove();
      return;
    }
    if (!script) {
      script = document.createElement('script');
      script.id = 'article-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data, null, 2);
  }

  function applyDynamicSeoMetadata(article, plainText, ui) {
    var seoTitle = buildSeoTitle(article.title, article.category);
    var metaDescription = buildMetaDescription(article, plainText);
    var canonicalUrl = BASE_URL + '/detail-berita.html?id=' + encodeURIComponent(article.id);
    var ogImage = resolveArticleImage(article, ui);
    var publishedIso = article.created_at ? new Date(article.created_at).toISOString() : '';
    var modifiedIso = (article.updated_at || article.created_at)
      ? new Date(article.updated_at || article.created_at).toISOString()
      : publishedIso;
    var wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
    var authorName = cleanWhitespace(article.author) || 'Tim Editorial Ravenmille';
    var sectionName = cleanWhitespace(article.category) || 'Otomotif';

    document.title = seoTitle;
    setCanonicalUrl(canonicalUrl);
    setOrCreateMeta('name', 'description', metaDescription);
    setOrCreateMeta('name', 'robots', 'index, follow');

    setOrCreateMeta('property', 'og:type', 'article');
    setOrCreateMeta('property', 'og:site_name', 'Ravenmille Indonesia');
    setOrCreateMeta('property', 'og:locale', 'id_ID');
    setOrCreateMeta('property', 'og:url', canonicalUrl);
    setOrCreateMeta('property', 'og:title', seoTitle);
    setOrCreateMeta('property', 'og:description', metaDescription);
    setOrCreateMeta('property', 'og:image', ogImage);

    if (publishedIso) setOrCreateMeta('property', 'article:published_time', publishedIso);
    if (modifiedIso) setOrCreateMeta('property', 'article:modified_time', modifiedIso);
    setOrCreateMeta('property', 'article:section', sectionName);

    setOrCreateMeta('name', 'twitter:card', 'summary_large_image');
    setOrCreateMeta('name', 'twitter:title', seoTitle);
    setOrCreateMeta('name', 'twitter:description', metaDescription);
    setOrCreateMeta('name', 'twitter:image', ogImage);

    var schema = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: cleanWhitespace(article.title),
      description: metaDescription,
      image: [ogImage],
      datePublished: publishedIso || undefined,
      dateModified: modifiedIso || undefined,
      articleSection: sectionName,
      inLanguage: 'id-ID',
      wordCount: wordCount > 0 ? wordCount : undefined,
      author: {
        '@type': 'Organization',
        name: authorName,
        url: BASE_URL + '/'
      },
      publisher: {
        '@type': 'Organization',
        name: 'Ravenmille Indonesia',
        url: BASE_URL + '/',
        logo: {
          '@type': 'ImageObject',
          url: DEFAULT_IMAGE
        }
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl
      }
    };

    setJsonLd(schema);
  }

  function applyNotFoundSeo() {
    document.title = 'Artikel Tidak Ditemukan | Ravenmille Indonesia';
    setOrCreateMeta('name', 'robots', 'noindex, nofollow');
    setOrCreateMeta('name', 'description', 'Artikel yang Anda cari tidak tersedia atau telah dipindahkan. Jelajahi panduan TCO dan berita otomotif lainnya di Ravenmille.');
    setCanonicalUrl('');
    removeMeta('property', 'article:published_time');
    removeMeta('property', 'article:modified_time');
    removeMeta('property', 'article:section');
    setJsonLd(null);
  }

  function renderArticle(article) {
    var ui = window.RavenmilleUI;
    var container = document.getElementById('detail-berita-artikel');
    if (!container) return;

    var plainText = ui.extractPlainText(article.content || '');
    applyDynamicSeoMetadata(article, plainText, ui);

    var renderedBodyHtml = ui.renderRichContent(article.content || '', {
      articleTitle: article.title || ''
    });

    var formattedDate = ui.formatDateID(article.created_at);
    var isoDate = article.created_at ? new Date(article.created_at).toISOString() : '';
    var categoryText = (article.category || 'BERITA').toUpperCase();

    container.innerHTML =
      '<div class="kartu-utama" style="padding: 0; overflow: hidden;">' +
        (article.image_url
          ? '<div class="kendaraan-image-wrapper" style="max-height: 420px; border-bottom: 2px solid #162447;">' +
              ui.renderKendaraanImage(article.image_url, 'Ilustrasi ' + article.title, article.title) +
            '</div>'
          : '') +
        '<div class="artikel-detail-body">' +
          '<header>' +
            '<div class="meta-row" style="margin-bottom: 12px;">' +
              '<span>' + ui.escapeHtml(categoryText) + '</span>' +
              '<span aria-hidden="true">·</span>' +
              '<time datetime="' + ui.escapeHtml(isoDate) + '">' + ui.escapeHtml(formattedDate) + '</time>' +
            '</div>' +
            '<h1 class="judul-halaman">' + ui.escapeHtml(article.title) + '</h1>' +
          '</header>' +
          '<div class="artikel-isi-paragraf">' +
            renderedBodyHtml +
          '</div>' +
        '</div>' +
      '</div>';

    var topicValue = extractArticleTopic(article);
    updateAboutArticleSection(topicValue, formattedDate);
  }

  function updateAboutArticleSection(topicText, formattedDate) {
    var section = document.getElementById('tentang-artikel-ini');
    var para = document.getElementById('tentang-artikel-paragraf');
    if (!section || !para) return;
    section.style.display = '';
    var topicLower = cleanWhitespace(topicText).toLowerCase();
    var introSentence;
    if (topicLower) {
      introSentence = formattedDate
        ? 'Artikel bertopik ' + topicLower + ' ini terbit pada ' + formattedDate + '.'
        : 'Artikel bertopik ' + topicLower + ' ini dibuat untuk calon pembeli mobil.';
    } else {
      introSentence = formattedDate
        ? 'Artikel ini terbit pada ' + formattedDate + '.'
        : 'Artikel ini dibuat untuk calon pembeli mobil.';
    }
    para.textContent =
      introSentence + ' ' +
      'Tulisan ini memberi panduan praktis bagi calon pembeli mobil. ' +
      'Anda bisa memahami hitungan biaya rutin sebelum membeli unit. ' +
      'Informasi di dalamnya membantu Anda menilai risiko dan harga wajar. ' +
      'Gunakan catatan ini untuk membandingkan pilihan mobil secara lebih tenang. ' +
      'Baca poin penting di atas sebelum Anda melihat unit secara langsung. ' +
      'Semua ulasan disusun agar keputusan beli mobil terasa lebih aman.';
  }

  async function loadRelatedArticles(currentId) {
    var section = document.getElementById('artikel-terkait-section');
    var ui = window.RavenmilleUI;
    if (!section || !window.RAVENMILLE_SUPABASE || !currentId) return;

    try {
      var res = await window.RAVENMILLE_SUPABASE
        .from('news')
        .select('id, title, category, excerpt, image_url, created_at')
        .eq('is_active', true)
        .neq('id', currentId)
        .order('created_at', { ascending: false })
        .limit(2);

      if (res.error || !Array.isArray(res.data) || !res.data.length) return;

      section.style.display = 'flex';
      section.style.flexDirection = 'column';
      section.style.gap = '16px';

      var cardsHtml = res.data.slice(0, 2).map(function (item) {
        var cat = (item.category || 'BERITA').toUpperCase();
        var href = 'detail-berita.html?id=' + encodeURIComponent(item.id);
        var excerpt = cleanWhitespace(item.excerpt || '').slice(0, 120);
        return (
          '<article class="kartu-utama berita-card" style="padding: 0; overflow: hidden;">' +
            '<div class="berita-card-body">' +
              '<div class="meta-row">' +
                '<span>' + ui.escapeHtml(cat) + '</span>' +
                '<span aria-hidden="true">·</span>' +
                '<span>' + ui.escapeHtml(ui.formatDateID(item.created_at)) + '</span>' +
              '</div>' +
              '<h3 class="berita-card-title" style="font-size: 1rem;">' + ui.escapeHtml(item.title) + '</h3>' +
              (excerpt ? '<p class="berita-card-excerpt">' + ui.escapeHtml(excerpt) + '</p>' : '') +
              '<a href="' + href + '" class="berita-read-more berita-stretched-link" aria-label="Baca artikel ' + ui.escapeHtml(item.title) + '">Baca<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></a>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      section.innerHTML =
        '<div>' +
          '<span class="meta-kicker">Baca Juga</span>' +
          '<h2 class="judul-seksi" style="margin-top: 4px;">Artikel Otomotif Terkait</h2>' +
        '</div>' +
        '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">' +
          cardsHtml +
        '</div>';
    } catch (e) {
      // Non-critical internal linking section; ignore errors silently
    }
  }

  function renderNotFound(container, message) {
    applyNotFoundSeo();
    var aboutSec = document.getElementById('tentang-artikel-ini');
    if (aboutSec) aboutSec.style.display = 'none';
    if (!container) return;
    container.innerHTML =
      '<div class="kartu-utama artikel-detail-body" style="text-align: center;">' +
        '<h1 class="judul-halaman" style="margin-bottom: 10px;">Artikel Tidak Ditemukan</h1>' +
        '<p class="teks-pengantar" style="margin: 0 auto 18px;">' + message + '</p>' +
        '<div class="mobile-stack-actions" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;">' +
          '<a href="berita-otomotif.html" class="btn btn-primary">Berita</a>' +
          '<a href="kalkulator-tco.html" class="btn btn-secondary">Kalkulator</a>' +
        '</div>' +
      '</div>';
  }

  async function loadDetail() {
    var container = document.getElementById('detail-berita-artikel');
    var id = new URLSearchParams(window.location.search).get('id');

    if (container) {
      var ssrId = container.getAttribute('data-ssr-article-id');
      if (ssrId && ((id && ssrId === id) || ssrId === 'not-found')) {
        return;
      }
    }

    if (!id) {
      renderNotFound(container, 'Tautan artikel tidak lengkap atau ID artikel tidak ditemukan.');
      return;
    }

    if (window.RAVENMILLE_SUPABASE) {
      try {
        var res = await window.RAVENMILLE_SUPABASE
          .from('news')
          .select('*')
          .eq('id', id)
          .eq('is_active', true)
          .single();

        if (!res.error && res.data) {
          renderArticle(res.data);
          loadRelatedArticles(res.data.id);
          return;
        }
      } catch (e) {
        // Fall through to not found state
      }
    }

    renderNotFound(container, 'Artikel tidak ditemukan, belum dipublikasikan, atau telah dihapus.');
  }

  document.addEventListener('DOMContentLoaded', loadDetail);
})();
