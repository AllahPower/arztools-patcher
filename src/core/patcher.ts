export type PatchId = 'debugMode' | 'developerMode' | 'casamode' | 'rakhmetMode' | 'updateRedirect';

export type PatchOptions = Record<PatchId, boolean>;

export interface PatchResult {
  source: string;
  applied: PatchId[];
  skipped: PatchId[];
  warnings: string[];
}

export const PATCH_LABELS: Record<PatchId, string> = {
  debugMode: 'Debug mode',
  developerMode: 'Developer mode',
  casamode: 'Offline Mode',
  rakhmetMode: 'Admin Redirector',
  updateRedirect: 'Update Redirect',
};

export const PATCH_DESCRIPTIONS: Record<PatchId, string> = {
  rakhmetMode:
    'Собирает список администраторов из сообщений чата и сохраняет его в глобальную переменную AdminRedirector для ваших других скриптов. В чат и консоль ничего лишнего не выводит.',
  casamode:
    'Позволяет запускать и использовать скрипт, когда облачный сервер arztools недоступен или зависла авторизация. Повторяет неудачные запросы и добавляет команды /casamode и /offlinemode для ручного переключения.',
  updateRedirect:
    'Заменяет действие кнопки «Установить обновление» в игре: вместо скачивания оригинала откроет эту страницу и сразу загрузит пропатченную версию.',
  debugMode:
    'Включает отладочный режим (DEBUG_MODE): в чат и консоль MoonLoader выводятся служебные сообщения [Debug], а в меню появляются дополнительные данные.',
  developerMode:
    'Открывает функции разработчика: консольные команды arzt.offline, arzt.editstyle (редактор стиля ImGui) и arzt.updatedelay, а также сброс задержки обновления по клику на логотип.',
};

export type SourceRegion = 'arizonaPc' | 'rodinaPc' | 'arizonaMobile' | 'unknown';

export function detectSourceRegion(source: string): SourceRegion {
  if (source.includes('arizona_mobile')) return 'arizonaMobile';
  if (source.includes('rodina_pc')) return 'rodinaPc';
  if (source.includes('arizona_pc')) return 'arizonaPc';
  return 'unknown';
}

export function parseScriptVersion(source: string): string | null {
  const version = source.match(/script_version\(\(?"([^"]+)"/);
  if (version) return version[1].replace(/%s/g, '').trim();
  const number = source.match(/script_version_number\((\d+)\)/);
  return number ? `build ${number[1]}` : null;
}

export const DEFAULT_PATCH_OPTIONS: PatchOptions = {
  debugMode: true,
  developerMode: true,
  casamode: true,
  rakhmetMode: false,
  updateRedirect: true,
};

const PATCHER_URL = 'https://allahpower.github.io/arztools-patcher/';

interface CasaConfig {
  state: string;
  site: string;
  authWin: string;
  now: string;
  authTimer: string;
  authorized: string;
  checkToken: string;
  keyBody: string;
  tokenEmpty: string;
  cdef?: string;
}

function buildCasaBlock(config: CasaConfig): string {
  const cdef = config.cdef ? `${config.cdef}\n` : '';
  return `-- CASA_MODE_BEGIN: local-only fallback; cloud access still requires real authorization.
${cdef}${config.state}.casa = {active = false, failures = 0, server_forced = false, revision = 0}

function ${config.state}.casa.now()
	return ${config.now}
end

function ${config.state}.casa.key()
${config.keyBody}
end

function ${config.state}.casa.current(request)
	return ${config.state}.casa.request == request and not ${config.state}.casa.server_forced
		and request.key == ${config.state}.casa.key()
end

function ${config.state}.casa.begin(background)
	local casa = ${config.state}.casa
	if casa.server_forced or (${config.state}.offline.state and not casa.active) then return end
	local key = casa.key()
	if casa.request and casa.request.key == key then return end
	if casa.identity ~= key then casa.failures = 0 end
	casa.identity = key
	local request = {key = key}
	casa.request = request
	if not background then net.auth.status = net.auth_state.busy end
	return request
end

function ${config.state}.casa.fail(reason, retryable, retryAfter)
	local casa = ${config.state}.casa
	local entering = not casa.active
	reason = tostring(reason or "Ошибка соединения"):gsub("{%x+}", ""):gsub("[%c]", " "):sub(1, 160)
	casa.request = nil
	casa.revision = casa.revision + 1
	casa.active, casa.identity = true, casa.key()
	casa.failures = casa.failures + 1
	local delay = math.max(math.min(300, 15 * 2 ^ math.min(casa.failures - 1, 5)),
		math.min(900, math.max(0, tonumber(retryAfter) or 0)))
	casa.retry_at = retryable and (casa.now() + delay) or nil
	${config.state}.offline.state, ${config.state}.offline.info = true, reason
	${config.site} = false
	check.auth_successfull, check.backup_create = nil, nil
	net.auth.error, ${config.authWin} = reason, false
	net.auth.auth_timer, net.auth.status = ${config.authTimer}, net.auth_state.success
	if entering then
		sampAddChatMessage("[ Offline Mode ] {EEEEEE}Локальный режим готов. Облачные функции недоступны. /amenu", 13387077)
		sampAddChatMessage("[ Offline Mode ] {FFDD90}" .. reason .. " {EEEEEE}| /offlinemode status | /offlinemode auth", 13387077)
	end
end

function ${config.state}.casa.authorized()
	local casa = ${config.state}.casa
	local recovered = casa.active
	casa.revision = casa.revision + 1
	casa.active, casa.server_forced, casa.request, casa.retry_at = false, false, nil, nil
	casa.failures = 0
	${config.state}.offline.state, ${config.state}.offline.info = false, "Нет информации"
	net.auth.error = nil
	net.auth.auth_timer, net.auth.status = ${config.authTimer}, net.auth_state.success
	if recovered then
		sampAddChatMessage("[ Offline Mode ] {90FF90}Авторизация подтверждена. Соединение восстановлено, включён онлайн-режим.", 13387077)
	end
end

function ${config.state}.casa.process()
	local casa = ${config.state}.casa
	if not casa.active or casa.server_forced or not ${config.authorized} then return end
	if ${config.authWin} and net.auth.status == net.auth_state.input then return end
	local key = casa.key()
	if casa.identity ~= key then
		casa.request, casa.identity, casa.failures, casa.retry_at = nil, key, 0, casa.now()
	end
	if casa.request or not casa.retry_at or casa.now() < casa.retry_at then return end
	if ${config.tokenEmpty} then casa.retry_at = nil; return end
	casa.retry_at = nil
	${config.checkToken}
end

function ${config.state}.casa.command(args)
	local casa = ${config.state}.casa
	args = args:match("^%s*(.-)%s*$"):lower()
	if args == "auth" then
		if casa.server_forced then return chatInfo("Offline Mode: сервис отключён на технические работы") end
		casa.request, casa.retry_at = nil, nil
		net.auth.status, ${config.authWin} = net.auth_state.input, true
	elseif args == "retry" and casa.active and not casa.server_forced then
		if casa.request then return chatInfo("Offline Mode: запрос уже выполняется") end
		casa.failures, casa.retry_at = 0, casa.now()
		net.auth.status, ${config.authWin} = net.auth_state.success, false
		casa.process()
	else
		local retry = casa.retry_at and math.max(0, math.ceil(casa.retry_at - casa.now()))
		chatInfo("Offline Mode: %s; запрос=%s; повтор=%s; причина=%s",
			${config.state}.offline.state and "offline" or (net.auth.status == net.auth_state.success and "online" or "awaiting_auth"), tostring(casa.request ~= nil),
			retry and (retry .. " сек.") or "вручную", casa.active and ${config.state}.offline.info or "-")
	end
end
-- CASA_MODE_END`;
}

const CASA_BLOCK_ARIZONA = buildCasaBlock({
  state: 'var_0_25',
  site: 'var_0_88.site.connected',
  authWin: 'net.auth.win.v',
  now: 'tonumber(var_0_20.GetTickCount64()) / 1000',
  authTimer: 'os.clock()',
  authorized: 'isPlayerAuthorized()',
  checkToken: 'net.auth.check_token(true)',
  keyBody:
    '\tlocal ip, port = sampGetCurrentServerAddress()\n' +
    '\treturn table.concat({tostring(net.domain.auth), tostring(sampGetLocalPlayerName()),\n' +
    '\t\ttostring(ip), tostring(port), tostring(var_0_24:decode(net.auth.token.v))}, "|")',
  tokenEmpty: 'var_0_24:decode(net.auth.token.v):isSpace()',
  cdef: 'var_0_5.cdef[[uint64_t __stdcall GetTickCount64(void);]]',
});

const CASA_BLOCK_RODINA = buildCasaBlock({
  state: 'var_0_24',
  site: 'admins.site.connected',
  authWin: 'net.auth.win.v',
  now: 'os.clock()',
  authTimer: 'os.clock()',
  authorized: 'isPlayerAuthorised()',
  checkToken: 'net.auth.check_token(true)',
  keyBody:
    '\tlocal ip, port = sampGetCurrentServerAddress()\n' +
    '\treturn table.concat({tostring(net.domain.auth), tostring(getMyNick()),\n' +
    '\t\ttostring(ip), tostring(port), tostring(var_0_23:decode(net.auth.token.v))}, "|")',
  tokenEmpty: 'var_0_23:decode(net.auth.token.v):isSpace()',
});

const CASA_BLOCK_MOBILE = buildCasaBlock({
  state: 'var_0_77',
  site: 'var_0_114.site.connected',
  authWin: 'net.auth.win[0]',
  now: 'var_0_3.GetTime()',
  authTimer: 'var_0_3.GetTime()',
  authorized: 'sampIsLocalPlayerSpawned()',
  checkToken: 'net.auth.check_token(true)',
  keyBody:
    '\treturn table.concat({tostring(net.domain.auth), tostring(SELF_NICK),\n' +
    '\t\ttostring(getApiServerAddress()), tostring(var_0_13:decode(var_0_38(net.auth.token)))}, "|")',
  tokenEmpty: 'var_0_13:decode(var_0_38(net.auth.token)):isSpace()',
});

interface Replacement {
  label: string;
  anchor: string;
  replacement: string;
}

function replaceOnce(text: string, anchor: string, replacement: string): { text: string; ok: boolean } {
  const count = text.split(anchor).length - 1;
  if (count !== 1) return { text, ok: false };
  return { text: text.replace(anchor, replacement), ok: true };
}

function applyDebugMode(text: string, region: SourceRegion): { text: string; status: 'applied' | 'skipped' | 'failed' } {
  if (region === 'rodinaPc') {
    if (text.includes('var_0_24.debug = BETA')) {
      return { text: text.replace('var_0_24.debug = BETA', 'var_0_24.debug = true\nDEBUG_MODE = true'), status: 'applied' };
    }
    if (text.includes('var_0_24.debug = true\nDEBUG_MODE = true')) return { text, status: 'skipped' };
    return { text, status: 'failed' };
  }
  if (region === 'arizonaMobile') {
    if (text.includes('var_0_77.debug = BETA')) {
      return { text: text.replace('var_0_77.debug = BETA', 'var_0_77.debug = true'), status: 'applied' };
    }
    if (text.includes('var_0_77.debug = true')) return { text, status: 'skipped' };
    return { text, status: 'failed' };
  }
  if (text.includes('DEBUG_MODE = IS_BETA == true')) {
    return { text: text.replace('DEBUG_MODE = IS_BETA == true', 'DEBUG_MODE = true'), status: 'applied' };
  }
  if (text.includes('DEBUG_MODE = true')) return { text, status: 'skipped' };
  return { text, status: 'failed' };
}

function applyDeveloperMode(text: string): { text: string; status: 'applied' | 'skipped' | 'failed' } {
  const block = /setmetatable\(is_developer, \{\n\t__call = function\([^)]*\)\n\t\treturn [^\n]+\n\tend\n\}\)/;
  const match = text.match(block);
  if (!match) return { text, status: 'failed' };
  const replacement = match[0].replace(/\n\t\treturn [^\n]+\n/, '\n\t\treturn true\n');
  if (replacement === match[0]) return { text, status: 'skipped' };
  return { text: text.replace(match[0], replacement), status: 'applied' };
}

