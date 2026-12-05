const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

process.env.ADMIN_EMAIL = "coordenador@conselho.local";
process.env.ADMIN_PASSWORD = "Conselho123!";

const { createApiServer, createInitialDatabase } = require("../server");

async function setup(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "conselho-api-"));
  const databasePath = path.join(directory, "database.sqlite");
  let server = createApiServer({ databasePath });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  let baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    fs.rmSync(directory, { recursive: true, force: true });
  });
  async function restart() {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    server = createApiServer({ databasePath });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
    return baseUrl;
  }
  return { get baseUrl() { return baseUrl; }, restart };
}

test("cria a turma do terceiro ano uma única vez e mantém o cadastro após reiniciar", async (t) => {
  const context = await setup(t);
  let token = await login(context.baseUrl, "coordenador@conselho.local", "Conselho123!");
  let classes = await request(context.baseUrl, "/classes", { token });
  assert.equal(classes.body.data.filter((classroom) => classroom.name === "1º Ano").length, 1);
  assert.equal(classes.body.data.filter((classroom) => classroom.name === "2º Ano").length, 1);
  const thirdYearClasses = classes.body.data.filter((classroom) => classroom.name === "3º Ano");
  assert.equal(thirdYearClasses.length, 1);
  const thirdYearStudents = await request(
    context.baseUrl,
    `/classes/${thirdYearClasses[0].id}/students?pageSize=50`,
    { token }
  );
  assert.equal(thirdYearStudents.body.data.length, 32);
  const names = thirdYearStudents.body.data.map((student) => student.name);
  assert.deepEqual(names, [...names].sort((first, second) => first.localeCompare(second, "pt-BR")));
  const council = await request(context.baseUrl, "/councils", {
    method: "POST",
    token,
    body: { classId: thirdYearClasses[0].id, schoolYear: 2026, term: 1 }
  });
  const councilStudents = await request(context.baseUrl, `/councils/${council.body.id}/students?pageSize=50`, { token });
  assert.equal(councilStudents.body.data.length, 32);

  await context.restart();
  token = await login(context.baseUrl, "coordenador@conselho.local", "Conselho123!");
  classes = await request(context.baseUrl, "/classes", { token });
  assert.equal(classes.body.data.filter((classroom) => classroom.name === "1º Ano").length, 1);
  assert.equal(classes.body.data.filter((classroom) => classroom.name === "2º Ano").length, 1);
  assert.equal(classes.body.data.filter((classroom) => classroom.name === "3º Ano").length, 1);
  const studentsAfterRestart = await request(
    context.baseUrl,
    `/classes/${thirdYearClasses[0].id}/students?pageSize=50`,
    { token }
  );
  assert.equal(studentsAfterRestart.body.data.length, 32);
});

