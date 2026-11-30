import {
	Injectable,
	BadGatewayException,
	BadRequestException,
	Logger,
} from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { ConfigService } from "@nestjs/config";
import { lastValueFrom } from "rxjs";
import { parseQuotationSession } from "../parser/parseQuotationSession";
import { normalizeSessionUrl } from "../parser/sessionUrl";
import { getAppConfig } from "../config/app.config";

export type CheckName =
	| "check_title"
	| "check_contract_enforced"
	| "check_photo";

const EXTERNAL_TIMEOUT = 120_000;

@Injectable()
export class QuotationSessionService {
	private readonly logger = new Logger(QuotationSessionService.name);

	constructor(
		private readonly httpService: HttpService,
		private readonly configService: ConfigService
	) {}

	/** Разбирает страницу сессии и отправляет данные вместе с файлом во внешний сервис. */
	async processAndSendToEndpoint(
		data: { url: string; file?: unknown },
		check: CheckName
	): Promise<unknown> {
		const url = normalizeSessionUrl(data.url);
		if (!url) {
			throw new BadRequestException(
				"Укажите адрес котировочной сессии вида https://zakupki.mos.ru/auction/<номер>"
			);
		}

		let parsedData: Awaited<ReturnType<typeof parseQuotationSession>>;
		try {
			parsedData = await parseQuotationSession(url);
		} catch (error) {
			this.logger.warn(`Разбор ${url} не удался: ${error?.message}`);
			throw new BadGatewayException(
				"Не удалось разобрать страницу котировочной сессии"
			);
		}

		const { externalApiUrl } = getAppConfig({
			EXTERNAL_API_URL: this.configService.get<string>("EXTERNAL_API_URL"),
		});

		try {
			const response = await lastValueFrom(
				this.httpService.post(
					`${externalApiUrl}/api/${check}`,
					{ ...parsedData, file: data.file },
					{ timeout: EXTERNAL_TIMEOUT }
				)
			);
			return response.data;
		} catch (error) {
			this.logger.warn(`Внешний сервис (${check}): ${error?.message}`);
			throw new BadGatewayException("Внешний сервис проверок недоступен");
		}
	}
}
