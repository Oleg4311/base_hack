import { normalizeSessionUrl } from "./sessionUrl";
import { PORTAL_ORIGIN } from "./parseSessionHtml";

/** Ссылки на котировочные сессии со страницы реестра, без повторов. */
export const extractSessionLinks = (document: Document): string[] => {
	const links = [...document.querySelectorAll('a[href*="/auction/"]')]
		.map(a =>
			normalizeSessionUrl(
				new URL(a.getAttribute("href") ?? "", PORTAL_ORIGIN).href
			)
		)
		.filter((link): link is string => link !== null);
	return [...new Set(links)];
};
