import { Test } from "@nestjs/testing";
import { INestApplication, Logger } from "@nestjs/common";
import { createServer, Server } from "http";
import { AddressInfo } from "net";
import { readFileSync } from "fs";
import { join } from "path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
import request = require("supertest");
import { AppModule } from "../src/app.module";
import { getContent } from "../src/parser/parseQuotationSession";
import * as browserModule from "../src/parser/browser";

// Браузер подменён: наружу тесты не ходят, страница сессии синтетическая.
const html = readFileSync(
	join(__dirname, "fixtures/synthetic-session.html"),
	"utf8"
);

const page = {
	goto: jest.fn(),
	waitForSelector: jest.fn(),
	$$: jest.fn().mockResolvedValue([]),
	content: jest.fn().mockResolvedValue(html),
};
const browser = {
	newPage: jest.fn().mockResolvedValue(page),
	close: jest.fn(),
};

describe("API (e2e)", () => {
	let app: INestApplication;
	let external: Server;
	let received: { path: string; body: any }[] = [];
	let externalStatus = 200;
	const url = "https://zakupki.mos.ru/auction/1000001";

	beforeAll(async () => {
		// Локальная замена внешнего сервиса проверок.
		external = createServer((req, res) => {
			let raw = "";
			req.on("data", chunk => (raw += chunk));
			req.on("end", () => {
				received.push({ path: req.url, body: raw && JSON.parse(raw) });
				res.writeHead(externalStatus, { "Content-Type": "application/json" });
				res.end(JSON.stringify([50, "тестовый ответ"]));
			});
		});
		await new Promise<void>(done => external.listen(0, "127.0.0.1", done));
		process.env.EXTERNAL_API_URL = `http://127.0.0.1:${(external.address() as AddressInfo).port}`;
		// Прокси из окружения не должен перехватывать запросы к localhost.
		process.env.NO_PROXY = "127.0.0.1,localhost";

		Logger.overrideLogger(false);
		jest
			.spyOn(browserModule, "launchBrowser")
			.mockResolvedValue(browser as any);

		const moduleFixture = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();
		app = moduleFixture.createNestApplication();
		await app.init();
	});

	afterAll(async () => {
		await app.close();
		await new Promise(done => external.close(done));
	});

	beforeEach(() => {
		received = [];
		externalStatus = 200;
		browser.close.mockClear();
		page.goto.mockClear();
		page.waitForSelector.mockReset();
	});

	it("GET /", () =>
		request(app.getHttpServer()).get("/").expect(200).expect("Hello World!"));

	it.each(["check_title", "check_contract_enforced", "check_photo"])(
		"%s отправляет разобранную сессию и файл во внешний сервис",
		async check => {
			await request(app.getHttpServer())
				.post(`/quotation-sessions/${check}`)
				.field("url", url)
				.attach("file", Buffer.from("doc"), "spec.docx")
				.expect(201)
				.expect([50, "тестовый ответ"]);

			expect(received).toHaveLength(1);
			expect(received[0].path).toBe(`/api/${check}`);
			expect(received[0].body.title).toBe("Тестовая поставка канцтоваров");
			expect(received[0].body.specifications).toHaveLength(2);
			expect(received[0].body.file.originalname).toBe("spec.docx");
			expect(received[0].body.file.buffer.data).toEqual([
				...Buffer.from("doc"),
			]);
			expect(page.goto).toHaveBeenCalledWith(url, expect.anything());
			expect(browser.close).toHaveBeenCalledTimes(1);
		}
	);

	it("отклоняет посторонний адрес, не запуская браузер", async () => {
		await request(app.getHttpServer())
			.post("/quotation-sessions/check_title")
			.field("url", "http://127.0.0.1:22/")
			.expect(400);
		expect(page.goto).not.toHaveBeenCalled();
		expect(received).toHaveLength(0);
	});

	it("закрывает браузер и отвечает 502, если страницу не разобрать", async () => {
		page.waitForSelector.mockRejectedValue(new Error("timeout"));
		await expect(getContent(url)).rejects.toThrow("timeout");
		expect(browser.close).toHaveBeenCalledTimes(1);

		const response = await request(app.getHttpServer())
			.post("/quotation-sessions/check_title")
			.field("url", url)
			.expect(502);
		expect(response.body.message).toContain("Не удалось разобрать");
		expect(received).toHaveLength(0);
	});

	it("отвечает 502, если внешний сервис вернул ошибку", async () => {
		externalStatus = 500;
		const response = await request(app.getHttpServer())
			.post("/quotation-sessions/check_title")
			.field("url", url)
			.expect(502);
		expect(response.body.message).toContain("Внешний сервис");
	});

	it("ограничивает размер файла", () =>
		request(app.getHttpServer())
			.post("/quotation-sessions/check_title")
			.field("url", url)
			.attach("file", Buffer.alloc(10 * 1024 * 1024 + 1), "big.docx")
			.expect(413));
});
