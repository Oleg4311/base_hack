import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { ExternalApiModule } from "./externalApi/externalApi.module";
import { QuotationSessionModule } from "./quotationApi/quotation-session.module";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: ".env",
		}),
		ExternalApiModule,
		QuotationSessionModule,
	],
	controllers: [AppController],
	providers: [AppService],
})
export class AppModule {}