function applyCasaMode(
  text: string,
  region: SourceRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (text.includes('-- CASA_MODE_BEGIN')) return { text, status: 'skipped', warnings: [] };

  const replacements =
    region === 'rodinaPc' ? RODINA_CASA_REPLACEMENTS : region === 'arizonaMobile' ? MOBILE_CASA_REPLACEMENTS : ARIZONA_CASA_REPLACEMENTS;

  let next = text;
  const warnings: string[] = [];
  for (const item of replacements) {
    const result = replaceOnce(next, item.anchor, item.replacement);
    if (!result.ok) {
      warnings.push(`CasaMode: anchor not found (${item.label})`);
      return { text, status: 'failed', warnings };
    }
    next = result.text;
  }
  return { text: next, status: 'applied', warnings };
}

const ARIZONA_CASA_REPLACEMENTS: Replacement[] = [
  {
    label: 'casa block',
    anchor: '\t\treturn false\n\tend\n}\nnet.aa = {\n',
    replacement: `\t\treturn false\n\tend\n}\n${CASA_BLOCK_ARIZONA}\nnet.aa = {\n`,
  },
  {
    label: 'check_token header',
    anchor:
      'check_token = function()\n\t\tif var_0_25.offline.state then\n\t\t\treturn nil\n\t\tend\n\n\t\tlocal var_290_0 = "AUTH"',
    replacement:
      'check_token = function(background)\n\t\tlocal casaRequest = var_0_25.casa.begin(background)\n\t\tif not casaRequest then return end\n\n\t\tlocal var_290_0 = "AUTH"',
  },
  {
    label: 'check_token request',
    anchor:
      '\t\tlocal var_290_3 = {\n\t\t\tdata = var_290_2,\n\t\t\theaders = {\n\t\t\t\t["user-agent"] = net.user_agent.tools\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n\t\tnet.auth.status = net.auth_state.busy\n',
    replacement:
      '\t\tlocal var_290_3 = {\n\t\t\tdata = var_290_2,\n\t\t\ttimeout = 10,\n\t\t\theaders = {\n\t\t\t\t["user-agent"] = net.user_agent.tools\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n',
  },
  {
    label: 'check_token callback',
    anchor:
      '\t\tasyncHttpRequest("POST", var_290_1, var_290_3, function(arg_291_0)\n\t\t\tif var_0_25.offline.state then\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\tasyncHttpRequest("POST", var_290_1, var_290_3, function(arg_291_0)\n\t\t\tif not var_0_25.casa.current(casaRequest) then return end\n',
  },
  {
    label: 'check_token http error',
    anchor:
      '\t\t\t\tvar_0_25.netlog(2, var_290_0, "Запрос не выполнен!", arg_291_0.status_code)\n\n\t\t\t\treturn nil\n',
    replacement:
      '\t\t\t\tvar_0_25.netlog(2, var_290_0, "Запрос не выполнен!", arg_291_0.status_code)\n\t\t\t\tlocal code = tonumber(arg_291_0.status_code) or 0\n\t\t\t\tvar_0_25.casa.fail("Ошибка авторизации HTTP " .. code,\n\t\t\t\t\tcode == 0 or code == 408 or code == 429 or (code >= 500 and code <= 599),\n\t\t\t\t\targ_291_0.headers and arg_291_0.headers["retry-after"])\n\n\t\t\t\treturn nil\n',
  },
  {
    label: 'check_token server id',
    anchor:
      '\t\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Номер сервера не получен!", arg_291_0.text)\n\n\t\t\t\t\t\treturn nil\n',
    replacement:
      '\t\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Номер сервера не получен!", arg_291_0.text)\n\t\t\t\t\t\tvar_0_25.casa.fail("Не удалось определить номер сервера", true)\n\n\t\t\t\t\t\treturn nil\n',
  },
  {
    label: 'check_token success',
    anchor: '\t\t\t\t\tcheck.auth_successfull = true\n',
    replacement: '\t\t\t\t\tvar_0_25.casa.authorized()\n\t\t\t\t\tcheck.auth_successfull = true\n',
  },
  {
    label: 'check_token invalid',
    anchor:
      '\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Ключ авторизации невалиден!", arg_291_0.text)\n\t\t\t\tend\n',
    replacement:
      '\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Ключ авторизации невалиден!", arg_291_0.text)\n\t\t\t\t\tvar_0_25.casa.fail(var_291_0.message or "Авторизация отклонена", false)\n\t\t\t\tend\n',
  },
  {
    label: 'check_token not json',
    anchor:
      '\t\t\t\tvar_0_25.netlog(2, var_290_0, "Невалидный ответ от сервера! (NOT JSON)", arg_291_0.text)\n\t\t\tend\n',
    replacement:
      '\t\t\t\tvar_0_25.netlog(2, var_290_0, "Невалидный ответ от сервера! (NOT JSON)", arg_291_0.text)\n\t\t\t\tvar_0_25.casa.fail("Неверный ответ сервиса авторизации", true)\n\t\t\tend\n',
  },
  {
    label: 'check_token error callback',
    anchor:
      '\t\tend, function(arg_292_0)\n\t\t\tif var_0_25.offline.state then\n\t\t\t\treturn nil\n\t\t\tend\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win.v = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_25.netlog(2, var_290_0, "Ошибка выполнения запроса!", arg_292_0)\n\t\tend)\n',
    replacement:
      '\t\tend, function(arg_292_0)\n\t\t\tif not var_0_25.casa.current(casaRequest) then return end\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win.v = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_25.netlog(2, var_290_0, "Ошибка выполнения запроса!", arg_292_0)\n\t\t\tvar_0_25.casa.fail("Сервис авторизации недоступен", true)\n\t\tend)\n',
  },
  {
    label: 'updateinfo start',
    anchor:
      '\t\tnet.updateinfo.last_send = os.clock()\n\n\t\tasyncHttpRequest("POST", var_388_1, var_388_3, function(arg_389_0)\n\t\t\targ_389_0.text = var_0_24:decode(tostring(arg_389_0.text))\n\n\t\t\tif arg_389_0.status_code ~= 200 then\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_389_0.status_code, arg_389_0.text))\n\n\t\t\t\treturn\n\t\t\tend\n',
    replacement:
      '\t\tnet.updateinfo.last_send = os.clock()\n\n\t\tlocal casa_key, casa_revision = var_0_25.casa.key(), var_0_25.casa.revision\n\t\tlocal function casa_current()\n\t\t\treturn not var_0_25.offline.state and casa_revision == var_0_25.casa.revision\n\t\t\t\tand casa_key == var_0_25.casa.key()\n\t\tend\n\t\tasyncHttpRequest("POST", var_388_1, var_388_3, function(arg_389_0)\n\t\t\tif not casa_current() then return end\n\t\t\targ_389_0.text = var_0_24:decode(tostring(arg_389_0.text))\n\n\t\t\tif arg_389_0.status_code ~= 200 then\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_389_0.status_code, arg_389_0.text))\n\t\t\t\tlocal http_code = tonumber(arg_389_0.status_code) or 0\n\t\t\t\tvar_0_25.casa.fail("Update session HTTP " .. http_code,\n\t\t\t\t\thttp_code == 0 or http_code == 408 or http_code == 429 or (http_code >= 500 and http_code <= 599),\n\t\t\t\t\targ_389_0.headers and arg_389_0.headers["retry-after"])\n\n\t\t\t\treturn\n\t\t\tend\n',
  },
  {
    label: 'updateinfo rejected',
    anchor:
      '\t\t\t\telseif var_389_0.status == false then\n\t\t\t\t\tvar_0_25.netlog(2, var_388_0, "Запрос не выполнен!", arg_389_0.text)\n\t\t\t\telse\n',
    replacement:
      '\t\t\t\telseif var_389_0.status == false then\n\t\t\t\t\tvar_0_25.casa.fail("Update session rejected", false)\n\t\t\t\t\tvar_0_25.netlog(2, var_388_0, "Запрос не выполнен!", arg_389_0.text)\n\t\t\t\telse\n',
  },
  {
    label: 'updateinfo end',
    anchor:
      '\t\t\telse\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Невалидный ответ от сервера! (NOT JSON)", arg_389_0.text)\n\t\t\tend\n\t\tend, function(arg_390_0)\n\t\t\tvar_0_25.netlog(2, var_388_0, "Ошибка выполнения запроса!", arg_390_0)\n\t\tend)\n',
    replacement:
      '\t\t\telse\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Невалидный ответ от сервера! (NOT JSON)", arg_389_0.text)\n\t\t\t\tvar_0_25.casa.fail("Invalid update session response", true)\n\t\t\tend\n\t\tend, function(arg_390_0)\n\t\t\tif not casa_current() then return end\n\t\t\tvar_0_25.casa.fail("Update session connection lost", true)\n\t\t\tvar_0_25.netlog(2, var_388_0, "Ошибка выполнения запроса!", arg_390_0)\n\t\tend)\n',
  },
  {
    label: 'main loop',
    anchor: '\t\t\tnet.updateinfo.send()\n\n\t\t\tif os.time() - var_0_25.promo.timer >= 0',
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\tvar_0_25.casa.process()\n\n\t\t\tif os.time() - var_0_25.promo.timer >= 0',
  },
  {
    label: 'checkOffline',
    anchor:
      '\t\tif type(var_637_0) == "table" and type(var_637_0.arizona_pc) == "table" then\n\t\t\tvar_0_25.offline.state = var_637_0.arizona_pc.status == true\n\t\t\tvar_0_25.offline.info = tostring(var_637_0.arizona_pc.info)\n\n\t\t\tif var_0_25.offline.state then\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}С возвращением! Всё готово к работе.", 13387077)\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}Открыть главное меню: /amenu", 13387077)\n\t\t\t\tchatInfo("Скрипт запущен в ограниченном режиме, некоторые его функции сейчас недоступны")\n\t\t\t\tchatInfo("Комментарий от разработчика: {COL}%s", var_0_25.offline.info)\n\t\t\t\tprint("{AAAAAA}Скрипт запущен в ограниченном режиме.")\n\t\t\t\tprint(("{AAAAAA}Версия: {EEEEEE}%s (%d)"):format(scr.version, scr.version_num))\n\n\t\t\t\tvar_0_88.site.connected = false\n\t\t\t\tnet.auth.auth_timer = os.clock()\n\t\t\t\tnet.auth.status = net.auth_state.success\n\t\t\tend\n\n\t\t\tvar_0_25.netlog(1, var_636_0, "Информация успешно получена!", arg_637_0.text)\n',
    replacement:
      '\t\tif type(var_637_0) == "table" and type(var_637_0.arizona_pc) == "table" then\n\t\t\tif var_637_0.arizona_pc.status == true then\n\t\t\t\tvar_0_25.casa.server_forced = true\n\t\t\t\tvar_0_25.casa.fail(var_637_0.arizona_pc.info or "Server maintenance", false)\n\t\t\tend\n\n\t\t\tvar_0_25.netlog(1, var_636_0, "Информация успешно получена!", arg_637_0.text)\n',
  },
  {
    label: 'casamode command',
    anchor: '\tsampRegisterChatCommand("toolsoff", unload_tools, true)\n',
    replacement:
      '\tsampRegisterChatCommand("casamode", var_0_25.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", var_0_25.casa.command, true)\n\tsampRegisterChatCommand("toolsoff", unload_tools, true)\n',
  },
];

