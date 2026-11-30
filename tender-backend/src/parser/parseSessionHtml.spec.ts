import { readFileSync } from "fs";
import { join } from "path";
import { JSDOM } from "jsdom";
import { parseSessionHtml } from "./parseSessionHtml";
import { extractSessionLinks } from "./sessionLinks";

// Синтетическая страница, а не копия портала.
const html = readFileSync(
	join(__dirname, "../../test/fixtures/synthetic-session.html"),
	"utf8"
);

describe("parseSessionHtml", () => {
	const session = parseSessionHtml(html);

	it("читает общие поля сессии", () => {
		expect(session).toMatchObject({
			label: "1000001",
			status: "Активная",
			title: "Тестовая поставка канцтоваров",
			contractCondition: "Электронное исполнение",
			contractEnforced: "Не требуется",
			customerName: "Тестовый заказчик",
			customerLink: "https://zakupki.mos.ru/companyProfile/customer/1",
			law: "44-ФЗ",
		});
	});

	it("считает время сессии московским независимо от часового пояса сервера", () => {
		expect(session.dateStart).toBe("2024-11-11T06:00:00.000Z");
		expect(session.dateEnd).toBe("2024-11-11T22:30:00.000Z");
	});

	it("читает позицию целиком", () => {
		expect(session.specifications[0]).toEqual({
			image: "https://zakupki.mos.ru/newapi/api/Core/Thumbnail/1/80/80",
			title: "Ручка шариковая",
			quantity: "10 шт",
			pricePerUnit: "25 ₽",
			totalPrice: "250 ₽",
			okpd2Code: "32.99.12",
			okpd2Title: "Ручки шариковые",
			kpg3Code: "01.01",
			kpg3Title: "Канцелярия",
			model: "Т-1",
			vendor: "Тестовый производитель",
			properties: { "Цвет чернил": "Синий", "Толщина линии": "0,7 мм" },
			deliveryDates: "от 1 до 14 календарных дней",
			deliveryQuantity: "10",
			deliveryAddress: "Тестовый адрес, 1",
			deliveryDetails: undefined,
		});
	});

	it("не приписывает второй позиции подробности первой", () => {
		const second = session.specifications[1];
		expect(second).toMatchObject({
			title: "Бумага офисная",
			quantity: "3 упак",
			okpd2Code: "17.12.14",
			deliveryAddress: "Тестовый адрес, 2",
			deliveryDetails: "До подъезда",
		});
		expect(second.properties).toEqual({ Формат: "A4" });
		expect(second.model).toBeUndefined();
	});

	it("не падает, если у позиции нет картинки и подробностей", () => {
		const bare = parseSessionHtml(`
			<div id="procedure-page-layout__main-info">
				<div class="ui large header">Без подробностей</div>
			</div>
			<div class="AuctionViewSpecificationCardStyles__CardContainer-x"></div>`);
		expect(bare.dateStart).toBeUndefined();
		expect(bare.specifications).toHaveLength(1);
		expect(bare.specifications[0].image).toBeUndefined();
		expect(bare.specifications[0].properties).toEqual({});
	});

	it("отклоняет страницу без данных сессии", () => {
		expect(() =>
			parseSessionHtml("<div>You need to enable JavaScript</div>")
		).toThrow("не похожа на котировочную сессию");
	});
});

describe("extractSessionLinks", () => {
	it("берёт только ссылки на сессии и убирает повторы", () => {
		const { document } = new JSDOM(`
			<a href="/auction/1">a</a>
			<a href="https://zakupki.mos.ru/auction/1">повтор</a>
			<a href="/auction/2">b</a>
			<a href="https://example.com/auction/3">чужой сайт</a>
			<a href="/need/4">другое</a>`).window;
		expect(extractSessionLinks(document)).toEqual([
			"https://zakupki.mos.ru/auction/1",
			"https://zakupki.mos.ru/auction/2",
		]);
	});
});
