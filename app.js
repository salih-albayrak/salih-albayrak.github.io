const DATA_URL = "data/articles.json";

const articleGrid = document.getElementById("article-grid");
const searchInput = document.getElementById("tag-search-input");
const topicButtons = Array.from(document.querySelectorAll(".topic-btn"));

let allArticles = [];
let activeTopic = "all";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getArticleUrl(article) {
  return article.url || article.file || "#";
}

function setActiveTopicButton(topic) {
  activeTopic = topic || "all";
  for (const btn of topicButtons) {
    const isMatch = btn.dataset.topic === activeTopic;
    btn.classList.toggle("is-active", isMatch);
    btn.setAttribute("aria-pressed", String(isMatch));
  }
}

function syncTopicQuery(topic) {
  const url = new URL(window.location.href);
  if (topic && topic !== "all") {
    url.searchParams.set("topic", topic);
  } else {
    url.searchParams.delete("topic");
  }
  history.replaceState({ topic }, "", url);
}

function matchesQuery(article, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const dateMatch = (article.date || "").toLowerCase().includes(q);
  const titleMatch = (article.title || "").toLowerCase().includes(q);
  const tagMatch = (article.tags || []).some((tag) =>
    String(tag).toLowerCase().includes(q)
  );

  return dateMatch || titleMatch || tagMatch;
}

function renderArticleCards(articles) {
  articleGrid.innerHTML = "";

  if (!articles.length) {
    articleGrid.innerHTML = "<p>No matching writings.</p>";
    return;
  }

  for (const article of articles) {
    const card = document.createElement("a");
    card.className = "article-card";
    card.href = getArticleUrl(article);

    const tagsHtml = (article.tags || [])
      .map((tag) => `<span>#${escapeHtml(tag)}</span>`)
      .join(" ");

    const thumbHtml = article.thumbnail
      ? `<img src="${escapeHtml(article.thumbnail)}" alt="${escapeHtml(article.title)}" loading="lazy" />`
      : "";

    const dateHtml = article.date
      ? `<span class="card-date-badge">${escapeHtml(article.date)}</span>`
      : "";

    card.innerHTML = `
      <div class="card-thumb-box">
        ${thumbHtml}
        ${dateHtml}
      </div>
      <div class="card-title">${escapeHtml(article.title)}</div>
      <div class="card-tags">${tagsHtml}</div>
    `;

    articleGrid.appendChild(card);
  }
}

function renderFilteredArticles() {
  const query = searchInput ? searchInput.value : "";

  const filtered = allArticles.filter((article) => {
    const topicOk = activeTopic === "all" || article.topic === activeTopic;
    return topicOk && matchesQuery(article, query);
  });

  renderArticleCards(filtered);
}

function bindEvents() {
  for (const btn of topicButtons) {
    btn.addEventListener("click", (event) => {
      const topic = btn.dataset.topic || "all";
      if (btn.tagName === "A") {
        event.preventDefault();
      }
      setActiveTopicButton(topic);
      syncTopicQuery(topic);
      renderFilteredArticles();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", renderFilteredArticles);
  }

  window.addEventListener("popstate", () => {
    const params = new URLSearchParams(window.location.search);
    setActiveTopicButton(params.get("topic") || "all");
    renderFilteredArticles();
  });
}

async function init() {
  bindEvents();

  const initialTopic = new URLSearchParams(window.location.search).get("topic") || "all";
  setActiveTopicButton(initialTopic);

  articleGrid.innerHTML = "<p>Loading writings...</p>";

  try {
    const response = await fetch(DATA_URL, { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    allArticles = Array.isArray(data) ? [...data] : [];
    allArticles.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    renderFilteredArticles();
  } catch (err) {
    articleGrid.innerHTML = `<p>Could not load <code>${escapeHtml(DATA_URL)}</code>.</p>`;
  }
}

init();
