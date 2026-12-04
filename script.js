const criteria = [
  "Frequência e pontualidade",
  "Participação nas aulas",
  "Entrega de atividades",
  "Organização e material",
  "Comportamento e respeito",
  "Relacionamento com colegas",
  "Autonomia"
];
const criterionKeys = [
  "attendance",
  "participation",
  "assignments",
  "organization",
  "conduct",
  "relationships",
  "autonomy"
];

const students = [];
let currentCouncil = null;
const councilHistory = [];
let currentUser = null;
let currentDashboard = null;
let availableClasses = [];
let availableCouncils = [];

function initials(name) { return name.split(" ").slice(0,2).map(p => p[0]).join(""); }
function situationLabel(s) { return s === "atencao" ? "Em atenção" : s === "pendente" ? "Pendente" : "Avaliado"; }
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}
function formatAverage(value) {
  return value === null || value === undefined ? "—" : Number(value).toFixed(1).replace(".", ",");
}

const referralLabels = {
  no_concerns: "Aprovado sem ressalvas",
  pedagogical_follow_up: "Acompanhamento pedagógico",
  contact_guardians: "Conversa com responsáveis",
  subject_remediation: "Reforço em disciplina específica"
};

function criterionAverages() {
  const evaluated = students.filter(student => student[4] !== "pendente");
  return criteria.map((_, criterionIndex) => {
    if (!evaluated.length) return 0;
    const total = evaluated.reduce((sum, student) => sum + Number(student[6][criterionIndex].replace(",", ".")), 0);
    return total / evaluated.length;
  });
}

function renderCriterionCards(apiAverages) {
  const averages = apiAverages
    ? criterionKeys.map(key => apiAverages[key])
    : criterionAverages();
  document.getElementById("criteriaGrid").innerHTML = criteria.map((criterion, index) => {
    const average = averages[index];
    return `<article class="criterion-card"><div class="criterion-top"><h3>${criterion}</h3><strong>${formatAverage(average)}<span>/5</span></strong></div><div class="progress"><i style="width:${(average || 0) * 20}%"></i></div></article>`;
  }).join("");
}

function renderDashboardSummary() {
  const evaluated = students.filter(student => student[4] !== "pendente");
  const pendingCount = students.length - evaluated.length;
  const attentionCount = students.filter(student => student[4] === "atencao").length;
  const average = currentDashboard ? currentDashboard.classAverage : evaluated.length
    ? evaluated.reduce((total, student) => total + student[3], 0) / evaluated.length
    : null;
  const counts = currentDashboard?.studentCounts;

  document.getElementById("classAverage").innerHTML = `${formatAverage(average)}<span>/5</span>`;
  document.getElementById("evaluatedCount").textContent = counts ? counts.evaluated : evaluated.length;
  document.getElementById("pendingCount").textContent = counts ? counts.pending : pendingCount;
  document.getElementById("attentionCount").textContent = counts ? counts.attention : attentionCount;
  document.querySelector('[data-filter="todos"] span').textContent = counts ? counts.total : students.length;
  document.querySelector('[data-filter="avaliado"] span').textContent = counts
    ? counts.evaluatedWithoutAttention
    : evaluated.length - attentionCount;
  document.querySelector('[data-filter="pendente"] span').textContent = counts ? counts.pending : pendingCount;
  document.querySelector('[data-filter="atencao"] span').textContent = counts ? counts.attention : attentionCount;
  renderCriterionCards(currentDashboard?.criteriaAverages);
}

