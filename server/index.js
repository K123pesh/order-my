import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import app from "./app.js";

const port = Number(process.env.PORT || 3001);
const serverDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(serverDir, "..", "dist");

app.use(express.static(distDir));
app.get("/{*splat}", (_request, response) => {
  response.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Orders API listening at http://0.0.0.0:${port}`);
});
