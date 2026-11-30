import { loadDemoData, readDemoData, toCreateInput } from "./loadDemoData";

const sessions = readDemoData();
const specifications = sessions.flatMap(s => s.specifications);

// Свободный текст в наборе допустим только по этим шаблонам: настоящие
// названия, имена, адреса и номера не должны попасть в него и при правках.
const sessionPatterns: Record<string, RegExp> = {
	label: /^DEMO-\d{3}$/,
	title: /^Демонстрационная закупка \d{3}$/,
	status: /^(Активная|Снята с публикации)$/,
	contractCondition: /^Демонстрационное условие исполнения$/,
	contractEnforced: /^(Требуется|Не требуется) \(демо\)$/,
	customerName: /^Демонстрационный заказчик \d{3}$/,
	customerLink: /^https:\/\/example\.invalid\/customer\/\d{3}$/,
	law: /^(44|223)-ФЗ$/,
	dateStart: /^2000-01-\d{2}T09:00:00\.000Z$/,
	dateEnd: /^2000-01-\d{2}T09:00:00\.000Z$/,
};

const specificationPatterns: Record<string, RegExp> = {
	title: /^Демонстрационная позиция \d{1,3}$/,
	image: /^https:\/\/example\.invalid\/images\/\d{1,3}\.png$/,
	quantity: /^\d{1,2} ед\. \(демо\)$/,
	pricePerUnit: /^\d{1,4} ₽$/,
	totalPrice: /^\d{1,6} ₽$/,
	// Из исходных данных взяты только коды общедоступных классификаторов.
	okpd2Code: /^\d{2}(\.\d{1,3})*$/,
	okpd2Title: /^Демо-категория ОКПД2 [\d.]+$/,
	kpg3Code: /^\d{2}(\.\d{2})+$/,
	kpg3Title: /^Демо-категория КПГЗ [\d.]+$/,
	model: /^Модель D-\d{1,3}$/,
	vendor: /^Демонстрационный производитель \d$/,
	deliveryDates: /^демо: срок \d{1,2} дн\.$/,
	deliveryQuantity: /^\d{1,2} ед\. \(демо\)$/,
	deliveryAddress: /^Демонстрационный адрес, дом \d{1,3}$/,
};

describe("демонстрационный набор", () => {
	it("не пуст", () => {
		expect(sessions).toHaveLength(20);
		expect(specifications.length).toBeGreaterThanOrEqual(20);
	});

	it("в сессиях только известные поля с выдуманными значениями", () => {
		for (const source of sessions) {
			const session: Record<string, unknown> = { ...source };
			delete session.specifications;
			expect(Object.keys(session).sort()).toEqual(
				Object.keys(sessionPatterns).sort()
			);
			for (const [field, pattern] of Object.entries(sessionPatterns)) {
				expect(session[field]).toMatch(pattern);
			}
		}
	});

	it("в позициях только известные поля с выдуманными значениями", () => {
		for (const { properties, deliveryDetails, ...rest } of specifications) {
			expect(deliveryDetails).toBeNull();
			expect(Object.keys(rest).sort()).toEqual(
				Object.keys(specificationPatterns).sort()
			);
			for (const [field, pattern] of Object.entries(specificationPatterns)) {
				expect(rest[field]).toMatch(pattern);
			}
			for (const property of properties) {
				expect(Object.keys(property)).toEqual(["name", "value"]);
				expect(property.name).toMatch(/^Демо-характеристика \d$/);
				expect(property.value).toMatch(/^демо-значение \d{1,3}\.\d$/);
			}
		}
	});

	it("преобразуется во вложенную запись Prisma", () => {
		const input = toCreateInput(sessions[0]);
		const [first] = input.specifications.create as any[];
		expect(input.label).toBe("DEMO-001");
		expect(first.properties.create).toEqual(
			sessions[0].specifications[0].properties
		);
	});
});

describe("loadDemoData", () => {
	const fakePrisma = (existing: number) => ({
		session: {
			count: jest.fn().mockResolvedValue(existing),
			create: jest.fn(),
		},
		$transaction: jest.fn(),
	});

	it("загружает все сессии в пустую базу", async () => {
		const prisma = fakePrisma(0);
		await expect(loadDemoData(prisma as any)).resolves.toBe(20);
		expect(prisma.session.create).toHaveBeenCalledTimes(20);
		expect(prisma.$transaction).toHaveBeenCalledTimes(1);
	});

	it("не пишет в непустую базу", async () => {
		const prisma = fakePrisma(3);
		await expect(loadDemoData(prisma as any)).rejects.toThrow("уже есть");
		expect(prisma.session.create).not.toHaveBeenCalled();
	});
});
