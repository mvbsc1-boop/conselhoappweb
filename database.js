const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");
const { DataTypes, Sequelize } = require("sequelize");

const THIRD_YEAR_SAMPLE_NAMES = [
  "Alice Almeida",
  "Amanda Barros",
  "Ana Beatriz Costa",
  "Andre Felipe Dantas",
  "Beatriz Oliveira",
  "Bernardo Souza",
  "Bianca Ferreira",
  "Bruno Carvalho",
  "Camila Ribeiro",
  "Carlos Eduardo Lima",
  "Carolina Martins",
  "Caua Rodrigues",
  "Daniel Ferreira",
  "Davi Henrique Alves",
  "Eduarda Nascimento",
  "Eduardo Melo",
  "Elisa Fernandes",
  "Felipe Araujo",
  "Fernanda Lopes",
  "Gabriel Costa",
  "Giovanna Moreira",
  "Gustavo Santos",
  "Heitor Almeida",
  "Helena Barros",
  "Isabela Ribeiro",
  "Joao Pedro Lima",
  "Julia Carvalho",
  "Kaua Oliveira",
  "Larissa Martins",
  "Lucas Ferreira",
  "Mariana Souza",
  "Natalia Fernandes"
];

const yearClassRenames = [
  { pattern: /^1\?\s*/i, name: "1º Ano" },
  { pattern: /^2\?\s*/i, name: "2º Ano" }
];

function hashPassword(password, salt) {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return `${actualSalt}:${hash}`;
}

function createInitialDatabase() {
  const now = new Date().toISOString();
  const email = (process.env.ADMIN_EMAIL || "coordenador@conselho.local").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Conselho123!";
  if (password.length < 10) {
    throw new Error("ADMIN_PASSWORD deve ter pelo menos 10 caracteres.");
  }
  return {
    version: 1,
    users: [{
      id: crypto.randomUUID(),
      name: "Coordenador",
      email,
      passwordHash: hashPassword(password),
      role: "coordinator",
      active: true,
      createdAt: now,
      updatedAt: now
    }],
    classes: [],
    students: [],
    councils: [],
    evaluations: [],
    referrals: []
  };
}

function databaseConfig(options = {}) {
  if (options.databasePath) {
    return {
      dialect: "sqlite",
      storage: options.databasePath,
      logging: false
    };
  }

  const config = {
    dialect: "postgres",
    logging: false,
    pool: { max: 10, min: 0, idle: 10000 }
  };
  if (options.databaseUrl || process.env.DATABASE_URL) {
    config.url = options.databaseUrl || process.env.DATABASE_URL;
    return config;
  }

  config.host = process.env.PGHOST || "127.0.0.1";
  config.port = Number(process.env.PGPORT || 5432);
  config.database = process.env.PGDATABASE || "conselho_classe";
  config.username = process.env.PGUSER || "postgres";
  config.password = process.env.PGPASSWORD;
  if (process.env.PGSSL === "true") {
    config.dialectOptions = {
      ssl: {
        require: true,
        rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false"
      }
    };
  }
  return config;
}

function createSequelize(options = {}) {
  const config = databaseConfig(options);
  if (config.dialect === "sqlite") {
    return new Sequelize(config);
  }
  if (config.url) {
    return new Sequelize(config.url, {
      dialect: config.dialect,
      logging: config.logging,
      pool: config.pool
    });
  }
  return new Sequelize(config.database, config.username, config.password, config);
}

