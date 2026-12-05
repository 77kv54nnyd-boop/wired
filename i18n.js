// Language support for Wired. The chosen language is kept on this device only.
(function () {
  const LANGS = { en: "English", es: "Español", fr: "Français", de: "Deutsch", pt: "Português", nl: "Nederlands" };
  const T = {
    en: {
      search: "Search", settings: "Settings", back: "Back", close: "Close", cancelEditing: "Cancel editing",
      editPost: "Edit post", save: "Save", postText: "Post text", removeVideo: "Remove video", removePhoto: "Remove photo",
      photoPreview: "Preview of the attached photo", removePdf: "Remove PDF", removeMusic: "Remove music", music: "Music",
      photosVideos: "Photos and videos", timeCapsule: "Time capsule", moreOptions: "More options", writePost: "Write a post…",
      cancel: "Cancel", ok: "OK", password: "Password", repeatPassword: "Repeat password", showPassword: "Show password",
      showRepeated: "Show repeated password", capsuleText: "The post stays hidden in the app until this date and time. Its text is encrypted in storage and in backups.",
      opensOn: "Opens on", at: "At", noCapsule: "No capsule", set: "Set", monthlyBook: "Monthly book",
      bookText: "Choose a month. The print dialog opens: choose Save as PDF to keep the book as a file. Hidden time capsules are left out.",
      month: "Month", print: "Print", yourFiles: "Your files", files: "Files", backup: "Backup", restoreBackup: "Restore backup",
      anotherDevice: "Another device", sendToDevice: "Send to another device", receiveFromDevice: "Receive from another device",
      help: "Help", docs: "Docs", faq: "FAQ", github: "GitHub", language: "Language",
      transferText: "On the other device, choose Receive from another device and point its camera at this code. Keep this screen open until it says all codes are received.",
      codeToScan: "Code to scan on the other device", previous: "Previous", pause: "Pause", next: "Next",
      receiveText: "Point the camera at the codes on the other device. Wired restores them when all codes are received.",
      searchText: "Search text", edited: "Edited", uploadText: "Upload text file"
    },
    es: {
      search: "Buscar", settings: "Ajustes", back: "Atrás", close: "Cerrar", cancelEditing: "Cancelar edición",
      editPost: "Editar publicación", save: "Guardar", postText: "Texto de la publicación", removeVideo: "Quitar vídeo", removePhoto: "Quitar foto",
      photoPreview: "Vista previa de la foto adjunta", removePdf: "Quitar PDF", removeMusic: "Quitar música", music: "Música",
      photosVideos: "Fotos y vídeos", timeCapsule: "Cápsula del tiempo", moreOptions: "Más opciones", writePost: "Escribe una publicación…",
      cancel: "Cancelar", ok: "Aceptar", password: "Contraseña", repeatPassword: "Repetir contraseña", showPassword: "Mostrar contraseña",
      showRepeated: "Mostrar contraseña repetida", capsuleText: "La publicación permanece oculta en la app hasta esta fecha y hora. Su texto se guarda cifrado en el almacenamiento y en las copias de seguridad.",
      opensOn: "Se abre el", at: "A las", noCapsule: "Sin cápsula", set: "Establecer", monthlyBook: "Libro mensual",
      bookText: "Elige un mes. Se abre el diálogo de impresión: elige Guardar como PDF para conservar el libro como archivo. Las cápsulas del tiempo ocultas no se incluyen.",
      month: "Mes", print: "Imprimir", yourFiles: "Tus archivos", files: "Archivos", backup: "Copia de seguridad", restoreBackup: "Restaurar copia de seguridad",
      anotherDevice: "Otro dispositivo", sendToDevice: "Enviar a otro dispositivo", receiveFromDevice: "Recibir desde otro dispositivo",
      help: "Ayuda", docs: "Documentación", faq: "Preguntas frecuentes", github: "GitHub", language: "Idioma",
      transferText: "En el otro dispositivo, elige Recibir desde otro dispositivo y apunta su cámara a este código. Mantén esta pantalla abierta hasta que indique que se han recibido todos los códigos.",
      codeToScan: "Código que escanear en el otro dispositivo", previous: "Anterior", pause: "Pausar", next: "Siguiente",
      receiveText: "Apunta la cámara a los códigos del otro dispositivo. Wired los restaura cuando se han recibido todos los códigos.",
      searchText: "Buscar texto", edited: "Editado", uploadText: "Subir archivo de texto"
    },
    fr: {
      search: "Rechercher", settings: "Réglages", back: "Retour", close: "Fermer", cancelEditing: "Annuler la modification",
      editPost: "Modifier la publication", save: "Enregistrer", postText: "Texte de la publication", removeVideo: "Retirer la vidéo", removePhoto: "Retirer la photo",
      photoPreview: "Aperçu de la photo jointe", removePdf: "Retirer le PDF", removeMusic: "Retirer la musique", music: "Musique",
      photosVideos: "Photos et vidéos", timeCapsule: "Capsule temporelle", moreOptions: "Plus d’options", writePost: "Écrire une publication…",
      cancel: "Annuler", ok: "OK", password: "Mot de passe", repeatPassword: "Répéter le mot de passe", showPassword: "Afficher le mot de passe",
      showRepeated: "Afficher le mot de passe répété", capsuleText: "La publication reste cachée dans l’application jusqu’à cette date et cette heure. Son texte est chiffré dans le stockage et dans les sauvegardes.",
      opensOn: "S’ouvre le", at: "À", noCapsule: "Aucune capsule", set: "Définir", monthlyBook: "Livre mensuel",
      bookText: "Choisissez un mois. La boîte d’impression s’ouvre : choisissez Enregistrer au format PDF pour garder le livre dans un fichier. Les capsules temporelles cachées ne sont pas incluses.",
      month: "Mois", print: "Imprimer", yourFiles: "Vos fichiers", files: "Fichiers", backup: "Sauvegarde", restoreBackup: "Restaurer une sauvegarde",
      anotherDevice: "Un autre appareil", sendToDevice: "Envoyer vers un autre appareil", receiveFromDevice: "Recevoir depuis un autre appareil",
      help: "Aide", docs: "Documentation", faq: "FAQ", github: "GitHub", language: "Langue",
      transferText: "Sur l’autre appareil, choisissez Recevoir depuis un autre appareil et pointez sa caméra vers ce code. Gardez cet écran ouvert jusqu’à ce qu’il indique que tous les codes sont reçus.",
      codeToScan: "Code à scanner sur l’autre appareil", previous: "Précédent", pause: "Pause", next: "Suivant",
      receiveText: "Pointez la caméra vers les codes de l’autre appareil. Wired les restaure lorsque tous les codes sont reçus.",
      searchText: "Rechercher du texte", edited: "Modifié", uploadText: "Importer un fichier texte"
    },
    de: {
      search: "Suchen", settings: "Einstellungen", back: "Zurück", close: "Schließen", cancelEditing: "Bearbeiten abbrechen",
      editPost: "Beitrag bearbeiten", save: "Speichern", postText: "Beitragstext", removeVideo: "Video entfernen", removePhoto: "Foto entfernen",
      photoPreview: "Vorschau des angehängten Fotos", removePdf: "PDF entfernen", removeMusic: "Musik entfernen", music: "Musik",
      photosVideos: "Fotos und Videos", timeCapsule: "Zeitkapsel", moreOptions: "Weitere Optionen", writePost: "Beitrag schreiben…",
      cancel: "Abbrechen", ok: "OK", password: "Passwort", repeatPassword: "Passwort wiederholen", showPassword: "Passwort anzeigen",
      showRepeated: "Wiederholtes Passwort anzeigen", capsuleText: "Der Beitrag bleibt in der App verborgen, bis zu diesem Datum und dieser Uhrzeit. Sein Text ist im Speicher und in Sicherungen verschlüsselt.",
      opensOn: "Öffnet am", at: "Um", noCapsule: "Keine Kapsel", set: "Festlegen", monthlyBook: "Monatsbuch",
      bookText: "Wähle einen Monat. Der Druckdialog öffnet sich: Wähle „Als PDF sichern“, um das Buch als Datei zu behalten. Verborgene Zeitkapseln werden nicht berücksichtigt.",
      month: "Monat", print: "Drucken", yourFiles: "Deine Dateien", files: "Dateien", backup: "Sicherung", restoreBackup: "Sicherung wiederherstellen",
      anotherDevice: "Anderes Gerät", sendToDevice: "An anderes Gerät senden", receiveFromDevice: "Von anderem Gerät empfangen",
      help: "Hilfe", docs: "Dokumentation", faq: "FAQ", github: "GitHub", language: "Sprache",
      transferText: "Wähle auf dem anderen Gerät „Von anderem Gerät empfangen“ und richte dessen Kamera auf diesen Code. Lass diesen Bildschirm offen, bis alle Codes empfangen wurden.",
      codeToScan: "Code, der auf dem anderen Gerät gescannt wird", previous: "Zurück", pause: "Pause", next: "Weiter",
      receiveText: "Richte die Kamera auf die Codes auf dem anderen Gerät. Wired stellt sie wieder her, wenn alle Codes empfangen wurden.",
      searchText: "Text suchen", edited: "Bearbeitet", uploadText: "Textdatei hochladen"
    },
    pt: {
      search: "Pesquisar", settings: "Definições", back: "Voltar", close: "Fechar", cancelEditing: "Cancelar edição",
      editPost: "Editar publicação", save: "Guardar", postText: "Texto da publicação", removeVideo: "Remover vídeo", removePhoto: "Remover foto",
      photoPreview: "Pré-visualização da foto anexada", removePdf: "Remover PDF", removeMusic: "Remover música", music: "Música",
      photosVideos: "Fotos e vídeos", timeCapsule: "Cápsula do tempo", moreOptions: "Mais opções", writePost: "Escreva uma publicação…",
      cancel: "Cancelar", ok: "OK", password: "Palavra-passe", repeatPassword: "Repetir palavra-passe", showPassword: "Mostrar palavra-passe",
      showRepeated: "Mostrar palavra-passe repetida", capsuleText: "A publicação fica oculta na app até esta data e hora. O texto é cifrado no armazenamento e nas cópias de segurança.",
      opensOn: "Abre a", at: "Às", noCapsule: "Sem cápsula", set: "Definir", monthlyBook: "Livro mensal",
      bookText: "Escolha um mês. Abre-se a janela de impressão: escolha Guardar como PDF para manter o livro como ficheiro. As cápsulas do tempo ocultas não são incluídas.",
      month: "Mês", print: "Imprimir", yourFiles: "Os seus ficheiros", files: "Ficheiros", backup: "Cópia de segurança", restoreBackup: "Restaurar cópia de segurança",
      anotherDevice: "Outro dispositivo", sendToDevice: "Enviar para outro dispositivo", receiveFromDevice: "Receber de outro dispositivo",
      help: "Ajuda", docs: "Documentação", faq: "FAQ", github: "GitHub", language: "Idioma",
      transferText: "No outro dispositivo, escolha Receber de outro dispositivo e aponte a câmara para este código. Mantenha este ecrã aberto até indicar que todos os códigos foram recebidos.",
      codeToScan: "Código a ler no outro dispositivo", previous: "Anterior", pause: "Pausar", next: "Seguinte",
      receiveText: "Aponte a câmara para os códigos do outro dispositivo. O Wired restaura-os quando todos os códigos forem recebidos.",
      searchText: "Pesquisar texto", edited: "Editado", uploadText: "Carregar ficheiro de texto"
    },
    nl: {
      search: "Zoeken", settings: "Instellingen", back: "Terug", close: "Sluiten", cancelEditing: "Bewerken annuleren",
      editPost: "Bericht bewerken", save: "Opslaan", postText: "Berichttekst", removeVideo: "Video verwijderen", removePhoto: "Foto verwijderen",
      photoPreview: "Voorbeeld van de bijgevoegde foto", removePdf: "PDF verwijderen", removeMusic: "Muziek verwijderen", music: "Muziek",
      photosVideos: "Foto’s en video’s", timeCapsule: "Tijdcapsule", moreOptions: "Meer opties", writePost: "Schrijf een bericht…",
      cancel: "Annuleren", ok: "OK", password: "Wachtwoord", repeatPassword: "Herhaal wachtwoord", showPassword: "Wachtwoord tonen",
      showRepeated: "Herhaald wachtwoord tonen", capsuleText: "Het bericht blijft verborgen in de app tot deze datum en tijd. De tekst is versleuteld in de opslag en in back-ups.",
      opensOn: "Opent op", at: "Om", noCapsule: "Geen capsule", set: "Instellen", monthlyBook: "Maandboek",
      bookText: "Kies een maand. Het printvenster opent: kies Opslaan als PDF om het boek als bestand te bewaren. Verborgen tijdcapsules worden niet meegenomen.",
      month: "Maand", print: "Afdrukken", yourFiles: "Je bestanden", files: "Bestanden", backup: "Back-up", restoreBackup: "Back-up herstellen",
      anotherDevice: "Ander apparaat", sendToDevice: "Naar ander apparaat sturen", receiveFromDevice: "Van ander apparaat ontvangen",
      help: "Hulp", docs: "Documentatie", faq: "FAQ", github: "GitHub", language: "Taal",
      transferText: "Kies op het andere apparaat Van ander apparaat ontvangen en richt de camera op deze code. Houd dit scherm open tot er staat dat alle codes zijn ontvangen.",
      codeToScan: "Code om op het andere apparaat te scannen", previous: "Vorige", pause: "Pauzeren", next: "Volgende",
      receiveText: "Richt de camera op de codes op het andere apparaat. Wired herstelt ze zodra alle codes zijn ontvangen.",
      searchText: "Tekst zoeken", edited: "Bewerkt", uploadText: "Tekstbestand uploaden"
    }
  };
  const saved = (() => { try { return localStorage.getItem("wired_lang"); } catch (e) { return null; } })();
  const browser = ((navigator.language || "en").slice(0, 2)).toLowerCase();
  const lang = T[saved] ? saved : (T[browser] ? browser : "en");
  window.wiredLang = lang;
  window.t = (key) => (T[lang] && T[lang][key]) || T.en[key] || key;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
  document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.getAttribute("data-i18n-attr").split(";").forEach((pair) => {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr, t(key));
    });
  });
  const select = document.getElementById("langSelect");
  if (select) {
    Object.keys(LANGS).forEach((code) => { const o = document.createElement("option"); o.value = code; o.textContent = LANGS[code]; select.appendChild(o); });
    select.value = lang;
    select.addEventListener("change", () => {
      try { localStorage.setItem("wired_lang", select.value); } catch (e) {}
      location.reload();
    });
  }
})();
