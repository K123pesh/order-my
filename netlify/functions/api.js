import { handleApi } from "../../server/api.js";

const normalizePath = (event) => {
  const url = new URL(event.rawUrl || event.path || "/", "http://localhost");
  let path = url.pathname.replace(/^\/\.netlify\/functions\/api/, "");
  if (!path.startsWith("/api")) {
    path = "/api" + (path === "/" ? "" : path);
  }
  return path;
};

const parseBody = (event) => {
  if (!event.body) return undefined;
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,POST,DELETE,OPTIONS",
        "access-control-allow-headers": "content-type",
      },
    };
  }

  const result = await handleApi(
    event.httpMethod,
    normalizePath(event),
    parseBody(event)
  );

  return {
    statusCode: result.status,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(result.body),
  };
};
