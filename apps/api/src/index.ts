import "./env.js";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? process.env.API_PORT ?? 3001);
const host = process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1";
createApp().listen(port, host, () => console.log(`FundFlow API listening on http://${host}:${port}`));
