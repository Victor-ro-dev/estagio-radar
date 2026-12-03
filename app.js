const state = {
  meta: null,
  jobs: [],
  search: "",
  modality: "Todas",
  area: "Todas",
  onlyNew: false,
  sort: "score",
};

const els = {
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  lastUpdatedBadge: document.getElementById("last-updated-badge"),
  kpiTotal: document.getElementById("kpi-total"),
  kpiNew: document.getElementById("kpi-new"),
  kpiHigh: document.getElementById("kpi-high"),
  kpiAvg: document.getElementById("kpi-avg"),
  tipsToggle: document.getElementById("tips-toggle"),
  tipsContent: document.getElementById("tips-content"),
  dailySummary: document.getElementById("daily-summary"),
  generalTips: document.getElementById("general-cv-tips"),
  searchInput: document.getElementById("search-input"),
  onlyNewToggle: document.getElementById("only-new-toggle"),
  sortSelect: document.getElementById("sort-select"),
  modalityPills: document.getElementById("modality-pills"),
  areaPills: document.getElementById("area-pills"),
  resultsCount: document.getElementById("results-count"),
  jobsContainer: document.getElementById("jobs-container"),
  emptyState: document.getElementById("empty-state"),
  emptyTitle: document.getElementById("empty-title"),
  emptyDescription: document.getElementById("empty-description"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),
  historyWrap: document.getElementById("history-wrap"),
  historyTbody: document.getElementById("history-tbody"),
  historyEmpty: document.getElementById("history-empty"),
  toast: document.getElementById("toast"),
};

function initTheme() {
  const saved = localStorage.getItem("estagio-radar-theme");
  const theme = saved === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", theme);
  els.themeIcon.textContent = theme === "light" ? "🌙" : "☀️";
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "light" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("estagio-radar-theme", next);
  els.themeIcon.textContent = next === "light" ? "🌙" : "☀️";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTime(iso) {
  if (!iso) return "Sem data";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

function formatDate(isoDate) {
  if (!isoDate) return "—";
  const parts = String(isoDate).split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("visible");
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => {
    els.toast.classList.remove("visible");
  }, 2400);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("Texto copiado para a área de transferência!");
  } catch {
    showToast("Não foi possível copiar automaticamente.");
  }
}

function scoreClass(score) {
  if (score >= 80) return "score-high";
  if (score >= 65) return "score-mid";
  return "score-low";
}

