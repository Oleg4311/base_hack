import { describe, expect, it } from "vitest";
import {
	buildFormData,
	criteria,
	describeAnswer,
	describeError,
	runCheck,
} from "./checks";

describe("criteria", () => {
	it("ведут на три эндпоинта бэкенда", () => {
		expect(criteria.map(c => c.endpoint)).toEqual([
			"/quotation-sessions/check_title",
			"/quotation-sessions/check_contract_enforced",
			"/quotation-sessions/check_photo",
		]);
	});
});

describe("buildFormData", () => {
	it("передаёт адрес без пробелов и файл", () => {
		const file = new File(["doc"], "spec.docx");
		const data = buildFormData("  https://example.test/1 ", file);
		expect(data.get("url")).toBe("https://example.test/1");
		expect((data.get("file") as File).name).toBe("spec.docx");
	});

	it("без файла поле file не добавляет", () => {
		expect(buildFormData("x", null).has("file")).toBe(false);
	});
});

describe("describeAnswer", () => {
	it("разбирает пару [число, статус]", () => {
		expect(describeAnswer([42, "проверено"])).toBe(
			"Статус: проверено; значение: 42"
		);
	});

	it("прочие ответы показывает как есть", () => {
		expect(describeAnswer({ ok: false })).toBe('Ответ: {"ok":false}');
		expect(describeAnswer("")).toBe("Пустой ответ сервиса");
	});
});

describe("runCheck", () => {
	it("успешный запрос не объявляет проверку пройденной", async () => {
		await expect(
			runCheck(async () => ({ data: [0, "не совпадает"] }))
		).resolves.toEqual({
			state: "answered",
			text: "Статус: не совпадает; значение: 0",
		});
	});

	it("показывает сообщение бэкенда об ошибке", async () => {
		await expect(
			runCheck(() =>
				Promise.reject({ response: { data: { message: "Неверный адрес" } } })
			)
		).resolves.toEqual({ state: "failed", text: "Неверный адрес" });
	});

	it("без ответа сервера сообщает о недоступности", () => {
		expect(describeError(new Error("Network Error"))).toBe("Сервер недоступен");
	});
});
