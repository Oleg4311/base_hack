import { JSDOM, VirtualConsole } from "jsdom";
import { performance } from "perf_hooks";
import { PrismaClient } from "@prisma/client";
import { launchBrowser } from "./browser";
import { parseQuotationSession } from "./parseQuotationSession";
import { extractSessionLinks } from "./sessionLinks";

// Сколько страниц реестра обойти (на странице до 50 сессий).
const PAGES = Number(process.env.PARSE_PAGES) || 2;

const LIST_URL =
	"https://zakupki.mos.ru/purchase/list?page=1&perPage=50&sortField=PublishDate&sortDesc=true&filter=%7B%22typeIn%22%3A%5B1%5D%2C%22regionPaths%22%3A%5B%22.1.504.%22%5D%2C%22auctionSpecificFilter%22%3A%7B%22stateIdIn%22%3A%5B19000002%2C19000005%2C19000003%2C19000004%2C19000008%5D%7D%2C%22needSpecificFilter%22%3A%7B%7D%2C%22tenderSpecificFilter%22%3A%7B%7D%2C%22ptkrSpecificFilter%22%3A%7B%7D%7D&state=%7B%22currentTab%22%3A3%7D";

const prisma = new PrismaClient();

const collectLinks = async () => {
	const browser = await launchBrowser();
	try {
		const page = await browser.newPage();
		await page.goto(LIST_URL, { waitUntil: "networkidle0", timeout: 60_000 });

		const links = new Set<string>();
		for (let p = 1; p <= PAGES; p++) {
			console.log(`Страница со ссылками ${p} из ${PAGES}`);
			// DOM читается заново после каждого перехода по страницам.
			const {
				window: { document },
			} = new JSDOM(await page.content(), {
				virtualConsole: new VirtualConsole(),
			});
			extractSessionLinks(document).forEach(link => links.add(link));

			if (p < PAGES) {
				await page.$eval('[aria-label="Next item"]', el =>
					(el as HTMLAnchorElement).click()
				);
				await page.waitForNetworkIdle();
			}
		}
		return [...links];
	} finally {
		await browser.close();
	}
};

(async function () {
	const links = await collectLinks();
	if (!links.length) {
		throw new Error(
			"В реестре не найдено ссылок на сессии: портал не отдал список или изменилась вёрстка"
		);
	}

	let totalTime = 0;

	for (let i = 0; i < links.length; i++) {
		try {
			const start = performance.now();
			const session = await parseQuotationSession(links[i]);
			totalTime += performance.now() - start;

			console.log(`\nСсылка ${i + 1} из ${links.length}`);
			console.log(`Общее время: ${Math.round(totalTime / 1000)} с.`);

			await prisma.session.create({
				data: {
					...session,
					specifications: {
						create: session.specifications?.map(s => ({
							...s,
							properties: {
								createMany: {
									data: Object.entries(s?.properties ?? {}).map(
										([name, value]) => ({ name, value })
									),
								},
							},
						})),
					},
				},
			});
		} catch (err) {
			console.error(
				`${links[i]}: ${err instanceof Error ? err.message : err}`
			);
		}
	}

	console.log(`\nГотово. Общее время: ${Math.round(totalTime / 1000)} с.`);
})()
	.then(async () => {
		await prisma.$disconnect();
	})
	.catch(async e => {
		console.error(e);
		await prisma.$disconnect();
		process.exit(1);
	});