function defineModels(sequelize) {
  const commonId = {
    type: DataTypes.STRING(36),
    primaryKey: true,
    allowNull: false
  };
  const timestamps = { timestamps: true, underscored: false };

  const User = sequelize.define("User", {
    id: commonId,
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(200), allowNull: false },
    role: { type: DataTypes.ENUM("coordinator", "teacher"), allowNull: false },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, { ...timestamps, tableName: "users" });

  const Classroom = sequelize.define("Classroom", {
    id: commonId,
    name: { type: DataTypes.STRING(80), allowNull: false, unique: true },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, { ...timestamps, tableName: "classes" });

  const Student = sequelize.define("Student", {
    id: commonId,
    name: { type: DataTypes.STRING(120), allowNull: false },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, { ...timestamps, tableName: "students" });

  const ClassTeacher = sequelize.define("ClassTeacher", {
    classId: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      allowNull: false
    },
    teacherId: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      allowNull: false
    }
  }, { timestamps: false, tableName: "class_teachers" });

  const Council = sequelize.define("Council", {
    id: commonId,
    schoolYear: { type: DataTypes.INTEGER, allowNull: false },
    term: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM("open", "closed"),
      allowNull: false,
      defaultValue: "open"
    },
    openedAt: { type: DataTypes.DATE, allowNull: false },
    closedAt: { type: DataTypes.DATE, allowNull: true }
  }, {
    ...timestamps,
    tableName: "councils",
    indexes: [{
      unique: true,
      fields: ["classId", "schoolYear", "term"]
    }]
  });

  const CouncilStudent = sequelize.define("CouncilStudent", {
    councilId: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      allowNull: false
    },
    studentId: {
      type: DataTypes.STRING(36),
      primaryKey: true,
      allowNull: false
    },
    name: { type: DataTypes.STRING(120), allowNull: false },
    active: { type: DataTypes.BOOLEAN, allowNull: false }
  }, { timestamps: false, tableName: "council_students" });

  const Evaluation = sequelize.define("Evaluation", {
    id: commonId,
    scores: { type: DataTypes.JSON, allowNull: false },
    observation: { type: DataTypes.TEXT, allowNull: true }
  }, {
    ...timestamps,
    tableName: "evaluations",
    indexes: [{
      unique: true,
      fields: ["councilId", "studentId", "teacherId"]
    }]
  });

  const Referral = sequelize.define("Referral", {
    id: commonId,
    type: {
      type: DataTypes.ENUM(
        "no_concerns",
        "pedagogical_follow_up",
        "contact_guardians",
        "subject_remediation"
      ),
      allowNull: false
    }
  }, {
    ...timestamps,
    tableName: "referrals",
    indexes: [{
      unique: true,
      fields: ["councilId", "studentId"]
    }]
  });

  Classroom.belongsToMany(User, {
    through: ClassTeacher,
    as: "teachers",
    foreignKey: "classId",
    otherKey: "teacherId"
  });
  User.belongsToMany(Classroom, {
    through: ClassTeacher,
    as: "classes",
    foreignKey: "teacherId",
    otherKey: "classId"
  });
  Classroom.hasMany(Student, { as: "students", foreignKey: "classId" });
  Student.belongsTo(Classroom, { as: "class", foreignKey: "classId" });
  Classroom.hasMany(Council, { as: "councils", foreignKey: "classId" });
  Council.belongsTo(Classroom, { as: "class", foreignKey: "classId" });
  Council.hasMany(CouncilStudent, { as: "studentSnapshots", foreignKey: "councilId" });
  CouncilStudent.belongsTo(Council, { foreignKey: "councilId" });
  CouncilStudent.belongsTo(Student, { as: "student", foreignKey: "studentId" });
  Council.hasMany(Evaluation, { as: "evaluations", foreignKey: "councilId" });
  Evaluation.belongsTo(Council, { foreignKey: "councilId" });
  Evaluation.belongsTo(Student, { foreignKey: "studentId" });
  Evaluation.belongsTo(User, { as: "teacher", foreignKey: "teacherId" });
  Council.hasMany(Referral, { as: "referrals", foreignKey: "councilId" });
  Referral.belongsTo(Council, { foreignKey: "councilId" });
  Referral.belongsTo(Student, { foreignKey: "studentId" });

  return { User, Classroom, Student, ClassTeacher, Council, CouncilStudent, Evaluation, Referral };
}

