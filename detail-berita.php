<?php
declare(strict_types=1);

/**
 * Ravenmille – Server-Side Rendering Fallback for Apache / cPanel Shared Hosting
 * Ensures crawlers (Googlebot, Bruce Clay, social scrapers) receive complete
 * metadata, canonical URL, BlogPosting JSON-LD, H1, and article content in initial HTML.
 */

const SITE_BASE_URL = 'https://ravenmille.my.id';
const DEFAULT_IMAGE = SITE_BASE_URL . '/assets/aistudio/41e99c64-bb56-4a49-b805-25ba389725f0_removalai_preview_e589ba91.png';
const SUPABASE_URL = 'https://ibrynhidfiqbvirasqul.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_SU67SAN1WwLBQK94-srzPA_LxV1mfuo';

function rm_clean_ws(?string $text): string {
  $val = str_replace(["\xc2\xa0", '&nbsp;', '&#160;'], ' ', (string)$text);
  return trim((string)preg_replace('/\s+/u', ' ', $val));
}

function rm_strip_tags_clean(string $html): string {
  $noScripts = (string)preg_replace('/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/i', ' ', $html);
  $plain = html_entity_decode(strip_tags($noScripts), ENT_QUOTES | ENT_HTML5, 'UTF-8');
  return rm_clean_ws($plain);
}

function rm_count_words(string $text): int {
  $clean = rm_clean_ws((string)preg_replace('/[|–—\-:\/,.;!?()\[\]"]+/u', ' ', $text));
  if ($clean === '') return 0;
  $parts = preg_split('/\s+/u', $clean, -1, PREG_SPLIT_NO_EMPTY);
  return is_array($parts) ? count($parts) : 0;
}

function rm_truncate_words(string $text, int $maxLen): string {
  $clean = rm_clean_ws($text);
  if (mb_strlen($clean, 'UTF-8') <= $maxLen) return $clean;
  $cut = mb_substr($clean, 0, $maxLen, 'UTF-8');
  $lastSpace = mb_strrpos($cut, ' ', 0, 'UTF-8');
  if ($lastSpace !== false && $lastSpace >= (int)floor($maxLen * 0.55)) {
    $cut = mb_substr($cut, 0, $lastSpace, 'UTF-8');
  }
  return trim((string)preg_replace('/[,:;.\-–—]+$/u', '', $cut));
}

function rm_build_seo_title(string $rawTitle, string $category = ''): string {
  $title = rm_clean_ws($rawTitle);
  if ($title === '') $title = 'Panduan Analisis Otomotif Indonesia';
  $cat = strtoupper(rm_clean_ws($category));
  $suffix = ' | Ravenmille';
  $branded = $title . $suffix;

  if (rm_count_words($branded) >= 6 && mb_strlen($branded, 'UTF-8') <= 66) {
    return $branded;
  }

  if (rm_count_words($branded) < 6) {
    $map = [
      'ANALISIS' => 'Analisis Biaya & Kepemilikan Mobil',
      'TIPS' => 'Panduan Inspeksi & Beli Mobil Bekas',
      'PANDUAN' => 'Panduan Lengkap Pemilik Kendaraan',
      'BERITA' => 'Berita & Riset Otomotif Indonesia',
    ];
    $addition = $map[$cat] ?? 'Panduan Hitung Biaya & Risiko Mobil';
    $expanded = $title . ': ' . $addition . $suffix;
    if (mb_strlen($expanded, 'UTF-8') <= 68 && rm_count_words($expanded) >= 6) {
      return $expanded;
    }
    return $title . ' – Panduan Otomotif Indonesia' . $suffix;
  }

  if (rm_count_words($title) >= 6 && mb_strlen($title, 'UTF-8') <= 60) {
    return $title;
  }

  $maxPart = 66 - mb_strlen($suffix, 'UTF-8');
  return rm_truncate_words($title, $maxPart) . $suffix;
}

function rm_format_topic_display(string $val): string {
  $clean = rm_clean_ws($val);
  if ($clean === '') return '';
  if ($clean === mb_strtoupper($clean, 'UTF-8')) {
    return mb_strtoupper(mb_substr($clean, 0, 1, 'UTF-8'), 'UTF-8') . mb_strtolower(mb_substr($clean, 1, null, 'UTF-8'), 'UTF-8');
  }
  return $clean;
}

