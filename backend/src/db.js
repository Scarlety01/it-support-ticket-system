
import mysql from "mysql2/promise";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "db",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "itsupport",
  password: process.env.DB_PASSWORD || "itsupportpassword",
  database: process.env.DB_NAME || "it_support",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  allowPublicKeyRetrieval: true,
});

export default pool;
