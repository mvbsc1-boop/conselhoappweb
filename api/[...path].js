
const { createApiServer } = require("../server.js");

const server = createApiServer();

module.exports = function handler(req, res) {
  server.emit("request", req, res);
};
