#!/usr/bin/env bash
# Проверка поднятого docker compose без обращения к порталу.
# Использование: tools/smoke.sh [имя проекта compose]
set -euo pipefail

project=${1:-base_hack}
api="http://127.0.0.1:${API_PORT:-3001}"
web="http://127.0.0.1:${WEB_PORT:-5173}"
compose() { docker compose -p "$project" "$@"; }
get() { curl --noproxy '*' -fsS "$@"; }

for _ in $(seq 1 60); do
	get "$api/" >/dev/null 2>&1 && break
	sleep 1
done

test "$(get "$api/")" = "Hello World!"
get "$web/" | grep -q "Проверка котировочных сессий"

# Посторонний адрес отклоняется до запуска браузера.
status=$(curl --noproxy '*' -s -o /dev/null -w '%{http_code}' \
	-F 'url=http://127.0.0.1/' "$api/quotation-sessions/check_title")
test "$status" = "400"

# API видит заглушку сервиса проверок.
test "$(get "$api/external-api")" = "[]"

# Chromium в контейнере запускается и отрисовывает страницу.
compose exec -T api node -e '
const { launchBrowser } = require("./dist/parser/browser");
(async () => {
	const browser = await launchBrowser();
	const page = await browser.newPage();
	await page.setContent("<p>ok</p>");
	const text = await page.$eval("p", p => p.textContent);
	await browser.close();
	if (text !== "ok") process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
'
echo "smoke: ok"
