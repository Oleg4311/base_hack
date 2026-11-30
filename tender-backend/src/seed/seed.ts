import { PrismaClient } from "@prisma/client";
import { loadDemoData } from "./loadDemoData";

const prisma = new PrismaClient();

loadDemoData(prisma)
	.then(count => console.log(`Загружено демонстрационных сессий: ${count}`))
	.catch(error => {
		console.error(error.message);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
