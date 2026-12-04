require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { UniqueConstraintError } = require("sequelize");
const {
  createInitialDatabase,
  createSequelize,
  defineModels,
  hashPassword,
  initializeDatabase,
  resolveLegacyJsonPath
} = require("./database");

const API_PREFIX = "/api/v1";
const SESSION_TTL_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 1024 * 1024;
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]]
]);
const CRITERIA = [
  { key: "attendance", name: "Frequência e pontualidade", description: "Comparece e chega no horário" },
  { key: "participation", name: "Participação nas aulas", description: "Pergunta, responde e se envolve" },
  { key: "assignments", name: "Entrega de atividades", description: "Faz e entrega no prazo" },
  { key: "organization", name: "Organização e material", description: "Traz o material e mantém o caderno em dia" },
  { key: "conduct", name: "Comportamento e respeito às normas", description: "Postura em sala e cumprimento das regras" },
  { key: "relationships", name: "Relacionamento com colegas", description: "Convivência e trabalho em grupo" },
  { key: "autonomy", name: "Autonomia", description: "Busca resolver antes de pedir ajuda" }
];
const REFERRAL_TYPES = new Set([
  "no_concerns",
  "pedagogical_follow_up",
  "contact_guardians",
  "subject_remediation"
]);

class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function fail(status, code, message, details) {
  throw new HttpError(status, code, message, details);
}

function requiredString(value, field, maxLength) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
      { field, reason: `É obrigatório e deve ter até ${maxLength} caracteres.` }
    ]);
  }
  return value.trim();
}

function parseInteger(value, field, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
      { field, reason: `Deve ser um número inteiro entre ${min} e ${max}.` }
    ]);
  }
  return number;
}

function normalizeText(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function plain(instance) {
  return instance.get({ plain: true });
}

function safeUser(user) {
  const { passwordHash, ...publicUser } = plain(user);
  return publicUser;
}

function publicClass(classroom) {
  const { createdAt, updatedAt, ...result } = plain(classroom);
  return result;
}

function publicStudent(student) {
  const { createdAt, updatedAt, ...result } = plain(student);
  return result;
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(body === undefined ? "" : JSON.stringify(body));
}

function sendError(response, error, requestId) {
  if (error instanceof UniqueConstraintError) {
    return sendJson(response, 409, {
      error: {
        code: "DUPLICATE_RESOURCE",
        message: "Já existe um registro com esses dados.",
        requestId
      }
    });
  }
  const known = error instanceof HttpError;
  sendJson(response, known ? error.status : 500, {
    error: {
      code: known ? error.code : "INTERNAL_SERVER_ERROR",
      message: known ? error.message : "Ocorreu um erro interno.",
      ...(known && error.details ? { details: error.details } : {}),
      requestId
    }
  });
  if (!known) console.error(`[${requestId}]`, error);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
      if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
        reject(new HttpError(413, "PAYLOAD_TOO_LARGE", "O corpo da requisição excede o limite permitido."));
        request.destroy();
      }
    });
    request.on("end", () => {
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return reject(new HttpError(400, "INVALID_JSON", "O corpo deve ser um objeto JSON."));
        }
        resolve(parsed);
      } catch {
        reject(new HttpError(400, "INVALID_JSON", "O corpo da requisição não contém JSON válido."));
      }
    });
    request.on("error", reject);
  });
}

function paginated(items, url) {
  const page = parseInteger(url.searchParams.get("page") || "1", "page", 1, 1000000);
  const pageSize = parseInteger(url.searchParams.get("pageSize") || "20", "pageSize", 1, 100);
  const start = (page - 1) * pageSize;
  return {
    data: items.slice(start, start + pageSize),
    pagination: {
      page,
      pageSize,
      totalItems: items.length,
      totalPages: Math.ceil(items.length / pageSize)
    }
  };
}

function roundAverage(value) {
  return value === null ? null : Math.round((value + Number.EPSILON) * 10) / 10;
}

