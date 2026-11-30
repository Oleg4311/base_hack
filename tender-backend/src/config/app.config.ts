/** Настройки из переменных окружения; значения по умолчанию совпадают с хакатонными. */
export const getAppConfig = (env: NodeJS.ProcessEnv = process.env) => ({
	port: Number(env.PORT) || 3001,
	host: env.HOST || "127.0.0.1",
	// Список разрешённых источников через запятую.
	corsOrigins: (env.CORS_ORIGIN || "http://localhost:5173")
		.split(",")
		.map(origin => origin.trim())
		.filter(Boolean),
	// Базовый адрес внешнего сервиса проверок (в репозиторий не входит).
	externalApiUrl: (env.EXTERNAL_API_URL || "http://127.0.0.1:5300").replace(
		/\/+$/,
		""
	),
});
