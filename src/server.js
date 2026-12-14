const { app, pool } = require("./app");

const port = Number(process.env.PORT || 3000);
const server = app.listen(port, () => {
  console.log(`FreshMart API listening on port ${port}`);
});

const shutdown = () => {
  server.close(() => pool.end().finally(() => process.exit(0)));
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
