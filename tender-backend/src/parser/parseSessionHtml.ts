import { JSDOM, VirtualConsole } from "jsdom";
import { toMoscowIso } from "./utils";
import type { QuotationSession, Specification } from "./models";
import type { DeepPartial } from "./types";

export const PORTAL_ORIGIN = "https://zakupki.mos.ru";

// Хэши в именах CSS-классов портала меняются при каждой пересборке,
// поэтому селекторы опираются на префиксы имён компонентов и подписи полей.
export const SELECTORS = {
	mainInfo: "#procedure-page-layout__main-info",
	number: '[class*="__EntityNumber-"] b',
	status: "#state-indicator",
	title: "#procedure-page-layout__main-info .ui.large.header",
	dates: "#auction-view-main-info__dates",
	card: '[class*="AuctionViewSpecificationCardStyles__CardContainer"]',
	cardHeader: '[class*="__CardHeader-"]',
	additionalInfo: "#auction-spec__additional-info",
	propertyName: '[class*="__CharacteristicTableName-"]',
	propertyValue: '[class*="__WordBreakSpan-"]',
	showMore: ".show-more-button, #show-more-button",
};

const text = (el: Element | null | undefined) =>
	el?.textContent?.trim() || undefined;

/** Поля вида `<label>Название</label><div>значение</div>`; берётся первое вхождение. */
const labeledValues = (scope: Element, skip?: Element | null) => {
	const values = new Map<string, Element>();
	for (const label of scope.querySelectorAll("label")) {
		if (skip?.contains(label)) continue;
		const name = text(label);
		const value = label.nextElementSibling;
		if (name && value && !values.has(name)) values.set(name, value);
	}
	return values;
};

const absoluteUrl = (href: string | null | undefined) =>
	href ? new URL(href, PORTAL_ORIGIN).href : undefined;

const parseSpecification = (card: Element): DeepPartial<Specification> => {
	// Подробности ищутся только внутри своей карточки: id на странице повторяется.
	const additional = card.querySelector(SELECTORS.additionalInfo);
	const header = labeledValues(card, additional);
	const details = additional
		? labeledValues(additional)
		: new Map<string, Element>();

	const properties = Object.fromEntries(
		[...(additional?.querySelectorAll(SELECTORS.propertyName) ?? [])]
			.map(nameElement => [
				text(nameElement) ?? "",
				text(
					nameElement.closest(".row")?.querySelector(SELECTORS.propertyValue)
				),
			])
			.filter(([name]) => Boolean(name))
	);

	const detail = (name: string) => text(details.get(name));

	return {
		image: absoluteUrl(card.querySelector("img")?.getAttribute("src")),
		title: text(card.querySelector(SELECTORS.cardHeader)),
		quantity: text(header.get("Количество")),
		pricePerUnit: text(header.get("Цена за ед.")),
		totalPrice: text(header.get("Общая стоимость")),
		okpd2Code: detail("Код ОКПД2"),
		okpd2Title: detail("Наименование ОКПД2"),
		kpg3Code: detail("Код КПГЗ"),
		kpg3Title: detail("Наименование КПГЗ"),
		model: detail("Модель"),
		vendor: detail("Производитель"),
		properties,
		deliveryDates: detail("Даты поставки"),
		deliveryQuantity: detail("Количество"),
		deliveryAddress: detail("Адрес"),
		deliveryDetails: detail("Детали поставки"),
	};
};

export const parseSessionHtml = (
	html: string
): DeepPartial<QuotationSession> => {
	const {
		window: { document },
	} = new JSDOM(html, { virtualConsole: new VirtualConsole() });

	const mainInfo = document.querySelector(SELECTORS.mainInfo);
	const title = text(document.querySelector(SELECTORS.title));
	if (!mainInfo || !title) {
		throw new Error(
			"Страница не похожа на котировочную сессию: изменилась вёрстка портала или страница не загрузилась"
		);
	}

	const fields = labeledValues(mainInfo);
	const field = (name: string) => text(fields.get(name));
	const customer = fields.get("Заказчик")?.querySelector("a");

	// Формат: «c 11.11.2024 09:00:00 по 12.11.2024 09:03:35», время московское.
	const [dateStart, dateEnd] =
		document
			.querySelector(SELECTORS.dates)
			?.textContent?.match(/\d{2}\.\d{2}\.\d{4}\s+\d{2}:\d{2}:\d{2}/g) ?? [];

	return {
		label: text(document.querySelector(SELECTORS.number)),
		status: text(document.querySelector(SELECTORS.status)),
		title,
		contractCondition: field("Условия исполнения контракта"),
		contractEnforced: field("Обеспечение исполнения контракта"),
		customerName: text(customer),
		customerLink: absoluteUrl(customer?.getAttribute("href")),
		law: field("Заключение происходит в соответствии с законом"),
		dateStart: toMoscowIso(dateStart),
		dateEnd: toMoscowIso(dateEnd),
		specifications: [...document.querySelectorAll(SELECTORS.card)].map(
			parseSpecification
		),
	};
};
