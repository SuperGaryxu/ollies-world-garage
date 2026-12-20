(function (global) {
  'use strict';

  const CarAtlas = global.CarAtlas || {};
  const COUNTRIES = CarAtlas.COUNTRIES || [];
  const BRANDS = CarAtlas.BRANDS || [];
  const PLATES = CarAtlas.PLATES || {};
  const Spring = CarAtlas.Spring;

  const countryMap = {};
  COUNTRIES.forEach((c) => {
    countryMap[c.id] = c;
  });

  const brandMap = {};
  BRANDS.forEach((b) => {
    brandMap[b.id] = b;
  });

  const CONTINENTS = [
    { id: 'all', label: '全部国家' },
    { id: 'asia', label: '亚洲' },
    { id: 'europe', label: '欧洲' },
    { id: 'americas', label: '美洲' },
    { id: 'other', label: '大洋洲与非洲' }
  ];

  const INITIAL_COUNTRY_LIMIT = 15;
  const DIR_PAGE_SIZE = 60;
  const VISION_STORAGE_KEY = 'ollie_garage_vision_cfg_v1';
  const FONT_SCALE_STORAGE_KEY = 'ollie_garage_font_scale_v1';

  const state = {
    view: 'countries',
    selectedContinent: 'all',
    showAllCountries: false,
    selectedCountryId: countryMap.JP ? 'JP' : (COUNTRIES[0] ? COUNTRIES[0].id : ''),
    countryStatusFilter: 'all',
    countrySort: 'fame',
    dirStatusFilter: 'all',
    dirCountryFilter: 'all',
    dirSort: 'fame',
    dirVisibleCount: DIR_PAGE_SIZE,
    searchQuery: '',
    activeSheetBrandId: null,
    sheetEraFilter: 'all',
    plateInput: '粤BD12345',
    selectedPhotoDataUrl: null,
    visibleBrandIds: [],
    logoLbList: [],
    logoLbIndex: 0,
    logoZoomScale: 1,
    photoLbList: [],
    photoLbIndex: 0,
    fontScale: 'large',
    theme: 'light'
  };

  const livePhotoCache = {};

  // Crisp SF-Style Vector Icon Snippets
  const ICONS = {
    speaker: `<svg class="ui-icon" viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="3.5,7.5 7,7.5 11,4 11,16 7,12.5 3.5,12.5" fill="currentColor" stroke="none"/><path d="M14 7.2a4 4 0 0 1 0 5.6"/><path d="M16.4 5a7.2 7.2 0 0 1 0 10"/></svg>`,
    zoom: `<svg class="ui-icon" viewBox="0 0 18 18" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5"/><line x1="12" y1="12" x2="15.5" y2="15.5"/><line x1="8" y1="5.8" x2="8" y2="10.2"/><line x1="5.8" y1="8" x2="10.2" y2="8"/></svg>`,
    moon: `<svg class="ui-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 12.2A6.8 6.8 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z"/></svg>`,
    sun: `<svg class="ui-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.6"/><line x1="10" y1="2.2" x2="10" y2="4"/><line x1="10" y1="16" x2="10" y2="17.8"/><line x1="2.2" y1="10" x2="4" y2="10"/><line x1="16" y1="10" x2="17.8" y2="10"/><line x1="4.5" y1="4.5" x2="5.8" y2="5.8"/><line x1="14.2" y1="14.2" x2="15.5" y2="15.5"/><line x1="15.5" y1="4.5" x2="14.2" y2="5.8"/><line x1="5.8" y1="14.2" x2="4.5" y2="15.5"/></svg>`,
    flag: `<svg class="ui-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17V3.5"/><path d="M4 4h10.5l-1.8 3.5 1.8 3.5H4"/></svg>`,
    camera: `<svg class="ui-icon" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.5a2 2 0 0 1 2-2h1.6l1.1-1.7a1 1 0 0 1 .83-.45h3.94a1 1 0 0 1 .83.45l1.1 1.7h1.6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/><circle cx="10" cy="10.5" r="3.2"/></svg>`
  };

  // DOM References
  const appShell = document.getElementById('app-root');
  const topBar = document.getElementById('top-bar');
  const searchInput = document.getElementById('global-search');
  const searchClearBtn = document.getElementById('search-clear-btn');
  const searchSection = document.getElementById('search-results-section');
  const searchTitle = document.getElementById('search-title');
  const searchSubtitle = document.getElementById('search-subtitle');
  const searchResultsContent = document.getElementById('search-results-content');
  const exitSearchBtn = document.getElementById('exit-search-btn');

  const navSegment = document.getElementById('nav-segment');
  const navActiveThumb = document.getElementById('nav-active-thumb');
  const navButtons = Array.from(document.querySelectorAll('.nav-pill'));
  const fontScaleGroup = document.getElementById('font-scale-group');
  const viewSections = {
    countries: document.getElementById('view-countries'),
    directory: document.getElementById('view-directory'),
    plate: document.getElementById('view-plate')
  };

  const atlasStatsBadge = document.getElementById('atlas-stats-badge');
  const continentFilterBar = document.getElementById('continent-filter-bar');
  const toggleAllCountriesBtn = document.getElementById('toggle-all-countries-btn');
  const flagDock = document.getElementById('flag-dock');
  const countrySpotlight = document.getElementById('country-spotlight');
  const countryBrandsHeading = document.getElementById('country-brands-heading');
  const countryStatusFilterEl = document.getElementById('country-status-filter');
  const countrySortSelect = document.getElementById('country-sort-select');
  const countryBrandGrid = document.getElementById('country-brand-grid');

  const directoryCountBadge = document.getElementById('directory-count-badge');
  const dirStatusFilterEl = document.getElementById('dir-status-filter');
  const dirCountrySelect = document.getElementById('dir-country-select');
  const dirSortSelect = document.getElementById('dir-sort-select');
  const directoryBrandGrid = document.getElementById('directory-brand-grid');
  const dirLoadMoreWrap = document.getElementById('dir-load-more-wrap');
  const dirLoadMoreBtn = document.getElementById('dir-load-more-btn');

  const sheetBackdrop = document.getElementById('brand-sheet-backdrop');
  const brandSheet = document.getElementById('brand-sheet');
  const sheetDragHandle = document.getElementById('sheet-drag-handle');
  const sheetCloseBtn = document.getElementById('sheet-close-btn');
  const sheetScrollBody = document.getElementById('sheet-scroll-body');

  const logoLightbox = document.getElementById('logo-lightbox');
  const logoLbCard = document.getElementById('logo-lb-card');
  const logoLbCloseBtn = document.getElementById('logo-lb-close-btn');
  const logoLbCounter = document.getElementById('logo-lb-counter');
  const logoLbStage = document.getElementById('logo-lb-stage');
  const logoLbPrevBtn = document.getElementById('logo-lb-prev');
  const logoLbNextBtn = document.getElementById('logo-lb-next');
  const logoZoomControls = document.getElementById('logo-zoom-controls');
  const logoLbImgWrap = document.getElementById('logo-lb-img-wrap');
  const logoLbTitle = document.getElementById('logo-lb-title');

  const lightbox = document.getElementById('photo-lightbox');
  const lightboxFigure = document.getElementById('lightbox-figure');
  const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
  const photoLbPrevBtn = document.getElementById('photo-lb-prev');
  const photoLbNextBtn = document.getElementById('photo-lb-next');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');

  // Plate & Camera DOM
  const toggleVisionCfgBtn = document.getElementById('toggle-vision-cfg-btn');
  const visionConfigBox = document.getElementById('vision-config-box');
  const visionProviderEl = document.getElementById('vision-provider');
  const visionApiKeyEl = document.getElementById('vision-api-key');
  const openaiExtraRow = document.getElementById('openai-extra-row');
  const visionBaseUrlEl = document.getElementById('vision-base-url');
  const visionModelNameEl = document.getElementById('vision-model-name');
  const saveVisionCfgBtn = document.getElementById('save-vision-cfg-btn');
  const visionCfgStatus = document.getElementById('vision-cfg-status');

  const openCameraBtn = document.getElementById('open-camera-btn');
  const cameraLiveBox = document.getElementById('camera-live-box');
  const cameraVideo = document.getElementById('camera-video');
  const snapPhotoBtn = document.getElementById('snap-photo-btn');
  const closeCameraBtn = document.getElementById('close-camera-btn');
  const plateFileInput = document.getElementById('plate-file-input');
  const photoDropzone = document.getElementById('photo-dropzone');
  const photoEmptyHint = document.getElementById('photo-empty-hint');
  const platePreviewImg = document.getElementById('plate-preview-img');
  const recognizeBar = document.getElementById('recognize-bar');
  const runVisionBtn = document.getElementById('run-vision-btn');
  const clearPhotoBtn = document.getElementById('clear-photo-btn');
  const visionResultBox = document.getElementById('vision-result-box');

  const livePlateVisual = document.getElementById('live-plate-visual');
  const livePlateText = document.getElementById('live-plate-text');
  const plateTextInput = document.getElementById('plate-text-input');
  const plateClearBtn = document.getElementById('plate-clear-btn');
  const plateDecodeResult = document.getElementById('plate-decode-result');
  const provinceChipGrid = document.getElementById('province-chip-grid');
  const cityLetterGrid = document.getElementById('city-letter-grid');
  const intlPlatesGrid = document.getElementById('intl-plates-grid');

  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== APPLE FLUID SPRINGS: NAV THUMB, SCROLL CHROME, LIGHTBOXES ==================== */
  const navXSpring = Spring.createSpring({
    damping: 1.0,
    response: 0.30,
    onUpdate: function (x) {
      navActiveThumb.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    }
  });
  const navWSpring = Spring.createSpring({
    damping: 1.0,
    response: 0.30,
    onUpdate: function (w) {
      navActiveThumb.style.width = `${Math.max(0, w).toFixed(2)}px`;
    }
  });

  function positionNavThumb(immediate) {
    const activeBtn = navSegment.querySelector('.nav-pill.is-active');
    if (!activeBtn) return;
    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    if (immediate) {
      navXSpring.setImmediate(x);
      navWSpring.setImmediate(w);
    } else {
      navXSpring.animateTo(x, { damping: 1.0, response: 0.30 });
      navWSpring.animateTo(w, { damping: 1.0, response: 0.30 });
    }
  }

  function updateScrollEdgeChrome() {
    topBar.classList.toggle('is-scrolled', global.scrollY > 8);
  }
  global.addEventListener('scroll', updateScrollEdgeChrome, { passive: true });
  global.addEventListener('resize', () => positionNavThumb(true));

  /* ==================== DYNAMIC TYPE EYE-PROTECTION SCALE ==================== */
  function applyFontScale(scale) {
    const allowed = ['standard', 'large', 'xlarge'];
    const target = allowed.includes(scale) ? scale : 'large';
    state.fontScale = target;
    document.documentElement.setAttribute('data-font-scale', target);
    fontScaleGroup.querySelectorAll('.font-scale-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.fontScale === target);
    });
    try {
      global.localStorage.setItem(FONT_SCALE_STORAGE_KEY, target);
    } catch (_) {}
    requestAnimationFrame(() => positionNavThumb(true));
  }

  function loadFontScale() {
    try {
      const saved = global.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
      if (saved) applyFontScale(saved);
      else applyFontScale('large');
    } catch (_) {
      applyFontScale('large');
    }
  }

  /* ==================== ZERO-LATENCY DUAL-ENGINE BILINGUAL AUDIO ==================== */
  let cachedVoices = [];
  let activeSpeakBtn = null;
  let currentUtterance = null;
  let speakSessionId = 0;
  const isWeChat = /MicroMessenger/i.test((global.navigator && global.navigator.userAgent) || '');
  let preferNetworkTTS = isWeChat || !('speechSynthesis' in global);

  const ttsAudio = new global.Audio();
  ttsAudio.preload = 'auto';
  ttsAudio.setAttribute('playsinline', '');
  ttsAudio.setAttribute('webkit-playsinline', '');

  function loadVoices() {
    if (!('speechSynthesis' in global)) return;
    cachedVoices = global.speechSynthesis.getVoices() || [];
  }

  if ('speechSynthesis' in global) {
    loadVoices();
    if (typeof global.speechSynthesis.addEventListener === 'function') {
      global.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    }
  }

  function cleanSpeechText(text, lang) {
    const raw = String(text || '').trim();
    if (lang === 'zh') {
      const m = raw.match(/\(([^)]+)\)/);
      if (m && /[\u4e00-\u9fff]/.test(m[1]) && !/[\u4e00-\u9fff]/.test(raw.replace(m[0], ''))) {
        return m[1].trim();
      }
      return raw.replace(/\s*\([^)]*\)/g, '').trim() || raw;
    }
    const mEn = raw.match(/\(([^)]+)\)/);
    if (mEn && /[a-zA-Z]/.test(mEn[1]) && !/[a-zA-Z]/.test(raw.replace(mEn[0], ''))) {
      return mEn[1].trim();
    }
    return raw.replace(/\s*\([^)]*\)/g, '').trim() || raw;
  }

  function pickVoice(langCode) {
    if (!cachedVoices.length) loadVoices();
    const prefix = langCode === 'zh' ? 'zh' : 'en';
    const preferred = langCode === 'zh' ? ['zh-CN', 'zh_CN', 'zh-Hans'] : ['en-US', 'en_US', 'en-GB', 'en_GB'];
    // Always prefer local OS voices (zero network latency!)
    for (const tag of preferred) {
      const hit = cachedVoices.find((v) => v.localService && v.lang && v.lang.startsWith(tag));
      if (hit) return hit;
    }
    const anyLocal = cachedVoices.find((v) => v.localService && v.lang && v.lang.toLowerCase().startsWith(prefix));
    if (anyLocal) return anyLocal;
    for (const tag of preferred) {
      const hit = cachedVoices.find((v) => v.lang && v.lang.startsWith(tag));
      if (hit) return hit;
    }
    return cachedVoices.find((v) => v.lang && v.lang.toLowerCase().startsWith(prefix)) || null;
  }

  function clearSpeakBtnState(sid, triggerBtn) {
    if (sid !== speakSessionId) return;
    if (triggerBtn) triggerBtn.classList.remove('is-speaking');
    if (activeSpeakBtn === triggerBtn) activeSpeakBtn = null;
  }

  function buildAudioCandidates(text, lang) {
    const q = encodeURIComponent(text);
    if (lang === 'zh') {
      return [`https://fanyi.baidu.com/gettts?lan=zh&text=${q}&spd=4&source=web`];
    }
    return [
      `https://dict.youdao.com/dictvoice?audio=${q}&type=2`,
      `https://fanyi.baidu.com/gettts?lan=en&text=${q}&spd=4&source=web`
    ];
  }

  function playNetworkTTS(text, lang, sid, triggerBtn) {
    if (sid !== speakSessionId) return;
    const candidates = buildAudioCandidates(text, lang);
    let idx = 0;

    function tryCandidate() {
      if (sid !== speakSessionId) return;
      if (idx >= candidates.length) {
        clearSpeakBtnState(sid, triggerBtn);
        return;
      }
      const url = candidates[idx++];
      ttsAudio.onended = function () {
        clearSpeakBtnState(sid, triggerBtn);
      };
      ttsAudio.onerror = function () {
        tryCandidate();
      };
      try {
        ttsAudio.pause();
        ttsAudio.src = url;
        ttsAudio.load();
        const p = ttsAudio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {
            tryCandidate();
          });
        }
      } catch (_) {
        tryCandidate();
      }
    }

    tryCandidate();
  }

  function speakWithNativeFirst(text, lang, sid, triggerBtn) {
    const synth = global.speechSynthesis;
    let started = false;
    let watchdog = null;

    const triggerFallback = function () {
      if (sid !== speakSessionId || started) return;
      preferNetworkTTS = true;
      try {
        synth.cancel();
      } catch (_) {}
      playNetworkTTS(text, lang, sid, triggerBtn);
    };

    const runUtterance = function () {
      if (sid !== speakSessionId) return;
      if (synth.paused) synth.resume();
      const voice = pickVoice(lang);
      // Only use native speechSynthesis when a true local OS voice is available;
      // remote cloud voices (localService === false) stall in China / high-latency networks.
      if (!voice || voice.localService === false) {
        playNetworkTTS(text, lang, sid, triggerBtn);
        return;
      }

      currentUtterance = new global.SpeechSynthesisUtterance(text);
      currentUtterance.lang = lang === 'zh' ? 'zh-CN' : 'en-US';
      currentUtterance.rate = lang === 'zh' ? 0.95 : 0.92;
      currentUtterance.volume = 1.0;
      currentUtterance.voice = voice;

      currentUtterance.onstart = function () {
        started = true;
        if (watchdog) {
          global.clearTimeout(watchdog);
          watchdog = null;
        }
      };
      currentUtterance.onend = function () {
        if (watchdog) {
          global.clearTimeout(watchdog);
          watchdog = null;
        }
        if (!started) triggerFallback();
        else clearSpeakBtnState(sid, triggerBtn);
      };
      currentUtterance.onerror = function () {
        if (watchdog) {
          global.clearTimeout(watchdog);
          watchdog = null;
        }
        if (!started) triggerFallback();
        else clearSpeakBtnState(sid, triggerBtn);
      };

      watchdog = global.setTimeout(triggerFallback, 350);
      synth.speak(currentUtterance);
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      global.setTimeout(runUtterance, 30);
    } else {
      runUtterance();
    }
  }

  function speakText(rawText, lang, triggerBtn) {
    const text = cleanSpeechText(rawText, lang);
    if (!text) return;

    const sid = ++speakSessionId;
    if (activeSpeakBtn) {
      activeSpeakBtn.classList.remove('is-speaking');
      activeSpeakBtn = null;
    }
    if (triggerBtn) {
      activeSpeakBtn = triggerBtn;
      triggerBtn.classList.add('is-speaking');
    }

    try {
      ttsAudio.pause();
    } catch (_) {}

    if (preferNetworkTTS) {
      playNetworkTTS(text, lang, sid, triggerBtn);
    } else {
      speakWithNativeFirst(text, lang, sid, triggerBtn);
    }
  }

  function speakButtonHTML(text, lang, labelText) {
    const aria = lang === 'zh' ? `播放中文读音 ${text}` : `播放英文读音 ${text}`;
    return `<button type="button" class="speak-btn" data-speak-text="${esc(text)}" data-speak-lang="${lang}" aria-label="${esc(aria)}" title="${esc(aria)}">${ICONS.speaker}<span>${esc(labelText)}</span></button>`;
  }

  /* ==================== INSTANT LOGO ZOOM + NEIGHBOR PREFETCHING ==================== */
  const prefetchedUrls = new Set();
  function prefetchImageUrl(url) {
    if (!url || prefetchedUrls.has(url)) return;
    prefetchedUrls.add(url);
    const im = new global.Image();
    im.referrerPolicy = 'no-referrer';
    im.src = url;
  }

  function prefetchLogoNeighbors(centerIdx) {
    const list = state.logoLbList;
    const total = list.length;
    if (total <= 1) return;
    [1, -1, 2].forEach((offset) => {
      const idx = (centerIdx + offset + total) % total;
      const b = brandMap[list[idx]];
      if (!b) return;
      if (b.logoThumb) prefetchImageUrl(b.logoThumb);
      if (b.logoLarge) prefetchImageUrl(b.logoLarge);
    });
  }

  function logoImgHTML(brand, mode) {
    const large = brand.logoLarge || brand.logoThumb;
    const thumb = brand.logoThumb || brand.logoLarge;
    const src = mode === 'sheet' ? (large || thumb) : (thumb || large);

    if (!src) {
      return `<span class="logo-monogram-fallback">${esc(brand.nameEn)}</span>`;
    }
    const fallbacks = [large, thumb].filter((u) => u && u !== src);
    return `
      <img
        src="${esc(src)}"
        alt="${esc(brand.nameZh)} ${esc(brand.nameEn)} 官方车标"
        loading="${mode === 'zoom' ? 'eager' : 'lazy'}"
        referrerpolicy="no-referrer"
        data-fallbacks="${esc(fallbacks.join('|'))}"
        data-monogram="${esc(brand.nameEn)}"
        onerror="window.CarAtlas._handleLogoErr(this)"
      />
    `;
  }

  CarAtlas._handleLogoErr = function (img) {
    const list = (img.dataset.fallbacks || '').split('|').filter(Boolean);
    if (list.length > 0) {
      const next = list.shift();
      img.dataset.fallbacks = list.join('|');
      img.src = next;
      return;
    }
    const span = document.createElement('span');
    span.className = 'logo-monogram-fallback';
    span.textContent = img.dataset.monogram || '';
    img.replaceWith(span);
  };

  function renderCurrentLogoLightbox() {
    const targetIdx = state.logoLbIndex;
    const brandId = state.logoLbList[targetIdx];
    const brand = brandMap[brandId];
    if (!brand) return;
    const total = state.logoLbList.length;
    logoLbCounter.textContent = `${targetIdx + 1} / ${total}`;
    logoLbPrevBtn.hidden = total <= 1;
    logoLbNextBtn.hidden = total <= 1;

    // Show cached thumb immediately (0ms), then upgrade seamlessly to optimized HD logoLarge
    const thumb = brand.logoThumb || brand.logoLarge;
    const hd = brand.logoLarge || brand.logoThumb;
    if (!thumb) {
      logoLbImgWrap.innerHTML = `<span class="logo-monogram-fallback">${esc(brand.nameEn)}</span>`;
    } else {
      logoLbImgWrap.innerHTML = `<img id="logo-lb-main-img" src="${esc(thumb)}" alt="${esc(brand.nameZh)} ${esc(brand.nameEn)} 官方车标" loading="eager" referrerpolicy="no-referrer" data-fallbacks="${esc(hd && hd !== thumb ? hd : '')}" data-monogram="${esc(brand.nameEn)}" onerror="window.CarAtlas._handleLogoErr(this)" />`;
      if (hd && hd !== thumb) {
        const pre = new global.Image();
        pre.referrerPolicy = 'no-referrer';
        pre.onload = function () {
          const imgEl = document.getElementById('logo-lb-main-img');
          if (imgEl && !logoLightbox.hidden && state.logoLbIndex === targetIdx) {
            imgEl.src = hd;
          }
        };
        pre.src = hd;
      }
    }

    setLogoZoom(1);
    logoLbTitle.innerHTML = `
      <span class="name-audio-row">
        <strong style="font-size:1.2rem;">${esc(brand.nameZh)}</strong>
        ${speakButtonHTML(brand.nameZh, 'zh', '中文')}
      </span>
      <span class="name-audio-row">
        <span style="font-size:1rem;color:var(--text-secondary);font-weight:600;">${esc(brand.nameEn)}</span>
        ${speakButtonHTML(brand.nameEn, 'en', 'EN')}
      </span>
    `;

    prefetchLogoNeighbors(targetIdx);
  }

  function openLogoLightbox(brandId) {
    const brand = brandMap[brandId];
    if (!brand) return;
    const pool = state.visibleBrandIds.includes(brandId)
      ? state.visibleBrandIds.slice()
      : BRANDS.map((b) => b.id);
    state.logoLbList = pool;
    state.logoLbIndex = Math.max(0, pool.indexOf(brandId));

    renderCurrentLogoLightbox();
    logoLightbox.hidden = false;
    logoLightbox.classList.add('is-open');
    try {
      logoLightbox.focus({ preventScroll: true });
    } catch (_) {}
  }

  function stepLogoLightbox(delta) {
    if (!state.logoLbList.length) return;
    const n = state.logoLbList.length;
    state.logoLbIndex = (state.logoLbIndex + delta + n) % n;
    renderCurrentLogoLightbox();
  }

  function setLogoZoom(scale) {
    state.logoZoomScale = scale;
    logoLbImgWrap.style.transform = `scale(${scale})`;
    logoZoomControls.querySelectorAll('.filter-chip').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.zoom) === scale);
    });
  }

  function closeLogoLightbox() {
    if (logoLightbox.hidden) return;
    logoLightbox.classList.remove('is-open');
    logoLightbox.hidden = true;
    logoLbImgWrap.innerHTML = '';
  }

  /* ==================== SORTING & COUNTRY RENDERING ==================== */
  function sortBrands(list, mode) {
    const copy = list.slice();
    if (mode === 'founded') {
      copy.sort((a, b) => (a.founded || 9999) - (b.founded || 9999));
    } else if (mode === 'name') {
      copy.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
    } else {
      copy.sort((a, b) => (b.sitelinks || 0) - (a.sitelinks || 0));
    }
    return copy;
  }

  function renderStatsBadge() {
    atlasStatsBadge.textContent = `${COUNTRIES.length} 国 · ${BRANDS.length} 品牌`;
  }

  function renderContinentBar() {
    continentFilterBar.innerHTML = CONTINENTS.map((cont) => {
      const count =
        cont.id === 'all'
          ? COUNTRIES.length
          : COUNTRIES.filter((c) => c.continent === cont.id).length;
      const active = state.selectedContinent === cont.id;
      return `
        <button
          type="button"
          class="filter-chip ${active ? 'is-active' : ''}"
          data-continent="${cont.id}"
        >${esc(cont.label)} (${count})</button>
      `;
    }).join('');
  }

  function renderFlagDock() {
    const filtered =
      state.selectedContinent === 'all'
        ? COUNTRIES
        : COUNTRIES.filter((c) => c.continent === state.selectedContinent);

    let displayList = filtered;
    if (state.selectedContinent === 'all' && !state.showAllCountries && filtered.length > INITIAL_COUNTRY_LIMIT) {
      displayList = filtered.slice(0, INITIAL_COUNTRY_LIMIT);
      if (!displayList.some((c) => c.id === state.selectedCountryId)) {
        const selected = countryMap[state.selectedCountryId];
        if (selected) displayList = [...displayList.slice(0, INITIAL_COUNTRY_LIMIT - 1), selected];
      }
      toggleAllCountriesBtn.hidden = false;
      toggleAllCountriesBtn.textContent = `展开全部 ${filtered.length} 个国家 ↓`;
    } else if (state.selectedContinent === 'all' && filtered.length > INITIAL_COUNTRY_LIMIT) {
      toggleAllCountriesBtn.hidden = false;
      toggleAllCountriesBtn.textContent = '收起部分国家 ↑';
    } else {
      toggleAllCountriesBtn.hidden = true;
    }

    flagDock.innerHTML = displayList
      .map((c) => {
        const active = c.id === state.selectedCountryId;
        return `
          <button
            type="button"
            class="flag-card-btn ${active ? 'is-active' : ''}"
            role="tab"
            aria-selected="${active ? 'true' : 'false'}"
            data-country-id="${c.id}"
          >
            <span class="flag-thumb">
              <img src="${esc(c.flagUrl)}" alt="${esc(c.nameZh)}国旗" loading="lazy" referrerpolicy="no-referrer" />
            </span>
            <span class="flag-card-meta">
              <strong>${esc(c.nameZh)}</strong>
              <span>${esc(c.nameEn)} · ${c.brandCount} 品牌</span>
            </span>
          </button>
        `;
      })
      .join('');
  }

  function renderCountrySpotlight() {
    const c = countryMap[state.selectedCountryId];
    if (!c) return;

    countrySpotlight.innerHTML = `
      <div class="spotlight-flag-frame">
        <img src="${esc(c.flagUrl)}" alt="${esc(c.nameZh)}国旗" referrerpolicy="no-referrer" />
      </div>
      <div>
        <div class="spotlight-header">
          <h2>${esc(c.nameZh)} · ${esc(c.nameEn)}</h2>
        </div>
        <div class="spotlight-facts" style="margin-top:0.65rem;">
          <div class="fact-pill">
            <strong>${ICONS.flag} 国旗小知识</strong>
            <span>${esc(c.flagFact || '')}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderBrandCardHTML(brand, showCountry) {
    const c = countryMap[brand.countryId] || {};
    const statusLabel = brand.defunct ? '已停产 · 历史' : '在产';
    const yearText = brand.founded
      ? (brand.dissolved ? `${brand.founded}–${brand.dissolved}` : `始于 ${brand.founded}`)
      : '年份待考';
    const modelCount = brand.models ? brand.models.length : 0;

    return `
      <article class="brand-card" data-brand-id="${esc(brand.id)}" onclick="" tabindex="0" role="button" aria-label="查看 ${esc(brand.nameZh)} ${esc(brand.nameEn)} 真实车型">
        <div class="brand-card-top">
          <button
            type="button"
            class="logo-zoom-trigger"
            data-zoom-logo="${esc(brand.id)}"
            aria-label="放大查看 ${esc(brand.nameZh)} 高清车标（方便画画参考）"
            title="点击放大车标，方便爸爸画给小葫芦看"
          >
            ${logoImgHTML(brand, 'card')}
            <span class="logo-zoom-pill" aria-hidden="true">${ICONS.zoom}</span>
          </button>
          <div class="brand-badges-col">
            <span class="status-badge ${brand.defunct ? 'defunct' : 'active'}">${statusLabel}</span>
            ${brand.eraNote ? `<span class="era-note-badge">${esc(brand.eraNote)}</span>` : ''}
          </div>
        </div>

        <div class="name-audio-row">
          <h3 class="brand-card-title">${esc(brand.nameZh)}</h3>
          ${speakButtonHTML(brand.nameZh, 'zh', '中')}
        </div>
        <div class="name-audio-row" style="margin-top:0.35rem;">
          <span class="brand-card-en">${esc(brand.nameEn)}</span>
          ${speakButtonHTML(brand.nameEn, 'en', 'EN')}
        </div>

        <div class="brand-card-footer">
          <span class="brand-footer-origin">
            ${showCountry ? `<span class="mini-flag"><img src="${esc(c.flagUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer"/></span><span>${esc(c.nameZh)} ·</span>` : ''}
            <span>${esc(yearText)}</span>
          </span>
          <button type="button" class="photo-count-btn" data-brand-id="${esc(brand.id)}">
            ${modelCount > 0 ? `${modelCount} 款实拍 →` : '查看车型 →'}
          </button>
        </div>
      </article>
    `;
  }

  function renderCountryBrands() {
    const c = countryMap[state.selectedCountryId];
    if (!c) return;

    const allCountryBrands = BRANDS.filter((b) => b.countryId === c.id);
    const activeCount = allCountryBrands.filter((b) => !b.defunct).length;
    const defunctCount = allCountryBrands.filter((b) => b.defunct).length;

    const buttons = countryStatusFilterEl.querySelectorAll('.filter-chip');
    buttons.forEach((btn) => {
      const st = btn.dataset.status;
      btn.classList.toggle('is-active', st === state.countryStatusFilter);
      if (st === 'all') btn.textContent = `全部品牌 (${allCountryBrands.length})`;
      if (st === 'active') btn.textContent = `在产现役 (${activeCount})`;
      if (st === 'defunct') btn.textContent = `已停产 · 历史 (${defunctCount})`;
    });

    let list = allCountryBrands;
    if (state.countryStatusFilter === 'active') list = list.filter((b) => !b.defunct);
    if (state.countryStatusFilter === 'defunct') list = list.filter((b) => b.defunct);
    list = sortBrands(list, state.countrySort);
    state.visibleBrandIds = list.map((b) => b.id);

    countryBrandsHeading.textContent = `${c.nameZh}汽车品牌 (${list.length})`;
    countryBrandGrid.innerHTML =
      list.length > 0
        ? list.map((b) => renderBrandCardHTML(b, false)).join('')
        : `<div class="sheet-empty-state" style="grid-column:1/-1;">当前筛选条件下暂无品牌，试试切换上方“全部品牌”。</div>`;
  }

  /* ==================== GLOBAL ALL-BRANDS DIRECTORY ==================== */
  function populateDirectoryCountryOptions() {
    dirCountrySelect.innerHTML =
      `<option value="all">全部国家 (${COUNTRIES.length} 国 · ${BRANDS.length} 品牌)</option>` +
      COUNTRIES.map(
        (c) => `<option value="${esc(c.id)}">${esc(c.nameZh)} ${esc(c.nameEn)} (${c.brandCount})</option>`
      ).join('');
  }

  function renderDirectory() {
    let list = BRANDS;
    if (state.dirStatusFilter === 'active') list = list.filter((b) => !b.defunct);
    if (state.dirStatusFilter === 'defunct') list = list.filter((b) => b.defunct);
    if (state.dirCountryFilter !== 'all') {
      list = list.filter((b) => b.countryId === state.dirCountryFilter);
    }
    list = sortBrands(list, state.dirSort);

    directoryCountBadge.textContent = `当前筛选：${list.length} 个品牌`;

    const slice = list.slice(0, state.dirVisibleCount);
    state.visibleBrandIds = slice.map((b) => b.id);
    directoryBrandGrid.innerHTML = slice.map((b) => renderBrandCardHTML(b, true)).join('');

    if (slice.length < list.length) {
      dirLoadMoreWrap.hidden = false;
      dirLoadMoreBtn.textContent = `加载更多品牌（已显示 ${slice.length} / ${list.length}）`;
    } else {
      dirLoadMoreWrap.hidden = true;
    }
  }

  /* ==================== INSTANT GLOBAL SEARCH ==================== */
  function renderSearchResults() {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) {
      searchSection.hidden = true;
      searchClearBtn.hidden = true;
      Object.keys(viewSections).forEach((k) => {
        viewSections[k].hidden = k !== state.view;
      });
      return;
    }

    searchClearBtn.hidden = false;
    Object.keys(viewSections).forEach((k) => {
      viewSections[k].hidden = true;
    });
    searchSection.hidden = false;
    if (global.scrollY > 40) {
      global.scrollTo({ top: 0 });
    }

    const matchedCountries = COUNTRIES.filter(
      (c) => c.nameZh.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q)
    );

    const matchedBrands = BRANDS.filter(
      (b) =>
        b.nameZh.toLowerCase().includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        (b.summary && b.summary.toLowerCase().includes(q)) ||
        (b.eraNote && b.eraNote.toLowerCase().includes(q))
    );

    const matchedModels = [];
    BRANDS.forEach((b) => {
      (b.models || []).forEach((m) => {
        if (m.nameZh.toLowerCase().includes(q) || m.nameEn.toLowerCase().includes(q)) {
          matchedModels.push({ brand: b, model: m });
        }
      });
    });

    searchTitle.textContent = `“${state.searchQuery.trim()}” 的搜索结果`;
    searchSubtitle.textContent = `找到 ${matchedCountries.length} 个国家、${matchedBrands.length} 个品牌、${matchedModels.length} 款车型实拍`;

    if (matchedCountries.length + matchedBrands.length + matchedModels.length === 0) {
      searchResultsContent.innerHTML = `
        <div class="sheet-empty-state">
          没有找到相关国家、品牌或车型。试试搜索“萨博”、“庞蒂亚克”、“AE86”、“红旗”或“塔特拉”。
        </div>
      `;
      return;
    }

    let html = '';
    if (matchedCountries.length > 0) {
      html += `
        <div>
          <h3 class="search-group-title">匹配国家 (${matchedCountries.length})</h3>
          <div class="flag-dock">
            ${matchedCountries
              .map(
                (c) => `
              <button type="button" class="flag-card-btn" data-jump-country="${esc(c.id)}">
                <span class="flag-thumb"><img src="${esc(c.flagUrl)}" alt="${esc(c.nameZh)}国旗" referrerpolicy="no-referrer"/></span>
                <span class="flag-card-meta">
                  <strong>${esc(c.nameZh)}</strong>
                  <span>${esc(c.nameEn)} · ${c.brandCount} 品牌</span>
                </span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (matchedBrands.length > 0) {
      const topBrands = matchedBrands.slice(0, 40);
      state.visibleBrandIds = topBrands.map((b) => b.id);
      html += `
        <div>
          <h3 class="search-group-title">匹配品牌 (${matchedBrands.length})</h3>
          <div class="brand-grid">
            ${topBrands.map((b) => renderBrandCardHTML(b, true)).join('')}
          </div>
        </div>
      `;
    } else {
      state.visibleBrandIds = [];
    }

    if (matchedModels.length > 0) {
      html += `
        <div>
          <h3 class="search-group-title">匹配实拍车型 (${matchedModels.length})</h3>
          <div class="models-grid">
            ${matchedModels
              .slice(0, 16)
              .map(({ brand, model }) => renderModelCardHTML(brand, model, true))
              .join('')}
          </div>
        </div>
      `;
    }

    searchResultsContent.innerHTML = html;
  }

  /* ==================== BRAND SHOWCASE SPRING SHEET & REAL CAR PHOTOS ==================== */
  function renderModelCardHTML(brand, model, showBrandInSubtitle) {
    const c = countryMap[brand.countryId] || {};
    const eraText = model.era === 'classic' ? '经典老车' : '现代新车';
    const yearLabel = model.year ? `${model.year} · ${eraText}` : eraText;
    const fullUrl = model.photoFull || model.photoThumb;
    const caption = `${brand.nameZh} (${brand.nameEn}) — ${model.nameZh}${model.year ? ' (' + model.year + ')' : ''}`;

    return `
      <article class="model-card">
        <button
          type="button"
          class="model-photo-btn"
          data-lightbox-src="${esc(fullUrl)}"
          data-lightbox-thumb="${esc(model.photoThumb)}"
          data-lightbox-caption="${esc(caption)}"
          aria-label="放大查看 ${esc(model.nameZh)} 实拍照片"
        >
          <img
            src="${esc(model.photoThumb)}"
            alt="${esc(model.nameZh)} 真实照片"
            loading="lazy"
            referrerpolicy="no-referrer"
          />
          <span class="model-era-pill ${model.era}">${esc(yearLabel)}</span>
          <span class="model-zoom-hint">${ICONS.zoom}<span>放大看图</span></span>
        </button>
        <div class="model-info">
          <div class="name-audio-row">
            <span class="model-title-zh">${esc(model.nameZh)}</span>
            ${speakButtonHTML(model.nameZh, 'zh', '中')}
          </div>
          <div class="name-audio-row" style="margin-top:0.25rem;">
            <span class="model-title-en">${showBrandInSubtitle ? `${esc(brand.nameZh)} (${esc(c.nameZh)}) · ` : ''}${esc(model.nameEn)}</span>
            ${speakButtonHTML(model.nameEn, 'en', 'EN')}
          </div>
        </div>
      </article>
    `;
  }

  async function enrichBrandPhotosFromCommons(brand) {
    if (livePhotoCache[brand.id]) return livePhotoCache[brand.id];

    const nonPhotoWords = ['logo', 'emblem', 'badge', 'flag', 'map', 'diagram', 'building', 'factory', 'interior', 'engine', 'sign'];
    const queryStr = `${brand.enTitle || brand.nameEn} car automobile`;
    const apiUrl =
      'https://commons.wikimedia.org/w/api.php?action=query&generator=search' +
      `&gsrsearch=${encodeURIComponent(queryStr)}` +
      '&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url&iiurlwidth=500&format=json&origin=*';

    try {
      const resp = await fetch(apiUrl);
      if (!resp.ok) return [];
      const data = await resp.json();
      const pages = Object.values((data.query && data.query.pages) || {});
      const photos = [];
      pages.forEach((p) => {
        const title = p.title || '';
        const low = title.toLowerCase();
        if (!/\.(jpg|jpeg|webp)$/i.test(low)) return;
        if (nonPhotoWords.some((w) => low.includes(w))) return;
        const ii = (p.imageinfo && p.imageinfo[0]) || {};
        if (!ii.thumburl) return;
        const cleanName = title
          .replace(/^File:/i, '')
          .replace(/\.(jpg|jpeg|webp)$/i, '')
          .replace(/_/g, ' ')
          .slice(0, 60);
        photos.push({
          nameZh: cleanName,
          nameEn: cleanName,
          year: null,
          era: brand.defunct ? 'classic' : 'modern',
          photoThumb: ii.thumburl,
          photoFull: ii.url || ii.thumburl
        });
      });
      livePhotoCache[brand.id] = photos.slice(0, 6);
      return livePhotoCache[brand.id];
    } catch (_) {
      livePhotoCache[brand.id] = [];
      return [];
    }
  }

  function renderBrandSheetContent(extraPhotos, isLoadingExtra) {
    const brand = brandMap[state.activeSheetBrandId];
    if (!brand) return;
    const country = countryMap[brand.countryId] || {};

    const baseModels = brand.models || [];
    const seenThumbs = new Set(baseModels.map((m) => m.photoThumb));
    const mergedModels = baseModels.concat(
      (extraPhotos || []).filter((p) => !seenThumbs.has(p.photoThumb))
    );

    const classicCount = mergedModels.filter((m) => m.era === 'classic').length;
    const modernCount = mergedModels.filter((m) => m.era === 'modern').length;

    const filteredModels = mergedModels.filter((m) =>
      state.sheetEraFilter === 'all' ? true : m.era === state.sheetEraFilter
    );

    const yearText = brand.founded
      ? (brand.dissolved ? `${brand.founded} – ${brand.dissolved}` : `始于 ${brand.founded} 年`)
      : '创立年份待考';
    const wikiUrl = brand.enTitle
      ? `https://en.wikipedia.org/wiki/${encodeURIComponent(brand.enTitle.replace(/ /g, '_'))}`
      : null;

    sheetScrollBody.innerHTML = `
      <div class="sheet-brand-hero">
        <button
          type="button"
          class="logo-zoom-trigger sheet-logo-plaque"
          data-zoom-logo="${esc(brand.id)}"
          aria-label="放大查看 ${esc(brand.nameZh)} 高清车标（方便画画参考）"
          title="点击放大车标，方便爸爸照着画"
        >
          ${logoImgHTML(brand, 'sheet')}
          <span class="logo-zoom-pill" aria-hidden="true">${ICONS.zoom}</span>
        </button>
        <div>
          <div class="sheet-top-chips">
            <button type="button" class="sheet-country-btn" data-jump-country="${esc(country.id)}">
              <span class="mini-flag"><img src="${esc(country.flagUrl)}" alt="" referrerpolicy="no-referrer"/></span>
              <span>来自 ${esc(country.nameZh)} (${esc(country.nameEn)})</span>
            </button>
            <span class="status-badge ${brand.defunct ? 'defunct' : 'active'}">
              ${brand.defunct ? '已停产 · 历史品牌' : '在产现役'} · ${esc(yearText)}
            </span>
            ${brand.eraNote ? `<span class="era-note-badge">${esc(brand.eraNote)}</span>` : ''}
          </div>
          <div class="sheet-bilingual-row">
            <span class="name-audio-row">
              <h2 id="sheet-brand-title" class="sheet-brand-title">${esc(brand.nameZh)}</h2>
              ${speakButtonHTML(brand.nameZh, 'zh', '中文发音')}
            </span>
            <span class="name-audio-row">
              <span style="font-size:1.12rem;font-weight:700;color:var(--text-secondary);">${esc(brand.nameEn)}</span>
              ${speakButtonHTML(brand.nameEn, 'en', 'English')}
            </span>
          </div>
          <p class="sheet-brand-sub">${esc(brand.summary)}</p>
          ${wikiUrl ? `<a class="wiki-ext-link" href="${esc(wikiUrl)}" target="_blank" rel="noopener noreferrer">查看维基百科原条目 ↗</a>` : ''}
        </div>
      </div>

      <div class="models-header-row">
        <h3 class="section-heading">实拍车型图鉴 (${mergedModels.length})</h3>
        <div class="filter-group" role="group" aria-label="按经典老车与现代新车筛选">
          <button type="button" class="filter-chip ${state.sheetEraFilter === 'all' ? 'is-active' : ''}" data-sheet-era="all">全部 (${mergedModels.length})</button>
          ${classicCount > 0 ? `<button type="button" class="filter-chip ${state.sheetEraFilter === 'classic' ? 'is-active' : ''}" data-sheet-era="classic">经典老车 (${classicCount})</button>` : ''}
          ${modernCount > 0 ? `<button type="button" class="filter-chip ${state.sheetEraFilter === 'modern' ? 'is-active' : ''}" data-sheet-era="modern">现代新车 (${modernCount})</button>` : ''}
        </div>
      </div>

      ${
        filteredModels.length > 0
          ? `<div class="models-grid">${filteredModels.map((m) => renderModelCardHTML(brand, m, false)).join('')}</div>`
          : isLoadingExtra
          ? `<div class="sheet-empty-state">正在从维基共享资源检索 ${esc(brand.nameZh)} 的实拍汽车照片…</div>`
          : `<div class="sheet-empty-state">暂未检索到该小众/早期品牌的公开汽车实拍图，可点击上方维基百科链接查阅更多历史资料。</div>`
      }
    `;
  }

  let sheetDragCtrl = null;
  function initSheetPhysics() {
    sheetDragCtrl = Spring.attachDismissDrag(brandSheet, sheetDragHandle, {
      onDismiss: function (velocity) {
        closeBrandSheet(velocity);
      },
      onProgress: function (progress) {
        sheetBackdrop.style.backgroundColor = `rgba(29, 28, 26, ${(0.44 * progress).toFixed(3)})`;
      }
    });
  }

  async function openBrandSheet(brandId) {
    const brand = brandMap[brandId];
    if (!brand) return;
    state.activeSheetBrandId = brandId;
    state.sheetEraFilter = 'all';

    const needsExtra = (brand.models || []).length < 3;
    renderBrandSheetContent(livePhotoCache[brandId] || [], needsExtra);

    sheetBackdrop.hidden = false;
    sheetScrollBody.scrollTop = 0;
    appShell.classList.add('is-pushed-back');

    const startOffset = Math.min(global.innerHeight * 0.72, 620);
    sheetDragCtrl.spring.setImmediate(startOffset);
    sheetBackdrop.style.backgroundColor = 'rgba(29, 28, 26, 0.05)';
    requestAnimationFrame(() => {
      sheetBackdrop.style.backgroundColor = 'rgba(29, 28, 26, 0.44)';
      sheetDragCtrl.spring.animateTo(0, { damping: 1.0, response: 0.36 });
      brandSheet.focus();
    });

    if (needsExtra && !livePhotoCache[brandId]) {
      const extra = await enrichBrandPhotosFromCommons(brand);
      if (state.activeSheetBrandId === brandId) {
        renderBrandSheetContent(extra, false);
      }
    }
  }

  function closeBrandSheet(velocity) {
    if (sheetBackdrop.hidden) return;
    const h = brandSheet.offsetHeight || 620;
    appShell.classList.remove('is-pushed-back');
    sheetDragCtrl.spring.animateTo(h + 40, {
      damping: 1.0,
      response: 0.28,
      velocity: velocity || 0,
      onComplete: function () {
        sheetBackdrop.hidden = true;
        state.activeSheetBrandId = null;
      }
    });
  }

  function renderCurrentPhotoLightbox() {
    const item = state.photoLbList[state.photoLbIndex];
    if (!item) return;
    const total = state.photoLbList.length;
    photoLbPrevBtn.hidden = total <= 1;
    photoLbNextBtn.hidden = total <= 1;

    lightboxImg.src = item.thumb || item.full;
    if (item.full && item.full !== item.thumb) {
      const pre = new Image();
      pre.referrerPolicy = 'no-referrer';
      const targetIdx = state.photoLbIndex;
      pre.onload = function () {
        if (!lightbox.hidden && state.photoLbIndex === targetIdx) {
          lightboxImg.src = item.full;
        }
      };
      pre.src = item.full;
    }
    lightboxImg.alt = item.caption || '汽车实拍大图';
    lightboxCaption.textContent = total > 1
      ? `${item.caption}  (${state.photoLbIndex + 1} / ${total})`
      : (item.caption || '');

    if (total > 1) {
      [-1, 1].forEach((offset) => {
        const nb = state.photoLbList[(state.photoLbIndex + offset + total) % total];
        if (nb && nb.thumb) prefetchImageUrl(nb.thumb);
      });
    }
  }

  function openLightboxFromTrigger(triggerBtn) {
    const grid = triggerBtn.closest('.models-grid');
    const buttons = grid ? Array.from(grid.querySelectorAll('[data-lightbox-src]')) : [triggerBtn];
    state.photoLbList = buttons.map((btn) => ({
      full: btn.dataset.lightboxSrc,
      thumb: btn.dataset.lightboxThumb,
      caption: btn.dataset.lightboxCaption
    }));
    state.photoLbIndex = Math.max(0, buttons.indexOf(triggerBtn));
    renderCurrentPhotoLightbox();
    lightbox.hidden = false;
    lightbox.classList.add('is-open');
    try {
      lightbox.focus({ preventScroll: true });
    } catch (_) {}
  }

  function stepPhotoLightbox(delta) {
    if (!state.photoLbList.length) return;
    const n = state.photoLbList.length;
    state.photoLbIndex = (state.photoLbIndex + delta + n) % n;
    renderCurrentPhotoLightbox();
  }

  function closeLightbox() {
    if (lightbox.hidden) return;
    lightbox.classList.remove('is-open');
    lightbox.hidden = true;
    lightboxImg.src = '';
  }

  /* ==================== PLATE DECODER + CAMERA + VISION AI ==================== */
  let mediaStream = null;

  function renderPlateDecoder() {
    if (!PLATES.decodePlate) return;
    const res = PLATES.decodePlate(state.plateInput);

    livePlateVisual.className = 'plate-visual is-' + (res.plateStyle || 'blue');
    const disp = (res.normalized || state.plateInput || '京A·88888').trim();
    livePlateText.textContent = disp.length >= 3 ? `${disp.slice(0, 2)}·${disp.slice(2)}` : disp;

    if (res.valid) {
      plateDecodeResult.innerHTML = `
        <div><strong>归属地：</strong>${esc(res.province)} · ${esc(res.city)}</div>
        <div><strong>车牌类型：</strong>${esc(res.plateType)}</div>
        <div style="margin-top:0.35rem;color:var(--text-secondary);">小百科：${esc(res.tip)}</div>
      `;
    } else {
      plateDecodeResult.innerHTML = `<div style="color:var(--text-secondary);">${esc(res.message)}</div>`;
    }

    const activeAbbr = (res.normalized || '').charAt(0);
    provinceChipGrid.querySelectorAll('.mini-key-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.prov === activeAbbr);
    });

    const provObj = PLATES.PROVINCE_MAP && PLATES.PROVINCE_MAP[activeAbbr];
    const cityEntries = provObj ? Object.entries(provObj.cities) : [];
    const activeLetter = (res.normalized || '').charAt(1);
    cityLetterGrid.innerHTML = cityEntries
      .map(
        ([ltr, cname]) => `
        <button
          type="button"
          class="mini-key-btn ${ltr === activeLetter ? 'is-active' : ''}"
          data-city-letter="${esc(ltr)}"
          title="${esc(cname)}"
        >${esc(ltr)} · ${esc(cname.split('（')[0].replace(/市|地区|自治州/g, ''))}</button>
      `
      )
      .join('');
  }

  function initPlateSection() {
    if (!PLATES.PROVINCES) return;
    provinceChipGrid.innerHTML = PLATES.PROVINCES.map(
      (p) => `<button type="button" class="mini-key-btn" data-prov="${esc(p.abbr)}" title="${esc(p.name)}">${esc(p.abbr)}</button>`
    ).join('');

    intlPlatesGrid.innerHTML = (PLATES.INTERNATIONAL_CODES || [])
      .map((item) => {
        const c = countryMap[item.countryId];
        return `
          <button type="button" class="intl-plate-card" data-jump-country="${esc(item.countryId)}">
            <span class="intl-oval-badge">${esc(item.code)}</span>
            <div style="min-width:0;">
              <div class="intl-plate-title">
                ${c ? `<span class="mini-flag"><img src="${esc(c.flagUrl)}" alt="" referrerpolicy="no-referrer"/></span>` : ''}
                <span>${esc(item.nameZh)}</span>
              </div>
              <div class="intl-plate-meaning">${esc(item.meaning)}</div>
              <div class="intl-plate-note">${esc(item.note)}</div>
            </div>
          </button>
        `;
      })
      .join('');

    renderPlateDecoder();
    loadVisionConfig();
  }

  function loadVisionConfig() {
    try {
      const raw = global.localStorage.getItem(VISION_STORAGE_KEY);
      if (!raw) return;
      const cfg = JSON.parse(raw);
      if (cfg.provider) visionProviderEl.value = cfg.provider;
      if (cfg.apiKey) visionApiKeyEl.value = cfg.apiKey;
      if (cfg.baseUrl) visionBaseUrlEl.value = cfg.baseUrl;
      if (cfg.model) visionModelNameEl.value = cfg.model;
      openaiExtraRow.hidden = visionProviderEl.value !== 'openai';
    } catch (_) {}
  }

  function saveVisionConfig() {
    const cfg = {
      provider: visionProviderEl.value,
      apiKey: visionApiKeyEl.value.trim(),
      baseUrl: visionBaseUrlEl.value.trim() || 'https://api.openai.com/v1',
      model: visionModelNameEl.value.trim() || 'gpt-4o-mini'
    };
    try {
      global.localStorage.setItem(VISION_STORAGE_KEY, JSON.stringify(cfg));
      visionCfgStatus.textContent = cfg.apiKey ? '已保存在本地浏览器' : '已清除 Key';
    } catch (_) {
      visionCfgStatus.textContent = '无法写入本地存储';
    }
  }

  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    cameraLiveBox.hidden = true;
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      visionResultBox.hidden = false;
      visionResultBox.innerHTML = '当前浏览器不支持直接调用摄像头，请点击旁边的 <strong>“上传汽车 / 车牌照片”</strong> 选择照片或手机拍摄。';
      return;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      cameraVideo.srcObject = mediaStream;
      cameraLiveBox.hidden = false;
    } catch (err) {
      visionResultBox.hidden = false;
      visionResultBox.innerHTML = `无法打开摄像头（${esc(err.message || '权限未开启')}），可以直接点击 <strong>“上传汽车 / 车牌照片”</strong>。`;
    }
  }

  function setPreviewImage(dataUrl) {
    state.selectedPhotoDataUrl = dataUrl;
    platePreviewImg.src = dataUrl;
    platePreviewImg.hidden = false;
    photoEmptyHint.hidden = true;
    recognizeBar.hidden = false;
    visionResultBox.hidden = true;
  }

  function compressImageToBase64(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = function () {
        const maxDim = 1024;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        resolve(compressed.split(',')[1]);
      };
      img.src = dataUrl;
    });
  }

  function matchBrandFromAI(brandEn, brandZh) {
    const en = String(brandEn || '').trim().toLowerCase();
    const zh = String(brandZh || '').trim();
    if (!en && !zh) return null;
    return (
      BRANDS.find((b) => (en && b.nameEn.toLowerCase() === en) || (zh && b.nameZh === zh)) ||
      BRANDS.find((b) => (en && b.nameEn.toLowerCase().includes(en)) || (zh && b.nameZh.includes(zh))) ||
      null
    );
  }

  async function runVisionIdentify() {
    if (!state.selectedPhotoDataUrl) return;
    let cfg = {};
    try {
      cfg = JSON.parse(global.localStorage.getItem(VISION_STORAGE_KEY) || '{}');
    } catch (_) {}

    const apiKey = (cfg.apiKey || visionApiKeyEl.value || '').trim();
    if (!apiKey) {
      visionConfigBox.hidden = false;
      visionResultBox.hidden = false;
      visionResultBox.innerHTML = `
        <strong>需要配置视觉 AI API Key 才能自动看图识车与车牌</strong>
        <p style="margin:0.4rem 0 0;color:var(--text-secondary);">
          请在上方“视觉 API 设置”填入您的 Google Gemini API Key 或 OpenAI 兼容 Key（仅保存在您自己的浏览器本地）。
          <br/>如果只查车牌归属地，也可以直接在右侧 <strong>“车牌归属地与类型秒查”</strong> 输入框输入车牌号。
        </p>
      `;
      return;
    }

    runVisionBtn.disabled = true;
    runVisionBtn.textContent = '正在识别图片…';
    visionResultBox.hidden = false;
    visionResultBox.innerHTML = '正在分析照片中的汽车品牌、车型与车牌号…';

    try {
      const b64 = await compressImageToBase64(state.selectedPhotoDataUrl);
      const prompt =
        '请仔细观察这张汽车或车牌照片，严格只返回一段 JSON（不要 Markdown 代码块），字段如下：' +
        '{"brandZh":"中文品牌名(如无请填空字符串)","brandEn":"英文品牌名(如Toyota，无则空)","model":"车型名称或年代猜测","plateNumber":"完整车牌号(如粤BD12345，无则空)","plateCountry":"车牌所属国家或地区","funFact":"一句讲给小朋友听的有趣车辆特点"}';

      let rawText = '';
      if ((cfg.provider || visionProviderEl.value) === 'openai') {
        const base = (cfg.baseUrl || visionBaseUrlEl.value || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const model = cfg.model || visionModelNameEl.value || 'gpt-4o-mini';
        const resp = await fetch(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: model,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } }
                ]
              }
            ],
            max_tokens: 400
          })
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        rawText = data.choices[0].message.content || '';
      } else {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: 'image/jpeg', data: b64 } }
                ]
              }
            ]
          })
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        rawText = data.candidates[0].content.parts[0].text || '';
      }

      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);

      if (parsed.plateNumber) {
        state.plateInput = parsed.plateNumber;
        plateTextInput.value = parsed.plateNumber;
        renderPlateDecoder();
      }

      const matched = matchBrandFromAI(parsed.brandEn, parsed.brandZh);
      const matchedCountry = matched ? countryMap[matched.countryId] : null;

      visionResultBox.innerHTML = `
        <div><strong>识别品牌：</strong>${esc(parsed.brandZh || '未识别')} ${parsed.brandEn ? `(${esc(parsed.brandEn)})` : ''}</div>
        ${parsed.model ? `<div><strong>车型参考：</strong>${esc(parsed.model)}</div>` : ''}
        ${parsed.plateNumber ? `<div><strong>识别车牌：</strong>${esc(parsed.plateNumber)}（已自动填入右侧车牌解码器）</div>` : '<div><strong>车牌号：</strong>照片中未发现清晰车牌</div>'}
        ${parsed.funFact ? `<div style="margin-top:0.35rem;color:var(--text-secondary);">${esc(parsed.funFact)}</div>` : ''}
        ${
          matched
            ? `<div style="margin-top:0.65rem;display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
                <button type="button" class="primary-btn compact-btn" data-brand-id="${esc(matched.id)}">
                  打开 ${esc(matched.nameZh)} 品牌与实拍车型 (${matchedCountry ? esc(matchedCountry.nameZh) : ''}) →
                </button>
              </div>`
            : ''
        }
      `;
    } catch (err) {
      visionResultBox.innerHTML = `<span style="color:var(--defunct-amber);">识别失败：${esc(err.message)}。请检查 API Key 或网络后重试。</span>`;
    } finally {
      runVisionBtn.disabled = false;
      runVisionBtn.textContent = 'AI 识别车标与车牌';
    }
  }

  /* ==================== NAVIGATION & EVENTS ==================== */
  function switchView(nextView) {
    if (nextView !== 'plate') stopCamera();
    state.view = nextView;
    state.searchQuery = '';
    searchInput.value = '';
    searchClearBtn.hidden = true;
    searchSection.hidden = true;

    navButtons.forEach((btn) => {
      const active = btn.dataset.view === nextView;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    Object.keys(viewSections).forEach((k) => {
      viewSections[k].hidden = k !== nextView;
    });

    positionNavThumb(false);
    if (nextView === 'directory') renderDirectory();
  }

  function selectCountry(countryId) {
    state.selectedCountryId = countryId;
    renderFlagDock();
    renderCountrySpotlight();
    renderCountryBrands();
  }

  document.addEventListener('click', (e) => {
    const scaleBtn = e.target.closest('button[data-font-scale]');
    if (scaleBtn) {
      applyFontScale(scaleBtn.dataset.fontScale);
      return;
    }

    const speakBtn = e.target.closest('[data-speak-text]');
    if (speakBtn) {
      e.stopPropagation();
      speakText(speakBtn.dataset.speakText, speakBtn.dataset.speakLang, speakBtn);
      return;
    }

    const zoomBtn = e.target.closest('[data-zoom-logo]');
    if (zoomBtn) {
      e.stopPropagation();
      openLogoLightbox(zoomBtn.dataset.zoomLogo);
      return;
    }

    const lbBtn = e.target.closest('[data-lightbox-src]');
    if (lbBtn) {
      e.stopPropagation();
      openLightboxFromTrigger(lbBtn);
      return;
    }

    const contBtn = e.target.closest('[data-continent]');
    if (contBtn) {
      state.selectedContinent = contBtn.dataset.continent;
      const matching =
        state.selectedContinent === 'all'
          ? COUNTRIES
          : COUNTRIES.filter((c) => c.continent === state.selectedContinent);
      if (matching.length > 0 && !matching.some((c) => c.id === state.selectedCountryId)) {
        state.selectedCountryId = matching[0].id;
      }
      renderContinentBar();
      renderFlagDock();
      renderCountrySpotlight();
      renderCountryBrands();
      return;
    }

    const jumpBtn = e.target.closest('[data-jump-country]');
    if (jumpBtn) {
      const cid = jumpBtn.dataset.jumpCountry;
      closeBrandSheet();
      state.selectedContinent = 'all';
      state.showAllCountries = true;
      switchView('countries');
      renderContinentBar();
      selectCountry(cid);
      global.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const countryBtn = e.target.closest('[data-country-id]');
    if (countryBtn) {
      selectCountry(countryBtn.dataset.countryId);
      return;
    }

    const brandTrigger = e.target.closest('[data-brand-id]');
    if (brandTrigger) {
      openBrandSheet(brandTrigger.dataset.brandId);
      return;
    }

    const sheetEraBtn = e.target.closest('[data-sheet-era]');
    if (sheetEraBtn) {
      state.sheetEraFilter = sheetEraBtn.dataset.sheetEra;
      const bId = state.activeSheetBrandId;
      renderBrandSheetContent(livePhotoCache[bId] || [], false);
      return;
    }

    const provBtn = e.target.closest('[data-prov]');
    if (provBtn) {
      const abbr = provBtn.dataset.prov;
      const cur = (state.plateInput || '').toUpperCase().replace(/\s+/g, '');
      const rest = cur.length >= 2 ? cur.slice(1) : 'A88888';
      state.plateInput = abbr + rest;
      plateTextInput.value = state.plateInput;
      renderPlateDecoder();
      return;
    }

    const cityBtn = e.target.closest('[data-city-letter]');
    if (cityBtn) {
      const ltr = cityBtn.dataset.cityLetter;
      const cur = (state.plateInput || '').toUpperCase().replace(/\s+/g, '');
      const first = cur.charAt(0) || '京';
      const tail = cur.length >= 3 ? cur.slice(2) : '88888';
      state.plateInput = first + ltr + tail;
      plateTextInput.value = state.plateInput;
      renderPlateDecoder();
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!logoLightbox.hidden) {
        closeLogoLightbox();
      } else if (!lightbox.hidden) {
        closeLightbox();
      } else if (!sheetBackdrop.hidden) {
        closeBrandSheet();
      }
      return;
    }
    if (e.key === 'ArrowLeft') {
      if (!logoLightbox.hidden) stepLogoLightbox(-1);
      else if (!lightbox.hidden) stepPhotoLightbox(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      if (!logoLightbox.hidden) stepLogoLightbox(1);
      else if (!lightbox.hidden) stepPhotoLightbox(1);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.brand-card')) {
      e.preventDefault();
      openBrandSheet(e.target.dataset.brandId);
    }
  });

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('home-reset-btn').addEventListener('click', () => {
    switchView('countries');
    global.scrollTo({ top: 0, behavior: 'smooth' });
  });

  toggleAllCountriesBtn.addEventListener('click', () => {
    state.showAllCountries = !state.showAllCountries;
    renderFlagDock();
  });

  countryStatusFilterEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-status]');
    if (!btn) return;
    state.countryStatusFilter = btn.dataset.status;
    renderCountryBrands();
  });

  countrySortSelect.addEventListener('change', () => {
    state.countrySort = countrySortSelect.value;
    renderCountryBrands();
  });

  dirStatusFilterEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dir-status]');
    if (!btn) return;
    state.dirStatusFilter = btn.dataset.dirStatus;
    state.dirVisibleCount = DIR_PAGE_SIZE;
    dirStatusFilterEl.querySelectorAll('.filter-chip').forEach((el) => {
      el.classList.toggle('is-active', el === btn);
    });
    renderDirectory();
  });

  dirCountrySelect.addEventListener('change', () => {
    state.dirCountryFilter = dirCountrySelect.value;
    state.dirVisibleCount = DIR_PAGE_SIZE;
    renderDirectory();
  });

  dirSortSelect.addEventListener('change', () => {
    state.dirSort = dirSortSelect.value;
    state.dirVisibleCount = DIR_PAGE_SIZE;
    renderDirectory();
  });

  dirLoadMoreBtn.addEventListener('click', () => {
    state.dirVisibleCount += DIR_PAGE_SIZE;
    renderDirectory();
  });

  searchInput.addEventListener('input', () => {
    state.searchQuery = searchInput.value;
    renderSearchResults();
  });

  searchClearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    renderSearchResults();
    searchInput.focus();
  });

  exitSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    searchInput.value = '';
    renderSearchResults();
  });

  sheetCloseBtn.addEventListener('click', () => closeBrandSheet());
  sheetBackdrop.addEventListener('click', (e) => {
    if (e.target === sheetBackdrop) closeBrandSheet();
  });

  logoLbCloseBtn.addEventListener('click', closeLogoLightbox);
  logoLbPrevBtn.addEventListener('click', () => stepLogoLightbox(-1));
  logoLbNextBtn.addEventListener('click', () => stepLogoLightbox(1));
  logoLightbox.addEventListener('click', (e) => {
    if (e.target === logoLightbox) closeLogoLightbox();
  });
  logoZoomControls.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-zoom]');
    if (btn) setLogoZoom(Number(btn.dataset.zoom));
  });

  // Touch swipe on logo lightbox & photo lightbox
  function attachHorizontalSwipe(el, onPrev, onNext, canSwipe) {
    let sx = 0;
    let sy = 0;
    el.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
    });
    el.addEventListener('pointerup', (e) => {
      if (canSwipe && !canSwipe()) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (dx < 0) onNext();
        else onPrev();
      }
    });
  }

  attachHorizontalSwipe(
    logoLbStage,
    () => stepLogoLightbox(-1),
    () => stepLogoLightbox(1),
    () => state.logoZoomScale === 1
  );
  attachHorizontalSwipe(
    lightboxFigure,
    () => stepPhotoLightbox(-1),
    () => stepPhotoLightbox(1)
  );

  lightboxCloseBtn.addEventListener('click', closeLightbox);
  photoLbPrevBtn.addEventListener('click', () => stepPhotoLightbox(-1));
  photoLbNextBtn.addEventListener('click', () => stepPhotoLightbox(1));
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Plate & Camera handlers
  plateTextInput.addEventListener('input', () => {
    state.plateInput = plateTextInput.value;
    renderPlateDecoder();
  });

  plateClearBtn.addEventListener('click', () => {
    state.plateInput = '';
    plateTextInput.value = '';
    renderPlateDecoder();
    plateTextInput.focus();
  });

  toggleVisionCfgBtn.addEventListener('click', () => {
    visionConfigBox.hidden = !visionConfigBox.hidden;
  });

  visionProviderEl.addEventListener('change', () => {
    openaiExtraRow.hidden = visionProviderEl.value !== 'openai';
  });

  saveVisionCfgBtn.addEventListener('click', saveVisionConfig);

  openCameraBtn.addEventListener('click', startCamera);
  closeCameraBtn.addEventListener('click', stopCamera);
  snapPhotoBtn.addEventListener('click', () => {
    if (!cameraVideo.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = cameraVideo.videoWidth;
    canvas.height = cameraVideo.videoHeight;
    canvas.getContext('2d').drawImage(cameraVideo, 0, 0);
    setPreviewImage(canvas.toDataURL('image/jpeg', 0.9));
    stopCamera();
  });

  plateFileInput.addEventListener('change', () => {
    const file = plateFileInput.files && plateFileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPreviewImage(reader.result);
    reader.readAsDataURL(file);
  });

  photoDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    photoDropzone.classList.add('is-dragover');
  });
  photoDropzone.addEventListener('dragleave', () => {
    photoDropzone.classList.remove('is-dragover');
  });
  photoDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    photoDropzone.classList.remove('is-dragover');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setPreviewImage(reader.result);
    reader.readAsDataURL(file);
  });

  clearPhotoBtn.addEventListener('click', () => {
    state.selectedPhotoDataUrl = null;
    platePreviewImg.src = '';
    platePreviewImg.hidden = true;
    photoEmptyHint.hidden = false;
    recognizeBar.hidden = true;
    visionResultBox.hidden = true;
    plateFileInput.value = '';
  });

  runVisionBtn.addEventListener('click', runVisionIdentify);

  function syncThemeIcon() {
    themeIcon.innerHTML = state.theme === 'light' ? ICONS.moon : ICONS.sun;
    const isDark = state.theme === 'dark';
    const themeColorMeta = document.getElementById('meta-theme-color');
    const statusBarMeta = document.getElementById('meta-apple-status-bar');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isDark ? '#131416' : '#F6F4EF');
    }
    if (statusBarMeta) {
      statusBarMeta.setAttribute('content', isDark ? 'black' : 'default');
    }
  }

  themeToggleBtn.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    syncThemeIcon();
  });

  // Boot
  loadFontScale();
  syncThemeIcon();
  initSheetPhysics();
  renderStatsBadge();
  renderContinentBar();
  renderFlagDock();
  renderCountrySpotlight();
  renderCountryBrands();
  populateDirectoryCountryOptions();
  initPlateSection();
  updateScrollEdgeChrome();
  requestAnimationFrame(() => positionNavThumb(true));

  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})(window);
