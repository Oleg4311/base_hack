import type { Page } from "puppeteer";
import { launchBrowser } from "./browser";
import { parseSessionHtml, SELECTORS } from "./parseSessionHtml";
import type { QuotationSession } from "./models";
import type { DeepPartial } from "./types";

const TIMEOUT = 60_000;
const DETAILS_TIMEOUT = 20_000;

/** Раскрывает позиции по одной и ждёт, пока вместо заглушки появятся данные. */
const expandSpecifications = async (page: Page) => {
	for (const card of await page.$$(SELECTORS.card)) {
		const button = await card.$(SELECTORS.showMore);
		if (!button) continue;
		await button.evaluate(el => (el as HTMLElement).click());
		await page.waitForFunction(
			(element, selector) => {
				const details = element.querySelector(selector);
				return Boolean(details) && !element.querySelector(".ui.placeholder");
			},
			{ timeout: DETAILS_TIMEOUT },
			card,
			SELECTORS.additionalInfo
		);
	}
};

export const getContent = async (link: string) => {
	const browser = await launchBrowser();
	try {
		const page = await browser.newPage();
		await page.goto(link, { waitUntil: "networkidle0", timeout: TIMEOUT });
		await page.waitForSelector(SELECTORS.card, { timeout: TIMEOUT });
		await expandSpecifications(page);
		return await page.content();
	} finally {
		await browser.close();
	}
};

export const parseQuotationSession = async (
	link: string
): Promise<DeepPartial<QuotationSession>> =>
	parseSessionHtml(await getContent(link));
