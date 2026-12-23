import "dotenv/config";
import mysql from "mysql2/promise";
import fs from "node:fs";

const sslConfig = process.env.DB_SSL_CA
  ? {
      ca: fs.readFileSync(process.env.DB_SSL_CA),
      rejectUnauthorized: true,
    }
  : undefined;

if (process.env.NODE_ENV === "production" && !sslConfig) {
  throw new Error("RDS SSL certificate is required");
}

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,

  ssl: sslConfig,
});

export const connectDB = async () => {
  const connection = await pool.getConnection();

  try {
    await connection.ping();
    console.log("Amazon RDS MariaDB connected successfully");
  } finally {
    connection.release();
  }
};

export { pool };
export default pool;

