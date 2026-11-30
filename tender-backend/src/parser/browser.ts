import puppeteer from "puppeteer";

/**
 * Путь к браузеру задаётся переменной PUPPETEER_EXECUTABLE_PATH (читает сам
 * puppeteer). PUPPETEER_NO_SANDBOX=true нужен там, где песочница Chrome
 * недоступна, например в контейнере.
 */
export const launchBrowser = () =>
	puppeteer.launch({
		args:
			process.env.PUPPETEER_NO_SANDBOX === "true"
				? ["--no-sandbox", "--disable-dev-shm-usage"]
				: [],
	});
