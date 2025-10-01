const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Serve static files from public/
app.use(express.static(path.join(__dirname, "public")));

// Temporary in-memory log storage
let logs = [];
let clients = [];

// Route to log events
app.post("/log", (req, res) => {
  const { event, timestamp } = req.body;

  if (!event || !timestamp) {
    return res.status(400).json({ error: "Invalid log format" });
  }

  logs.push({ event, timestamp });
  console.log("Logged:", event, "at", timestamp);

  res.status(200).json({ message: "Event logged" });
});

// SSE endpoint
app.get("/summary", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  clients.push(res);

  req.on("close", () => {
    clients = clients.filter((client) => client !== res);
  });
});

// Process logs every 10 seconds (short for testing)
function processLogs() {
  if (logs.length === 0) return;

  const summary = {};
  logs.forEach((log) => {
    summary[log.event] = (summary[log.event] || 0) + 1;
  });

  const batchMessage = {
    total: logs.length,
    details: summary,
    processedAt: new Date().toISOString(),
  };

  console.log("📊 Batch processed:", batchMessage);

  clients.forEach((client) => {
    client.write(`data: ${JSON.stringify(batchMessage)}\n\n`);
  });

  logs = [];
}

setInterval(processLogs, 2 * 60 * 1000);


app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
