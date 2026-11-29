/** «11.11.2024 09:00:00» (московское время, UTC+3) -> ISO-строка в UTC. */
export const toMoscowIso = (value: string | undefined): string | undefined => {
	const match = value?.match(
		/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}:\d{2}:\d{2})$/
	);
	if (!match) return undefined;
	const [, day, month, year, time] = match;
	const date = new Date(`${year}-${month}-${day}T${time}+03:00`);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};
