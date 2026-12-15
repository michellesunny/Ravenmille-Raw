/* ==========================================================================
   Ravenmille – Logika Halaman Masuk & Daftar (Email/Sandi + Google OAuth)
   ========================================================================== */

(function () {
  'use strict';

  function getSafeRedirectTarget() {
    try {
      var params = new URLSearchParams(window.location.search);
      var raw = String(params.get('redirect') || '').trim();
      if (!raw) return 'index.html';
      // Hanya izinkan path HTML relatif di dalam situs (tolak URL eksternal / protocol-relative)
      if (/^(?:https?:)?\/\//i.test(raw) || /^[a-z]+:/i.test(raw)) {
        return 'index.html';
      }
      var cleaned = raw.replace(/^\/+/, '');
      if (!cleaned || /^login\.html|^daftar\.html/i.test(cleaned)) {
        return 'index.html';
      }
      return cleaned;
    } catch (e) {
      return 'index.html';
    }
  }

  function translateAuthError(err) {
    var msg = String((err && err.message) || err || '').trim();
    var lower = msg.toLowerCase();
    if (!msg) return 'Terjadi kesalahan saat memproses autentikasi. Silakan coba lagi.';
    if (lower.indexOf('invalid login credentials') !== -1) {
      return 'Email atau kata sandi tidak sesuai.';
    }
    if (lower.indexOf('email not confirmed') !== -1) {
      return 'Email Anda belum diverifikasi. Silakan cek kotak masuk atau folder spam email Anda.';
    }
    if (lower.indexOf('user already registered') !== -1 || lower.indexOf('already been registered') !== -1) {
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.';
    }
    if (lower.indexOf('password should be at least') !== -1) {
      return 'Kata sandi minimal harus terdiri dari 6 karakter.';
    }
    if (lower.indexOf('unable to validate email address') !== -1 || lower.indexOf('invalid email') !== -1) {
      return 'Format alamat email tidak valid.';
    }
    if (lower.indexOf('unsupported provider') !== -1 || lower.indexOf('provider is not enabled') !== -1) {
      return 'Login Google belum diaktifkan pada pengaturan Authentication Supabase Anda. Aktifkan provider Google di Dashboard Supabase terlebih dahulu.';
    }
    if (lower.indexOf('rate limit') !== -1 || lower.indexOf('too many requests') !== -1) {
      return 'Terlalu banyak percobaan dalam waktu singkat. Mohon tunggu sebentar lalu coba lagi.';
    }
    if (lower.indexOf('same_password') !== -1 || lower.indexOf('different from the old password') !== -1) {
      return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.';
    }
    if (lower.indexOf('network') !== -1 || lower.indexOf('fetch') !== -1) {
      return 'Gagal terhubung ke server autentikasi. Periksa koneksi internet Anda.';
    }
    return msg;
  }

  function getUserDisplayName(user) {
    if (!user) return 'Pengguna';
    var meta = user.user_metadata || {};
    var raw = meta.full_name || meta.name || '';
    if (String(raw).trim()) return String(raw).trim();
    var email = String(user.email || '').trim();
    return email ? email.split('@')[0] : 'Pengguna';
  }

  function getUserInitials(name) {
    var words = String(name || 'RM')
      .replace(/,.*$/, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return 'RM';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var sb = window.RAVENMILLE_SUPABASE || null;
    var defaultPageMode = document.body.getAttribute('data-auth-page') || 'signin';
    var params = new URLSearchParams(window.location.search);
    var requestedMode = params.get('mode') || defaultPageMode;
    var safeRedirect = getSafeRedirectTarget();
    var isOAuthReturn = params.get('oauth') === '1';

    var headingEl = document.getElementById('auth-page-heading');
    var subtitleEl = document.getElementById('auth-page-subtitle');
    var feedbackEl = document.getElementById('auth-page-feedback');
    var oauthSection = document.getElementById('auth-oauth-section');
    var googleBtn = document.getElementById('btn-google-oauth');

    var formSignin = document.getElementById('auth-form-signin');
    var formSignup = document.getElementById('auth-form-signup');
    var formForgot = document.getElementById('auth-form-forgot');
    var formRecovery = document.getElementById('auth-form-recovery');
    var signedInPanel = document.getElementById('auth-already-signed-in');

    // Pertahankan parameter ?redirect= antar tautan Masuk <-> Daftar
    var linkToSignup = document.getElementById('link-to-signup');
    if (linkToSignup && safeRedirect !== 'index.html') {
      linkToSignup.href = 'daftar.html?redirect=' + encodeURIComponent(safeRedirect);
    }
    var linkToSignin = document.getElementById('link-to-signin');
    if (linkToSignin && safeRedirect !== 'index.html') {
      linkToSignin.href = 'login.html?redirect=' + encodeURIComponent(safeRedirect);
    }

    function setFeedback(type, message) {
      if (!feedbackEl) return;
      if (!message) {
        feedbackEl.hidden = true;
        feedbackEl.textContent = '';
        return;
      }
      feedbackEl.className = 'status-banner ' + (type ? 'is-' + type : 'is-info');
      feedbackEl.textContent = message;
      feedbackEl.hidden = false;
    }

    function showMode(mode) {
      setFeedback('', '');
      [formSignin, formSignup, formForgot, formRecovery, signedInPanel].forEach(function (el) {
        if (el) el.hidden = true;
      });

      if (mode === 'signin') {
        if (headingEl) headingEl.textContent = 'Selamat datang kembali.';
        if (subtitleEl) subtitleEl.textContent = 'Perhitungan TCO dan audit unitmu menunggu di akunmu.';
        if (oauthSection) oauthSection.hidden = false;
        if (formSignin) formSignin.hidden = false;
      } else if (mode === 'signup') {
        if (headingEl) headingEl.textContent = 'Buat akun baru.';
        if (subtitleEl) subtitleEl.textContent = 'Siapkan profil akunmu untuk audit TCO dan konsultasi unit.';
        if (oauthSection) oauthSection.hidden = false;
        if (formSignup) formSignup.hidden = false;
      } else if (mode === 'forgot') {
        if (headingEl) headingEl.textContent = 'Atur ulang kata sandi.';
        if (subtitleEl) subtitleEl.textContent = 'Masukkan email akun Anda untuk menerima tautan pemulihan.';
        if (oauthSection) oauthSection.hidden = true;
        if (formForgot) formForgot.hidden = false;
      } else if (mode === 'recovery') {
        if (headingEl) headingEl.textContent = 'Buat kata sandi baru.';
        if (subtitleEl) subtitleEl.textContent = 'Amankan kembali akun Ravenmille Anda dengan kata sandi baru.';
        if (oauthSection) oauthSection.hidden = true;
        if (formRecovery) formRecovery.hidden = false;
      } else if (mode === 'signedin') {
        if (headingEl) headingEl.textContent = 'Akun Anda sudah aktif.';
        if (subtitleEl) subtitleEl.textContent = 'Anda telah masuk dan siap menggunakan seluruh fitur Ravenmille.';
        if (oauthSection) oauthSection.hidden = true;
        if (signedInPanel) signedInPanel.hidden = false;
      }
    }

    function populateSignedInUser(user) {
      if (!user) return;
      var dispName = getUserDisplayName(user);
      var avatarEl = document.getElementById('auth-signed-avatar');
      var nameEl = document.getElementById('auth-signed-name');
      var emailEl = document.getElementById('auth-signed-email');
      var continueBtn = document.getElementById('auth-continue-btn');

      if (avatarEl) avatarEl.textContent = getUserInitials(dispName);
      if (nameEl) nameEl.textContent = dispName;
      if (emailEl) emailEl.textContent = user.email || '';
      if (continueBtn) continueBtn.href = safeRedirect;
    }

    // Toggle ikon lihat/sembunyikan kata sandi
    document.querySelectorAll('.rm-password-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-toggle-pw');
        var input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-pressed', String(show));
        btn.style.color = show ? 'var(--color-navy)' : '';
      });
    });

    // Navigasi internal ke Lupa Kata Sandi / Kembali Masuk (hanya di login.html)
    var goForgotBtn = document.getElementById('btn-go-forgot');
    if (goForgotBtn) {
      goForgotBtn.addEventListener('click', function () {
        var signinEmail = document.getElementById('auth-signin-email');
        var forgotEmail = document.getElementById('auth-forgot-email');
        if (signinEmail && forgotEmail && signinEmail.value.trim()) {
          forgotEmail.value = signinEmail.value.trim();
        }
        showMode('forgot');
      });
    }

    var backSigninBtn = document.getElementById('btn-back-signin');
    if (backSigninBtn) {
      backSigninBtn.addEventListener('click', function () {
        showMode('signin');
      });
    }

    showMode(requestedMode === 'forgot' || requestedMode === 'recovery' ? requestedMode : defaultPageMode);

    if (!sb) {
      setFeedback('danger', 'Layanan autentikasi Supabase tidak tersedia. Pastikan skrip konfigurasi termuat.');
      return;
    }

    // Google OAuth Sign In / Sign Up
    if (googleBtn) {
      googleBtn.addEventListener('click', async function () {
        var originalHtml = googleBtn.innerHTML;
        googleBtn.disabled = true;
        googleBtn.textContent = 'Menghubungkan ke Google...';
        setFeedback('', '');

        var currentAuthPage = defaultPageMode === 'signup' ? 'daftar.html' : 'login.html';
        var oauthReturnUrl =
          window.location.origin + '/' + currentAuthPage + '?oauth=1&redirect=' + encodeURIComponent(safeRedirect);

        try {
          var res = await sb.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: oauthReturnUrl,
              queryParams: {
                access_type: 'offline',
                prompt: 'select_account'
              },
              skipBrowserRedirect: true
            }
          });

          if (res.error) {
            setFeedback('danger', translateAuthError(res.error));
            googleBtn.disabled = false;
            googleBtn.innerHTML = originalHtml;
            return;
          }

          if (res.data && res.data.url) {
            var inIframe = false;
            try {
              inIframe = window.self !== window.top;
            } catch (e) {
              inIframe = true;
            }

            if (!inIframe) {
              window.location.assign(res.data.url);
              return;
            }

            // Di dalam iframe preview, Google memblokir login di dalam frame.
            // Buka alur Google OAuth pada jendela teratas lalu sinkronkan sesi ke halaman ini.
            var popup = window.open(
              res.data.url,
              'ravenmille_google_oauth',
              'width=520,height=660,menubar=no,toolbar=no'
            );

            if (!popup) {
              setFeedback(
                'warning',
                'Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba kembali.'
              );
              googleBtn.disabled = false;
              googleBtn.innerHTML = originalHtml;
              return;
            }

            var pollTimer = window.setInterval(function () {
              sb.auth.getSession().then(function (sessionRes) {
                if (sessionRes && sessionRes.data && sessionRes.data.session && sessionRes.data.session.user) {
                  window.clearInterval(pollTimer);
                  window.location.replace(safeRedirect);
                } else if (popup.closed) {
                  window.clearInterval(pollTimer);
                  googleBtn.disabled = false;
                  googleBtn.innerHTML = originalHtml;
                }
              }).catch(function () {});
            }, 900);
          }
        } catch (err) {
          setFeedback('danger', translateAuthError(err));
          googleBtn.disabled = false;
          googleBtn.innerHTML = originalHtml;
        }
      });
    }

    // Form Sign In (Email & Kata Sandi)
    if (formSignin) {
      formSignin.addEventListener('submit', async function (e) {
        e.preventDefault();
        var emailInput = document.getElementById('auth-signin-email');
        var pwInput = document.getElementById('auth-signin-password');
        var submitBtn = document.getElementById('auth-signin-submit');
        var email = String((emailInput && emailInput.value) || '').trim();
        var password = String((pwInput && pwInput.value) || '');

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFeedback('danger', 'Masukkan alamat email yang valid.');
          if (emailInput) emailInput.focus();
          return;
        }
        if (!password) {
          setFeedback('danger', 'Masukkan kata sandi Anda.');
          if (pwInput) pwInput.focus();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Memproses...';
        }
        setFeedback('', '');

        try {
          var res = await sb.auth.signInWithPassword({ email: email, password: password });
          if (res.error) {
            setFeedback('danger', translateAuthError(res.error));
          } else if (res.data && res.data.user) {
            if (pwInput) pwInput.value = '';
            setFeedback('success', 'Berhasil masuk! Mengalihkan Anda...');
            window.setTimeout(function () {
              window.location.replace(safeRedirect);
            }, 450);
          }
        } catch (err) {
          setFeedback('danger', translateAuthError(err));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Masuk</span><span aria-hidden="true">→</span>';
          }
        }
      });
    }

    // Form Sign Up (Email & Kata Sandi)
    if (formSignup) {
      formSignup.addEventListener('submit', async function (e) {
        e.preventDefault();
        var nameInput = document.getElementById('auth-signup-name');
        var emailInput = document.getElementById('auth-signup-email');
        var ageSelect = document.getElementById('auth-signup-age');
        var carExpSelect = document.getElementById('auth-signup-car-exp');
        var pwInput = document.getElementById('auth-signup-password');
        var confirmInput = document.getElementById('auth-signup-confirm');
        var consentCheckbox = document.getElementById('auth-signup-consent');
        var submitBtn = document.getElementById('auth-signup-submit');

        var fullName = String((nameInput && nameInput.value) || '').trim();
        var email = String((emailInput && emailInput.value) || '').trim();
        var ageRange = String((ageSelect && ageSelect.value) || '').trim();
        var carExperience = String((carExpSelect && carExpSelect.value) || '').trim();
        var password = String((pwInput && pwInput.value) || '');
        var confirmPassword = String((confirmInput && confirmInput.value) || '');
        var marketingConsent = Boolean(consentCheckbox && consentCheckbox.checked);

        if (fullName.length < 2) {
          setFeedback('danger', 'Mohon isi nama lengkap minimal 2 karakter.');
          if (nameInput) nameInput.focus();
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFeedback('danger', 'Masukkan alamat email yang valid.');
          if (emailInput) emailInput.focus();
          return;
        }
        if (password.length < 6) {
          setFeedback('danger', 'Kata sandi minimal harus 6 karakter.');
          if (pwInput) pwInput.focus();
          return;
        }
        if (password !== confirmPassword) {
          setFeedback('danger', 'Konfirmasi kata sandi tidak cocok.');
          if (confirmInput) confirmInput.focus();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Mendaftarkan...';
        }
        setFeedback('', '');

        try {
          var res = await sb.auth.signUp({
            email: email,
            password: password,
            options: {
              data: {
                full_name: fullName,
                age_range: ageRange || null,
                car_ownership_experience: carExperience || null,
                marketing_consent: marketingConsent
              },
              emailRedirectTo: window.location.origin + '/login.html'
            }
          });
          if (res.error) {
            setFeedback('danger', translateAuthError(res.error));
          } else if (res.data && res.data.user && Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0) {
            setFeedback('warning', 'Email ini sudah terdaftar. Silakan masuk melalui halaman Masuk.');
          } else {
            try {
              localStorage.setItem(
                'ravenmille_signup_profile',
                JSON.stringify({
                  email: email,
                  fullName: fullName,
                  ageRange: ageRange || '',
                  carOwnershipExperience: carExperience || '',
                  marketingConsent: marketingConsent,
                  updatedAt: new Date().toISOString()
                })
              );
            } catch (storageErr) {
              // Ignore storage errors
            }

            if (res.data && res.data.session && res.data.user) {
              if (pwInput) pwInput.value = '';
              if (confirmInput) confirmInput.value = '';
              setFeedback('success', 'Akun berhasil dibuat! Mengalihkan Anda...');
              window.setTimeout(function () {
                window.location.replace(safeRedirect);
              }, 600);
            } else {
              if (pwInput) pwInput.value = '';
              if (confirmInput) confirmInput.value = '';
              setFeedback('success', 'Pendaftaran berhasil! Silakan cek email Anda untuk tautan konfirmasi sebelum masuk.');
            }
          }
        } catch (err) {
          setFeedback('danger', translateAuthError(err));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Daftar</span><span aria-hidden="true">→</span>';
          }
        }
      });
    }

    // Form Lupa Kata Sandi
    if (formForgot) {
      formForgot.addEventListener('submit', async function (e) {
        e.preventDefault();
        var emailInput = document.getElementById('auth-forgot-email');
        var submitBtn = document.getElementById('auth-forgot-submit');
        var email = String((emailInput && emailInput.value) || '').trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFeedback('danger', 'Masukkan alamat email yang valid.');
          if (emailInput) emailInput.focus();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Mengirim...';
        }
        setFeedback('', '');

        try {
          var res = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/login.html?mode=recovery'
          });
          if (res.error) {
            setFeedback('danger', translateAuthError(res.error));
          } else {
            setFeedback('success', 'Jika email terdaftar, tautan atur ulang kata sandi telah dikirim ke kotak masuk Anda.');
          }
        } catch (err) {
          setFeedback('danger', translateAuthError(err));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Kirim Tautan Atur Ulang</span><span aria-hidden="true">→</span>';
          }
        }
      });
    }

    // Form Reset Kata Sandi (Recovery)
    if (formRecovery) {
      formRecovery.addEventListener('submit', async function (e) {
        e.preventDefault();
        var pwInput = document.getElementById('auth-recovery-password');
        var confirmInput = document.getElementById('auth-recovery-confirm');
        var submitBtn = document.getElementById('auth-recovery-submit');
        var password = String((pwInput && pwInput.value) || '');
        var confirmPw = String((confirmInput && confirmInput.value) || '');

        if (password.length < 6) {
          setFeedback('danger', 'Kata sandi baru minimal 6 karakter.');
          return;
        }
        if (password !== confirmPw) {
          setFeedback('danger', 'Konfirmasi kata sandi tidak cocok.');
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Menyimpan...';
        }
        try {
          var res = await sb.auth.updateUser({ password: password });
          if (res.error) {
            setFeedback('danger', translateAuthError(res.error));
          } else {
            if (pwInput) pwInput.value = '';
            if (confirmInput) confirmInput.value = '';
            setFeedback('success', 'Kata sandi baru berhasil disimpan! Mengalihkan Anda...');
            window.setTimeout(function () {
              window.location.replace(safeRedirect);
            }, 800);
          }
        } catch (err) {
          setFeedback('danger', translateAuthError(err));
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Simpan Kata Sandi Baru</span><span aria-hidden="true">→</span>';
          }
        }
      });
    }

    // Sign out dari panel sudah login
    var signoutBtn = document.getElementById('auth-page-signout');
    if (signoutBtn) {
      signoutBtn.addEventListener('click', async function () {
        await sb.auth.signOut();
        showMode(defaultPageMode);
      });
    }

    // Cek sesi saat ini & hasil callback OAuth
    function handleActiveSession(session, eventName) {
      var user = (session && session.user) || null;
      if (eventName === 'PASSWORD_RECOVERY' || requestedMode === 'recovery') {
        showMode('recovery');
        return;
      }

      if (user) {
        // Jika baru selesai login Google di popup, beri tahu tab pembuka lalu tutup popup
        if (window.opener && window.opener !== window && isOAuthReturn) {
          try {
            window.opener.postMessage({ type: 'RAVENMILLE_OAUTH_SUCCESS' }, window.location.origin);
          } catch (e) {
            // Ignore cross-origin postMessage restrictions
          }
          window.close();
          return;
        }

        if (isOAuthReturn) {
          window.location.replace(safeRedirect);
          return;
        }

        populateSignedInUser(user);
        showMode('signedin');
      }
    }

    sb.auth.getSession().then(function (res) {
      if (res && res.data && res.data.session) {
        handleActiveSession(res.data.session, '');
      }
    }).catch(function () {});

    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'PASSWORD_RECOVERY') {
        handleActiveSession(session, event);
      } else if (event === 'SIGNED_IN' && session) {
        handleActiveSession(session, event);
      } else if (event === 'SIGNED_OUT') {
        showMode(defaultPageMode);
      }
    });

    window.addEventListener('message', function (event) {
      if (event.origin === window.location.origin && event.data && event.data.type === 'RAVENMILLE_OAUTH_SUCCESS') {
        window.location.replace(safeRedirect);
      }
    });
  });
})();
