// ЗАГЛУШКА внешнего сервиса проверок: настоящего сервиса в репозитории нет.
// Ничего не проверяет, на любой запрос отвечает одним и тем же текстом.
const http = require("http");

const PORT = Number(process.env.PORT) || 5300;
const HOST = process.env.HOST || "127.0.0.1";
const CHECKS = new Set([
	"/api/check_title",
	"/api/check_contract_enforced",
	"/api/check_photo",
]);

http
	.createServer((req, res) => {
		const send = (status, body) => {
			res.writeHead(status, {
				"Content-Type": "application/json; charset=utf-8",
			});
			res.end(JSON.stringify(body));
		};
		req.resume();
		req.on("end", () => {
			if (req.method === "POST" && CHECKS.has(req.url)) {
				console.log(`${req.method} ${req.url}`);
				return send(200, [0, "заглушка, проверка не выполнялась"]);
			}
			if (req.method === "GET" && req.url === "/api/") return send(200, []);
			send(404, { message: "Not found" });
		});
	})
	.listen(PORT, HOST, () =>
		console.log(`ml-stub слушает http://${HOST}:${PORT}`)
	);
