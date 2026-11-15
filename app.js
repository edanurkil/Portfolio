const DATA_URL = "portfolio-data.json";
const STORAGE_KEY = "edanur-kil-portfolio-content";
const siteError = document.querySelector("#site-error");
const editorDialog = document.querySelector("#editor-dialog");
const editorContent = document.querySelector("#editor-content");
const editorStatus = document.querySelector("#editor-status");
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

function validateContent(data) {
  const requiredStrings = ["name", "role", "eyebrow", "location", "intro", "about"];
  const validStrings = requiredStrings.every((key) => typeof data?.[key] === "string");
  const validContact = ["phone", "email", "linkedin", "github"].every(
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

  document.querySelector("#project-list").innerHTML = portfolioData.projects.map((project) => `
    <article class="project-card">
      <div class="project-topline"><span>${escapeHtml(project.number)}</span><span class="project-star" aria-hidden="true">✿</span></div>
      <p class="project-context">${escapeHtml(project.context)}</p>
      <h3>${escapeHtml(project.title)}</h3>
      <p class="project-description">${escapeHtml(project.description)}</p>
      <ul class="tag-list">${project.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}</ul>
    </article>
  `).join("");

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
    <li><span class="certificate-star" aria-hidden="true">✿</span>${escapeHtml(certificate)}</li>
  `).join("");

  const email = portfolioData.contact.email.trim();
  const phone = portfolioData.contact.phone.trim();
  const emailLink = `mailto:${encodeURIComponent(email)}`;
  const phoneLink = `tel:${phone.replace(/[^\d+]/g, "")}`;
  document.querySelector("#contact-email").href = emailLink;
  document.querySelector("#contact-phone").href = phoneLink;
  document.querySelector("#contact-phone").textContent = phone;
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
  validateContent(data);
  portfolioData = data;
  render();
  if (persist) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}

document.querySelector("#edit-trigger").addEventListener("click", openEditor);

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
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`${DATA_URL} yüklenemedi (${response.status}).`);
    defaultData = await response.json();
    validateContent(defaultData);

    const savedData = localStorage.getItem(STORAGE_KEY);
    portfolioData = savedData ? JSON.parse(savedData) : structuredClone(defaultData);
    validateContent(portfolioData);
    render();
  } catch (error) {
    siteError.hidden = false;
    siteError.textContent = `Portfolyo yüklenemedi: ${error.message} Sayfayı yerel dosya olarak açmak yerine bir web sunucusuyla görüntüleyin.`;
    document.querySelector("#edit-trigger").disabled = true;
  }
}

initialize();
