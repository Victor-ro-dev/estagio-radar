const state = {
  meta: null,
  jobs: [],
  cvBase: null,
  companies: [],
  route: "vagas",
  companySearch: "",
  companyCategory: "Todas",
  activeCvJob: null,
  activeCvLang: "pt",
  search: "",
  modality: "Todas",
  area: "Todas",
  onlyNew: false,
  sort: "score",
};

const CONTACT_STORAGE_KEY = "estagio-radar-private-contact";

const els = {
  themeToggle: document.getElementById("theme-toggle"),
  themeIcon: document.getElementById("theme-icon"),
  contactSettingsBtn: document.getElementById("contact-settings-btn"),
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
  cvModal: document.getElementById("cv-modal"),
  cvModalBadge: document.getElementById("cv-modal-badge"),
  cvModalTitle: document.getElementById("cv-modal-title"),
  cvModalSubtitle: document.getElementById("cv-modal-subtitle"),
  cvModalClose: document.getElementById("cv-modal-close"),
  cvLangPt: document.getElementById("cv-lang-pt"),
  cvLangEn: document.getElementById("cv-lang-en"),
  cvToggleContact: document.getElementById("cv-toggle-contact"),
  cvContactDrawer: document.getElementById("cv-contact-drawer"),
  localEmailInput: document.getElementById("local-email-input"),
  localPhoneInput: document.getElementById("local-phone-input"),
  saveLocalContact: document.getElementById("save-local-contact"),
  clearLocalContact: document.getElementById("clear-local-contact"),
  cvAdaptationsBar: document.getElementById("cv-adaptations-bar"),
  cvCopyText: document.getElementById("cv-copy-text"),
  cvPrintPdf: document.getElementById("cv-print-pdf"),
  cvPaper: document.getElementById("cv-paper"),
  tabVagas: document.getElementById("tab-vagas"),
  tabEmpresas: document.getElementById("tab-empresas"),
  tabVagasCount: document.getElementById("tab-vagas-count"),
  tabEmpresasCount: document.getElementById("tab-empresas-count"),
  viewVagas: document.getElementById("view-vagas"),
  viewEmpresas: document.getElementById("view-empresas"),
  compKpiTotal: document.getElementById("comp-kpi-total"),
  compKpiActive: document.getElementById("comp-kpi-active"),
  compKpiPortals: document.getElementById("comp-kpi-portals"),
  companySearchInput: document.getElementById("company-search-input"),
  companyCategoryPills: document.getElementById("company-category-pills"),
  companiesCount: document.getElementById("companies-count"),
  companiesContainer: document.getElementById("companies-container"),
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
          <div class="job-action-buttons">
            <a class="btn btn-primary" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">
              Candidatar-se ↗
            </a>
            <button type="button" class="btn btn-cv open-cv-btn">
              📄 CV ATS desta vaga
            </button>
          </div>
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

    const openCvBtn = card.querySelector(".open-cv-btn");
    if (openCvBtn) {
      openCvBtn.addEventListener("click", () => openCvModal(job));
    }

    els.jobsContainer.appendChild(card);
  });
}

/* ===========================
   ATS CV Tailoring & Modal
   =========================== */

function getLocalContact() {
  try {
    const raw = localStorage.getItem(CONTACT_STORAGE_KEY);
    if (!raw) return { email: "", phone: "" };
    const parsed = JSON.parse(raw);
    return {
      email: String(parsed.email || "").trim(),
      phone: String(parsed.phone || "").trim(),
    };
  } catch {
    return { email: "", phone: "" };
  }
}

function detectPreferredLang(job) {
  if (!job) return "pt";
  const text = `${job.title || ""} ${job.cv_changes?.summary_tweak || ""}`.toLowerCase();
  if (
    text.includes("versão em inglês") ||
    text.includes("currículo em inglês") ||
    text.includes("cv em inglês") ||
    /\b(intern|engineer|associate|remote work|forward deployed)\b/i.test(job.title || "")
  ) {
    return "en";
  }
  return "pt";
}