test("importa os dados JSON legados para SQLite sem apagar o arquivo original", async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "conselho-migration-"));
  const legacyJsonPath = path.join(directory, "database.json");
  const databasePath = path.join(directory, "database.sqlite");
  const legacy = createInitialDatabase();
  legacy.classes.push({
    id: "legacy-class",
    name: "Turma legada",
    active: true,
    teacherIds: [],
    createdAt: new Date().toISOString()
  });
  legacy.classes.push({
    id: "third-year-class",
    name: "3º Ano",
    active: true,
    teacherIds: [],
    createdAt: new Date().toISOString()
  });
  legacy.classes.push({
    id: "first-year-class",
    name: "1? ADM B",
    active: true,
    teacherIds: [],
    createdAt: new Date().toISOString()
  });
  legacy.classes.push({
    id: "second-year-class",
    name: "2? INFO A",
    active: true,
    teacherIds: [],
    createdAt: new Date().toISOString()
  });
  const legacySampleStudents = Array.from({ length: 10 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    const student = {
      id: `third-year-student-${number}`,
      name: `Estudante Exemplo ${number}`,
      classId: "third-year-class",
      active: true
    };
    legacy.students.push(student);
    return student;
  });
  legacy.councils.push({
    id: "third-year-council",
    classId: "third-year-class",
    schoolYear: 2026,
    term: 1,
    status: "open",
    openedAt: new Date().toISOString(),
    closedAt: null,
    studentSnapshots: legacySampleStudents.map((student) => ({
      studentId: student.id,
      name: student.name,
      active: true
    }))
  });
  legacy.councils.push({
    id: "third-year-empty-council",
    classId: "third-year-class",
    schoolYear: 2026,
    term: 2,
    status: "open",
    openedAt: new Date().toISOString(),
    closedAt: null,
    studentSnapshots: []
  });
  legacy.councils.push({
    id: "first-year-council",
    classId: "first-year-class",
    schoolYear: 2026,
    term: 1,
    status: "open",
    openedAt: new Date().toISOString(),
    closedAt: null,
    studentSnapshots: []
  });
  legacy.councils.push({
    id: "second-year-council",
    classId: "second-year-class",
    schoolYear: 2026,
    term: 1,
    status: "open",
    openedAt: new Date().toISOString(),
    closedAt: null,
    studentSnapshots: []
  });
  fs.writeFileSync(legacyJsonPath, JSON.stringify(legacy), "utf8");

  const server = createApiServer({ databasePath, legacyJsonPath });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    fs.rmSync(directory, { recursive: true, force: true });
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const token = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");
  const classes = await request(baseUrl, "/classes", { token });
  assert.equal(classes.body.data.some((classroom) => classroom.name === "Turma legada"), true);
  assert.equal(classes.body.data.some((classroom) => classroom.name === "1º Ano"), true);
  assert.equal(classes.body.data.some((classroom) => classroom.name === "2º Ano"), true);
  assert.equal(classes.body.data.some((classroom) => classroom.name === "1? ADM B"), false);
  assert.equal(classes.body.data.some((classroom) => classroom.name === "2? INFO A"), false);
  assert.equal(classes.body.data.some((classroom) => classroom.name === "3º Ano"), true);
  const firstYearCouncil = await request(baseUrl, "/councils/first-year-council", { token });
  assert.equal(firstYearCouncil.body.class.name, "1º Ano");
  const secondYearCouncil = await request(baseUrl, "/councils/second-year-council", { token });
  assert.equal(secondYearCouncil.body.class.name, "2º Ano");
  const councilStudents = await request(
    baseUrl,
    "/councils/third-year-council/students?pageSize=50",
    { token }
  );
  assert.equal(councilStudents.body.data.length, 32);
  assert.equal(councilStudents.body.data[0].student.name, "Alice Almeida");
  assert.equal(councilStudents.body.data[31].student.name, "Natalia Fernandes");
  const previouslyEmptyCouncilStudents = await request(
    baseUrl,
    "/councils/third-year-empty-council/students?pageSize=50",
    { token }
  );
  assert.equal(previouslyEmptyCouncilStudents.body.data.length, 32);
  assert.equal(fs.existsSync(legacyJsonPath), true);
});

