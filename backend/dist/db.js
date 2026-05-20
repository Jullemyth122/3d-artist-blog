import { Pool } from "pg";
import dotenv from "dotenv";
// Load configuration variables from local environment file
dotenv.config();
let pgConfig;
// Configure connection parameters prioritizing full DATABASE_URL strings
if (process.env.DATABASE_URL) {
    pgConfig = {
        connectionString: process.env.DATABASE_URL,
    };
}
else {
    pgConfig = {
        host: process.env.PGHOST || "localhost",
        port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : 1111,
        database: process.env.PGDATABASE || "algorithm",
        user: process.env.PGUSER || "postgres",
        password: process.env.PGPASSWORD || "root",
    };
}
// Instantiate connection pool shared across model operations
const pool = new Pool(pgConfig);
// Eagerly verify connection status at server startup.
// Prevents silent configuration errors from going unnoticed.
(async () => {
    try {
        const client = await pool.connect();
        console.log("Connected to PostgreSQL database successfully");
        client.release();
    }
    catch (err) {
        console.error("PostgreSQL connection error on startup:", err);
    }
})();
// Catch and log unexpected failures on idle clients within the pool.
pool.on("error", (err) => {
    console.error("Unexpected error occurred on idle Postgres client in pool:", err);
    process.exit(-1);
});
export default pool;