function createApiServer(options = {}) {
  const sequelize = options.sequelize || createSequelize(options);
  const models = defineModels(sequelize);
  const sessions = new Map();
  const ready = initializeDatabase(sequelize, models, {
    ...options,
    legacyJsonPath: resolveLegacyJsonPath(options)
  });

  async function getById(model, id, label, transaction) {
    const item = await model.findByPk(id, transaction ? { transaction } : undefined);
    if (!item) fail(404, "NOT_FOUND", `${label} não encontrado.`);
    return item;
  }

  async function getTeacherIds(classId, transaction) {
    const links = await models.ClassTeacher.findAll({
      where: { classId },
      attributes: ["teacherId"],
      ...(transaction ? { transaction } : {})
    });
    return links.map((link) => link.teacherId);
  }

  async function requireTeacherAssignment(user, classroom) {
    const assigned = user.role === "teacher" && await models.ClassTeacher.count({
      where: { classId: classroom.id, teacherId: user.id }
    });
    if (!assigned) {
      fail(403, "CLASS_ASSIGNMENT_REQUIRED", "Você precisa estar associado a esta turma para editar avaliações.");
    }
  }

  async function getAccessibleCouncil(councilId) {
    const council = await getById(models.Council, councilId, "Conselho");
    const classroom = await getById(models.Classroom, council.classId, "Turma");
    return { council, classroom };
  }

  async function requireCoordinator(user) {
    if (user.role !== "coordinator") fail(403, "FORBIDDEN", "Somente a coordenação pode executar esta ação.");
  }

  async function authProfile(user) {
    const profile = safeUser(user);
    if (user.role === "teacher") {
      const links = await models.ClassTeacher.findAll({
        where: { teacherId: user.id },
        attributes: ["classId"]
      });
      profile.assignedClassIds = links.map((link) => link.classId);
    }
    return profile;
  }

  async function authenticate(request) {
    const authorization = request.headers.authorization || "";
    const match = authorization.match(/^Bearer ([A-Za-z0-9_-]+)$/);
    if (!match) fail(401, "UNAUTHORIZED", "Envie um token Bearer válido.");
    const session = sessions.get(match[1]);
    if (!session || session.expiresAt <= Date.now()) {
      sessions.delete(match[1]);
      fail(401, "UNAUTHORIZED", "A sessão expirou ou não é válida.");
    }
    const user = await models.User.findOne({ where: { id: session.userId, active: true } });
    if (!user) fail(401, "UNAUTHORIZED", "A sessão não é válida.");
    return { user, token: match[1] };
  }

  async function publicCouncil(council) {
    const classroom = await getById(models.Classroom, council.classId, "Turma");
    return {
      id: council.id,
      class: publicClass(classroom),
      schoolYear: council.schoolYear,
      term: council.term,
      status: council.status,
      openedAt: council.openedAt,
      closedAt: council.closedAt
    };
  }

  async function getCouncilStudents(council) {
    const snapshots = await models.CouncilStudent.findAll({
      where: { councilId: council.id },
      order: [["name", "ASC"]]
    });
    return snapshots.map((snapshot) => ({
      id: snapshot.studentId,
      name: snapshot.name,
      classId: council.classId,
      active: snapshot.active
    }));
  }

  async function getCouncilStudent(council, studentId) {
    const snapshot = await models.CouncilStudent.findOne({
      where: { councilId: council.id, studentId }
    });
    if (!snapshot) fail(404, "NOT_FOUND", "Aluno não encontrado neste conselho.");
    return {
      id: snapshot.studentId,
      name: snapshot.name,
      classId: council.classId,
      active: snapshot.active
    };
  }

  function calculateAverage(evaluations) {
    const criteriaAverages = {};
    for (const criterion of CRITERIA) {
      const scores = evaluations.map((evaluation) => evaluation.scores[criterion.key]);
      criteriaAverages[criterion.key] = scores.length
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : null;
    }
    const available = Object.values(criteriaAverages).filter((value) => value !== null);
    const average = available.length
      ? available.reduce((sum, value) => sum + value, 0) / available.length
      : null;
    return { criteriaAverages, average };
  }

  async function getCouncilSummaries(council, students) {
    const [evaluations, referrals] = await Promise.all([
      models.Evaluation.findAll({ where: { councilId: council.id } }),
      models.Referral.findAll({ where: { councilId: council.id } })
    ]);
    const summaries = students.map((student) => {
      const studentEvaluations = evaluations
        .filter((evaluation) => evaluation.studentId === student.id)
        .map(plain);
      const { criteriaAverages, average } = calculateAverage(studentEvaluations);
      const referral = referrals.find((entry) => entry.studentId === student.id);
      return {
        student,
        rawAverage: average,
        average: roundAverage(average),
        status: average === null ? "pending" : average < 2.5 ? "attention" : "evaluated",
        criteriaAverages,
        referral: referral ? referral.type : null
      };
    });
    return { summaries, evaluations, referrals };
  }

  async function dashboard(council) {
    const [councilInfo, students] = await Promise.all([
      publicCouncil(council),
      getCouncilStudents(council)
    ]);
    const { summaries } = await getCouncilSummaries(council, students);
    const evaluated = summaries.filter((entry) => entry.rawAverage !== null);
    const criteriaAverages = {};
    for (const criterion of CRITERIA) {
      const values = evaluated
        .map((entry) => entry.criteriaAverages[criterion.key])
        .filter((value) => value !== null);
      criteriaAverages[criterion.key] = values.length
        ? roundAverage(values.reduce((sum, value) => sum + value, 0) / values.length)
        : null;
    }
    return {
      council: councilInfo,
      classAverage: evaluated.length
        ? roundAverage(evaluated.reduce((sum, entry) => sum + entry.rawAverage, 0) / evaluated.length)
        : null,
      studentCounts: {
        total: summaries.length,
        evaluated: evaluated.length,
        evaluatedWithoutAttention: summaries.filter((entry) => entry.status === "evaluated").length,
        pending: summaries.filter((entry) => entry.status === "pending").length,
        attention: summaries.filter((entry) => entry.status === "attention").length
      },
      criteriaAverages
    };
  }

  async function studentDetail(council, classroom, studentId) {
    const student = await getCouncilStudent(council, studentId);
    const [evaluations, referral] = await Promise.all([
      models.Evaluation.findAll({
        where: { councilId: council.id, studentId },
        order: [["updatedAt", "ASC"]]
      }),
      models.Referral.findOne({ where: { councilId: council.id, studentId } })
    ]);
    const plainEvaluations = evaluations.map(plain);
    const { criteriaAverages, average } = calculateAverage(plainEvaluations);
    const observations = await Promise.all(plainEvaluations
      .filter((evaluation) => evaluation.observation)
      .map(async (evaluation) => {
        const teacher = await getById(models.User, evaluation.teacherId, "Professor");
        return {
          teacherId: teacher.id,
          teacherName: teacher.name,
          text: evaluation.observation,
          updatedAt: evaluation.updatedAt
        };
      }));
    return {
      student,
      class: publicClass(classroom),
      council: await publicCouncil(council),
      average: roundAverage(average),
      status: average === null ? "pending" : average < 2.5 ? "attention" : "evaluated",
      criteriaAverages: Object.fromEntries(
        Object.entries(criteriaAverages).map(([key, value]) => [key, roundAverage(value)])
      ),
      observations,
      referral: referral ? { type: referral.type, updatedAt: referral.updatedAt } : null
    };
  }

  function requireOpenCouncil(council) {
    if (council.status !== "open") {
      fail(409, "COUNCIL_CLOSED", "Este conselho está fechado e não pode ser alterado.");
    }
  }

  async function handle(request, response) {
    const requestId = crypto.randomUUID();
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
    if (request.method === "OPTIONS") {
      response.writeHead(204);
      return response.end();
    }

    try {
      const url = new URL(request.url, "http://localhost");
      const segments = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
      const staticFile = STATIC_FILES.get(url.pathname);
      if (request.method === "GET" && staticFile) {
        response.writeHead(200, {
          "Content-Type": staticFile[1],
          "Cache-Control": "no-cache"
        });
        fs.createReadStream(path.join(__dirname, staticFile[0])).pipe(response);
        return;
      }
      if (request.method === "GET" && url.pathname === "/health") {
        await ready;
        return sendJson(response, 200, { status: "ok", database: "connected" });
      }
      if (segments[0] !== "api" || segments[1] !== "v1") {
        return sendJson(response, 404, {
          error: { code: "NOT_FOUND", message: "Rota não encontrada.", requestId }
        });
      }
      await ready;
      if (request.method === "GET" && segments.length === 2) {
        return sendJson(response, 200, {
          name: "Conselho de Classe API",
          version: "1",
          health: "/health",
          basePath: API_PREFIX
        });
      }

      const isPublicAuth = request.method === "POST" &&
        segments[2] === "auth" &&
        ["login", "register"].includes(segments[3]);
      const auth = isPublicAuth ? null : await authenticate(request);
      const body = ["POST", "PUT", "PATCH"].includes(request.method) ? await readBody(request) : {};

      if (segments[2] === "auth" && segments[3] === "register" && request.method === "POST") {
        const name = requiredString(body.name, "name", 120);
        const email = requiredString(body.email, "email", 254).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
            { field: "email", reason: "Informe um e-mail válido." }
          ]);
        }
        if (typeof body.password !== "string" || body.password.length < 10 || body.password.length > 200) {
          fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
            { field: "password", reason: "A senha deve ter entre 10 e 200 caracteres." }
          ]);
        }
        if (body.passwordConfirmation !== body.password) {
          fail(422, "VALIDATION_ERROR", "As senhas não conferem.", [
            { field: "passwordConfirmation", reason: "Repita a mesma senha." }
          ]);
        }
        const existingUser = await models.User.findOne({ where: { email } });
        if (existingUser) fail(409, "USER_ALREADY_EXISTS", "Já existe uma conta com este e-mail.");
        const user = await models.User.create({
          id: crypto.randomUUID(),
          name,
          email,
          passwordHash: hashPassword(body.password),
          role: "teacher",
          active: true
        });
        return sendJson(response, 201, {
          message: "Cadastro concluído. Entre com sua conta de professor.",
          user: safeUser(user)
        });
      }
      if (segments[2] === "auth" && segments[3] === "login" && request.method === "POST") {
        const email = requiredString(body.email, "email", 254).toLowerCase();
        if (typeof body.password !== "string" || !body.password || body.password.length > 200) {
          fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
            { field: "password", reason: "Informe uma senha válida." }
          ]);
        }
        const user = await models.User.findOne({ where: { email, active: true } });
        const parts = user?.passwordHash.split(":") || [];
        let validPassword = false;
        if (parts.length === 2) {
          const hash = crypto.scryptSync(body.password, parts[0], 64);
          const stored = Buffer.from(parts[1], "hex");
          validPassword = hash.length === stored.length && crypto.timingSafeEqual(hash, stored);
        }
        if (!user || !validPassword) fail(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos.");
        const token = crypto.randomBytes(32).toString("base64url");
        sessions.set(token, { userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS });
        return sendJson(response, 200, {
          accessToken: token,
          tokenType: "Bearer",
          expiresIn: SESSION_TTL_MS / 1000,
          user: await authProfile(user)
        });
      }
      if (segments[2] === "auth" && segments[3] === "logout" && request.method === "POST") {
        sessions.delete(auth.token);
        return sendJson(response, 204);
      }
      if (segments[2] === "auth" && segments[3] === "me" && request.method === "GET") {
        return sendJson(response, 200, await authProfile(auth.user));
      }
      if (segments[2] === "criteria" && segments.length === 3 && request.method === "GET") {
        return sendJson(response, 200, { data: CRITERIA });
      }

      if (segments[2] === "users") {
        if (segments.length === 3 && request.method === "GET") {
          await requireCoordinator(auth.user);
          const role = url.searchParams.get("role");
          if (role && role !== "teacher" && role !== "coordinator") {
            fail(422, "VALIDATION_ERROR", "Filtro de perfil inválido.", [
              { field: "role", reason: "Use teacher ou coordinator." }
            ]);
          }
          const users = await models.User.findAll({
            where: role ? { role } : {},
            order: [["name", "ASC"]]
          });
          return sendJson(response, 200, paginated(users.map(safeUser), url));
        }
        if (segments.length === 3 && request.method === "POST") {
          await requireCoordinator(auth.user);
          const name = requiredString(body.name, "name", 120);
          const email = requiredString(body.email, "email", 254).toLowerCase();
          if (typeof body.password !== "string" || body.password.length > 200) {
            fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
              { field: "password", reason: "Informe uma senha válida." }
            ]);
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
              { field: "email", reason: "Informe um e-mail válido." }
            ]);
          }
          if (body.password.length < 10) {
            fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
              { field: "password", reason: "Deve ter pelo menos 10 caracteres." }
            ]);
          }
          const user = await models.User.create({
            id: crypto.randomUUID(),
            name,
            email,
            passwordHash: hashPassword(body.password),
            role: "teacher",
            active: true
          });
          return sendJson(response, 201, safeUser(user));
        }
        if (segments.length === 4 && request.method === "GET") {
          await requireCoordinator(auth.user);
          return sendJson(response, 200, safeUser(await getById(models.User, segments[3], "Usuário")));
        }
      }

      if (segments[2] === "classes") {
        if (segments.length === 3 && request.method === "GET") {
          const classes = await models.Classroom.findAll({ order: [["name", "ASC"]] });
          return sendJson(response, 200, paginated(classes.map(publicClass), url));
        }
        if (segments.length === 3 && request.method === "POST") {
          await requireCoordinator(auth.user);
          const name = requiredString(body.name, "name", 80);
          const existing = await models.Classroom.findAll({ attributes: ["name"] });
          if (existing.some((entry) => normalizeText(entry.name) === normalizeText(name))) {
            fail(409, "CLASS_ALREADY_EXISTS", "Já existe uma turma com este nome.");
          }
          const classroom = await models.Classroom.create({
            id: crypto.randomUUID(),
            name,
            active: true
          });
          return sendJson(response, 201, publicClass(classroom));
        }
        if (segments.length === 4 && request.method === "GET") {
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          return sendJson(response, 200, publicClass(classroom));
        }
        if (segments.length === 4 && request.method === "PATCH") {
          await requireCoordinator(auth.user);
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          const name = body.name === undefined ? classroom.name : requiredString(body.name, "name", 80);
          const active = body.active === undefined ? classroom.active : body.active;
          if (typeof active !== "boolean") {
            fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
              { field: "active", reason: "Deve ser booleano." }
            ]);
          }
          const existing = await models.Classroom.findAll({ attributes: ["id", "name"] });
          if (existing.some((entry) =>
            entry.id !== classroom.id && normalizeText(entry.name) === normalizeText(name)
          )) {
            fail(409, "CLASS_ALREADY_EXISTS", "Já existe uma turma com este nome.");
          }
          await classroom.update({ name, active });
          return sendJson(response, 200, publicClass(classroom));
        }
        if (segments.length === 5 && segments[4] === "students" && request.method === "GET") {
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          let students = await models.Student.findAll({
            where: { classId: classroom.id },
            order: [["name", "ASC"]]
          });
          if (url.searchParams.has("search")) {
            const search = normalizeText(url.searchParams.get("search"));
            students = students.filter((student) => normalizeText(student.name).includes(search));
          }
          return sendJson(response, 200, paginated(students.map(publicStudent), url));
        }
        if (segments.length === 5 && segments[4] === "students" && request.method === "POST") {
          await requireCoordinator(auth.user);
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          const student = await models.Student.create({
            id: crypto.randomUUID(),
            name: requiredString(body.name, "name", 120),
            classId: classroom.id,
            active: true
          });
          return sendJson(response, 201, publicStudent(student));
        }
        if (segments.length === 5 && segments[4] === "teachers" && request.method === "GET") {
          await requireCoordinator(auth.user);
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          const teacherIds = await getTeacherIds(classroom.id);
          const teachers = await models.User.findAll({
            where: { id: teacherIds },
            order: [["name", "ASC"]]
          });
          return sendJson(response, 200, { data: teachers.map(safeUser) });
        }
        if (segments.length === 6 && segments[4] === "teachers" && request.method === "PUT") {
          await requireCoordinator(auth.user);
          const classroom = await getById(models.Classroom, segments[3], "Turma");
          const teacher = await getById(models.User, segments[5], "Professor");
          if (teacher.role !== "teacher" || !teacher.active) {
            fail(422, "VALIDATION_ERROR", "O usuário informado não é um professor ativo.");
          }
          const existing = await models.ClassTeacher.findOne({
            where: { classId: classroom.id, teacherId: teacher.id }
          });
          if (existing) fail(409, "TEACHER_ALREADY_ASSIGNED", "Este professor já está associado à turma.");
          await models.ClassTeacher.create({ classId: classroom.id, teacherId: teacher.id });
          return sendJson(response, 200, { classId: classroom.id, teacher: safeUser(teacher) });
        }
        if (segments.length === 6 && segments[4] === "teachers" && request.method === "DELETE") {
          await requireCoordinator(auth.user);
          const deleted = await models.ClassTeacher.destroy({
            where: { classId: segments[3], teacherId: segments[5] }
          });
          if (!deleted) fail(404, "NOT_FOUND", "Vínculo de professor com a turma não encontrado.");
          return sendJson(response, 204);
        }
      }

      if (segments[2] === "students") {
        if (segments.length === 4 && request.method === "GET") {
          const student = await getById(models.Student, segments[3], "Aluno");
          return sendJson(response, 200, publicStudent(student));
        }
        if (segments.length === 4 && request.method === "PATCH") {
          await requireCoordinator(auth.user);
          const student = await getById(models.Student, segments[3], "Aluno");
          const name = body.name === undefined ? student.name : requiredString(body.name, "name", 120);
          const classId = body.classId === undefined ? student.classId : requiredString(body.classId, "classId", 36);
          await getById(models.Classroom, classId, "Turma");
          const active = body.active === undefined ? student.active : body.active;
          if (typeof active !== "boolean") {
            fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
              { field: "active", reason: "Deve ser booleano." }
            ]);
          }
          await student.update({ name, classId, active });
          return sendJson(response, 200, publicStudent(student));
        }
      }

      if (segments[2] === "councils") {
        if (segments.length === 3 && request.method === "GET") {
          const filters = {};
          if (url.searchParams.has("schoolYear")) {
            filters.schoolYear = parseInteger(url.searchParams.get("schoolYear"), "schoolYear", 2000, 2100);
          }
          if (url.searchParams.has("term")) {
            filters.term = parseInteger(url.searchParams.get("term"), "term", 1, 4);
          }
          const status = url.searchParams.get("status");
          if (status && status !== "open" && status !== "closed") {
            fail(422, "VALIDATION_ERROR", "Filtro de situação inválido.", [
              { field: "status", reason: "Use open ou closed." }
            ]);
          }
          if (status) filters.status = status;
          if (url.searchParams.has("classId")) filters.classId = url.searchParams.get("classId");
          const councils = await models.Council.findAll({
            where: filters,
            order: [["openedAt", "DESC"]]
          });
          const results = await Promise.all(councils.map(publicCouncil));
          return sendJson(response, 200, paginated(results, url));
        }
        if (segments.length === 3 && request.method === "POST") {
          await requireCoordinator(auth.user);
          const classId = requiredString(body.classId, "classId", 36);
          const classroom = await getById(models.Classroom, classId, "Turma");
          const schoolYear = parseInteger(body.schoolYear, "schoolYear", 2000, 2100);
          const term = parseInteger(body.term, "term", 1, 4);
          if (await models.Council.findOne({ where: { classId, schoolYear, term } })) {
            fail(409, "COUNCIL_ALREADY_EXISTS", "Já existe conselho para esta turma, ano e bimestre.");
          }
          const council = await sequelize.transaction(async (transaction) => {
            const created = await models.Council.create({
              id: crypto.randomUUID(),
              classId: classroom.id,
              schoolYear,
              term,
              status: "open",
              openedAt: new Date(),
              closedAt: null
            }, { transaction });
            const students = await models.Student.findAll({
              where: { classId: classroom.id, active: true },
              transaction
            });
            if (students.length) {
              await models.CouncilStudent.bulkCreate(students.map((student) => ({
                councilId: created.id,
                studentId: student.id,
                name: student.name,
                active: student.active
              })), { transaction });
            }
            return created;
          });
          return sendJson(response, 201, await publicCouncil(council));
        }
        if (segments.length >= 4) {
          const { council, classroom } = await getAccessibleCouncil(segments[3]);
          if (segments.length === 4 && request.method === "GET") {
            return sendJson(response, 200, await publicCouncil(council));
          }
          if (segments.length === 5 && segments[4] === "dashboard" && request.method === "GET") {
            return sendJson(response, 200, await dashboard(council));
          }
          if (segments.length === 5 && segments[4] === "reports" && request.method === "GET") {
            return sendJson(response, 200, await dashboard(council));
          }
          if (segments.length === 5 && segments[4] === "close" && request.method === "POST") {
            await requireCoordinator(auth.user);
            if (council.status !== "open") {
              fail(409, "COUNCIL_ALREADY_CLOSED", "Este conselho já está fechado.");
            }
            const [updated] = await models.Council.update(
              { status: "closed", closedAt: new Date() },
              { where: { id: council.id, status: "open" } }
            );
            if (!updated) fail(409, "COUNCIL_ALREADY_CLOSED", "Este conselho já está fechado.");
            council.status = "closed";
            council.closedAt = new Date();
            return sendJson(response, 200, await publicCouncil(council));
          }
          if (segments.length === 5 && segments[4] === "students" && request.method === "GET") {
            let students = await getCouncilStudents(council);
            if (url.searchParams.has("search")) {
              const search = normalizeText(url.searchParams.get("search"));
              students = students.filter((student) => normalizeText(student.name).includes(search));
            }
            const status = url.searchParams.get("status");
            if (status && !["evaluated", "pending", "attention"].includes(status)) {
              fail(422, "VALIDATION_ERROR", "Filtro de situação inválido.", [
                { field: "status", reason: "Use evaluated, pending ou attention." }
              ]);
            }
            const { summaries } = await getCouncilSummaries(council, students);
            return sendJson(response, 200, paginated(
              status ? summaries.filter((entry) => entry.status === status) : summaries,
              url
            ));
          }
          if (segments.length === 6 && segments[4] === "students" && request.method === "GET") {
            const student = await getCouncilStudent(council, segments[5]);
            return sendJson(response, 200, await studentDetail(council, classroom, student.id));
          }
          if (segments.length === 7 && segments[4] === "students") {
            const student = await getCouncilStudent(council, segments[5]);
            const action = segments[6];
            if (action === "evaluations" && request.method === "GET") {
              const evaluations = await models.Evaluation.findAll({
                where: { councilId: council.id, studentId: student.id },
                include: [{ model: models.User, as: "teacher", attributes: ["id", "name", "email", "role"] }],
                order: [["updatedAt", "ASC"]]
              });
              return sendJson(response, 200, {
                data: evaluations.map((evaluation) => {
                  const result = plain(evaluation);
                  result.teacher = result.teacher;
                  return result;
                })
              });
            }
            if (action === "my-evaluation" && ["GET", "PUT"].includes(request.method)) {
              if (auth.user.role !== "teacher") {
                fail(403, "FORBIDDEN", "Somente professores podem acessar a própria avaliação.");
              }
              await requireTeacherAssignment(auth.user, classroom);
              let evaluation = await models.Evaluation.findOne({
                where: { councilId: council.id, studentId: student.id, teacherId: auth.user.id }
              });
              if (request.method === "GET") {
                if (!evaluation) fail(404, "NOT_FOUND", "Sua avaliação ainda não foi criada.");
                return sendJson(response, 200, { ...plain(evaluation), teacher: safeUser(auth.user) });
              }
              requireOpenCouncil(council);
              if (!body.scores || typeof body.scores !== "object" || Array.isArray(body.scores)) {
                fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
                  { field: "scores", reason: "Informe uma nota para cada um dos sete critérios." }
                ]);
              }
              const expectedKeys = CRITERIA.map((criterion) => criterion.key);
              const missing = expectedKeys.filter((key) => !Object.hasOwn(body.scores, key));
              const unknown = Object.keys(body.scores).filter((key) => !expectedKeys.includes(key));
              const invalid = expectedKeys.filter((key) =>
                Object.hasOwn(body.scores, key) &&
                (typeof body.scores[key] !== "number" ||
                  !Number.isInteger(body.scores[key]) ||
                  body.scores[key] < 0 ||
                  body.scores[key] > 5)
              );
              if (missing.length || unknown.length || invalid.length) {
                fail(422, "VALIDATION_ERROR", "Verifique as notas dos sete critérios.", [
                  ...missing.map((key) => ({ field: `scores.${key}`, reason: "Este critério é obrigatório." })),
                  ...invalid.map((key) => ({ field: `scores.${key}`, reason: "Deve ser um número inteiro entre 0 e 5." })),
                  ...unknown.map((key) => ({ field: `scores.${key}`, reason: "Critério desconhecido." }))
                ]);
              }
              let observation = body.observation === undefined ? null : body.observation;
              if (observation !== null && typeof observation !== "string") {
                fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
                  { field: "observation", reason: "Deve ser texto ou null." }
                ]);
              }
              if (typeof observation === "string" && observation.length > 2000) {
                fail(422, "VALIDATION_ERROR", "Verifique os dados enviados.", [
                  { field: "observation", reason: "Deve ter até 2000 caracteres." }
                ]);
              }
              const now = new Date();
              if (evaluation) {
                await evaluation.update({
                  scores: body.scores,
                  observation: observation ? observation.trim() : null,
                  updatedAt: now
                });
              } else {
                evaluation = await models.Evaluation.create({
                  id: crypto.randomUUID(),
                  councilId: council.id,
                  studentId: student.id,
                  teacherId: auth.user.id,
                  scores: body.scores,
                  observation: observation ? observation.trim() : null
                });
              }
              return sendJson(response, 200, {
                ...plain(evaluation),
                teacher: safeUser(auth.user)
              });
            }
            if (action === "referral" && request.method === "PUT") {
              await requireCoordinator(auth.user);
              requireOpenCouncil(council);
              if (!REFERRAL_TYPES.has(body.type)) {
                fail(422, "VALIDATION_ERROR", "Encaminhamento inválido.", [
                  { field: "type", reason: `Use uma destas opções: ${Array.from(REFERRAL_TYPES).join(", ")}.` }
                ]);
              }
              const [referral, created] = await models.Referral.findOrCreate({
                where: { councilId: council.id, studentId: student.id },
                defaults: {
                  id: crypto.randomUUID(),
                  councilId: council.id,
                  studentId: student.id,
                  type: body.type
                }
              });
              if (!created) await referral.update({ type: body.type });
              return sendJson(response, 200, plain(referral));
            }
          }
        }
      }

      return sendJson(response, 404, {
        error: { code: "NOT_FOUND", message: "Rota não encontrada.", requestId }
      });
    } catch (error) {
      sendError(response, error, requestId);
    }
  }

  const server = http.createServer((request, response) => {
    handle(request, response);
  });
  server.ready = ready;
  const originalClose = server.close.bind(server);
  server.close = (callback) => {
    if (typeof callback !== "function") return originalClose(callback);
    return originalClose((error) => {
      ready.catch(() => {}).then(() => sequelize.close()).then(
        () => callback(error),
        (closeError) => callback(error || closeError)
      );
    });
  };
  return server;
}

if (require.main === module) {
  const host = process.env.HOST || "127.0.0.1";
  const port = parseInteger(process.env.PORT || "3000", "PORT", 1, 65535);
  const server = createApiServer();
  server.ready.then(() => {
    server.listen(port, host, () => {
      console.log(`Conselho de Classe API conectado ao PostgreSQL em http://${host}:${port}${API_PREFIX}`);
      console.log(`Conta inicial: ${process.env.ADMIN_EMAIL || "coordenador@conselho.local"}`);
      if (!process.env.ADMIN_PASSWORD) {
        console.warn("Senha local de demonstração: Conselho123! (altere antes de uso externo)");
      }
    });
  }).catch((error) => {
    console.error("Falha ao inicializar o PostgreSQL/Sequelize:", error);
    process.exitCode = 1;
  });
}

module.exports = {
  createApiServer,
  createInitialDatabase
};
