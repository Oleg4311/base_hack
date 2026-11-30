import { normalizeSessionUrl } from "./sessionUrl";
import { toMoscowIso } from "./utils";

describe("normalizeSessionUrl", () => {
	it("принимает адрес сессии и отбрасывает параметры", () => {
		expect(
			normalizeSessionUrl(" https://zakupki.mos.ru/auction/9000001/?a=1#x ")
		).toBe("https://zakupki.mos.ru/auction/9000001");
	});

	it.each([
		undefined,
		"",
		"не адрес",
		"file:///etc/passwd",
		"http://zakupki.mos.ru/auction/1",
		"http://127.0.0.1:5300/api/",
		"https://zakupki.mos.ru.example.com/auction/1",
		"https://zakupki.mos.ru@example.com/auction/1",
		"https://user:pass@zakupki.mos.ru/auction/1",
		"https://zakupki.mos.ru:8443/auction/1",
		"https://zakupki.mos.ru/purchase/list",
		"https://zakupki.mos.ru/auction/1/../../x",
		["https://zakupki.mos.ru/auction/1"],
	])("отклоняет %p", input => {
		expect(normalizeSessionUrl(input)).toBeNull();
	});
});

describe("toMoscowIso", () => {
	it("переводит московское время в UTC", () => {
		expect(toMoscowIso("01.01.2025 02:00:00")).toBe("2024-12-31T23:00:00.000Z");
	});

	it.each([undefined, "", "01.01.2025", "99.99.2025 00:00:00"])(
		"возвращает undefined для %p",
		input => {
			expect(toMoscowIso(input)).toBeUndefined();
		}
	);
});
