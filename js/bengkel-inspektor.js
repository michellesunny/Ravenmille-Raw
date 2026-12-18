/* ==========================================================================
   Ravenmille – Direktori Bengkel Spesialis & Sewa Inspektor
   Menampilkan data live langsung dari Supabase (inspectors, workshops).
   ========================================================================== */

(function () {
  'use strict';

  var state = {
    activeTab: 'inspectors',
    selectedCity: 'Semua Kota',
    searchQuery: '',
    isLoading: true,
    inspectors: [],
    workshops: []
  };

  function el(id) {
    return document.getElementById(id);
  }

  function getCityList() {
    var base = ['Semua Kota'];
    var list = state.activeTab === 'inspectors' ? state.inspectors : state.workshops;
    list.forEach(function (item) {
      if (item.city && base.indexOf(item.city) === -1) {
        base.push(item.city);
      }
    });
    return base;
  }

  function renderCityFilters() {
    var container = el('filter-kota-container');
    if (!container) return;
    var ui = window.RavenmilleUI;
    var cities = getCityList();
    if (cities.indexOf(state.selectedCity) === -1) {
      state.selectedCity = 'Semua Kota';
    }

    container.innerHTML = cities.map(function (city) {
      var active = state.selectedCity === city;
      return '<button type="button" class="filter-btn' + (active ? ' is-active' : '') + '" data-kota="' + ui.escapeHtml(city) + '">' + ui.escapeHtml(city) + '</button>';
    }).join('');
  }

  function updateTabLabels() {
    el('tab-btn-inspektor').textContent = 'Inspektor (' + state.inspectors.length + ')';
    el('tab-btn-bengkel').textContent = 'Bengkel (' + state.workshops.length + ')';
    var sectionHeading = el('direktori-section-heading');
    if (sectionHeading) {
      sectionHeading.textContent = state.activeTab === 'inspectors'
        ? 'Sewa Inspektor Independen'
        : 'Bengkel Spesialis Inspeksi Mobil Bekas';
    }
  }

  function renderCards() {
    var container = el('direktori-cards-container');
    if (!container) return;
    var ui = window.RavenmilleUI;

    if (state.isLoading) {
      container.innerHTML = '<div class="status-banner is-info" style="grid-column: 1 / -1;">Memuat data direktori dari database...</div>';
      return;
    }

    var query = state.searchQuery.trim().toLowerCase();

    if (state.activeTab === 'inspectors') {
      var filteredInsp = state.inspectors.filter(function (i) {
        var matchCity = state.selectedCity === 'Semua Kota' || (i.city || '').toLowerCase() === state.selectedCity.toLowerCase();
        var matchQuery = !query ||
          i.name.toLowerCase().indexOf(query) !== -1 ||
          (i.city || '').toLowerCase().indexOf(query) !== -1 ||
          (i.specialties || []).some(function (s) { return s.toLowerCase().indexOf(query) !== -1; });
        return matchCity && matchQuery;
      });

      if (!filteredInsp.length) {
        var emptyInspMsg = state.inspectors.length === 0
          ? 'Belum ada data inspektor terdaftar di database.'
          : 'Tidak ada inspektor yang cocok dengan filter pencarian.';
        container.innerHTML = '<div class="kartu-utama" style="grid-column: 1 / -1; text-align: center; color: #475569; font-weight: 600;">' + emptyInspMsg + '</div>';
        return;
      }

      container.innerHTML = filteredInsp.map(function (item) {
        var waMsg = encodeURIComponent(
          'Halo ' + item.name + ', saya mendapatkan kontak Anda melalui platform Ravenmille. Saya ingin menjadwalkan jasa inspeksi mobil bekas di area ' + (item.city || 'kota Anda') + '. Apakah Anda tersedia?'
        );
        var waUrl = 'https://wa.me/' + encodeURIComponent(item.phone || '') + '?text=' + waMsg;

        return (
          '<article class="kartu-utama direktori-card">' +
            '<div class="direktori-card-top">' +
              '<div class="direktori-profile-head">' +
                '<div class="direktori-avatar-frame">' +
                  ui.renderProfileAvatar(item.imageUrl, item.name, 'inspector') +
                '</div>' +
                '<div class="direktori-profile-meta">' +
                  '<div class="meta-kicker">Inspektor Independen</div>' +
                  '<h3 class="direktori-card-title">' + ui.escapeHtml(item.name) + '</h3>' +
                  '<p class="direktori-card-subtitle">' + ui.escapeHtml(item.title || 'Inspektor Kendaraan Bersertifikat') + '</p>' +
                '</div>' +
              '</div>' +
              '<div class="direktori-meta-box">' +
                '<div class="direktori-lokasi">' +
                  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
                  '<span>' + ui.escapeHtml((item.city || '-') + (item.province ? ', ' + item.province : '')) + '</span>' +
                '</div>' +
                (item.rating ? '<div class="meta-row tabular-nums"><span>Rating ' + item.rating + '/5</span><span aria-hidden="true">·</span><span>' + (item.inspections || 0) + '+ inspeksi</span></div>' : '') +
              '</div>' +
              '<div class="direktori-list-block">' +
                '<div class="direktori-block-label">Keahlian Utama</div>' +
                '<ul class="direktori-check-list">' +
                  (item.specialties || []).map(function (s) { return '<li>' + ui.escapeHtml(s) + '</li>'; }).join('') +
                '</ul>' +
              '</div>' +
              (item.tools ? '<div class="direktori-tools-block"><div class="direktori-block-label">Alat Ukur</div><p>' + ui.escapeHtml(item.tools) + '</p></div>' : '') +
              '<div class="direktori-pricing-row tabular-nums">' +
                '<div><small>Estimasi Biaya</small><strong>' + ui.escapeHtml(item.price1 || 'Konsultasi via WA') + (item.price2 ? ' – ' + ui.escapeHtml(item.price2) : '') + '</strong></div>' +
                '<div style="text-align: right;"><small>Ketersediaan</small><strong>' + ui.escapeHtml(item.availability || 'Sesuai Janji') + '</strong></div>' +
              '</div>' +
            '</div>' +
            '<div class="direktori-card-actions">' +
              '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp direktori-stretched-link" style="width: 100%;" aria-label="Hubungi ' + ui.escapeHtml(item.name) + ' via WhatsApp">' +
                '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
              '</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    } else {
      var filteredWs = state.workshops.filter(function (w) {
        var matchCity = state.selectedCity === 'Semua Kota' || (w.city || '').toLowerCase() === state.selectedCity.toLowerCase();
        var matchQuery = !query ||
          w.name.toLowerCase().indexOf(query) !== -1 ||
          (w.city || '').toLowerCase().indexOf(query) !== -1 ||
          (w.services || []).some(function (s) { return s.toLowerCase().indexOf(query) !== -1; });
        return matchCity && matchQuery;
      });

      if (!filteredWs.length) {
        var emptyWsMsg = state.workshops.length === 0
          ? 'Belum ada data bengkel terdaftar di database.'
          : 'Tidak ada bengkel yang cocok dengan filter pencarian.';
        container.innerHTML = '<div class="kartu-utama" style="grid-column: 1 / -1; text-align: center; color: #475569; font-weight: 600;">' + emptyWsMsg + '</div>';
        return;
      }

      container.innerHTML = filteredWs.map(function (w) {
        var waMsg = encodeURIComponent(
          'Halo Admin ' + w.name + ', saya melihat rekomendasi bengkel Anda di Ravenmille dan ingin konsultasi jadwal servis kendaraan. Terima kasih.'
        );
        var waUrl = 'https://wa.me/' + encodeURIComponent(w.phone || '') + '?text=' + waMsg;

        return (
          '<article class="kartu-utama direktori-card">' +
            '<div class="direktori-card-top">' +
              '<div class="direktori-profile-head">' +
                '<div class="direktori-avatar-frame">' +
                  ui.renderProfileAvatar(w.imageUrl, w.name, 'workshop') +
                '</div>' +
                '<div class="direktori-profile-meta">' +
                  '<div class="meta-kicker" style="color: #1d4ed8;">' + ui.escapeHtml(w.category || 'Bengkel Spesialis') + '</div>' +
                  '<h3 class="direktori-card-title">' + ui.escapeHtml(w.name) + '</h3>' +
                '</div>' +
              '</div>' +
              '<div class="direktori-meta-box">' +
                '<div class="direktori-lokasi">' +
                  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
                  '<span>' + ui.escapeHtml(w.address || w.city || '-') + '</span>' +
                '</div>' +
                (w.hours ? '<div class="meta-row"><span>Jam Buka: ' + ui.escapeHtml(w.hours) + '</span></div>' : '') +
              '</div>' +
              (w.warranty ? '<div class="status-banner is-success" style="padding: 8px 12px; font-size: 0.8rem;">' + ui.escapeHtml(w.warranty) + '</div>' : '') +
              '<div class="direktori-list-block">' +
                '<div class="direktori-block-label">Layanan Unggulan</div>' +
                '<ul class="direktori-check-list">' +
                  (w.services || []).map(function (s) { return '<li>' + ui.escapeHtml(s) + '</li>'; }).join('') +
                '</ul>' +
              '</div>' +
            '</div>' +
            '<div class="direktori-card-actions">' +
              '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp direktori-stretched-link" style="width: 100%;" aria-label="Hubungi ' + ui.escapeHtml(w.name) + ' via WhatsApp">' +
                '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
              '</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }
  }

  async function loadFromSupabase() {
    var inspList = [];
    var wsList = [];

    if (window.RAVENMILLE_SUPABASE) {
      try {
        var inspRes = await window.RAVENMILLE_SUPABASE.from('inspectors').select('*').order('created_at', { ascending: false });
        if (!inspRes.error && Array.isArray(inspRes.data)) {
          inspList = inspRes.data.map(function (row) {
            return {
              id: row.id,
              name: row.name,
              title: row.title || 'Inspektor Independen Terdaftar',
              city: row.city || 'Indonesia',
              province: row.province || '',
              phone: row.phone || '',
              rating: row.rating || null,
              inspections: row.inspections || 0,
              specialties: Array.isArray(row.specialties) ? row.specialties : [],
              tools: row.tools || '',
              price1: row.price1 || 'Konsultasi via WA',
              price2: row.price2 || '',
              availability: row.availability || 'Hubungi via WhatsApp',
              imageUrl: row.image_url || row.avatar_url || row.photo_url || ''
            };
          });
        }

        var wsRes = await window.RAVENMILLE_SUPABASE.from('workshops').select('*').order('created_at', { ascending: false });
        if (!wsRes.error && Array.isArray(wsRes.data)) {
          wsList = wsRes.data.map(function (row) {
            return {
              id: row.id,
              name: row.name,
              category: row.category || 'Bengkel Spesialis Rekanan',
              city: row.city || 'Indonesia',
              address: row.address || row.city || '',
              hours: row.hours || 'Hubungi admin bengkel',
              phone: row.phone || '',
              maps: row.maps || '',
              warranty: row.warranty || '',
              services: Array.isArray(row.services) ? row.services : [],
              imageUrl: row.image_url || row.avatar_url || row.photo_url || ''
            };
          });
        }
      } catch (e) {
        inspList = [];
        wsList = [];
      }
    }

    state.inspectors = inspList;
    state.workshops = wsList;
    state.isLoading = false;
    updateTabLabels();
    renderCityFilters();
    renderCards();
  }

  document.addEventListener('DOMContentLoaded', function () {
    el('tab-btn-inspektor').addEventListener('click', function () {
      state.activeTab = 'inspectors';
      el('tab-btn-inspektor').classList.add('is-active');
      el('tab-btn-bengkel').classList.remove('is-active');
      updateTabLabels();
      renderCityFilters();
      renderCards();
    });

    el('tab-btn-bengkel').addEventListener('click', function () {
      state.activeTab = 'workshops';
      el('tab-btn-bengkel').classList.add('is-active');
      el('tab-btn-inspektor').classList.remove('is-active');
      updateTabLabels();
      renderCityFilters();
      renderCards();
    });

    el('cari-direktori').addEventListener('input', function () {
      state.searchQuery = this.value;
      renderCards();
    });

    el('filter-kota-container').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-kota]');
      if (!btn) return;
      state.selectedCity = btn.getAttribute('data-kota');
      renderCityFilters();
      renderCards();
    });

    updateTabLabels();
    renderCityFilters();
    renderCards();
    loadFromSupabase();
  });
})();
