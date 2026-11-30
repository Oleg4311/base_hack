import {
	Controller,
	Post,
	Body,
	UploadedFile,
	UseInterceptors,
} from "@nestjs/common";
import { QuotationSessionService } from "./quotation-session.service";
import { FileInterceptor } from "@nestjs/platform-express";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const fileInterceptor = () =>
	FileInterceptor("file", { limits: { fileSize: MAX_FILE_SIZE, files: 1 } });

@Controller("quotation-sessions")
export class QuotationSessionController {
	constructor(
		private readonly quotationSessionService: QuotationSessionService
	) {}

	@Post("check_title")
	@UseInterceptors(fileInterceptor())
	async checkTitle(@UploadedFile() file, @Body("url") url: string) {
		return await this.quotationSessionService.processAndSendToEndpoint(
			{ url, file },
			"check_title"
		);
	}

	@Post("check_contract_enforced")
	@UseInterceptors(fileInterceptor())
	async checkContractEnforced(@UploadedFile() file, @Body("url") url: string) {
		return await this.quotationSessionService.processAndSendToEndpoint(
			{ url, file },
			"check_contract_enforced"
		);
	}

	@Post("check_photo")
	@UseInterceptors(fileInterceptor())
	async checkPhoto(@UploadedFile() file, @Body("url") url: string) {
		return await this.quotationSessionService.processAndSendToEndpoint(
			{ url, file },
			"check_photo"
		);
	}
}