const RODINA_CASA_REPLACEMENTS: Replacement[] = [
  {
    label: 'casa block',
    anchor: '\nnet.auth = {\n\ttoken_hide = true,',
    replacement: `\n${CASA_BLOCK_RODINA}\nnet.auth = {\n\ttoken_hide = true,`,
  },
  {
    label: 'check_token header',
    anchor:
      '\tcheck_token = function()\n\t\tif var_0_24.offline.state then\n\t\t\treturn nil\n\t\tend\n\n\t\tlocal var_230_0 = "AUTH"',
    replacement:
      '\tcheck_token = function(background)\n\t\tlocal casaRequest = var_0_24.casa.begin(background)\n\t\tif not casaRequest then return end\n\n\t\tlocal var_230_0 = "AUTH"',
  },
  {
    label: 'check_token request',
    anchor:
      '\t\tlocal var_230_3 = {\n\t\t\tdata = var_230_2,\n\t\t\theaders = {\n\t\t\t\t["user-agent"] = net.user_agent.tools\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n\t\tnet.auth.status = net.auth_state.busy\n',
    replacement:
      '\t\tlocal var_230_3 = {\n\t\t\tdata = var_230_2,\n\t\t\ttimeout = 10,\n\t\t\theaders = {\n\t\t\t\t["user-agent"] = net.user_agent.tools\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n',
  },
  {
    label: 'check_token callback',
    anchor:
      '\t\tasyncHttpRequest("POST", var_230_1, var_230_3, function(arg_231_0)\n\t\t\tif var_0_24.offline.state then\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\tasyncHttpRequest("POST", var_230_1, var_230_3, function(arg_231_0)\n\t\t\tif not var_0_24.casa.current(casaRequest) then return end\n',
  },
  {
    label: 'check_token http error',
    anchor:
      '\t\t\tif arg_231_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_231_0.status_code)\n\n\t\t\t\tvar_0_24.netlog(2, var_230_0, "Запрос не выполнен!", arg_231_0.status_code)\n\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\t\tif arg_231_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_231_0.status_code)\n\n\t\t\t\tvar_0_24.netlog(2, var_230_0, "Запрос не выполнен!", arg_231_0.status_code)\n\t\t\t\tlocal code = tonumber(arg_231_0.status_code) or 0\n\t\t\t\tvar_0_24.casa.fail("Ошибка авторизации HTTP " .. code,\n\t\t\t\t\tcode == 0 or code == 408 or code == 429 or (code >= 500 and code <= 599),\n\t\t\t\t\targ_231_0.headers and arg_231_0.headers["retry-after"])\n\n\t\t\t\treturn nil\n\t\t\tend\n',
  },
  {
    label: 'check_token server id',
    anchor:
      '\t\t\t\t\tif net.server_id < 0 then\n\t\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\t\tnet.auth.error = "Не удалось определить номер сервера!"\n\n\t\t\t\t\t\tvar_0_24.netlog(2, var_230_0, "Номер сервера не получен!", arg_231_0.text)\n\n\t\t\t\t\t\treturn nil\n\t\t\t\t\tend\n',
    replacement:
      '\t\t\t\t\tif net.server_id < 0 then\n\t\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\t\tnet.auth.error = "Не удалось определить номер сервера!"\n\n\t\t\t\t\t\tvar_0_24.netlog(2, var_230_0, "Номер сервера не получен!", arg_231_0.text)\n\t\t\t\t\t\tvar_0_24.casa.fail("Не удалось определить номер сервера", true)\n\n\t\t\t\t\t\treturn nil\n\t\t\t\t\tend\n',
  },
  {
    label: 'check_token success',
    anchor: '\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_24.netlog(1, var_230_0, "Ключ авторизации валиден!", arg_231_0.text)\n',
    replacement:
      '\t\t\t\t\tvar_0_24.casa.authorized()\n\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_24.netlog(1, var_230_0, "Ключ авторизации валиден!", arg_231_0.text)\n',
  },
  {
    label: 'check_token invalid',
    anchor:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\tnet.auth.error = var_231_0.message\n\n\t\t\t\t\tvar_0_24.netlog(2, var_230_0, "Ключ авторизации невалиден!", arg_231_0.text)\n\t\t\t\tend\n',
    replacement:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\tnet.auth.error = var_231_0.message\n\n\t\t\t\t\tvar_0_24.netlog(2, var_230_0, "Ключ авторизации невалиден!", arg_231_0.text)\n\t\t\t\t\tvar_0_24.casa.fail(var_231_0.message or "Авторизация отклонена", false)\n\t\t\t\tend\n',
  },
  {
    label: 'check_token not json',
    anchor:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_24.netlog(2, var_230_0, "Невалидный ответ от сервера! (NOT JSON)", arg_231_0.text)\n\t\t\tend\n',
    replacement:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_24.netlog(2, var_230_0, "Невалидный ответ от сервера! (NOT JSON)", arg_231_0.text)\n\t\t\t\tvar_0_24.casa.fail("Неверный ответ сервиса авторизации", true)\n\t\t\tend\n',
  },
  {
    label: 'check_token error callback',
    anchor:
      '\t\tend, function(arg_232_0)\n\t\t\tif var_0_24.offline.state then\n\t\t\t\treturn nil\n\t\t\tend\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win.v = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_24.netlog(2, var_230_0, "Ошибка выполнения запроса!", arg_232_0)\n\t\tend)\n',
    replacement:
      '\t\tend, function(arg_232_0)\n\t\t\tif not var_0_24.casa.current(casaRequest) then return end\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win.v = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_24.netlog(2, var_230_0, "Ошибка выполнения запроса!", arg_232_0)\n\t\t\tvar_0_24.casa.fail("Сервис авторизации недоступен", true)\n\t\tend)\n',
  },
  {
    label: 'updateinfo start',
    anchor:
      '\t\tnet.updateinfo.last_send = os.clock()\n\n\t\tasyncHttpRequest("POST", var_291_1, var_291_3, function(arg_292_0)\n\t\t\targ_292_0.text = var_0_23:decode(tostring(arg_292_0.text))\n\n\t\t\tif arg_292_0.status_code ~= 200 then\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_292_0.status_code, arg_292_0.text))\n\n\t\t\t\treturn\n\t\t\tend\n',
    replacement:
      '\t\tnet.updateinfo.last_send = os.clock()\n\n\t\tlocal casa_key, casa_revision = var_0_24.casa.key(), var_0_24.casa.revision\n\t\tlocal function casa_current()\n\t\t\treturn not var_0_24.offline.state and casa_revision == var_0_24.casa.revision\n\t\t\t\tand casa_key == var_0_24.casa.key()\n\t\tend\n\t\tasyncHttpRequest("POST", var_291_1, var_291_3, function(arg_292_0)\n\t\t\tif not casa_current() then return end\n\t\t\targ_292_0.text = var_0_23:decode(tostring(arg_292_0.text))\n\n\t\t\tif arg_292_0.status_code ~= 200 then\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_292_0.status_code, arg_292_0.text))\n\t\t\t\tlocal http_code = tonumber(arg_292_0.status_code) or 0\n\t\t\t\tvar_0_24.casa.fail("Update session HTTP " .. http_code,\n\t\t\t\t\thttp_code == 0 or http_code == 408 or http_code == 429 or (http_code >= 500 and http_code <= 599),\n\t\t\t\t\targ_292_0.headers and arg_292_0.headers["retry-after"])\n\n\t\t\t\treturn\n\t\t\tend\n',
  },
  {
    label: 'updateinfo rejected',
    anchor:
      '\t\t\t\telseif var_292_0.status == false then\n\t\t\t\t\tvar_0_24.netlog(2, var_291_0, "Запрос не выполнен!", arg_292_0.text)\n\t\t\t\telse\n',
    replacement:
      '\t\t\t\telseif var_292_0.status == false then\n\t\t\t\t\tvar_0_24.casa.fail("Update session rejected", false)\n\t\t\t\t\tvar_0_24.netlog(2, var_291_0, "Запрос не выполнен!", arg_292_0.text)\n\t\t\t\telse\n',
  },
  {
    label: 'updateinfo end',
    anchor:
      '\t\t\telse\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Невалидный ответ от сервера! (NOT JSON)", arg_292_0.text)\n\t\t\tend\n\t\tend, function(arg_293_0)\n\t\t\tvar_0_24.netlog(2, var_291_0, "Ошибка выполнения запроса!", arg_293_0)\n\t\tend)\n',
    replacement:
      '\t\t\telse\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Невалидный ответ от сервера! (NOT JSON)", arg_292_0.text)\n\t\t\t\tvar_0_24.casa.fail("Invalid update session response", true)\n\t\t\tend\n\t\tend, function(arg_293_0)\n\t\t\tif not casa_current() then return end\n\t\t\tvar_0_24.casa.fail("Update session connection lost", true)\n\t\t\tvar_0_24.netlog(2, var_291_0, "Ошибка выполнения запроса!", arg_293_0)\n\t\tend)\n',
  },
  {
    label: 'main loop',
    anchor: '\t\t\tnet.updateinfo.send()\n\t\t\tcon_log_render()\n',
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\tvar_0_24.casa.process()\n\t\t\tcon_log_render()\n',
  },
  {
    label: 'checkOffline',
    anchor:
      '\t\tif type(var_474_0) == "table" and type(var_474_0.rodina_pc) == "table" then\n\t\t\tvar_0_24.offline.state = var_474_0.rodina_pc.status == true\n\t\t\tvar_0_24.offline.info = tostring(var_474_0.rodina_pc.info)\n\n\t\t\tif var_0_24.offline.state then\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}С возвращением! Всё готово к работе.", 13387077)\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}Открыть главное меню: /amenu", 13387077)\n\t\t\t\tchatInfo("Скрипт запущен в ограниченном режиме, некоторые его функции сейчас недоступны")\n\t\t\t\tchatInfo("Комментарий от разработчика: {COL}%s", var_0_24.offline.info)\n\t\t\t\tprint("{AAAAAA}Скрипт запущен в ограниченном режиме.")\n\t\t\t\tprint(("{AAAAAA}Версия: {EEEEEE}%s (%d)"):format(scr.version, scr.version_num))\n\n\t\t\t\tadmins.site.connected = false\n\t\t\t\tnet.auth.auth_timer = os.clock()\n\t\t\t\tnet.auth.status = net.auth_state.success\n\t\t\tend\n\n\t\t\tvar_0_24.netlog(1, var_473_0, "Информация успешно получена!", arg_474_0.text)\n',
    replacement:
      '\t\tif type(var_474_0) == "table" and type(var_474_0.rodina_pc) == "table" then\n\t\t\tif var_474_0.rodina_pc.status == true then\n\t\t\t\tvar_0_24.casa.server_forced = true\n\t\t\t\tvar_0_24.casa.fail(var_474_0.rodina_pc.info or "Server maintenance", false)\n\t\t\tend\n\n\t\t\tvar_0_24.netlog(1, var_473_0, "Информация успешно получена!", arg_474_0.text)\n',
  },
  {
    label: 'casamode command',
    anchor: '\tsampRegisterChatCommand("toolsoff", unload_tools, true)\n',
    replacement:
      '\tsampRegisterChatCommand("casamode", var_0_24.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", var_0_24.casa.command, true)\n\tsampRegisterChatCommand("toolsoff", unload_tools, true)\n',
  },
];

