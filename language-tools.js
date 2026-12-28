(() => {
  const languages = [
    ["de", "Deutsch"], ["en", "English"], ["es", "Español"], ["fr", "Français"],
    ["it", "Italiano"], ["pt", "Português"], ["nl", "Nederlands"], ["pl", "Polski"],
    ["uk", "Українська"], ["ru", "Русский"], ["tr", "Türkçe"], ["ar", "العربية"],
    ["hi", "हिन्दी"], ["bn", "বাংলা"], ["id", "Bahasa Indonesia"], ["ms", "Bahasa Melayu"],
    ["vi", "Tiếng Việt"], ["th", "ไทย"], ["ja", "日本語"], ["ko", "한국어"],
    ["zh-CN", "简体中文"], ["zh-TW", "繁體中文"], ["sv", "Svenska"], ["da", "Dansk"],
    ["no", "Norsk"], ["fi", "Suomi"], ["el", "Ελληνικά"], ["cs", "Čeština"],
    ["ro", "Română"], ["he", "עברית"]
  ];
  const supported = new Set(languages.map(([code]) => code));
  const preferredLanguages = navigator.languages?.length ? navigator.languages : [navigator.language];
  let detectedLanguage = "en";

  for (const locale of preferredLanguages) {
    const [language, region] = locale.split("-");
    if (language.toLowerCase() === "zh") {
      detectedLanguage = /^tw|hk|mo$/i.test(region || "") ? "zh-TW" : "zh-CN";
      break;
    }
    if (supported.has(language.toLowerCase())) {
      detectedLanguage = language.toLowerCase();
      break;
    }
  }

  const pageUrl = new URL(window.location.href);
  pageUrl.search = "";
  pageUrl.hash = "";

  const tools = document.createElement("div");
  tools.className = "language-tools";
  tools.innerHTML = `
    <label class="language-tools-label" for="onyx-language-select">🌐 Sprache</label>
    <select id="onyx-language-select" aria-label="Übersetzungssprache">
      ${languages.map(([code, name]) => `<option value="${code}">${name}</option>`).join("")}
    </select>
    <a class="language-tools-button" target="_blank" rel="noopener noreferrer">Übersetzen</a>
    <span class="language-tools-note">Vorauswahl nach Browsersprache · Google Translate</span>
  `;

  const select = tools.querySelector("select");
  const translateLink = tools.querySelector("a");
  select.value = detectedLanguage;

  const updateTranslateLink = () => {
    const query = new URLSearchParams({
      sl: "auto",
      tl: select.value,
      u: pageUrl.href
    });
    translateLink.href = `https://translate.google.com/translate?${query}`;
    translateLink.setAttribute("aria-label", `Seite auf ${select.selectedOptions[0].textContent} übersetzen`);
  };
  select.addEventListener("change", updateTranslateLink);
  updateTranslateLink();

  const nav = document.querySelector("body > .container > nav, .header-nav");
  if (nav) {
    nav.append(tools);
  } else {
    const header = document.querySelector("header");
    (header || document.body).append(tools);
  }

  if (document.currentScript?.dataset.privnoteLink === "true") {
    const link = document.createElement("a");
    link.className = "privnote-nav-link";
    link.href = "https://supportonyxvault.github.io/onyx-privnote/";
    link.textContent = "✉️ ONYX PRIVNOTE";
    link.setAttribute("aria-label", "ONYX PRIVNOTE öffnen");
    if (nav) {
      nav.append(link);
    } else {
      (document.querySelector("header") || document.body).append(link);
    }
  }
})();
