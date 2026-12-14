/* ==========================================================================
   Ravenmille – Katalog Masalah & Estimasi Biaya Perbaikan Kendaraan
   Mengambil data langsung dari Supabase (vehicle_issues).
   ========================================================================== */

(function () {
  'use strict';

  var state = {
    issues: [],
    isLoading: true,
    searchQuery: '',
    selectedVehicle: 'Semua Model',
    selectedCategory: 'Semua Kategori'
  };

  function el(id) {
    return document.getElementById(id);
  }

  function inferCategory(issueName, symptom) {
    var text = ((issueName || '') + ' ' + (symptom || '')).toLowerCase();
    if (/cvt|matic|kopling|transmisi|gearbox/.test(text)) return 'Transmisi & Kopling';
    if (/rack|kaki|shock|bushing|stabilizer|rem|bearing|velg/.test(text)) return 'Kaki-kaki & Kemudi';
    if (/ac|kompresor|listrik|ecu|aki|sensor|fan|kabel|alternator/.test(text)) return 'Kelistrikan & AC';
    return 'Mesin & Pendingin';
  }

  function populateVehicleFilter() {
    var select = el('filter-model-masalah');
    if (!select) return;
    var models = [];
    state.issues.forEach(function (item) {
      if (item.vehicleName && models.indexOf(item.vehicleName) === -1) {
        models.push(item.vehicleName);
      }
    });
    select.innerHTML = '<option value="Semua Model">Semua Model Kendaraan</option>' +
      models.map(function (m) {
        var safe = window.RavenmilleUI.escapeHtml(m);
        return '<option value="' + safe + '">' + safe + '</option>';
      }).join('');
  }

  function renderIssues() {
    var grid = el('daftar-masalah-grid');
    if (!grid) return;
    var ui = window.RavenmilleUI;

    if (state.isLoading) {
      grid.innerHTML = '<div class="status-banner is-info" style="grid-column: 1 / -1;">Memuat katalog masalah kendaraan...</div>';
      return;
    }

    var query = state.searchQuery.trim().toLowerCase();
    var filtered = state.issues.filter(function (item) {
      var matchModel = state.selectedVehicle === 'Semua Model' || item.vehicleName === state.selectedVehicle;
      var matchCat = state.selectedCategory === 'Semua Kategori' || item.category === state.selectedCategory;
      var matchQuery = !query ||
        item.name.toLowerCase().indexOf(query) !== -1 ||
        item.vehicleName.toLowerCase().indexOf(query) !== -1 ||
        item.symptom.toLowerCase().indexOf(query) !== -1 ||
        item.solution.toLowerCase().indexOf(query) !== -1;
      return matchModel && matchCat && matchQuery;
    });

    el('masalah-jumlah-hasil').textContent = 'Menampilkan ' + filtered.length + ' dari ' + state.issues.length + ' kasus teknis';

    if (!filtered.length) {
      var emptyMsg = state.issues.length === 0
        ? 'Belum ada data masalah kendaraan tersimpan di database.'
        : 'Tidak ada masalah kendaraan yang cocok dengan filter pencarian Anda.';
      grid.innerHTML =
        '<div class="kartu-utama" style="grid-column: 1 / -1; text-align: center;">' +
          '<p style="font-weight: 700; color: #475569;">' + emptyMsg + '</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = filtered.map(function (item) {
      return (
        '<article class="kartu-utama masalah-card">' +
          (item.imageUrl
            ? '<div class="kendaraan-image-wrapper masalah-card-image">' +
                ui.renderKendaraanImage(item.imageUrl, 'Ilustrasi komponen ' + item.name, item.name) +
              '</div>'
            : '') +
          '<div class="masalah-card-body">' +
            '<div class="meta-row">' +
              '<span>' + ui.escapeHtml(item.vehicleName) + '</span>' +
              '<span aria-hidden="true">·</span>' +
              '<span>' + ui.escapeHtml(item.category) + '</span>' +
            '</div>' +
            '<h2 class="masalah-card-title">' + ui.escapeHtml(item.name) + '</h2>' +
            '<div class="masalah-specs-row tabular-nums">' +
              '<div><small>Titik KM Rawan</small><strong>' + ui.escapeHtml(item.km || 'Bervariasi') + '</strong></div>' +
              '<div><small>Estimasi Perbaikan</small><strong style="color: #be123c;">' + ui.escapeHtml(item.cost || 'Perlu cek bengkel') + '</strong></div>' +
            '</div>' +
            '<div class="masalah-detail-block">' +
              '<div><strong>Gejala Utama:</strong> <p>' + ui.escapeHtml(item.symptom || '-') + '</p></div>' +
              '<div><strong>Solusi &amp; Pencegahan:</strong> <p>' + ui.escapeHtml(item.solution || '-') + '</p></div>' +
            '</div>' +
            '<div class="masalah-card-footer">' +
              '<a href="bengkel-inspektor.html" class="btn btn-secondary btn-sm">Cari Bengkel Spesialis</a>' +
              '<a href="analisis-risiko.html" class="btn btn-primary btn-sm">Cek Risiko Unit</a>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  async function loadIssues() {
    var liveIssues = [];
    if (window.RAVENMILLE_SUPABASE) {
      try {
        var res = await window.RAVENMILLE_SUPABASE
          .from('vehicle_issues')
          .select('*, vehicles(name)')
          .order('created_at', { ascending: false });

        if (!res.error && Array.isArray(res.data)) {
          liveIssues = res.data.map(function (row) {
            return {
              id: row.id,
              vehicleName: row.vehicles && row.vehicles.name ? row.vehicles.name : 'Model Umum',
              category: inferCategory(row.name, row.symptom),
              name: row.name,
              km: row.km || '-',
              cost: row.cost || '-',
              symptom: row.symptom || '-',
              solution: row.solution || '-',
              imageUrl: row.image_url || ''
            };
          });
        }
      } catch (e) {
        liveIssues = [];
      }
    }

    state.issues = liveIssues;
    state.isLoading = false;
    populateVehicleFilter();
    renderIssues();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var searchEl = el('cari-masalah-kendaraan');
    if (searchEl) {
      searchEl.addEventListener('input', function () {
        state.searchQuery = searchEl.value;
        renderIssues();
      });
    }

    var modelSelect = el('filter-model-masalah');
    if (modelSelect) {
      modelSelect.addEventListener('change', function () {
        state.selectedVehicle = modelSelect.value;
        renderIssues();
      });
    }

    document.querySelectorAll('[data-kategori-masalah]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedCategory = btn.getAttribute('data-kategori-masalah');
        document.querySelectorAll('[data-kategori-masalah]').forEach(function (other) {
          other.classList.toggle('is-active', other === btn);
        });
        renderIssues();
      });
    });

    renderIssues();
    loadIssues();
  });
})();