let activeFilter = "todos";
function renderStudents() {
  renderDashboardSummary();
  const search = document.getElementById("studentSearch").value.trim().toLowerCase();
  const filtered = students.filter(s => {
    const filterMatch = activeFilter === "todos" || s[4] === activeFilter;
    return filterMatch && s[0].toLowerCase().includes(search);
  });
  document.getElementById("studentTable").innerHTML = filtered.length ? filtered.slice(0,16).map(s => `
    <tr>
      <td><div class="student-cell"><span class="student-avatar">${escapeHtml(s[2])}</span><div><strong>${escapeHtml(s[0])}</strong><span>Nº ${String(students.indexOf(s)+1).padStart(3,"0")}</span></div></div></td>
      <td><span class="average">${formatAverage(s[4] === "pendente" ? null : s[3])}</span></td>
      <td><span class="situation ${s[4]}">${situationLabel(s[4])}</span></td>
      <td>${s[5] === "Não definido" ? '<span class="referral-badge">Não definido</span>' : s[5]}</td>
      <td><button class="action-link" data-student="${students.indexOf(s)}">Ver ficha</button></td>
    </tr>`).join("") : `<tr><td colspan="5" style="text-align:center;color:#6b7280;height:120px">Nenhum aluno encontrado.</td></tr>`;
}
renderStudents();

document.getElementById("filterTabs").addEventListener("click", e => {
  const button = e.target.closest("button");
  if (!button) return;
  document.querySelectorAll("#filterTabs button").forEach(b => b.classList.remove("active"));
  button.classList.add("active");
  activeFilter = button.dataset.filter;
  renderStudents();
});
document.getElementById("studentSearch").addEventListener("input", renderStudents);

async function openStudent(index) {
  if (!currentCouncil) {
    showToast("Crie um conselho para consultar as fichas dos alunos.");
    return;
  }
  const s = students[index];
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  const detail = await apiRequest(
    `/councils/${currentCouncil.id}/students/${s.id}`,
    { token }
  );
  document.getElementById("modalAvatar").textContent = s[2];
  document.getElementById("studentModalTitle").textContent = s[0];
  document.getElementById("modalMeta").textContent = `${currentCouncil.classroom} • ${currentCouncil.term}`;
  document.getElementById("modalAverage").textContent = formatAverage(detail.average);
  document.getElementById("referralSelect").value = detail.referral?.type || "no_concerns";
  document.getElementById("modalCriteria").innerHTML = criteria.map((criterion, index) => {
    const value = detail.criteriaAverages[criterionKeys[index]];
    const width = value === null ? 0 : value * 20;
    return `<div class="criterion-row"><div><span>${escapeHtml(criterion)}</span><span>${formatAverage(value)} / 5</span></div><div class="progress"><i style="width:${width}%"></i></div></div>`;
  }).join("");
  const observations = document.getElementById("modalObservations");
  observations.replaceChildren();
  if (detail.observations.length) {
    for (const observation of detail.observations) {
      const card = document.createElement("div");
      card.className = "observation-card";
      const teacher = document.createElement("strong");
      teacher.textContent = observation.teacherName;
      const text = document.createElement("p");
      text.textContent = observation.text;
      card.append(teacher, text);
      observations.append(card);
    }
  } else {
    const empty = document.createElement("p");
    empty.className = "empty-observations";
    empty.textContent = "Nenhuma observação registrada.";
    observations.append(empty);
  }
  document.getElementById("studentModal").dataset.index = index;
  document.getElementById("studentModal").classList.add("open");
}

document.getElementById("studentTable").addEventListener("click", e => {
  const button = e.target.closest("[data-student]");
  if (button) openStudent(Number(button.dataset.student)).catch(error => showToast(error.message));
});

document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => {
  document.getElementById(button.dataset.close).classList.remove("open");
}));
document.querySelectorAll(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", e => {
  if (e.target === backdrop) backdrop.classList.remove("open");
}));

document.getElementById("saveReferral").addEventListener("click", async () => {
  if (!currentCouncil) {
    showToast("Crie um conselho antes de definir encaminhamentos.");
    return;
  }
  try {
    const index = Number(document.getElementById("studentModal").dataset.index);
    await apiRequest(`/councils/${currentCouncil.id}/students/${students[index].id}/referral`, {
      method: "PUT",
      token: sessionStorage.getItem(ACCESS_TOKEN_KEY),
      body: { type: document.getElementById("referralSelect").value }
    });
    document.getElementById("studentModal").classList.remove("open");
    await loadCouncilData(sessionStorage.getItem(ACCESS_TOKEN_KEY), currentCouncil.id);
    showToast("Encaminhamento definido com sucesso.");
  } catch (error) {
    showToast(error.message);
  }
});

