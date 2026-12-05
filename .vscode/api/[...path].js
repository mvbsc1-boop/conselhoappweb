
const { createApiServer } = require("../server.js");

const server = createApiServer();

module.exports = async function handler(req, res) {
  try {
    await server.ready;
    server.emit("request", req, res);
  } catch (error) {
    console.error("Erro ao executar a API:", error);

    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        error: "Falha ao inicializar a API."
      }));
    }
  }
};
