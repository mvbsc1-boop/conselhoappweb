const criteria = [
  "Frequência e pontualidade",
  "Participação nas aulas",
  "Entrega de atividades",
  "Organização e material",
  "Comportamento e respeito",
  "Relacionamento com colegas",
  "Autonomia"
];

const students = [
  ["Ana Beatriz Costa","Ana","AB",4.2,"avaliado","Acompanhamento pedagógico",["4,5","4,0","4,3","4,1","4,2","4,0","4,3"]],
  ["Carlos Eduardo Lima","Carlos","CE",2.3,"atencao","Conversa com responsáveis",["2,8","2,1","2,0","2,5","2,2","2,4","2,1"]],
  ["Davi Henrique Souza","Davi","DH",3.9,"avaliado","Aprovado sem ressalvas",["4,0","3,8","4,2","3,7","4,1","3,9","3,6"]],
  ["Gabriel Santos","Gabriel","GS",0,"pendente","Não definido",["0","0","0","0","0","0","0"]],
  ["Isabella Martins","Isabella","IM",4.5,"avaliado","Aprovado sem ressalvas",["4,7","4,4","4,6","4,3","4,5","4,6","4,4"]],
  ["João Pedro Alves","João","JP",2.1,"atencao","Reforço em disciplina específica",["2,0","2,3","1,8","2,2","2,4","2,0","2,0"]],
  ["Larissa Oliveira","Larissa","LO",3.6,"avaliado","Aprovado sem ressalvas",["3,8","3,5","3,7","3,4","3,6","3,8","3,4"]],
  ["Lucas Gabriel Rocha","Lucas","LR",3.2,"avaliado","Acompanhamento pedagógico",["3,4","3,0","3,5","3,1","3,3","3,2","2,9"]],
  ["Maria Clara Ribeiro","Maria","MC",4.1,"avaliado","Aprovado sem ressalvas",["4,2","4,0","4,3","4,1","4,0","4,2","3,9"]],
  ["Mariana Ferreira","Mariana","MF",2.4,"atencao","Conversa com responsáveis",["2,5","2,3","2,1","2,6","2,2","2,4","2,7"]],
  ["Mateus Nascimento","Mateus","MN",3.7,"avaliado","Aprovado sem ressalvas",["3,9","3,6","3,8","3,5","3,7","3,9","3,5"]],
  ["Pedro Henrique Dias","Pedro","PH",0,"pendente","Não definido",["0","0","0","0","0","0","0"]],
  ["Rafael Augusto","Rafael","RA",3.4,"avaliado","Aprovado sem ressalvas",["3,5","3,3","3,6","3,2","3,4","3,5","3,3"]],
  ["Sofia Almeida","Sofia","SA",4.3,"avaliado","Aprovado sem ressalvas",["4,4","4,2","4,5","4,1","4,3","4,4","4,2"]],
  ["Thiago Barbosa","Thiago","TB",3.1,"avaliado","Acompanhamento pedagógico",["3,3","3,0","3,2","2,9","3,1","3,2","3,0"]],
  ["Vitória Gomes","Vitória","VG",0,"pendente","Não definido",["0","0","0","0","0","0","0"]],
  ["Camila Mendes","Camila","CM",4.2,"avaliado","Aprovado sem ressalvas",["4,3","4,1","4,4","4,0","4,2","4,3","4,1"]],
  ["Enzo Carvalho","Enzo","EC",3.8,"avaliado","Aprovado sem ressalvas",["4,0","3,7","3,9","3,6","3,8","3,9","3,7"]],
  ["Heitor Borges","Heitor","HB",3.5,"avaliado","Aprovado sem ressalvas",["3,6","3,4","3,7","3,3","3,5","3,6","3,4"]],
  ["Luna Vieira","Luna","LV",4.0,"avaliado","Aprovado sem ressalvas",["4,1","3,9","4,2","3,8","4,0","4,1","3,9"]],
  ["Nicolas Duarte","Nicolas","ND",2.8,"avaliado","Acompanhamento pedagógico",["3,0","2,7","2,9","2,6","2,8","2,9","2,7"]],
  ["Otávio Ramos","Otávio","OR",0,"pendente","Não definido",["0","0","0","0","0","0","0"]],
  ["Pietra Campos","Pietra","PC",3.9,"avaliado","Aprovado sem ressalvas",["4,0","3,8","4,1","3,7","3,9","4,0","3,8"]],
  ["Samira Lopes","Samira","SL",3.3,"avaliado","Aprovado sem ressalvas",["3,4","3,2","3,5","3,1","3,3","3,4","3,2"]],
  ["Arthur Moura","Arthur","AM",3.7,"avaliado","Acompanhamento pedagógico",["3,8","3,6","3,9","3,5","3,7","3,8","3,6"]],
  ["Beatriz Cunha","Beatriz","BC",4.4,"avaliado","Aprovado sem ressalvas",["4,5","4,3","4,6","4,2","4,4","4,5","4,3"]],
  ["Felipe Teixeira","Felipe","FT",3.0,"avaliado","Aprovado sem ressalvas",["3,1","2,9","3,2","2,8","3,0","3,1","2,9"]],
  ["Giovana Nunes","Giovana","GN",3.6,"avaliado","Aprovado sem ressalvas",["3,7","3,5","3,8","3,4","3,6","3,7","3,5"]],
  ["Henrique Pinto","Henrique","HP",2.9,"avaliado","Acompanhamento pedagógico",["3,0","2,8","3,1","2,7","2,9","3,0","2,8"]],
  ["Júlia Freitas","Júlia","JF",4.1,"avaliado","Aprovado sem ressalvas",["4,2","4,0","4,3","3,9","4,1","4,2","4,0"]],
  ["Kevin Moreira","Kevin","KM",3.4,"avaliado","Aprovado sem ressalvas",["3,5","3,3","3,6","3,2","3,4","3,5","3,3"]],
  ["Melissa Correia","Melissa","MS",3.8,"avaliado","Aprovado sem ressalvas",["3,9","3,7","4,0","3,6","3,8","3,9","3,7"]]
];

