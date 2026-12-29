const grid = document.querySelector("#repo-grid");
const searchInput = document.querySelector("#search");
const sortSelect = document.querySelector("#sort");
const filters = document.querySelector("#filters");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const errorState = document.querySelector("#error-state");
const repoCount = document.querySelector("#repo-count");
const languageCount = document.querySelector("#language-count");
const starCount = document.querySelector("#star-count");
const numberFormat = new Intl.NumberFormat("ar-EG");

const categoryLabels = {
  ai: "ذكاء اصطناعي",
  web: "ويب",
  apps: "تطبيقات",
  tools: "أدوات",
  other: "مشروع",
};

const languageColors = {
  HTML: "#e34c26",
  CSS: "#563d7c",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572a5",
  Rust: "#dea584",
  Kotlin: "#a97bff",
  C: "#555555",
};

let repositories = [];
let activeFilter = "all";

function categoryFor(repo) {
  const text = `${repo.name} ${repo.description} ${repo.summary} ${(repo.topics || []).join(" ")}`;
  if (/\b(ai|llm|gpt|claude|assistant|chatbot|bubblelm|machine learning)\b/i.test(text)) {
    return "ai";
  }
  if (/\b(android|mobile|app|linux runner)\b/i.test(text)) {
    return "apps";
  }
  if (/\b(tool|search|picker|controller|manager|converter|calculator|engine)\b/i.test(text)) {
    return "tools";
  }
  if (
    ["HTML", "CSS", "JavaScript", "TypeScript"].includes(repo.language) ||
    /\b(web|website|site|profile|portfolio|template|community|store|player|school)\b/i.test(text)
  ) {
    return "web";
  }
  return "other";
}

function plainText(text) {
  return (text || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_>#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatNumber(number) {
  return numberFormat.format(number || 0);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeLink(href, text, className) {
  const link = makeElement("a", className, text);
  link.href = href;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function createRepoCard(repo) {
  const category = categoryFor(repo);
  const card = makeElement("article", "repo-card");
  const top = makeElement("div", "repo-card-top");
  const nameWrap = makeElement("div", "repo-name-wrap");
  const icon = makeElement("span", "repo-icon", "</>");
  icon.setAttribute("aria-hidden", "true");
  const name = makeElement("h3", "repo-name", repo.name);
  nameWrap.append(icon, name);

  const arrow = makeElement("span", "repo-arrow", "↗");
  arrow.setAttribute("aria-hidden", "true");
  const repoLink = makeLink(repo.url, "", "repo-card-link");
  repoLink.setAttribute("aria-label", `افتح مستودع ${repo.name} على GitHub`);
  repoLink.append(arrow);
  top.append(nameWrap, repoLink);

  const summaryText =
    plainText(repo.description || repo.summary) ||
    "لم تُضف نبذة أو ملف README لهذا المستودع بعد. افتحه على GitHub لاستكشاف الملفات.";
  const summary = makeElement(
    "p",
    `repo-summary${repo.description || repo.summary ? "" : " missing"}`,
    summaryText,
  );
  const bottom = makeElement("div", "repo-bottom");
  const meta = makeElement("div", "repo-meta");
  const language = makeElement(
    "span",
    "repo-language",
    repo.language || "متنوع",
  );
  if (repo.language) {
    const dot = makeElement("span", "language-dot");
    dot.style.setProperty(
      "--language-color",
      languageColors[repo.language] || "#8b95a9",
    );
    dot.setAttribute("aria-hidden", "true");
    language.prepend(dot);
  }
  const categoryTag = makeElement("span", "repo-category", categoryLabels[category]);
  meta.append(language, categoryTag);

  const stats = makeElement("div", "repo-stats");
  const star = makeElement("span", "repo-stat", formatNumber(repo.stars));
  star.setAttribute("aria-label", `${repo.stars || 0} نجمة`);
  star.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
  star.append(document.createTextNode(formatNumber(repo.stars)));
  const fork = makeElement("span", "repo-stat", formatNumber(repo.forks));
  fork.setAttribute("aria-label", `${repo.forks || 0} fork`);
  fork.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="5" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="18" cy="19" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="6" cy="19" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 7v10m12 0v-2a4 4 0 0 0-4-4H10a4 4 0 0 1-4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  fork.append(document.createTextNode(formatNumber(repo.forks)));
  stats.append(star, fork);
  bottom.append(meta, stats);

  const links = makeElement("div", "repo-links");
  links.append(makeLink(repo.url, "عرض المستودع ↗", ""));
  if (repo.homepage) links.append(makeLink(repo.homepage, "معاينة المشروع ↗", ""));

  card.append(top, summary, bottom, links);
  return { card, category };
}

function updateCounts() {
  repoCount.textContent = formatNumber(repositories.length);
  languageCount.textContent = formatNumber(
    new Set(repositories.map((repo) => repo.language).filter(Boolean)).size,
  );
  starCount.textContent = formatNumber(
    repositories.reduce((total, repo) => total + (repo.stars || 0), 0),
  );
  const counts = { all: repositories.length, ai: 0, web: 0, apps: 0, tools: 0, other: 0 };
  repositories.forEach((repo) => counts[categoryFor(repo)]++);
  document.querySelectorAll("[data-count]").forEach((counter) => {
    counter.textContent = formatNumber(counts[counter.dataset.count]);
  });
}

function render() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const visible = repositories
    .filter((repo) => activeFilter === "all" || categoryFor(repo) === activeFilter)
    .filter((repo) => {
      const searchable = [
        repo.name,
        repo.description,
        repo.summary,
        repo.language,
        ...(repo.topics || []),
      ]
        .join(" ")
        .toLocaleLowerCase();
      return searchable.includes(query);
    });

  if (sortSelect.value === "stars") {
    visible.sort((a, b) => (b.stars || 0) - (a.stars || 0));
  } else if (sortSelect.value === "name") {
    visible.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    visible.sort((a, b) => new Date(b.updated) - new Date(a.updated));
  }

  grid.replaceChildren(...visible.map((repo) => createRepoCard(repo).card));
  resultsCount.textContent = `عرض ${formatNumber(visible.length)} من ${formatNumber(repositories.length)} مستودع`;
  emptyState.hidden = visible.length > 0;
}

searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);
filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  filters.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("active", chip === button);
  });
  render();
});

document.addEventListener("keydown", (event) => {
  if (
    event.key === "/" &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
  ) {
    event.preventDefault();
    searchInput.focus();
  }
  if (event.key === "Escape" && document.activeElement === searchInput) {
    searchInput.value = "";
    searchInput.blur();
    render();
  }
});

fetch("./repos.json")
  .then((response) => {
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    return response.json();
  })
  .then((data) => {
    repositories = data.map((repo) => ({ ...repo, category: categoryFor(repo) }));
    updateCounts();
    render();
  })
  .catch((error) => {
    console.error("Could not load repository catalog.", error);
    resultsCount.textContent = "تعذر تحميل قائمة المستودعات.";
    errorState.hidden = false;
  });