function renderMeta(meta, jobs) {
  const totalOpen = meta?.total_open ?? jobs.length;
  const newToday = meta?.new_today ?? jobs.filter((j) => j.is_new_today).length;
  const highMatch = meta?.high_match_count ?? jobs.filter((j) => Number(j.match_score) >= 80).length;
  const avgMatch =
    meta?.avg_match ??
    (jobs.length ? Math.round(jobs.reduce((acc, j) => acc + Number(j.match_score || 0), 0) / jobs.length) : 0);

  els.lastUpdatedBadge.textContent = meta?.last_updated
    ? `Última atualização: ${formatDateTime(meta.last_updated)}`
    : "Aguardando execução";

  els.kpiTotal.textContent = String(totalOpen);
  els.kpiNew.textContent = String(newToday);
  els.kpiHigh.textContent = String(highMatch);
  els.kpiAvg.textContent = `${avgMatch}%`;

  els.dailySummary.textContent =
    meta?.daily_summary || "Nenhuma execução concluída ainda.";

  const tips = Array.isArray(meta?.general_cv_tips) ? meta.general_cv_tips : [];
  els.generalTips.innerHTML = "";
  if (tips.length === 0) {
    const li = document.createElement("li");
    li.textContent = "As recomendações diárias consolidadas aparecerão após a primeira busca.";
    els.generalTips.appendChild(li);
  } else {
    tips.forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      els.generalTips.appendChild(li);
    });
  }

  const history = Array.isArray(meta?.history) ? [...meta.history].reverse() : [];
  els.historyTbody.innerHTML = "";
  if (history.length === 0) {
    els.historyWrap.classList.add("hidden");
    els.historyEmpty.classList.remove("hidden");
  } else {
    els.historyWrap.classList.remove("hidden");
    els.historyEmpty.classList.add("hidden");
    history.forEach((row) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="mono">${escapeHtml(formatDate(row.date))}</td>
        <td>${escapeHtml(row.total_open ?? 0)}</td>
        <td>${escapeHtml(row.new_today ?? 0)}</td>
        <td>${escapeHtml(row.high_match ?? 0)}</td>
        <td class="mono">${escapeHtml(row.avg_match ?? 0)}%</td>
      `;
      els.historyTbody.appendChild(tr);
    });
  }
}

function getFilteredJobs() {
  const q = state.search.trim().toLowerCase();

  const filtered = state.jobs.filter((job) => {
    if (state.modality !== "Todas" && job.modality !== state.modality) return false;
    if (state.area !== "Todas" && job.area !== state.area) return false;
    if (state.onlyNew && !job.is_new_today) return false;
    if (!q) return true;

    const haystack = [
      job.title,
      job.company,
      job.location,
      job.modality,
      job.area,
      job.summary,
      ...(job.matched_skills || []),
      ...(job.missing_skills || []),
      ...(job.cv_changes?.ats_keywords || []),
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });

  filtered.sort((a, b) => {
    if (state.sort === "company") {
      return String(a.company || "").localeCompare(String(b.company || ""), "pt-BR");
    }
    if (state.sort === "recent") {
      const da = String(a.posted_at || a.verified_at || "");
      const db = String(b.posted_at || b.verified_at || "");
      if (db !== da) return db.localeCompare(da);
      return Number(b.match_score || 0) - Number(a.match_score || 0);
    }
    const diff = Number(b.match_score || 0) - Number(a.match_score || 0);
    if (diff !== 0) return diff;
    return Number(Boolean(b.is_new_today)) - Number(Boolean(a.is_new_today));
  });

  return filtered;
}

function renderListItems(items, emptyFallback) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<li>${escapeHtml(emptyFallback)}</li>`;
  }
  return items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function renderJobs() {
  const jobs = getFilteredJobs();
  els.resultsCount.textContent = `${jobs.length} ${jobs.length === 1 ? "vaga exibida" : "vagas exibidas"}`;
  els.jobsContainer.innerHTML = "";

  if (jobs.length === 0) {
    els.emptyState.classList.remove("hidden");
    const hasTotal = state.jobs.length > 0;
    els.emptyTitle.textContent = hasTotal
      ? "Nenhuma vaga corresponde aos filtros"
      : "Nenhuma vaga carregada ainda";
    els.emptyDescription.textContent = hasTotal
      ? "Tente limpar a busca ou selecionar outra modalidade/área para visualizar todas as oportunidades."
      : "O Radar Diário de Estágios executa todos os dias às 12:00 (horário de São Paulo). Assim que a primeira busca rodar, as oportunidades, scores de aderência e sugestões de currículo aparecerão aqui.";
    els.resetFiltersBtn.classList.toggle("hidden", !hasTotal);
    return;
  }

  els.emptyState.classList.add("hidden");

  jobs.forEach((job) => {
    const score = Math.round(Number(job.match_score || 0));
    const matched = Array.isArray(job.matched_skills) ? job.matched_skills : [];
    const missing = Array.isArray(job.missing_skills) ? job.missing_skills : [];
    const cv = job.cv_changes || {};
    const bullets = Array.isArray(cv.bullet_suggestions) ? cv.bullet_suggestions : [];
    const highlights = Array.isArray(cv.highlight_experiences) ? cv.highlight_experiences : [];
    const keywords = Array.isArray(cv.ats_keywords) ? cv.ats_keywords : [];

    const copyPayload = [
      cv.summary_tweak ? `Resumo sugerido:\n${cv.summary_tweak}` : "",
      bullets.length ? `Bullets sugeridos:\n- ${bullets.join("\n- ")}` : "",
      keywords.length ? `Palavras-chave ATS:\n${keywords.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const card = document.createElement("article");
    card.className = "job-card";

    card.innerHTML = `
      <div class="job-top">
        <div class="job-title-wrap">
          <div class="job-badges">
            ${job.is_new_today ? `<span class="badge badge-new">Nova hoje</span>` : ""}
            <span class="badge">${escapeHtml(job.modality || "Remoto")}</span>
            <span class="badge badge-area">${escapeHtml(job.area || "TI / Tech")}</span>
          </div>
          <h3 class="job-title">${escapeHtml(job.title)}</h3>
          <div class="job-meta">
            <strong>${escapeHtml(job.company)}</strong>
            <span>📍 ${escapeHtml(job.location || "Brasil")}</span>
            <span>🔎 ${escapeHtml(job.source || "Web")}</span>
            <span>📅 Verificada em ${escapeHtml(formatDate(job.verified_at || job.posted_at))}</span>
          </div>
        </div>

        <div class="job-actions-top">
          <div class="score-pill ${scoreClass(score)}">
            <span>${score}%</span>
            <small>Aderência</small>
          </div>
          <a class="btn btn-primary" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">
            Candidatar-se ↗
          </a>
        </div>
      </div>

      <p class="job-summary">${escapeHtml(job.summary || "")}</p>

      <div class="skills-row">
        ${matched.map((s) => `<span class="skill-chip skill-match">✓ ${escapeHtml(s)}</span>`).join("")}
        ${missing.map((s) => `<span class="skill-chip skill-gap">+ ${escapeHtml(s)}</span>`).join("")}
      </div>

      <div class="job-details-grid">
        <details class="detail-box">
          <summary>Análise de Aderência</summary>
          <div class="detail-body">
            <div>
              <h4>Pontos fortes no seu perfil</h4>
              <ul>${renderListItems(job.strengths, "Alinhamento geral com o perfil técnico.")}</ul>
            </div>
            <div>
              <h4>Pontos de atenção / gaps</h4>
              <ul>${renderListItems(job.gaps, "Sem lacunas críticas identificadas.")}</ul>
            </div>
          </div>
        </details>

        <details class="detail-box">
          <summary>O que ajustar no currículo</summary>
          <div class="detail-body">
            ${
              cv.summary_tweak
                ? `<div>
                    <div class="copy-row">
                      <h4>Ajuste no resumo</h4>
                      ${
                        copyPayload
                          ? `<button type="button" class="btn btn-ghost btn-small copy-btn">Copiar sugestões</button>`
                          : ""
                      }
                    </div>
                    <p style="margin:0">${escapeHtml(cv.summary_tweak)}</p>
                  </div>`
                : ""
            }
            <div>
              <h4>Experiências / projetos para destacar</h4>
              <ul>${renderListItems(highlights, "Destacar estágios na CNH e Camim Coach.")}</ul>
            </div>
            <div>
              <h4>Sugestões de bullets</h4>
              <ul>${renderListItems(bullets, "Adaptar os resultados mensuráveis dos projetos recentes.")}</ul>
            </div>
            ${
              keywords.length
                ? `<div>
                    <h4>Palavras-chave ATS</h4>
                    <div class="skills-row">
                      ${keywords.map((k) => `<span class="skill-chip skill-match">${escapeHtml(k)}</span>`).join("")}
                    </div>
                  </div>`
                : ""
            }
          </div>
        </details>
      </div>
    `;

    const copyBtn = card.querySelector(".copy-btn");
    if (copyBtn && copyPayload) {
      copyBtn.addEventListener("click", () => copyText(copyPayload));
    }

    els.jobsContainer.appendChild(card);
  });
}

function bindEvents() {
  els.themeToggle.addEventListener("click", toggleTheme);

  els.tipsToggle.addEventListener("click", () => {
    const expanded = els.tipsToggle.getAttribute("aria-expanded") === "true";
    els.tipsToggle.setAttribute("aria-expanded", String(!expanded));
    els.tipsContent.classList.toggle("hidden", expanded);
  });

  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderJobs();
  });

  els.onlyNewToggle.addEventListener("change", (e) => {
    state.onlyNew = e.target.checked;
    renderJobs();
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderJobs();
  });

  els.modalityPills.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-modality]");
    if (!btn) return;
    state.modality = btn.dataset.modality;
    els.modalityPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    renderJobs();
  });

  els.areaPills.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-area]");
    if (!btn) return;
    state.area = btn.dataset.area;
    els.areaPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    renderJobs();
  });

  els.resetFiltersBtn.addEventListener("click", () => {
    state.search = "";
    state.modality = "Todas";
    state.area = "Todas";
    state.onlyNew = false;
    state.sort = "score";
    els.searchInput.value = "";
    els.onlyNewToggle.checked = false;
    els.sortSelect.value = "score";
    els.modalityPills.querySelectorAll(".pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.modality === "Todas");
    });
    els.areaPills.querySelectorAll(".pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.area === "Todas");
    });
    renderJobs();
  });
}

async function loadData() {
  const bust = Date.now();
  try {
    const [metaRes, jobsRes] = await Promise.all([
      fetch(`./data/meta.json?v=${bust}`),
      fetch(`./data/jobs.json?v=${bust}`),
    ]);
    if (!metaRes.ok || !jobsRes.ok) throw new Error("Falha ao carregar dados JSON");
    state.meta = await metaRes.json();
    const jobsData = await jobsRes.json();
    state.jobs = Array.isArray(jobsData) ? jobsData : [];
  } catch (err) {
    console.error(err);
    state.meta = {
      daily_summary: "Não foi possível carregar os dados do radar no momento.",
      general_cv_tips: [],
      history: [],
    };
    state.jobs = [];
  }
  renderMeta(state.meta, state.jobs);
  renderJobs();
}

initTheme();
bindEvents();
loadData();
