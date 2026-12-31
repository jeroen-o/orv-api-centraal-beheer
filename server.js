#!/usr/bin/env node
// HTTP-API voor de ORV GP14-rekenbibliotheek. Geen afhankelijkheden: start met `node server.js`.
//   POST /bereken   JSON-invoer zoals beschreven in api.html  -> JSON-uitkomst
//   GET  /zelftest  rekent de testcases na
//   GET  /versie    versie van het tarief
"use strict";
const http = require("http");
const ORV = require("./orv-gp14.js");
const PORT = process.env.PORT || 8080;
const MAX_BODY = 20000;

function stuur(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const pad = (req.url || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (req.method === "OPTIONS") return stuur(res, 204, {});
  if (req.method === "GET" && pad === "/versie") return stuur(res, 200, { versie: ORV.versie, disclaimer: ORV.disclaimer });
  if (req.method === "GET" && pad === "/zelftest") return stuur(res, 200, ORV.zelftest());
  if (req.method === "POST" && pad === "/bereken") {
    let body = "", teGroot = false;
    req.on("data", (c) => { body += c; if (body.length > MAX_BODY) { teGroot = true; req.destroy(); } });
    req.on("end", () => {
      if (teGroot) return;
      let invoer;
      try { invoer = JSON.parse(body); } catch (e) { return stuur(res, 400, { ok: false, fouten: ["De invoer is geen geldige JSON."] }); }
      const uit = ORV.bereken(invoer);
      stuur(res, uit.ok ? 200 : 422, uit);
    });
    return;
  }
  stuur(res, 404, { ok: false, fouten: ["Onbekend adres. Gebruik POST /bereken, GET /zelftest of GET /versie."] });
});

if (require.main === module) server.listen(PORT, () => console.log("ORV GP14 API luistert op poort " + PORT));
module.exports = server;