function normalizeToken(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function extractJobSignalText(job) {
  return normalizeToken(
    [
      job.title,
      job.company,
      job.area,
      job.modality,
      job.summary,
      ...(job.matched_skills || []),
      ...(job.cv_changes?.ats_keywords || []),
      ...(job.cv_changes?.highlight_experiences || []),
    ].join(" ")
  );
}

function scoreTagsAgainstSignal(tags, signal) {
  if (!Array.isArray(tags)) return 0;
  let score = 0;
  tags.forEach((tag) => {
    const norm = normalizeToken(tag);
    if (norm && signal.includes(norm)) score += 2;
  });
  return score;
}

function buildTailoredSummary(job, lang, cvLang) {
  if (!job) return cvLang.default_summary;
  const kws = (job.cv_changes?.ats_keywords || []).slice(0, 6);
  const kwText = kws.join(", ");
  const isJunior = /\[júnior\]|junior|associate|engineer i/i.test(job.title || "");
  const cleanTitle = String(job.title || "")
    .replace(/\[[^\]]+\]\s*/g, "")
    .replace(/\s*\(100% Remoto\)/gi, "")
    .trim();

  if (lang === "en") {
    const level = isJunior
      ? "Software & AI Engineer (2+ years of hands-on production experience; B.Sc. Computer Engineering, Dec 2028)"
      : "Computer Engineering student (Expected Graduation: Dec 2028) and Software/AI Engineer with 2+ years of hands-on production experience";
    return `${level}, aligned with ${cleanTitle} at ${job.company}. Proven track record delivering production systems, automations, and data/AI pipelines across ${kwText || "Python, C#/.NET, TypeScript, SQL, Databricks, Docker, and LLM Agents"}, with fluent English (C1) and 100% remote collaboration experience.`;
  }

  const levelPt = isJunior
    ? "Engenheiro de Software/IA com mais de 2 anos de experiência prática em produção (Engenharia da Computação – Facens, Dez/2028)"
    : "Estudante de Engenharia da Computação (6º semestre – previsão de formatura: Dez/2028) e Engenheiro de Software/IA com mais de 2 anos de experiência prática";
  return `${levelPt}, com foco direcionado à vaga de ${cleanTitle} (${job.company}). Experiência comprovada em entregas de produção envolvendo ${kwText || "Python, C#/.NET, React/Next.js, SQL, Databricks, Power BI, Docker e Agentes de IA"}, com Inglês C1, Espanhol B1 e histórico de resultados mensuráveis em times híbridos e remotos.`;
}

