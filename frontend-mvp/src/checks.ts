// Проверки из задания; номера сохранены, пункты 3, 4 и 6–9 не реализованы.
export const criteria = [
	{
		name: "1. Проверка наименования",
		endpoint: "/quotation-sessions/check_title",
	},
	{
		name: '2. Проверка поля "обеспечение исполнения контракта"',
		endpoint: "/quotation-sessions/check_contract_enforced",
	},
	{
		name: "5. Проверка внешнего вида товаров",
		endpoint: "/quotation-sessions/check_photo",
	},
];

export type CheckResult =
	| { state: "loading" }
	| { state: "answered"; text: string }
	| { state: "failed"; text: string };

export const DEFAULT_API_URL = "http://localhost:3001";

export const buildFormData = (url: string, file: File | null) => {
	const formData = new FormData();
	formData.set("url", url.trim());
	if (file) {
		formData.set("file", file);
	}
	return formData;
};

/**
 * Ответ внешнего сервиса показывается как есть: ожидается пара
 * [число, статус], но смысл значений задаёт сам сервис, поэтому
 * интерфейс не решает за него, пройдена проверка или нет.
 */
export const describeAnswer = (data: unknown): string => {
	if (
		Array.isArray(data) &&
		data.length === 2 &&
		typeof data[0] === "number" &&
		typeof data[1] === "string"
	) {
		return `Статус: ${data[1]}; значение: ${data[0]}`;
	}
	const raw = typeof data === "string" ? data : (JSON.stringify(data) ?? "");
	return raw ? `Ответ: ${raw.slice(0, 300)}` : "Пустой ответ сервиса";
};

export const describeError = (error: unknown): string => {
	const message = (
		error as { response?: { data?: { message?: unknown } } } | null
	)?.response?.data?.message;
	return typeof message === "string" ? message : "Сервер недоступен";
};

export const runCheck = async (
	post: () => Promise<{ data: unknown }>
): Promise<CheckResult> => {
	try {
		const { data } = await post();
		return { state: "answered", text: describeAnswer(data) };
	} catch (error) {
		return { state: "failed", text: describeError(error) };
	}
};
