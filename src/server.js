const { app, pool } = require("./app");
const { initializeDatabase } = require("./database");

const port = Number(process.env.PORT || 3000);

async function start() {
  await initializeDatabase(pool);
  const server = app.listen(port, () => {
    console.log(`FreshMart API listening on port ${port}`);
  });

  const shutdown = () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

start().catch((error) => {
  console.error("FreshMart failed to initialize its database:", error);
  pool.end().finally(() => process.exit(1));
});