const MOBILE_CASA_REPLACEMENTS: Replacement[] = [
  {
    label: 'casa block',
    anchor: '\nnet.auth = {\n\ttoken_hide = true,',
    replacement: `\n${CASA_BLOCK_MOBILE}\nnet.auth = {\n\ttoken_hide = true,`,
  },
  {
    label: 'check_token header',
    anchor:
      '\tcheck_token = function()\n\t\tif var_0_77.offline.state then\n\t\t\treturn nil\n\t\tend\n\n\t\tvar_0_77.auth_generation = (var_0_77.auth_generation or 0) + 1',
    replacement:
      '\tcheck_token = function(background)\n\t\tlocal casaRequest = var_0_77.casa.begin(background)\n\t\tif not casaRequest then return end\n\n\t\tvar_0_77.auth_generation = (var_0_77.auth_generation or 0) + 1',
  },
  {
    label: 'check_token request',
    anchor:
      '\t\tlocal var_195_4 = {\n\t\t\ttimeout = 60,\n\t\t\tdata = var_195_3,\n\t\t\theaders = {\n\t\t\t\t["content-type"] = "application/x-www-form-urlencoded",\n\t\t\t\t["user-agent"] = net.user_agent\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n\t\tnet.auth.status = net.auth_state.busy\n',
    replacement:
      '\t\tlocal var_195_4 = {\n\t\t\ttimeout = 10,\n\t\t\tdata = var_195_3,\n\t\t\theaders = {\n\t\t\t\t["content-type"] = "application/x-www-form-urlencoded",\n\t\t\t\t["user-agent"] = net.user_agent\n\t\t\t}\n\t\t}\n\n\t\tnet.auth.error = nil\n',
  },
  {
    label: 'check_token callback',
    anchor:
      '\t\thttpRequest("POST", var_195_2, var_195_4, function(arg_196_0)\n\t\t\tif var_0_77.offline.state or var_195_0 ~= var_0_77.auth_generation then\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\thttpRequest("POST", var_195_2, var_195_4, function(arg_196_0)\n\t\t\tif not var_0_77.casa.current(casaRequest) then return end\n',
  },
  {
    label: 'check_token http error',
    anchor:
      '\t\t\tif arg_196_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win[0] = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_196_0.status_code)\n\n\t\t\t\tvar_0_77.netlog(2, var_195_1, "Запрос не выполнен!", arg_196_0.status_code)\n\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\t\tif arg_196_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win[0] = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_196_0.status_code)\n\n\t\t\t\tvar_0_77.netlog(2, var_195_1, "Запрос не выполнен!", arg_196_0.status_code)\n\t\t\t\tlocal code = tonumber(arg_196_0.status_code) or 0\n\t\t\t\tvar_0_77.casa.fail("Ошибка авторизации HTTP " .. code,\n\t\t\t\t\tcode == 0 or code == 408 or code == 429 or (code >= 500 and code <= 599),\n\t\t\t\t\targ_196_0.headers and arg_196_0.headers["retry-after"])\n\n\t\t\t\treturn nil\n\t\t\tend\n',
  },
  {
    label: 'check_token server id',
    anchor:
      '\t\t\t\t\tif net.server_id < 0 then\n\t\t\t\t\t\tnet.auth.win[0] = true\n\t\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\t\tnet.auth.error = "Не удалось определить номер сервера!"\n\n\t\t\t\t\t\tvar_0_77.netlog(2, var_195_1, "Номер сервера не получен!", arg_196_0.text)\n\n\t\t\t\t\t\treturn nil\n\t\t\t\t\tend\n',
    replacement:
      '\t\t\t\t\tif net.server_id < 0 then\n\t\t\t\t\t\tnet.auth.win[0] = true\n\t\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\t\tnet.auth.error = "Не удалось определить номер сервера!"\n\n\t\t\t\t\t\tvar_0_77.netlog(2, var_195_1, "Номер сервера не получен!", arg_196_0.text)\n\t\t\t\t\t\tvar_0_77.casa.fail("Не удалось определить номер сервера", true)\n\n\t\t\t\t\t\treturn nil\n\t\t\t\t\tend\n',
  },
  {
    label: 'check_token success',
    anchor: '\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_77.netlog(1, var_195_1, "Ключ авторизации валиден!", arg_196_0.text)\n',
    replacement:
      '\t\t\t\t\tvar_0_77.casa.authorized()\n\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_77.netlog(1, var_195_1, "Ключ авторизации валиден!", arg_196_0.text)\n',
  },
  {
    label: 'check_token invalid',
    anchor:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win[0] = true\n\t\t\t\t\tnet.auth.error = var_196_0.message\n\n\t\t\t\t\tvar_0_77.netlog(2, var_195_1, "Ключ авторизации невалиден!", arg_196_0.text)\n\t\t\t\tend\n',
    replacement:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win[0] = true\n\t\t\t\t\tnet.auth.error = var_196_0.message\n\n\t\t\t\t\tvar_0_77.netlog(2, var_195_1, "Ключ авторизации невалиден!", arg_196_0.text)\n\t\t\t\t\tvar_0_77.casa.fail(var_196_0.message or "Авторизация отклонена", false)\n\t\t\t\tend\n',
  },
  {
    label: 'check_token not json',
    anchor:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win[0] = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_77.netlog(2, var_195_1, "Невалидный ответ от сервера! (NOT JSON)", arg_196_0.text)\n\t\t\tend\n',
    replacement:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win[0] = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_77.netlog(2, var_195_1, "Невалидный ответ от сервера! (NOT JSON)", arg_196_0.text)\n\t\t\t\tvar_0_77.casa.fail("Неверный ответ сервиса авторизации", true)\n\t\t\tend\n',
  },
  {
    label: 'check_token error callback',
    anchor:
      '\t\tend, function(arg_197_0)\n\t\t\tif var_0_77.offline.state or var_195_0 ~= var_0_77.auth_generation then\n\t\t\t\treturn nil\n\t\t\tend\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win[0] = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_77.netlog(2, var_195_1, "Ошибка выполнения запроса!", arg_197_0)\n\t\tend)\n',
    replacement:
      '\t\tend, function(arg_197_0)\n\t\t\tif not var_0_77.casa.current(casaRequest) then return end\n\n\t\t\tnet.auth.status = net.auth_state.input\n\t\t\tnet.auth.win[0] = true\n\t\t\tnet.auth.error = "Ошибка выполнения запроса. Попробуйте ещё раз.."\n\n\t\t\tvar_0_77.netlog(2, var_195_1, "Ошибка выполнения запроса!", arg_197_0)\n\t\t\tvar_0_77.casa.fail("Сервис авторизации недоступен", true)\n\t\tend)\n',
  },
  {
    label: 'updateinfo start',
    anchor:
      '\t\tnet.updateinfo.last_send = var_0_3.GetTime()\n\n\t\tlocal var_223_4 = "updateinfo: ник=\\"%s\\" SELF_ID=%s адрес=%s lvl=%s server=%s админов=%d"\n\n\t\tarzLog("INFO", "UPDATEINFO", string.format(var_223_4, tostring(var_223_2.nick), tostring(SELF_ID), var_223_2.address, tostring(var_223_2.lvl), tostring(getServer()), var_0_114.online))\n\t\thttpRequest("POST", var_223_1, var_223_3, function(arg_224_0)\n\t\t\tif var_223_1 ~= net.domain.update then\n\t\t\t\treturn\n\t\t\tend\n\n\t\t\targ_224_0.text = var_0_13:decode(tostring(arg_224_0.text))\n\n\t\t\tif arg_224_0.status_code ~= 200 then\n\t\t\t\tarzLog("WARN", "UPDATEINFO", string.format("updateinfo: код=%s ответ=%s", tostring(arg_224_0.status_code), arg_224_0.text:sub(1, 400)))\n\t\t\t\tvar_0_77.netlog(2, var_223_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_224_0.status_code, arg_224_0.text))\n\n\t\t\t\treturn\n\t\t\tend\n',
    replacement:
      '\t\tnet.updateinfo.last_send = var_0_3.GetTime()\n\n\t\tlocal var_223_4 = "updateinfo: ник=\\"%s\\" SELF_ID=%s адрес=%s lvl=%s server=%s админов=%d"\n\n\t\tarzLog("INFO", "UPDATEINFO", string.format(var_223_4, tostring(var_223_2.nick), tostring(SELF_ID), var_223_2.address, tostring(var_223_2.lvl), tostring(getServer()), var_0_114.online))\n\t\tlocal casa_key, casa_revision = var_0_77.casa.key(), var_0_77.casa.revision\n\t\tlocal function casa_current()\n\t\t\treturn not var_0_77.offline.state and casa_revision == var_0_77.casa.revision\n\t\t\t\tand casa_key == var_0_77.casa.key()\n\t\tend\n\t\thttpRequest("POST", var_223_1, var_223_3, function(arg_224_0)\n\t\t\tif not casa_current() then return end\n\t\t\targ_224_0.text = var_0_13:decode(tostring(arg_224_0.text))\n\n\t\t\tif arg_224_0.status_code ~= 200 then\n\t\t\t\tarzLog("WARN", "UPDATEINFO", string.format("updateinfo: код=%s ответ=%s", tostring(arg_224_0.status_code), arg_224_0.text:sub(1, 400)))\n\t\t\t\tvar_0_77.netlog(2, var_223_0, "Запрос не выполнен!", string.format("Code: %s | Answer: %s", arg_224_0.status_code, arg_224_0.text))\n\t\t\t\tlocal http_code = tonumber(arg_224_0.status_code) or 0\n\t\t\t\tvar_0_77.casa.fail("Update session HTTP " .. http_code,\n\t\t\t\t\thttp_code == 0 or http_code == 408 or http_code == 429 or (http_code >= 500 and http_code <= 599),\n\t\t\t\t\targ_224_0.headers and arg_224_0.headers["retry-after"])\n\n\t\t\t\treturn\n\t\t\tend\n',
  },
  {
    label: 'updateinfo rejected',
    anchor:
      '\t\t\t\telseif var_224_0.status == false then\n\t\t\t\t\tarzLog("WARN", "UPDATEINFO", "updateinfo: status=false ответ=" .. arg_224_0.text:sub(1, 400))\n\t\t\t\t\tvar_0_77.netlog(2, var_223_0, "Запрос не выполнен!", arg_224_0.text)\n\t\t\t\telse\n',
    replacement:
      '\t\t\t\telseif var_224_0.status == false then\n\t\t\t\t\tvar_0_77.casa.fail("Update session rejected", false)\n\t\t\t\t\tarzLog("WARN", "UPDATEINFO", "updateinfo: status=false ответ=" .. arg_224_0.text:sub(1, 400))\n\t\t\t\t\tvar_0_77.netlog(2, var_223_0, "Запрос не выполнен!", arg_224_0.text)\n\t\t\t\telse\n',
  },
  {
    label: 'updateinfo end',
    anchor:
      '\t\t\telse\n\t\t\t\tvar_0_77.netlog(2, var_223_0, "Невалидный ответ от сервера! (NOT JSON)", arg_224_0.text)\n\t\t\tend\n\t\tend, function(arg_225_0)\n\t\t\tvar_0_77.netlog(2, var_223_0, "Ошибка выполнения запроса!", arg_225_0)\n\t\tend)\n',
    replacement:
      '\t\t\telse\n\t\t\t\tvar_0_77.netlog(2, var_223_0, "Невалидный ответ от сервера! (NOT JSON)", arg_224_0.text)\n\t\t\t\tvar_0_77.casa.fail("Invalid update session response", true)\n\t\t\tend\n\t\tend, function(arg_225_0)\n\t\t\tif not casa_current() then return end\n\t\t\tvar_0_77.casa.fail("Update session connection lost", true)\n\t\t\tvar_0_77.netlog(2, var_223_0, "Ошибка выполнения запроса!", arg_225_0)\n\t\tend)\n',
  },
  {
    label: 'main loop',
    anchor: '\t\t\tnet.updateinfo.send()\n\t\t\tdialogHandler()\n',
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\tvar_0_77.casa.process()\n\t\t\tdialogHandler()\n',
  },
  {
    label: 'checkOffline',
    anchor:
      '\t\tif type(var_1195_0) == "table" then\n\t\t\tvar_0_77.offline.state = var_1195_0.arizona_mobile.status == true\n\n\t\t\tif var_0_77.offline.state then\n\t\t\t\tvar_0_77.offline.info = tostring(var_1195_0.arizona_mobile.status_info)\n\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}С возвращением! Всё готово к работе.", 13387077)\n\t\t\t\tsampAddChatMessage("[ Arizona Tools ] {EEEEEE}Открыть главное меню: /amenu", 13387077)\n\t\t\t\tchatInfo("Скрипт запущен в ограниченном режиме, некоторые его функции недоступны.")\n\t\t\t\tchatInfo("Комментарий разработчика: {COL}%s", var_0_77.offline.info)\n\t\t\t\tprint("{AAAAAA}Скрипт запущен в ограниченном режиме.")\n\t\t\t\tprint(("{AAAAAA}Версия: {EEEEEE}%s (%d)"):format(var_0_45.version, var_0_45.version_num))\n\n\t\t\t\tvar_0_114.site.connected = false\n\t\t\t\tnet.auth.auth_timer = var_0_3.GetTime()\n\t\t\t\tnet.auth.status = net.auth_state.success\n\t\t\tend\n\n\t\t\tvar_0_77.netlog(1, var_1194_0, "Информация успешно получена!", arg_1195_0.text)\n',
    replacement:
      '\t\tif type(var_1195_0) == "table" and type(var_1195_0.arizona_mobile) == "table" then\n\t\t\tif var_1195_0.arizona_mobile.status == true then\n\t\t\t\tvar_0_77.casa.server_forced = true\n\t\t\t\tvar_0_77.casa.fail(var_1195_0.arizona_mobile.status_info or "Server maintenance", false)\n\t\t\tend\n\n\t\t\tvar_0_77.netlog(1, var_1194_0, "Информация успешно получена!", arg_1195_0.text)\n',
  },
  {
    label: 'casamode command',
    anchor: '\tsampRegisterChatCommand("reptools", net.appeal.cmd)\n',
    replacement:
      '\tsampRegisterChatCommand("casamode", var_0_77.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", var_0_77.casa.command, true)\n\tsampRegisterChatCommand("reptools", net.appeal.cmd)\n',
  },
];