document.querySelector(".close-council").addEventListener("click", () => {
  if (currentCouncil) document.getElementById("confirmModal").classList.add("open");
});
document.getElementById("confirmClose").addEventListener("click", async () => {
  if (!currentCouncil) return;
  try {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    await apiRequest(`/councils/${currentCouncil.id}/close`, { method: "POST", token });
    document.getElementById("confirmModal").classList.remove("open");
    await loadCouncilData(token);
    showToast("Conselho fechado com sucesso.");
  } catch (error) {
    showToast(error.message);
  }
});

function openCreateCouncil() {
  document.getElementById("createCouncilForm").reset();
  document.getElementById("createCouncilModal").classList.add("open");
}

document.getElementById("createCouncilForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  try {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    const result = await apiRequest("/councils", {
      method: "POST",
      token,
      body: {
        classId: document.getElementById("councilClass").value,
        schoolYear: new Date().getFullYear(),
        term: Number(document.getElementById("councilTerm").value)
      }
    });
    document.getElementById("createCouncilModal").classList.remove("open");
    activeFilter = "todos";
    document.getElementById("studentSearch").value = "";
    document.querySelectorAll("#filterTabs button").forEach(button =>
      button.classList.toggle("active", button.dataset.filter === "todos")
    );
    await loadCouncilData(token, result.id);
    showToast("Conselho criado com sucesso.");
  } catch (error) {
    showToast(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

function renderCouncilView() {
  const hasCouncil = Boolean(currentCouncil);
  const isOpen = currentCouncil?.status === "open";
  const status = document.getElementById("councilStatus");
  status.hidden = !hasCouncil;
  status.className = `status-badge ${isOpen ? "open" : "closed"}`;
  status.innerHTML = `<i></i> Conselho ${isOpen ? "aberto" : "fechado"}`;
  document.getElementById("councilMeta").textContent = hasCouncil
    ? `Turma ${currentCouncil.classroom} • ${currentCouncil.term}`
    : "Nenhum conselho disponível";
  const studentsMeta = document.getElementById("studentsCouncilMeta");
  if (studentsMeta) {
    studentsMeta.textContent = hasCouncil
      ? `Turma ${currentCouncil.classroom} • ${students.length} alunos`
      : "Nenhum conselho disponível";
  }
  document.getElementById("councilWorkspace").hidden = !hasCouncil;
  document.getElementById("noOpenCouncil").hidden = hasCouncil;
  document.getElementById("closeCouncilButton").hidden =
    !isOpen || !currentUser;
  renderStudents();
  renderEvaluationTable();
  updateReportSummary();
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.querySelector("p").textContent = message;
  toast.classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

async function openEvaluation(index) {
  const student = students[index];
  if (!currentCouncil || currentCouncil.status !== "open") {
    showToast("Não é possível avaliar um conselho fechado.");
    return;
  }
  if (!currentUser?.assignedClassIds?.includes(currentCouncil.classId)) {
    showToast("Você não está associado a esta turma.");
    return;
  }
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  let savedEvaluation = null;
  try {
    savedEvaluation = await apiRequest(
      `/councils/${currentCouncil.id}/students/${student.id}/my-evaluation`,
      { token }
    );
  } catch (error) {
    if (error.status !== 404) {
      showToast(error.message);
      return;
    }
  }
  document.getElementById("evalAvatar").textContent = student[2];
  document.getElementById("evalTitle").textContent = student[0];
  document.getElementById("evalMeta").textContent = `${currentCouncil.classroom} • ${currentCouncil.term}`;
  document.getElementById("evaluationGrid").innerHTML = criteria.map((criterion, index) => `
    <div class="eval-row"><label>${escapeHtml(criterion)}</label><div class="score-options">
      ${[0,1,2,3,4,5].map(n => `<label><input type="radio" name="criterion-${index}" value="${n}" ${savedEvaluation?.scores[criterionKeys[index]] === n ? "checked" : ""}><span>${n}</span></label>`).join("")}
    </div></div>`).join("");
  document.getElementById("evaluationObservation").value = savedEvaluation?.observation || "";
  document.getElementById("evaluationModal").className = "modal-backdrop open";
  document.getElementById("evaluationModal").dataset.index = index;
}
document.getElementById("saveEvaluation").addEventListener("click", async () => {
  if (!currentCouncil || currentCouncil.status !== "open") {
    showToast("Crie um conselho antes de salvar avaliações.");
    return;
  }
  const index = Number(document.getElementById("evaluationModal").dataset.index);
  const scores = criterionKeys.map((_, criterionIndex) => {
    const selected = document.querySelector(`input[name="criterion-${criterionIndex}"]:checked`);
    return selected ? Number(selected.value) : null;
  });
  if (scores.some(score => score === null || score < 0 || score > 5)) {
    showToast("Preencha todos os critérios com uma nota de 0 a 5.");
    return;
  }
  const student = students[index];
  const scoreData = Object.fromEntries(criterionKeys.map((key, scoreIndex) => [key, scores[scoreIndex]]));
  try {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
    await apiRequest(`/councils/${currentCouncil.id}/students/${student.id}/my-evaluation`, {
      method: "PUT",
      token,
      body: {
        scores: scoreData,
        observation: document.getElementById("evaluationObservation").value.trim()
      }
    });
    document.getElementById("evaluationModal").classList.remove("open");
    await loadCouncilData(token, currentCouncil.id);
    showToast("Avaliação salva com sucesso.");
  } catch (error) {
    showToast(error.message);
  }
});

const navTitles = {
  dashboard:["Conselho de Classe","Painel"], students:["Conselho de Classe","Alunos"],
  evaluations:["Conselho de Classe","Avaliações"], history:["Conselho de Classe","Histórico"],
  reports:["Conselho de Classe","Relatórios"], settings:["Conselho de Classe","Configurações"]
};

function renderOtherPages() {
  document.getElementById("students").innerHTML = `
    <div class="page-heading"><div><h1>Alunos da turma</h1><p id="studentsCouncilMeta">Nenhum conselho disponível</p></div></div>
    <div class="table-section"><div class="table-toolbar"><strong>Lista completa</strong><label class="search-box"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input placeholder="Buscar aluno..." oninput="filterOtherTable(this.value)"></label></div>
    <div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Média geral</th><th>Situação</th><th>Encaminhamento</th><th>Ação</th></tr></thead><tbody id="allStudentsTable"></tbody></table></div></div>`;
  renderAllStudents("");

  document.getElementById("evaluations").innerHTML = `
    <div class="page-heading"><div><h1>Avaliações</h1><p id="evaluationCouncilMeta">Nenhum conselho disponível</p></div></div>
    <div class="table-section"><div class="table-toolbar"><strong>Alunos da turma</strong><label class="search-box"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input placeholder="Buscar aluno..."></label></div>
    <div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Situação</th><th>Média geral</th><th>Ação</th></tr></thead><tbody id="evaluationTable"></tbody></table></div></div>`;
  renderEvaluationTable();

  renderHistory();

  document.getElementById("reports").innerHTML = `
    <div class="page-heading"><div><h1>Relatórios</h1><p>Resumo do conselho atual</p></div></div>
    <div class="summary-grid">${["Média geral","Avaliados","Pendentes","Em atenção"].map(label=>`<article class="placeholder-card">${label}<br><b class="report-value" style="font-size:22px"></b></article>`).join("")}</div>
    <div class="criteria-section"><div class="section-heading"><h2>Comparação por critério</h2></div><div class="criteria-grid" id="reportCriteria"></div></div>`;

  document.getElementById("settings").innerHTML = `
    <div class="page-heading"><div><h1>Configurações</h1><p>Preferências da conta e do sistema</p></div></div>
    <div class="empty-section"><h2>Dados do usuário</h2><p style="color:#6b7280"><span id="settingsUserName"></span> • <span id="settingsUserRole"></span> • <span id="settingsUserEmail"></span></p><hr style="border:0;border-top:1px solid #e5e7eb;margin:20px 0"><h3>Preferências</h3><label style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" checked> Receber notificações de avaliações pendentes</label><label style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" checked> Exibir situações em destaque no painel</label></div>`;
}
renderOtherPages();
renderCouncilView();

document.getElementById("allStudentsTable").addEventListener("click", event => {
  const button = event.target.closest("[data-student]");
  if (button) openStudent(Number(button.dataset.student)).catch(error => showToast(error.message));
});
document.getElementById("evaluationTable").addEventListener("click", event => {
  const button = event.target.closest("[data-evaluation]");
  if (button && !button.disabled) openEvaluation(Number(button.dataset.evaluation));
});
document.getElementById("history").addEventListener("click", event => {
  const button = event.target.closest("[data-history]");
  if (!button) return;
  document.getElementById("councilSelector").value = button.dataset.history;
  loadCouncilData(sessionStorage.getItem(ACCESS_TOKEN_KEY), button.dataset.history)
    .catch(error => showToast(error.message));
  document.querySelector('[data-page="dashboard"]').click();
});

function renderEvaluationTable() {
  const table = document.getElementById("evaluationTable");
  if (!table) return;
  const canEvaluate = currentUser?.role === "teacher" &&
    currentCouncil?.status === "open" &&
    currentUser.assignedClassIds?.includes(currentCouncil.classId);
  table.innerHTML = students.map((student, index) => `<tr><td><div class="student-cell"><span class="student-avatar">${escapeHtml(student[2])}</span><strong>${escapeHtml(student[0])}</strong></div></td><td><span class="situation ${student[4]}">${situationLabel(student[4])}</span></td><td><span class="average">${formatAverage(student[4] === "pendente" ? null : student[3])}</span></td><td><button class="action-link" data-evaluation="${index}" ${canEvaluate ? "" : "disabled"}>${canEvaluate ? "Avaliar aluno" : "Somente consulta"}</button></td></tr>`).join("");
  const meta = document.getElementById("evaluationCouncilMeta");
  meta.textContent = currentCouncil ? `Turma ${currentCouncil.classroom} • ${currentCouncil.term}` : "Nenhum conselho disponível";
  updateReportSummary();
}

function renderHistory() {
  const historyPage = document.getElementById("history");
  if (!historyPage) return;
  const rows = councilHistory.length ? councilHistory.map(council => `
    <tr><td><strong>${escapeHtml(council.classroom)}</strong></td><td>${escapeHtml(council.term)}</td><td><span class="status-badge closed"><i></i> Fechado</span></td><td>${escapeHtml(council.date)}</td><td><button class="action-link" data-history="${escapeHtml(council.id)}">Visualizar</button></td></tr>`).join("")
    : '<tr><td colspan="5" style="text-align:center;height:100px">Nenhum conselho encerrado.</td></tr>';
  historyPage.innerHTML = `
    <div class="page-heading"><div><h1>Histórico</h1><p>Conselhos encerrados disponíveis para consulta</p></div></div>
    <div class="table-section"><div class="table-wrap"><table><thead><tr><th>Turma</th><th>Bimestre</th><th>Status</th><th>Data de fechamento</th><th>Ação</th></tr></thead><tbody>
    ${rows}
    </tbody></table></div></div>`;
}

function updateReportSummary() {
  const evaluated = students.filter(student => student[4] !== "pendente");
  const average = currentDashboard
    ? formatAverage(currentDashboard.classAverage)
    : evaluated.length
      ? formatAverage(evaluated.reduce((total, student) => total + student[3], 0) / evaluated.length)
      : "—";
  const values = [
    average,
    currentDashboard?.studentCounts.evaluated ?? evaluated.length,
    currentDashboard?.studentCounts.pending ?? students.length - evaluated.length,
    currentDashboard?.studentCounts.attention ?? students.filter(student => student[4] === "atencao").length
  ];
  document.querySelectorAll(".report-value").forEach((value, index) => value.textContent = values[index]);
  const reportCriteria = document.getElementById("reportCriteria");
  if (reportCriteria) {
    const averages = currentDashboard
      ? criterionKeys.map(key => currentDashboard.criteriaAverages[key])
      : criterionAverages();
    reportCriteria.innerHTML = criteria.map((criterion, index) => {
      const criterionAverage = averages[index];
      return `<article class="criterion-card"><div class="criterion-top"><h3>${escapeHtml(criterion)}</h3><strong>${formatAverage(criterionAverage)}</strong></div><div class="progress"><i style="width:${(criterionAverage || 0) * 20}%"></i></div></article>`;
    }).join("");
  }
}

function renderAllStudents(search) {
  const rows = students.filter(s => s[0].toLowerCase().includes(search.toLowerCase())).map(s=>`
    <tr><td><div class="student-cell"><span class="student-avatar">${escapeHtml(s[2])}</span><strong>${escapeHtml(s[0])}</strong></div></td><td><span class="average">${formatAverage(s[4] === "pendente" ? null : s[3])}</span></td><td><span class="situation ${s[4]}">${situationLabel(s[4])}</span></td><td>${escapeHtml(s[5])}</td><td><button class="action-link" data-student="${students.indexOf(s)}">Ver ficha</button></td></tr>`).join("");
  document.getElementById("allStudentsTable").innerHTML = rows || '<tr><td colspan="5" style="text-align:center;height:100px">Nenhum aluno encontrado.</td></tr>';
}
function filterOtherTable(value) { renderAllStudents(value); }

document.querySelectorAll(".nav-item").forEach(item => item.addEventListener("click", () => {
  document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
  item.classList.add("active");
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const page = item.dataset.page;
  document.getElementById(page).classList.add("active");
  document.getElementById("breadcrumbParent").textContent = navTitles[page][0];
  document.getElementById("breadcrumbCurrent").textContent = navTitles[page][1];
  document.getElementById("sidebar").classList.remove("open");
}));

document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));

const API_BASE_URL = window.location.protocol === "file:"
  ? "http://127.0.0.1:3000/api/v1"
  : `${window.location.origin}/api/v1`;
const isLocalDevServer = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname) &&
  window.location.port !== "3000";
