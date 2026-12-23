
import "dotenv/config";

import app from "./app.js";

import { connectDB } from "./config/db.js";

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    console.log("================================");
    console.log("Starting PeopleDesk Backend...");
    console.log("================================");

    // Connect to Amazon RDS MariaDB
    await connectDB();

    // Start Express server
    const server = app.listen(
      PORT,
      "0.0.0.0",
      () => {
        console.log(
          `PeopleDesk API listening on port ${PORT}`
        );

        console.log(
          `Environment: ${process.env.NODE_ENV || "development"}`
        );

        console.log(
          `Health check: http://localhost:${PORT}/api/health`
        );
      }
    );

    // Handle server errors
    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use.`
        );
      } else {
        console.error(
          "Server error:",
          error.message
        );
      }

      process.exit(1);
    });

  } catch (error) {
    console.error(
      "Backend startup failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();