function applyRakhmetMode(text: string, region: SourceRegion): { text: string; status: 'applied' | 'skipped' | 'failed' } {
  const legacyPrint = 'print("[RakhmetMode.Admin] " .. arg_909_1)';
  if (text.includes(legacyPrint)) {
    return { text: text.replace(legacyPrint, 'AdminRedirector = arg_909_1'), status: 'applied' };
  }

  if (region === 'rodinaPc') {
    if (text.includes('AdminRedirector = arg_663_1')) return { text, status: 'skipped' };
    const anchor =
      'function var_0_22.onServerMessage(arg_663_0, arg_663_1)\n\tlocal var_663_0, var_663_1 = string.match(arg_663_1, "^ID: {%x+}(%d+){%x+} | Имя: {%x+}(%S+){%x+}")\n';
    const replacement =
      'function var_0_22.onServerMessage(arg_663_0, arg_663_1)\n' +
      '\t-- Admin list forwarding for your scripts.\n' +
      '\tdo\n' +
      '\t\tlocal rmText = arg_663_1:gsub("{%x+}", ""):gsub("[\\n\\b]", "")\n' +
      '\t\tif rmText:find("^\\xc0\\xe4\\xec\\xe8\\xed\\xe8\\xf1\\xf2\\xf0\\xe0\\xf6\\xe8\\xff \\xee\\xed\\xeb\\xe0\\xe9\\xed:")\n' +
      '\t\t\tor (rmText:find("^%d+%.%s+%S+ %[ID: %d+%]")\n' +
      '\t\t\t\tand (rmText:find("%[%d+ \\xf3\\xf0%]") or rmText:find("\\xcd\\xe0\\xf7\\xe0\\xeb\\xfc\\xed\\xe8\\xea", 1, true))) then\n' +
      '\t\t\tAdminRedirector = arg_663_1\n' +
      '\t\tend\n' +
      '\tend\n' +
      '\tlocal var_663_0, var_663_1 = string.match(arg_663_1, "^ID: {%x+}(%d+){%x+} | Имя: {%x+}(%S+){%x+}")\n';
    if (text.includes(anchor)) return { text: text.replace(anchor, replacement), status: 'applied' };
    return { text, status: 'failed' };
  }

  if (region === 'arizonaMobile') {
    if (text.includes('AdminRedirector = arg_342_1')) return { text, status: 'skipped' };
    const anchor =
      'function var_0_34.onServerMessage(arg_342_0, arg_342_1)\n\tif arg_342_0 ~= nil and arg_342_0 > 2147483647 then\n';
    const replacement =
      'function var_0_34.onServerMessage(arg_342_0, arg_342_1)\n' +
      '\t-- Admin list forwarding for your scripts.\n' +
      '\tdo\n' +
      '\t\tlocal rmText = arg_342_1:gsub("{%x+}", ""):gsub("[\\n\\b]", "")\n' +
      '\t\tif rmText:find("^\\xc0\\xe4\\xec\\xe8\\xed\\xe8\\xf1\\xf2\\xf0\\xe0\\xf6\\xe8\\xff \\xee\\xed\\xeb\\xe0\\xe9\\xed:")\n' +
      '\t\t\tor (rmText:find("^[A-Za-z0-9_]+%[%d+%]")\n' +
      '\t\t\t\tand (rmText:find("%[%d+ lvl%]") or rmText:find("\\xcd\\xe0\\xf7\\xe0\\xeb\\xfc\\xed\\xe8\\xea", 1, true))) then\n' +
      '\t\t\tAdminRedirector = arg_342_1\n' +
      '\t\tend\n' +
      '\tend\n' +
      '\tif arg_342_0 ~= nil and arg_342_0 > 2147483647 then\n';
    if (text.includes(anchor)) return { text: text.replace(anchor, replacement), status: 'applied' };
    return { text, status: 'failed' };
  }

  if (text.includes('AdminRedirector = arg_909_1')) return { text, status: 'skipped' };
  const anchor =
    'function var_0_23.onServerMessage(arg_909_0, arg_909_1)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n';
  const replacement =
    'function var_0_23.onServerMessage(arg_909_0, arg_909_1)\n' +
    '\t-- Admin list forwarding for your scripts.\n' +
    '\tdo\n' +
    '\t\tlocal rmText = arg_909_1:gsub("{%x+}", ""):gsub("[\\n\\b]", "")\n' +
    '\t\tif rmText:find("^\\xc0\\xe4\\xec\\xe8\\xed\\xe8\\xf1\\xf2\\xf0\\xe0\\xf6\\xe8\\xff \\xee\\xed\\xeb\\xe0\\xe9\\xed:")\n' +
    '\t\t\tor (rmText:find("^[A-Za-z0-9_]+%[%d+%]")\n' +
    '\t\t\t\tand (rmText:find("%[%d+ lvl%]") or rmText:find("\\xcd\\xe0\\xf7\\xe0\\xeb\\xfc\\xed\\xe8\\xea", 1, true))) then\n' +
    '\t\t\tAdminRedirector = arg_909_1\n' +
    '\t\tend\n' +
    '\tend\n' +
    '\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n';
  if (text.includes(anchor)) return { text: text.replace(anchor, replacement), status: 'applied' };
  return { text, status: 'failed' };
}

