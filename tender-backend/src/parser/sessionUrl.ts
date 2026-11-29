/**
 * Пропускает только страницы котировочных сессий портала поставщиков.
 * Адрес открывается headless-браузером на сервере, поэтому произвольные URL
 * (file://, внутренние хосты) принимать нельзя.
 */
export const normalizeSessionUrl = (input: unknown): string | null => {
	if (typeof input !== "string") return null;

	let url: URL;
	try {
		url = new URL(input.trim());
	} catch {
		return null;
	}

	const allowed =
		url.protocol === "https:" &&
		url.hostname === "zakupki.mos.ru" &&
		url.port === "" &&
		url.username === "" &&
		url.password === "";
	const match = url.pathname.match(/^\/auction\/(\d+)\/?$/);

	return allowed && match
		? `https://zakupki.mos.ru/auction/${match[1]}`
		: null;
};
