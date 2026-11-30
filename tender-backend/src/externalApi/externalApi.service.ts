import { HttpService } from "@nestjs/axios";
import { Injectable, HttpException, HttpStatus } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { lastValueFrom } from "rxjs";
import { getAppConfig } from "../config/app.config";

@Injectable()
export class ExternalApiService {
	constructor(
		private readonly httpService: HttpService,
		private readonly configService: ConfigService
	) {}

	async fetchExternalData(): Promise<any> {
		const { externalApiUrl } = getAppConfig({
			EXTERNAL_API_URL: this.configService.get<string>("EXTERNAL_API_URL"),
		});
		try {
			const response = await lastValueFrom(
				this.httpService.get(`${externalApiUrl}/api/`, { timeout: 10_000 })
			);
			return response.data;
		} catch (error) {
			// Обработка ошибки без циклических структур
			throw new HttpException(
				error?.response?.data || "Ошибка при запросе внешнего API",
				HttpStatus.BAD_GATEWAY
			);
		}
	}
}