function applyUpdateRedirect(text: string, region: SourceRegion): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (text.includes(`${PATCHER_URL}?download=`)) return { text, status: 'skipped', warnings: [] };

  const url =
    region === 'rodinaPc'
      ? `${PATCHER_URL}?download=rodinaPc`
      : region === 'arizonaMobile'
        ? `${PATCHER_URL}?download=arizonaMobile`
        : `${PATCHER_URL}?download=arizonaPc`;

  const replacements: Replacement[] =
    region === 'rodinaPc'
      ? [
          {
            label: 'update button',
            anchor:
              '\t\tif var_0_8.Button(var_0_23("Установить обновление##update"), var_0_8.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n',
            replacement:
              `\t\tif var_0_8.Button(var_0_23("Установить обновление##update"), var_0_8.ImVec2(250, 25)) then\n\t\t\tOpenURL("${url}")\n\t\tend\n`,
          },
          {
            label: 'manual update link',
            anchor: '\t\t\tOpenURL(update.link)\n',
            replacement: `\t\t\tOpenURL("${url}")\n`,
          },
        ]
      : region === 'arizonaMobile'
        ? [
            {
              label: 'update button',
              anchor:
                '\telseif var_0_3.Button(var_0_13("Установить обновление##update"), var_0_3.ImVec2(250, 25)) then\n\t\tupdate.download()\n\n\t\tupdate._go = true\n\tend\n',
              replacement:
                `\telseif var_0_3.Button(var_0_13("Установить обновление##update"), var_0_3.ImVec2(250, 25)) then\n\t\tOpenURL("${url}")\n\tend\n`,
            },
          ]
        : [
            {
              label: 'update button',
              anchor:
                '\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n',
              replacement:
                `\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tOpenURL("${url}")\n\t\tend\n`,
            },
            {
              label: 'manual update link',
              anchor: '\t\t\tOpenURL(update.link)\n',
              replacement: `\t\t\tOpenURL("${url}")\n`,
            },
          ];

  const warnings: string[] = [];
  const functionPattern =
    region === 'arizonaMobile'
      ? /function update\.download\(\)[\s\S]*?\nend\n\nnet\.my_ip = \{/
      : /function update\.download\(\)[\s\S]*?\nend\n\nfunction downloadLogo\(\)/;
  if (!functionPattern.test(text)) {
    warnings.push('Update Redirect: anchor not found (update.download)');
    return { text, status: 'failed', warnings };
  }
  const functionReplacement =
    region === 'arizonaMobile'
      ? `function update.download()\n\tOpenURL("${url}")\nend\n\nnet.my_ip = {`
      : `function update.download()\n\tOpenURL("${url}")\nend\n\nfunction downloadLogo()`;
  let next = text.replace(functionPattern, functionReplacement);
  for (const item of replacements) {
    const result = replaceOnce(next, item.anchor, item.replacement);
    if (!result.ok) {
      warnings.push(`Update Redirect: anchor not found (${item.label})`);
      return { text, status: 'failed', warnings };
    }
    next = result.text;
  }
  return { text: next, status: 'applied', warnings };
}

