(() => {
  "use strict";

  const API_URL = "https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com";
  const STORAGE_SESSION = "pasoclaro_session_id";
  const STORAGE_LANG = "pasoclaro_idioma";
  const MAX_IMAGE_DIM = 1600;
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

  const I18N = {
    es: {
      pageTitle: "PasoClaro",
      skipLink: "Ir al contenido principal",
      subtitle: "Sube una foto de tu receta, recibo, trámite o formulario y te lo explico paso a paso",
      uploadBtn: "Tomar o subir foto",
      myDocs: "Mis documentos",
      refresh: "Actualizar",
      loadingDocs: "Cargando tus documentos...",
      noDocs: "Todavía no has subido documentos. Toca el botón de arriba para empezar.",
      readingTitle: "Leyendo tu documento...",
      readingSub: "Esto tarda entre 5 y 20 segundos. Espera un momento.",
      newDoc: "Nuevo documento",
      viewPhoto: "Ver foto",
      verifyBanner: "Parte del documento no se lee bien. Revisa los pasos marcados con ⚠️",
      retryPhoto: "Intentar con otra foto",
      listen: "🔊 Escuchar",
      listenLoading: "Preparando audio...",
      translateToEn: "🌐 Traducir al inglés",
      translateToEs: "🌐 Ver en español",
      translating: "Traduciendo...",
      audioReady: "Audio listo:",
      progressText: (done, total) => `${done} de ${total} pasos`,
      saving: "Guardando...",
      saved: "Guardado ✓",
      stepLabel: (n) => `Paso ${n}`,
      avisoTitle: "Aviso importante",
      modalTitle: "Foto original",
      close: "Cerrar",
      categories: {
        salud: "💊 Salud",
        tramite: "📄 Trámite",
        formulario: "📝 Formulario",
        otro: "📄 Documento",
      },
      langName: { es: "Español", en: "English" },
      errors: {
        network: "No pudimos conectarnos con el servicio. Revisa tu conexión a internet e intenta de nuevo.",
        throttle: "Hay demasiadas solicitudes en este momento. Espera unos segundos e intenta de nuevo.",
        badImage: "No pudimos leer esa imagen. Prueba con una foto JPEG o PNG más clara.",
        tooLarge: "La foto pesa más de 4 MB incluso después de reducirla. Prueba tomar otra más cerca.",
        generic: "No pudimos completar esta acción. Intenta de nuevo en unos segundos.",
      },
    },
    en: {
      pageTitle: "PasoClaro",
      skipLink: "Skip to main content",
      subtitle: "Upload a photo of your prescription, bill, notice or form and I will explain it step by step",
      uploadBtn: "Take or upload photo",
      myDocs: "My documents",
      refresh: "Refresh",
      loadingDocs: "Loading your documents...",
      noDocs: "You haven't uploaded any documents yet. Tap the button above to start.",
      readingTitle: "Reading your document...",
      readingSub: "This takes about 5 to 20 seconds. Please wait a moment.",
      newDoc: "New document",
      viewPhoto: "View photo",
      verifyBanner: "Part of this document is hard to read. Check the steps marked with ⚠️",
      retryPhoto: "Try another photo",
      listen: "🔊 Listen",
      listenLoading: "Preparing audio...",
      translateToEn: "🌐 Translate to English",
      translateToEs: "🌐 View in Spanish",
      translating: "Translating...",
      audioReady: "Audio ready:",
      progressText: (done, total) => `${done} of ${total} steps`,
      saving: "Saving...",
      saved: "Saved ✓",
      stepLabel: (n) => `Step ${n}`,
      avisoTitle: "Important notice",
      modalTitle: "Original photo",
      close: "Close",
      categories: {
        salud: "💊 Health",
        tramite: "📄 Procedure / Bill",
        formulario: "📝 Form",
        otro: "📄 Document",
      },
      langName: { es: "Spanish", en: "English" },
      errors: {
        network: "We couldn't reach the service. Check your internet connection and try again.",
        throttle: "Too many requests right now. Please wait a few seconds and try again.",
        badImage: "We couldn't read that image. Try a clearer JPEG or PNG photo.",
        tooLarge: "The photo is over 4 MB even after resizing. Please try another photo.",
        generic: "Something went wrong. Please try again in a few seconds.",
      },
    },
  };

  const state = {
    sessionId: getSessionId(),
    uiLang: getInitialLang(),
    currentDoc: null,
    activeDocLang: "es",
    translations: {},
    audioCache: {},
  };

  const el = {
    skipLink: document.getElementById("skip-link"),
    errorBanner: document.getElementById("error-banner"),
    errorText: document.getElementById("error-text"),
    btnCloseError: document.getElementById("btn-close-error"),

    viewHome: document.getElementById("view-home"),
    viewLoading: document.getElementById("view-loading"),
    viewResult: document.getElementById("view-result"),

    langButtons: Array.from(document.querySelectorAll(".lang-btn")),
    homeSubtitle: document.getElementById("home-subtitle"),
    fileInput: document.getElementById("file-input"),
    btnUploadPhoto: document.getElementById("btn-upload-photo"),
    uploadBtnLabel: document.getElementById("upload-btn-label"),

    historyHeading: document.getElementById("history-heading"),
    btnRefreshDocs: document.getElementById("btn-refresh-docs"),
    refreshLabel: document.getElementById("refresh-label"),
    historyStatus: document.getElementById("history-status"),
    historyList: document.getElementById("history-list"),

    loadingTitle: document.getElementById("loading-title"),
    loadingSubtitle: document.getElementById("loading-subtitle"),

    btnNewDoc: document.getElementById("btn-new-doc"),
    newDocLabel: document.getElementById("new-doc-label"),
    btnViewPhoto: document.getElementById("btn-view-photo"),
    viewPhotoLabel: document.getElementById("view-photo-label"),

    resultCategory: document.getElementById("result-category"),
    resultLangPill: document.getElementById("result-lang-pill"),
    resultTitle: document.getElementById("result-title"),
    resultSummary: document.getElementById("result-summary"),
    verifyBanner: document.getElementById("verify-banner"),
    verifyText: document.getElementById("verify-text"),
    emptyDocBox: document.getElementById("empty-doc-box"),
    btnRetryPhoto: document.getElementById("btn-retry-photo"),
    retryPhotoLabel: document.getElementById("retry-photo-label"),

    resultActions: document.getElementById("result-actions"),
    btnListen: document.getElementById("btn-listen"),
    listenBtnLabel: document.getElementById("listen-btn-label"),
    btnTranslate: document.getElementById("btn-translate"),
    translateBtnLabel: document.getElementById("translate-btn-label"),

    audioWrap: document.getElementById("audio-wrap"),
    audioStatus: document.getElementById("audio-status"),
    audioPlayer: document.getElementById("audio-player"),

    progressBox: document.getElementById("progress-box"),
    progressText: document.getElementById("progress-text"),
    progressSync: document.getElementById("progress-sync"),
    progressTrack: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),

    stepsList: document.getElementById("steps-list"),
    avisoBox: document.getElementById("aviso-box"),
    avisoHeading: document.getElementById("aviso-heading"),
    avisoText: document.getElementById("aviso-text"),

    photoModal: document.getElementById("photo-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalHeading: document.getElementById("modal-heading"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    closeModalLabel: document.getElementById("close-modal-label"),
    modalImage: document.getElementById("modal-image"),
  };

  function getSessionId() {
    let id = localStorage.getItem(STORAGE_SESSION);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE_SESSION, id);
    }
    return id;
  }

  function getInitialLang() {
    const saved = localStorage.getItem(STORAGE_LANG);
    return saved === "en" ? "en" : "es";
  }

  function t() {
    return I18N[state.uiLang];
  }

  function showError(message) {
    el.errorText.textContent = message;
    el.errorBanner.classList.remove("is-hidden");
    el.errorBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function hideError() {
    el.errorText.textContent = "";
    el.errorBanner.classList.add("is-hidden");
  }

  function showView(viewName) {
    el.viewHome.classList.toggle("is-hidden", viewName !== "home");
    el.viewLoading.classList.toggle("is-hidden", viewName !== "loading");
    el.viewResult.classList.toggle("is-hidden", viewName !== "result");
  }

  function applyUiLanguage() {
    const strings = t();
    document.documentElement.lang = state.uiLang;
    document.title = strings.pageTitle;

    el.skipLink.textContent = strings.skipLink;
    el.homeSubtitle.textContent = strings.subtitle;
    el.uploadBtnLabel.textContent = strings.uploadBtn;
    el.historyHeading.textContent = strings.myDocs;
    el.refreshLabel.textContent = strings.refresh;
    el.loadingTitle.textContent = strings.readingTitle;
    el.loadingSubtitle.textContent = strings.readingSub;
    el.newDocLabel.textContent = strings.newDoc;
    el.viewPhotoLabel.textContent = strings.viewPhoto;
    el.retryPhotoLabel.textContent = strings.retryPhoto;
    el.modalHeading.textContent = strings.modalTitle;
    el.closeModalLabel.textContent = strings.close;

    el.langButtons.forEach((btn) => {
      const active = btn.dataset.lang === state.uiLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (state.currentDoc && !el.viewResult.classList.contains("is-hidden")) {
      renderResult();
    }
  }

  async function requestApi(method, path, body = null) {
    const strings = t();
    const opts = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body !== null) {
      opts.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, opts);
    } catch {
      throw new Error(strings.errors.network);
    }

    let payload = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(strings.errors.throttle);
      }
      throw new Error(payload.error || strings.errors.generic);
    }

    return payload;
  }

  function resizeAndEncodeJpeg(file) {
    const strings = t();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(strings.errors.badImage));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error(strings.errors.badImage));
        img.onload = () => {
          let { width, height } = img;
          if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
            const scale = Math.min(MAX_IMAGE_DIM / width, MAX_IMAGE_DIM / height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.8;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          let base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
          let approxBytes = Math.floor((base64.length * 3) / 4);

          while (approxBytes >= MAX_IMAGE_BYTES && quality > 0.4) {
            quality = Number((quality - 0.1).toFixed(2));
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
            approxBytes = Math.floor((base64.length * 3) / 4);
          }

          if (approxBytes >= MAX_IMAGE_BYTES) {
            reject(new Error(strings.errors.tooLarge));
            return;
          }

          resolve(base64);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoSelected(file) {
    if (!file) return;
    hideError();
    showView("loading");

    try {
      const imagenBase64 = await resizeAndEncodeJpeg(file);
      const doc = await requestApi("POST", "/documentos", {
        session_id: state.sessionId,
        imagen_base64: imagenBase64,
        idioma: state.uiLang,
      });
      openDocumentResult(doc);
      loadDocumentsHistory();
    } catch (err) {
      showView("home");
      showError(err.message);
    } finally {
      el.fileInput.value = "";
    }
  }

  function openDocumentResult(doc) {
    state.currentDoc = doc;
    state.activeDocLang = doc.idioma === "en" ? "en" : "es";
    state.translations = {
      [state.activeDocLang]: {
        tipo_documento: doc.tipo_documento || "",
        resumen: doc.resumen || "",
        pasos: Array.isArray(doc.pasos) ? doc.pasos : [],
        aviso: doc.aviso || "",
      },
    };
    if (doc.traducciones && typeof doc.traducciones === "object") {
      for (const [lang, tr] of Object.entries(doc.traducciones)) {
        if (tr && typeof tr === "object") {
          state.translations[lang] = tr;
        }
      }
    }

    el.audioWrap.classList.add("is-hidden");
    el.audioPlayer.removeAttribute("src");
    el.progressSync.textContent = "";
    renderResult();
    showView("result");
  }

  function getActiveDocView() {
    if (!state.currentDoc) return null;
    return state.translations[state.activeDocLang] || {
      tipo_documento: state.currentDoc.tipo_documento || "",
      resumen: state.currentDoc.resumen || "",
      pasos: Array.isArray(state.currentDoc.pasos) ? state.currentDoc.pasos : [],
      aviso: state.currentDoc.aviso || "",
    };
  }

  function renderResult() {
    const doc = state.currentDoc;
    const view = getActiveDocView();
    if (!doc || !view) return;

    const strings = t();
    const docStrings = I18N[state.activeDocLang];
    const pasos = Array.isArray(view.pasos) ? view.pasos : [];
    const doneSet = new Set(doc.pasos_completados || []);
    const isUnreadableOtro = doc.categoria === "otro" && pasos.length === 0;

    el.resultCategory.textContent = strings.categories[doc.categoria] || strings.categories.otro;
    el.resultLangPill.textContent = strings.langName[state.activeDocLang] || state.activeDocLang;
    el.resultTitle.textContent = view.tipo_documento || strings.categories.otro;
    el.resultSummary.textContent = view.resumen || "";

    el.verifyText.textContent = strings.verifyBanner;
    el.verifyBanner.classList.toggle("is-hidden", !doc.requiere_verificacion);

    el.emptyDocBox.classList.toggle("is-hidden", !isUnreadableOtro);
    el.resultActions.classList.toggle("is-hidden", isUnreadableOtro);
    el.progressBox.classList.toggle("is-hidden", isUnreadableOtro);
    el.stepsList.classList.toggle("is-hidden", isUnreadableOtro);

    el.listenBtnLabel.textContent = strings.listen;
    el.translateBtnLabel.textContent =
      state.activeDocLang === "es" ? strings.translateToEn : strings.translateToEs;

    const total = pasos.length;
    const doneCount = [...doneSet].filter((idx) => idx >= 0 && idx < total).length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    el.progressText.textContent = strings.progressText(doneCount, total);
    el.progressFill.style.width = `${pct}%`;
    el.progressTrack.setAttribute("aria-valuenow", String(pct));

    el.stepsList.innerHTML = "";
    pasos.forEach((stepText, idx) => {
      const isDone = doneSet.has(idx);
      const isWarning = String(stepText).trim().startsWith("⚠️");

      const li = document.createElement("li");
      li.className = "step-card";
      if (isWarning) li.classList.add("step-card--warning");
      if (isDone) li.classList.add("is-done");

      const label = document.createElement("label");
      label.className = "step-label";
      label.setAttribute("for", `step-checkbox-${idx}`);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.id = `step-checkbox-${idx}`;
      checkbox.className = "step-checkbox";
      checkbox.checked = isDone;
      checkbox.addEventListener("change", () => toggleStep(idx));

      const body = document.createElement("div");
      body.className = "step-body";

      const num = document.createElement("span");
      num.className = "step-number";
      num.textContent = docStrings.stepLabel(idx + 1);

      const text = document.createElement("span");
      text.className = "step-text";
      text.textContent = stepText;

      body.appendChild(num);
      body.appendChild(text);
      label.appendChild(checkbox);
      label.appendChild(body);
      li.appendChild(label);
      el.stepsList.appendChild(li);
    });

    const aviso = view.aviso || "";
    const hasAlarm = aviso.includes("Señales de alarma") || aviso.includes("Warning signs");
    el.avisoHeading.textContent = strings.avisoTitle;
    el.avisoText.textContent = aviso;
    el.avisoBox.classList.toggle("is-hidden", !aviso);
    el.avisoBox.classList.toggle("aviso-box--alarm", hasAlarm);
  }

  async function toggleStep(stepIndex) {
    const doc = state.currentDoc;
    if (!doc) return;
    hideError();

    const strings = t();
    const prev = [...(doc.pasos_completados || [])];
    const nextSet = new Set(prev);
    if (nextSet.has(stepIndex)) {
      nextSet.delete(stepIndex);
    } else {
      nextSet.add(stepIndex);
    }
    const next = [...nextSet].sort((a, b) => a - b);

    doc.pasos_completados = next;
    renderResult();
    el.progressSync.textContent = strings.saving;

    try {
      const updated = await requestApi(
        "PUT",
        `/documentos/${encodeURIComponent(doc.doc_id)}/progreso?session_id=${encodeURIComponent(state.sessionId)}`,
        { pasos_completados: next }
      );
      doc.pasos_completados = updated.pasos_completados || next;
      el.progressSync.textContent = updated.progreso
        ? `${strings.saved} (${updated.progreso})`
        : strings.saved;
      renderResult();
      loadDocumentsHistory();
    } catch (err) {
      doc.pasos_completados = prev;
      el.progressSync.textContent = "";
      renderResult();
      showError(err.message);
    }
  }

  function playAudioUrl(url) {
    el.audioStatus.textContent = t().audioReady;
    el.audioWrap.classList.remove("is-hidden");
    el.audioPlayer.src = url;
    el.audioPlayer.play().catch(() => {
      // Browser may block autoplay; native controls stay visible.
    });
  }

  async function handleListen() {
    const doc = state.currentDoc;
    if (!doc) return;
    hideError();

    const strings = t();
    const cacheKey = `${doc.doc_id}:${state.activeDocLang}`;
    if (state.audioCache[cacheKey]) {
      playAudioUrl(state.audioCache[cacheKey]);
      return;
    }

    el.btnListen.disabled = true;
    el.listenBtnLabel.textContent = strings.listenLoading;

    try {
      const body = { session_id: state.sessionId, doc_id: doc.doc_id };
      if (state.activeDocLang !== (doc.idioma || "es")) {
        body.idioma = state.activeDocLang;
      }
      const res = await requestApi("POST", "/audio", body);
      state.audioCache[cacheKey] = res.audio_url;
      playAudioUrl(res.audio_url);
    } catch (err) {
      showError(err.message);
    } finally {
      el.btnListen.disabled = false;
      el.listenBtnLabel.textContent = t().listen;
    }
  }

  async function handleTranslate() {
    const doc = state.currentDoc;
    if (!doc) return;
    hideError();

    const targetLang = state.activeDocLang === "es" ? "en" : "es";
    if (state.translations[targetLang]) {
      state.activeDocLang = targetLang;
      el.audioWrap.classList.add("is-hidden");
      renderResult();
      return;
    }

    el.btnTranslate.disabled = true;
    el.translateBtnLabel.textContent = t().translating;

    try {
      const res = await requestApi("POST", "/traducir", {
        session_id: state.sessionId,
        doc_id: doc.doc_id,
        idioma_destino: targetLang,
      });
      state.translations[targetLang] = {
        tipo_documento: res.tipo_documento || "",
        resumen: res.resumen || "",
        pasos: Array.isArray(res.pasos) ? res.pasos : [],
        aviso: res.aviso || "",
      };
      state.activeDocLang = targetLang;
      el.audioWrap.classList.add("is-hidden");
      renderResult();
    } catch (err) {
      showError(err.message);
      renderResult();
    } finally {
      el.btnTranslate.disabled = false;
    }
  }

  async function handleViewPhoto() {
    const doc = state.currentDoc;
    if (!doc) return;
    hideError();
    el.btnViewPhoto.disabled = true;

    try {
      const fullDoc = await requestApi(
        "GET",
        `/documentos/${encodeURIComponent(doc.doc_id)}?session_id=${encodeURIComponent(state.sessionId)}`
      );
      if (!fullDoc.imagen_url) {
        throw new Error(t().errors.generic);
      }
      el.modalImage.src = fullDoc.imagen_url;
      el.photoModal.classList.remove("is-hidden");
      el.btnCloseModal.focus();
    } catch (err) {
      showError(err.message);
    } finally {
      el.btnViewPhoto.disabled = false;
    }
  }

  function closePhotoModal() {
    el.photoModal.classList.add("is-hidden");
    el.modalImage.removeAttribute("src");
  }

  function formatDate(isoString) {
    if (!isoString) return "";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString(state.uiLang === "en" ? "en-US" : "es-419", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  async function loadDocumentsHistory() {
    const strings = t();
    el.historyStatus.textContent = strings.loadingDocs;
    el.historyStatus.classList.remove("is-hidden");

    try {
      const res = await requestApi(
        "GET",
        `/documentos?session_id=${encodeURIComponent(state.sessionId)}`
      );
      const docs = Array.isArray(res.documentos) ? res.documentos : [];
      el.historyList.innerHTML = "";

      if (docs.length === 0) {
        el.historyStatus.textContent = strings.noDocs;
        el.historyStatus.classList.remove("is-hidden");
        return;
      }

      el.historyStatus.classList.add("is-hidden");
      docs.forEach((doc) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "history-item-btn";

        const left = document.createElement("span");
        const title = document.createElement("span");
        title.className = "history-item-title";
        const catIcon = (strings.categories[doc.categoria] || strings.categories.otro).split(" ")[0];
        title.textContent = `${catIcon} ${doc.tipo_documento || strings.categories.otro}`;

        const meta = document.createElement("span");
        meta.className = "history-item-meta";
        const total = Array.isArray(doc.pasos) ? doc.pasos.length : 0;
        const done = Array.isArray(doc.pasos_completados) ? doc.pasos_completados.length : 0;
        const dateText = formatDate(doc.creado_en);
        meta.textContent = [dateText, total > 0 ? strings.progressText(done, total) : ""]
          .filter(Boolean)
          .join(" · ");

        const arrow = document.createElement("span");
        arrow.className = "history-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";

        left.appendChild(title);
        left.appendChild(meta);
        btn.appendChild(left);
        btn.appendChild(arrow);
        btn.addEventListener("click", () => {
          hideError();
          openDocumentResult(doc);
        });

        li.appendChild(btn);
        el.historyList.appendChild(li);
      });
    } catch (err) {
      el.historyStatus.classList.add("is-hidden");
      showError(err.message);
    }
  }

  function bindEvents() {
    el.btnCloseError.addEventListener("click", hideError);

    el.langButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLang = btn.dataset.lang === "en" ? "en" : "es";
        state.uiLang = nextLang;
        localStorage.setItem(STORAGE_LANG, nextLang);
        applyUiLanguage();
        loadDocumentsHistory();
      });
    });

    el.btnUploadPhoto.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.fileInput.click();
      }
    });

    el.fileInput.addEventListener("change", (e) => {
      handlePhotoSelected(e.target.files && e.target.files[0]);
    });

    el.btnRefreshDocs.addEventListener("click", () => {
      hideError();
      loadDocumentsHistory();
    });

    el.btnNewDoc.addEventListener("click", () => {
      hideError();
      showView("home");
      loadDocumentsHistory();
    });

    el.btnRetryPhoto.addEventListener("click", () => {
      hideError();
      el.fileInput.click();
    });

    el.btnListen.addEventListener("click", handleListen);
    el.btnTranslate.addEventListener("click", handleTranslate);
    el.btnViewPhoto.addEventListener("click", handleViewPhoto);
    el.btnCloseModal.addEventListener("click", closePhotoModal);
    el.modalBackdrop.addEventListener("click", closePhotoModal);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.photoModal.classList.contains("is-hidden")) {
        closePhotoModal();
      }
    });
  }

  applyUiLanguage();
  bindEvents();
  loadDocumentsHistory();
})();