async function ensurePostgresDatabase(config) {
  const databaseUrl = config.url;
  let clientConfig;
  let databaseName;
  if (databaseUrl) {
    const target = new URL(databaseUrl);
    databaseName = decodeURIComponent(target.pathname.replace(/^\/+/, ""));
    if (!databaseName) throw new Error("DATABASE_URL precisa incluir o nome do banco.");
    target.pathname = "/postgres";
    clientConfig = { connectionString: target.toString() };
  } else {
    databaseName = config.database;
    clientConfig = {
      host: config.host,
      port: config.port,
      user: config.username,
      password: config.password,
      database: process.env.PGADMIN_DATABASE || "postgres"
    };
    if (config.dialectOptions) clientConfig.ssl = config.dialectOptions.ssl;
  }

  const client = new Client(clientConfig);
  try {
    await client.connect();
    const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [databaseName]);
    if (exists.rowCount) return;
    const escapedName = databaseName.replace(/"/g, '""');
    await client.query(`CREATE DATABASE "${escapedName}"`);
  } catch (error) {
    throw new Error(
      `Não foi possível criar/conectar ao banco PostgreSQL "${databaseName}". ` +
      "Verifique se o PostgreSQL está ativo e se o usuário tem permissão CREATEDB.",
      { cause: error }
    );
  } finally {
    await client.end().catch(() => {});
  }
}