function buildTailoredCv(job, lang) {
  const base = state.cvBase;
  if (!base) return null;
  const cvLang = base[lang] || base.pt;
  const signal = job ? extractJobSignalText(job) : "";

  const experience = cvLang.experience.map((exp) => {
    const bullets = [...exp.bullets]
      .map((b, idx) => ({
        text: b.text,
        score: job ? scoreTagsAgainstSignal(b.tags, signal) : 0,
        idx,
      }))
      .sort((a, b) => b.score - a.score || a.idx - b.idx)
      .map((b) => b.text);
    return {
      ...exp,
      expScore: job ? scoreTagsAgainstSignal(exp.tags, signal) : 0,
      bullets,
    };
  });

  const projects = [...cvLang.projects]
    .map((proj, idx) => ({
      ...proj,
      score: job ? scoreTagsAgainstSignal(proj.tags, signal) : 0,
      idx,
    }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const jobKeywords = (job?.cv_changes?.ats_keywords || []).map((k) => normalizeToken(k));
  const skills = cvLang.skills.map((group) => {
    const sortedItems = [...group.items]
      .map((item, idx) => {
        const norm = normalizeToken(item);
        const matched = jobKeywords.some((kw) => kw && (norm.includes(kw) || kw.includes(norm)));
        return { item, matched, idx };
      })
      .sort((a, b) => Number(b.matched) - Number(a.matched) || a.idx - b.idx)
      .map((x) => x.item);
    return { label: group.label, items: sortedItems };
  });

  const topProjectName = projects[0]?.title.split("–")[0].trim() || "CreditOps AI";
  const matchedKeywords = (job?.cv_changes?.ats_keywords || []).slice(0, 7);

  return {
    name: base.name,
    location: base.location,
    linkedin: base.linkedin,
    github: base.github,
    labels: cvLang.labels,
    summary: buildTailoredSummary(job, lang, cvLang),
    experience,
    projects,
    education: cvLang.education,
    certifications: cvLang.certifications,
    skills,
    languages: cvLang.languages,
    meta: {
      topProjectName,
      matchedKeywords,
    },
  };
}

function renderCvHtml(cv, contact, forPrint = false) {
  const contactParts = [cv.location];
  if (contact.email) contactParts.push(contact.email);
  if (contact.phone) contactParts.push(contact.phone);

  const missingContactHint =
    !forPrint && (!contact.email || !contact.phone)
      ? ` <span class="cv-contact-hint">· (clique em "Contatos locais" acima para incluir e-mail/telefone no PDF)</span>`
      : "";

  return `
    <h1>${escapeHtml(cv.name)}</h1>
    <p class="cv-contact-line">${escapeHtml(contactParts.join(" | "))}${missingContactHint}</p>
    <p class="cv-contact-line">${escapeHtml(cv.linkedin)} | ${escapeHtml(cv.github)}</p>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.summary)}</div>
      <p class="cv-summary-text">${escapeHtml(cv.summary)}</p>
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.experience)}</div>
      ${cv.experience
        .map(
          (exp) => `
        <div class="cv-entry">
          <div class="cv-entry-header">
            <div class="cv-entry-title"><strong>${escapeHtml(exp.company)}</strong>, ${escapeHtml(exp.role)}</div>
            <div class="cv-entry-period">${escapeHtml(exp.period)}</div>
          </div>
          <ul>
            ${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
          </ul>
        </div>
      `
        )
        .join("")}
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.projects)}</div>
      ${cv.projects
        .map(
          (proj) => `
        <div class="cv-entry">
          <div class="cv-entry-header">
            <div class="cv-entry-title"><strong>${escapeHtml(proj.title)}</strong></div>
            <div class="cv-entry-period">${escapeHtml(proj.period)}</div>
          </div>
          <ul>
            ${proj.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
          </ul>
        </div>
      `
        )
        .join("")}
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.education)}</div>
      ${cv.education
        .map(
          (ed) => `
        <div class="cv-entry">
          <div class="cv-entry-header">
            <div class="cv-entry-title"><strong>${escapeHtml(ed.institution)}</strong></div>
            <div class="cv-entry-period">${escapeHtml(ed.period)}</div>
          </div>
          <ul><li>${escapeHtml(ed.details)}</li></ul>
        </div>
      `
        )
        .join("")}
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.certifications)}</div>
      <ul>
        ${cv.certifications.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
      </ul>
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.skills)}</div>
      <ul>
        ${cv.skills
          .map(
            (s) =>
              `<li><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.items.join(", "))}</li>`
          )
          .join("")}
      </ul>
    </div>

    <div class="cv-section">
      <div class="cv-section-title">${escapeHtml(cv.labels.languages)}</div>
      <ul>
        ${cv.languages.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}
      </ul>
    </div>
  `;
}

function buildCvPlainText(cv, contact) {
  const lines = [];
  const contactParts = [cv.location, contact.email, contact.phone].filter(Boolean);
  lines.push(cv.name.toUpperCase());
  lines.push(contactParts.join(" | "));
  lines.push(`${cv.linkedin} | ${cv.github}`);
  lines.push("");
  lines.push(cv.labels.summary.toUpperCase());
  lines.push(cv.summary);
  lines.push("");
  lines.push(cv.labels.experience.toUpperCase());
  cv.experience.forEach((exp) => {
    lines.push(`${exp.company} — ${exp.role} (${exp.period})`);
    exp.bullets.forEach((b) => lines.push(`• ${b}`));
    lines.push("");
  });
  lines.push(cv.labels.projects.toUpperCase());
  cv.projects.forEach((proj) => {
    lines.push(`${proj.title} (${proj.period})`);
    proj.bullets.forEach((b) => lines.push(`• ${b}`));
    lines.push("");
  });
  lines.push(cv.labels.education.toUpperCase());
  cv.education.forEach((ed) => {
    lines.push(`${ed.institution} (${ed.period})`);
    lines.push(`• ${ed.details}`);
  });
  lines.push("");
  lines.push(cv.labels.certifications.toUpperCase());
  cv.certifications.forEach((c) => lines.push(`• ${c}`));
  lines.push("");
  lines.push(cv.labels.skills.toUpperCase());
  cv.skills.forEach((s) => lines.push(`• ${s.label}: ${s.items.join(", ")}`));
  lines.push("");
  lines.push(cv.labels.languages.toUpperCase());
  cv.languages.forEach((l) => lines.push(`• ${l}`));
  return lines.join("\n");
}

function renderActiveCv() {
  if (!state.cvBase) return;
  const job = state.activeCvJob;
  const lang = state.activeCvLang;
  const cv = buildTailoredCv(job, lang);
  const contact = getLocalContact();

  els.cvLangPt.classList.toggle("active", lang === "pt");
  els.cvLangEn.classList.toggle("active", lang === "en");

  if (job) {
    els.cvModalBadge.textContent = `CV ATS · ${Math.round(job.match_score || 0)}% Match`;
    els.cvModalTitle.textContent = `${job.company} — ${job.title}`;
    els.cvModalSubtitle.textContent = `${job.modality} · ${job.area} · Versão ${lang === "en" ? "English (ATS)" : "Português (ATS)"}`;
    els.cvAdaptationsBar.innerHTML = `
      <strong>Adaptações ATS aplicadas:</strong>
      <span>Resumo direcionado à vaga · Projeto principal no topo: <u>${escapeHtml(cv.meta.topProjectName)}</u> · Bullets e skills reordenados para: ${escapeHtml(cv.meta.matchedKeywords.join(", "))}</span>
    `;
  } else {
    els.cvModalBadge.textContent = "CV BASE";
    els.cvModalTitle.textContent = "Currículo Base & Contatos Locais";
    els.cvModalSubtitle.textContent = "Configure seus dados locais (salvos apenas no navegador)";
    els.cvAdaptationsBar.innerHTML = `<strong>Modo base:</strong> <span>Abra a partir de qualquer card de vaga para ver a variação ATS personalizada.</span>`;
  }

  els.cvPaper.innerHTML = renderCvHtml(cv, contact, false);
}

function openCvModal(job, openContactDrawer = false) {
  if (!state.cvBase) {
    showToast("Carregando base do currículo...");
    return;
  }
  state.activeCvJob = job || null;
  state.activeCvLang = detectPreferredLang(job);
  const contact = getLocalContact();
  els.localEmailInput.value = contact.email;
  els.localPhoneInput.value = contact.phone;
  els.cvContactDrawer.classList.toggle("hidden", !openContactDrawer);
  renderActiveCv();
  els.cvModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeCvModal() {
  els.cvModal.classList.add("hidden");
  document.body.style.overflow = "";
}

function printActiveCvPdf() {
  if (!state.cvBase) return;
  const job = state.activeCvJob;
  const cv = buildTailoredCv(job, state.activeCvLang);
  const contact = getLocalContact();
  const slugCompany = String(job?.company || "Base")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
  const docTitle = `CV_Victor_Rodrigues_${slugCompany}_${state.activeCvLang.toUpperCase()}`;

  const printWin = window.open("", "_blank", "width=900,height=1050");
  if (!printWin) {
    showToast("Permita pop-ups para gerar o PDF.");
    return;
  }

  printWin.document.write(`<!DOCTYPE html>
<html lang="${state.activeCvLang === "en" ? "en" : "pt-BR"}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    @page { size: A4; margin: 11mm 13mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: "Times New Roman", Times, Georgia, serif;
      font-size: 10.5pt;
      line-height: 1.32;
    }
    h1 {
      margin: 0 0 3px 0;
      text-align: center;
      font-size: 18pt;
      font-weight: 700;
      color: #000000;
    }
    .cv-contact-line {
      text-align: center;
      font-size: 9.8pt;
      margin: 0 0 2px 0;
    }
    .cv-section { margin-top: 9px; }
    .cv-section-title {
      text-align: center;
      font-size: 11pt;
      font-weight: 700;
      color: #000000;
      border-bottom: 0.8pt solid #000000;
      padding-bottom: 1.5px;
      margin: 0 0 5px 0;
      page-break-after: avoid;
    }
    .cv-summary-text { margin: 0; text-align: justify; }
    .cv-entry { margin-bottom: 6px; }
    .cv-entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10px;
      margin-bottom: 2px;
      page-break-after: avoid;
    }
    .cv-entry-title { font-size: 10.5pt; }
    .cv-entry-period { font-size: 9.8pt; white-space: nowrap; }
    ul { margin: 2px 0 4px 0; padding-left: 16px; }
    li { margin-bottom: 2px; text-align: justify; }
  </style>
</head>
<body>
  ${renderCvHtml(cv, contact, true)}
  <script>
    window.addEventListener("load", function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`);
  printWin.document.close();
}

function setRoute(route, updateHash = true) {
  const valid = route === "empresas" ? "empresas" : "vagas";
  state.route = valid;
  els.viewVagas.classList.toggle("hidden", valid !== "vagas");
  els.viewEmpresas.classList.toggle("hidden", valid !== "empresas");
  els.tabVagas.classList.toggle("active", valid === "vagas");
  els.tabEmpresas.classList.toggle("active", valid === "empresas");
  if (updateHash) {
    const targetHash = valid === "empresas" ? "#empresas" : "#vagas";
    if (window.location.hash !== targetHash) {
      history.replaceState(null, "", targetHash);
    }
  }
}

function syncRouteFromHash() {
  const hash = (window.location.hash || "").toLowerCase();
  setRoute(hash === "#empresas" ? "empresas" : "vagas", false);
}

function countOpenJobsForCompany(companyName) {
  const target = normalizeToken(companyName);
  const shortTarget = target.split("—")[0].split("(")[0].trim();
  return state.jobs.filter((j) => {
    const jc = normalizeToken(j.company);
    return (
      jc === target ||
      jc.includes(shortTarget) ||
      shortTarget.includes(jc)
    );
  }).length;
}

function renderCompanies() {
  const all = state.companies || [];
  const enriched = all.map((c) => ({
    ...c,
    openCount: c.category === "Portais & Plataformas" ? 0 : countOpenJobsForCompany(c.name),
  }));

  const portalsCount = enriched.filter((c) => c.category === "Portais & Plataformas").length;
  const companiesOnly = enriched.length - portalsCount;
  const activeCompaniesCount = enriched.filter((c) => c.openCount > 0).length;

  els.tabVagasCount.textContent = String(state.jobs.length);
  els.tabEmpresasCount.textContent = String(enriched.length);
  els.compKpiTotal.textContent = String(companiesOnly);
  els.compKpiActive.textContent = String(activeCompaniesCount);
  els.compKpiPortals.textContent = String(portalsCount);

  const q = normalizeToken(state.companySearch.trim());
  const filtered = enriched
    .filter((c) => {
      if (state.companyCategory === "Com vaga aberta" && c.openCount === 0) return false;
      if (
        state.companyCategory !== "Todas" &&
        state.companyCategory !== "Com vaga aberta" &&
        c.category !== state.companyCategory
      ) {
        return false;
      }
      if (!q) return true;
      return normalizeToken(`${c.name} ${c.category} ${c.regions} ${c.note || ""}`).includes(q);
    })
    .sort((a, b) => b.openCount - a.openCount || a.name.localeCompare(b.name, "pt-BR"));

  els.companiesCount.textContent = `${filtered.length} ${filtered.length === 1 ? "item exibido" : "itens exibidos"}`;
  els.companiesContainer.innerHTML = "";

  filtered.forEach((c) => {
    const card = document.createElement("article");
    card.className = `company-card${c.openCount > 0 ? " has-open" : ""}`;

    const statusBadge =
      c.openCount > 0
        ? `<span class="status-pill status-open">${c.openCount} ${c.openCount === 1 ? "vaga aberta" : "vagas abertas"}</span>`
        : c.category === "Portais & Plataformas"
        ? `<span class="status-pill status-monitored">Portal ativo</span>`
        : `<span class="status-pill status-monitored">Monitorada</span>`;

    card.innerHTML = `
      <div>
        <div class="company-card-top">
          <h3 class="company-name">${escapeHtml(c.name)}</h3>
          ${statusBadge}
        </div>
        <div class="company-meta">
          <span class="badge badge-area">${escapeHtml(c.category)}</span>
          <span>📍 ${escapeHtml(c.regions)}</span>
        </div>
        ${c.note ? `<p class="company-note">${escapeHtml(c.note)}</p>` : ""}
      </div>
      <div class="company-card-actions">
        ${
          c.openCount > 0
            ? `<button type="button" class="btn btn-cv btn-small view-company-jobs-btn">Ver no radar →</button>`
            : `<span class="kpi-hint">Em rotação diária</span>`
        }
        <a class="btn btn-ghost btn-small" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">
          Carreiras ↗
        </a>
      </div>
    `;

    const viewBtn = card.querySelector(".view-company-jobs-btn");
    if (viewBtn) {
      viewBtn.addEventListener("click", () => {
        const searchTerm = c.name.split("—")[0].split("(")[0].trim();
        state.search = searchTerm;
        state.modality = "Todas";
        state.area = "Todas";
        state.onlyNew = false;
        els.searchInput.value = searchTerm;
        els.onlyNewToggle.checked = false;
        els.modalityPills.querySelectorAll(".pill").forEach((p) => {
          p.classList.toggle("active", p.dataset.modality === "Todas");
        });
        els.areaPills.querySelectorAll(".pill").forEach((p) => {
          p.classList.toggle("active", p.dataset.area === "Todas");
        });
        renderJobs();
        setRoute("vagas", true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    els.companiesContainer.appendChild(card);
  });
}

function bindEvents() {
  els.themeToggle.addEventListener("click", toggleTheme);

  els.tabVagas.addEventListener("click", (e) => {
    e.preventDefault();
    setRoute("vagas", true);
  });

  els.tabEmpresas.addEventListener("click", (e) => {
    e.preventDefault();
    setRoute("empresas", true);
  });

  window.addEventListener("hashchange", syncRouteFromHash);

  els.companySearchInput.addEventListener("input", (e) => {
    state.companySearch = e.target.value;
    renderCompanies();
  });

  els.companyCategoryPills.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-cat]");
    if (!btn) return;
    state.companyCategory = btn.dataset.cat;
    els.companyCategoryPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    renderCompanies();
  });

  els.contactSettingsBtn.addEventListener("click", () => openCvModal(null, true));
  els.cvModalClose.addEventListener("click", closeCvModal);
  els.cvModal.addEventListener("click", (e) => {
    if (e.target === els.cvModal) closeCvModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.cvModal.classList.contains("hidden")) {
      closeCvModal();
    }
  });

  els.cvLangPt.addEventListener("click", () => {
    state.activeCvLang = "pt";
    renderActiveCv();
  });

  els.cvLangEn.addEventListener("click", () => {
    state.activeCvLang = "en";
    renderActiveCv();
  });

  els.cvToggleContact.addEventListener("click", () => {
    els.cvContactDrawer.classList.toggle("hidden");
  });

  els.saveLocalContact.addEventListener("click", () => {
    const payload = {
      email: els.localEmailInput.value.trim(),
      phone: els.localPhoneInput.value.trim(),
    };
    localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify(payload));
    els.cvContactDrawer.classList.add("hidden");
    renderActiveCv();
    showToast("Contatos salvos apenas neste navegador!");
  });

  els.clearLocalContact.addEventListener("click", () => {
    localStorage.removeItem(CONTACT_STORAGE_KEY);
    els.localEmailInput.value = "";
    els.localPhoneInput.value = "";
    renderActiveCv();
    showToast("Contatos locais removidos.");
  });

  els.cvCopyText.addEventListener("click", () => {
    if (!state.cvBase) return;
    const cv = buildTailoredCv(state.activeCvJob, state.activeCvLang);
    copyText(buildCvPlainText(cv, getLocalContact()));
  });

  els.cvPrintPdf.addEventListener("click", printActiveCvPdf);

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
    const [metaRes, jobsRes, cvRes, compRes] = await Promise.all([
      fetch(`./data/meta.json?v=${bust}`),
      fetch(`./data/jobs.json?v=${bust}`),
      fetch(`./data/cv-base.json?v=${bust}`),
      fetch(`./data/companies.json?v=${bust}`),
    ]);
    if (!metaRes.ok || !jobsRes.ok) throw new Error("Falha ao carregar dados JSON");
    state.meta = await metaRes.json();
    const jobsData = await jobsRes.json();
    state.jobs = Array.isArray(jobsData) ? jobsData : [];
    if (cvRes.ok) {
      state.cvBase = await cvRes.json();
    }
    if (compRes.ok) {
      const compData = await compRes.json();
      state.companies = Array.isArray(compData) ? compData : [];
    }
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
  renderCompanies();
}

initTheme();
syncRouteFromHash();
bindEvents();
loadData();