const LOCAL_API_BASE_URL = "http://127.0.0.1:3000/api/v1";
const ACCESS_TOKEN_KEY = "conselhoAccessToken";

async function apiRequest(route, { method = "GET", token, body } = {}) {
  const requestOptions = {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  };
  let response = await fetch(`${API_BASE_URL}${route}`, requestOptions);
  const isNonJsonNotFound = [404, 405].includes(response.status) &&
    !response.headers.get("content-type")?.includes("application/json");
  if (isLocalDevServer && isNonJsonNotFound) {
    response = await fetch(`${LOCAL_API_BASE_URL}${route}`, requestOptions);
  }
  if (response.status === 204) return null;
  const responseText = await response.text();
  if (!responseText) {
    throw new Error(`A API retornou uma resposta vazia (HTTP ${response.status}).`);
  }
  let payload;
  try {
    payload = JSON.parse(responseText);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error(`A API retornou uma resposta inválida (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const error = new Error(payload.error?.message || "Não foi possível concluir a operação.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

async function apiGetAll(route, token) {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const separator = route.includes("?") ? "&" : "?";
    const result = await apiRequest(`${route}${separator}page=${page}&pageSize=100`, { token });
    items.push(...result.data);
    totalPages = result.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}

function mapCouncilStudent(entry) {
  const name = entry.student.name;
  const student = [
    name,
    name.split(" ")[0],
    initials(name).toUpperCase(),
    entry.average || 0,
    { evaluated: "avaliado", pending: "pendente", attention: "atencao" }[entry.status],
    referralLabels[entry.referral] || "Não definido",
    criterionKeys.map(key => String(entry.criteriaAverages[key] ?? 0)),
    ""
  ];
  student.id = entry.student.id;
  student.classId = entry.student.classId;
  return student;
}

function councilTermLabel(term) {
  return `${term}º Bimestre`;
}

async function loadCouncilData(token, selectedCouncilId) {
  const [classes, councils] = await Promise.all([
    apiGetAll("/classes", token),
    apiGetAll("/councils", token)
  ]);
  availableClasses = classes;
  availableCouncils = councils;

  const classSelect = document.getElementById("councilClass");
  const selectableClasses = currentUser?.role === "coordinator"
    ? classes
    : classes.filter(classroom => currentUser?.assignedClassIds?.includes(classroom.id));
  classSelect.innerHTML = '<option value="">Selecione uma turma</option>' +
    selectableClasses.map(classroom =>
      `<option value="${escapeHtml(classroom.id)}">${escapeHtml(classroom.name)}</option>`
    ).join("");

  const councilSelect = document.getElementById("councilSelector");
  const councilContainer = document.getElementById("councilSelectorContainer");
  councilSelect.innerHTML = councils.map(council => {
    const label = `${council.class.name} • ${council.schoolYear} • ${councilTermLabel(council.term)} • ${council.status === "open" ? "Aberto" : "Fechado"}`;
    return `<option value="${escapeHtml(council.id)}">${escapeHtml(label)}</option>`;
  }).join("");
  councilContainer.hidden = councils.length === 0;

  councilHistory.splice(0, councilHistory.length, ...councils
    .filter(council => council.status === "closed")
    .map(council => ({
      id: council.id,
      classroom: council.class.name,
      term: councilTermLabel(council.term),
      date: new Intl.DateTimeFormat("pt-BR").format(new Date(council.closedAt || council.openedAt))
    })));

  let selectedCouncil = councils.find(council => council.id === selectedCouncilId);
  if (!selectedCouncil) {
    for (const council of councils.filter(entry => entry.status === "open")) {
      const firstStudentPage = await apiRequest(
        `/councils/${council.id}/students?page=1&pageSize=1`,
        { token }
      );
      if (firstStudentPage.data.length) {
        selectedCouncil = council;
        break;
      }
    }
  }
  selectedCouncil = selectedCouncil ||
    councils.find(council => council.status === "open") ||
    councils[0];
  if (!selectedCouncil) {
    currentCouncil = null;
    currentDashboard = null;
    students.splice(0, students.length);
    renderCouncilView();
    renderHistory();
    return;
  }

  councilSelect.value = selectedCouncil.id;
  const [dashboard, councilStudents] = await Promise.all([
    apiRequest(`/councils/${selectedCouncil.id}/dashboard`, { token }),
    apiGetAll(`/councils/${selectedCouncil.id}/students`, token)
  ]);
  currentCouncil = {
    id: selectedCouncil.id,
    classId: selectedCouncil.class.id,
    classroom: selectedCouncil.class.name,
    term: councilTermLabel(selectedCouncil.term),
    schoolYear: selectedCouncil.schoolYear,
    status: selectedCouncil.status,
    openedAt: selectedCouncil.openedAt
  };
  currentDashboard = dashboard;
  students.splice(0, students.length, ...councilStudents.map(mapCouncilStudent));
  renderCouncilView();
  renderHistory();
}

function showAuthMessage(message, isError) {
  const element = document.getElementById("authMessage");
  element.textContent = message;
  element.hidden = !message;
  element.classList.toggle("error", Boolean(isError));
}

function switchAuthMode(mode) {
  const registering = mode === "register";
  document.getElementById("loginForm").hidden = registering;
  document.getElementById("registerForm").hidden = !registering;
  document.getElementById("authTitle").textContent = registering ? "Crie sua conta" : "Bem-vindo de volta";
  document.getElementById("authSubtitle").textContent = registering
    ? "Cadastre-se para participar do Conselho de Classe."
    : "Entre para acessar o Conselho de Classe.";
  document.querySelectorAll("[data-auth-mode]").forEach(button => {
    const active = button.dataset.authMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  showAuthMessage("", false);
}

async function showAuthenticatedApp(user, token) {
  const roleNames = { coordinator: "Coordenadora", teacher: "Professor(a)" };
  currentUser = user;
  document.querySelector('[data-page="dashboard"]').click();
  const userInitials = initials(user.name).toUpperCase();
  document.getElementById("profileName").textContent = user.name;
  document.getElementById("profileRole").textContent = roleNames[user.role] || "Usuário";
  document.getElementById("profileAvatar").textContent = userInitials;
  document.getElementById("topbarAvatar").textContent = userInitials;

  const isCoordinator = user.role === "coordinator";
  document.getElementById("closeCouncilButton").hidden = true;
  document.getElementById("referralSelect").disabled = !isCoordinator;
  document.getElementById("saveReferral").hidden = !isCoordinator;
  document.getElementById("settingsUserName").textContent = user.name;
  document.getElementById("settingsUserRole").textContent = roleNames[user.role] || "Usuário";
  document.getElementById("settingsUserEmail").textContent = user.email;

  await loadCouncilData(token);
  document.getElementById("authScreen").hidden = true;
  document.getElementById("appShell").hidden = false;
}

document.querySelectorAll("[data-auth-mode]").forEach(button => {
  button.addEventListener("click", () => switchAuthMode(button.dataset.authMode));
});

document.getElementById("councilSelector").addEventListener("change", event => {
  loadCouncilData(sessionStorage.getItem(ACCESS_TOKEN_KEY), event.currentTarget.value)
    .catch(error => showToast(error.message));
});

document.querySelectorAll("[data-password-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.passwordToggle);
    const isVisible = input.type === "password";
    input.type = isVisible ? "text" : "password";
    button.setAttribute("aria-pressed", String(isVisible));
    button.setAttribute("aria-label", isVisible ? "Ocultar senha" : "Mostrar senha");
    button.querySelector("span").textContent = isVisible ? "Ocultar" : "Mostrar";
  });
});

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  showAuthMessage("", false);
  try {
    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: {
        email: form.elements.email.value.trim(),
        password: form.elements.password.value
      }
    });
    sessionStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
    await showAuthenticatedApp(result.user, result.accessToken);
  } catch (error) {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    currentUser = null;
    showAuthMessage(
      error instanceof TypeError
        ? "Não foi possível conectar à API. Verifique se o servidor e o banco estão disponíveis."
        : error.message,
      true
    );
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById("registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('[type="submit"]');
  const password = form.elements.password.value;
  const passwordConfirmation = form.elements.passwordConfirmation.value;
  if (password !== passwordConfirmation) {
    showAuthMessage("As senhas não conferem.", true);
    return;
  }
  submitButton.disabled = true;
  showAuthMessage("", false);
  try {
    const result = await apiRequest("/auth/register", {
      method: "POST",
      body: {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        password,
        passwordConfirmation
      }
    });
    form.reset();
    switchAuthMode("login");
    document.getElementById("loginEmail").value = "";
    showAuthMessage(result.message, false);
    document.getElementById("loginEmail").focus();
  } catch (error) {
    showAuthMessage(
      error instanceof TypeError
        ? "Não foi possível conectar à API. Verifique se o servidor e o banco estão disponíveis."
        : error.message,
      true
    );
  } finally {
    submitButton.disabled = false;
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  let logoutFailed = false;
  try {
    if (token) await apiRequest("/auth/logout", { method: "POST", token });
  } catch {
    logoutFailed = true;
  } finally {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    document.getElementById("appShell").hidden = true;
    document.getElementById("authScreen").hidden = false;
    currentUser = null;
    currentCouncil = null;
    currentDashboard = null;
    availableClasses = [];
    availableCouncils = [];
    councilHistory.splice(0, councilHistory.length);
    students.splice(0, students.length);
    document.getElementById("councilSelector").replaceChildren();
    document.getElementById("councilSelectorContainer").hidden = true;
    document.getElementById("councilClass").innerHTML = '<option value="">Selecione uma turma</option>';
    renderCouncilView();
    renderHistory();
    switchAuthMode("login");
    document.getElementById("loginPassword").value = "";
  }
  if (logoutFailed) {
    showAuthMessage("A sessão local foi encerrada, mas a API não confirmou o logout.", true);
  }
});

async function restoreSession() {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (!token) return;
  try {
    const user = await apiRequest("/auth/me", { token });
    await showAuthenticatedApp(user, token);
  } catch (error) {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    currentUser = null;
    showAuthMessage(
      error instanceof TypeError
        ? "Não foi possível conectar à API. Verifique se o servidor e o banco estão disponíveis."
        : error.message,
      true
    );
  }
}

restoreSession();
