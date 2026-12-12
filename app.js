const DATA_URL = "portfolio-data.json";
const STORAGE_KEY = "edanur-kil-portfolio-content";
const PROJECT_ICONS = Object.freeze({
  shield: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5 38 11v10c0 10-5.8 17.2-14 22-8.2-4.8-14-12-14-22V11L24 5Z"/><rect x="18" y="21" width="12" height="10" rx="2"/><path d="M21 21v-3a3 3 0 0 1 6 0v3"/></svg>',
  game: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 16h18a8 8 0 0 1 7.7 5.8l3 10.6a4 4 0 0 1-6.3 4.2l-7.1-5.3H17.7l-7.1 5.3a4 4 0 0 1-6.3-4.2l3-10.6A8 8 0 0 1 15 16Z"/><path d="M15 22v8m-4-4h8m12-2h.1m5 5h.1"/></svg>',
  art: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="7" width="36" height="34" rx="3"/><circle cx="17" cy="18" r="3"/><path d="m9 36 11-11 7 7 5-5 7 8"/></svg>',
  motion: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="10" r="4"/><path d="m20 18 7 3 6 8m-13-11-6 10-6 4m19-11-2 12 7 8m-12-8-7 8m-5-26v-5m30 5v-5M9 10H4m40 0h-5"/></svg>',
  wardrobe: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="m16 9 8-4 8 4 10 5-5 9-5-3v21H16V20l-5 3-5-9 10-5Z"/><path d="M19 7c0 4 2 7 5 7s5-3 5-7"/></svg>',
  code: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="7" width="38" height="28" rx="3"/><path d="M5 14h38m-24 8-5 4 5 4m10-8 5 4-5 4M18 40h12m-6-5v5"/></svg>',
  default: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="7" width="34" height="34" rx="4"/><path d="M15 18h18M15 25h18M15 32h10"/></svg>'
});
const siteError = document.querySelector("#site-error");
const editorTrigger = document.querySelector("#edit-trigger");
const editorDialog = document.querySelector("#editor-dialog");
const editorContent = document.querySelector("#editor-content");
const editorStatus = document.querySelector("#editor-status");
if (["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)) {
  editorTrigger.hidden = false;
} else {
  editorTrigger.remove();
}
const revealObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01 })
  : null;
let defaultData;
let portfolioData;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function safeAssetUrl(value) {
  return typeof value === "string"
    && /^assets\/[a-z0-9._/-]+\.(?:png|webp|jpe?g)$/i.test(value)
    && !value.split("/").includes("..")
    ? value
    : "";
}

function getProjectIcon(icon) {
  return Object.prototype.hasOwnProperty.call(PROJECT_ICONS, icon)
    ? PROJECT_ICONS[icon]
    : PROJECT_ICONS.default;
}

function validateContent(data) {
  const requiredStrings = ["name", "role", "eyebrow", "location", "intro", "about"];
  const validStrings = requiredStrings.every((key) => typeof data?.[key] === "string");
  const validContact = ["email", "linkedin", "github"].every(
    (key) => typeof data?.contact?.[key] === "string"
  );
  const validLists = ["facts", "experience", "projects", "education", "skills", "languages", "certificates"]
    .every((key) => Array.isArray(data?.[key]));

  if (!validStrings || !validContact || !validLists) {
    throw new Error("İçerik biçimi beklenen alanları içermiyor. portfolio-data.json dosyasını kontrol edin.");
  }
}