test("cadastro público cria apenas conta de professor que pode autenticar", async (t) => {
  const { baseUrl } = await setup(t);
  const pageResponse = await fetch(baseUrl.replace("/api/v1", "/"));
  const loginPage = await pageResponse.text();
  assert.equal(pageResponse.status, 200);
  assert.match(loginPage, /id="loginForm"/);
  assert.match(loginPage, /id="registerForm"/);

  const registration = await request(baseUrl, "/auth/register", {
    method: "POST",
    body: {
      name: "Professora Nova",
      email: "nova.professora@escola.test",
      password: "SenhaSegura123!",
      passwordConfirmation: "SenhaSegura123!",
      role: "coordinator"
    }
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.role, "teacher");
  assert.equal("passwordHash" in registration.body.user, false);

  const token = await login(baseUrl, "nova.professora@escola.test", "SenhaSegura123!");
  const profile = await request(baseUrl, "/auth/me", { token });
  assert.equal(profile.body.role, "teacher");

  const duplicate = await request(baseUrl, "/auth/register", {
    method: "POST",
    body: {
      name: "Outra Professora",
      email: "nova.professora@escola.test",
      password: "SenhaSegura123!",
      passwordConfirmation: "SenhaSegura123!"
    }
  });
  assert.equal(duplicate.status, 409);

  const mismatch = await request(baseUrl, "/auth/register", {
    method: "POST",
    body: {
      name: "Professora",
      email: "senhas@escola.test",
      password: "SenhaSegura123!",
      passwordConfirmation: "SenhaDiferente123!"
    }
  });
  assert.equal(mismatch.status, 422);
});

test("qualquer conta autenticada pode abrir, avaliar, encaminhar e fechar conselhos", async (t) => {
  const { baseUrl } = await setup(t);
  const coordinatorToken = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");
  const classroom = await request(baseUrl, "/classes", {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Turma visível" }
  });
  const student = await request(baseUrl, `/classes/${classroom.body.id}/students`, {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Aluno visível" }
  });
  const council = await request(baseUrl, "/councils", {
    method: "POST",
    token: coordinatorToken,
    body: { classId: classroom.body.id, schoolYear: 2026, term: 1 }
  });
  await request(baseUrl, "/auth/register", {
    method: "POST",
    body: {
      name: "Conta pública",
      email: "publica@escola.test",
      password: "SenhaSegura123!",
      passwordConfirmation: "SenhaSegura123!"
    }
  });
  const publicToken = await login(baseUrl, "publica@escola.test", "SenhaSegura123!");
  const publicProfile = await request(baseUrl, "/auth/me", { token: publicToken });
  assert.deepEqual(publicProfile.body.assignedClassIds, []);

  const classes = await request(baseUrl, "/classes", { token: publicToken });
  assert.equal(classes.body.data.some((entry) => entry.id === classroom.body.id), true);
  const councils = await request(baseUrl, "/councils", { token: publicToken });
  assert.equal(councils.body.data.some((entry) => entry.id === council.body.id), true);

  const unauthenticatedCreate = await request(baseUrl, "/councils", {
    method: "POST",
    body: { classId: classroom.body.id, schoolYear: 2027, term: 1 }
  });
  assert.equal(unauthenticatedCreate.status, 401);
  const publicCouncil = await request(baseUrl, "/councils", {
    method: "POST",
    token: publicToken,
    body: { classId: classroom.body.id, schoolYear: 2027, term: 1 }
  });
  assert.equal(publicCouncil.status, 201);
  assert.equal(publicCouncil.body.status, "open");
  const duplicateCouncil = await request(baseUrl, "/councils", {
    method: "POST",
    token: publicToken,
    body: { classId: classroom.body.id, schoolYear: 2027, term: 1 }
  });
  assert.equal(duplicateCouncil.status, 200);
  assert.equal(duplicateCouncil.body.id, publicCouncil.body.id);
  assert.equal(duplicateCouncil.body.status, "open");

  const scores = {
    attendance: 3,
    participation: 3,
    assignments: 3,
    organization: 3,
    conduct: 3,
    relationships: 3,
    autonomy: 3
  };
  const unauthenticatedEvaluation = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", body: { scores } }
  );
  assert.equal(unauthenticatedEvaluation.status, 401);
  const evaluationUpdate = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", token: publicToken, body: { scores } }
  );
  assert.equal(evaluationUpdate.status, 200);
  const coordinatorEvaluation = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", token: coordinatorToken, body: { scores } }
  );
  assert.equal(coordinatorEvaluation.status, 200);

  const unauthenticatedReferral = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/referral`,
    { method: "PUT", body: { type: "pedagogical_follow_up" } }
  );
  assert.equal(unauthenticatedReferral.status, 401);
  const referralUpdate = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/referral`,
    { method: "PUT", token: publicToken, body: { type: "pedagogical_follow_up" } }
  );
  assert.equal(referralUpdate.status, 200);
  assert.equal(referralUpdate.body.type, "pedagogical_follow_up");
  const coordinatorReferral = await request(
    baseUrl,
    `/councils/${publicCouncil.body.id}/students/${student.body.id}/referral`,
    { method: "PUT", token: coordinatorToken, body: { type: "contact_guardians" } }
  );
  assert.equal(coordinatorReferral.status, 200);
  assert.equal(coordinatorReferral.body.type, "contact_guardians");

  const unauthenticatedClose = await request(baseUrl, `/councils/${council.body.id}/close`, {
    method: "POST"
  });
  assert.equal(unauthenticatedClose.status, 401);
  const closeUnassignedCouncil = await request(baseUrl, `/councils/${council.body.id}/close`, {
    method: "POST",
    token: publicToken
  });
  assert.equal(closeUnassignedCouncil.status, 200);
  const publicCouncilClose = await request(baseUrl, `/councils/${publicCouncil.body.id}/close`, {
    method: "POST",
    token: publicToken
  });
  assert.equal(publicCouncilClose.status, 200);
  assert.equal(publicCouncilClose.body.status, "closed");
  const closedDuplicateCouncil = await request(baseUrl, "/councils", {
    method: "POST",
    token: publicToken,
    body: { classId: classroom.body.id, schoolYear: 2027, term: 1 }
  });
  assert.equal(closedDuplicateCouncil.status, 200);
  assert.equal(closedDuplicateCouncil.body.id, publicCouncil.body.id);
  assert.equal(closedDuplicateCouncil.body.status, "closed");
  const dashboard = await request(baseUrl, `/councils/${council.body.id}/dashboard`, { token: publicToken });
  assert.equal(dashboard.body.studentCounts.total, 1);
  const councilStudents = await request(baseUrl, `/councils/${council.body.id}/students`, {
    token: publicToken
  });
  assert.equal(councilStudents.body.data[0].student.name, "Aluno visível");
  const studentDetail = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}`,
    { token: publicToken }
  );
  assert.equal(studentDetail.body.student.name, "Aluno visível");
});

async function request(baseUrl, route, { method = "GET", token, body } = {}) {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json()
  };
}

async function login(baseUrl, email, password) {
  const result = await request(baseUrl, "/auth/login", {
    method: "POST",
    body: { email, password }
  });
  assert.equal(result.status, 200);
  return result.body.accessToken;
}

test("coordenador cadastra turma, professor, alunos e abre conselho", async (t) => {
  const context = await setup(t);
  let { baseUrl } = context;
  const token = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");

  const teacher = await request(baseUrl, "/users", {
    method: "POST",
    token,
    body: { name: "Professora Exemplo", email: "professora@escola.test", password: "Professor123!" }
  });
  assert.equal(teacher.status, 201);
  assert.equal(teacher.body.role, "teacher");
  assert.equal("passwordHash" in teacher.body, false);

  const classroom = await request(baseUrl, "/classes", {
    method: "POST",
    token,
    body: { name: "2º INFO A" }
  });
  assert.equal(classroom.status, 201);

  const assigned = await request(baseUrl, `/classes/${classroom.body.id}/teachers/${teacher.body.id}`, {
    method: "PUT",
    token
  });
  assert.equal(assigned.status, 200);
  const assignedTeachers = await request(baseUrl, `/classes/${classroom.body.id}/teachers`, { token });
  assert.equal(assignedTeachers.body.data[0].id, teacher.body.id);
  const teacherToken = await login(baseUrl, "professora@escola.test", "Professor123!");
  const teacherCouncil = await request(baseUrl, "/councils", {
    method: "POST",
    token,
    body: { classId: classroom.body.id, schoolYear: 2026, term: 1 }
  });
  const teacherClose = await request(baseUrl, `/councils/${teacherCouncil.body.id}/close`, {
    method: "POST",
    token: teacherToken
  });
  assert.equal(teacherClose.status, 200);

  const student = await request(baseUrl, `/classes/${classroom.body.id}/students`, {
    method: "POST",
    token,
    body: { name: "Estudante Exemplo" }
  });
  assert.equal(student.status, 201);

  const council = await request(baseUrl, "/councils", {
    method: "POST",
    token,
    body: { classId: classroom.body.id, schoolYear: 2026, term: 2 }
  });
  assert.equal(council.status, 201);
  assert.equal(council.body.status, "open");

  await request(baseUrl, `/councils/${council.body.id}/close`, {
    method: "POST",
    token
  });
  const otherClass = await request(baseUrl, "/classes", {
    method: "POST",
    token,
    body: { name: "2º INFO B" }
  });
  await request(baseUrl, `/students/${student.body.id}`, {
    method: "PATCH",
    token,
    body: { name: "Nome atualizado", classId: otherClass.body.id }
  });
  baseUrl = await context.restart();
  const newToken = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");
  const historicalRecord = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}`,
    { token: newToken }
  );
  assert.equal(historicalRecord.status, 200);
  assert.equal(historicalRecord.body.student.name, "Estudante Exemplo");
  assert.equal(historicalRecord.body.class.name, "2º INFO A");
});

