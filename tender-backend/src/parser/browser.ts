/**
 * Путь к браузеру задаётся переменной PUPPETEER_EXECUTABLE_PATH (читает сам
 * puppeteer). PUPPETEER_NO_SANDBOX=true нужен там, где песочница Chrome
 * недоступна, например в контейнере.
 */
export const launchBrowser = async () => {
	// puppeteer 25 поставляется только как ES-модуль: загружается при первом запуске браузера
	const { launch } = await import("puppeteer");
	return launch({
		args:
			process.env.PUPPETEER_NO_SANDBOX === "true"
				? ["--no-sandbox", "--disable-dev-shm-usage"]
				: [],
	});
};
