import { NestFactory } from "@nestjs/core";
import { Logger } from "@nestjs/common";
import { AppModule } from "./app.module";
import { getAppConfig } from "./config/app.config";

async function bootstrap() {
	const app = await NestFactory.create(AppModule);
	// Читается после создания приложения: ConfigModule к этому моменту загрузил .env.
	const { port, host, corsOrigins } = getAppConfig();

	app.enableCors({
		origin: corsOrigins,
		methods: "GET,POST",
	});

	await app.listen(port, host);
	new Logger("Bootstrap").log(`API слушает http://${host}:${port}`);
}
bootstrap();