export function applyPatches(source: string, options: PatchOptions): PatchResult {
  let text = source.replace(/\r\n/g, '\n');
  const region = detectSourceRegion(text);
  if (region === 'unknown') {
    return { source: text, applied: [], skipped: [], warnings: ['Регион исходника не определён: патчи не применены'] };
  }
  const applied: PatchId[] = [];
  const skipped: PatchId[] = [];
  const warnings: string[] = [];

  const record = (id: PatchId, status: 'applied' | 'skipped' | 'failed', extra?: string[]) => {
    if (status === 'applied') applied.push(id);
    else if (status === 'skipped') skipped.push(id);
    else {
      warnings.push(`${PATCH_LABELS[id]}: patch not applied`);
      if (extra) warnings.push(...extra);
    }
  };

  if (options.debugMode) {
    const result = applyDebugMode(text, region);
    text = result.text;
    record('debugMode', result.status);
  }
  if (options.developerMode) {
    const result = applyDeveloperMode(text);
    text = result.text;
    record('developerMode', result.status);
  }
  if (options.casamode) {
    const result = applyCasaMode(text, region);
    text = result.text;
    record('casamode', result.status, result.warnings);
  }
  if (options.rakhmetMode) {
    const result = applyRakhmetMode(text, region);
    text = result.text;
    record('rakhmetMode', result.status);
  }
  if (options.updateRedirect) {
    const result = applyUpdateRedirect(text, region);
    text = result.text;
    record('updateRedirect', result.status, result.warnings);
  }

  return { source: text, applied, skipped, warnings };
}
