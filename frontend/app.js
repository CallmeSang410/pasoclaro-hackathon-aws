(() => {
  "use strict";

  const API_URL = "https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com";
  const STORAGE_SESSION = "pasoclaro_session_id";
  const STORAGE_LANG = "claria_idioma";
  const STORAGE_THEME = "claria_theme";
  const STORAGE_SIZE = "claria_text_size";
  const MAX_IMAGE_DIM = 1800;
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
  const SIZE_ORDER = ["normal", "large", "xlarge"];

  const I18N = {
    es: {
      pageTitle: "ClarIA",
      skipLink: "Ir al contenido principal",
      navHome: "Inicio",
      navHelp: "Ayuda",
      navSettings: "Ajustes",
      homeHeading: "¿Qué documento quieres entender hoy?",
      homeSubtitle: "Fotografía, sube o pega cualquier receta, recibo, carta o trámite y te lo explico paso a paso.",
      cameraTitle: "Usar cámara",
      cameraSub: "Fotografiar papel",
      galleryTitle: "Subir imagen",
      gallerySub: "Galería o captura",
      dropPasteHtml: 'O arrastra una imagen aquí / pega una captura con <kbd>Ctrl</kbd> + <kbd>V</kbd>',
      docsHeading: "Mis documentos",
      refresh: "Actualizar",
      searchPlaceholder: "Buscar por nombre o resumen...",
      filters: {
        all: "Todos",
        pending: "Pendientes",
        salud: "Salud",
        tramite: "Trámite",
        formulario: "Formulario",
      },
      loadingDocs: "Cargando tus documentos...",
      noDocs: "Todavía no tienes documentos guardados. Sube o fotografía uno arriba.",
      noMatches: "No encontramos documentos con ese filtro.",
      scanHeading: "Analizando tu documento...",
      scanSteps: [
        "1. Mejorando nitidez de la foto",
        "2. Leyendo y reconstruyendo texto con IA",
        "3. Creando tus pasos claros",
      ],
      backHome: "Inicio",
      viewPhoto: "Ver foto",
      viewerHeading: "Documento original",
      viewerLoading: "Cargando documento...",
      enhanceDesk: "Nitidez",
      enhanceMob: "Mejorar nitidez",
      audioTitle: "Escuchar en voz alta",
      audioSub: "Voz clara y pausada",
      audioLoading: "Preparando voz...",
      audioPlaying: "Reproduciendo",
      audioPaused: "En pausa",
      speedSlow: "Lento 0.8x",
      speedNormal: "Normal 1.0x",
      stepProgress: (n, total) => `Paso ${n} de ${total}`,
      celebration: "¡Listo! Completaste todos los pasos",
      translate: "Traducir",
      translating: "Traduciendo...",
      whatsapp: "WhatsApp",
      print: "Imprimir",
      newDoc: "Nuevo documento",
      verifyBanner: "Parte del documento no se lee bien. Revisa los pasos marcados con ⚠️.",
      retryPhoto: "Intentar con otra foto",
      tabList: "Lista completa",
      tabFocus: "1 paso a la vez",
      speakStep: "🔊 Escuchar paso",
      focusMark: "✓ Marcar este paso como listo",
      focusDone: "✓ Paso completado (tocar para desmarcar)",
      prevStep: "← Anterior",
      nextStep: "Siguiente →",
      doneBadge: "Completado",
      avisoHeading: "Aviso importante",
      recentProgress: (d, t) => `${d} de ${t} pasos`,
      recentDone: "Completado",
      editDoc: "Editar",
      editDocAria: "Editar documento",
      simpleExplainHeading: "💡 En palabras sencillas",
      editStep: "✏️ Corregir",
      editStepAria: (n) => `Corregir paso ${n}`,
      personalNoteHeading: "📝 Nota personal",
      editModalTitle: "Editar documento",
      editCloseAria: "Cerrar edición",
      editTitleLabel: "Título del documento",
      editNoteLabel: "Nota personal (opcional)",
      editNotePlaceholder: "Ej. Comprar en farmacia del centro",
      editStepsLabel: "Pasos del documento",
      editStepAriaInput: (n) => `Texto del paso ${n}`,
      cancel: "Cancelar",
      saveChanges: "Guardar cambios",
      saving: "Guardando...",
      changesSaved: "Cambios guardados",
      titleRequired: "Escribe un título para el documento.",
      stepEmpty: "Ningún paso puede quedar vacío.",
      deleteDoc: "Eliminar documento",
      deleteDocAria: (title) => `Eliminar ${title}`,
      deleteModalTitle: "Eliminar documento",
      deleteCloseAria: "Cerrar confirmación",
      deleteConfirmMsg: (title) => `¿Seguro que quieres eliminar '${title}'? Esta acción no se puede deshacer.`,
      deleteConfirmBtn: "Sí, eliminar",
      deleting: "Eliminando...",
      docDeleted: "Documento eliminado",
      webcamTitle: "Usar cámara",
      webcamSnap: "📸 Tomar foto",
      webcamRetake: "Repetir",
      webcamAnalyze: "Analizar documento",
      webcamFile: "📁 Elegir archivo desde mi PC",
      webcamDenied: "No pudimos acceder a tu cámara web. Puedes elegir un archivo desde tu computadora.",
      helpTitle: "¿Cómo usar ClarIA?",
      helpClose: "Entendido",
      helpSteps: [
        "1. Sube, fotografía o pega tu papel: recetas médicas, recibos de luz, formularios o cartas oficiales.",
        "2. Sigue pasos claros a tu ritmo: usa la vista completa o 1 paso a la vez y marca lo que ya hiciste.",
        "3. Escucha, traduce o comparte: reproduce la voz pausada, cambia entre español e inglés o envía por WhatsApp.",
      ],
      settingsTitle: "Ajustes",
      setTheme: "Apariencia",
      themeLight: "☀️ Claro",
      themeDark: "🌙 Oscuro",
      setSize: "Tamaño de letra",
      sizeNormal: "Normal",
      sizeLarge: "Grande",
      sizeXLarge: "Extra grande",
      setLang: "Idioma",
      syncHeading: "Retomar en otro dispositivo",
      syncDesc: "Copia tu enlace de sesión para ver este mismo historial en tu celular o computadora:",
      syncCopy: "Copiar enlace",
      syncCopied: "Enlace de sesión copiado",
      syncImportLabel: "¿Traes un código o enlace desde otro dispositivo?",
      syncPlaceholder: "Pega aquí el enlace o código...",
      syncLoad: "Cargar",
      syncLoaded: "Historial cargado correctamente",
      syncInvalid: "Pega un enlace o código de sesión válido.",
      settingsDone: "Listo",
      categories: {
        salud: "💊 Salud",
        tramite: "📄 Trámite",
        formulario: "📝 Formulario",
        otro: "📄 Documento",
      },
      errors: {
        network: "No pudimos conectarnos con ClarIA. Revisa tu conexión e intenta de nuevo.",
        throttle: "Hay muchas solicitudes en este momento. Espera unos segundos.",
        badImage: "No pudimos leer esa imagen. Prueba con una foto JPEG o PNG.",
        tooLarge: "La foto supera los 4 MB incluso después de comprimirla.",
        generic: "Ocurrió un problema al procesar la solicitud.",
      },
    },
    en: {
      pageTitle: "ClarIA",
      skipLink: "Skip to main content",
      navHome: "Home",
      navHelp: "Help",
      navSettings: "Settings",
      homeHeading: "Which document do you want to understand today?",
      homeSubtitle: "Photograph, upload or paste any prescription, bill, notice or form and get simple step-by-step guidance.",
      cameraTitle: "Use camera",
      cameraSub: "Photograph paper",
      galleryTitle: "Upload image",
      gallerySub: "Gallery or screenshot",
      dropPasteHtml: 'Or drag an image here / paste a screenshot with <kbd>Ctrl</kbd> + <kbd>V</kbd>',
      docsHeading: "My documents",
      refresh: "Refresh",
      searchPlaceholder: "Search by title or summary...",
      filters: {
        all: "All",
        pending: "Pending",
        salud: "Health",
        tramite: "Procedure",
        formulario: "Form",
      },
      loadingDocs: "Loading your documents...",
      noDocs: "No saved documents yet. Upload or photograph one above.",
      noMatches: "No documents match that filter.",
      scanHeading: "Analyzing your document...",
      scanSteps: [
        "1. Improving photo sharpness",
        "2. Reading and reconstructing text with AI",
        "3. Creating clear steps for you",
      ],
      backHome: "Home",
      viewPhoto: "View photo",
      viewerHeading: "Original document",
      viewerLoading: "Loading document...",
      enhanceDesk: "Clarity",
      enhanceMob: "Enhance clarity",
      audioTitle: "Listen aloud",
      audioSub: "Clear and steady voice",
      audioLoading: "Preparing voice...",
      audioPlaying: "Playing",
      audioPaused: "Paused",
      speedSlow: "Slow 0.8x",
      speedNormal: "Normal 1.0x",
      stepProgress: (n, total) => `Step ${n} of ${total}`,
      celebration: "All done! You completed every step",
      translate: "Translate",
      translating: "Translating...",
      whatsapp: "WhatsApp",
      print: "Print",
      newDoc: "New document",
      verifyBanner: "Part of this document is hard to read. Check the steps marked with ⚠️.",
      retryPhoto: "Try another photo",
      tabList: "Full list",
      tabFocus: "1 step at a time",
      speakStep: "🔊 Listen to step",
      focusMark: "✓ Mark this step as done",
      focusDone: "✓ Step completed (tap to undo)",
      prevStep: "← Previous",
      nextStep: "Next →",
      doneBadge: "Completed",
      avisoHeading: "Important notice",
      recentProgress: (d, t) => `${d} of ${t} steps`,
      recentDone: "Completed",
      editDoc: "Edit",
      editDocAria: "Edit document",
      simpleExplainHeading: "💡 In simple words",
      editStep: "✏️ Edit",
      editStepAria: (n) => `Edit step ${n}`,
      personalNoteHeading: "📝 Personal note",
      editModalTitle: "Edit document",
      editCloseAria: "Close edit",
      editTitleLabel: "Document title",
      editNoteLabel: "Personal note (optional)",
      editNotePlaceholder: "E.g. Pick up at downtown pharmacy",
      editStepsLabel: "Document steps",
      editStepAriaInput: (n) => `Text for step ${n}`,
      cancel: "Cancel",
      saveChanges: "Save changes",
      saving: "Saving...",
      changesSaved: "Changes saved",
      titleRequired: "Please enter a title for the document.",
      stepEmpty: "No step can be left empty.",
      deleteDoc: "Delete document",
      deleteDocAria: (title) => `Delete ${title}`,
      deleteModalTitle: "Delete document",
      deleteCloseAria: "Close confirmation",
      deleteConfirmMsg: (title) => `Are you sure you want to delete '${title}'? This action cannot be undone.`,
      deleteConfirmBtn: "Yes, delete",
      deleting: "Deleting...",
      docDeleted: "Document deleted",
      webcamTitle: "Use camera",
      webcamSnap: "📸 Take photo",
      webcamRetake: "Retake",
      webcamAnalyze: "Analyze document",
      webcamFile: "📁 Choose a file from computer",
      webcamDenied: "Could not access your webcam. Choose an image file instead.",
      helpTitle: "How to use ClarIA",
      helpClose: "Got it",
      helpSteps: [
        "1. Upload, photograph or paste your paper: prescriptions, utility bills, forms or official letters.",
        "2. Follow clear steps at your pace: view the full list or 1 step at a time and check off progress.",
        "3. Listen, translate or share: play steady voice audio, switch Spanish/English or share via WhatsApp.",
      ],
      settingsTitle: "Settings",
      setTheme: "Appearance",
      themeLight: "☀️ Light",
      themeDark: "🌙 Dark",
      setSize: "Text size",
      sizeNormal: "Normal",
      sizeLarge: "Large",
      sizeXLarge: "Extra large",
      setLang: "Language",
      syncHeading: "Resume on another device",
      syncDesc: "Copy your session link to access this exact history on your phone or computer:",
      syncCopy: "Copy link",
      syncCopied: "Session link copied",
      syncImportLabel: "Bringing a link or code from another device?",
      syncPlaceholder: "Paste link or code here...",
      syncLoad: "Load",
      syncLoaded: "History loaded",
      syncInvalid: "Please paste a valid session link or code.",
      settingsDone: "Done",
      categories: {
        salud: "💊 Health",
        tramite: "📄 Procedure",
        formulario: "📝 Form",
        otro: "📄 Document",
      },
      errors: {
        network: "Could not connect to ClarIA. Check your internet connection and try again.",
        throttle: "Too many requests right now. Wait a few seconds and try again.",
        badImage: "Could not read that image. Try a JPEG or PNG photo.",
        tooLarge: "Photo exceeds 4 MB even after compression.",
        generic: "Something went wrong processing the request.",
      },
    },
  };

  const state = {
    sessionId: resolveSessionId(),
    uiLang: localStorage.getItem(STORAGE_LANG) === "en" ? "en" : "es",
    theme: localStorage.getItem(STORAGE_THEME) === "dark" ? "dark" : "light",
    textSize: SIZE_ORDER.includes(localStorage.getItem(STORAGE_SIZE)) ? localStorage.getItem(STORAGE_SIZE) : "normal",
    activeView: "home",
    allDocs: [],
    searchQuery: "",
    filterType: "all",
    currentDoc: null,
    activeDocLang: "es",
    translations: {},
    audioCache: {},
    slowAudio: false,
    stepMode: "list", // "list" | "focus"
    focusIndex: 0,
    scanTimer: null,
    scanThumbUrl: "",
    zoom: 1,
    rotation: 0,
    enhanced: false,
    webcamStream: null,
    webcamBlob: null,
    pendingDeleteDoc: null,
    editFocusStep: null,
  };

  const el = {
    skipLink: document.getElementById("skip-link"),
    btnBrandHome: document.getElementById("btn-brand-home"),
    deskNavHome: document.getElementById("desk-nav-home"),
    deskNavHelp: document.getElementById("desk-nav-help"),
    btnTextSize: document.getElementById("btn-text-size"),
    btnTheme: document.getElementById("btn-theme"),
    btnLang: document.getElementById("btn-lang"),
    btnSettingsTop: document.getElementById("btn-settings-top"),

    toastRegion: document.getElementById("toast-region"),
    viewHome: document.getElementById("view-home"),
    viewScanning: document.getElementById("view-scanning"),
    viewResult: document.getElementById("view-result"),

    homeHeading: document.getElementById("home-heading"),
    homeSubtitle: document.getElementById("home-subtitle"),
    cameraInput: document.getElementById("camera-input"),
    galleryInput: document.getElementById("gallery-input"),
    btnCamera: document.getElementById("btn-camera"),
    btnGallery: document.getElementById("btn-gallery"),
    cameraTitle: document.getElementById("camera-title"),
    cameraSub: document.getElementById("camera-sub"),
    galleryTitle: document.getElementById("gallery-title"),
    gallerySub: document.getElementById("gallery-sub"),
    dropPasteZone: document.getElementById("drop-paste-zone"),
    dropPasteText: document.getElementById("drop-paste-text"),

    docsHeading: document.getElementById("docs-heading"),
    btnRefresh: document.getElementById("btn-refresh"),
    refreshLabel: document.getElementById("refresh-label"),
    docsSearch: document.getElementById("docs-search"),
    filterChips: Array.from(document.querySelectorAll(".chip-btn")),
    docsEmptyMsg: document.getElementById("docs-empty-msg"),
    docsGrid: document.getElementById("docs-grid"),

    scanThumb: document.getElementById("scan-thumb"),
    scanHeading: document.getElementById("scan-heading"),
    scanStepsList: document.getElementById("scan-steps-list"),
    scanStep0: document.getElementById("scan-step-0"),
    scanStep1: document.getElementById("scan-step-1"),
    scanStep2: document.getElementById("scan-step-2"),

    audioCard: document.getElementById("audio-card"),
    btnAudioPlay: document.getElementById("btn-audio-play"),
    audioPlayIcon: document.getElementById("audio-play-icon"),
    audioTitle: document.getElementById("audio-title"),
    audioSubtitle: document.getElementById("audio-subtitle"),
    btnAudioSpeed: document.getElementById("btn-audio-speed"),
    audioProgressFill: document.getElementById("audio-progress-fill"),
    audioTime: document.getElementById("audio-time"),
    audioEq: document.getElementById("audio-eq"),
    audioPlayer: document.getElementById("audio-player"),

    viewerHeading: document.getElementById("viewer-heading"),
    deskViewerStatus: document.getElementById("desk-viewer-status"),
    deskViewerImg: document.getElementById("desk-viewer-img"),
    mobViewerStatus: document.getElementById("mob-viewer-status"),
    mobViewerImg: document.getElementById("mob-viewer-img"),
    btnEnhanceDesk: document.getElementById("btn-enhance-desk"),
    btnEnhanceMob: document.getElementById("btn-enhance-mob"),
    enhanceDeskLabel: document.getElementById("enhance-desk-label"),
    enhanceMobLabel: document.getElementById("enhance-mob-label"),
    photoModalTitle: document.getElementById("photo-modal-title"),

    btnBackHome: document.getElementById("btn-back-home"),
    backHomeLabel: document.getElementById("back-home-label"),
    resultCategory: document.getElementById("result-category"),
    btnViewPhotoMob: document.getElementById("btn-view-photo-mob"),
    viewPhotoLabel: document.getElementById("view-photo-label"),
    resultTitle: document.getElementById("result-title"),
    btnEditDoc: document.getElementById("btn-edit-doc"),
    editDocLabel: document.getElementById("edit-doc-label"),
    simpleExplainCard: document.getElementById("simple-explain-card"),
    simpleExplainHeading: document.getElementById("simple-explain-heading"),
    simpleExplainText: document.getElementById("simple-explain-text"),
    resultSummary: document.getElementById("result-summary"),
    docNoteCard: document.getElementById("doc-note-card"),
    docNoteLabel: document.getElementById("doc-note-label"),
    docNoteText: document.getElementById("doc-note-text"),
    docProgressWrap: document.getElementById("doc-progress-wrap"),
    progressLabel: document.getElementById("progress-label"),
    progressPct: document.getElementById("progress-pct"),
    progressTrack: document.getElementById("progress-track"),
    progressFill: document.getElementById("progress-fill"),
    celebrationCard: document.getElementById("celebration-card"),
    celebrationText: document.getElementById("celebration-text"),

    btnTranslate: document.getElementById("btn-translate"),
    translateLabel: document.getElementById("translate-label"),
    btnWhatsapp: document.getElementById("btn-whatsapp"),
    whatsappLabel: document.getElementById("whatsapp-label"),
    btnPrint: document.getElementById("btn-print"),
    printLabel: document.getElementById("print-label"),
    btnNewDoc: document.getElementById("btn-new-doc"),
    newDocLabel: document.getElementById("new-doc-label"),

    verifyBanner: document.getElementById("verify-banner"),
    verifyBannerText: document.getElementById("verify-banner-text"),
    otroFallback: document.getElementById("otro-fallback"),
    btnRetryPhoto: document.getElementById("btn-retry-photo"),
    retryPhotoLabel: document.getElementById("retry-photo-label"),
    viewModeSwitch: document.getElementById("view-mode-switch"),
    tabList: document.getElementById("tab-list"),
    tabFocus: document.getElementById("tab-focus"),
    focusContainer: document.getElementById("focus-container"),
    stepsList: document.getElementById("steps-list"),
    avisoCard: document.getElementById("aviso-card"),
    avisoHeading: document.getElementById("aviso-heading"),
    avisoText: document.getElementById("aviso-text"),
    btnDeleteDoc: document.getElementById("btn-delete-doc"),
    deleteDocLabel: document.getElementById("delete-doc-label"),

    mobNavHome: document.getElementById("mob-nav-home"),
    mobNavHelp: document.getElementById("mob-nav-help"),
    mobNavSettings: document.getElementById("mob-nav-settings"),
    mobHomeLabel: document.getElementById("mob-home-label"),
    mobHelpLabel: document.getElementById("mob-help-label"),
    mobSettingsLabel: document.getElementById("mob-settings-label"),

    webcamTitle: document.getElementById("webcam-title"),
    webcamError: document.getElementById("webcam-error"),
    webcamVideo: document.getElementById("webcam-video"),
    webcamPreview: document.getElementById("webcam-preview"),
    webcamGuide: document.getElementById("webcam-guide"),
    btnWebcamSnap: document.getElementById("btn-webcam-snap"),
    webcamConfirmRow: document.getElementById("webcam-confirm-row"),
    btnWebcamRetake: document.getElementById("btn-webcam-retake"),
    btnWebcamAnalyze: document.getElementById("btn-webcam-analyze"),
    btnWebcamFile: document.getElementById("btn-webcam-file"),

    helpTitle: document.getElementById("help-title"),
    helpSteps: document.getElementById("help-steps"),
    helpCloseBtn: document.getElementById("help-close-btn"),

    settingsTitle: document.getElementById("settings-title"),
    setThemeHeading: document.getElementById("set-theme-heading"),
    setSizeHeading: document.getElementById("set-size-heading"),
    setLangHeading: document.getElementById("set-lang-heading"),
    optThemeLight: document.getElementById("opt-theme-light"),
    optThemeDark: document.getElementById("opt-theme-dark"),
    optSizeNormal: document.getElementById("opt-size-normal"),
    optSizeLarge: document.getElementById("opt-size-large"),
    optSizeXLarge: document.getElementById("opt-size-xlarge"),
    optLangEs: document.getElementById("opt-lang-es"),
    optLangEn: document.getElementById("opt-lang-en"),
    syncHeading: document.getElementById("sync-heading"),
    syncDesc: document.getElementById("sync-desc"),
    syncLinkInput: document.getElementById("sync-link-input"),
    btnCopySession: document.getElementById("btn-copy-session"),
    syncImportLabel: document.getElementById("sync-import-label"),
    syncImportInput: document.getElementById("sync-import-input"),
    btnLoadSession: document.getElementById("btn-load-session"),
    settingsDoneBtn: document.getElementById("settings-done-btn"),

    editModalTitle: document.getElementById("edit-modal-title"),
    editCloseX: document.getElementById("edit-close-x"),
    editDocForm: document.getElementById("edit-doc-form"),
    editTitleLabel: document.getElementById("edit-title-label"),
    editTitleInput: document.getElementById("edit-title-input"),
    editNoteLabel: document.getElementById("edit-note-label"),
    editNoteInput: document.getElementById("edit-note-input"),
    editStepsGroup: document.getElementById("edit-steps-group"),
    editStepsHeading: document.getElementById("edit-steps-heading"),
    editStepsFields: document.getElementById("edit-steps-fields"),
    editCancelBtn: document.getElementById("edit-cancel-btn"),
    editSaveBtn: document.getElementById("edit-save-btn"),

    deleteModalTitle: document.getElementById("delete-modal-title"),
    deleteCloseX: document.getElementById("delete-close-x"),
    deleteModalDesc: document.getElementById("delete-modal-desc"),
    deleteCancelBtn: document.getElementById("delete-cancel-btn"),
    deleteConfirmBtn: document.getElementById("delete-confirm-btn"),
  };

  function resolveSessionId() {
    const params = new URLSearchParams(window.location.search);
    const incoming = (params.get("session") || "").trim();
    if (incoming && incoming.length <= 128) {
      localStorage.setItem(STORAGE_SESSION, incoming);
      window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash || ""}`);
      return incoming;
    }
    let id = localStorage.getItem(STORAGE_SESSION);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE_SESSION, id);
    }
    return id;
  }

  function extractSessionCode(raw) {
    const val = String(raw || "").trim();
    if (!val) return "";
    try {
      const url = new URL(val);
      const q = (url.searchParams.get("session") || "").trim();
      if (q && q.length <= 128) return q;
    } catch {
      // raw session string
    }
    const m = val.match(/session=([^&\s]+)/);
    if (m && m[1]) return decodeURIComponent(m[1]).slice(0, 128);
    return val.length <= 128 ? val : "";
  }

  function t() {
    return I18N[state.uiLang];
  }

  function showToast(msg, isError = false) {
    const node = document.createElement("div");
    node.className = `toast${isError ? " is-error" : ""}`;
    node.textContent = msg;
    el.toastRegion.appendChild(node);
    setTimeout(() => {
      node.remove();
    }, 3600);
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const dark = state.theme === "dark";
    el.btnTheme.textContent = dark ? "☀️" : "🌙";
    el.btnTheme.setAttribute("aria-pressed", String(dark));
    el.optThemeLight.classList.toggle("is-active", !dark);
    el.optThemeDark.classList.toggle("is-active", dark);
  }

  function applyTextSize() {
    document.documentElement.setAttribute("data-size", state.textSize);
    el.optSizeNormal.classList.toggle("is-active", state.textSize === "normal");
    el.optSizeLarge.classList.toggle("is-active", state.textSize === "large");
    el.optSizeXLarge.classList.toggle("is-active", state.textSize === "xlarge");
    el.btnTextSize.textContent =
      state.textSize === "normal" ? "A+" : state.textSize === "large" ? "A++" : "A+++";
  }

  function applyUiLanguage() {
    const s = t();
    document.documentElement.lang = state.uiLang;
    document.title = s.pageTitle;
    el.skipLink.textContent = s.skipLink;

    el.btnLang.textContent = state.uiLang.toUpperCase();
    el.optLangEs.classList.toggle("is-active", state.uiLang === "es");
    el.optLangEn.classList.toggle("is-active", state.uiLang === "en");

    el.deskNavHome.textContent = s.navHome;
    el.deskNavHelp.textContent = s.navHelp;
    el.mobHomeLabel.textContent = s.navHome;
    el.mobHelpLabel.textContent = s.navHelp;
    el.mobSettingsLabel.textContent = s.navSettings;

    el.homeHeading.textContent = s.homeHeading;
    el.homeSubtitle.textContent = s.homeSubtitle;
    el.cameraTitle.textContent = s.cameraTitle;
    el.cameraSub.textContent = s.cameraSub;
    el.galleryTitle.textContent = s.galleryTitle;
    el.gallerySub.textContent = s.gallerySub;
    el.dropPasteText.innerHTML = s.dropPasteHtml;

    el.docsHeading.textContent = s.docsHeading;
    el.refreshLabel.textContent = s.refresh;
    el.docsSearch.placeholder = s.searchPlaceholder;
    el.filterChips.forEach((chip) => {
      chip.textContent = s.filters[chip.dataset.filter] || chip.dataset.filter;
    });

    el.scanHeading.textContent = s.scanHeading;
    el.scanStep0.textContent = s.scanSteps[0];
    el.scanStep1.textContent = s.scanSteps[1];
    el.scanStep2.textContent = s.scanSteps[2];

    el.backHomeLabel.textContent = s.backHome;
    el.viewPhotoLabel.textContent = s.viewPhoto;
    el.editDocLabel.textContent = s.editDoc;
    el.btnEditDoc.setAttribute("aria-label", s.editDocAria);
    el.simpleExplainHeading.textContent = s.simpleExplainHeading;
    el.docNoteLabel.textContent = s.personalNoteHeading;
    el.deleteDocLabel.textContent = s.deleteDoc;
    el.viewerHeading.textContent = s.viewerHeading;
    el.photoModalTitle.textContent = s.viewerHeading;
    el.enhanceDeskLabel.textContent = s.enhanceDesk;
    el.enhanceMobLabel.textContent = s.enhanceMob;

    el.audioTitle.textContent = s.audioTitle;
    el.audioSubtitle.textContent = s.audioSub;
    el.celebrationText.textContent = s.celebration;
    el.translateLabel.textContent = s.translate;
    el.whatsappLabel.textContent = s.whatsapp;
    el.printLabel.textContent = s.print;
    el.newDocLabel.textContent = s.newDoc;
    el.tabList.textContent = s.tabList;
    el.tabFocus.textContent = s.tabFocus;
    el.retryPhotoLabel.textContent = s.retryPhoto;

    el.webcamTitle.textContent = s.webcamTitle;
    el.btnWebcamSnap.textContent = s.webcamSnap;
    el.btnWebcamRetake.textContent = s.webcamRetake;
    el.btnWebcamAnalyze.textContent = s.webcamAnalyze;
    el.btnWebcamFile.textContent = s.webcamFile;

    el.helpTitle.textContent = s.helpTitle;
    el.helpCloseBtn.textContent = s.helpClose;
    el.helpSteps.innerHTML = "";
    s.helpSteps.forEach((line) => {
      const li = document.createElement("li");
      const [lead, ...rest] = line.split(": ");
      const strong = document.createElement("strong");
      strong.textContent = `${lead}: `;
      li.appendChild(strong);
      li.appendChild(document.createTextNode(rest.join(": ")));
      el.helpSteps.appendChild(li);
    });

    el.settingsTitle.textContent = s.settingsTitle;
    el.setThemeHeading.textContent = s.setTheme;
    el.optThemeLight.textContent = s.themeLight;
    el.optThemeDark.textContent = s.themeDark;
    el.setSizeHeading.textContent = s.setSize;
    el.optSizeNormal.textContent = s.sizeNormal;
    el.optSizeLarge.textContent = s.sizeLarge;
    el.optSizeXLarge.textContent = s.sizeXLarge;
    el.setLangHeading.textContent = s.setLang;
    el.syncHeading.textContent = s.syncHeading;
    el.syncDesc.textContent = s.syncDesc;
    el.btnCopySession.textContent = s.syncCopy;
    el.syncImportLabel.textContent = s.syncImportLabel;
    el.syncImportInput.placeholder = s.syncPlaceholder;
    el.btnLoadSession.textContent = s.syncLoad;
    el.settingsDoneBtn.textContent = s.settingsDone;

    el.editModalTitle.textContent = s.editModalTitle;
    el.editCloseX.setAttribute("aria-label", s.editCloseAria);
    el.editTitleLabel.textContent = s.editTitleLabel;
    el.editNoteLabel.textContent = s.editNoteLabel;
    el.editNoteInput.placeholder = s.editNotePlaceholder;
    el.editStepsHeading.textContent = s.editStepsLabel;
    el.editCancelBtn.textContent = s.cancel;
    el.editSaveBtn.textContent = s.saveChanges;

    el.deleteModalTitle.textContent = s.deleteModalTitle;
    el.deleteCloseX.setAttribute("aria-label", s.deleteCloseAria);
    el.deleteCancelBtn.textContent = s.cancel;
    el.deleteConfirmBtn.textContent = s.deleteConfirmBtn;

    renderDocsList();
    if (state.currentDoc && state.activeView === "result") {
      renderResult();
    }
  }

  function showView(name) {
    state.activeView = name;
    el.viewHome.classList.toggle("is-hidden", name !== "home");
    el.viewScanning.classList.toggle("is-hidden", name !== "scanning");
    el.viewResult.classList.toggle("is-hidden", name !== "result");
    el.deskNavHome.classList.toggle("is-active", name === "home");
    el.mobNavHome.classList.toggle("is-active", name === "home");
  }

  function setScannerStep(idx) {
    const items = Array.from(el.scanStepsList.querySelectorAll(".scan-step"));
    items.forEach((li, i) => {
      li.classList.toggle("is-finished", i < idx);
      li.classList.toggle("is-current", i === idx);
    });
  }

  function startScanner(thumbUrl) {
    stopScanner();
    if (state.scanThumbUrl) {
      URL.revokeObjectURL(state.scanThumbUrl);
    }
    state.scanThumbUrl = thumbUrl;
    el.scanThumb.src = thumbUrl;
    setScannerStep(0);
    showView("scanning");
    let step = 0;
    state.scanTimer = setInterval(() => {
      step = Math.min(step + 1, 2);
      setScannerStep(step);
    }, 1800);
  }

  function stopScanner() {
    if (state.scanTimer) {
      clearInterval(state.scanTimer);
      state.scanTimer = null;
    }
  }

  async function requestApi(method, path, body = null) {
    const s = t();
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
      throw new Error(s.errors.network);
    }

    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(s.errors.throttle);
      }
      throw new Error(data.error || s.errors.generic);
    }
    return data;
  }

  function resizeAndEncodeJpeg(blobOrFile) {
    const s = t();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error(s.errors.badImage));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error(s.errors.badImage));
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

          let quality = 0.88;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);
          let base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
          let approxBytes = Math.floor((base64.length * 3) / 4);

          while (approxBytes >= MAX_IMAGE_BYTES && quality > 0.45) {
            quality = Number((quality - 0.08).toFixed(2));
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, "");
            approxBytes = Math.floor((base64.length * 3) / 4);
          }

          if (approxBytes >= MAX_IMAGE_BYTES) {
            reject(new Error(s.errors.tooLarge));
            return;
          }

          resolve(base64);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(blobOrFile);
    });
  }

  async function processImageBlob(blobOrFile) {
    if (!blobOrFile) return;
    startScanner(URL.createObjectURL(blobOrFile));

    try {
      const imagenBase64 = await resizeAndEncodeJpeg(blobOrFile);
      setScannerStep(1);
      const doc = await requestApi("POST", "/documentos", {
        session_id: state.sessionId,
        imagen_base64: imagenBase64,
        idioma: state.uiLang,
      });
      setScannerStep(2);
      stopScanner();
      openDocumentResult(doc);
      loadDocuments();
    } catch (err) {
      stopScanner();
      showView("home");
      showToast(err.message, true);
    } finally {
      el.cameraInput.value = "";
      el.galleryInput.value = "";
    }
  }

  function isMobileDevice() {
    return (
      window.matchMedia("(pointer: coarse)").matches ||
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
    );
  }

  function stopWebcam() {
    if (state.webcamStream) {
      state.webcamStream.getTracks().forEach((track) => track.stop());
      state.webcamStream = null;
    }
    el.webcamVideo.srcObject = null;
  }

  async function openCameraFlow() {
    if (isMobileDevice() || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.cameraInput.click();
      return;
    }

    state.webcamBlob = null;
    el.webcamError.classList.add("is-hidden");
    el.webcamVideo.classList.remove("is-hidden");
    el.webcamGuide.classList.remove("is-hidden");
    el.webcamPreview.classList.add("is-hidden");
    el.btnWebcamSnap.classList.remove("is-hidden");
    el.webcamConfirmRow.classList.add("is-hidden");
    openModal("webcam-modal");

    try {
      state.webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      el.webcamVideo.srcObject = state.webcamStream;
    } catch {
      el.webcamError.textContent = t().webcamDenied;
      el.webcamError.classList.remove("is-hidden");
      el.webcamVideo.classList.add("is-hidden");
      el.webcamGuide.classList.add("is-hidden");
      el.btnWebcamSnap.classList.add("is-hidden");
    }
  }

  function snapWebcam() {
    const v = el.webcamVideo;
    if (!v.videoWidth || !v.videoHeight) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        state.webcamBlob = blob;
        el.webcamPreview.src = URL.createObjectURL(blob);
        el.webcamVideo.classList.add("is-hidden");
        el.webcamGuide.classList.add("is-hidden");
        el.webcamPreview.classList.remove("is-hidden");
        el.btnWebcamSnap.classList.add("is-hidden");
        el.webcamConfirmRow.classList.remove("is-hidden");
      },
      "image/jpeg",
      0.92
    );
  }

  function formatAudioTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function stopAudioAndSpeech() {
    el.audioPlayer.pause();
    el.audioPlayer.removeAttribute("src");
    el.audioPlayIcon.textContent = "▶";
    el.audioProgressFill.style.width = "0%";
    el.audioTime.textContent = "0:00 / 0:00";
    el.audioEq.classList.remove("is-playing");
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakSingleStep(text) {
    if (!("speechSynthesis" in window)) {
      showToast(t().errors.generic, true);
      return;
    }
    window.speechSynthesis.cancel();
    const clean = String(text).replace("⚠️", "").trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = state.activeDocLang === "en" ? "en-US" : "es-MX";
    u.rate = state.slowAudio ? 0.85 : 0.95;
    window.speechSynthesis.speak(u);
  }

  function applyViewerState() {
    const transform = `scale(${state.zoom}) rotate(${state.rotation}deg)`;
    [el.deskViewerImg, el.mobViewerImg].forEach((img) => {
      img.style.transform = transform;
      img.classList.toggle("is-enhanced", state.enhanced);
    });
    el.btnEnhanceDesk.setAttribute("aria-pressed", String(state.enhanced));
    el.btnEnhanceMob.setAttribute("aria-pressed", String(state.enhanced));
  }

  function setViewerImages(url) {
    [
      [el.deskViewerImg, el.deskViewerStatus],
      [el.mobViewerImg, el.mobViewerStatus],
    ].forEach(([img, status]) => {
      if (url) {
        img.src = url;
        img.classList.remove("is-hidden");
        status.classList.add("is-hidden");
      } else {
        img.removeAttribute("src");
        img.classList.add("is-hidden");
        status.textContent = t().viewerLoading;
        status.classList.remove("is-hidden");
      }
    });
  }

  async function fetchDocumentPhoto(docId) {
    setViewerImages("");
    try {
      const full = await requestApi(
        "GET",
        `/documentos/${encodeURIComponent(docId)}?session_id=${encodeURIComponent(state.sessionId)}`
      );
      if (state.currentDoc && state.currentDoc.doc_id === docId && full.imagen_url) {
        setViewerImages(full.imagen_url);
      }
    } catch {
      el.deskViewerStatus.textContent = t().errors.generic;
      el.mobViewerStatus.textContent = t().errors.generic;
    }
  }

  function openDocumentResult(doc) {
    state.currentDoc = doc;
    state.activeDocLang = doc.idioma === "en" ? "en" : "es";
    state.translations = {
      [state.activeDocLang]: {
        tipo_documento: doc.tipo_documento || "",
        resumen: doc.resumen || "",
        explicacion_sencilla: doc.explicacion_sencilla || "",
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

    const pasos = state.translations[state.activeDocLang].pasos;
    const doneSet = new Set(doc.pasos_completados || []);
    const firstPending = pasos.findIndex((_, i) => !doneSet.has(i));
    state.focusIndex = firstPending >= 0 ? firstPending : 0;

    state.zoom = 1;
    state.rotation = 0;
    state.enhanced = false;
    applyViewerState();
    stopAudioAndSpeech();
    renderResult();
    showView("result");
    fetchDocumentPhoto(doc.doc_id);
  }

  function getActiveDocView() {
    if (!state.currentDoc) return null;
    return state.translations[state.activeDocLang] || {
      tipo_documento: state.currentDoc.tipo_documento || "",
      resumen: state.currentDoc.resumen || "",
      explicacion_sencilla: state.currentDoc.explicacion_sencilla || "",
      pasos: Array.isArray(state.currentDoc.pasos) ? state.currentDoc.pasos : [],
      aviso: state.currentDoc.aviso || "",
    };
  }

  function buildWhatsAppHref(view, notaPersonal = "") {
    const pasos = Array.isArray(view.pasos) ? view.pasos : [];
    const explain = String(view.explicacion_sencilla || view.resumen || "").trim();
    const lines = [
      `*ClarIA — ${view.tipo_documento || "Documento"}*`,
      explain ? `\n💡 ${explain}` : "",
      view.resumen && view.resumen.trim() !== explain ? `\n${view.resumen.trim()}` : "",
      notaPersonal ? `\n📝 ${notaPersonal}` : "",
      pasos.length ? "\n" + pasos.map((p, i) => `${i + 1}. ${p}`).join("\n") : "",
      view.aviso ? `\n_${view.aviso}_` : "",
    ];
    return `https://wa.me/?text=${encodeURIComponent(lines.filter(Boolean).join("\n"))}`;
  }

  function renderFocusCard(pasos, doneSet) {
    const s = t();
    if (state.focusIndex >= pasos.length) {
      state.focusIndex = Math.max(0, pasos.length - 1);
    }
    const idx = state.focusIndex;
    const txtVal = pasos[idx];
    const isDone = doneSet.has(idx);
    const isAlert = String(txtVal).includes("⚠️");

    el.focusContainer.innerHTML = "";
    const card = document.createElement("div");
    card.className = "focus-card";
    if (isDone) card.classList.add("is-done");
    else if (isAlert) card.classList.add("is-alert");

    const top = document.createElement("div");
    top.className = "focus-top";

    const num = document.createElement("span");
    num.className = "focus-num";
    num.textContent = `${isAlert ? "⚠️ " : ""}${s.stepProgress(idx + 1, pasos.length)}`;

    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.className = "speak-mini-btn";
    speakBtn.textContent = s.speakStep;
    speakBtn.addEventListener("click", () => speakSingleStep(txtVal));

    const topActions = document.createElement("div");
    topActions.className = "step-mini-actions";
    topActions.appendChild(speakBtn);
    if (isAlert) {
      const fixBtn = document.createElement("button");
      fixBtn.type = "button";
      fixBtn.className = "step-edit-mini-btn";
      fixBtn.textContent = s.editStep;
      fixBtn.setAttribute("aria-label", s.editStepAria(idx + 1));
      fixBtn.addEventListener("click", () => openEditModal(idx));
      topActions.appendChild(fixBtn);
    }

    top.appendChild(num);
    top.appendChild(topActions);

    const p = document.createElement("p");
    p.className = "focus-text";
    p.textContent = txtVal;

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "focus-check-btn";
    checkBtn.textContent = isDone ? s.focusDone : s.focusMark;
    checkBtn.addEventListener("click", () => toggleStep(idx));

    const nav = document.createElement("div");
    nav.className = "focus-nav";

    const prev = document.createElement("button");
    prev.type = "button";
    prev.className = "btn btn-outline";
    prev.textContent = s.prevStep;
    prev.disabled = idx === 0;
    prev.addEventListener("click", () => {
      if (state.focusIndex > 0) {
        state.focusIndex -= 1;
        renderResult();
      }
    });

    const next = document.createElement("button");
    next.type = "button";
    next.className = "btn btn-primary";
    next.textContent = s.nextStep;
    next.disabled = idx >= pasos.length - 1;
    next.addEventListener("click", () => {
      if (state.focusIndex < pasos.length - 1) {
        state.focusIndex += 1;
        renderResult();
      }
    });

    nav.appendChild(prev);
    nav.appendChild(next);
    card.appendChild(top);
    card.appendChild(p);
    card.appendChild(checkBtn);
    card.appendChild(nav);
    el.focusContainer.appendChild(card);
  }

  function renderResult() {
    const doc = state.currentDoc;
    const view = getActiveDocView();
    if (!doc || !view) return;

    const s = t();
    const pasos = Array.isArray(view.pasos) ? view.pasos : [];
    const doneSet = new Set(doc.pasos_completados || []);
    const isOtroEmpty = doc.categoria === "otro" && pasos.length === 0;

    const docTitle = view.tipo_documento || s.categories.otro;
    const personalNote = String(doc.nota_personal || "").trim();
    const simpleText = String(view.explicacion_sencilla || view.resumen || "").trim();
    const rawSummary = String(view.resumen || "").trim();
    el.resultCategory.textContent = s.categories[doc.categoria] || s.categories.otro;
    el.resultTitle.textContent = docTitle;
    el.simpleExplainHeading.textContent = s.simpleExplainHeading;
    el.simpleExplainText.textContent = simpleText;
    el.simpleExplainCard.classList.toggle("is-hidden", !simpleText);
    el.resultSummary.textContent = rawSummary && rawSummary !== simpleText ? rawSummary : "";
    el.resultSummary.classList.toggle("is-hidden", !(rawSummary && rawSummary !== simpleText));
    el.docNoteLabel.textContent = s.personalNoteHeading;
    el.docNoteText.textContent = personalNote;
    el.docNoteCard.classList.toggle("is-hidden", !personalNote);
    el.btnDeleteDoc.setAttribute("aria-label", s.deleteDocAria(docTitle));
    el.btnWhatsapp.href = buildWhatsAppHref(view, personalNote);

    const total = pasos.length;
    const doneCount = [...doneSet].filter((i) => i >= 0 && i < total).length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    const firstPending = pasos.findIndex((_, i) => !doneSet.has(i));
    const displayNum = firstPending >= 0 ? firstPending + 1 : total;

    el.docProgressWrap.classList.toggle("is-hidden", isOtroEmpty);
    el.audioCard.classList.toggle("is-hidden", isOtroEmpty);
    el.viewModeSwitch.classList.toggle("is-hidden", isOtroEmpty);
    el.otroFallback.classList.toggle("is-hidden", !isOtroEmpty);

    el.progressLabel.textContent = s.stepProgress(displayNum, total);
    el.progressPct.textContent = `${pct}%`;
    el.progressFill.style.width = `${pct}%`;
    el.progressTrack.setAttribute("aria-valuenow", String(pct));
    el.celebrationCard.classList.toggle("is-hidden", !(total > 0 && doneCount === total));

    el.btnAudioSpeed.textContent = state.slowAudio ? s.speedNormal : s.speedSlow;
    el.btnAudioSpeed.setAttribute("aria-pressed", String(state.slowAudio));
    el.translateLabel.textContent = s.translate;

    const hasWarningStep = pasos.some((step) => String(step).includes("⚠️"));
    const showVerifyBanner = doc.requiere_verificacion === true && hasWarningStep;
    el.verifyBannerText.textContent = s.verifyBanner;
    el.verifyBanner.classList.toggle("is-hidden", !showVerifyBanner);

    const isFocus = state.stepMode === "focus" && !isOtroEmpty && pasos.length > 0;
    el.tabList.classList.toggle("is-active", !isFocus);
    el.tabFocus.classList.toggle("is-active", isFocus);
    el.tabList.setAttribute("aria-selected", String(!isFocus));
    el.tabFocus.setAttribute("aria-selected", String(isFocus));

    el.focusContainer.classList.toggle("is-hidden", !isFocus);
    el.stepsList.classList.toggle("is-hidden", isOtroEmpty || isFocus);

    if (isFocus) {
      renderFocusCard(pasos, doneSet);
    }

    el.stepsList.innerHTML = "";
    pasos.forEach((stepText, idx) => {
      const isDone = doneSet.has(idx);
      const isActive = !isDone && idx === firstPending;
      const isAlert = String(stepText).includes("⚠️");

      const li = document.createElement("li");
      li.className = "step-card";
      if (isDone) li.classList.add("is-done");
      else if (isAlert) li.classList.add("is-alert");
      else if (isActive) li.classList.add("is-active");

      const main = document.createElement("div");
      main.className = "step-main";

      const num = document.createElement("span");
      num.className = "step-num";
      num.textContent = isAlert ? "⚠️" : String(idx + 1);

      const body = document.createElement("div");
      body.className = "step-body";

      if (isDone) {
        const badge = document.createElement("span");
        badge.className = "step-badge";
        badge.textContent = s.doneBadge;
        body.appendChild(badge);
      }

      const p = document.createElement("p");
      p.className = "step-text";
      p.textContent = stepText;
      body.appendChild(p);

      const miniActions = document.createElement("div");
      miniActions.className = "step-mini-actions no-print";

      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "speak-mini-btn";
      speakBtn.textContent = s.speakStep;
      speakBtn.addEventListener("click", () => speakSingleStep(stepText));
      miniActions.appendChild(speakBtn);

      if (isAlert) {
        const fixBtn = document.createElement("button");
        fixBtn.type = "button";
        fixBtn.className = "step-edit-mini-btn";
        fixBtn.textContent = s.editStep;
        fixBtn.setAttribute("aria-label", s.editStepAria(idx + 1));
        fixBtn.addEventListener("click", () => openEditModal(idx));
        miniActions.appendChild(fixBtn);
      }

      body.appendChild(miniActions);

      main.appendChild(num);
      main.appendChild(body);

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "step-check-btn";
      checkBtn.setAttribute(
        "aria-label",
        isDone ? `${s.doneBadge} ${idx + 1}` : `Marcar paso ${idx + 1} como completado`
      );
      checkBtn.setAttribute("aria-pressed", String(isDone));
      checkBtn.textContent = "✓";
      checkBtn.addEventListener("click", () => toggleStep(idx));

      li.appendChild(main);
      li.appendChild(checkBtn);
      el.stepsList.appendChild(li);
    });

    const aviso = view.aviso || "";
    el.avisoHeading.textContent = s.avisoHeading;
    el.avisoText.textContent = aviso;
    el.avisoCard.classList.toggle("is-hidden", !aviso);
  }

  async function toggleStep(idx) {
    const doc = state.currentDoc;
    if (!doc) return;

    const prev = [...(doc.pasos_completados || [])];
    const nextSet = new Set(prev);
    if (nextSet.has(idx)) nextSet.delete(idx);
    else nextSet.add(idx);
    const next = [...nextSet].sort((a, b) => a - b);

    doc.pasos_completados = next;
    renderResult();

    try {
      const updated = await requestApi(
        "PUT",
        `/documentos/${encodeURIComponent(doc.doc_id)}/progreso?session_id=${encodeURIComponent(state.sessionId)}`,
        { pasos_completados: next }
      );
      doc.pasos_completados = updated.pasos_completados || next;
      renderResult();
      loadDocuments();
    } catch (err) {
      doc.pasos_completados = prev;
      renderResult();
      showToast(err.message, true);
    }
  }

  async function handleAudioPlayPause() {
    const doc = state.currentDoc;
    if (!doc) return;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (el.audioPlayer.src && !el.audioPlayer.paused) {
      el.audioPlayer.pause();
      return;
    }
    if (el.audioPlayer.src && el.audioPlayer.paused) {
      el.audioPlayer.playbackRate = state.slowAudio ? 0.8 : 1.0;
      el.audioPlayer.play().catch(() => {});
      return;
    }

    const cacheKey = `${doc.doc_id}:${state.activeDocLang}`;
    if (state.audioCache[cacheKey]) {
      el.audioPlayer.src = state.audioCache[cacheKey];
      el.audioPlayer.playbackRate = state.slowAudio ? 0.8 : 1.0;
      el.audioPlayer.play().catch(() => {});
      return;
    }

    el.btnAudioPlay.disabled = true;
    el.audioSubtitle.textContent = t().audioLoading;
    try {
      const body = { session_id: state.sessionId, doc_id: doc.doc_id };
      if (state.activeDocLang !== (doc.idioma || "es")) {
        body.idioma = state.activeDocLang;
      }
      const res = await requestApi("POST", "/audio", body);
      state.audioCache[cacheKey] = res.audio_url;
      el.audioPlayer.src = res.audio_url;
      el.audioPlayer.playbackRate = state.slowAudio ? 0.8 : 1.0;
      await el.audioPlayer.play();
    } catch (err) {
      el.audioSubtitle.textContent = t().audioSub;
      showToast(err.message, true);
    } finally {
      el.btnAudioPlay.disabled = false;
    }
  }

  async function handleTranslate() {
    const doc = state.currentDoc;
    if (!doc) return;

    const targetLang = state.activeDocLang === "es" ? "en" : "es";
    if (state.translations[targetLang]) {
      state.activeDocLang = targetLang;
      stopAudioAndSpeech();
      renderResult();
      return;
    }

    el.btnTranslate.disabled = true;
    el.translateLabel.textContent = t().translating;
    try {
      const res = await requestApi("POST", "/traducir", {
        session_id: state.sessionId,
        doc_id: doc.doc_id,
        idioma_destino: targetLang,
      });
      state.translations[targetLang] = {
        tipo_documento: res.tipo_documento || "",
        resumen: res.resumen || "",
        explicacion_sencilla: res.explicacion_sencilla || "",
        pasos: Array.isArray(res.pasos) ? res.pasos : [],
        aviso: res.aviso || "",
      };
      state.activeDocLang = targetLang;
      stopAudioAndSpeech();
      renderResult();
    } catch (err) {
      showToast(err.message, true);
      renderResult();
    } finally {
      el.btnTranslate.disabled = false;
    }
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(state.uiLang === "en" ? "en-US" : "es-419", {
      day: "2-digit",
      month: "short",
    });
  }

  function renderDocsList() {
    const s = t();
    el.docsGrid.innerHTML = "";
    if (state.allDocs.length === 0) {
      el.docsEmptyMsg.textContent = s.noDocs;
      el.docsEmptyMsg.classList.remove("is-hidden");
      return;
    }

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.allDocs.filter((doc) => {
      const total = Array.isArray(doc.pasos) ? doc.pasos.length : 0;
      const done = Array.isArray(doc.pasos_completados) ? doc.pasos_completados.length : 0;
      if (state.filterType === "pending" && total > 0 && done >= total) return false;
      if (["salud", "tramite", "formulario"].includes(state.filterType) && doc.categoria !== state.filterType) {
        return false;
      }
      if (q) {
        const hay = `${doc.tipo_documento || ""} ${doc.resumen || ""} ${doc.nota_personal || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      el.docsEmptyMsg.textContent = s.noMatches;
      el.docsEmptyMsg.classList.remove("is-hidden");
      return;
    }

    el.docsEmptyMsg.classList.add("is-hidden");
    filtered.forEach((doc) => {
      const li = document.createElement("li");
      li.className = "doc-tile-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "doc-tile-btn";

      const catText = s.categories[doc.categoria] || s.categories.otro;
      const [catIcon, ...catLabelParts] = catText.split(" ");
      const displayTitle = doc.tipo_documento || catLabelParts.join(" ");

      const left = document.createElement("span");
      left.className = "doc-tile-left";

      const ico = document.createElement("span");
      ico.className = "doc-tile-ico";
      ico.setAttribute("aria-hidden", "true");
      ico.textContent = catIcon;

      const meta = document.createElement("span");
      meta.className = "doc-tile-meta";

      const title = document.createElement("span");
      title.className = "doc-tile-title";
      title.textContent = displayTitle;

      const sub = document.createElement("span");
      sub.className = "doc-tile-sub";
      sub.textContent = [formatDate(doc.creado_en), catLabelParts.join(" ")].filter(Boolean).join(" · ");

      meta.appendChild(title);
      meta.appendChild(sub);
      left.appendChild(ico);
      left.appendChild(meta);

      const total = Array.isArray(doc.pasos) ? doc.pasos.length : 0;
      const done = Array.isArray(doc.pasos_completados) ? doc.pasos_completados.length : 0;
      const isDone = total > 0 && done >= total;

      const pill = document.createElement("span");
      pill.className = `doc-tile-pill${isDone ? " is-done" : ""}`;
      pill.textContent = isDone
        ? `✓ ${s.recentDone}`
        : total > 0
          ? s.recentProgress(done, total)
          : catLabelParts.join(" ");

      btn.appendChild(left);
      btn.appendChild(pill);
      btn.addEventListener("click", () => openDocumentResult(doc));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "doc-tile-del";
      delBtn.setAttribute("aria-label", s.deleteDocAria(displayTitle));
      delBtn.textContent = "🗑️";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openDeleteModal(doc);
      });

      li.appendChild(btn);
      li.appendChild(delBtn);
      el.docsGrid.appendChild(li);
    });
  }

  async function loadDocuments() {
    el.docsEmptyMsg.textContent = t().loadingDocs;
    el.docsEmptyMsg.classList.remove("is-hidden");
    try {
      const res = await requestApi(
        "GET",
        `/documentos?session_id=${encodeURIComponent(state.sessionId)}`
      );
      state.allDocs = Array.isArray(res.documentos) ? res.documentos : [];
      renderDocsList();
    } catch (err) {
      el.docsEmptyMsg.classList.add("is-hidden");
      showToast(err.message, true);
    }
  }

  function updateSessionShareLink() {
    el.syncLinkInput.value = `${window.location.origin}${window.location.pathname}?session=${encodeURIComponent(state.sessionId)}`;
  }

  function openEditModal(focusStepIndex = null) {
    const doc = state.currentDoc;
    if (!doc) return;
    const s = t();
    state.editFocusStep = focusStepIndex;

    el.editTitleInput.value = doc.tipo_documento || "";
    el.editNoteInput.value = doc.nota_personal || "";
    el.editStepsFields.innerHTML = "";

    const pasos = Array.isArray(doc.pasos) ? doc.pasos : [];
    el.editStepsGroup.classList.toggle("is-hidden", pasos.length === 0);

    let targetStepArea = null;
    pasos.forEach((stepText, idx) => {
      const isAlert = String(stepText).includes("⚠️");
      const row = document.createElement("div");
      row.className = `edit-step-row${isAlert ? " is-alert" : ""}`;

      const num = document.createElement("span");
      num.className = "edit-step-num";
      num.textContent = isAlert ? "⚠️" : `${idx + 1}.`;

      const area = document.createElement("textarea");
      area.className = "form-textarea edit-step-input";
      area.rows = 2;
      area.maxLength = 1000;
      area.value = stepText;
      area.setAttribute("aria-label", s.editStepAriaInput(idx + 1));

      if (focusStepIndex === idx) {
        targetStepArea = area;
      }

      row.appendChild(num);
      row.appendChild(area);
      el.editStepsFields.appendChild(row);
    });

    openModal("edit-modal");
    if (targetStepArea) {
      targetStepArea.focus();
      targetStepArea.select();
    } else {
      el.editTitleInput.focus();
    }
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    const doc = state.currentDoc;
    if (!doc) return;
    const s = t();

    const tipo = el.editTitleInput.value.trim();
    if (!tipo) {
      showToast(s.titleRequired, true);
      el.editTitleInput.focus();
      return;
    }

    const nota = el.editNoteInput.value.trim();
    const stepInputs = Array.from(el.editStepsFields.querySelectorAll(".edit-step-input"));
    const payload = {
      session_id: state.sessionId,
      tipo_documento: tipo,
      nota_personal: nota,
    };

    if (stepInputs.length > 0) {
      const nextPasos = stepInputs.map((area) => area.value.trim());
      if (nextPasos.some((p) => !p)) {
        showToast(s.stepEmpty, true);
        return;
      }
      payload.pasos = nextPasos;
    }

    el.editSaveBtn.disabled = true;
    el.editSaveBtn.textContent = s.saving;
    try {
      const updated = await requestApi(
        "PUT",
        `/documentos/${encodeURIComponent(doc.doc_id)}?session_id=${encodeURIComponent(state.sessionId)}`,
        payload
      );
      state.currentDoc = updated;
      state.activeDocLang = updated.idioma === "en" ? "en" : "es";
      state.translations = {
        [state.activeDocLang]: {
          tipo_documento: updated.tipo_documento || "",
          resumen: updated.resumen || "",
          explicacion_sencilla: updated.explicacion_sencilla || "",
          pasos: Array.isArray(updated.pasos) ? updated.pasos : [],
          aviso: updated.aviso || "",
        },
      };
      delete state.audioCache[`${updated.doc_id}:es`];
      delete state.audioCache[`${updated.doc_id}:en`];
      stopAudioAndSpeech();

      const idxInList = state.allDocs.findIndex((d) => d.doc_id === updated.doc_id);
      if (idxInList >= 0) {
        state.allDocs[idxInList] = updated;
      }
      renderResult();
      renderDocsList();
      closeModal("edit-modal");
      showToast(s.changesSaved);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      el.editSaveBtn.disabled = false;
      el.editSaveBtn.textContent = t().saveChanges;
    }
  }

  function openDeleteModal(doc) {
    if (!doc) return;
    const s = t();
    state.pendingDeleteDoc = doc;
    const catText = s.categories[doc.categoria] || s.categories.otro;
    const displayTitle = doc.tipo_documento || catText.split(" ").slice(1).join(" ") || s.pageTitle;
    el.deleteModalDesc.textContent = s.deleteConfirmMsg(displayTitle);
    openModal("delete-modal");
    el.deleteCancelBtn.focus();
  }

  async function handleConfirmDelete() {
    const doc = state.pendingDeleteDoc;
    if (!doc) return;
    const s = t();

    el.deleteConfirmBtn.disabled = true;
    el.deleteConfirmBtn.textContent = s.deleting;
    try {
      await requestApi(
        "DELETE",
        `/documentos/${encodeURIComponent(doc.doc_id)}?session_id=${encodeURIComponent(state.sessionId)}`
      );
      state.allDocs = state.allDocs.filter((d) => d.doc_id !== doc.doc_id);
      delete state.audioCache[`${doc.doc_id}:es`];
      delete state.audioCache[`${doc.doc_id}:en`];

      const viewingDeleted = state.currentDoc && state.currentDoc.doc_id === doc.doc_id;
      closeModal("delete-modal");
      if (viewingDeleted) {
        state.currentDoc = null;
        stopAudioAndSpeech();
        showView("home");
      }
      renderDocsList();
      showToast(s.docDeleted);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      el.deleteConfirmBtn.disabled = false;
      el.deleteConfirmBtn.textContent = t().deleteConfirmBtn;
    }
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("is-hidden");
    if (id === "settings-modal") updateSessionShareLink();
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("is-hidden");
    if (id === "webcam-modal") {
      stopWebcam();
      state.webcamBlob = null;
    } else if (id === "delete-modal") {
      state.pendingDeleteDoc = null;
    } else if (id === "edit-modal") {
      state.editFocusStep = null;
    }
  }

  function setLanguage(lang) {
    state.uiLang = lang === "en" ? "en" : "es";
    localStorage.setItem(STORAGE_LANG, state.uiLang);
    applyUiLanguage();
  }

  function setTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    localStorage.setItem(STORAGE_THEME, state.theme);
    applyTheme();
  }

  function setTextSize(size) {
    state.textSize = SIZE_ORDER.includes(size) ? size : "normal";
    localStorage.setItem(STORAGE_SIZE, state.textSize);
    applyTextSize();
  }

  function goHome() {
    stopAudioAndSpeech();
    showView("home");
    loadDocuments();
  }

  function bindEvents() {
    el.btnBrandHome.addEventListener("click", goHome);
    el.deskNavHome.addEventListener("click", goHome);
    el.mobNavHome.addEventListener("click", goHome);
    el.btnBackHome.addEventListener("click", goHome);
    el.btnNewDoc.addEventListener("click", goHome);

    el.deskNavHelp.addEventListener("click", () => openModal("help-modal"));
    el.mobNavHelp.addEventListener("click", () => openModal("help-modal"));
    el.btnSettingsTop.addEventListener("click", () => openModal("settings-modal"));
    el.mobNavSettings.addEventListener("click", () => openModal("settings-modal"));

    el.btnTextSize.addEventListener("click", () => {
      const next = SIZE_ORDER[(SIZE_ORDER.indexOf(state.textSize) + 1) % SIZE_ORDER.length];
      setTextSize(next);
    });
    el.btnTheme.addEventListener("click", () => setTheme(state.theme === "light" ? "dark" : "light"));
    el.btnLang.addEventListener("click", () => setLanguage(state.uiLang === "es" ? "en" : "es"));

    el.btnCamera.addEventListener("click", openCameraFlow);
    el.btnGallery.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.galleryInput.click();
      }
    });

    el.cameraInput.addEventListener("change", (e) => processImageBlob(e.target.files?.[0]));
    el.galleryInput.addEventListener("change", (e) => processImageBlob(e.target.files?.[0]));

    el.btnWebcamSnap.addEventListener("click", snapWebcam);
    el.btnWebcamRetake.addEventListener("click", () => {
      state.webcamBlob = null;
      el.webcamPreview.classList.add("is-hidden");
      el.webcamVideo.classList.remove("is-hidden");
      el.webcamGuide.classList.remove("is-hidden");
      el.webcamConfirmRow.classList.add("is-hidden");
      el.btnWebcamSnap.classList.remove("is-hidden");
    });
    el.btnWebcamAnalyze.addEventListener("click", () => {
      const blob = state.webcamBlob;
      closeModal("webcam-modal");
      if (blob) processImageBlob(blob);
    });
    el.btnWebcamFile.addEventListener("click", () => {
      closeModal("webcam-modal");
      el.galleryInput.click();
    });

    el.dropPasteZone.addEventListener("click", () => el.galleryInput.click());
    el.dropPasteZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.galleryInput.click();
      }
    });
    el.dropPasteZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.dropPasteZone.classList.add("is-dragover");
    });
    el.dropPasteZone.addEventListener("dragleave", () => el.dropPasteZone.classList.remove("is-dragover"));
    el.dropPasteZone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.dropPasteZone.classList.remove("is-dragover");
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith("image/")) processImageBlob(file);
    });

    window.addEventListener("paste", (e) => {
      if (state.activeView !== "home") return;
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find((i) => i.type.startsWith("image/"));
      if (imgItem) {
        e.preventDefault();
        processImageBlob(imgItem.getAsFile());
      }
    });

    el.btnRefresh.addEventListener("click", loadDocuments);
    el.docsSearch.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderDocsList();
    });
    el.filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        state.filterType = chip.dataset.filter;
        el.filterChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle("is-active", active);
          c.setAttribute("aria-pressed", String(active));
        });
        renderDocsList();
      });
    });

    el.btnViewPhotoMob.addEventListener("click", () => openModal("photo-modal"));
    document.querySelectorAll("[data-zoom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const z = btn.dataset.zoom;
        if (z === "in") state.zoom = Math.min(3, Number((state.zoom + 0.3).toFixed(2)));
        else if (z === "out") state.zoom = Math.max(0.7, Number((state.zoom - 0.3).toFixed(2)));
        else if (z === "rotate") state.rotation = (state.rotation + 90) % 360;
        applyViewerState();
      });
    });
    document.querySelectorAll("[data-enhance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.enhanced = !state.enhanced;
        applyViewerState();
      });
    });

    el.tabList.addEventListener("click", () => {
      state.stepMode = "list";
      renderResult();
    });
    el.tabFocus.addEventListener("click", () => {
      state.stepMode = "focus";
      renderResult();
    });

    el.btnRetryPhoto.addEventListener("click", () => el.galleryInput.click());
    el.btnAudioPlay.addEventListener("click", handleAudioPlayPause);
    el.btnAudioSpeed.addEventListener("click", () => {
      state.slowAudio = !state.slowAudio;
      el.audioPlayer.playbackRate = state.slowAudio ? 0.8 : 1.0;
      el.btnAudioSpeed.textContent = state.slowAudio ? t().speedNormal : t().speedSlow;
      el.btnAudioSpeed.setAttribute("aria-pressed", String(state.slowAudio));
    });

    el.audioPlayer.addEventListener("play", () => {
      el.audioPlayIcon.textContent = "❚❚";
      el.audioSubtitle.textContent = t().audioPlaying;
      el.audioEq.classList.add("is-playing");
    });
    el.audioPlayer.addEventListener("pause", () => {
      el.audioPlayIcon.textContent = "▶";
      el.audioSubtitle.textContent = el.audioPlayer.ended ? t().audioSub : t().audioPaused;
      el.audioEq.classList.remove("is-playing");
    });
    el.audioPlayer.addEventListener("ended", () => {
      el.audioPlayIcon.textContent = "▶";
      el.audioSubtitle.textContent = t().audioSub;
      el.audioEq.classList.remove("is-playing");
    });
    el.audioPlayer.addEventListener("timeupdate", () => {
      const cur = el.audioPlayer.currentTime || 0;
      const dur = el.audioPlayer.duration || 0;
      el.audioTime.textContent = `${formatAudioTime(cur)} / ${formatAudioTime(dur)}`;
      el.audioProgressFill.style.width = dur > 0 ? `${Math.min(100, (cur / dur) * 100)}%` : "0%";
    });
    el.audioPlayer.addEventListener("loadedmetadata", () => {
      const dur = el.audioPlayer.duration || 0;
      el.audioTime.textContent = `0:00 / ${formatAudioTime(dur)}`;
    });

    el.btnTranslate.addEventListener("click", handleTranslate);
    el.btnPrint.addEventListener("click", () => window.print());
    el.btnEditDoc.addEventListener("click", () => openEditModal(null));
    el.editDocForm.addEventListener("submit", handleSaveEdit);
    el.btnDeleteDoc.addEventListener("click", () => openDeleteModal(state.currentDoc));
    el.deleteConfirmBtn.addEventListener("click", handleConfirmDelete);

    document.querySelectorAll("[data-close]").forEach((node) => {
      node.addEventListener("click", () => closeModal(node.dataset.close));
    });
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.addEventListener("click", () => setTheme(btn.dataset.setTheme));
    });
    document.querySelectorAll("[data-set-size]").forEach((btn) => {
      btn.addEventListener("click", () => setTextSize(btn.dataset.setSize));
    });
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => setLanguage(btn.dataset.setLang));
    });

    el.btnCopySession.addEventListener("click", async () => {
      updateSessionShareLink();
      try {
        await navigator.clipboard.writeText(el.syncLinkInput.value);
      } catch {
        el.syncLinkInput.select();
        document.execCommand("copy");
      }
      showToast(t().syncCopied);
    });

    el.btnLoadSession.addEventListener("click", () => {
      const code = extractSessionCode(el.syncImportInput.value);
      if (!code) {
        showToast(t().syncInvalid, true);
        return;
      }
      state.sessionId = code;
      localStorage.setItem(STORAGE_SESSION, code);
      updateSessionShareLink();
      el.syncImportInput.value = "";
      showToast(t().syncLoaded);
      loadDocuments();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        ["webcam-modal", "photo-modal", "help-modal", "settings-modal", "edit-modal", "delete-modal"].forEach(closeModal);
      } else if (state.activeView === "result" && state.stepMode === "focus") {
        const pasos = getActiveDocView()?.pasos || [];
        if (e.key === "ArrowLeft" && state.focusIndex > 0) {
          state.focusIndex -= 1;
          renderResult();
        } else if (e.key === "ArrowRight" && state.focusIndex < pasos.length - 1) {
          state.focusIndex += 1;
          renderResult();
        }
      }
    });
  }

  applyTheme();
  applyTextSize();
  applyUiLanguage();
  bindEvents();
  loadDocuments();
})();
