/* ==========================================================================
   Ravenmille – Interaktivitas Halaman Langganan (Paket Rp 39.000/bulan)
   ========================================================================== */

(function () {
  'use strict';

  var STORAGE_KEY = 'ravenmille_subscription';

  function readLocalSubscription() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.active ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveLocalSubscription(data) {
    try {
      if (!data) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var statusStrip = document.getElementById('langganan-status-strip');
    var statusKicker = document.getElementById('langganan-status-kicker');
    var statusTitle = document.getElementById('langganan-status-title');
    var statusDesc = document.getElementById('langganan-status-desc');
    var cancelBtn = document.getElementById('btn-cancel-sub');

    var ctaWrap = document.getElementById('langganan-cta-wrap');
    var openCheckoutBtn = document.getElementById('btn-open-checkout');
    var closeCheckoutBtn = document.getElementById('btn-close-checkout');
    var checkoutForm = document.getElementById('form-aktivasi-langganan');
    var namaInput = document.getElementById('sub-nama');
    var emailInput = document.getElementById('sub-email');
    var feedbackBox = document.getElementById('sub-feedback');
    var confirmBtn = document.getElementById('btn-confirm-sub');
    var paymentBtns = document.querySelectorAll('.langganan-payment-btn');

    var selectedPayment = 'QRIS';

    function getAuthUser() {
      if (window.RavenmilleAuth && typeof window.RavenmilleAuth.getUser === 'function') {
        return window.RavenmilleAuth.getUser();
      }
      return null;
    }

    function getActiveSubscription() {
      var user = getAuthUser();
      var meta = (user && user.user_metadata) || {};
      if (meta.subscription_plan === 'pro_39k' && meta.subscription_active) {
        return {
          active: true,
          plan: 'pro_39k',
          planName: 'Ravenmille Pro Unlimited',
          priceIdr: 39000,
          paymentMethod: meta.subscription_payment_method || 'QRIS',
          subscriberName: meta.full_name || meta.name || '',
          subscriberEmail: user.email || '',
          activatedAt: meta.subscription_activated_at || new Date().toISOString()
        };
      }
      return readLocalSubscription();
    }

    function prefillFromUser(user) {
      var u = user || getAuthUser();
      if (!u) return;
      var meta = u.user_metadata || {};
      var nameVal = String(meta.full_name || meta.name || '').trim();
      var emailVal = String(u.email || '').trim();
      if (namaInput && !namaInput.value.trim() && nameVal) {
        namaInput.value = nameVal;
      }
      if (emailInput && !emailInput.value.trim() && emailVal) {
        emailInput.value = emailVal;
      }
    }

    function renderSubscriptionState() {
      var sub = getActiveSubscription();
      if (sub && sub.active) {
        if (statusStrip) statusStrip.classList.add('is-pro');
        if (statusKicker) {
          statusKicker.textContent = 'Langganan Aktif';
          statusKicker.style.color = '#fbbf24';
        }
        if (statusTitle) {
          statusTitle.textContent = 'Ravenmille Pro Unlimited — Rp 39.000/bulan';
          statusTitle.style.color = '#ffffff';
        }
        if (statusDesc) {
          statusDesc.textContent =
            'Akses unlimited Kalkulator TCO & Generate Report (PDF/CSV) sudah aktif' +
            (sub.paymentMethod ? ' via ' + sub.paymentMethod : '') + '.';
          statusDesc.style.color = '#cbd5e1';
        }
        if (cancelBtn) cancelBtn.hidden = false;

        if (checkoutForm) checkoutForm.hidden = true;
        if (ctaWrap) {
          ctaWrap.hidden = false;
          ctaWrap.innerHTML =
            '<a href="kalkulator-tco.html" class="btn btn-accent btn-lg" style="width: 100%;">' +
              'Gunakan Kalkulator TCO &amp; Report Unlimited →' +
            '</a>';
        }
      } else {
        if (statusStrip) statusStrip.classList.remove('is-pro');
        if (statusKicker) {
          statusKicker.textContent = 'Status Akses Saat Ini';
          statusKicker.style.color = '';
        }
        if (statusTitle) {
          statusTitle.textContent = 'Paket Reguler (Gratis)';
          statusTitle.style.color = '';
        }
        if (statusDesc) {
          statusDesc.textContent =
            'Tingkatkan ke Paket Langganan Ravenmille Rp 39.000/bulan untuk generate report dan penggunaan Kalkulator TCO unlimited.';
          statusDesc.style.color = '';
        }
        if (cancelBtn) cancelBtn.hidden = true;

        if (ctaWrap) {
          ctaWrap.innerHTML =
            '<button type="button" id="btn-open-checkout" class="btn btn-accent btn-lg" style="width: 100%;">' +
              'Berlangganan Sekarang — Rp 39.000/bulan' +
            '</button>';
          var freshOpenBtn = document.getElementById('btn-open-checkout');
          if (freshOpenBtn) {
            freshOpenBtn.addEventListener('click', openCheckoutPanel);
          }
        }
      }
    }

    function openCheckoutPanel() {
      prefillFromUser();
      if (feedbackBox) feedbackBox.hidden = true;
      if (ctaWrap) ctaWrap.hidden = true;
      if (checkoutForm) checkoutForm.hidden = false;
      if (namaInput && !namaInput.value.trim()) {
        namaInput.focus();
      } else if (emailInput && !emailInput.value.trim()) {
        emailInput.focus();
      }
    }

    if (openCheckoutBtn) {
      openCheckoutBtn.addEventListener('click', openCheckoutPanel);
    }

    if (closeCheckoutBtn) {
      closeCheckoutBtn.addEventListener('click', function () {
        if (checkoutForm) checkoutForm.hidden = true;
        if (ctaWrap) ctaWrap.hidden = false;
      });
    }

    paymentBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPayment = btn.getAttribute('data-pay-method') || 'QRIS';
        paymentBtns.forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });

    if (checkoutForm) {
      checkoutForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        var nama = String((namaInput && namaInput.value) || '').trim();
        var email = String((emailInput && emailInput.value) || '').trim();

        if (!nama) {
          if (feedbackBox) {
            feedbackBox.className = 'status-banner is-danger';
            feedbackBox.textContent = 'Mohon isi nama lengkap pemegang akun.';
            feedbackBox.hidden = false;
          }
          if (namaInput) namaInput.focus();
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (feedbackBox) {
            feedbackBox.className = 'status-banner is-danger';
            feedbackBox.textContent = 'Mohon masukkan alamat email yang valid.';
            feedbackBox.hidden = false;
          }
          if (emailInput) emailInput.focus();
          return;
        }

        if (confirmBtn) {
          confirmBtn.disabled = true;
          confirmBtn.textContent = 'Mengaktifkan Langganan...';
        }
        if (feedbackBox) feedbackBox.hidden = true;

        var nowIso = new Date().toISOString();
        var subRecord = {
          active: true,
          plan: 'pro_39k',
          planName: 'Ravenmille Pro Unlimited',
          priceIdr: 39000,
          billingCycle: 'monthly',
          unlimitedTco: true,
          unlimitedReports: true,
          paymentMethod: selectedPayment,
          subscriberName: nama,
          subscriberEmail: email,
          activatedAt: nowIso
        };

        saveLocalSubscription(subRecord);

        var sb = window.RAVENMILLE_SUPABASE || null;
        var user = getAuthUser();
        if (sb && user && sb.auth && typeof sb.auth.updateUser === 'function') {
          try {
            await sb.auth.updateUser({
              data: {
                subscription_plan: 'pro_39k',
                subscription_active: true,
                subscription_price_idr: 39000,
                subscription_payment_method: selectedPayment,
                subscription_activated_at: nowIso
              }
            });
          } catch (err) {
            // Keep local activation if metadata update fails
          }
        }

        if (confirmBtn) {
          confirmBtn.disabled = false;
          confirmBtn.textContent = 'Konfirmasi & Aktifkan — Rp 39.000/bulan';
        }

        renderSubscriptionState();
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', async function () {
        saveLocalSubscription(null);
        var sb = window.RAVENMILLE_SUPABASE || null;
        var user = getAuthUser();
        if (sb && user && sb.auth && typeof sb.auth.updateUser === 'function') {
          try {
            await sb.auth.updateUser({
              data: {
                subscription_plan: 'free',
                subscription_active: false
              }
            });
          } catch (err) {
            // Ignore metadata update error
          }
        }
        renderSubscriptionState();
      });
    }

    // FAQ Accordion
    document.querySelectorAll('.faq-trigger').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isExpanded = btn.getAttribute('aria-expanded') === 'true';
        var panelId = btn.getAttribute('aria-controls');
        var panel = panelId ? document.getElementById(panelId) : null;

        document.querySelectorAll('.faq-trigger').forEach(function (otherBtn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          var otherSym = otherBtn.querySelector('.faq-symbol');
          if (otherSym) otherSym.textContent = '+';
          var otherId = otherBtn.getAttribute('aria-controls');
          var otherPanel = otherId ? document.getElementById(otherId) : null;
          if (otherPanel) otherPanel.hidden = true;
        });

        if (!isExpanded && panel) {
          btn.setAttribute('aria-expanded', 'true');
          panel.hidden = false;
          var sym = btn.querySelector('.faq-symbol');
          if (sym) sym.textContent = '−';
        }
      });
    });

    prefillFromUser();
    renderSubscriptionState();

    window.addEventListener('ravenmille:authchange', function (evt) {
      var user = evt && evt.detail ? evt.detail.user : null;
      prefillFromUser(user);
      renderSubscriptionState();
    });
  });
})();