function rm_extract_article_topic(array $article): string {
  foreach (['keywords', 'tags', 'tag', 'category', 'kategori'] as $key) {
    if (!isset($article[$key])) continue;
    $raw = $article[$key];
    if (is_array($raw)) {
      $items = array_slice(array_values(array_filter(array_map(fn($v) => rm_clean_ws((string)$v), $raw))), 0, 2);
      if (count($items) > 0) return implode(', ', $items);
    } elseif (is_string($raw)) {
      $cleaned = rm_clean_ws($raw);
      if ($cleaned !== '') {
        if (strpos($cleaned, ',') !== false) {
          $parts = array_slice(array_values(array_filter(array_map('rm_clean_ws', explode(',', $cleaned)))), 0, 2);
          return implode(', ', $parts);
        }
        return $cleaned;
      }
    }
  }
  return '';
}

function rm_build_meta_description(array $article, string $plainText): string {
  $excerpt = rm_clean_ws((string)($article['excerpt'] ?? ''));
  $body = rm_clean_ws($plainText);
  $normTitle = rm_clean_ws((string)($article['title'] ?? ''));
  $topic = rm_extract_article_topic($article);

  if ($normTitle !== '' && stripos($body, $normTitle) === 0) {
    $body = rm_clean_ws(mb_substr($body, mb_strlen($normTitle, 'UTF-8'), null, 'UTF-8'));
  }
  $body = trim((string)preg_replace('/^https?:\/\/\S+\s*/i', '', $body));

  $combined = $excerpt;
  if ($combined === '') {
    $combined = $body;
  } elseif (mb_strlen($combined, 'UTF-8') < 135 && $body !== '') {
    $combined = rtrim($combined, '.!?') . '. ' . $body;
  }

  if ($combined === '') {
    $combined = 'Pelajari analisis biaya kepemilikan kendaraan (TCO), inspeksi mobil bekas, dan tips objektif di Ravenmille Indonesia.';
  }

  if ($topic !== '' && mb_stripos(mb_substr($combined, 0, 150, 'UTF-8'), $topic, 0, 'UTF-8') === false) {
    $combined = rm_format_topic_display($topic) . ': ' . $combined;
  }

  if (mb_strlen($combined, 'UTF-8') < 120) {
    $combined = rtrim($combined, '.!?') . '. Baca panduan lengkap di Ravenmille Indonesia.';
  }

  if (mb_strlen($combined, 'UTF-8') <= 160) return $combined;
  return rm_truncate_words($combined, 157) . '...';
}

function rm_resolve_image(array $article): string {
  $direct = rm_clean_ws((string)($article['image_url'] ?? ''));
  if ($direct !== '' && !preg_match('/^data:/i', $direct)) {
    if (preg_match('/^https?:\/\//i', $direct)) return $direct;
    if ($direct[0] === '/') return SITE_BASE_URL . $direct;
    return SITE_BASE_URL . '/' . ltrim($direct, './');
  }
  $content = (string)($article['content'] ?? '');
  if (preg_match_all('/<img\b[^>]*\bsrc=["\']([^"\']+)["\']/i', $content, $matches)) {
    foreach ($matches[1] as $src) {
      $s = rm_clean_ws($src);
      if ($s === '' || preg_match('/^data:/i', $s)) continue;
      if (preg_match('/^https?:\/\//i', $s)) return $s;
      if ($s[0] === '/') return SITE_BASE_URL . $s;
      return SITE_BASE_URL . '/' . ltrim($s, './');
    }
  }
  return DEFAULT_IMAGE;
}

function rm_format_date_id(?string $iso): string {
  if (!$iso) return '';
  $ts = strtotime($iso);
  if ($ts === false) return '';
  $months = [
    1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
    5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
    9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember'
  ];
  $m = (int)date('n', $ts);
  return date('j', $ts) . ' ' . ($months[$m] ?? date('F', $ts)) . ' ' . date('Y', $ts);
}

