
require("dotenv").config();

const { testConnection, pool } = require("./db");

async function main() {
  try {
    console.log("Connecting to Supabase PostgreSQL...");

    const result = await testConnection();

    console.log("SUCCESS: Connected to Supabase!");
    console.log("Database:", result.database_name);
    console.log("User:", result.database_user);
    console.log("Server time:", result.current_time);
  } catch (error) {
    console.error("DATABASE CONNECTION FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