function initials(name) { return name.split(" ").slice(0,2).map(p => p[0]).join(""); }
function situationLabel(s) { return s === "atencao" ? "Em atenção" : s === "pendente" ? "Pendente" : "Avaliado"; }

const criterionMeans = [4.1,3.8,3.9,3.7,4.0,3.8,3.6];
document.getElementById("criteriaGrid").innerHTML = criteria.map((c,i) =>
  `<article class="criterion-card"><div class="criterion-top"><h3>${c}</h3><strong>${criterionMeans[i].toFixed(1).replace(".",",")}<span>/5</span></strong></div><div class="progress"><i style="width:${criterionMeans[i]*20}%"></i></div></article>`
).join("");

let activeFilter = "todos";
function renderStudents() {
  const search = document.getElementById("studentSearch").value.trim().toLowerCase();
  const filtered = students.filter(s => {
    const filterMatch = activeFilter === "todos" || s[3] === 0 && activeFilter === "pendente" || s[4] === activeFilter;
    return filterMatch && s[0].toLowerCase().includes(search);
  });
  document.getElementById("studentTable").innerHTML = filtered.length ? filtered.slice(0,16).map(s => `
    <tr>
      <td><div class="student-cell"><span class="student-avatar">${s[2]}</span><div><strong>${s[0]}</strong><span>Nº ${String(students.indexOf(s)+1).padStart(3,"0")}</span></div></div></td>
      <td><span class="average">${s[3] ? s[3].toFixed(1).replace(".",",") : "—"}</span></td>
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

function openStudent(index) {
  const s = students[index];
  document.getElementById("modalAvatar").textContent = s[2];
  document.getElementById("studentModalTitle").textContent = s[0];
  document.getElementById("modalAverage").textContent = s[3] ? s[3].toFixed(1).replace(".",",") : "—";
  document.getElementById("referralSelect").value = s[5] === "Não definido" ? "Aprovado sem ressalvas" : s[5];
  document.getElementById("modalCriteria").innerHTML = criteria.map((c,i) => `
    <div class="criterion-row"><div><span>${c}</span><span>${s[6][i]} / 5</span></div><div class="progress"><i style="width:${parseFloat(s[6][i].replace(",","."))*20}%"></i></div></div>`).join("");
  document.getElementById("modalObservations").innerHTML = s[3] ? `
    <div class="observation-card"><strong>Prof. João Silva</strong><p>O aluno demonstra participação adequada nas aulas e mantém boa relação com os colegas.</p></div>
    <div class="observation-card"><strong>Prof. Maria Santos</strong><p>Apresenta bom desempenho geral. Recomenda-se manter o acompanhamento contínuo.</p></div>` : '<p style="color:#6b7280;font-size:12px">Nenhuma observação registrada.</p>';
  document.getElementById("studentModal").dataset.index = index;
  document.getElementById("studentModal").classList.add("open");
}

document.getElementById("studentTable").addEventListener("click", e => {
  const button = e.target.closest("[data-student]");
  if (button) openStudent(Number(button.dataset.student));
});

document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => {
  document.getElementById(button.dataset.close).classList.remove("open");
}));
document.querySelectorAll(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", e => {
  if (e.target === backdrop) backdrop.classList.remove("open");
}));

document.getElementById("saveReferral").addEventListener("click", () => {
  const index = Number(document.getElementById("studentModal").dataset.index);
  students[index][5] = document.getElementById("referralSelect").value;
  document.getElementById("studentModal").classList.remove("open");
  renderStudents();
  showToast("Encaminhamento definido com sucesso.");
});

document.querySelector(".close-council").addEventListener("click", () => document.getElementById("confirmModal").classList.add("open"));
document.getElementById("confirmClose").addEventListener("click", () => {
  document.getElementById("confirmModal").classList.remove("open");
  const badge = document.querySelector(".status-badge");
  badge.className = "status-badge closed";
  badge.innerHTML = "<i></i> Conselho fechado";
  showToast("Conselho fechado com sucesso.");
});

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.querySelector("p").textContent = message;
  toast.classList.add("show");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function openEvaluation(index) {
  const s = students[index];
  document.getElementById("evalAvatar").textContent = s[2];
  document.getElementById("evalTitle").textContent = s[0];
  document.getElementById("evaluationGrid").innerHTML = criteria.map((c,i) => `
    <div class="eval-row"><label>${c}</label><div class="score-options">
      ${[0,1,2,3,4,5].map(n => `<label><input type="radio" name="criterion-${i}" value="${n}" ${n === (s[3] ? Math.round(s[3]) : 3) ? "checked" : ""}><span>${n}</span></label>`).join("")}
    </div></div>`).join("");
  document.getElementById("evaluationObservation").value = "";
  document.getElementById("evaluationModal").className = "modal-backdrop open";
  document.getElementById("evaluationModal").dataset.index = index;
}
document.getElementById("saveEvaluation").addEventListener("click", () => {
  document.getElementById("evaluationModal").classList.remove("open");
  showToast("Avaliação salva com sucesso.");
});

const navTitles = {
  dashboard:["Conselho de Classe","Painel"], students:["Conselho de Classe","Alunos"],
  evaluations:["Conselho de Classe","Avaliações"], history:["Conselho de Classe","Histórico"],
  reports:["Conselho de Classe","Relatórios"], settings:["Conselho de Classe","Configurações"]
};

function renderOtherPages() {
  document.getElementById("students").innerHTML = `
    <div class="page-heading"><div><h1>Alunos da turma</h1><p>Turma 2º INFO A • 32 alunos</p></div></div>
    <div class="table-section"><div class="table-toolbar"><strong>Lista completa</strong><label class="search-box"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input placeholder="Buscar aluno..." oninput="filterOtherTable(this.value)"></label></div>
    <div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Média geral</th><th>Situação</th><th>Encaminhamento</th><th>Ação</th></tr></thead><tbody id="allStudentsTable"></tbody></table></div></div>`;
  renderAllStudents("");

  document.getElementById("evaluations").innerHTML = `
    <div class="page-heading"><div><h1>Avaliações</h1><p>Turma 2º INFO A • 2º Bimestre</p></div></div>
    <div class="table-section"><div class="table-toolbar"><strong>Alunos da turma</strong><label class="search-box"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input placeholder="Buscar aluno..."></label></div>
    <div class="table-wrap"><table><thead><tr><th>Aluno</th><th>Situação</th><th>Média geral</th><th>Ação</th></tr></thead><tbody id="evaluationTable"></tbody></table></div></div>`;
  document.getElementById("evaluationTable").innerHTML = students.map((s,i)=>`<tr><td><div class="student-cell"><span class="student-avatar">${s[2]}</span><strong>${s[0]}</strong></div></td><td><span class="situation ${s[4]}">${situationLabel(s[4])}</span></td><td><span class="average">${s[3] ? s[3].toFixed(1).replace(".",",") : "—"}</span></td><td><button class="action-link" onclick="openEvaluation(${i})">${s[3] ? "Editar avaliação" : "Avaliar"}</button></td></tr>`).join("");

  document.getElementById("history").innerHTML = `
    <div class="page-heading"><div><h1>Histórico</h1><p>Conselhos encerrados disponíveis para consulta</p></div></div>
    <div class="table-section"><div class="table-wrap"><table><thead><tr><th>Turma</th><th>Bimestre</th><th>Status</th><th>Data de fechamento</th><th>Ação</th></tr></thead><tbody>
    <tr><td><strong>2º INFO A</strong></td><td>1º Bimestre</td><td><span class="status-badge closed"><i></i> Fechado</span></td><td>18/04/2026</td><td><button class="action-link" data-history="2º INFO A">Visualizar</button></td></tr>
    <tr><td><strong>1º ADM B</strong></td><td>2º Bimestre</td><td><span class="status-badge closed"><i></i> Fechado</span></td><td>06/07/2026</td><td><button class="action-link" data-history="1º ADM B">Visualizar</button></td></tr>
    </tbody></table></div></div>`;

  document.getElementById("reports").innerHTML = `
    <div class="page-heading"><div><h1>Relatórios</h1><p>Resumo do conselho atual</p></div></div>
    <div class="summary-grid">${["Média geral<br><b style='font-size:22px'>3,8</b>","Avaliados<br><b style='font-size:22px'>28</b>","Pendentes<br><b style='font-size:22px'>4</b>","Em atenção<br><b style='font-size:22px'>3</b>"].map((text,i)=>`<article class="placeholder-card">${text}</article>`).join("")}</div>
    <div class="criteria-section"><div class="section-heading"><h2>Comparação por critério</h2></div><div class="criteria-grid">${criteria.map((c,i)=>`<article class="criterion-card"><div class="criterion-top"><h3>${c}</h3><strong>${criterionMeans[i].toFixed(1).replace(".",",")}</strong></div><div class="progress"><i style="width:${criterionMeans[i]*20}%"></i></div></article>`).join("")}</div></div>`;

  document.getElementById("settings").innerHTML = `
    <div class="page-heading"><div><h1>Configurações</h1><p>Preferências da conta e do sistema</p></div></div>
    <div class="empty-section"><h2>Dados do usuário</h2><p style="color:#6b7280">Ana Luiza • Coordenadora • ana.luiza@escola.edu.br</p><hr style="border:0;border-top:1px solid #e5e7eb;margin:20px 0"><h3>Preferências</h3><label style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" checked> Receber notificações de avaliações pendentes</label><label style="display:flex;align-items:center;gap:8px;margin:10px 0"><input type="checkbox" checked> Exibir situações em destaque no painel</label></div>`;
}
renderOtherPages();

function renderAllStudents(search) {
  const rows = students.filter(s => s[0].toLowerCase().includes(search.toLowerCase())).map((s,i)=>`
    <tr><td><div class="student-cell"><span class="student-avatar">${s[2]}</span><strong>${s[0]}</strong></div></td><td><span class="average">${s[3] ? s[3].toFixed(1).replace(".",",") : "—"}</span></td><td><span class="situation ${s[4]}">${situationLabel(s[4])}</span></td><td>${s[5]}</td><td><button class="action-link" onclick="openStudent(${i})">Ver ficha</button></td></tr>`).join("");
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
