/* ==========================================================================
   Ravenmille – Berita & Artikel Otomotif
   ========================================================================== */

(function () {
  'use strict';

  var state = {
    articles: [],
    isLoading: true,
    searchQuery: '',
    selectedCategory: 'SEMUA'
  };

  function el(id) {
    return document.getElementById(id);
  }

  function renderArticles() {
    var grid = el('berita-grid-container');
    if (!grid) return;
    var ui = window.RavenmilleUI;

    if (state.isLoading) {
      grid.innerHTML = '<div class="status-banner is-info" style="grid-column: 1 / -1;">Memuat berita otomotif...</div>';
      return;
    }

    var query = state.searchQuery.trim().toLowerCase();
    var filtered = state.articles.filter(function (article) {
      var cat = (article.category || 'BERITA').toUpperCase();
      var matchCat = state.selectedCategory === 'SEMUA' || cat === state.selectedCategory;
      var matchQuery = !query ||
        article.title.toLowerCase().indexOf(query) !== -1 ||
        (article.excerpt || '').toLowerCase().indexOf(query) !== -1 ||
        cat.toLowerCase().indexOf(query) !== -1;
      return matchCat && matchQuery;
    });

    if (!filtered.length) {
      var emptyMsg = state.articles.length === 0
        ? 'Belum ada berita atau artikel tersimpan di database.'
        : 'Belum ada artikel yang sesuai dengan filter atau kata kunci Anda.';
      grid.innerHTML = '<div class="kartu-utama" style="grid-column: 1 / -1; text-align: center; color: #475569; font-weight: 600;">' + emptyMsg + '</div>';
      return;
    }

    grid.innerHTML = filtered.map(function (article) {
      var cat = (article.category || 'BERITA').toUpperCase();
      var detailUrl = 'detail-berita.html?id=' + encodeURIComponent(article.id);
      var cardImage = article.image_url || ui.extractFirstImageUrl(article.content);
      var cardExcerpt = article.excerpt || ui.extractPlainText(article.content).slice(0, 150);
      return (
        '<article class="kartu-utama berita-card">' +
          '<a href="' + detailUrl + '" class="berita-card-link">' +
            '<div class="kendaraan-image-wrapper berita-card-thumb">' +
              ui.renderKendaraanImage(cardImage, 'Ilustrasi artikel ' + article.title, cat) +
            '</div>' +
            '<div class="berita-card-body">' +
              '<div class="meta-row">' +
                '<span>' + ui.escapeHtml(cat) + '</span>' +
                '<span aria-hidden="true">·</span>' +
                '<span>' + ui.escapeHtml(ui.formatDateID(article.created_at)) + '</span>' +
              '</div>' +
              '<h2 class="berita-card-title">' + ui.escapeHtml(article.title) + '</h2>' +
              '<p class="berita-card-excerpt">' + ui.escapeHtml(cardExcerpt) + '</p>' +
              '<span class="berita-read-more">Baca Selengkapnya →</span>' +
            '</div>' +
          '</a>' +
        '</article>'
      );
    }).join('');
  }

  async function loadNews() {
    var liveArticles = [];
    if (window.RAVENMILLE_SUPABASE) {
      try {
        var res = await window.RAVENMILLE_SUPABASE
          .from('news')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (!res.error && Array.isArray(res.data)) {
          liveArticles = res.data;
        }
      } catch (e) {
        liveArticles = [];
      }
    }

    state.articles = liveArticles;
    state.isLoading = false;
    renderArticles();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var searchEl = el('cari-berita-input');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.searchQuery = this.value;
        renderArticles();
      });
    }

    document.querySelectorAll('[data-kategori-berita]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedCategory = btn.getAttribute('data-kategori-berita');
        document.querySelectorAll('[data-kategori-berita]').forEach(function (other) {
          other.classList.toggle('is-active', other === btn);
        });
        renderArticles();
      });
    });

    renderArticles();
    loadNews();
  });
})();