function render() {
  document.querySelectorAll("[data-content='name']").forEach((element) => {
    element.textContent = portfolioData.name;
  });
  document.querySelector("[data-content='role']").textContent = portfolioData.role;
  document.querySelector("[data-content='eyebrow']").textContent = portfolioData.eyebrow;
  document.querySelector("[data-content='location']").textContent = portfolioData.location;
  document.querySelector("[data-content='intro']").textContent = portfolioData.intro;
  document.querySelector("[data-content='about']").textContent = portfolioData.about;

  document.querySelector("#about-facts").innerHTML = portfolioData.facts.map((fact) => `
    <div class="fact">
      <span class="fact-value">${escapeHtml(fact.value)}</span>
      <span class="fact-label">${escapeHtml(fact.label)}</span>
    </div>
  `).join("");

  document.querySelector("#experience-list").innerHTML = portfolioData.experience.map((item) => `
    <article class="timeline-item">
      <div class="timeline-marker" aria-hidden="true"><span></span></div>
      <div class="timeline-main">
        <div class="item-heading">
          <h3>${escapeHtml(item.company)}</h3>
          <span class="item-period">${escapeHtml(item.period)}</span>
        </div>
        <p class="item-role">${escapeHtml(item.role)}</p>
        <p class="item-description">${escapeHtml(item.description)}</p>
      </div>
    </article>
  `).join("");

  document.querySelector("#project-list").innerHTML = portfolioData.projects.map((project) => {
    const imageUrl = safeAssetUrl(project.image);
    const projectUrl = safeWebUrl(project.link);
    const imageOrientation = project.imageOrientation === "portrait" ? " project-image-portrait" : "";
    return `
      <article class="project-card">
        <div class="project-image${imageUrl ? imageOrientation : " project-image-placeholder"}">
          ${imageUrl
            ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(project.imageAlt || project.title)}" loading="lazy" />`
            : `${getProjectIcon(project.icon)}<span>${escapeHtml(project.tags[0] || "Selected work")}</span>`}
        </div>
        <div class="project-card-content">
          <div class="project-topline"><span>${escapeHtml(project.number)}</span><span class="project-kind">PROJECT</span></div>
          <p class="project-context">${escapeHtml(project.context)}</p>
          <h3>${escapeHtml(project.title)}</h3>
          <p class="project-description">${escapeHtml(project.description)}</p>
          <ul class="tag-list">${project.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}</ul>
          ${projectUrl
            ? `<a class="project-link" href="${escapeHtml(projectUrl)}" target="_blank" rel="noreferrer">GitHub’da incele <span aria-hidden="true">↗</span></a>`
            : ""}
        </div>
      </article>
    `;
  }).join("");

  document.querySelector("#education-list").innerHTML = portfolioData.education.map((item, index) => `
    <article class="education-card">
      <span class="education-number">0${index + 1}</span>
      <span class="item-period">${escapeHtml(item.period)}</span>
      <h3>${escapeHtml(item.school)}</h3>
      <p>${escapeHtml(item.program)}</p>
    </article>
  `).join("");

  document.querySelector("#skill-list").innerHTML = portfolioData.skills.map((skill, index) => `
    <span class="skill-chip${index < 3 ? " skill-chip-featured" : ""}">${escapeHtml(skill)}</span>
  `).join("");

  document.querySelector("#language-list").innerHTML = portfolioData.languages.map((language) => `
    <div class="language-item"><span>${escapeHtml(language.name)}</span><span>${escapeHtml(language.level)}</span></div>
  `).join("");

  document.querySelector("#certificate-list").innerHTML = portfolioData.certificates.map((certificate) => `
    <li><span class="certificate-mark" aria-hidden="true">—</span>${escapeHtml(certificate)}</li>
  `).join("");

  const email = portfolioData.contact.email.trim();
  const emailLink = `mailto:${encodeURIComponent(email)}`;
  document.querySelector("#contact-email").href = emailLink;
  document.querySelector("#social-list").innerHTML = [
    ["LinkedIn", portfolioData.contact.linkedin],
    ["GitHub", portfolioData.contact.github]
  ].map(([label, value]) => {
    const href = safeWebUrl(value);
    return href
      ? `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${label} <span aria-hidden="true">↗</span></a>`
      : "";
  }).join("");

  document.querySelector("#current-year").textContent = String(new Date().getFullYear());
  document.title = `${portfolioData.name} — ${portfolioData.role.split("·")[0].trim()}`;
  observeRevealElements();
}

function observeRevealElements() {
  const targets = document.querySelectorAll(
    ".section-block:not([data-reveal]), .timeline-item:not([data-reveal]), .project-card:not([data-reveal]), .education-card:not([data-reveal])"
  );
  targets.forEach((element) => {
    element.dataset.reveal = "true";
    element.classList.add("reveal");
    if (revealObserver) {
      revealObserver.observe(element);
    } else {
      element.classList.add("is-visible");
    }
  });
}

function setEditorStatus(message, isError = false) {
  editorStatus.textContent = message;
  editorStatus.classList.toggle("status-error", isError);
}

function openEditor() {
  editorContent.value = JSON.stringify(portfolioData, null, 2);
  setEditorStatus("");
  editorDialog.showModal();
}

function applyContent(data, persist) {
  if (data?.contact && typeof data.contact === "object") {
    delete data.contact.phone;
  }
  validateContent(data);
  portfolioData = data;
  render();
  if (persist) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}

editorTrigger.addEventListener("click", openEditor);

document.querySelector("#save-content").addEventListener("click", () => {
  try {
    const updatedData = JSON.parse(editorContent.value);
    applyContent(updatedData, true);
    setEditorStatus("Değişiklikler bu tarayıcıda kaydedildi.");
  } catch (error) {
    setEditorStatus(error instanceof SyntaxError
      ? `JSON okunamadı: ${error.message}`
      : error.message, true);
  }
});

document.querySelector("#export-content").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(portfolioData, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = "portfolio-data.json";
  link.click();
  URL.revokeObjectURL(downloadUrl);
  setEditorStatus("portfolio-data.json indirildi.");
});

document.querySelector("#import-content").addEventListener("click", () => {
  document.querySelector("#import-file").click();
});

document.querySelector("#import-file").addEventListener("change", async (event) => {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const importedData = JSON.parse(await file.text());
    validateContent(importedData);
    editorContent.value = JSON.stringify(importedData, null, 2);
    applyContent(importedData, true);
    setEditorStatus("JSON içe aktarıldı ve bu tarayıcıya kaydedildi.");
  } catch (error) {
    setEditorStatus(error instanceof SyntaxError
      ? `Dosya geçerli JSON değil: ${error.message}`
      : error.message, true);
  } finally {
    event.target.value = "";
  }
});

document.querySelector("#reset-content").addEventListener("click", () => {
  try {
    applyContent(structuredClone(defaultData), true);
    editorContent.value = JSON.stringify(portfolioData, null, 2);
    setEditorStatus("CV’den gelen varsayılan içerik yüklendi.");
  } catch (error) {
    setEditorStatus(error.message, true);
  }
});

const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.querySelector(".sr-only").textContent = isOpen ? "Menüyü aç" : "Menüyü kapat";
  primaryNav.classList.toggle("nav-open", !isOpen);
});

primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.querySelector(".sr-only").textContent = "Menüyü aç";
    primaryNav.classList.remove("nav-open");
  }
});

async function initialize() {
  try {
    const response = await fetch(DATA_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${DATA_URL} yüklenemedi (${response.status}).`);
    defaultData = await response.json();
    validateContent(defaultData);

    const savedData = localStorage.getItem(STORAGE_KEY);
    portfolioData = savedData ? JSON.parse(savedData) : structuredClone(defaultData);
    const storedContact = portfolioData?.contact;
    const hadStoredPhone = storedContact
      && Object.prototype.hasOwnProperty.call(storedContact, "phone");
    if (storedContact && typeof storedContact === "object") {
      delete portfolioData.contact.phone;
    }
    if (savedData && hadStoredPhone) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolioData));
    }
    validateContent(portfolioData);
    render();
  } catch (error) {
    siteError.hidden = false;
    siteError.textContent = `Portfolyo yüklenemedi: ${error.message} Sayfayı yerel dosya olarak açmak yerine bir web sunucusuyla görüntüleyin.`;
    editorTrigger.disabled = true;
  }
}

initialize();
