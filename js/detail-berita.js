/* ==========================================================================
   Ravenmille – Detail Artikel Otomotif
   ========================================================================== */

(function () {
  'use strict';

  function renderArticle(article) {
    var ui = window.RavenmilleUI;
    var container = document.getElementById('detail-berita-artikel');
    if (!container) return;

    document.title = article.title + ' | Ravenmille';
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && (article.excerpt || article.content)) {
      var descSource = article.excerpt || ui.extractPlainText(article.content);
      metaDesc.setAttribute('content', descSource.slice(0, 155));
    }

    container.innerHTML =
      '<div class="kartu-utama" style="padding: 0; overflow: hidden;">' +
        (article.image_url
          ? '<div class="kendaraan-image-wrapper" style="max-height: 420px; border-bottom: 2px solid #162447;">' +
              ui.renderKendaraanImage(article.image_url, 'Ilustrasi berita ' + article.title, article.title) +
            '</div>'
          : '') +
        '<div class="artikel-detail-body">' +
          '<div class="meta-row" style="margin-bottom: 12px;">' +
            '<span>' + ui.escapeHtml((article.category || 'BERITA').toUpperCase()) + '</span>' +
            '<span aria-hidden="true">·</span>' +
            '<span>' + ui.escapeHtml(ui.formatDateID(article.created_at)) + '</span>' +
          '</div>' +
          '<h1 class="judul-halaman">' + ui.escapeHtml(article.title) + '</h1>' +
          '<div class="artikel-isi-paragraf">' +
            ui.renderRichContent(article.content || '') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  async function loadDetail() {
    var container = document.getElementById('detail-berita-artikel');
    var id = new URLSearchParams(window.location.search).get('id');

    if (!id) {
      container.innerHTML =
        '<div class="kartu-utama" style="text-align: center;">' +
          '<p style="font-weight: 700;">Artikel tidak ditemukan.</p>' +
          '<a href="berita-otomotif.html" class="btn btn-primary" style="margin-top: 14px;">Kembali ke Daftar Berita</a>' +
        '</div>';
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
          return;
        }
      } catch (e) {
        // Fall through to not found state
      }
    }

    container.innerHTML =
      '<div class="kartu-utama" style="text-align: center;">' +
        '<p style="font-weight: 700;">Artikel tidak ditemukan atau telah dihapus.</p>' +
        '<a href="berita-otomotif.html" class="btn btn-primary" style="margin-top: 14px;">Kembali ke Daftar Berita</a>' +
      '</div>';
  }

  document.addEventListener('DOMContentLoaded', loadDetail);
})();
