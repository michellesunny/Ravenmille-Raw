/* ==========================================================================
   Ravenmille – Utilitas UI & Navigasi Bersama
   ========================================================================== */

(function () {
  'use strict';

  window.RavenmilleUI = {
    escapeHtml: function (str) {
      return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
        return {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch];
      });
    },

    formatIDR: function (value) {
      var num = Math.round(Math.abs(Number(value) || 0));
      return 'Rp\u00A0' + num.toLocaleString('id-ID');
    },

    formatSignedIDR: function (value) {
      var n = Math.round(Number(value) || 0);
      var prefix = n < 0 ? '-Rp\u00A0' : 'Rp\u00A0';
      return prefix + Math.abs(n).toLocaleString('id-ID');
    },

    formatDateID: function (isoString) {
      try {
        return new Date(isoString).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
      } catch (e) {
        return '';
      }
    },

    renderKendaraanImage: function (imageUrl, altText, fallbackLabel) {
      var safeAlt = window.RavenmilleUI.escapeHtml(altText || 'Kendaraan image');
      var safeLabel = window.RavenmilleUI.escapeHtml(fallbackLabel || 'Kendaraan');
      if (!imageUrl) {
        return (
          '<div class="kendaraan-image-fallback">' +
            '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>' +
              '<circle cx="7" cy="17" r="2"/>' +
              '<circle cx="17" cy="17" r="2"/>' +
            '</svg>' +
            '<span>' + safeLabel + '</span>' +
          '</div>'
        );
      }
      var safeUrl = window.RavenmilleUI.escapeHtml(imageUrl);
      return (
        '<img class="kendaraan-image" src="' + safeUrl + '" alt="' + safeAlt + '" loading="lazy" referrerpolicy="no-referrer" ' +
        'onerror="this.parentElement.innerHTML=\'<div class=\\\'kendaraan-image-fallback\\\'><span>' + safeLabel + '</span></div>\'">'
      );
    },

    getInitials: function (name) {
      var words = String(name || 'RM')
        .replace(/,.*$/, '')
        .trim()
        .split(/\s+/)
        .filter(function (w) { return w && !/^(bengkel|spesialis|pt|cv)$/i.test(w); });
      if (!words.length) return 'RM';
      if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
      return (words[0][0] + words[1][0]).toUpperCase();
    },

    renderProfileAvatar: function (imageUrl, name, type) {
      var ui = window.RavenmilleUI;
      var safeName = ui.escapeHtml(name || 'Profil');
      var initials = ui.escapeHtml(ui.getInitials(name));
      var isWorkshop = type === 'workshop';
      var roleClass = isWorkshop ? ' is-workshop' : '';

      var svgIcon = isWorkshop
        ? '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>'
        : '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

      var fallbackHtml =
        '<div class="direktori-avatar-fallback' + roleClass + '" title="' + safeName + '" aria-label="Foto profil ' + safeName + '">' +
          '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;">' +
            svgIcon +
            '<span style="font-size:0.65rem; font-weight:900; letter-spacing:0.06em; line-height:1;">' + initials + '</span>' +
          '</div>' +
        '</div>';

      if (!imageUrl) {
        return fallbackHtml;
      }

      var safeUrl = ui.escapeHtml(imageUrl);
      return (
        '<img class="direktori-avatar-img" src="' + safeUrl + '" alt="Foto profil ' + safeName + '" loading="lazy" referrerpolicy="no-referrer" ' +
        'onerror="this.style.display=\'none\'; if(this.nextElementSibling){this.nextElementSibling.style.display=\'grid\';}">' +
        '<div class="direktori-avatar-fallback' + roleClass + '" style="display:none;" aria-hidden="true"><span>' + initials + '</span></div>'
      );
    },

    sanitizeUrl: function (rawUrl, options) {
      var opts = options || {};
      var val = String(rawUrl == null ? '' : rawUrl).trim();
      if (!val) return '';

      // Unwrap Google Docs redirect wrapper if present
      var gdocMatch = val.match(/^https?:\/\/www\.google\.com\/url\?(?:[^#]*&)?q=([^&]+)/i);
      if (gdocMatch && gdocMatch[1]) {
        try {
          var decoded = decodeURIComponent(gdocMatch[1]);
          if (/^https?:\/\//i.test(decoded)) {
            val = decoded;
          }
        } catch (e) {
          // Keep original
        }
      }

      var compact = val.replace(/[\u0000-\u0020]+/g, '');
      if (/^(?:javascript|vbscript):/i.test(compact)) {
        return '';
      }
      if (/^data:/i.test(compact)) {
        if (opts.allowDataImage && /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(compact)) {
          return compact;
        }
        return '';
      }
      if (/^https?:\/\//i.test(val)) {
        return val;
      }
      if (opts.allowMailto && /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/i.test(val)) {
        return val;
      }
      if (/^(?:\/(?!\/)|#|images\/|assets\/)/i.test(val)) {
        return val;
      }
      return '';
    },

    rewriteLegacyInternalUrl: function (safeHref) {
      var val = String(safeHref || '').trim();
      if (!val) return '';
      var legacyMatch = val.match(/^https?:\/\/michellesunny\.github\.io\/Ravenmille-Raw\/(.*)$/i);
      if (legacyMatch) {
        var rel = (legacyMatch[1] || 'index.html').replace(/^\/+/, '');
        if (/^kalkulator\.html(?:\?|#|$)/i.test(rel)) {
          rel = rel.replace(/^kalkulator\.html/i, 'kalkulator-tco.html');
        }
        return rel || 'index.html';
      }
      return val;
    },

    sanitizeRichHtml: function (dirtyHtml, options) {
      var ui = window.RavenmilleUI;
      var opts = options || {};
      var raw = String(dirtyHtml == null ? '' : dirtyHtml).trim();
      if (!raw) return '';

      var parser = new DOMParser();
      var doc = parser.parseFromString('<body>' + raw + '</body>', 'text/html');
      var outDoc = document.implementation.createHTMLDocument('');

      var DROP_ENTIRELY = {
        SCRIPT: true, STYLE: true, IFRAME: true, OBJECT: true, EMBED: true,
        SVG: true, MATH: true, FORM: true, INPUT: true, BUTTON: true,
        TEXTAREA: true, SELECT: true, OPTION: true, META: true, LINK: true,
        BASE: true, NOSCRIPT: true, TEMPLATE: true, AUDIO: true, VIDEO: true
      };

      var ALLOWED_TAGS = {
        P: 'p', BR: 'br', HR: 'hr',
        H1: 'h2', H2: 'h2', H3: 'h3', H4: 'h4', H5: 'h4', H6: 'h4',
        STRONG: 'strong', B: 'strong',
        EM: 'em', I: 'em',
        U: 'u', S: 's', STRIKE: 's', DEL: 's',
        UL: 'ul', OL: 'ol', LI: 'li',
        TABLE: 'table', THEAD: 'thead', TBODY: 'tbody', TFOOT: 'tfoot',
        TR: 'tr', TH: 'th', TD: 'td', CAPTION: 'caption',
        BLOCKQUOTE: 'blockquote',
        FIGURE: 'figure', FIGCAPTION: 'figcaption',
        A: 'a', IMG: 'img'
      };

      function getAlignClass(el) {
        var cls = (el.getAttribute('class') || '').toLowerCase();
        if (/\brm-align-center\b/.test(cls)) return 'rm-align-center';
        if (/\brm-align-right\b/.test(cls)) return 'rm-align-right';
        if (/\brm-align-justify\b/.test(cls)) return 'rm-align-justify';
        if (/\brm-align-left\b/.test(cls)) return 'rm-align-left';

        var styleText = (el.getAttribute('style') || '').toLowerCase();
        var alignAttr = (el.getAttribute('align') || '').toLowerCase();
        var alignMatch = styleText.match(/text-align\s*:\s*(center|right|justify|left)/);
        var resolved = alignMatch ? alignMatch[1] : alignAttr;
        if (resolved === 'center' || resolved === 'right' || resolved === 'justify') {
          return 'rm-align-' + resolved;
        }
        return '';
      }

      function wrapInlineFromStyle(el, fragment) {
        var styleText = (el.getAttribute('style') || '').toLowerCase();
        var weightMatch = styleText.match(/font-weight\s*:\s*([a-z0-9]+)/);
        var isBold = false;
        if (weightMatch) {
          var w = weightMatch[1];
          isBold = w === 'bold' || w === 'bolder' || (Number(w) >= 600);
        }
        var isItalic = /font-style\s*:\s*italic/.test(styleText);
        var isUnderline = /text-decoration(?:-line)?\s*:[^;]*underline/.test(styleText);

        var node = fragment;
        if (isUnderline) {
          var uEl = outDoc.createElement('u');
          uEl.appendChild(node);
          node = uEl;
        }
        if (isItalic) {
          var emEl = outDoc.createElement('em');
          emEl.appendChild(node);
          node = emEl;
        }
        if (isBold) {
          var strongEl = outDoc.createElement('strong');
          strongEl.appendChild(node);
          node = strongEl;
        }
        return node;
      }

      function cleanNode(node) {
        if (!node) return null;
        if (node.nodeType === 3) {
          return outDoc.createTextNode(node.nodeValue || '');
        }
        if (node.nodeType !== 1) return null;

        var tag = node.tagName.toUpperCase();
        if (DROP_ENTIRELY[tag]) return null;

        var cleanChildrenFrag = outDoc.createDocumentFragment();
        Array.prototype.forEach.call(node.childNodes, function (child) {
          var cleanedChild = cleanNode(child);
          if (cleanedChild) cleanChildrenFrag.appendChild(cleanedChild);
        });

        // Unwrap Google Docs fake bold wrappers (<b style="font-weight:normal">)
        if (tag === 'B' || tag === 'STRONG') {
          var bStyle = (node.getAttribute('style') || '').toLowerCase();
          var bWeight = bStyle.match(/font-weight\s*:\s*([a-z0-9]+)/);
          if (bWeight && (bWeight[1] === 'normal' || Number(bWeight[1]) <= 400)) {
            return cleanChildrenFrag;
          }
        }

        // Convert styled <span> / <font> to semantic strong/em/u or unwrap cleanly
        if (tag === 'SPAN' || tag === 'FONT') {
          return wrapInlineFromStyle(node, cleanChildrenFrag);
        }

        // Convert <div> at block level into <p> if it holds inline/text directly, else unwrap
        if (tag === 'DIV') {
          var alignClsDiv = getAlignClass(node);
          var hasBlockChild = Array.prototype.some.call(cleanChildrenFrag.childNodes, function (c) {
            return c.nodeType === 1 && /^(P|H2|H3|H4|UL|OL|BLOCKQUOTE|FIGURE|HR|TABLE)$/.test(c.tagName);
          });
          if (!hasBlockChild && (cleanChildrenFrag.textContent.trim() || cleanChildrenFrag.querySelector('img, br'))) {
            var pFromDiv = outDoc.createElement('p');
            if (alignClsDiv) pFromDiv.className = alignClsDiv;
            pFromDiv.appendChild(cleanChildrenFrag);
            return pFromDiv;
          }
          if (alignClsDiv) {
            Array.prototype.forEach.call(cleanChildrenFrag.childNodes, function (c) {
              if (c.nodeType === 1 && !c.className) c.className = alignClsDiv;
            });
          }
          return cleanChildrenFrag;
        }

        var mappedTag = ALLOWED_TAGS[tag];
        if (!mappedTag) {
          return cleanChildrenFrag;
        }

        if (mappedTag === 'br' || mappedTag === 'hr') {
          return outDoc.createElement(mappedTag);
        }

        if (mappedTag === 'img') {
          var safeSrc = ui.sanitizeUrl(node.getAttribute('src'), { allowDataImage: true });
          if (!safeSrc) return null;
          var img = outDoc.createElement('img');
          img.setAttribute('src', safeSrc);
          var altText = (node.getAttribute('alt') || 'Ilustrasi artikel').trim().slice(0, 180);
          img.setAttribute('alt', altText);
          img.setAttribute('loading', 'lazy');
          img.setAttribute('referrerpolicy', 'no-referrer');
          var rawCls = (node.getAttribute('class') || '').toLowerCase();
          if (/\brm-img-full\b/.test(rawCls)) img.className = 'rm-img-full';
          else if (/\brm-img-left\b/.test(rawCls)) img.className = 'rm-img-left';
          else img.className = 'rm-img-center';
          return img;
        }

        if (mappedTag === 'a') {
          var safeHref = ui.sanitizeUrl(node.getAttribute('href'), { allowMailto: true });
          if (!safeHref) {
            return cleanChildrenFrag;
          }
          if (!opts.editable) {
            safeHref = ui.rewriteLegacyInternalUrl(safeHref);
          }
          var anchor = outDoc.createElement('a');
          anchor.setAttribute('href', safeHref);
          if (/^https?:\/\//i.test(safeHref) && !/^https?:\/\/(?:www\.)?ravenmille\.my\.id\b/i.test(safeHref)) {
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
          }
          anchor.appendChild(cleanChildrenFrag);
          return anchor;
        }

        var outEl = outDoc.createElement(mappedTag);
        if (/^(p|h2|h3|h4|blockquote|figure|li|td|th|caption)$/.test(mappedTag)) {
          var alignCls = getAlignClass(node);
          if (alignCls) outEl.className = alignCls;
        }

        if (mappedTag === 'td' || mappedTag === 'th') {
          var colSpan = parseInt(node.getAttribute('colspan'), 10);
          var rowSpan = parseInt(node.getAttribute('rowspan'), 10);
          if (colSpan > 1 && colSpan <= 20) outEl.setAttribute('colspan', String(colSpan));
          if (rowSpan > 1 && rowSpan <= 20) outEl.setAttribute('rowspan', String(rowSpan));
        }

        // Unwrap single redundant <p> inside <li>, <td>, <th> (common in Google Docs / Word pastes)
        if (mappedTag === 'li' || mappedTag === 'td' || mappedTag === 'th') {
          while (cleanChildrenFrag.childNodes.length === 1 &&
                 cleanChildrenFrag.firstChild.nodeType === 1 &&
                 cleanChildrenFrag.firstChild.tagName === 'P') {
            var innerP = cleanChildrenFrag.firstChild;
            cleanChildrenFrag = outDoc.createDocumentFragment();
            while (innerP.firstChild) cleanChildrenFrag.appendChild(innerP.firstChild);
          }
        }

        outEl.appendChild(cleanChildrenFrag);

        // Drop completely empty headings or empty inline tags
        if (/^(h2|h3|h4)$/.test(mappedTag) && !outEl.textContent.replace(/\u00a0/g, ' ').trim()) {
          return null;
        }
        if (/^(strong|em|u|s)$/.test(mappedTag) && !outEl.textContent.trim() && !outEl.querySelector('img, br')) {
          return null;
        }
        return outEl;
      }

      var resultRoot = outDoc.createElement('div');
      Array.prototype.forEach.call(doc.body.childNodes, function (child) {
        var cleaned = cleanNode(child);
        if (cleaned) resultRoot.appendChild(cleaned);
      });

      // Wrap loose top-level text/inline nodes into <p>
      var finalRoot = outDoc.createElement('div');
      var inlineBuffer = null;
      function flushBuffer() {
        if (!inlineBuffer) return;
        if (inlineBuffer.textContent.trim() || inlineBuffer.querySelector('img')) {
          finalRoot.appendChild(inlineBuffer);
        }
        inlineBuffer = null;
      }

      Array.prototype.slice.call(resultRoot.childNodes).forEach(function (node) {
        var isBlock = node.nodeType === 1 && /^(P|H2|H3|H4|UL|OL|BLOCKQUOTE|FIGURE|HR|TABLE)$/.test(node.tagName);
        if (isBlock) {
          flushBuffer();
          if (node.tagName === 'P' && !node.textContent.replace(/\u00a0/g, ' ').trim() && !node.querySelector('img, br')) {
            return;
          }
          finalRoot.appendChild(node);
        } else {
          if (node.nodeType === 3 && !node.nodeValue.trim() && !inlineBuffer) {
            return;
          }
          if (!inlineBuffer) inlineBuffer = outDoc.createElement('p');
          inlineBuffer.appendChild(node);
        }
      });
      flushBuffer();

      return finalRoot.innerHTML;
    },

    linkifySafeDom: function (containerEl, options) {
      var ui = window.RavenmilleUI;
      var opts = options || {};
      if (!containerEl || !containerEl.ownerDocument) return;
      var doc = containerEl.ownerDocument;
      var walker = doc.createTreeWalker(containerEl, NodeFilter.SHOW_TEXT, null);
      var textNodes = [];
      var current;
      while ((current = walker.nextNode())) {
        if (current.parentElement && current.parentElement.closest('a')) continue;
        if (/https?:\/\/[^\s<>()]+/i.test(current.nodeValue || '')) {
          textNodes.push(current);
        }
      }

      textNodes.forEach(function (textNode) {
        var text = textNode.nodeValue || '';
        var regex = /(https?:\/\/[^\s<>()]+)/gi;
        var frag = doc.createDocumentFragment();
        var lastIdx = 0;
        var match;
        while ((match = regex.exec(text)) !== null) {
          if (match.index > lastIdx) {
            frag.appendChild(doc.createTextNode(text.slice(lastIdx, match.index)));
          }
          var urlText = match[1];
          var trailing = '';
          while (/[.,;:!?)]$/.test(urlText)) {
            trailing = urlText.slice(-1) + trailing;
            urlText = urlText.slice(0, -1);
          }
          var safeUrl = ui.sanitizeUrl(urlText);
          if (safeUrl) {
            var resolvedHref = opts.editable ? safeUrl : ui.rewriteLegacyInternalUrl(safeUrl);
            var a = doc.createElement('a');
            a.setAttribute('href', resolvedHref);
            if (/^https?:\/\//i.test(resolvedHref) && !/^https?:\/\/(?:www\.)?ravenmille\.my\.id\b/i.test(resolvedHref)) {
              a.setAttribute('target', '_blank');
              a.setAttribute('rel', 'noopener noreferrer');
            }
            a.textContent = resolvedHref === 'kalkulator-tco.html' ? 'Kalkulator TCO Ravenmille' : urlText;
            frag.appendChild(a);
          } else {
            frag.appendChild(doc.createTextNode(urlText));
          }
          if (trailing) {
            frag.appendChild(doc.createTextNode(trailing));
          }
          lastIdx = regex.lastIndex;
        }
        if (lastIdx < text.length) {
          frag.appendChild(doc.createTextNode(text.slice(lastIdx)));
        }
        if (textNode.parentNode) {
          textNode.parentNode.replaceChild(frag, textNode);
        }
      });
    },

    renderRichContent: function (rawContent, options) {
      var ui = window.RavenmilleUI;
      var opts = options || {};
      var raw = String(rawContent == null ? '' : rawContent).trim();
      if (!raw) return '';

      var hasHtmlTags = /<(?:p|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|blockquote|figure|figcaption|img|div|strong|b|em|i|u|s|a|br|hr)\b[^>]*>/i.test(raw);
      var sanitizedHtml = '';

      if (hasHtmlTags) {
        var preparedRaw = raw.replace(/(<p\b[^>]*>)([\s\S]*?)<\/p>/gi, function (m, openTag, inner) {
          if (/(?:<br\s*\/?>\s*){2,}/i.test(inner)) {
            return inner
              .split(/(?:<br\s*\/?>\s*){2,}/i)
              .map(function (part) { return part.trim(); })
              .filter(Boolean)
              .map(function (part) { return openTag + part + '</p>'; })
              .join('');
          }
          return m;
        });
        sanitizedHtml = ui.sanitizeRichHtml(preparedRaw, opts);
      } else {
        sanitizedHtml = raw
          .split(/\n+/)
          .map(function (p) { return p.trim(); })
          .filter(Boolean)
          .map(function (p) { return '<p>' + ui.escapeHtml(p) + '</p>'; })
          .join('');
      }

      var parser = new DOMParser();
      var doc = parser.parseFromString('<body>' + sanitizedHtml + '</body>', 'text/html');
      ui.linkifySafeDom(doc.body, opts);

      if (!opts.editable) {
        // 1. Remove leading heading if it duplicates the main H1 article title
        var normTitle = String(opts.articleTitle || '').replace(/\s+/g, ' ').trim().toLowerCase();
        var firstEl = doc.body.firstElementChild;
        if (normTitle && firstEl && /^H[2-4]$/.test(firstEl.tagName)) {
          var firstText = (firstEl.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
          if (firstText === normTitle) {
            firstEl.remove();
          }
        }

        // 2. Enforce clean heading hierarchy (H2 -> H3 -> H4, no skipped levels) & avoid consecutive duplicate headings
        var prevHeadingLevel = 1; // H1 is rendered outside body
        var prevHeadingText = '';
        var currentHeadingContext = String(opts.articleTitle || '').trim();
        var imgCounter = 0;

        Array.prototype.slice.call(doc.body.children).forEach(function (child) {
          if (/^H([2-4])$/.test(child.tagName)) {
            var targetLevel = parseInt(child.tagName.slice(1), 10);
            var hText = (child.textContent || '').replace(/\s+/g, ' ').trim();
            if (!hText) {
              child.remove();
              return;
            }
            if (hText.toLowerCase() === prevHeadingText.toLowerCase()) {
              child.remove();
              return;
            }
            if (targetLevel > prevHeadingLevel + 1) {
              targetLevel = prevHeadingLevel + 1;
            }
            prevHeadingLevel = targetLevel;
            prevHeadingText = hText;
            currentHeadingContext = hText;

            if ('H' + targetLevel !== child.tagName) {
              var newH = doc.createElement('h' + targetLevel);
              if (child.className) newH.className = child.className;
              while (child.firstChild) newH.appendChild(child.firstChild);
              child.parentNode.replaceChild(newH, child);
            }
          } else {
            // Enrich generic or empty alt attributes inside section blocks
            child.querySelectorAll('img').forEach(function (img) {
              imgCounter += 1;
              var curAlt = (img.getAttribute('alt') || '').trim();
              if (!curAlt || /^(ilustrasi artikel|image|gambar|foto)$/i.test(curAlt)) {
                var baseDesc = currentHeadingContext
                  ? 'Ilustrasi ' + currentHeadingContext
                  : 'Ilustrasi artikel otomotif Ravenmille';
                if (opts.articleTitle && currentHeadingContext && currentHeadingContext !== opts.articleTitle) {
                  baseDesc += ' – ' + opts.articleTitle;
                }
                if (imgCounter > 1 && baseDesc.length < 110) {
                  baseDesc += ' (Gambar ' + imgCounter + ')';
                }
                img.setAttribute('alt', baseDesc.slice(0, 150));
              }
            });
          }
        });

        // Also update any legacy anchor text showing old GitHub URL directly
        doc.body.querySelectorAll('a[href]').forEach(function (a) {
          var href = a.getAttribute('href') || '';
          if (/^kalkulator-tco\.html/i.test(href) && /michellesunny\.github\.io/i.test(a.textContent || '')) {
            a.textContent = 'Kalkulator TCO';
          } else if (/^detail-berita\.html/i.test(href) && /michellesunny\.github\.io/i.test(a.textContent || '')) {
            a.textContent = 'Artikel Terkait';
          }
        });

        doc.body.querySelectorAll('table').forEach(function (tbl) {
          if (tbl.parentElement && tbl.parentElement.classList.contains('rm-table-wrap')) return;
          var wrap = doc.createElement('div');
          wrap.className = 'rm-table-wrap';
          tbl.parentNode.insertBefore(wrap, tbl);
          wrap.appendChild(tbl);
        });
      }

      return doc.body.innerHTML;
    },

    extractPlainText: function (rawContent) {
      var raw = String(rawContent == null ? '' : rawContent);
      if (!raw.trim()) return '';
      var parser = new DOMParser();
      var doc = parser.parseFromString('<body>' + raw + '</body>', 'text/html');
      return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    },

    extractFirstImageUrl: function (rawContent) {
      var ui = window.RavenmilleUI;
      var raw = String(rawContent == null ? '' : rawContent);
      if (!raw || raw.indexOf('<img') === -1) return '';
      var parser = new DOMParser();
      var doc = parser.parseFromString('<body>' + raw + '</body>', 'text/html');
      var img = doc.body.querySelector('img[src]');
      if (!img) return '';
      return ui.sanitizeUrl(img.getAttribute('src'), { allowDataImage: true });
    }
  };

  function initScrollProgressBar() {
    var scrollBar = document.getElementById('scroll-progress-bar');
    if (!scrollBar && document.body) {
      scrollBar = document.createElement('div');
      scrollBar.id = 'scroll-progress-bar';
      scrollBar.setAttribute('aria-hidden', 'true');
      document.body.prepend(scrollBar);
    }
    if (!scrollBar || scrollBar.getAttribute('data-rm-bound') === '1') return;
    scrollBar.setAttribute('data-rm-bound', '1');

    var updateProgress = function () {
      var docEl = document.documentElement;
      var maxScroll = docEl.scrollHeight - window.innerHeight;
      var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      scrollBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  function initScrollReveal() {
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    document.documentElement.classList.add('rm-anim-ready');

    // Hero section staggered entrance on landing page
    var heroInner = document.querySelector('.hero-inner');
    if (heroInner) {
      Array.prototype.forEach.call(heroInner.children, function (child, idx) {
        child.style.setProperty('--rm-delay', Math.min(idx, 5) * 95 + 'ms');
        child.classList.add('rm-hero-enter');
      });
    }

    var SELECTOR = [
      '.section-header-block',
      '.fitur-card',
      '.step-card-dark',
      '.tentang-showcase-split > *',
      '.konsultasi-showcase-split > *',
      '.report-preview-split > *',
      '.proof-header-row',
      '.faq-item',
      '.langkah-stepper',
      '.kartu-utama',
      '.kartu-gelap',
      '.kartu-sekunder',
      '.masalah-card',
      '.direktori-card',
      '.berita-card',
      '.checklist-card',
      '.kendaraan-preset-card',
      '.laporan-kpi-hero',
      '.laporan-kpi-box',
      '.faktor-risiko-item',
      '.komparasi-bar-item',
      '.admin-list-item',
      '.footer-grid > *',
      '.footer-bottom'
    ].join(', ');

    var STAGGER_STEP_MS = 85;
    var MAX_STAGGER_ITEMS = 6;

    function revealNow(el, delayMs) {
      if (!el || !el.classList.contains('rm-reveal') || el.classList.contains('is-visible')) return;
      if (typeof delayMs === 'number' && delayMs > 0) {
        el.style.setProperty('--rm-delay', delayMs + 'ms');
      } else {
        delayMs = parseInt(el.style.getPropertyValue('--rm-delay'), 10) || 0;
      }

      el.classList.add('is-visible');

      setTimeout(function () {
        el.classList.remove('rm-reveal', 'is-visible', 'is-from-left', 'is-from-right');
        el.style.removeProperty('--rm-delay');
        el.setAttribute('data-rm-done', '1');
      }, 900 + delayMs);
    }

    var observer = null;
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(function (entries) {
        var visibleBatch = [];
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visibleBatch.push(entry.target);
            observer.unobserve(entry.target);
          }
        });

        visibleBatch.forEach(function (target, idx) {
          var presetDelay = parseInt(target.style.getPropertyValue('--rm-delay'), 10);
          var delay = !isNaN(presetDelay) ? presetDelay : Math.min(idx, MAX_STAGGER_ITEMS) * STAGGER_STEP_MS;
          revealNow(target, delay);
        });
      }, {
        threshold: 0.08,
        rootMargin: '0px 0px -36px 0px'
      });
    }

    function isHiddenOrInsideHidden(el) {
      if (!el || !el.closest) return true;
      return Boolean(el.closest('[hidden]')) || el.offsetParent === null;
    }

    function hasUnrevealedAncestor(el) {
      var parent = el.parentElement;
      while (parent && parent !== document.body) {
        if (parent.classList && parent.classList.contains('rm-reveal')) {
          return true;
        }
        parent = parent.parentElement;
      }
      return false;
    }

    function registerTargets(rootNode) {
      var scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
      var candidates = [];

      if (rootNode && rootNode.matches && rootNode.matches(SELECTOR)) {
        candidates.push(rootNode);
      }
      scope.querySelectorAll(SELECTOR).forEach(function (node) {
        candidates.push(node);
      });

      if (!candidates.length) return;

      var toObserve = [];
      var inViewBatch = [];
      var viewportLimit = window.innerHeight * 0.96;

      candidates.forEach(function (el) {
        if (
          el.getAttribute('data-rm-done') === '1' ||
          el.classList.contains('rm-reveal') ||
          el.closest('.hero-section') ||
          isHiddenOrInsideHidden(el) ||
          hasUnrevealedAncestor(el)
        ) {
          return;
        }

        // Directional touch for report showcase split on desktop
        if (el.parentElement && el.parentElement.classList.contains('report-preview-split')) {
          el.classList.add(el.nextElementSibling ? 'is-from-left' : 'is-from-right');
        }

        el.classList.add('rm-reveal');

        // Stagger siblings inside grids & lists
        var parent = el.parentElement;
        if (parent) {
          var siblingIndex = 0;
          var siblings = parent.children;
          for (var s = 0; s < siblings.length; s++) {
            if (siblings[s] === el) break;
            if (siblings[s].matches && siblings[s].matches(SELECTOR)) siblingIndex++;
          }
          var staggerMs = Math.min(siblingIndex, MAX_STAGGER_ITEMS) * STAGGER_STEP_MS;
          if (staggerMs > 0) {
            el.style.setProperty('--rm-delay', staggerMs + 'ms');
          }
        }

        var rect = el.getBoundingClientRect();
        if (rect.top <= viewportLimit && rect.bottom >= 0) {
          inViewBatch.push(el);
        } else if (rect.bottom < 0) {
          // Already above scroll position on initial/anchor load
          inViewBatch.push(el);
        } else {
          toObserve.push(el);
        }
      });

      if (inViewBatch.length) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            inViewBatch.forEach(function (el, idx) {
              var delay = parseInt(el.style.getPropertyValue('--rm-delay'), 10);
              revealNow(el, !isNaN(delay) ? delay : Math.min(idx, MAX_STAGGER_ITEMS) * STAGGER_STEP_MS);
            });
          });
        });
      }

      if (observer) {
        toObserve.forEach(function (el) {
          observer.observe(el);
        });
      } else {
        toObserve.forEach(function (el) {
          revealNow(el, 0);
        });
      }
    }

    // Fast-scroll & resize safety net: ensure elements scrolled into or past viewport never stay hidden
    var scrollCheckPending = false;
    function checkRemainingVisible() {
      if (scrollCheckPending) return;
      scrollCheckPending = true;
      requestAnimationFrame(function () {
        scrollCheckPending = false;
        var limit = window.innerHeight * 0.96;
        var remaining = document.querySelectorAll('.rm-reveal:not(.is-visible)');
        remaining.forEach(function (el) {
          if (isHiddenOrInsideHidden(el)) return;
          var rect = el.getBoundingClientRect();
          if (rect.top <= limit) {
            if (observer) observer.unobserve(el);
            revealNow(el, parseInt(el.style.getPropertyValue('--rm-delay'), 10) || 0);
          }
        });
      });
    }
    window.addEventListener('scroll', checkRemainingVisible, { passive: true });
    window.addEventListener('resize', checkRemainingVisible, { passive: true });

    // Initial scan across entire page
    registerTargets(document);

    // Watch for dynamic content (Supabase fetches, filters, tabs, wizard steps)
    if ('MutationObserver' in window && document.body) {
      var scanScheduled = false;
      var mutObserver = new MutationObserver(function (mutations) {
        var needsScan = false;
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === 'attributes' && m.attributeName === 'hidden' && !m.target.hasAttribute('hidden')) {
            needsScan = true;
            break;
          }
          if (m.type === 'childList' && m.addedNodes && m.addedNodes.length > 0) {
            for (var j = 0; j < m.addedNodes.length; j++) {
              if (m.addedNodes[j].nodeType === 1 && m.addedNodes[j].id !== 'scroll-progress-bar') {
                needsScan = true;
                break;
              }
            }
          }
          if (needsScan) break;
        }
        if (needsScan && !scanScheduled) {
          scanScheduled = true;
          requestAnimationFrame(function () {
            scanScheduled = false;
            registerTargets(document);
          });
        }
      });
      mutObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden']
      });
    }
  }

  function initInertiaScroll() {
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasFinePointer = !window.matchMedia || window.matchMedia('(pointer: fine)').matches;
    if (prefersReduced || !hasFinePointer) return;

    document.documentElement.classList.add('rm-inertia-scroll');

    var currentY = window.scrollY || 0;
    var targetY = currentY;
    var lastProgrammaticY = currentY;
    var rafId = null;
    var lastTime = 0;
    var DAMPING = 9.5;

    function getMaxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function canScrollVertically(el, deltaY) {
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.nodeType === 1) {
          var style = window.getComputedStyle(el);
          var overflowY = style.overflowY;
          if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
            if (deltaY < 0 && el.scrollTop > 0) return true;
            if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
          }
        }
        el = el.parentElement;
      }
      return false;
    }

    function stopAnimation() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    }

    function step(now) {
      if (!lastTime) lastTime = now;
      var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      var maxScroll = getMaxScroll();
      if (targetY < 0) targetY = 0;
      if (targetY > maxScroll) targetY = maxScroll;

      var diff = targetY - currentY;
      if (Math.abs(diff) < 0.4) {
        currentY = targetY;
        lastProgrammaticY = Math.round(currentY);
        window.scrollTo({ top: lastProgrammaticY, left: window.scrollX, behavior: 'instant' });
        stopAnimation();
        return;
      }

      var alpha = 1 - Math.exp(-DAMPING * dt);
      currentY += diff * alpha;
      lastProgrammaticY = currentY;
      window.scrollTo({ top: currentY, left: window.scrollX, behavior: 'instant' });
      rafId = requestAnimationFrame(step);
    }

    function startGlideTo(nextTarget) {
      var maxScroll = getMaxScroll();
      if (rafId === null) {
        currentY = window.scrollY || 0;
      }
      targetY = Math.max(0, Math.min(maxScroll, nextTarget));
      if (rafId === null) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    window.addEventListener('wheel', function (e) {
      // Abaikan pinch-zoom trackpad (ctrlKey/metaKey), shift-scroll, atau scroll horizontal
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (!e.deltaY) return;
      if (canScrollVertically(e.target, e.deltaY)) return;

      e.preventDefault();

      var delta = e.deltaY;
      if (e.deltaMode === 1) {
        delta *= 22;
      } else if (e.deltaMode === 2) {
        delta *= window.innerHeight * 0.85;
      }

      if (rafId === null) {
        currentY = window.scrollY || 0;
        targetY = currentY;
      }

      startGlideTo(targetY + delta);
    }, { passive: false });

    // Sinkronkan saat user menarik scrollbar, menekan tombol panah/Space, atau navigasi halaman
    window.addEventListener('scroll', function () {
      var actualY = window.scrollY || 0;
      if (rafId === null || Math.abs(actualY - lastProgrammaticY) > 6) {
        stopAnimation();
        currentY = actualY;
        targetY = actualY;
        lastProgrammaticY = actualY;
      }
    }, { passive: true });

    // Gunakan transisi inersia yang sama saat klik tautan anchor (#tentang, #faq, Kembali ke atas)
    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var href = link.getAttribute('href');
      if (!href || href.charAt(0) !== '#') return;

      if (href === '#') {
        e.preventDefault();
        startGlideTo(0);
        return;
      }

      var targetEl = document.getElementById(href.slice(1));
      if (targetEl) {
        e.preventDefault();
        var header = document.querySelector('.site-header');
        var offset = header ? header.offsetHeight + 12 : 16;
        var destY = targetEl.getBoundingClientRect().top + (window.scrollY || 0) - offset;
        startGlideTo(destY);
      }
    });
  }

  function detectNumberUnit(input) {
    var labelEl = null;
    if (input.id) {
      labelEl = document.querySelector('label[for="' + input.id + '"]');
    }
    if (!labelEl && input.closest) {
      var group = input.closest('.form-group');
      if (group) labelEl = group.querySelector('label');
    }
    var labelText = labelEl ? (labelEl.textContent || '') : '';

    if (/\(\s*rp\s*\)/i.test(labelText)) {
      return { prefix: 'Rp\u00A0', suffix: '' };
    }
    if (/\(\s*km\/tahun\s*\)/i.test(labelText)) {
      return { prefix: '', suffix: ' km/tahun' };
    }
    var effMatch = labelText.match(/\(\s*(km\/l(?:iter)?|km\/kwh)\s*\)/i);
    if (effMatch) {
      return { prefix: '', suffix: ' ' + effMatch[1] };
    }
    if (/\(\s*km\s*\)/i.test(labelText) || /odometer/i.test(labelText)) {
      return { prefix: '', suffix: ' km' };
    }
    if (/\(\s*%\s*\/\s*tahun\s*\)/i.test(labelText)) {
      return { prefix: '', suffix: '% / tahun' };
    }
    if (/\(\s*%\s*\)/i.test(labelText)) {
      return { prefix: '', suffix: '%' };
    }
    return { prefix: '', suffix: '' };
  }

  function initNumberInputPreviews() {
    var updaters = [];
    var nativeDescriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');

    function attachToInput(input) {
      if (!input || input.getAttribute('data-rm-num-preview') === '1' || input.getAttribute('data-no-preview') === '1') return;
      input.setAttribute('data-rm-num-preview', '1');

      var previewEl = document.createElement('div');
      previewEl.className = 'number-preview-hint';
      previewEl.setAttribute('aria-live', 'polite');

      var prefixLabel = document.createElement('span');
      prefixLabel.textContent = 'Terbaca:';

      var valueEl = document.createElement('span');
      valueEl.className = 'number-preview-value';

      previewEl.appendChild(prefixLabel);
      previewEl.appendChild(valueEl);
      input.insertAdjacentElement('afterend', previewEl);

      var updatePreview = function () {
        var raw = String(input.value == null ? '' : input.value).trim();
        if (raw === '') {
          previewEl.hidden = true;
          return;
        }
        var normalized = raw.replace(',', '.');
        var num = Number(normalized);
        if (!isFinite(num) || isNaN(num)) {
          previewEl.hidden = true;
          return;
        }
        var formatted = num.toLocaleString('id-ID', { maximumFractionDigits: 6 });
        var unit = detectNumberUnit(input);
        valueEl.textContent = unit.prefix + formatted + unit.suffix;
        previewEl.hidden = false;
      };

      if (nativeDescriptor && nativeDescriptor.get && nativeDescriptor.set) {
        try {
          Object.defineProperty(input, 'value', {
            configurable: true,
            get: function () {
              return nativeDescriptor.get.call(this);
            },
            set: function (val) {
              nativeDescriptor.set.call(this, val);
              updatePreview();
            }
          });
        } catch (e) {
          // Ignore if browser disallows redefining value on input
        }
      }

      input.addEventListener('input', updatePreview);
      input.addEventListener('change', updatePreview);
      input.addEventListener('keyup', updatePreview);

      updaters.push(updatePreview);
      updatePreview();
    }

    function scan(root) {
      var scope = root && root.querySelectorAll ? root : document;
      if (root && root.matches && root.matches('input[type="number"]')) {
        attachToInput(root);
      }
      scope.querySelectorAll('input[type="number"]').forEach(attachToInput);
    }

    scan(document);

    // Refresh units/previews when preset/fuel selects or buttons update fields
    document.addEventListener('change', function (e) {
      if (e.target && e.target.tagName === 'SELECT') {
        updaters.forEach(function (fn) { fn(); });
      }
    });

    if ('MutationObserver' in window && document.body) {
      var obs = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var added = mutations[i].addedNodes;
          if (!added || !added.length) continue;
          for (var j = 0; j < added.length; j++) {
            if (added[j].nodeType === 1) {
              scan(added[j]);
            }
          }
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ==========================================================================
     Navigasi & Sesi Akun Supabase (Menuju login.html / daftar.html)
     ========================================================================== */
  function initAuthUI() {
    var sb = window.RAVENMILLE_SUPABASE || null;
    var currentUser = null;
    var dropdownOpen = false;
    var lastFocusedBeforeModal = null;

    function getCurrentReturnTarget() {
      var file = (window.location.pathname || '').split('/').pop() || 'index.html';
      if (/^(?:login|daftar)\.html$/i.test(file)) return '';
      return file + (window.location.search || '');
    }

    function buildAuthHref(page) {
      var target = getCurrentReturnTarget();
      if (!target || target === 'index.html') return page;
      return page + '?redirect=' + encodeURIComponent(target);
    }

    function getUserDisplayName(user) {
      if (!user) return 'Pengguna';
      var meta = user.user_metadata || {};
      var raw = meta.full_name || meta.name || '';
      if (String(raw).trim()) return String(raw).trim();
      var email = String(user.email || '').trim();
      return email ? email.split('@')[0] : 'Pengguna';
    }

    function getUserInitials(user) {
      var name = getUserDisplayName(user);
      if (window.RavenmilleUI && typeof window.RavenmilleUI.getInitials === 'function') {
        return window.RavenmilleUI.getInitials(name);
      }
      return name.slice(0, 2).toUpperCase() || 'RM';
    }

    // 1. Wadah tombol Akun di header utama atau header Admin
    var headerActions = document.querySelector('.site-header .header-actions');
    var adminHeaderInner = !headerActions ? document.querySelector('.admin-standalone-header-inner') : null;
    var navWrap = null;

    if (headerActions) {
      navWrap = document.createElement('div');
      navWrap.className = 'auth-nav-wrap';
      var mobileToggle = document.getElementById('mobile-menu-toggle');
      if (mobileToggle) {
        headerActions.insertBefore(navWrap, mobileToggle);
      } else {
        headerActions.appendChild(navWrap);
      }
    } else if (adminHeaderInner) {
      var adminRightGroup = document.createElement('div');
      adminRightGroup.style.display = 'flex';
      adminRightGroup.style.flexWrap = 'wrap';
      adminRightGroup.style.alignItems = 'center';
      adminRightGroup.style.gap = '10px';

      navWrap = document.createElement('div');
      navWrap.className = 'auth-nav-wrap is-on-dark';

      var backLink = adminHeaderInner.querySelector('a.btn');
      adminRightGroup.appendChild(navWrap);
      if (backLink) {
        adminRightGroup.appendChild(backLink);
      }
      adminHeaderInner.appendChild(adminRightGroup);
    }

    // 2. Wadah Akun di mobile drawer
    var mobileDrawerLinks = document.querySelector('#mobile-nav-drawer .mobile-drawer-links');
    var mobileAuthSection = null;
    if (mobileDrawerLinks) {
      mobileAuthSection = document.createElement('div');
      mobileAuthSection.className = 'mobile-auth-section';
      mobileDrawerLinks.appendChild(mobileAuthSection);
    }

    // 3. Modal ringkas khusus edit profil pengguna yang SUDAH masuk
    var profileBackdrop = document.createElement('div');
    profileBackdrop.id = 'rm-profile-modal-backdrop';
    profileBackdrop.className = 'rm-modal-backdrop';
    profileBackdrop.hidden = true;
    profileBackdrop.setAttribute('role', 'dialog');
    profileBackdrop.setAttribute('aria-modal', 'true');
    profileBackdrop.setAttribute('aria-labelledby', 'rm-profile-modal-title');

    profileBackdrop.innerHTML =
      '<div class="rm-modal-card">' +
        '<button type="button" class="rm-modal-close" id="rm-profile-close" aria-label="Tutup profil">&times;</button>' +
        '<div class="rm-modal-header">' +
          '<span class="meta-kicker">Profil Terverifikasi</span>' +
          '<p class="rm-modal-title" id="rm-profile-modal-title">Profil Akun Saya</p>' +
          '<p class="rm-modal-subtitle">Kelola informasi tampilan akun Ravenmille Anda.</p>' +
        '</div>' +
        '<div id="rm-profile-feedback" class="status-banner" style="margin-top: 14px;" hidden></div>' +
        '<form id="rm-form-profile" class="rm-auth-form" novalidate>' +
          '<div class="rm-profile-summary" style="margin-top: 0;">' +
            '<div class="auth-avatar-chip" id="rm-profile-avatar">RM</div>' +
            '<div style="min-width: 0;">' +
              '<strong id="rm-profile-name-preview" style="display:block; font-size:0.95rem; font-weight:800; color:var(--color-navy);">Pengguna</strong>' +
              '<span id="rm-profile-email-preview" style="display:block; font-size:0.78rem; color:var(--color-ink-muted); word-break:break-all;"></span>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label for="rm-profile-name-input" class="form-label">Nama Lengkap</label>' +
            '<input type="text" id="rm-profile-name-input" class="form-input" placeholder="Nama lengkap Anda" maxlength="100" required>' +
          '</div>' +
          '<div style="display:flex; gap:10px; flex-wrap:wrap;">' +
            '<button type="submit" class="btn btn-primary" style="flex:1;" id="rm-profile-save">Simpan Profil</button>' +
            '<button type="button" class="btn btn-secondary" id="rm-profile-signout" style="color:#b91c1c; border-color:rgba(185,28,28,0.25);">Keluar</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.body.appendChild(profileBackdrop);

    var profileFeedback = document.getElementById('rm-profile-feedback');
    var formProfile = document.getElementById('rm-form-profile');

    function setProfileFeedback(type, message) {
      if (!profileFeedback) return;
      if (!message) {
        profileFeedback.hidden = true;
        profileFeedback.textContent = '';
        return;
      }
      profileFeedback.className = 'status-banner ' + (type ? 'is-' + type : 'is-info');
      profileFeedback.textContent = message;
      profileFeedback.hidden = false;
    }

    function openProfileModal() {
      if (!currentUser) {
        window.location.href = buildAuthHref('login.html');
        return;
      }
      lastFocusedBeforeModal = document.activeElement;
      dropdownOpen = false;
      renderDropdownState();
      setProfileFeedback('', '');

      var dispName = getUserDisplayName(currentUser);
      var avatarEl = document.getElementById('rm-profile-avatar');
      var namePrev = document.getElementById('rm-profile-name-preview');
      var emailPrev = document.getElementById('rm-profile-email-preview');
      var nameInput = document.getElementById('rm-profile-name-input');
      if (avatarEl) avatarEl.textContent = getUserInitials(currentUser);
      if (namePrev) namePrev.textContent = dispName;
      if (emailPrev) emailPrev.textContent = currentUser.email || '';
      if (nameInput) nameInput.value = (currentUser.user_metadata && currentUser.user_metadata.full_name) || dispName;

      profileBackdrop.hidden = false;

      var mobileDrawer = document.getElementById('mobile-nav-drawer');
      var menuButton = document.getElementById('mobile-menu-toggle');
      if (mobileDrawer && mobileDrawer.classList.contains('is-open')) {
        mobileDrawer.classList.remove('is-open');
        if (menuButton) menuButton.setAttribute('aria-expanded', 'false');
      }

      window.setTimeout(function () {
        if (nameInput) nameInput.focus();
      }, 30);
    }

    function closeProfileModal() {
      profileBackdrop.hidden = true;
      setProfileFeedback('', '');
      if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
        lastFocusedBeforeModal.focus();
      }
    }

    var profileCloseBtn = document.getElementById('rm-profile-close');
    if (profileCloseBtn) profileCloseBtn.addEventListener('click', closeProfileModal);

    profileBackdrop.addEventListener('click', function (e) {
      if (e.target === profileBackdrop) closeProfileModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!profileBackdrop.hidden) {
          closeProfileModal();
        } else if (dropdownOpen) {
          dropdownOpen = false;
          renderDropdownState();
        }
      }
    });

    var activeDropdownEl = null;
    function renderDropdownState() {
      if (!activeDropdownEl) return;
      activeDropdownEl.hidden = !dropdownOpen;
      var userBtn = navWrap ? navWrap.querySelector('.auth-user-btn') : null;
      if (userBtn) userBtn.setAttribute('aria-expanded', String(dropdownOpen));
    }

    document.addEventListener('click', function (e) {
      if (dropdownOpen && navWrap && !navWrap.contains(e.target)) {
        dropdownOpen = false;
        renderDropdownState();
      }
    });

    async function handleSignOut() {
      if (!sb) return;
      dropdownOpen = false;
      renderDropdownState();
      try {
        await sb.auth.signOut();
      } catch (err) {
        // State listener will clean up
      }
      if (!profileBackdrop.hidden) {
        closeProfileModal();
      }
    }

    function renderAuthControls() {
      if (navWrap) {
        navWrap.textContent = '';
        activeDropdownEl = null;

        if (!currentUser) {
          var linkIn = document.createElement('a');
          linkIn.href = buildAuthHref('login.html');
          linkIn.className = 'auth-nav-btn is-ghost';
          linkIn.textContent = 'Masuk';

          var linkUp = document.createElement('a');
          linkUp.href = buildAuthHref('daftar.html');
          linkUp.className = 'auth-nav-btn is-outline';
          linkUp.textContent = 'Daftar';

          navWrap.appendChild(linkIn);
          navWrap.appendChild(linkUp);
        } else {
          var dispName = getUserDisplayName(currentUser);
          var initials = getUserInitials(currentUser);

          var userBtn = document.createElement('button');
          userBtn.type = 'button';
          userBtn.className = 'auth-user-btn';
          userBtn.setAttribute('aria-haspopup', 'menu');
          userBtn.setAttribute('aria-expanded', 'false');

          var chip = document.createElement('span');
          chip.className = 'auth-avatar-chip';
          chip.textContent = initials;

          var nameSpan = document.createElement('span');
          nameSpan.className = 'auth-user-label';
          nameSpan.textContent = dispName;

          var caret = document.createElement('span');
          caret.setAttribute('aria-hidden', 'true');
          caret.style.fontSize = '0.68rem';
          caret.style.opacity = '0.7';
          caret.textContent = '▾';

          userBtn.appendChild(chip);
          userBtn.appendChild(nameSpan);
          userBtn.appendChild(caret);

          var dropdown = document.createElement('div');
          dropdown.className = 'auth-dropdown';
          dropdown.setAttribute('role', 'menu');
          dropdown.hidden = true;

          var ddHeader = document.createElement('div');
          ddHeader.className = 'auth-dropdown-header';
          var ddName = document.createElement('span');
          ddName.className = 'auth-dropdown-name';
          ddName.textContent = dispName;
          var ddEmail = document.createElement('span');
          ddEmail.className = 'auth-dropdown-email';
          ddEmail.textContent = currentUser.email || '';
          ddHeader.appendChild(ddName);
          ddHeader.appendChild(ddEmail);

          var ddProfileBtn = document.createElement('button');
          ddProfileBtn.type = 'button';
          ddProfileBtn.className = 'auth-dropdown-item';
          ddProfileBtn.setAttribute('role', 'menuitem');
          ddProfileBtn.textContent = 'Profil Akun Saya';
          ddProfileBtn.addEventListener('click', openProfileModal);

          var ddSignOutBtn = document.createElement('button');
          ddSignOutBtn.type = 'button';
          ddSignOutBtn.className = 'auth-dropdown-item is-danger';
          ddSignOutBtn.setAttribute('role', 'menuitem');
          ddSignOutBtn.textContent = 'Keluar (Sign Out)';
          ddSignOutBtn.addEventListener('click', handleSignOut);

          dropdown.appendChild(ddHeader);
          dropdown.appendChild(ddProfileBtn);
          dropdown.appendChild(ddSignOutBtn);

          userBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            dropdownOpen = !dropdownOpen;
            renderDropdownState();
          });

          navWrap.appendChild(userBtn);
          navWrap.appendChild(dropdown);
          activeDropdownEl = dropdown;
        }
      }

      if (mobileAuthSection) {
        mobileAuthSection.textContent = '';
        if (!currentUser) {
          var actionsGrid = document.createElement('div');
          actionsGrid.className = 'mobile-auth-actions';

          var mobIn = document.createElement('a');
          mobIn.href = buildAuthHref('login.html');
          mobIn.className = 'btn btn-secondary btn-sm';
          mobIn.textContent = 'Masuk';

          var mobUp = document.createElement('a');
          mobUp.href = buildAuthHref('daftar.html');
          mobUp.className = 'btn btn-primary btn-sm';
          mobUp.textContent = 'Daftar Akun';

          actionsGrid.appendChild(mobIn);
          actionsGrid.appendChild(mobUp);
          mobileAuthSection.appendChild(actionsGrid);
        } else {
          var userBox = document.createElement('div');
          userBox.className = 'mobile-auth-user-box';

          var metaBox = document.createElement('div');
          metaBox.className = 'mobile-auth-user-meta';
          var mobName = document.createElement('strong');
          mobName.textContent = getUserDisplayName(currentUser);
          var mobEmail = document.createElement('span');
          mobEmail.textContent = currentUser.email || '';
          metaBox.appendChild(mobName);
          metaBox.appendChild(mobEmail);

          var mobProfileBtn = document.createElement('button');
          mobProfileBtn.type = 'button';
          mobProfileBtn.className = 'btn btn-secondary btn-sm';
          mobProfileBtn.textContent = 'Profil';
          mobProfileBtn.addEventListener('click', openProfileModal);

          userBox.appendChild(metaBox);
          userBox.appendChild(mobProfileBtn);

          var mobSignOut = document.createElement('button');
          mobSignOut.type = 'button';
          mobSignOut.className = 'btn btn-secondary btn-sm';
          mobSignOut.style.color = '#b91c1c';
          mobSignOut.textContent = 'Keluar (Sign Out)';
          mobSignOut.addEventListener('click', handleSignOut);

          mobileAuthSection.appendChild(userBox);
          mobileAuthSection.appendChild(mobSignOut);
        }
      }
    }

    if (formProfile) {
      formProfile.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!sb || !currentUser) return;
        var nameInput = document.getElementById('rm-profile-name-input');
        var saveBtn = document.getElementById('rm-profile-save');
        var newName = String((nameInput && nameInput.value) || '').trim();
        if (newName.length < 2) {
          setProfileFeedback('danger', 'Nama lengkap minimal 2 karakter.');
          if (nameInput) nameInput.focus();
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Menyimpan...';
        }
        try {
          var res = await sb.auth.updateUser({ data: { full_name: newName } });
          if (res.error) {
            setProfileFeedback('danger', (res.error && res.error.message) || 'Gagal memperbarui profil.');
          } else if (res.data && res.data.user) {
            currentUser = res.data.user;
            renderAuthControls();
            var namePrev = document.getElementById('rm-profile-name-preview');
            var avatarEl = document.getElementById('rm-profile-avatar');
            if (namePrev) namePrev.textContent = getUserDisplayName(currentUser);
            if (avatarEl) avatarEl.textContent = getUserInitials(currentUser);
            window.dispatchEvent(new CustomEvent('ravenmille:authchange', { detail: { user: currentUser } }));
            setProfileFeedback('success', 'Nama profil berhasil diperbarui.');
          }
        } catch (err) {
          setProfileFeedback('danger', 'Gagal memperbarui profil. Silakan coba lagi.');
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Simpan Profil';
          }
        }
      });

      var profileSignOutBtn = document.getElementById('rm-profile-signout');
      if (profileSignOutBtn) {
        profileSignOutBtn.addEventListener('click', handleSignOut);
      }
    }

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-auth-open]');
      if (!trigger) return;
      e.preventDefault();
      var mode = trigger.getAttribute('data-auth-open') || 'signin';
      if (mode === 'signup') {
        window.location.href = buildAuthHref('daftar.html');
      } else if (mode === 'profile') {
        openProfileModal();
      } else {
        window.location.href = buildAuthHref('login.html');
      }
    });

    window.RavenmilleAuth = {
      openSignIn: function () { window.location.href = buildAuthHref('login.html'); },
      openSignUp: function () { window.location.href = buildAuthHref('daftar.html'); },
      openProfile: openProfileModal,
      signOut: handleSignOut,
      getUser: function () {
        return currentUser;
      }
    };

    renderAuthControls();

    if (sb && sb.auth) {
      sb.auth.getSession().then(function (res) {
        currentUser = (res && res.data && res.data.session && res.data.session.user) || null;
        renderAuthControls();
        window.dispatchEvent(new CustomEvent('ravenmille:authchange', { detail: { user: currentUser } }));
      }).catch(function () {});

      sb.auth.onAuthStateChange(function (event, session) {
        currentUser = (session && session.user) || null;
        renderAuthControls();
        window.dispatchEvent(new CustomEvent('ravenmille:authchange', { detail: { user: currentUser } }));
        if (event === 'PASSWORD_RECOVERY') {
          window.location.href = 'login.html?mode=recovery';
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var menuButton = document.getElementById('mobile-menu-toggle');
    var mobileDrawer = document.getElementById('mobile-nav-drawer');
    var mobileDrawerLinks = document.querySelector('#mobile-nav-drawer .mobile-drawer-links');

    if (mobileDrawerLinks && !mobileDrawerLinks.querySelector('a.nav-link')) {
      document.querySelectorAll('.nav-utama a.nav-link').forEach(function (srcLink) {
        mobileDrawerLinks.appendChild(srcLink.cloneNode(true));
      });
    }

    if (menuButton && mobileDrawer) {
      menuButton.addEventListener('click', function () {
        var expanded = menuButton.getAttribute('aria-expanded') === 'true';
        menuButton.setAttribute('aria-expanded', String(!expanded));
        mobileDrawer.classList.toggle('is-open', !expanded);
      });
    }

    var scrollTopBtn = document.querySelector('.footer-scroll-top');
    if (scrollTopBtn) {
      scrollTopBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    initAuthUI();
    initNumberInputPreviews();
    initInertiaScroll();
    initScrollProgressBar();
    initScrollReveal();
  });
})();
