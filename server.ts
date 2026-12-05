
const { createApiServer } = require("./server.js");

const server = createApiServer();

server.ready
  .then(() => {
    const port = Number(process.env.PORT || 3000);

    server.listen(port, "0.0.0.0", () => {
      console.log("Conselho de Classe iniciado na Vercel.");
    });
  })
  .catch((error: Error) => {
    console.error("Erro ao iniciar a aplicação:", error);
    process.exitCode = 1;
  });
