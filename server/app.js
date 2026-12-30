import express from "express";
import { handleApi } from "./api.js";

const app = express();

app.use(express.json({ limit: "15mb" }));

app.all("/api/{*splat}", async (request, response) => {
  const splat = request.params.splat || "";
  const pathname = "/api" + (splat ? `/${splat}` : "");
  const result = await handleApi(request.method, pathname, request.body);
  response.status(result.status).json(result.body);
});

app.use((_request, response) => {
  response.status(404).json({ error: "Not found." });
});

export default app;