async function importLegacyJson(models, legacyJsonPath) {
  if (!legacyJsonPath || !fs.existsSync(legacyJsonPath)) return false;
  const legacy = JSON.parse(fs.readFileSync(legacyJsonPath, "utf8"));
  const { User, Classroom, Student, ClassTeacher, Council, CouncilStudent, Evaluation, Referral } = models;
  if (await User.count()) return false;
  const transaction = await User.sequelize.transaction();
  try {
    if (legacy.users?.length) {
      await User.bulkCreate(legacy.users.map((user) => ({
        ...user,
        createdAt: user.createdAt || new Date(),
        updatedAt: user.updatedAt || user.createdAt || new Date()
      })), { transaction });
    }
    if (legacy.classes?.length) {
      await Classroom.bulkCreate(legacy.classes.map(({ teacherIds, ...classroom }) => ({
        ...classroom,
        createdAt: classroom.createdAt || new Date(),
        updatedAt: classroom.updatedAt || classroom.createdAt || new Date()
      })), { transaction });
      const links = legacy.classes.flatMap((classroom) =>
        (classroom.teacherIds || []).map((teacherId) => ({
          classId: classroom.id,
          teacherId
        }))
      );
      if (links.length) await ClassTeacher.bulkCreate(links, { transaction });
    }
    if (legacy.students?.length) {
      await Student.bulkCreate(legacy.students.map((student) => ({
        ...student,
        createdAt: student.createdAt || new Date(),
        updatedAt: student.updatedAt || student.createdAt || new Date()
      })), { transaction });
    }
    if (legacy.councils?.length) {
      await Council.bulkCreate(legacy.councils.map((council) => ({
        ...council,
        createdAt: council.createdAt || council.openedAt || new Date(),
        updatedAt: council.updatedAt || council.openedAt || new Date()
      })), { transaction });
      const snapshots = legacy.councils.flatMap((council) => {
        if (council.studentSnapshots) {
          return council.studentSnapshots.map((student) => ({
            councilId: council.id,
            studentId: student.studentId,
            name: student.name,
            active: student.active
          }));
        }
        return (legacy.students || [])
          .filter((student) => student.classId === council.classId && student.active)
          .map((student) => ({
            councilId: council.id,
            studentId: student.id,
            name: student.name,
            active: student.active
          }));
      });
      if (snapshots.length) await CouncilStudent.bulkCreate(snapshots, { transaction });
    }
    if (legacy.evaluations?.length) {
      await Evaluation.bulkCreate(legacy.evaluations.map((evaluation) => ({
        ...evaluation,
        createdAt: evaluation.createdAt || evaluation.updatedAt || new Date(),
        updatedAt: evaluation.updatedAt || evaluation.createdAt || new Date()
      })), { transaction });
    }
    if (legacy.referrals?.length) {
      await Referral.bulkCreate(legacy.referrals.map((referral) => ({
        ...referral,
        createdAt: referral.createdAt || referral.updatedAt || new Date(),
        updatedAt: referral.updatedAt || referral.createdAt || new Date()
      })), { transaction });
    }
    await transaction.commit();
    return true;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function initializeDatabase(sequelize, models, options = {}) {
  const config = databaseConfig(options);
  const createDatabase = options.createDatabase !== false && process.env.DB_AUTO_CREATE !== "false";
  if (config.dialect === "postgres" && createDatabase) {
    await ensurePostgresDatabase(config);
  }
  await sequelize.authenticate();
  await sequelize.sync();
  const imported = await importLegacyJson(models, options.legacyJsonPath);
  const classrooms = await models.Classroom.findAll({ attributes: ["id", "name"] });

  for (const classroom of classrooms) {
    const rename = yearClassRenames.find(({ pattern }) => pattern.test(classroom.name.trim()));
    if (rename) {
      await classroom.update({ name: rename.name });
    }
  }
  for (const { name } of yearClassRenames) {
    const alreadyExists = classrooms.some(
      (classroom) => classroom.name.trim().toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR")
    );
    if (!alreadyExists) {
      await models.Classroom.create({
        id: crypto.randomUUID(),
        name,
        active: true
      });
    }
  }
  let thirdYearClass = classrooms.find(
    (classroom) => classroom.name.trim().toLocaleLowerCase("pt-BR") === "3º ano"
  );
  if (!thirdYearClass) {
    thirdYearClass = await models.Classroom.create({
      id: crypto.randomUUID(),
      name: "3º Ano",
      active: true
    });
  }
  const thirdYearStudents = await models.Student.findAll({
    where: { classId: thirdYearClass.id },
    order: [["name", "ASC"]]
  });
  const hasLegacySampleRoster = thirdYearStudents.length > 0 &&
    thirdYearStudents.length <= THIRD_YEAR_SAMPLE_NAMES.length &&
    thirdYearStudents.every((student) => /^Estudante Exemplo \d{2}$/.test(student.name));
  if (thirdYearStudents.length === 0 || hasLegacySampleRoster) {
    await sequelize.transaction(async (transaction) => {
      const students = [];
      for (let index = 0; index < thirdYearStudents.length; index += 1) {
        const student = thirdYearStudents[index];
        const name = THIRD_YEAR_SAMPLE_NAMES[index];
        await student.update({ name }, { transaction });
        students.push(student);
      }
      const newStudents = await models.Student.bulkCreate(
        THIRD_YEAR_SAMPLE_NAMES.slice(students.length).map((name) => ({
          id: crypto.randomUUID(),
          name,
          classId: thirdYearClass.id,
          active: true
        })),
        { transaction }
      );
      students.push(...newStudents);

      const openCouncils = await models.Council.findAll({
        where: { classId: thirdYearClass.id, status: "open" },
        attributes: ["id"],
        transaction
      });
      if (openCouncils.length) {
        const councilIds = openCouncils.map((council) => council.id);
        const studentIds = students.map((student) => student.id);
        for (const student of students) {
          await models.CouncilStudent.update(
            { name: student.name, active: true },
            { where: { councilId: councilIds, studentId: student.id }, transaction }
          );
        }
        const existingSnapshots = await models.CouncilStudent.findAll({
          where: { councilId: councilIds, studentId: studentIds },
          attributes: ["councilId", "studentId"],
          transaction
        });
        const existingSnapshotKeys = new Set(
          existingSnapshots.map((snapshot) => `${snapshot.councilId}:${snapshot.studentId}`)
        );
        const snapshots = openCouncils.flatMap((council) => students
          .filter((student) => !existingSnapshotKeys.has(`${council.id}:${student.id}`))
          .map((student) => ({
            councilId: council.id,
            studentId: student.id,
            name: student.name,
            active: true
          })));
        if (snapshots.length) {
          await models.CouncilStudent.bulkCreate(snapshots, { transaction });
        }
      }
    });
  }
  if (imported) return;
  if (await models.User.count()) return;

  const initial = createInitialDatabase();
  await models.User.create(initial.users[0]);
}

function resolveLegacyJsonPath(options = {}) {
  if (options.legacyJsonPath) return options.legacyJsonPath;
  const defaultPath = path.join(__dirname, "data", "database.json");
  return fs.existsSync(defaultPath) ? defaultPath : null;
}

module.exports = {
  createInitialDatabase,
  createSequelize,
  defineModels,
  hashPassword,
  initializeDatabase,
  resolveLegacyJsonPath
};