function rm_supabase_get(string $pathAndQuery): ?array {
  $url = SUPABASE_URL . $pathAndQuery;
  $headers = [
    'apikey: ' . SUPABASE_ANON_KEY,
    'Authorization: Bearer ' . SUPABASE_ANON_KEY,
    'Accept: application/json',
  ];

  $raw = false;
  if (function_exists('curl_init')) {
    $ch = curl_init($url);
    if ($ch !== false) {
      curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_TIMEOUT => 5,
        CURLOPT_CONNECTTIMEOUT => 3,
      ]);
      $raw = curl_exec($ch);
      $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
      curl_close($ch);
      if ($code < 200 || $code >= 300) $raw = false;
    }
  }

  if ($raw === false && ini_get('allow_url_fopen')) {
    $ctx = stream_context_create([
      'http' => [
        'method' => 'GET',
        'header' => implode("\r\n", $headers) . "\r\n",
        'timeout' => 5,
      ]
    ]);
    $raw = @file_get_contents($url, false, $ctx);
  }

  if (!is_string($raw) || $raw === '') return null;
  $decoded = json_decode($raw, true);
  return is_array($decoded) ? $decoded : null;
}

function rm_sanitize_body_html(string $rawContent, string $articleTitle): string {
  $html = trim($rawContent);
  if ($html === '') return '';

  $hasTags = (bool)preg_match('/<(?:p|h[1-6]|ul|ol|li|table|div|blockquote|img|strong|b|em|i|a)\b/i', $html);
  if (!$hasTags) {
    $paras = array_values(array_filter(array_map('trim', (array)preg_split('/\n+/', $html))));
    return implode('', array_map(fn($p) => '<p>' . htmlspecialchars($p, ENT_QUOTES, 'UTF-8') . '</p>', $paras));
  }

  $html = (string)preg_replace('/<(script|style|iframe|object|embed|svg|form|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/i', '', $html);
  $html = (string)preg_replace('/\s+on[a-z]+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $html);
  $html = (string)preg_replace('/<h1(\b[^>]*)>/i', '<h2$1>', $html);
  $html = str_ireplace('</h1>', '</h2>', $html);

  $normTitle = mb_strtolower(rm_clean_ws($articleTitle), 'UTF-8');
  $prevLevel = 1;
  $prevText = '';
  $seenFirst = false;

  $html = (string)preg_replace_callback('/<h([2-6])\b([^>]*)>([\s\S]*?)<\/h\1>/i', function ($m) use ($normTitle, &$prevLevel, &$prevText, &$seenFirst) {
    $text = rm_strip_tags_clean($m[3]);
    if ($text === '') return '';
    $isFirst = !$seenFirst;
    $seenFirst = true;
    $lower = mb_strtolower($text, 'UTF-8');
    if ($isFirst && $normTitle !== '' && $lower === $normTitle) return '';
    if ($lower === $prevText) return '';

    $level = min(4, (int)$m[1]);
    if ($level > $prevLevel + 1) $level = $prevLevel + 1;
    $prevLevel = $level;
    $prevText = $lower;

    $clsAttr = '';
    if (preg_match('/\bclass=["\']([^"\']+)["\']/i', $m[2], $cm)) {
      $clsAttr = ' class="' . htmlspecialchars($cm[1], ENT_QUOTES, 'UTF-8') . '"';
    }
    return '<h' . $level . $clsAttr . '>' . $m[3] . '</h' . $level . '>';
  }, $html);

  $html = (string)preg_replace_callback('/(<p\b[^>]*>)([\s\S]*?)<\/p>/i', function ($m) {
    if (preg_match('/(?:<br\s*\/?>\s*){2,}/i', $m[2])) {
      $parts = array_values(array_filter(array_map('trim', (array)preg_split('/(?:<br\s*\/?>\s*){2,}/i', $m[2]))));
      return implode('', array_map(fn($part) => $m[1] . $part . '</p>', $parts));
    }
    return $m[0];
  }, $html);
  $html = (string)preg_replace('/<p\b[^>]*>(?:\s|&nbsp;|&#160;)*<\/p>/i', '', $html);

  $html = (string)preg_replace_callback('/<a\b([^>]*?)href=["\']([^"\']+)["\']([^>]*)>([\s\S]*?)<\/a>/i', function ($m) {
    $href = html_entity_decode(trim($m[2]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    if ($href === '' || preg_match('/^(?:javascript|vbscript|data):/i', $href)) return $m[4];

    $inner = $m[4];
    $innerPlain = rm_strip_tags_clean($inner);
    $isLegacyCalc = false;
    $isLegacyArt = false;

    if (preg_match('/^https?:\/\/michellesunny\.github\.io\/Ravenmille-Raw\/(.*)$/i', $href, $lm)) {
      $rel = ltrim((string)($lm[1] ?? 'index.html'), '/');
      if (preg_match('/^kalkulator\.html(?:\?|#|$)/i', $rel)) {
        $rel = (string)preg_replace('/^kalkulator\.html/i', 'kalkulator-tco.html', $rel);
        $isLegacyCalc = true;
      } elseif (preg_match('/^detail-berita\.html(?:\?|#|$)/i', $rel)) {
        $isLegacyArt = true;
      }
      $href = $rel !== '' ? $rel : 'index.html';
    }

    if (stripos($innerPlain, 'michellesunny.github.io') !== false) {
      if ($isLegacyCalc) $inner = 'Kalkulator TCO';
      elseif ($isLegacyArt) $inner = 'Artikel Terkait';
    }

    $isExternal = preg_match('/^https?:\/\//i', $href) && !preg_match('/^https?:\/\/(?:www\.)?ravenmille\.my\.id\b/i', $href);
    $attrs = $isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return '<a href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '"' . $attrs . '>' . $inner . '</a>';
  }, $html);

  $imgIndex = 0;
  $html = (string)preg_replace_callback('/<img\b([^>]*)>/i', function ($m) use (&$imgIndex, $articleTitle) {
    if (!preg_match('/\bsrc=["\']([^"\']+)["\']/i', $m[1], $sm)) return '';
    $src = html_entity_decode(trim($sm[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    if ($src === '' || preg_match('/^(?:javascript|vbscript):/i', $src)) return '';

    $imgIndex++;
    $alt = '';
    if (preg_match('/\balt=["\']([^"\']*)["\']/i', $m[1], $am)) {
      $alt = rm_clean_ws(html_entity_decode($am[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }
    if ($alt === '' || preg_match('/^(ilustrasi artikel|image|gambar|foto)$/i', $alt)) {
      $alt = 'Ilustrasi ' . rm_clean_ws($articleTitle);
      if ($imgIndex > 1) $alt .= ' (Gambar ' . $imgIndex . ')';
      $alt = mb_substr($alt, 0, 150, 'UTF-8');
    }
    $cls = 'rm-img-center';
    if (preg_match('/\bclass=["\']([^"\']+)["\']/i', $m[1], $cm)) $cls = $cm[1];
    return '<img src="' . htmlspecialchars($src, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars($alt, ENT_QUOTES, 'UTF-8') . '" loading="lazy" referrerpolicy="no-referrer" class="' . htmlspecialchars($cls, ENT_QUOTES, 'UTF-8') . '">';
  }, $html);

  return $html;
}

$templatePath = __DIR__ . '/detail-berita.html';
$templateHtml = is_file($templatePath) ? (string)file_get_contents($templatePath) : '';

$rawId = isset($_GET['id']) ? trim((string)$_GET['id']) : '';
$safeId = preg_replace('/[^a-zA-Z0-9_-]/', '', $rawId);

header('Content-Type: text/html; charset=utf-8');

if ($rawId === '' || $safeId === '') {
  if ($templateHtml !== '') {
    echo preg_replace('/<meta name="robots" content="[^"]*">/i', '<meta name="robots" content="noindex, follow">', $templateHtml);
  }
  exit;
}

$rows = rm_supabase_get('/rest/v1/news?select=*&id=eq.' . rawurlencode($safeId) . '&is_active=eq.true&limit=1');

if ($rows === null) {
  $prerendered = __DIR__ . '/prerendered/' . $safeId . '.html';
  if (is_file($prerendered)) {
    readfile($prerendered);
    exit;
  }
  echo $templateHtml;
  exit;
}

if (count($rows) === 0) {
  http_response_code(404);
  $notFoundHtml = $templateHtml;
  $notFoundBlock =
    '<article id="detail-berita-artikel" data-ssr-article-id="not-found">' .
      '<div class="kartu-utama artikel-detail-body" style="text-align: center;">' .
        '<h1 class="judul-halaman" style="margin-bottom: 10px;">Artikel Tidak Ditemukan</h1>' .
        '<p class="teks-pengantar" style="margin: 0 auto 18px;">Teks tidak ada. Pos ini belum terbit atau sudah dihapus.</p>' .
        '<div class="mobile-stack-actions" style="display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;">' .
          '<a href="berita-otomotif.html" class="btn btn-primary">Berita</a>' .
          '<a href="kalkulator-tco.html" class="btn btn-secondary">Kalkulator</a>' .
        '</div>' .
      '</div>' .
    '</article>';

  $notFoundHtml = (string)preg_replace('/<title>[\s\S]*?<\/title>/i', '<title>Artikel Tidak Ditemukan | Ravenmille Indonesia</title>', $notFoundHtml);
  $notFoundHtml = (string)preg_replace('/<meta name="robots" content="[^"]*">/i', '<meta name="robots" content="noindex, nofollow">', $notFoundHtml);
  $notFoundHtml = (string)preg_replace('/<link rel="canonical" href="[^"]*">\s*/i', '', $notFoundHtml);
  $notFoundHtml = (string)preg_replace('/<script id="article-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>\s*/i', '', $notFoundHtml);
  $notFoundHtml = (string)preg_replace('/<article id="detail-berita-artikel"[\s\S]*?<\/article>/i', $notFoundBlock, $notFoundHtml);
  $notFoundHtml = (string)preg_replace('/<section id="tentang-artikel-ini"[\s\S]*?<\/section>\s*/i', '', $notFoundHtml);
  echo $notFoundHtml;
  exit;
}

$article = $rows[0];
$related = rm_supabase_get('/rest/v1/news?select=id,title,category,excerpt,image_url,created_at&is_active=eq.true&id=neq.' . rawurlencode($safeId) . '&order=created_at.desc&limit=2') ?? [];

$plainText = rm_strip_tags_clean((string)($article['content'] ?? ''));
$seoTitle = rm_build_seo_title((string)($article['title'] ?? ''), (string)($article['category'] ?? ''));
$metaDesc = rm_build_meta_description($article, $plainText);
$canonicalUrl = SITE_BASE_URL . '/detail-berita.html?id=' . rawurlencode((string)$article['id']);
$ogImage = rm_resolve_image($article);
$createdTs = !empty($article['created_at']) ? strtotime((string)$article['created_at']) : false;
$publishedIso = $createdTs !== false ? gmdate('Y-m-d\TH:i:s\Z', $createdTs) : '';
$modifiedTs = !empty($article['updated_at']) ? strtotime((string)$article['updated_at']) : $createdTs;
$modifiedIso = $modifiedTs !== false ? gmdate('Y-m-d\TH:i:s\Z', $modifiedTs) : $publishedIso;
$wordCount = rm_count_words($plainText);
$sectionName = rm_clean_ws((string)($article['category'] ?? 'Otomotif'));

$schema = [
  '@context' => 'https://schema.org',
  '@type' => 'BlogPosting',
  'headline' => rm_clean_ws((string)$article['title']),
  'description' => $metaDesc,
  'image' => [$ogImage],
  'articleSection' => $sectionName,
  'inLanguage' => 'id-ID',
  'author' => [
    '@type' => 'Organization',
    'name' => 'Tim Editorial Ravenmille',
    'url' => SITE_BASE_URL . '/',
  ],
  'publisher' => [
    '@type' => 'Organization',
    'name' => 'Ravenmille Indonesia',
    'url' => SITE_BASE_URL . '/',
    'logo' => [
      '@type' => 'ImageObject',
      'url' => DEFAULT_IMAGE,
    ],
  ],
  'mainEntityOfPage' => [
    '@type' => 'WebPage',
    '@id' => $canonicalUrl,
  ],
];
if ($publishedIso !== '') $schema['datePublished'] = $publishedIso;
if ($modifiedIso !== '') $schema['dateModified'] = $modifiedIso;
if ($wordCount > 0) $schema['wordCount'] = $wordCount;

$bodyHtml = rm_sanitize_body_html((string)($article['content'] ?? ''), (string)($article['title'] ?? ''));
$heroHtml = '';
if (!empty($article['image_url'])) {
  $heroHtml =
    '<div class="kendaraan-image-wrapper" style="max-height: 420px; border-bottom: 2px solid #162447;">' .
      '<img class="kendaraan-image" src="' . htmlspecialchars($ogImage, ENT_QUOTES, 'UTF-8') . '" alt="' . htmlspecialchars('Ilustrasi ' . rm_clean_ws((string)$article['title']), ENT_QUOTES, 'UTF-8') . '" loading="eager" referrerpolicy="no-referrer">' .
    '</div>';
}

$articleHtml =
  '<article id="detail-berita-artikel" data-ssr-article-id="' . htmlspecialchars((string)$article['id'], ENT_QUOTES, 'UTF-8') . '">' .
    '<div class="kartu-utama" style="padding: 0; overflow: hidden;">' .
      $heroHtml .
      '<div class="artikel-detail-body">' .
        '<header>' .
          '<div class="meta-row" style="margin-bottom: 12px;">' .
            '<span>' . htmlspecialchars(strtoupper($sectionName), ENT_QUOTES, 'UTF-8') . '</span>' .
            '<span aria-hidden="true">·</span>' .
            '<time datetime="' . htmlspecialchars($publishedIso, ENT_QUOTES, 'UTF-8') . '">' . htmlspecialchars(rm_format_date_id($article['created_at'] ?? null), ENT_QUOTES, 'UTF-8') . '</time>' .
          '</div>' .
          '<h1 class="judul-halaman">' . htmlspecialchars(rm_clean_ws((string)$article['title']), ENT_QUOTES, 'UTF-8') . '</h1>' .
        '</header>' .
        '<div class="artikel-isi-paragraf">' . $bodyHtml . '</div>' .
      '</div>' .
    '</div>' .
  '</article>';

$relatedHtml = '<section id="artikel-terkait-section" aria-label="Artikel otomotif terkait" style="display: none;"></section>';
if (count($related) > 0) {
  $cards = '';
  foreach (array_slice($related, 0, 2) as $item) {
    $cat = strtoupper(rm_clean_ws((string)($item['category'] ?? 'BERITA')));
    $href = 'detail-berita.html?id=' . rawurlencode((string)$item['id']);
    $exc = rm_truncate_words((string)($item['excerpt'] ?? ''), 120);
    $cards .=
      '<article class="kartu-utama berita-card" style="padding: 0; overflow: hidden;">' .
        '<div class="berita-card-body">' .
          '<div class="meta-row"><span>' . htmlspecialchars($cat, ENT_QUOTES, 'UTF-8') . '</span><span aria-hidden="true">·</span><span>' . htmlspecialchars(rm_format_date_id($item['created_at'] ?? null), ENT_QUOTES, 'UTF-8') . '</span></div>' .
          '<h3 class="berita-card-title" style="font-size: 1rem;">' . htmlspecialchars((string)$item['title'], ENT_QUOTES, 'UTF-8') . '</h3>' .
          ($exc !== '' ? '<p class="berita-card-excerpt">' . htmlspecialchars($exc, ENT_QUOTES, 'UTF-8') . '</p>' : '') .
          '<a href="' . htmlspecialchars($href, ENT_QUOTES, 'UTF-8') . '" class="berita-read-more berita-stretched-link" aria-label="Baca artikel ' . htmlspecialchars((string)$item['title'], ENT_QUOTES, 'UTF-8') . '">Baca<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></a>' .
        '</div>' .
      '</article>';
  }
  $relatedHtml =
    '<section id="artikel-terkait-section" aria-label="Artikel otomotif terkait" style="display: flex; flex-direction: column; gap: 16px;">' .
      '<div><span class="meta-kicker">Baca Juga.</span><h2 class="judul-seksi" style="margin-top: 4px;">Ulasan Mobil Lain.</h2></div>' .
      '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;">' . $cards . '</div>' .
    '</section>';
}

$formattedDate = rm_format_date_id($article['created_at'] ?? null);
$topicLower = mb_strtolower(rm_extract_article_topic($article), 'UTF-8');
if ($topicLower !== '') {
  $aboutIntro = $formattedDate !== ''
    ? 'Ulasan bertopik ' . $topicLower . ' ini terbit pada ' . $formattedDate . '.'
    : 'Ulasan bertopik ' . $topicLower . ' ini dibuat untuk bantu Anda beli mobil.';
} else {
  $aboutIntro = $formattedDate !== ''
    ? 'Ulasan ini terbit pada ' . $formattedDate . ' untuk bantu Anda.'
    : 'Teks ini dibuat khusus untuk bantu Anda saat mau beli mobil.';
}
$aboutParagraph =
  $aboutIntro . ' Anda bisa cek hitung biaya rutin mobil tiap bulan sejak awal. ' .
  'Kabar di dalam teks ini bantu Anda nilai harga pasar mobil. ' .
  'Pakai poin ini agar Anda tidak salah pilih unit bekas bagus. ' .
  'Baca tiap tips penting dulu saat Anda mau cek fisik unit. ' .
  'Tiap ulasan hadir agar niat beli mobil jadi jauh lebih aman.';
$aboutHtml =
  '<section id="tentang-artikel-ini" class="kartu-utama" aria-labelledby="tentang-artikel-heading">' .
    '<h2 id="tentang-artikel-heading" class="judul-seksi" style="font-size: 1.1rem;">Tentang artikel ini</h2>' .
    '<p id="tentang-artikel-paragraf" style="margin-top: 10px; font-size: 0.9375rem; line-height: 1.65; color: #334155;">' . htmlspecialchars($aboutParagraph, ENT_QUOTES, 'UTF-8') . '</p>' .
  '</section>';

$out = $templateHtml;
$escTitle = htmlspecialchars($seoTitle, ENT_QUOTES, 'UTF-8');
$escDesc = htmlspecialchars($metaDesc, ENT_QUOTES, 'UTF-8');
$escCanon = htmlspecialchars($canonicalUrl, ENT_QUOTES, 'UTF-8');
$escImg = htmlspecialchars($ogImage, ENT_QUOTES, 'UTF-8');

$out = (string)preg_replace('/<title>[\s\S]*?<\/title>/i', '<title>' . $escTitle . '</title>', $out);
$out = (string)preg_replace('/<meta name="description" content="[^"]*">/i', '<meta name="description" content="' . $escDesc . '">', $out);
$out = (string)preg_replace('/<link rel="canonical" href="[^"]*">\s*/i', '', $out);
$out = (string)preg_replace('/<meta name="robots" content="[^"]*">/i', "<meta name=\"robots\" content=\"index, follow\">\n  <link rel=\"canonical\" href=\"" . $escCanon . "\">", $out);
$out = (string)preg_replace('/<meta property="og:url" content="[^"]*">/i', '<meta property="og:url" content="' . $escCanon . '">', $out);
$out = (string)preg_replace('/<meta property="og:title" content="[^"]*">/i', '<meta property="og:title" content="' . $escTitle . '">', $out);
$out = (string)preg_replace('/<meta property="og:description" content="[^"]*">/i', '<meta property="og:description" content="' . $escDesc . '">', $out);
$out = (string)preg_replace('/<meta property="og:image" content="[^"]*">/i', '<meta property="og:image" content="' . $escImg . '">', $out);
$out = (string)preg_replace('/<meta name="twitter:title" content="[^"]*">/i', '<meta name="twitter:title" content="' . $escTitle . '">', $out);
$out = (string)preg_replace('/<meta name="twitter:description" content="[^"]*">/i', '<meta name="twitter:description" content="' . $escDesc . '">', $out);
$out = (string)preg_replace('/<meta name="twitter:image" content="[^"]*">/i', '<meta name="twitter:image" content="' . $escImg . '">', $out);
$out = (string)preg_replace(
  '/<script id="article-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i',
  '<script id="article-jsonld" type="application/ld+json">' . json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . '</script>',
  $out
);
$out = (string)preg_replace('/<article id="detail-berita-artikel"[\s\S]*?<\/article>/i', $articleHtml, $out);
$out = (string)preg_replace('/<section id="tentang-artikel-ini"[\s\S]*?<\/section>/i', $aboutHtml, $out);
$out = (string)preg_replace('/<section id="artikel-terkait-section"[\s\S]*?<\/section>/i', $relatedHtml, $out);

echo $out;
