(() => {
  "use strict";

  const API_URL = "https://vhq4j03nr5.execute-api.us-east-2.amazonaws.com";
  const GOOGLE_CLIENT_ID = "PEGA_AQUI_TU_GOOGLE_CLIENT_ID";
  const STORAGE_SESSION = "pasoclaro_session_id";
  const STORAGE_ANON_SESSION = "claria_anon_session_id";
  const STORAGE_LANG = "claria_idioma";
  const STORAGE_THEME = "claria_theme";
  const STORAGE_SIZE = "claria_text_size";
  const STORAGE_TUTORIAL_SEEN = "claria_tutorial_visto";
  const STORAGE_RESULT_TOUR_SEEN = "claria_tutorial_resultado_visto";
  const STORAGE_GOOGLE_USER = "claria_google_user";
  const MAX_IMAGE_DIM = 1800;
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
  const SIZE_ORDER = ["normal", "large", "xlarge"];
  const DARK_LUMINANCE_THRESHOLD = 52;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;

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
      scopeRibbon: "ClarIA está diseñada para leer recetas médicas, recibos, cartas y trámites cotidianos.",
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
      translatingDoc: (lang) => `Traduciendo el documento al ${lang === "en" ? "inglés" : "español"}...`,
      calendar: "Recordatorio",
      calendarSaved: "Recordatorio descargado para tu calendario",
      reminderModalTitle: "⏰ Crear recordatorio",
      reminderCloseAria: "Cerrar recordatorio",
      reminderTitleLabel: "¿Qué quieres recordar?",
      reminderDateLabel: "Fecha y hora",
      reminderHint: "Te avisaremos a esa hora mientras ClarIA esté abierta.",
      reminderSave: "Guardar recordatorio",
      reminderIcs: "Agregar a mi calendario",
      reminderSavedHeading: "Recordatorios guardados",
      reminderListHeading: "⏰ Mis recordatorios",
      reminderNeedDate: "Elige la fecha y la hora.",
      reminderPastDate: "Elige una fecha y hora que todavía no hayan pasado.",
      reminderNeedTitle: "Escribe qué quieres recordar.",
      reminderSavedToast: (when) => `Recordatorio guardado para el ${when}`,
      reminderNoNotif: "Te avisaremos dentro de ClarIA (las notificaciones del navegador están desactivadas).",
      reminderDelete: "Eliminar",
      reminderDeleteAria: (title) => `Eliminar recordatorio: ${title}`,
      reminderPast: "Ya pasó",
      reminderAlertTitle: "⏰ Recordatorio",
      reminderAlertCloseAria: "Cerrar aviso",
      reminderAlertOk: "Entendido",
      reminderAlertOpen: "Ver documento",
      reminderAlertText: (title, when) => `${title} (${when})`,
      whatsapp: "WhatsApp",
      print: "Imprimir",
      newDoc: "Nuevo documento",
      verifyBanner: "Parte del documento no se lee bien. Revisa los pasos marcados con ⚠️.",
      otroTitle: "⚠️ Este archivo no parece ser una receta, recibo o trámite cotidiano.",
      otroDesc: "ClarIA está pensada para documentos de texto del día a día; por eso, la interpretación podría no ser exacta o adecuada para este caso.",
      otroTip: "Intenta con una foto clara de una receta médica, factura de servicio, carta o formulario.",
      retryPhoto: "Intentar con otra foto",
      dictateLabel: "Dictar",
      dictateSearchAria: "Dictar búsqueda por voz",
      dictateNoteAria: "Dictar nota personal por voz",
      dictatingToast: "Escuchando... habla ahora",
      dictateErrorToast: "No pudimos escuchar el dictado. Revisa el permiso de micrófono.",
      setGoogleHeading: "Cuenta de Google (opcional)",
      setGoogleDesc: "Conecta tu cuenta para conservar tus documentos en cualquier dispositivo.",
      googleBtnLabel: "Continuar con Google",
      googleHeaderAria: "Continuar con Google",
      googleLogout: "Cerrar sesión",
      googleLogoutAria: "Cerrar sesión de Google",
      googleSignedIn: (name) => `Sesión conectada con ${name}`,
      googleSignedOut: "Sesión cerrada correctamente",
      accountModalTitle: "Conectar tu cuenta",
      accountModalDesc: "Escribe tu nombre y correo electrónico para guardar tus recetas y trámites en cualquier dispositivo.",
      accountNameLabel: "Tu nombre",
      accountNamePlaceholder: "Ej. María González",
      accountEmailLabel: "Tu correo electrónico",
      accountEmailPlaceholder: "Ej. maria@gmail.com",
      accountSubmitBtn: "Conectar cuenta",
      accountInvalidToast: "Escribe tu nombre y un correo electrónico válido.",
      resultTourBtn: "Guía",
      resultTourBtnAria: "Ver guía de resultados",
      resultWelcomeTitle: "¡Ya tienes tu guía lista!",
      resultWelcomeDesc: "¿Quieres que te enseñe rápido cómo escuchar tu documento, marcar los pasos y usar las herramientas de ayuda?",
      resTourVoiceBtn: "🔊 Escuchar guía de resultados",
      resTourVisualBtn: "👀 Leer guía sin voz",
      resTourSkipBtn: "Entendido, ir a mis pasos →",
      resultTourSteps: [
        {
          target: "#simple-explain-card",
          fallback: "#result-title",
          title: "1. En palabras sencillas",
          body: "Aquí tienes un resumen rápido de para qué sirve este documento o qué urgencia tiene.",
        },
        {
          target: "#audio-card",
          fallback: "#doc-progress-wrap",
          title: "2. Escuchar en voz alta (Lento 0.8x)",
          body: "Presiona Play si prefieres que ClarIA te lea toda la explicación y los pasos con voz pausada.",
        },
        {
          target: "#steps-list",
          fallback: "#focus-container",
          title: "3. Tus pasos y casillas de avance",
          body: "Lee cada instrucción y toca el círculo de la derecha cuando ya la hayas cumplido para llevar tu control.",
        },
        {
          target: "#view-mode-switch",
          fallback: "#steps-list",
          title: "4. Modo Enfoque (1 paso a la vez)",
          body: "Si ves muchos pasos juntos, toca aquí para ver uno solo en letra gigante.",
        },
        {
          target: "#desktop-viewer-card",
          fallback: "#btn-view-photo-mob",
          title: "5. Documento original (+, −, ↻, Nitidez)",
          body: "Aquí puedes acercar, girar o aclarar la foto original para revisar cualquier detalle.",
        },
        {
          target: "#result-actions-bar",
          fallback: "#btn-edit-doc",
          title: "6. Editar, Recordatorio y Compartir",
          body: "Puedes cambiar el nombre de la receta, crear un recordatorio, enviarla por WhatsApp o imprimirla en letra grande.",
        },
      ],
      replayTour: "Volver a ver la guía",
      welcomeTitle: "Bienvenido a ClarIA",
      welcomeDesc: "Te ayudo a entender recetas médicas, recibos de servicios, cartas y trámites en pasos sencillos y con lectura en voz alta.",
      welcomeVoiceBtn: "🔊 Iniciar guía con voz",
      welcomeVisualBtn: "👀 Iniciar guía sin voz",
      welcomeSkipBtn: "Ir directo a la aplicación →",
      tourSkip: "Saltar guía",
      tourPrev: "← Anterior",
      tourNext: "Siguiente →",
      tourDone: "¡Listo, empezar!",
      tourSteps: [
        {
          target: ".capture-grid",
          title: "1. Capturar o subir documento",
          body: "Toca Usar cámara (en celular o webcam en PC) o elige Subir imagen desde tu galería, archivos o pegando una captura.",
        },
        {
          target: "#scope-ribbon",
          title: "2. Entender y escuchar paso a paso",
          body: "ClarIA te resume el documento en palabras sencillas, ordena qué hacer paso a paso y te deja escucharlo cuando tú quieras.",
        },
        {
          target: ".docs-section",
          title: "3. Editar nombre, notas y avances",
          body: "En Mis documentos puedes cambiarle el título a cualquier receta o recibo, guardar notas personales, marcar avances o borrar los antiguos.",
        },
        {
          target: ".header-controls",
          title: "4. Personalizar vista y cuenta de Google",
          body: "Usa A+ para agrandar la letra, Sol o Luna para Modo Claro u Oscuro, ES o EN para idioma, y el botón de Google para conservar tu historial.",
        },
      ],
      darkTitle: "La foto parece muy oscura",
      darkDesc: "Si la foto tiene poca luz, algunas palabras pequeñas podrían costar más trabajo al leerlas. ¿Quieres tomar otra con más luz o enviarla así?",
      darkRetake: "📷 Tomar otra foto con más luz",
      darkSend: "Enviar de todos modos",
      darkCloseAria: "Cerrar aviso",
      tabList: "Lista completa",
      tabFocus: "1 paso a la vez",
      speakStep: "🔊 Escuchar paso",
      focusMark: "✓ Marcar este paso como listo",
      focusDone: "✓ Paso completado (tocar para desmarcar)",
      prevStep: "← Anterior",
      nextStep: "Siguiente →",
      doneBadge: "Completado",
      avisoHeading: "Aviso importante",
      askHeading: "💬 Pregúntale a ClarIA",
      askDesc: "Escribe o di una pregunta sobre este documento. ClarIA responde solo con lo que dice el papel.",
      askLabel: "Tu pregunta",
      askPlaceholder: {
        salud: "Ej. ¿Puedo tomar la metformina sin comida?",
        tramite: "Ej. ¿Hasta qué día puedo pagar?",
        formulario: "Ej. ¿Qué escribo en el campo de dirección?",
        otro: "Ej. ¿Qué tengo que hacer primero?",
      },
      askSubmit: "Preguntar",
      askThinking: "ClarIA está buscando la respuesta en tu documento...",
      askEmpty: "Escribe tu pregunta primero.",
      askMicAria: "Preguntar con la voz",
      askMicStopAria: "Dejar de escuchar",
      askListening: "🎙️ Escuchando... haz tu pregunta ahora.",
      askListeningShort: "Escuchando",
      askYouAsked: (q) => `Tu pregunta: «${q}»`,
      askAnswerHeading: "Respuesta de ClarIA",
      askListen: "Escuchar",
      askListenAria: "Escuchar la respuesta",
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
      scopeRibbon: "ClarIA is designed to read everyday prescriptions, utility bills, letters, and forms.",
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
      translatingDoc: (lang) => `Translating the document to ${lang === "en" ? "English" : "Spanish"}...`,
      calendar: "Reminder",
      calendarSaved: "Calendar reminder downloaded",
      reminderModalTitle: "⏰ Create reminder",
      reminderCloseAria: "Close reminder",
      reminderTitleLabel: "What do you want to remember?",
      reminderDateLabel: "Date and time",
      reminderHint: "We will remind you at that time while ClarIA is open.",
      reminderSave: "Save reminder",
      reminderIcs: "Add to my calendar",
      reminderSavedHeading: "Saved reminders",
      reminderListHeading: "⏰ My reminders",
      reminderNeedDate: "Choose the date and time.",
      reminderPastDate: "Choose a date and time that has not passed yet.",
      reminderNeedTitle: "Write what you want to remember.",
      reminderSavedToast: (when) => `Reminder saved for ${when}`,
      reminderNoNotif: "We will remind you inside ClarIA (browser notifications are turned off).",
      reminderDelete: "Delete",
      reminderDeleteAria: (title) => `Delete reminder: ${title}`,
      reminderPast: "Already passed",
      reminderAlertTitle: "⏰ Reminder",
      reminderAlertCloseAria: "Close notice",
      reminderAlertOk: "Got it",
      reminderAlertOpen: "Open document",
      reminderAlertText: (title, when) => `${title} (${when})`,
      whatsapp: "WhatsApp",
      print: "Print",
      newDoc: "New document",
      verifyBanner: "Part of this document is hard to read. Check the steps marked with ⚠️.",
      otroTitle: "⚠️ This file does not look like an everyday prescription, bill, or form.",
      otroDesc: "ClarIA is designed for everyday text documents, so the interpretation may not be accurate or suitable here.",
      otroTip: "Try a clear photo of a prescription, utility bill, official letter, or form.",
      retryPhoto: "Try another photo",
      dictateLabel: "Dictate",
      dictateSearchAria: "Dictate search by voice",
      dictateNoteAria: "Dictate personal note by voice",
      dictatingToast: "Listening... speak now",
      dictateErrorToast: "Could not hear voice input. Check microphone permissions.",
      setGoogleHeading: "Google Account (optional)",
      setGoogleDesc: "Sign in with Google to keep your documents across any device.",
      googleBtnLabel: "Continue with Google",
      googleHeaderAria: "Continue with Google",
      googleLogout: "Sign out",
      googleLogoutAria: "Sign out of Google",
      googleSignedIn: (name) => `Signed in as ${name}`,
      googleSignedOut: "Signed out",
      accountModalTitle: "Connect your account",
      accountModalDesc: "Enter your name and email address to save your prescriptions and documents across any device.",
      accountNameLabel: "Your name",
      accountNamePlaceholder: "E.g. Maria Gonzalez",
      accountEmailLabel: "Your email address",
      accountEmailPlaceholder: "E.g. maria@gmail.com",
      accountSubmitBtn: "Connect account",
      accountInvalidToast: "Please enter your name and a valid email address.",
      resultTourBtn: "Guide",
      resultTourBtnAria: "View results guide",
      resultWelcomeTitle: "Your guide is ready!",
      resultWelcomeDesc: "Would you like a quick tour on how to listen to your document, check off steps, and use the helper tools?",
      resTourVoiceBtn: "🔊 Listen to results guide",
      resTourVisualBtn: "👀 Read guide without voice",
      resTourSkipBtn: "Got it, go to my steps →",
      resultTourSteps: [
        {
          target: "#simple-explain-card",
          fallback: "#result-title",
          title: "1. In simple words",
          body: "Here is a quick summary of what this document is for or how urgent it is.",
        },
        {
          target: "#audio-card",
          fallback: "#doc-progress-wrap",
          title: "2. Listen aloud (Slow 0.8x)",
          body: "Press Play if you prefer ClarIA to read the full explanation and steps aloud in a steady voice.",
        },
        {
          target: "#steps-list",
          fallback: "#focus-container",
          title: "3. Your steps and progress checks",
          body: "Read each instruction and tap the circle on the right once completed to track your progress.",
        },
        {
          target: "#view-mode-switch",
          fallback: "#steps-list",
          title: "4. Focus Mode (1 step at a time)",
          body: "If many steps feel overwhelming, tap here to view one large step at a time.",
        },
        {
          target: "#desktop-viewer-card",
          fallback: "#btn-view-photo-mob",
          title: "5. Original document (+, −, ↻, Clarity)",
          body: "Here you can zoom in, rotate, or brighten the original photo to double-check any detail.",
        },
        {
          target: "#result-actions-bar",
          fallback: "#btn-edit-doc",
          title: "6. Edit, Reminder and Share",
          body: "You can rename the document, create a reminder, share on WhatsApp, or print in large text.",
        },
      ],
      replayTour: "Replay welcome guide",
      welcomeTitle: "Welcome to ClarIA",
      welcomeDesc: "I help you understand medical prescriptions, utility bills, letters, and forms in simple steps with voice playback.",
      welcomeVoiceBtn: "🔊 Start guide with voice",
      welcomeVisualBtn: "👀 Start guide without voice",
      welcomeSkipBtn: "Go straight to app →",
      tourSkip: "Skip guide",
      tourPrev: "← Previous",
      tourNext: "Next →",
      tourDone: "All set, start!",
      tourSteps: [
        {
          target: ".capture-grid",
          title: "1. Capture or upload document",
          body: "Tap Use camera on your phone or webcam on computer, or choose Upload image from gallery, files, or paste a screenshot.",
        },
        {
          target: "#scope-ribbon",
          title: "2. Understand and listen step by step",
          body: "ClarIA summarizes the document in simple words, orders clear steps, and lets you play voice audio whenever you choose.",
        },
        {
          target: ".docs-section",
          title: "3. Edit titles, notes, and progress",
          body: "In My documents you can rename any prescription or bill, save personal notes, check off progress, or delete old items.",
        },
        {
          target: ".header-controls",
          title: "4. Customize view and Google history",
          body: "Use A+ for larger text, Sun or Moon for Light or Dark mode, ES or EN for language, and Google to keep your history.",
        },
      ],
      darkTitle: "This photo looks very dark",
      darkDesc: "With very low light, small words can be harder to read. Would you like to take another photo with more light or send it anyway?",
      darkRetake: "📷 Take brighter photo",
      darkSend: "Send anyway",
      darkCloseAria: "Close warning",
      tabList: "Full list",
      tabFocus: "1 step at a time",
      speakStep: "🔊 Listen to step",
      focusMark: "✓ Mark this step as done",
      focusDone: "✓ Step completed (tap to undo)",
      prevStep: "← Previous",
      nextStep: "Next →",
      doneBadge: "Completed",
      avisoHeading: "Important notice",
      askHeading: "💬 Ask ClarIA",
      askDesc: "Type or say a question about this document. ClarIA only answers with what the paper says.",
      askLabel: "Your question",
      askPlaceholder: {
        salud: "E.g. Can I take metformin without food?",
        tramite: "E.g. What is the last day to pay?",
        formulario: "E.g. What do I write in the address field?",
        otro: "E.g. What should I do first?",
      },
      askSubmit: "Ask",
      askThinking: "ClarIA is looking for the answer in your document...",
      askEmpty: "Type your question first.",
      askMicAria: "Ask by voice",
      askMicStopAria: "Stop listening",
      askListening: "🎙️ Listening... ask your question now.",
      askListeningShort: "Listening",
      askYouAsked: (q) => `You asked: "${q}"`,
      askAnswerHeading: "ClarIA's answer",
      askListen: "Listen",
      askListenAria: "Listen to the answer",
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
    docTranslatingTo: null, // "es" | "en" while POST /traducir runs for the open document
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
    tutorialVoiceActive: false,
    tourActive: false,
    tourMode: "home",
    tourStep: 0,
    hadPriorHistory: false,
    pendingDarkUpload: null,
    activeRecognition: null,
    activeDictateTarget: null,
    askBusy: false,
    askRequestId: 0,
    askAnswer: null, // { pregunta, respuesta, idioma, traducciones: { es|en: { pregunta, respuesta } } }
    reminderAlertDocId: null,
    speakingNode: null,
    speechSessionId: 0,
    googleUser: loadStoredGoogleUser(),
    gisReady: false,
  };

  const el = {
    skipLink: document.getElementById("skip-link"),
    btnBrandHome: document.getElementById("btn-brand-home"),
    deskNavHome: document.getElementById("desk-nav-home"),
    deskNavHelp: document.getElementById("desk-nav-help"),
    btnTextSize: document.getElementById("btn-text-size"),
    btnTheme: document.getElementById("btn-theme"),
    btnLang: document.getElementById("btn-lang"),
    btnGoogleHeader: document.getElementById("btn-google-header"),
    headerUserChip: document.getElementById("header-user-chip"),
    headerUserAvatar: document.getElementById("header-user-avatar"),
    headerUserInitial: document.getElementById("header-user-initial"),
    headerUserName: document.getElementById("header-user-name"),
    btnGoogleLogoutHeader: document.getElementById("btn-google-logout-header"),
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
    scopeRibbonText: document.getElementById("scope-ribbon-text"),

    docsHeading: document.getElementById("docs-heading"),
    btnRefresh: document.getElementById("btn-refresh"),
    refreshLabel: document.getElementById("refresh-label"),
    docsSearch: document.getElementById("docs-search"),
    btnDictateSearch: document.getElementById("btn-dictate-search"),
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
    btnResultTour: document.getElementById("btn-result-tour"),
    resultTourLabel: document.getElementById("result-tour-label"),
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
    translateStatus: document.getElementById("translate-status"),
    btnCalendar: document.getElementById("btn-calendar"),
    remindersSection: document.getElementById("reminders-section"),
    remindersHeading: document.getElementById("reminders-heading"),
    remindersListHome: document.getElementById("reminders-list-home"),
    remindersListModal: document.getElementById("reminders-list-modal"),
    reminderModalTitle: document.getElementById("reminder-modal-title"),
    reminderCloseX: document.getElementById("reminder-close-x"),
    reminderForm: document.getElementById("reminder-form"),
    reminderTitleLabel: document.getElementById("reminder-title-label"),
    reminderTitleInput: document.getElementById("reminder-title-input"),
    reminderDateLabel: document.getElementById("reminder-date-label"),
    reminderDateInput: document.getElementById("reminder-date-input"),
    reminderHint: document.getElementById("reminder-hint"),
    reminderError: document.getElementById("reminder-error"),
    reminderCancelBtn: document.getElementById("reminder-cancel-btn"),
    reminderSaveBtn: document.getElementById("reminder-save-btn"),
    reminderIcsBtn: document.getElementById("reminder-ics-btn"),
    reminderIcsLabel: document.getElementById("reminder-ics-label"),
    reminderSavedWrap: document.getElementById("reminder-saved-wrap"),
    reminderSavedHeading: document.getElementById("reminder-saved-heading"),
    reminderAlertTitle: document.getElementById("reminder-alert-title"),
    reminderAlertCloseX: document.getElementById("reminder-alert-close-x"),
    reminderAlertText: document.getElementById("reminder-alert-text"),
    reminderAlertOk: document.getElementById("reminder-alert-ok"),
    reminderAlertOpen: document.getElementById("reminder-alert-open"),
    calendarLabel: document.getElementById("calendar-label"),
    btnWhatsapp: document.getElementById("btn-whatsapp"),
    whatsappLabel: document.getElementById("whatsapp-label"),
    btnPrint: document.getElementById("btn-print"),
    printLabel: document.getElementById("print-label"),
    btnNewDoc: document.getElementById("btn-new-doc"),
    newDocLabel: document.getElementById("new-doc-label"),

    verifyBanner: document.getElementById("verify-banner"),
    verifyBannerText: document.getElementById("verify-banner-text"),
    otroFallback: document.getElementById("otro-fallback"),
    otroTitle: document.getElementById("otro-title"),
    otroDesc: document.getElementById("otro-desc"),
    otroTip: document.getElementById("otro-tip"),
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
    askCard: document.getElementById("ask-card"),
    askHeading: document.getElementById("ask-heading"),
    askDesc: document.getElementById("ask-desc"),
    askLabel: document.getElementById("ask-label"),
    askForm: document.getElementById("ask-form"),
    askInput: document.getElementById("ask-input"),
    btnAskMic: document.getElementById("btn-ask-mic"),
    askMicLabel: document.getElementById("ask-mic-label"),
    btnAskSubmit: document.getElementById("btn-ask-submit"),
    askStatus: document.getElementById("ask-status"),
    askAnswer: document.getElementById("ask-answer"),
    askAnswerQuestion: document.getElementById("ask-answer-question"),
    askAnswerHeading: document.getElementById("ask-answer-heading"),
    askAnswerText: document.getElementById("ask-answer-text"),
    btnAskListen: document.getElementById("btn-ask-listen"),
    askListenLabel: document.getElementById("ask-listen-label"),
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
    btnReplayTourHelp: document.getElementById("btn-replay-tour-help"),
    replayTourHelpLabel: document.getElementById("replay-tour-help-label"),
    helpCloseBtn: document.getElementById("help-close-btn"),

    settingsTitle: document.getElementById("settings-title"),
    setThemeHeading: document.getElementById("set-theme-heading"),
    setSizeHeading: document.getElementById("set-size-heading"),
    setLangHeading: document.getElementById("set-lang-heading"),
    setGoogleHeading: document.getElementById("set-google-heading"),
    setGoogleDesc: document.getElementById("set-google-desc"),
    googleSigninSettings: document.getElementById("google-signin-settings"),
    googleBtnSettings: document.getElementById("google-btn-settings"),
    btnGoogleFallbackSettings: document.getElementById("btn-google-fallback-settings"),
    googleBtnSettingsLabel: document.getElementById("google-btn-settings-label"),
    googleProfileSettings: document.getElementById("google-profile-settings"),
    settingsUserAvatar: document.getElementById("settings-user-avatar"),
    settingsUserInitial: document.getElementById("settings-user-initial"),
    settingsUserName: document.getElementById("settings-user-name"),
    settingsUserEmail: document.getElementById("settings-user-email"),
    btnGoogleLogoutSettings: document.getElementById("btn-google-logout-settings"),
    btnReplayTourSettings: document.getElementById("btn-replay-tour-settings"),
    replayTourSettingsLabel: document.getElementById("replay-tour-settings-label"),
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
    btnDictateNote: document.getElementById("btn-dictate-note"),
    dictateNoteLabel: document.getElementById("dictate-note-label"),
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

    welcomeTitle: document.getElementById("welcome-title"),
    welcomeDesc: document.getElementById("welcome-desc"),
    btnWelcomeVoice: document.getElementById("btn-welcome-voice"),
    btnWelcomeVisual: document.getElementById("btn-welcome-visual"),
    btnWelcomeSkip: document.getElementById("btn-welcome-skip"),

    tourOverlay: document.getElementById("tour-overlay"),
    tourRing: document.getElementById("tour-ring"),
    tourCard: document.getElementById("tour-card"),
    tourProgress: document.getElementById("tour-progress"),
    tourStepTitle: document.getElementById("tour-step-title"),
    tourStepBody: document.getElementById("tour-step-body"),
    btnTourPrev: document.getElementById("btn-tour-prev"),
    btnTourNext: document.getElementById("btn-tour-next"),
    btnTourSkip: document.getElementById("btn-tour-skip"),

    darkModalTitle: document.getElementById("dark-modal-title"),
    darkCloseX: document.getElementById("dark-close-x"),
    darkPhotoThumb: document.getElementById("dark-photo-thumb"),
    darkModalDesc: document.getElementById("dark-modal-desc"),
    btnDarkRetake: document.getElementById("btn-dark-retake"),
    btnDarkSend: document.getElementById("btn-dark-send"),

    accountModalTitle: document.getElementById("account-modal-title"),
    accountModalDesc: document.getElementById("account-modal-desc"),
    accountConnectForm: document.getElementById("account-connect-form"),
    accountNameLabel: document.getElementById("account-name-label"),
    accountNameInput: document.getElementById("account-name-input"),
    accountEmailLabel: document.getElementById("account-email-label"),
    accountEmailInput: document.getElementById("account-email-input"),
    accountCancelBtn: document.getElementById("account-cancel-btn"),
    accountSubmitBtn: document.getElementById("account-submit-btn"),

    resultWelcomeTitle: document.getElementById("result-welcome-title"),
    resultWelcomeDesc: document.getElementById("result-welcome-desc"),
    btnResTourVoice: document.getElementById("btn-res-tour-voice"),
    btnResTourVisual: document.getElementById("btn-res-tour-visual"),
    btnResTourSkip: document.getElementById("btn-res-tour-skip"),
  };

  function loadStoredGoogleUser() {
    try {
      const raw = localStorage.getItem(STORAGE_GOOGLE_USER);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && parsed.sub ? parsed : null;
    } catch {
      return null;
    }
  }

  function resolveSessionId() {
    const params = new URLSearchParams(window.location.search);
    const incoming = (params.get("session") || "").trim();
    if (incoming && incoming.length <= 128) {
      localStorage.setItem(STORAGE_SESSION, incoming);
      window.history.replaceState({}, "", `${window.location.pathname}${window.location.hash || ""}`);
      return incoming;
    }
    const storedUser = loadStoredGoogleUser();
    if (storedUser?.sub) {
      const userSession = storedUser.sub.startsWith("user_") ? storedUser.sub : `google_${storedUser.sub}`;
      localStorage.setItem(STORAGE_SESSION, userSession);
      return userSession;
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
    el.scopeRibbonText.textContent = s.scopeRibbon;

    el.docsHeading.textContent = s.docsHeading;
    el.refreshLabel.textContent = s.refresh;
    el.docsSearch.placeholder = s.searchPlaceholder;
    el.btnDictateSearch.setAttribute("aria-label", s.dictateSearchAria);
    el.filterChips.forEach((chip) => {
      chip.textContent = s.filters[chip.dataset.filter] || chip.dataset.filter;
    });

    el.scanHeading.textContent = s.scanHeading;
    el.scanStep0.textContent = s.scanSteps[0];
    el.scanStep1.textContent = s.scanSteps[1];
    el.scanStep2.textContent = s.scanSteps[2];

    el.backHomeLabel.textContent = s.backHome;
    el.viewPhotoLabel.textContent = s.viewPhoto;
    el.resultTourLabel.textContent = s.resultTourBtn;
    el.btnResultTour.setAttribute("aria-label", s.resultTourBtnAria);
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
    el.calendarLabel.textContent = s.calendar;
    el.whatsappLabel.textContent = s.whatsapp;
    el.printLabel.textContent = s.print;
    el.newDocLabel.textContent = s.newDoc;
    el.tabList.textContent = s.tabList;
    el.tabFocus.textContent = s.tabFocus;
    el.otroTitle.textContent = s.otroTitle;
    el.otroDesc.textContent = s.otroDesc;
    el.otroTip.textContent = s.otroTip;
    el.retryPhotoLabel.textContent = s.retryPhoto;

    el.webcamTitle.textContent = s.webcamTitle;
    el.btnWebcamSnap.textContent = s.webcamSnap;
    el.btnWebcamRetake.textContent = s.webcamRetake;
    el.btnWebcamAnalyze.textContent = s.webcamAnalyze;
    el.btnWebcamFile.textContent = s.webcamFile;

    el.helpTitle.textContent = s.helpTitle;
    el.replayTourHelpLabel.textContent = s.replayTour;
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
    el.setGoogleHeading.textContent = s.setGoogleHeading;
    el.setGoogleDesc.textContent = s.setGoogleDesc;
    el.btnGoogleHeader.setAttribute("aria-label", s.googleHeaderAria);
    el.btnGoogleHeader.title = s.googleHeaderAria;
    el.btnGoogleLogoutHeader.setAttribute("aria-label", s.googleLogoutAria);
    el.googleBtnSettingsLabel.textContent = s.googleBtnLabel;
    el.btnGoogleLogoutSettings.textContent = s.googleLogout;
    el.syncHeading.textContent = s.syncHeading;
    el.syncDesc.textContent = s.syncDesc;
    el.btnCopySession.textContent = s.syncCopy;
    el.syncImportLabel.textContent = s.syncImportLabel;
    el.syncImportInput.placeholder = s.syncPlaceholder;
    el.btnLoadSession.textContent = s.syncLoad;
    el.replayTourSettingsLabel.textContent = s.replayTour;
    el.settingsDoneBtn.textContent = s.settingsDone;

    el.editModalTitle.textContent = s.editModalTitle;
    el.editCloseX.setAttribute("aria-label", s.editCloseAria);
    el.editTitleLabel.textContent = s.editTitleLabel;
    el.editNoteLabel.textContent = s.editNoteLabel;
    el.editNoteInput.placeholder = s.editNotePlaceholder;
    el.dictateNoteLabel.textContent = s.dictateLabel;
    el.btnDictateNote.setAttribute("aria-label", s.dictateNoteAria);
    el.editStepsHeading.textContent = s.editStepsLabel;
    el.editCancelBtn.textContent = s.cancel;
    el.editSaveBtn.textContent = s.saveChanges;

    el.deleteModalTitle.textContent = s.deleteModalTitle;
    el.deleteCloseX.setAttribute("aria-label", s.deleteCloseAria);
    el.deleteCancelBtn.textContent = s.cancel;
    el.deleteConfirmBtn.textContent = s.deleteConfirmBtn;

    el.welcomeTitle.textContent = s.welcomeTitle;
    el.welcomeDesc.textContent = s.welcomeDesc;
    el.btnWelcomeVoice.textContent = s.welcomeVoiceBtn;
    el.btnWelcomeVisual.textContent = s.welcomeVisualBtn;
    el.btnWelcomeSkip.textContent = s.welcomeSkipBtn;
    el.btnTourSkip.textContent = s.tourSkip;

    el.darkModalTitle.textContent = s.darkTitle;
    el.darkCloseX.setAttribute("aria-label", s.darkCloseAria);
    el.darkModalDesc.textContent = s.darkDesc;
    el.btnDarkRetake.textContent = s.darkRetake;
    el.btnDarkSend.textContent = s.darkSend;

    el.accountModalTitle.textContent = s.accountModalTitle;
    el.accountModalDesc.textContent = s.accountModalDesc;
    el.accountNameLabel.textContent = s.accountNameLabel;
    el.accountNameInput.placeholder = s.accountNamePlaceholder;
    el.accountEmailLabel.textContent = s.accountEmailLabel;
    el.accountEmailInput.placeholder = s.accountEmailPlaceholder;
    el.accountCancelBtn.textContent = s.cancel;
    el.accountSubmitBtn.textContent = s.accountSubmitBtn;

    el.resultWelcomeTitle.textContent = s.resultWelcomeTitle;
    el.resultWelcomeDesc.textContent = s.resultWelcomeDesc;
    el.btnResTourVoice.textContent = s.resTourVoiceBtn;
    el.btnResTourVisual.textContent = s.resTourVisualBtn;
    el.btnResTourSkip.textContent = s.resTourSkipBtn;

    applyAskTexts();
    applyReminderTexts();
    renderReminders();
    renderDocsList();
    if (state.currentDoc && state.activeView === "result") {
      renderResult();
    }
    if (state.tourActive) {
      renderTourStep(false);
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

          const sw = Math.max(1, Math.min(width, 96));
          const sh = Math.max(1, Math.min(height, 96));
          const sc = document.createElement("canvas");
          sc.width = sw;
          sc.height = sh;
          const sctx = sc.getContext("2d");
          sctx.drawImage(img, 0, 0, sw, sh);
          const px = sctx.getImageData(0, 0, sw, sh).data;
          let lumSum = 0;
          const count = px.length / 4;
          for (let i = 0; i < px.length; i += 4) {
            lumSum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          }
          const avgLuminance = count > 0 ? lumSum / count : 255;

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

          resolve({ base64, avgLuminance });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(blobOrFile);
    });
  }

  async function uploadEncodedImage(imagenBase64) {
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
  }

  async function processImageBlob(blobOrFile, skipDarkCheck = false) {
    if (!blobOrFile) return;
    const thumbUrl = URL.createObjectURL(blobOrFile);
    startScanner(thumbUrl);

    try {
      const { base64, avgLuminance } = await resizeAndEncodeJpeg(blobOrFile);
      if (!skipDarkCheck && avgLuminance < DARK_LUMINANCE_THRESHOLD) {
        stopScanner();
        showView("home");
        state.pendingDarkUpload = { base64, thumbUrl };
        el.darkPhotoThumb.src = thumbUrl;
        openModal("dark-photo-modal");
        return;
      }
      await uploadEncodedImage(base64);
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

  function setSpeakingNode(node) {
    if (state.speakingNode && state.speakingNode !== node) {
      state.speakingNode.classList.remove("is-speaking");
    }
    state.speakingNode = node || null;
    if (state.speakingNode) {
      state.speakingNode.classList.add("is-speaking");
    }
  }

  function stopAudioAndSpeech() {
    state.speechSessionId += 1;
    stopAskAudio();
    setSpeakingNode(null);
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

  function speakSingleStep(text, node = null) {
    if (!("speechSynthesis" in window)) {
      showToast(t().errors.generic, true);
      return;
    }
    state.speechSessionId += 1;
    const sid = state.speechSessionId;
    window.speechSynthesis.cancel();
    const clean = String(text).replace("⚠️", "").trim();
    if (!clean) return;
    setSpeakingNode(node);
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = state.activeDocLang === "en" ? "en-US" : "es-MX";
    u.rate = state.slowAudio ? 0.85 : 0.95;
    u.onend = () => {
      if (state.speechSessionId === sid) setSpeakingNode(null);
    };
    u.onerror = () => {
      if (state.speechSessionId === sid) setSpeakingNode(null);
    };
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
    resetAsk();
    translateSeq += 1; // a translation still running for the previous document must not touch this one
    setDocTranslating(null);
    renderResult();
    showView("result");
    fetchDocumentPhoto(doc.doc_id);
    if (state.activeDocLang !== state.uiLang) {
      translateDocTo(state.uiLang); // shown in the interface language (cached translation or POST /traducir)
    }
    if (
      !localStorage.getItem(STORAGE_RESULT_TOUR_SEEN) &&
      !state.hadPriorHistory &&
      !(doc.categoria === "otro" && pasos.length === 0)
    ) {
      openModal("result-welcome-modal");
    }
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
    speakBtn.addEventListener("click", () => speakSingleStep(txtVal, card));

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
    const isOtro = doc.categoria === "otro";
    const isOtroEmpty = isOtro && pasos.length === 0;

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
    el.otroFallback.classList.toggle("is-hidden", !isOtro);

    el.progressLabel.textContent = s.stepProgress(displayNum, total);
    el.progressPct.textContent = `${pct}%`;
    el.progressFill.style.width = `${pct}%`;
    el.progressTrack.setAttribute("aria-valuenow", String(pct));
    el.celebrationCard.classList.toggle("is-hidden", !(total > 0 && doneCount === total));

    el.btnAudioSpeed.textContent = state.slowAudio ? s.speedNormal : s.speedSlow;
    el.btnAudioSpeed.setAttribute("aria-pressed", String(state.slowAudio));
    el.translateLabel.textContent = state.docTranslatingTo ? s.translating : s.translate;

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
      li.dataset.stepIdx = String(idx);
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
      speakBtn.addEventListener("click", () => speakSingleStep(stepText, li));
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
    const markingDone = !nextSet.has(idx);
    if (markingDone) {
      nextSet.add(idx);
      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(40);
      }
    } else {
      nextSet.delete(idx);
    }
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

  function handleTranslate() {
    if (!state.currentDoc) return;
    translateDocTo(state.activeDocLang === "es" ? "en" : "es");
  }

  // Only the latest request may switch the document's language (fast ES/EN toggles, opening another document).
  let translateSeq = 0;

  function setDocTranslating(lang) {
    state.docTranslatingTo = lang;
    el.btnTranslate.disabled = Boolean(lang);
    el.translateLabel.textContent = lang ? t().translating : t().translate;
    el.translateStatus.textContent = lang ? t().translatingDoc(lang) : "";
    el.translateStatus.classList.toggle("is-hidden", !lang);
  }

  function showDocIn(lang) {
    state.activeDocLang = lang;
    stopAudioAndSpeech(); // the next "Escuchar" uses the voice of the language now shown
    renderResult();
    syncAskLanguage(); // question and answer of "Pregúntale a ClarIA" follow the document
  }

  // Same flow as the Traducir button, also used by the ES/EN header button and when a document is opened.
  // Translations are cached in state.translations and in the document object, so going back and forth between
  // languages (or reopening the document from "Mis documentos") never calls POST /traducir again.
  async function translateDocTo(targetLang) {
    const doc = state.currentDoc;
    if (!doc) return;
    const seq = ++translateSeq;
    setDocTranslating(null);
    if (state.activeDocLang === targetLang) {
      syncAskLanguage();
      return;
    }
    if (state.translations[targetLang]) {
      showDocIn(targetLang);
      return;
    }
    setDocTranslating(targetLang);
    try {
      const res = await requestApi("POST", "/traducir", {
        session_id: state.sessionId,
        doc_id: doc.doc_id,
        idioma_destino: targetLang,
      });
      const tr = {
        tipo_documento: res.tipo_documento || "",
        resumen: res.resumen || "",
        explicacion_sencilla: res.explicacion_sencilla || "",
        pasos: Array.isArray(res.pasos) ? res.pasos : [],
        aviso: res.aviso || "",
      };
      doc.traducciones = { ...(doc.traducciones || {}), [targetLang]: tr };
      if (state.currentDoc !== doc) return;
      state.translations[targetLang] = tr;
      if (seq === translateSeq) showDocIn(targetLang);
    } catch (err) {
      if (seq === translateSeq && state.currentDoc === doc) showToast(err.message, true);
    } finally {
      if (seq === translateSeq) {
        setDocTranslating(null);
        if (state.currentDoc === doc) renderResult();
      }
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
      return state.allDocs;
    } catch (err) {
      el.docsEmptyMsg.classList.add("is-hidden");
      showToast(err.message, true);
      return null;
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

      // Translations still valid after the edit (the backend clears them only when the title or steps change).
      if (updated.traducciones && typeof updated.traducciones === "object") {
        for (const [lang, tr] of Object.entries(updated.traducciones)) {
          if (tr && typeof tr === "object" && Array.isArray(tr.pasos)) state.translations[lang] = tr;
        }
      }

      const idxInList = state.allDocs.findIndex((d) => d.doc_id === updated.doc_id);
      if (idxInList >= 0) {
        state.allDocs[idxInList] = updated;
      }
      renderResult();
      renderDocsList();
      closeModal("edit-modal");
      showToast(s.changesSaved);
      if (state.activeDocLang !== state.uiLang) {
        translateDocTo(state.uiLang); // the edited text is shown again in the interface language
      }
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
      stopDictation();
    } else if (id === "dark-photo-modal") {
      if (state.pendingDarkUpload?.thumbUrl) {
        URL.revokeObjectURL(state.pendingDarkUpload.thumbUrl);
      }
      state.pendingDarkUpload = null;
    } else if (id === "result-welcome-modal") {
      localStorage.setItem(STORAGE_RESULT_TOUR_SEEN, "true");
      stopTutorialVoice();
    }
  }

  function stopTutorialVoice() {
    state.tutorialVoiceActive = false;
    stopTourAudio();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function decodeJwtPayload(token) {
    try {
      const parts = String(token || "").split(".");
      if (parts.length < 2) return null;
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      const bin = atob(padded);
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      const jsonStr = new TextDecoder("utf-8").decode(bytes);
      return JSON.parse(jsonStr);
    } catch {
      return null;
    }
  }

  function isGoogleConfigured() {
    return (
      Boolean(GOOGLE_CLIENT_ID) &&
      !GOOGLE_CLIENT_ID.startsWith("PEGA_AQUI") &&
      !GOOGLE_CLIENT_ID.startsWith("TU_GOOGLE_CLIENT_ID") &&
      GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com")
    );
  }

  function renderGoogleAccountUI() {
    const user = state.googleUser;
    const signedIn = Boolean(user && user.sub);
    el.btnGoogleHeader.classList.toggle("is-hidden", signedIn);
    el.headerUserChip.classList.toggle("is-hidden", !signedIn);
    el.googleSigninSettings.classList.toggle("is-hidden", signedIn);
    el.googleProfileSettings.classList.toggle("is-hidden", !signedIn);

    if (signedIn) {
      const displayName = user.name || user.email || "ClarIA";
      const initial = displayName.trim().charAt(0).toUpperCase() || "C";
      el.headerUserName.textContent = displayName.split(" ")[0];
      el.settingsUserName.textContent = displayName;
      el.settingsUserEmail.textContent = user.email || "";
      el.headerUserInitial.textContent = initial;
      el.settingsUserInitial.textContent = initial;
      if (user.picture) {
        el.headerUserAvatar.src = user.picture;
        el.headerUserAvatar.alt = displayName;
        el.headerUserAvatar.classList.remove("is-hidden");
        el.headerUserInitial.classList.add("is-hidden");
        el.settingsUserAvatar.src = user.picture;
        el.settingsUserAvatar.alt = displayName;
        el.settingsUserAvatar.classList.remove("is-hidden");
        el.settingsUserInitial.classList.add("is-hidden");
      } else {
        el.headerUserAvatar.removeAttribute("src");
        el.headerUserAvatar.classList.add("is-hidden");
        el.headerUserInitial.classList.remove("is-hidden");
        el.settingsUserAvatar.removeAttribute("src");
        el.settingsUserAvatar.classList.add("is-hidden");
        el.settingsUserInitial.classList.remove("is-hidden");
      }
    }
  }

  function markBothTutorialsIfReturning(docs) {
    if (Array.isArray(docs) && docs.length > 0) {
      state.hadPriorHistory = true;
      localStorage.setItem(STORAGE_TUTORIAL_SEEN, "true");
      localStorage.setItem(STORAGE_RESULT_TOUR_SEEN, "true");
      stopTutorialVoice();
      closeModal("welcome-modal");
      closeModal("result-welcome-modal");
      if (state.tourActive) {
        finishTour();
      }
      return true;
    }
    return false;
  }

  async function applyConnectedAccount(user, nextSessionId) {
    const currentStored = localStorage.getItem(STORAGE_SESSION);
    if (currentStored && !currentStored.startsWith("google_") && !currentStored.startsWith("user_")) {
      localStorage.setItem(STORAGE_ANON_SESSION, currentStored);
    }
    state.googleUser = user;
    localStorage.setItem(STORAGE_GOOGLE_USER, JSON.stringify(user));

    state.sessionId = nextSessionId;
    localStorage.setItem(STORAGE_SESSION, nextSessionId);
    renderGoogleAccountUI();
    updateSessionShareLink();
    closeModal("account-modal");
    closeModal("settings-modal");
    showToast(t().googleSignedIn(user.name));

    const docs = await loadDocuments();
    markBothTutorialsIfReturning(docs);
  }

  async function handleGoogleCredential(response) {
    const payload = decodeJwtPayload(response?.credential);
    if (!payload || !payload.sub) {
      showToast(t().errors.generic, true);
      return;
    }
    const user = {
      mode: "google",
      sub: String(payload.sub),
      name: String(payload.name || payload.email || "Usuario Google"),
      email: String(payload.email || ""),
      picture: String(payload.picture || ""),
    };
    await applyConnectedAccount(user, `google_${user.sub}`);
  }

  async function handleEmailAccountSubmit(e) {
    e.preventDefault();
    const name = el.accountNameInput.value.trim();
    const email = el.accountEmailInput.value.trim().toLowerCase();
    if (!name || !email || !email.includes("@")) {
      showToast(t().accountInvalidToast, true);
      return;
    }
    let encoded;
    try {
      encoded = btoa(email).replace(/=/g, "");
    } catch {
      encoded = btoa(unescape(encodeURIComponent(email))).replace(/=/g, "");
    }
    const sessionId = `user_${encoded}`.slice(0, 128);
    const user = {
      mode: "email",
      sub: sessionId,
      name,
      email,
      picture: "",
    };
    el.accountConnectForm.reset();
    await applyConnectedAccount(user, sessionId);
  }

  async function handleGoogleLogout() {
    state.googleUser = null;
    state.hadPriorHistory = false;
    localStorage.removeItem(STORAGE_GOOGLE_USER);
    try {
      window.google?.accounts?.id?.disableAutoSelect?.();
    } catch {
      // ignore
    }
    let fallbackId = localStorage.getItem(STORAGE_ANON_SESSION);
    if (!fallbackId || fallbackId.startsWith("google_") || fallbackId.startsWith("user_")) {
      fallbackId = crypto.randomUUID();
    }
    state.sessionId = fallbackId;
    localStorage.setItem(STORAGE_SESSION, fallbackId);
    renderGoogleAccountUI();
    updateSessionShareLink();

    if (state.activeView === "result") {
      state.currentDoc = null;
      stopAudioAndSpeech();
      showView("home");
    }
    await loadDocuments();
    showToast(t().googleSignedOut);
  }

  function initGoogleAuth() {
    renderGoogleAccountUI();
    if (!isGoogleConfigured()) {
      el.btnGoogleFallbackSettings.classList.remove("is-hidden");
      return;
    }
    const gsi = window.google?.accounts?.id;
    if (!gsi || state.gisReady) return;
    try {
      gsi.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
        auto_select: false,
      });
      if (el.googleBtnSettings) {
        el.googleBtnSettings.innerHTML = "";
        gsi.renderButton(el.googleBtnSettings, {
          type: "standard",
          theme: state.theme === "dark" ? "filled_black" : "outline",
          size: "large",
          width: 320,
          text: "continue_with",
        });
      }
      el.btnGoogleFallbackSettings.classList.add("is-hidden");
      state.gisReady = true;
    } catch {
      // Keep custom fallback buttons cleanly visible without console errors
    }
  }

  function maybeOpenFirstVisitTutorial(docs) {
    if (markBothTutorialsIfReturning(docs)) {
      return;
    }
    if (localStorage.getItem(STORAGE_TUTORIAL_SEEN) === "true") {
      return;
    }
    openModal("welcome-modal");
  }

  function initDictationSupport() {
    if (!SpeechRec) return; // no Web Speech API: the mic buttons stay hidden
    el.btnDictateSearch.classList.remove("is-hidden");
    el.btnDictateNote.classList.remove("is-hidden");
    el.btnAskMic.classList.remove("is-hidden");
  }

  function stopDictation() {
    if (state.activeRecognition) {
      try {
        state.activeRecognition.stop();
      } catch {
        // already stopped
      }
      state.activeRecognition = null;
    }
    state.activeDictateTarget = null;
    el.btnDictateSearch.classList.remove("is-listening");
    el.btnDictateSearch.setAttribute("aria-pressed", "false");
    el.btnDictateNote.classList.remove("is-listening");
    el.btnDictateNote.setAttribute("aria-pressed", "false");
    setAskListening(false);
  }

  function toggleDictation(target) {
    if (!SpeechRec) return;
    if (state.activeDictateTarget === target && state.activeRecognition) {
      stopDictation();
      return;
    }
    stopDictation();

    const rec = new SpeechRec();
    if (target === "ask") {
      rec.lang = state.uiLang === "en" ? "en-US" : "es-ES";
    } else {
      rec.lang = state.uiLang === "en" ? "en-US" : "es-MX";
    }
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    state.activeRecognition = rec;
    state.activeDictateTarget = target;
    if (target === "ask") {
      setAskListening(true);
    } else {
      const btn = target === "search" ? el.btnDictateSearch : el.btnDictateNote;
      btn.classList.add("is-listening");
      btn.setAttribute("aria-pressed", "true");
      showToast(t().dictatingToast);
    }

    rec.onresult = (event) => {
      const spoken = String(event.results?.[0]?.[0]?.transcript || "").trim();
      if (!spoken) return;
      if (target === "ask") {
        el.askInput.value = spoken.slice(0, 300);
        stopDictation();
        submitQuestion();
      } else if (target === "search") {
        el.docsSearch.value = spoken;
        state.searchQuery = spoken;
        renderDocsList();
      } else {
        const cur = el.editNoteInput.value.trim();
        el.editNoteInput.value = cur ? `${cur} ${spoken}` : spoken;
        el.editNoteInput.focus();
      }
    };
    rec.onerror = (event) => {
      // "aborted" = the user stopped it; "no-speech" = silence. Neither is worth an error message.
      if (event?.error !== "aborted" && event?.error !== "no-speech") {
        showToast(t().dictateErrorToast, true);
      }
      stopDictation();
    };
    rec.onend = () => {
      stopDictation();
    };
    try {
      rec.start();
    } catch {
      showToast(t().dictateErrorToast, true);
      stopDictation();
    }
  }

  // "Pregúntale a ClarIA": POST /documentos/{id}/preguntar answers only from the analyzed document.
  const askAudio = new Audio();

  function stopAskAudio() {
    askAudio.pause();
    askAudio.removeAttribute("src");
  }

  function applyAskTexts() {
    const s = t();
    const cat = state.currentDoc?.categoria;
    el.askHeading.textContent = s.askHeading;
    el.askDesc.textContent = s.askDesc;
    el.askLabel.textContent = s.askLabel;
    el.askInput.placeholder = s.askPlaceholder[cat] || s.askPlaceholder.otro;
    el.btnAskSubmit.textContent = s.askSubmit;
    el.askMicLabel.textContent = s.askListeningShort;
    const listening = state.activeDictateTarget === "ask";
    el.btnAskMic.setAttribute("aria-label", listening ? s.askMicStopAria : s.askMicAria);
    el.askAnswerHeading.textContent = s.askAnswerHeading;
    el.askListenLabel.textContent = s.askListen;
    el.btnAskListen.setAttribute("aria-label", s.askListenAria);
    if (state.askAnswer) {
      renderAskAnswer();
    }
  }

  // The answer shown in the document's active language (falls back to the original while translating).
  function askAnswerView() {
    const a = state.askAnswer;
    if (!a) return null;
    const tr = a.traducciones[state.activeDocLang];
    return tr ? { ...tr, idioma: state.activeDocLang } : { pregunta: a.pregunta, respuesta: a.respuesta, idioma: a.idioma };
  }

  function renderAskAnswer() {
    const v = askAnswerView();
    if (!v) return;
    el.askAnswerQuestion.textContent = t().askYouAsked(v.pregunta);
    el.askAnswerText.textContent = v.respuesta;
    el.askAnswer.classList.remove("is-hidden");
  }

  // Called by the Traducir button: the question and answer follow the document into the other language.
  async function syncAskLanguage() {
    const a = state.askAnswer;
    const target = state.activeDocLang;
    if (!a || a.traducciones[target]) {
      renderAskAnswer();
      return;
    }
    stopAskAudio();
    try {
      const res = await requestApi("POST", "/traducir", { pasos: [a.pregunta, a.respuesta], idioma_destino: target });
      const [pregunta, respuesta] = Array.isArray(res.pasos) ? res.pasos : [];
      if (pregunta && respuesta) a.traducciones[target] = { pregunta, respuesta };
    } catch (err) {
      showToast(err.message || t().errors.generic, true);
    }
    if (state.askAnswer === a && state.activeDocLang === target) renderAskAnswer();
  }

  function setAskStatus(text, kind = "") {
    el.askStatus.textContent = text;
    el.askStatus.classList.toggle("is-listening", kind === "listening");
    el.askStatus.classList.toggle("is-error", kind === "error");
  }

  function setAskListening(on) {
    el.btnAskMic.classList.toggle("is-listening", on);
    el.btnAskMic.setAttribute("aria-pressed", String(on));
    el.btnAskMic.setAttribute("aria-label", on ? t().askMicStopAria : t().askMicAria);
    el.askMicLabel.classList.toggle("is-hidden", !on);
    if (on) {
      setAskStatus(t().askListening, "listening");
    } else if (el.askStatus.classList.contains("is-listening")) {
      setAskStatus("");
    }
  }

  function resetAsk() {
    state.askRequestId += 1; // ignore a late answer for the previous document
    state.askBusy = false;
    state.askAnswer = null;
    if (state.activeDictateTarget === "ask") stopDictation();
    stopAskAudio();
    el.askInput.value = "";
    el.btnAskSubmit.disabled = false;
    setAskStatus("");
    el.askAnswer.classList.add("is-hidden");
    el.askAnswerText.textContent = "";
    el.askAnswerQuestion.textContent = "";
    // A photo with no usable document ("otro" with no steps) has nothing to ask about.
    const doc = state.currentDoc;
    const nada = !doc || (doc.categoria === "otro" && !(doc.pasos || []).length);
    el.askCard.classList.toggle("is-hidden", nada);
    applyAskTexts();
  }

  async function submitQuestion() {
    const doc = state.currentDoc;
    if (!doc || state.askBusy) return;
    const s = t();
    const pregunta = el.askInput.value.replace(/\s+/g, " ").trim();
    if (!pregunta) {
      setAskStatus(s.askEmpty, "error");
      el.askInput.focus();
      return;
    }
    const reqId = ++state.askRequestId;
    state.askBusy = true;
    el.btnAskSubmit.disabled = true;
    stopAskAudio();
    setAskStatus(s.askThinking);
    try {
      const res = await requestApi("POST", `/documentos/${encodeURIComponent(doc.doc_id)}/preguntar`, {
        session_id: state.sessionId,
        pregunta,
        // Interface language, unless the person translated the document with "Traducir": then the shown language.
        idioma:
          state.activeDocLang !== (doc.idioma === "en" ? "en" : "es")
            ? state.activeDocLang
            : state.uiLang === "en"
              ? "en"
              : "es",
      });
      if (reqId !== state.askRequestId) return;
      const idioma = res.idioma === "en" ? "en" : "es";
      const respuesta = String(res.respuesta || "");
      state.askAnswer = { pregunta, respuesta, idioma, traducciones: { [idioma]: { pregunta, respuesta } } };
      renderAskAnswer();
      el.askInput.value = "";
      setAskStatus("");
    } catch (err) {
      if (reqId !== state.askRequestId) return;
      setAskStatus(err.message || t().errors.generic, "error");
    } finally {
      if (reqId === state.askRequestId) {
        state.askBusy = false;
        el.btnAskSubmit.disabled = false;
      }
    }
  }

  async function listenAnswer() {
    const answer = askAnswerView();
    const current = state.askAnswer;
    if (!answer || !answer.respuesta) return;
    if (!askAudio.paused && askAudio.src) {
      stopAskAudio();
      return;
    }
    stopAudioAndSpeech(); // never two voices at once
    const lang = answer.idioma === "en" ? "en" : "es";
    const cacheKey = `ask:${lang}:${answer.respuesta}`;
    el.btnAskListen.disabled = true;
    try {
      let url = state.audioCache[cacheKey];
      if (!url) {
        const res = await requestApi("POST", "/audio", { texto: answer.respuesta, idioma: lang });
        url = res.audio_url;
        state.audioCache[cacheKey] = url;
      }
      if (state.askAnswer !== current || askAnswerView()?.respuesta !== answer.respuesta) return; // changed meanwhile
      askAudio.src = url;
      askAudio.playbackRate = state.slowAudio ? 0.8 : 1.0;
      await askAudio.play();
    } catch (err) {
      showToast(err.message || t().errors.generic, true);
    } finally {
      el.btnAskListen.disabled = false;
    }
  }

  function escapeIcs(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  function formatIcsLocal(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  }

  function downloadCalendarReminder(startDate = null, customTitle = "") {
    const doc = state.currentDoc;
    const view = getActiveDocView();
    if (!doc || !view) return;
    const s = t();
    const title = customTitle || view.tipo_documento || s.pageTitle;
    const explain = String(view.explicacion_sencilla || view.resumen || "").trim();
    const note = String(doc.nota_personal || "").trim();
    const pasos = Array.isArray(view.pasos) ? view.pasos : [];
    const descParts = [
      explain,
      note ? `${s.personalNoteHeading}: ${note}` : "",
      pasos.map((p, i) => `${i + 1}. ${p}`).join("\n"),
    ].filter(Boolean);

    const start = startDate instanceof Date && !Number.isNaN(startDate.getTime()) ? startDate : defaultReminderDate();
    const end = new Date(start.getTime() + 30 * 60000);
    const stamp = `${formatIcsLocal(new Date())}`;

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ClarIA//Recordatorio//ES",
      "BEGIN:VEVENT",
      `UID:claria-${doc.doc_id || Date.now()}@claria.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${formatIcsLocal(start)}`,
      `DTEND:${formatIcsLocal(end)}`,
      `SUMMARY:${escapeIcs(`ClarIA: ${title}`)}`,
      `DESCRIPTION:${escapeIcs(descParts.join("\n\n"))}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcs(title)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "claria-recordatorio.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(s.calendarSaved);
  }

  // REMINDERS: saved in this browser (localStorage), shown in a visible list, announced at the chosen time
  // with an in-app notice and, if allowed, a browser notification (only while ClarIA is open).
  const STORAGE_REMINDERS = "claria_recordatorios";
  const REMINDER_CHECK_MS = 15000;

  function loadReminders() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_REMINDERS) || "[]");
      return Array.isArray(list) ? list.filter((r) => r && r.id && Number.isFinite(r.fecha)) : [];
    } catch {
      return [];
    }
  }

  function saveReminders(list) {
    try {
      localStorage.setItem(STORAGE_REMINDERS, JSON.stringify(list));
    } catch {
      // storage full or blocked: the reminder still works until the page is closed
    }
  }

  function defaultReminderDate() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
  }

  function toDateTimeLocal(d) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatReminderDate(ms) {
    return new Date(ms).toLocaleString(state.uiLang === "en" ? "en-US" : "es-419", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  function applyReminderTexts() {
    const s = t();
    el.reminderModalTitle.textContent = s.reminderModalTitle;
    el.reminderCloseX.setAttribute("aria-label", s.reminderCloseAria);
    el.reminderTitleLabel.textContent = s.reminderTitleLabel;
    el.reminderDateLabel.textContent = s.reminderDateLabel;
    el.reminderHint.textContent = s.reminderHint;
    el.reminderCancelBtn.textContent = s.cancel;
    el.reminderSaveBtn.textContent = s.reminderSave;
    el.reminderIcsLabel.textContent = s.reminderIcs;
    el.reminderSavedHeading.textContent = s.reminderSavedHeading;
    el.remindersHeading.textContent = s.reminderListHeading;
    el.reminderAlertTitle.textContent = s.reminderAlertTitle;
    el.reminderAlertCloseX.setAttribute("aria-label", s.reminderAlertCloseAria);
    el.reminderAlertOk.textContent = s.reminderAlertOk;
    el.reminderAlertOpen.textContent = s.reminderAlertOpen;
  }

  function renderReminders() {
    const s = t();
    const list = loadReminders().sort((a, b) => a.fecha - b.fecha);
    const now = Date.now();
    [el.remindersListHome, el.remindersListModal].forEach((ul) => {
      ul.innerHTML = "";
      list.forEach((r) => {
        const li = document.createElement("li");
        li.className = `reminder-item${r.fecha <= now ? " is-past" : ""}`;
        const info = document.createElement("div");
        info.className = "reminder-info";
        const title = document.createElement("p");
        title.className = "reminder-title";
        title.textContent = r.titulo;
        const when = document.createElement("p");
        when.className = "reminder-when";
        when.textContent = r.fecha <= now ? `${formatReminderDate(r.fecha)} · ${s.reminderPast}` : formatReminderDate(r.fecha);
        info.append(title, when);
        const del = document.createElement("button");
        del.type = "button";
        del.className = "reminder-del";
        del.textContent = "🗑️";
        del.setAttribute("aria-label", s.reminderDeleteAria(r.titulo));
        del.title = s.reminderDelete;
        del.addEventListener("click", () => {
          saveReminders(loadReminders().filter((x) => x.id !== r.id));
          renderReminders();
        });
        li.append(info, del);
        ul.appendChild(li);
      });
    });
    el.remindersSection.classList.toggle("is-hidden", list.length === 0);
    el.reminderSavedWrap.classList.toggle("is-hidden", list.length === 0);
  }

  function openReminderModal() {
    const view = getActiveDocView();
    if (!state.currentDoc || !view) return;
    const pending = (view.pasos || []).find((_, i) => !(state.currentDoc.pasos_completados || []).includes(i));
    const base = view.tipo_documento || t().pageTitle;
    el.reminderTitleInput.value = String(pending ? `${base}: ${pending}` : base).replace("⚠️", "").trim().slice(0, 200);
    el.reminderDateInput.value = toDateTimeLocal(defaultReminderDate());
    el.reminderDateInput.min = toDateTimeLocal(new Date());
    el.reminderError.textContent = "";
    renderReminders();
    openModal("reminder-modal");
    el.reminderTitleInput.focus();
  }

  function readReminderForm() {
    const s = t();
    const titulo = el.reminderTitleInput.value.replace(/\s+/g, " ").trim();
    const raw = el.reminderDateInput.value;
    const fecha = raw ? new Date(raw) : null;
    if (!titulo) return { error: s.reminderNeedTitle, field: el.reminderTitleInput };
    if (!fecha || Number.isNaN(fecha.getTime())) return { error: s.reminderNeedDate, field: el.reminderDateInput };
    return { titulo, fecha };
  }

  async function handleSaveReminder(e) {
    e.preventDefault();
    const s = t();
    const form = readReminderForm();
    if (form.error) {
      el.reminderError.textContent = form.error;
      form.field.focus();
      return;
    }
    if (form.fecha.getTime() <= Date.now()) {
      el.reminderError.textContent = s.reminderPastDate;
      el.reminderDateInput.focus();
      return;
    }
    // Asked here, inside the click, because browsers only show the permission prompt after a user gesture.
    let permiso = "Notification" in window ? Notification.permission : "denied";
    if (permiso === "default") {
      try {
        permiso = await Notification.requestPermission();
      } catch {
        permiso = "denied";
      }
    }
    const list = loadReminders();
    list.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      docId: state.currentDoc?.doc_id || null,
      titulo: form.titulo,
      fecha: form.fecha.getTime(),
      avisado: false,
    });
    saveReminders(list);
    renderReminders();
    el.reminderError.textContent = "";
    showToast(s.reminderSavedToast(formatReminderDate(form.fecha.getTime())));
    if (permiso !== "granted") showToast(s.reminderNoNotif);
  }

  function handleReminderIcs() {
    const form = readReminderForm();
    if (form.error) {
      el.reminderError.textContent = form.error;
      form.field.focus();
      return;
    }
    el.reminderError.textContent = "";
    downloadCalendarReminder(form.fecha, form.titulo);
  }

  function showBrowserNotification(r) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      const n = new Notification(`ClarIA: ${r.titulo}`, { body: formatReminderDate(r.fecha), tag: r.id });
      n.onclick = () => window.focus();
    } catch {
      // Some mobile browsers only allow notifications from a service worker: the in-app notice still shows.
    }
  }

  function checkReminders() {
    const list = loadReminders();
    const due = list.filter((r) => !r.avisado && r.fecha <= Date.now());
    if (!due.length) return;
    due.forEach((r) => {
      r.avisado = true;
      showBrowserNotification(r);
    });
    saveReminders(list);
    renderReminders();
    const s = t();
    el.reminderAlertText.textContent = due.map((r) => s.reminderAlertText(r.titulo, formatReminderDate(r.fecha))).join(" · ");
    const docId = due.find((r) => r.docId)?.docId || null;
    state.reminderAlertDocId = docId && state.allDocs.some((d) => d.doc_id === docId) ? docId : null;
    el.reminderAlertOpen.classList.toggle("is-hidden", !state.reminderAlertDocId);
    openModal("reminder-alert-modal");
  }

  function openReminderDocument() {
    const doc = state.allDocs.find((d) => d.doc_id === state.reminderAlertDocId);
    closeModal("reminder-alert-modal");
    if (doc) openDocumentResult(doc);
  }

  function initReminders() {
    renderReminders();
    checkReminders(); // reminders that came due while the app was closed are shown on open
    setInterval(checkReminders, REMINDER_CHECK_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") checkReminders();
    });
  }

  function activeTourSteps() {
    const s = t();
    return state.tourMode === "result" ? s.resultTourSteps : s.tourSteps;
  }

  function resolveTourTarget(step) {
    if (!step) return null;
    const selectors = [step.target, step.fallback].filter(Boolean);
    for (const sel of selectors) {
      const node = document.querySelector(sel);
      if (node) {
        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) return node;
      }
    }
    return step.target ? document.querySelector(step.target) : null;
  }

  function positionTourElements() {
    if (!state.tourActive) return;
    const steps = activeTourSteps();
    const step = steps[state.tourStep];
    const target = resolveTourTarget(step);
    if (!target) return;

    const r = target.getBoundingClientRect();
    const pad = 8;
    el.tourRing.style.left = `${Math.max(4, r.left - pad)}px`;
    el.tourRing.style.top = `${Math.max(4, r.top - pad)}px`;
    el.tourRing.style.width = `${Math.max(40, r.width + pad * 2)}px`;
    el.tourRing.style.height = `${Math.max(40, r.height + pad * 2)}px`;

    // Place the card inside the area the person actually sees (visualViewport: keyboard, browser bars, zoom), at
    // the edge away from the target, or on the side with more room. Size is capped so the buttons always show.
    const vv = window.visualViewport;
    const view = {
      left: vv ? vv.offsetLeft : 0,
      top: vv ? vv.offsetTop : 0,
      width: vv ? vv.width : window.innerWidth,
      height: vv ? vv.height : window.innerHeight,
    };
    const margin = 12;
    const card = el.tourCard;
    card.style.transform = "none";
    card.style.bottom = "auto";
    card.style.width = `${Math.min(460, view.width - margin * 2)}px`;
    card.style.left = `${view.left + (view.width - Math.min(460, view.width - margin * 2)) / 2}px`;
    card.style.maxHeight = `${view.height - margin * 2}px`;
    const cardH = card.offsetHeight;
    const targetTop = r.top - view.top;
    const targetBottom = r.bottom - view.top;
    const spaceAbove = targetTop - pad - margin;
    const spaceBelow = view.height - targetBottom - pad - margin;
    const preferTop = targetTop + r.height / 2 > view.height * 0.52;
    const fitsPreferred = (preferTop ? spaceAbove : spaceBelow) >= cardH;
    const useTop = fitsPreferred ? preferTop : spaceAbove >= spaceBelow;
    const top = useTop ? margin : view.height - margin - cardH;
    card.style.top = `${view.top + Math.max(margin, top)}px`;
  }

  function renderTourStep(shouldSpeak = true) {
    const s = t();
    const steps = activeTourSteps();
    if (state.tourStep >= steps.length) {
      finishTour();
      return;
    }
    const step = steps[state.tourStep];
    const target = resolveTourTarget(step);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    el.tourProgress.textContent = `${state.tourStep + 1} / ${steps.length}`;
    el.tourStepTitle.textContent = step.title;
    el.tourStepBody.textContent = step.body;
    el.btnTourPrev.textContent = s.tourPrev;
    el.btnTourPrev.disabled = state.tourStep === 0;
    el.btnTourNext.textContent = state.tourStep === steps.length - 1 ? s.tourDone : s.tourNext;
    el.btnTourSkip.textContent = s.tourSkip;

    requestAnimationFrame(positionTourElements);
    setTimeout(positionTourElements, 280);

    if (shouldSpeak && state.tourActive && state.tutorialVoiceActive) {
      speakTourText(`${step.title}. ${step.body}`);
    }
  }

  // Tutorial voice: Amazon Polly through POST /audio (Lupe / Joanna), like the rest of the app.
  // The browser's speechSynthesis is only a fallback when /audio fails.
  const tourAudio = new Audio();
  let tourVoiceId = 0;

  function stopTourAudio() {
    tourVoiceId += 1;
    tourAudio.pause();
    tourAudio.removeAttribute("src");
  }

  function speakTourFallback(text, lang) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : "es-MX";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  async function speakTourText(text) {
    stopTourAudio();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    const id = tourVoiceId;
    const lang = state.uiLang === "en" ? "en" : "es";
    const stillWanted = () => id === tourVoiceId && state.tourActive && state.tutorialVoiceActive;
    const cacheKey = `tour:${lang}:${text}`;
    try {
      let url = state.audioCache[cacheKey];
      if (!url) {
        const res = await requestApi("POST", "/audio", { texto: text, idioma: lang });
        url = res.audio_url;
        state.audioCache[cacheKey] = url;
      }
      if (!stillWanted()) return;
      tourAudio.src = url;
      await tourAudio.play();
    } catch (err) {
      if (!stillWanted()) return; // the user moved on: never talk over a newer step
      speakTourFallback(text, lang);
    }
  }

  function startTour(withVoice, mode = "home") {
    closeModal("welcome-modal");
    closeModal("result-welcome-modal");
    closeModal("help-modal");
    closeModal("settings-modal");
    stopAudioAndSpeech();
    if (mode === "home") {
      showView("home");
    }
    state.tourActive = true;
    state.tourMode = mode === "result" ? "result" : "home";
    state.tutorialVoiceActive = Boolean(withVoice);
    state.tourStep = 0;
    el.tourOverlay.classList.remove("is-hidden");
    window.addEventListener("resize", positionTourElements);
    window.addEventListener("scroll", positionTourElements, true);
    window.visualViewport?.addEventListener("resize", positionTourElements);
    window.visualViewport?.addEventListener("scroll", positionTourElements);
    renderTourStep(true);
  }

  function finishTour() {
    if (state.tourMode === "result") {
      localStorage.setItem(STORAGE_RESULT_TOUR_SEEN, "true");
    } else {
      localStorage.setItem(STORAGE_TUTORIAL_SEEN, "true");
    }
    state.tourActive = false;
    el.tourOverlay.classList.add("is-hidden");
    window.removeEventListener("resize", positionTourElements);
    window.removeEventListener("scroll", positionTourElements, true);
    window.visualViewport?.removeEventListener("resize", positionTourElements);
    window.visualViewport?.removeEventListener("scroll", positionTourElements);
    stopTutorialVoice();
  }

  function setLanguage(lang) {
    state.uiLang = lang === "en" ? "en" : "es";
    localStorage.setItem(STORAGE_LANG, state.uiLang);
    applyUiLanguage();
    if (state.currentDoc && state.activeView === "result") {
      translateDocTo(state.uiLang); // the open document follows the interface language
    }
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
      setSpeakingNode(el.audioCard);
    });
    el.audioPlayer.addEventListener("pause", () => {
      el.audioPlayIcon.textContent = "▶";
      el.audioSubtitle.textContent = el.audioPlayer.ended ? t().audioSub : t().audioPaused;
      el.audioEq.classList.remove("is-playing");
      if (state.speakingNode === el.audioCard) setSpeakingNode(null);
    });
    el.audioPlayer.addEventListener("ended", () => {
      el.audioPlayIcon.textContent = "▶";
      el.audioSubtitle.textContent = t().audioSub;
      el.audioEq.classList.remove("is-playing");
      if (state.speakingNode === el.audioCard) setSpeakingNode(null);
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
    el.btnCalendar.addEventListener("click", openReminderModal);
    el.reminderForm.addEventListener("submit", handleSaveReminder);
    el.reminderIcsBtn.addEventListener("click", handleReminderIcs);
    el.reminderAlertOpen.addEventListener("click", openReminderDocument);
    el.btnPrint.addEventListener("click", () => window.print());
    el.btnEditDoc.addEventListener("click", () => openEditModal(null));
    el.editDocForm.addEventListener("submit", handleSaveEdit);
    el.btnDeleteDoc.addEventListener("click", () => openDeleteModal(state.currentDoc));
    el.deleteConfirmBtn.addEventListener("click", handleConfirmDelete);

    el.btnDictateSearch.addEventListener("click", () => toggleDictation("search"));
    el.btnDictateNote.addEventListener("click", () => toggleDictation("note"));
    el.btnAskMic.addEventListener("click", () => toggleDictation("ask"));
    el.askForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitQuestion();
    });
    el.btnAskListen.addEventListener("click", listenAnswer);

    const triggerGoogleAction = () => {
      if (!isGoogleConfigured()) {
        closeModal("welcome-modal");
        closeModal("settings-modal");
        openModal("account-modal");
        el.accountNameInput.focus();
        return;
      }
      initGoogleAuth();
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.prompt();
        } catch {
          openModal("settings-modal");
        }
      } else {
        openModal("settings-modal");
      }
    };
    el.btnGoogleHeader.addEventListener("click", triggerGoogleAction);
    el.btnGoogleFallbackSettings.addEventListener("click", triggerGoogleAction);
    el.accountConnectForm.addEventListener("submit", handleEmailAccountSubmit);
    el.btnGoogleLogoutHeader.addEventListener("click", handleGoogleLogout);
    el.btnGoogleLogoutSettings.addEventListener("click", handleGoogleLogout);

    const replayTour = () => {
      stopTutorialVoice();
      closeModal("help-modal");
      closeModal("settings-modal");
      showView("home");
      openModal("welcome-modal");
    };
    el.btnReplayTourHelp.addEventListener("click", replayTour);
    el.btnReplayTourSettings.addEventListener("click", replayTour);

    el.btnWelcomeVoice.addEventListener("click", () => startTour(true, "home"));
    el.btnWelcomeVisual.addEventListener("click", () => startTour(false, "home"));
    el.btnWelcomeSkip.addEventListener("click", () => {
      localStorage.setItem(STORAGE_TUTORIAL_SEEN, "true");
      stopTutorialVoice();
      closeModal("welcome-modal");
    });

    el.btnResultTour.addEventListener("click", () => openModal("result-welcome-modal"));
    el.btnResTourVoice.addEventListener("click", () => startTour(true, "result"));
    el.btnResTourVisual.addEventListener("click", () => startTour(false, "result"));
    el.btnResTourSkip.addEventListener("click", () => {
      localStorage.setItem(STORAGE_RESULT_TOUR_SEEN, "true");
      stopTutorialVoice();
      closeModal("result-welcome-modal");
    });

    el.btnTourPrev.addEventListener("click", () => {
      if (state.tourStep > 0) {
        state.tourStep -= 1;
        renderTourStep(true);
      }
    });
    el.btnTourNext.addEventListener("click", () => {
      if (state.tourStep < activeTourSteps().length - 1) {
        state.tourStep += 1;
        renderTourStep(true);
      } else {
        finishTour();
      }
    });
    el.btnTourSkip.addEventListener("click", finishTour);

    el.btnDarkRetake.addEventListener("click", () => {
      closeModal("dark-photo-modal");
      openCameraFlow();
    });
    el.btnDarkSend.addEventListener("click", async () => {
      const pending = state.pendingDarkUpload;
      if (!pending) return;
      const base64 = pending.base64;
      const thumbUrl = pending.thumbUrl;
      state.pendingDarkUpload = null;
      document.getElementById("dark-photo-modal").classList.add("is-hidden");
      startScanner(thumbUrl);
      try {
        await uploadEncodedImage(base64);
      } catch (err) {
        stopScanner();
        showView("home");
        showToast(err.message, true);
      }
    });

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
        if (state.tourActive) {
          finishTour();
        }
        if (!document.getElementById("welcome-modal").classList.contains("is-hidden")) {
          localStorage.setItem(STORAGE_TUTORIAL_SEEN, "true");
          stopTutorialVoice();
          closeModal("welcome-modal");
        }
        if (!document.getElementById("result-welcome-modal").classList.contains("is-hidden")) {
          localStorage.setItem(STORAGE_RESULT_TOUR_SEEN, "true");
          stopTutorialVoice();
          closeModal("result-welcome-modal");
        }
        [
          "webcam-modal",
          "photo-modal",
          "help-modal",
          "settings-modal",
          "edit-modal",
          "delete-modal",
          "dark-photo-modal",
          "account-modal",
        ].forEach(closeModal);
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

  async function initApp() {
    applyTheme();
    applyTextSize();
    applyUiLanguage();
    initDictationSupport();
    initGoogleAuth();
    window.addEventListener("load", initGoogleAuth, { once: true });
    bindEvents();
    const docs = await loadDocuments();
    initReminders();
    maybeOpenFirstVisitTutorial(docs);
  }

  initApp();
})();