test("professor salva avaliação e média coloca aluno em atenção automaticamente", async (t) => {
  const { baseUrl } = await setup(t);
  const coordinatorToken = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");
  const teacher = await request(baseUrl, "/users", {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Professor Exemplo", email: "professor@escola.test", password: "Professor123!" }
  });
  const classroom = await request(baseUrl, "/classes", {
    method: "POST",
    token: coordinatorToken,
    body: { name: "1º ADM A" }
  });
  const assignment = await request(baseUrl, `/classes/${classroom.body.id}/teachers/${teacher.body.id}`, {
    method: "PUT",
    token: coordinatorToken
  });
  assert.equal(assignment.status, 200, JSON.stringify(assignment.body));
  const assignedTeachers = await request(baseUrl, `/classes/${classroom.body.id}/teachers`, {
    token: coordinatorToken
  });
  assert.equal(assignedTeachers.body.data[0]?.id, teacher.body.id, JSON.stringify(assignedTeachers.body));
  const student = await request(baseUrl, `/classes/${classroom.body.id}/students`, {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Aluno em acompanhamento" }
  });
  const council = await request(baseUrl, "/councils", {
    method: "POST",
    token: coordinatorToken,
    body: { classId: classroom.body.id, schoolYear: 2026, term: 1 }
  });
  const teacherToken = await login(baseUrl, "professor@escola.test", "Professor123!");

  const scores = {
    attendance: 2,
    participation: 2,
    assignments: 2,
    organization: 2,
    conduct: 2,
    relationships: 2,
    autonomy: 2
  };
  const saved = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", token: teacherToken, body: { scores, observation: "Precisa de acompanhamento." } }
  );
  assert.equal(saved.status, 200);

  const listing = await request(baseUrl, `/councils/${council.body.id}/students?status=attention`, {
    token: teacherToken
  });
  assert.equal(listing.body.data.length, 1);
  assert.equal(listing.body.data[0].average, 2);
  assert.equal(listing.body.data[0].status, "attention");

  const referral = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}/referral`,
    { method: "PUT", token: coordinatorToken, body: { type: "pedagogical_follow_up" } }
  );
  assert.equal(referral.status, 200, JSON.stringify(referral.body));
  assert.equal(referral.body.type, "pedagogical_follow_up");
});

test("API rejeita notas inválidas e impede edição após fechar o conselho", async (t) => {
  const { baseUrl } = await setup(t);
  const coordinatorToken = await login(baseUrl, "coordenador@conselho.local", "Conselho123!");
  const teacher = await request(baseUrl, "/users", {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Professora", email: "teacher@escola.test", password: "Professor123!" }
  });
  const classroom = await request(baseUrl, "/classes", {
    method: "POST",
    token: coordinatorToken,
    body: { name: "3º INFO A" }
  });
  await request(baseUrl, `/classes/${classroom.body.id}/teachers/${teacher.body.id}`, {
    method: "PUT",
    token: coordinatorToken
  });
  const student = await request(baseUrl, `/classes/${classroom.body.id}/students`, {
    method: "POST",
    token: coordinatorToken,
    body: { name: "Estudante" }
  });
  const council = await request(baseUrl, "/councils", {
    method: "POST",
    token: coordinatorToken,
    body: { classId: classroom.body.id, schoolYear: 2026, term: 3 }
  });
  const teacherToken = await login(baseUrl, "teacher@escola.test", "Professor123!");
  const invalidScores = {
    attendance: 6,
    participation: 2,
    assignments: 2,
    organization: 2,
    conduct: 2,
    relationships: 2,
    autonomy: 2
  };
  const invalid = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", token: teacherToken, body: { scores: invalidScores } }
  );
  assert.equal(invalid.status, 422, JSON.stringify(invalid.body));

  const teacherClose = await request(baseUrl, `/councils/${council.body.id}/close`, {
    method: "POST",
    token: teacherToken
  });
  assert.equal(teacherClose.status, 200);
  const editAfterClose = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}/my-evaluation`,
    { method: "PUT", token: teacherToken, body: { scores: { ...invalidScores, attendance: 3 } } }
  );
  assert.equal(editAfterClose.status, 409);
  assert.equal(editAfterClose.body.error.code, "COUNCIL_CLOSED");

  const referralAfterClose = await request(
    baseUrl,
    `/councils/${council.body.id}/students/${student.body.id}/referral`,
    { method: "PUT", token: coordinatorToken, body: { type: "contact_guardians" } }
  );
  assert.equal(referralAfterClose.status, 409);
});
