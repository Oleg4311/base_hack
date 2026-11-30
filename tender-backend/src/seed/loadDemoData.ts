import { readFileSync } from "fs";
import { join } from "path";
import type { Prisma, PrismaClient } from "@prisma/client";

export type DemoSpecification = Omit<
	Prisma.SpecificationCreateWithoutSessionInput,
	"properties"
> & { properties: { name: string; value: string }[] };

export type DemoSession = Omit<Prisma.SessionCreateInput, "specifications"> & {
	specifications: DemoSpecification[];
};

export const DEMO_DATA_PATH = join(
	__dirname,
	"../../prisma/seed/demo-data.json"
);

export const readDemoData = (path = DEMO_DATA_PATH): DemoSession[] =>
	JSON.parse(readFileSync(path, "utf8"));

export const toCreateInput = ({
	specifications,
	...session
}: DemoSession): Prisma.SessionCreateInput => ({
	...session,
	specifications: {
		create: specifications.map(({ properties, ...specification }) => ({
			...specification,
			properties: { create: properties },
		})),
	},
});

/** Загружает набор в пустую базу; существующие записи не изменяются и не удаляются. */
export const loadDemoData = async (
	prisma: PrismaClient,
	sessions = readDemoData()
) => {
	const existing = await prisma.session.count();
	if (existing > 0) {
		throw new Error(
			`В базе уже есть сессии (${existing}). Укажите в DATABASE_URL пустую базу`
		);
	}
	await prisma.$transaction(
		sessions.map(session =>
			prisma.session.create({ data: toCreateInput(session) })
		)
	);
	return sessions.length;
};
