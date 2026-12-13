(() => {
  "use strict";

  const API_BASE_URL = "https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com";
  const MAX_UPLOAD_BYTES = 950 * 1024; // ~1 MB target for compressed JPEG
  const STORAGE_SESSION = "pasoclaro_session_id";
  const STORAGE_LAST_DOC = "pasoclaro_last_doc_id";
  const STORAGE_LARGE_TEXT = "pasoclaro_large_text";
  const STORAGE_HIGH_CONTRAST = "pasoclaro_high_contrast";

  const CATEGORY_LABELS = {
    salud: "Salud",
    tramite: "Trámite / Recibo",
    formulario: "Formulario",
    otro: "Documento",
  };

  const state = {
    sessionId: getOrCreateSessionId(),
    selectedImageBase64: "",
    selectedImageInfo: "",
    currentDoc: null,
    activeLang: "es",
    translations: {}, // { es: {...}, en: {...} }
    guidedIndex: 0,
    viewMode: "guided", // "guided" | "list"
    audioCache: {}, // key -> url
    busy: false,
  };

  const el = {
    navUpload: document.getElementById("nav-upload"),
    navHistory: document.getElementById("nav-history"),
    btnTextSize: document.getElementById("btn-text-size"),
    btnContrast: document.getElementById("btn-contrast"),
    globalAlert: document.getElementById("global-alert"),

    viewUpload: document.getElementById("view-upload"),
    viewResult: document.getElementById("view-result"),
    viewHistory: document.getElementById("view-history"),

    dropZone: document.getElementById("drop-zone"),
    fileInput: document.getElementById("file-input"),
    previewBox: document.getElementById("preview-box"),
    previewImg: document.getElementById("preview-img"),
    previewInfo: document.getElementById("preview-info"),
    btnClearFile: document.getElementById("btn-clear-file"),
    btnAnalyze: document.getElementById("btn-analyze"),
    uploadLoading: document.getElementById("upload-loading"),

    btnBackUpload: document.getElementById("btn-back-upload"),
    btnOpenHistory: document.getElementById("btn-open-history"),
    docCategory: document.getElementById("doc-category"),
    docLangBadge: document.getElementById("doc-lang-badge"),
    docUrgencyBadge: document.getElementById("doc-urgency-badge"),
    docTitle: document.getElementById("doc-title"),
    docSummary: document.getElementById("doc-summary"),
    docDeadlineBox: document.getElementById("doc-deadline-box"),
    docVerifyBox: document.getElementById("doc-verify-box"),
    docAvisoBox: document.getElementById("doc-aviso-box"),

    btnAudioDoc: document.getElementById("btn-audio-doc"),
    btnTranslate: document.getElementById("btn-translate"),
    btnViewPhoto: document.getElementById("btn-view-photo"),
    audioPlayerBox: document.getElementById("audio-player-box"),
    audioLabel: document.getElementById("audio-label"),
    audioPlayer: document.getElementById("audio-player"),

    progressLabel: document.getElementById("progress-label"),
    progressSaving: document.getElementById("progress-saving"),
    progressBarWrap: document.getElementById("progress-bar-wrap"),
    progressBarFill: document.getElementById("progress-bar-fill"),

    tabGuided: document.getElementById("tab-guided"),
    tabList: document.getElementById("tab-list"),
    guidedPanel: document.getElementById("guided-panel"),
    guidedStepNum: document.getElementById("guided-step-num"),
    guidedStepStatus: document.getElementById("guided-step-status"),
    guidedStepText: document.getElementById("guided-step-text"),
    btnToggleDone: document.getElementById("btn-toggle-done"),
    btnAudioStep: document.getElementById("btn-audio-step"),
    btnPrevStep: document.getElementById("btn-prev-step"),
    btnNextStep: document.getElementById("btn-next-step"),
    listPanel: document.getElementById("list-panel"),

    btnRefreshHistory: document.getElementById("btn-refresh-history"),
    historyLoading: document.getElementById("history-loading"),
    historyEmpty: document.getElementById("history-empty"),
    btnEmptyUpload: document.getElementById("btn-empty-upload"),
    historyList: document.getElementById("history-list"),

    photoModal: document.getElementById("photo-modal"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    modalImg: document.getElementById("modal-img"),
  };

  function getOrCreateSessionId() {
    let id = localStorage.getItem(STORAGE_SESSION);
    if (!id) {
      id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `pc-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
      localStorage.setItem(STORAGE_SESSION, id);
    }
    return id;
  }

  function showAlert(msg) {
    el.globalAlert.textContent = msg;
    el.globalAlert.classList.remove("is-hidden");
    el.globalAlert.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function clearAlert() {
    el.globalAlert.textContent = "";
    el.globalAlert.classList.add("is-hidden");
  }

  function switchView(name) {
    clearAlert();
    el.viewUpload.classList.toggle("is-hidden", name !== "upload");
    el.viewResult.classList.toggle("is-hidden", name !== "result");
    el.viewHistory.classList.toggle("is-hidden", name !== "history");

    el.navUpload.classList.toggle("is-active", name === "upload");
    el.navHistory.classList.toggle("is-active", name === "history");
    el.navUpload.setAttribute("aria-current", name === "upload" ? "page" : "false");
    el.navHistory.setAttribute("aria-current", name === "history" ? "page" : "false");
  }

  async function apiRequest(method, path, body = null) {
    const options = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body !== null) {
      options.body = JSON.stringify(body);
    }
    let resp;
    try {
      resp = await fetch(`${API_BASE_URL}${path}`, options);
    } catch {
      throw new Error("No pudimos conectarnos con el servicio. Revisa tu conexión a internet e intenta de nuevo.");
    }

    let data = {};
    try {
      data = await resp.json();
    } catch {
      data = {};
    }

    if (!resp.ok) {
      if (resp.status === 429) {
        throw new Error("Hay muchas solicitudes en este momento. Espera unos segundos e intenta de nuevo.");
      }
      throw new Error(data.error || `Ocurrió un error al procesar la solicitud (código ${resp.status}).`);
    }
    return data;
  }

  function compressImageToJpeg(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No pudimos leer la imagen seleccionada."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("El archivo seleccionado no es una imagen válida."));
        img.onload = () => {
          const maxSide = 1600;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            const scale = Math.min(maxSide / width, maxSide / height);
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

          let quality = 0.86;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          let approxBytes = Math.floor((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75);

          while (approxBytes > MAX_UPLOAD_BYTES && quality > 0.45) {
            quality -= 0.12;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            approxBytes = Math.floor((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75);
          }

          if (approxBytes > 3.5 * 1024 * 1024) {
            reject(new Error("La foto sigue siendo muy pesada. Prueba acercarte más o usar otra foto."));
            return;
          }

          resolve({
            dataUrl,
            bytes: approxBytes,
            width,
            height,
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleFileSelection(file) {
    if (!file) return;
    clearAlert();
    try {
      const compressed = await compressImageToJpeg(file);
      state.selectedImageBase64 = compressed.dataUrl;
      const kb = Math.max(1, Math.round(compressed.bytes / 1024));
      state.selectedImageInfo = `Foto lista (${compressed.width}x${compressed.height} px, ~${kb} KB)`;
      el.previewImg.src = compressed.dataUrl;
      el.previewInfo.textContent = state.selectedImageInfo;
      el.previewBox.classList.remove("is-hidden");
      el.btnAnalyze.disabled = false;
    } catch (err) {
      showAlert(err.message);
      clearSelectedFile();
    }
  }

  function clearSelectedFile() {
    state.selectedImageBase64 = "";
    state.selectedImageInfo = "";
    el.fileInput.value = "";
    el.previewImg.src = "";
    el.previewInfo.textContent = "";
    el.previewBox.classList.add("is-hidden");
    el.btnAnalyze.disabled = true;
  }

  async function analyzeDocument() {
    if (!state.selectedImageBase64 || state.busy) return;
    clearAlert();
    state.busy = true;
    el.btnAnalyze.disabled = true;
    el.uploadLoading.classList.remove("is-hidden");

    const idioma = document.querySelector('input[name="idioma"]:checked')?.value || "es";
    try {
      const doc = await apiRequest("POST", "/documentos", {
        session_id: state.sessionId,
        imagen_base64: state.selectedImageBase64,
        idioma,
      });
      loadDocumentIntoView(doc);
      clearSelectedFile();
    } catch (err) {
      showAlert(err.message);
      el.btnAnalyze.disabled = false;
    } finally {
      state.busy = false;
      el.uploadLoading.classList.add("is-hidden");
    }
  }

  function getActiveViewContent() {
    const doc = state.currentDoc;
    if (!doc) return null;
    return state.translations[state.activeLang] || {
      tipo_documento: doc.tipo_documento || "Documento",
      resumen: doc.resumen || "",
      pasos: Array.isArray(doc.pasos) ? doc.pasos : [],
      aviso: doc.aviso || "",
    };
  }

  function extractHighlights(doc, view) {
    const aviso = view.aviso || "";
    const pasos = view.pasos || [];
    const hasAlarm =
      aviso.includes("Señales de alarma") || aviso.includes("Warning signs");
    const dateMatch = pasos.join(" ").match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/);

    let urgencyText = "";
    if (hasAlarm) {
      urgencyText = state.activeLang === "en" ? "Urgent warning signs" : "Revisar señales de alarma";
    } else if (doc.requiere_verificacion) {
      urgencyText = state.activeLang === "en" ? "Check marked data" : "Confirmar datos dudosos";
    } else if (doc.categoria === "tramite" && dateMatch) {
      urgencyText = state.activeLang === "en" ? "Payment / deadline" : "Revisar fecha límite";
    }

    let deadlineText = "";
    if (doc.categoria === "tramite" && pasos.length > 0 && dateMatch) {
      deadlineText =
        state.activeLang === "en"
          ? `Important date detected: ${dateMatch[0]}`
          : `Fecha importante detectada en el documento: ${dateMatch[0]}`;
    }

    return { hasAlarm, urgencyText, deadlineText };
  }

  function loadDocumentIntoView(doc) {
    state.currentDoc = doc;
    state.activeLang = doc.idioma || "es";
    state.translations = {
      [state.activeLang]: {
        tipo_documento: doc.tipo_documento || "Documento",
        resumen: doc.resumen || "",
        pasos: Array.isArray(doc.pasos) ? doc.pasos : [],
        aviso: doc.aviso || "",
      },
    };
    if (doc.traducciones && typeof doc.traducciones === "object") {
      for (const [lang, t] of Object.entries(doc.traducciones)) {
        if (t && typeof t === "object") {
          state.translations[lang] = t;
        }
      }
    }

    const pasos = state.translations[state.activeLang].pasos;
    const doneSet = new Set(doc.pasos_completados || []);
    const firstPending = pasos.findIndex((_, idx) => !doneSet.has(idx));
    state.guidedIndex = firstPending >= 0 ? firstPending : 0;

    localStorage.setItem(STORAGE_LAST_DOC, doc.doc_id);
    el.audioPlayerBox.classList.add("is-hidden");
    el.audioPlayer.removeAttribute("src");
    renderResultView();
    switchView("result");
  }

  function renderResultView() {
    const doc = state.currentDoc;
    const view = getActiveViewContent();
    if (!doc || !view) return;

    const pasos = view.pasos || [];
    const doneSet = new Set(doc.pasos_completados || []);
    if (state.guidedIndex >= pasos.length) {
      state.guidedIndex = Math.max(0, pasos.length - 1);
    }

    el.docCategory.textContent = CATEGORY_LABELS[doc.categoria] || "Documento";
    el.docLangBadge.textContent = state.activeLang === "en" ? "English" : "Español";
    el.docTitle.textContent = view.tipo_documento || "Documento";
    el.docSummary.textContent = view.resumen || "";

    const { hasAlarm, urgencyText, deadlineText } = extractHighlights(doc, view);
    if (urgencyText) {
      el.docUrgencyBadge.textContent = urgencyText;
      el.docUrgencyBadge.classList.remove("is-hidden");
    } else {
      el.docUrgencyBadge.classList.add("is-hidden");
    }

    if (deadlineText) {
      el.docDeadlineBox.textContent = deadlineText;
      el.docDeadlineBox.classList.remove("is-hidden");
    } else {
      el.docDeadlineBox.classList.add("is-hidden");
    }

    el.docVerifyBox.classList.toggle("is-hidden", !doc.requiere_verificacion);
    el.docAvisoBox.textContent = view.aviso || "";
    el.docAvisoBox.classList.toggle("has-alarm", hasAlarm);

    el.btnTranslate.textContent =
      state.activeLang === "es" ? "🌐 Traducir al inglés" : "🌐 Ver en español";

    // Progress
    const total = pasos.length;
    const doneCount = [...doneSet].filter((i) => i >= 0 && i < total).length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    el.progressLabel.textContent =
      total > 0
        ? `Progreso: ${doneCount} de ${total} pasos hechos (${pct}%)`
        : "Este documento no tiene pasos por marcar.";
    el.progressBarFill.style.width = `${pct}%`;
    el.progressBarWrap.setAttribute("aria-valuenow", String(pct));

    const hasSteps = total > 0;
    el.guidedPanel.classList.toggle("is-hidden", !hasSteps || state.viewMode !== "guided");
    el.listPanel.classList.toggle("is-hidden", !hasSteps || state.viewMode !== "list");

    if (hasSteps) {
      renderGuidedStep(pasos, doneSet);
      renderListSteps(pasos, doneSet);
    }
  }

  function renderGuidedStep(pasos, doneSet) {
    const idx = state.guidedIndex;
    const isDone = doneSet.has(idx);
    el.guidedStepNum.textContent = `Paso ${idx + 1} de ${pasos.length}`;
    el.guidedStepText.textContent = pasos[idx];

    el.guidedStepStatus.textContent = isDone ? "Hecho" : "Pendiente";
    el.guidedStepStatus.classList.toggle("is-done", isDone);
    el.btnToggleDone.textContent = isDone ? "↺ Desmarcar paso" : "✓ Marcar como hecho";
    el.btnToggleDone.classList.toggle("btn-success", !isDone);
    el.btnToggleDone.classList.toggle("btn-secondary", isDone);

    el.btnPrevStep.disabled = idx === 0;
    el.btnNextStep.disabled = idx >= pasos.length - 1;
  }

  function renderListSteps(pasos, doneSet) {
    el.listPanel.innerHTML = "";
    pasos.forEach((stepText, idx) => {
      const isDone = doneSet.has(idx);
      const li = document.createElement("li");
      li.className = `step-item${isDone ? " is-done" : ""}`;

      const top = document.createElement("div");
      top.className = "step-item-top";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "step-checkbox";
      checkbox.id = `step-chk-${idx}`;
      checkbox.checked = isDone;
      checkbox.addEventListener("change", () => toggleStepDone(idx));

      const label = document.createElement("label");
      label.className = "step-item-label";
      label.setAttribute("for", checkbox.id);

      const numStrong = document.createElement("strong");
      numStrong.textContent = `Paso ${idx + 1}: `;
      const span = document.createElement("span");
      span.className = "step-item-text";
      span.textContent = stepText;

      label.appendChild(numStrong);
      label.appendChild(span);
      top.appendChild(checkbox);
      top.appendChild(label);

      const audioBtn = document.createElement("button");
      audioBtn.type = "button";
      audioBtn.className = "btn btn-secondary";
      audioBtn.textContent = "🔊 Escuchar este paso";
      audioBtn.addEventListener("click", () => playStepAudio(idx, stepText));

      li.appendChild(top);
      li.appendChild(audioBtn);
      el.listPanel.appendChild(li);
    });
  }

  async function toggleStepDone(idx) {
    const doc = state.currentDoc;
    if (!doc) return;
    clearAlert();

    const prev = [...(doc.pasos_completados || [])];
    const nextSet = new Set(prev);
    if (nextSet.has(idx)) {
      nextSet.delete(idx);
    } else {
      nextSet.add(idx);
    }
    const nextArr = [...nextSet].sort((a, b) => a - b);
    doc.pasos_completados = nextArr;
    renderResultView();
    el.progressSaving.textContent = "Guardando progreso...";

    try {
      const updated = await apiRequest(
        "PUT",
        `/documentos/${encodeURIComponent(doc.doc_id)}/progreso?session_id=${encodeURIComponent(state.sessionId)}`,
        { pasos_completados: nextArr }
      );
      doc.pasos_completados = updated.pasos_completados || nextArr;
      el.progressSaving.textContent = "Progreso guardado ✓";
      setTimeout(() => {
        if (el.progressSaving.textContent === "Progreso guardado ✓") {
          el.progressSaving.textContent = "";
        }
      }, 2200);
    } catch (err) {
      doc.pasos_completados = prev;
      el.progressSaving.textContent = "";
      renderResultView();
      showAlert(err.message);
    }
  }

  function showAudio(url, labelText) {
    el.audioLabel.textContent = labelText;
    el.audioPlayerBox.classList.remove("is-hidden");
    el.audioPlayer.src = url;
    el.audioPlayer.play().catch(() => {
      // Browser autoplay may require user to press play directly on controls
    });
  }

  async function playDocumentAudio() {
    const doc = state.currentDoc;
    if (!doc) return;
    clearAlert();

    const cacheKey = `doc:${doc.doc_id}:${state.activeLang}`;
    if (state.audioCache[cacheKey]) {
      showAudio(
        state.audioCache[cacheKey],
        `Audio de la guía completa (${state.activeLang === "en" ? "English" : "Español"}):`
      );
      return;
    }

    el.btnAudioDoc.disabled = true;
    const origLabel = el.btnAudioDoc.textContent;
    el.btnAudioDoc.textContent = "Preparando audio...";
    try {
      const res = await apiRequest("POST", "/audio", {
        session_id: state.sessionId,
        doc_id: doc.doc_id,
        idioma: state.activeLang,
      });
      state.audioCache[cacheKey] = res.audio_url;
      showAudio(
        res.audio_url,
        `Audio de la guía completa (${state.activeLang === "en" ? "English" : "Español"}):`
      );
    } catch (err) {
      showAlert(err.message);
    } finally {
      el.btnAudioDoc.disabled = false;
      el.btnAudioDoc.textContent = origLabel;
    }
  }

  async function playStepAudio(idx, stepText) {
    clearAlert();
    const cacheKey = `step:${state.currentDoc?.doc_id}:${state.activeLang}:${idx}`;
    if (state.audioCache[cacheKey]) {
      showAudio(state.audioCache[cacheKey], `Audio del paso ${idx + 1}:`);
      return;
    }

    el.btnAudioStep.disabled = true;
    try {
      const prefix = state.activeLang === "en" ? `Step ${idx + 1}: ` : `Paso ${idx + 1}: `;
      const res = await apiRequest("POST", "/audio", {
        texto: `${prefix}${stepText}`,
        idioma: state.activeLang,
      });
      state.audioCache[cacheKey] = res.audio_url;
      showAudio(res.audio_url, `Audio del paso ${idx + 1}:`);
    } catch (err) {
      showAlert(err.message);
    } finally {
      el.btnAudioStep.disabled = false;
    }
  }

  async function toggleTranslate() {
    const doc = state.currentDoc;
    if (!doc) return;
    clearAlert();

    const targetLang = state.activeLang === "es" ? "en" : "es";
    if (state.translations[targetLang]) {
      state.activeLang = targetLang;
      renderResultView();
      return;
    }

    el.btnTranslate.disabled = true;
    el.btnTranslate.textContent = "Traduciendo...";
    try {
      const res = await apiRequest("POST", "/traducir", {
        session_id: state.sessionId,
        doc_id: doc.doc_id,
        idioma_destino: targetLang,
      });
      state.translations[targetLang] = {
        tipo_documento: res.tipo_documento,
        resumen: res.resumen,
        pasos: res.pasos || [],
        aviso: res.aviso || "",
      };
      state.activeLang = targetLang;
      renderResultView();
    } catch (err) {
      showAlert(err.message);
      renderResultView();
    } finally {
      el.btnTranslate.disabled = false;
    }
  }

  async function openOriginalPhoto() {
    const doc = state.currentDoc;
    if (!doc) return;
    clearAlert();
    el.btnViewPhoto.disabled = true;
    try {
      const fresh = await apiRequest(
        "GET",
        `/documentos/${encodeURIComponent(doc.doc_id)}?session_id=${encodeURIComponent(state.sessionId)}`
      );
      if (!fresh.imagen_url) {
        throw new Error("No pudimos obtener la imagen original.");
      }
      el.modalImg.src = fresh.imagen_url;
      el.photoModal.classList.remove("is-hidden");
      el.btnCloseModal.focus();
    } catch (err) {
      showAlert(err.message);
    } finally {
      el.btnViewPhoto.disabled = false;
    }
  }

  function closeModal() {
    el.photoModal.classList.add("is-hidden");
    el.modalImg.removeAttribute("src");
  }

  async function loadHistory() {
    switchView("history");
    el.historyList.innerHTML = "";
    el.historyEmpty.classList.add("is-hidden");
    el.historyLoading.classList.remove("is-hidden");

    try {
      const res = await apiRequest(
        "GET",
        `/documentos?session_id=${encodeURIComponent(state.sessionId)}`
      );
      const docs = res.documentos || [];
      if (docs.length === 0) {
        el.historyEmpty.classList.remove("is-hidden");
        return;
      }

      docs.forEach((doc) => {
        const li = document.createElement("li");
        li.className = "history-card";

        const info = document.createElement("div");
        const badge = document.createElement("span");
        badge.className = "badge badge-category";
        badge.textContent = CATEGORY_LABELS[doc.categoria] || "Documento";

        const title = document.createElement("h3");
        title.textContent = doc.tipo_documento || "Documento";

        const totalPasos = Array.isArray(doc.pasos) ? doc.pasos.length : 0;
        const donePasos = Array.isArray(doc.pasos_completados) ? doc.pasos_completados.length : 0;
        const fecha = doc.creado_en
          ? new Date(doc.creado_en).toLocaleDateString("es-NI", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          : "";

        const meta = document.createElement("p");
        meta.className = "history-meta";
        meta.textContent = `${fecha ? fecha + " · " : ""}Progreso: ${donePasos}/${totalPasos} pasos`;

        info.appendChild(badge);
        info.appendChild(title);
        info.appendChild(meta);

        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "btn btn-primary";
        openBtn.textContent = "Continuar guía";
        openBtn.addEventListener("click", () => loadDocumentIntoView(doc));

        li.appendChild(info);
        li.appendChild(openBtn);
        el.historyList.appendChild(li);
      });
    } catch (err) {
      showAlert(err.message);
    } finally {
      el.historyLoading.classList.add("is-hidden");
    }
  }

  function applyA11yPreferences() {
    const large = localStorage.getItem(STORAGE_LARGE_TEXT) === "1";
    const contrast = localStorage.getItem(STORAGE_HIGH_CONTRAST) === "1";
    document.documentElement.classList.toggle("large-text", large);
    document.documentElement.classList.toggle("high-contrast", contrast);
    el.btnTextSize.setAttribute("aria-pressed", String(large));
    el.btnContrast.setAttribute("aria-pressed", String(contrast));
  }

  async function restoreLastDocumentIfAny() {
    const lastId = localStorage.getItem(STORAGE_LAST_DOC);
    if (!lastId) return;
    try {
      const doc = await apiRequest(
        "GET",
        `/documentos/${encodeURIComponent(lastId)}?session_id=${encodeURIComponent(state.sessionId)}`
      );
      if (doc && doc.doc_id) {
        loadDocumentIntoView(doc);
      }
    } catch {
      // Ignore if deleted or expired; user starts on upload view
    }
  }

  function bindEvents() {
    el.navUpload.addEventListener("click", () => switchView("upload"));
    el.navHistory.addEventListener("click", loadHistory);
    el.btnBackUpload.addEventListener("click", () => switchView("upload"));
    el.btnOpenHistory.addEventListener("click", loadHistory);
    el.btnRefreshHistory.addEventListener("click", loadHistory);
    el.btnEmptyUpload.addEventListener("click", () => switchView("upload"));

    el.btnTextSize.addEventListener("click", () => {
      const next = localStorage.getItem(STORAGE_LARGE_TEXT) !== "1";
      localStorage.setItem(STORAGE_LARGE_TEXT, next ? "1" : "0");
      applyA11yPreferences();
    });

    el.btnContrast.addEventListener("click", () => {
      const next = localStorage.getItem(STORAGE_HIGH_CONTRAST) !== "1";
      localStorage.setItem(STORAGE_HIGH_CONTRAST, next ? "1" : "0");
      applyA11yPreferences();
    });

    el.fileInput.addEventListener("change", (e) => handleFileSelection(e.target.files?.[0]));
    el.btnClearFile.addEventListener("click", clearSelectedFile);
    el.btnAnalyze.addEventListener("click", analyzeDocument);

    el.dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.dropZone.classList.add("is-dragover");
    });
    el.dropZone.addEventListener("dragleave", () => el.dropZone.classList.remove("is-dragover"));
    el.dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.dropZone.classList.remove("is-dragover");
      handleFileSelection(e.dataTransfer?.files?.[0]);
    });

    el.tabGuided.addEventListener("click", () => {
      state.viewMode = "guided";
      el.tabGuided.classList.add("is-active");
      el.tabList.classList.remove("is-active");
      el.tabGuided.setAttribute("aria-selected", "true");
      el.tabList.setAttribute("aria-selected", "false");
      renderResultView();
    });

    el.tabList.addEventListener("click", () => {
      state.viewMode = "list";
      el.tabList.classList.add("is-active");
      el.tabGuided.classList.remove("is-active");
      el.tabList.setAttribute("aria-selected", "true");
      el.tabGuided.setAttribute("aria-selected", "false");
      renderResultView();
    });

    el.btnToggleDone.addEventListener("click", () => toggleStepDone(state.guidedIndex));
    el.btnPrevStep.addEventListener("click", () => {
      if (state.guidedIndex > 0) {
        state.guidedIndex -= 1;
        renderResultView();
      }
    });
    el.btnNextStep.addEventListener("click", () => {
      const pasos = getActiveViewContent()?.pasos || [];
      if (state.guidedIndex < pasos.length - 1) {
        state.guidedIndex += 1;
        renderResultView();
      }
    });

    el.btnAudioDoc.addEventListener("click", playDocumentAudio);
    el.btnAudioStep.addEventListener("click", () => {
      const pasos = getActiveViewContent()?.pasos || [];
      const txt = pasos[state.guidedIndex];
      if (txt) playStepAudio(state.guidedIndex, txt);
    });
    el.btnTranslate.addEventListener("click", toggleTranslate);
    el.btnViewPhoto.addEventListener("click", openOriginalPhoto);

    el.btnCloseModal.addEventListener("click", closeModal);
    el.modalBackdrop.addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !el.photoModal.classList.contains("is-hidden")) {
        closeModal();
      }
    });
  }

  applyA11yPreferences();
  bindEvents();
  restoreLastDocumentIfAny();
})();
