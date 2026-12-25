export type PatchId =
  | 'debugMode'
  | 'developerMode'
  | 'casamode'
  | 'rakhmetMode'
  | 'updateRedirect'
  | 'disableUpdateCheck'
  | 'ignoreDisabledCommands'
  | 'ignoreServerOffline'
  | 'commandsBeforeAuth'
  | 'apiMirrorTech'
  | 'apiMirrorRu'
  | 'removeAoDelay'
  | 'ignoreLevelChecks'
  | 'betaChannel';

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
  disableUpdateCheck: 'Disable Update Check',
  ignoreDisabledCommands: 'Ignore Disabled Commands',
  ignoreServerOffline: 'Ignore Server Offline',
  commandsBeforeAuth: 'Commands Before Auth',
  apiMirrorTech: 'API Mirror (.tech)',
  apiMirrorRu: 'API Mirror (.ru)',
  removeAoDelay: 'Remove /ao Delay',
  ignoreLevelChecks: 'Ignore Level Checks',
  betaChannel: 'Beta Channel',
};

export const PATCH_DESCRIPTIONS: Record<PatchId, string> = {
  casamode:
    'Позволяет работать со скриптом, когда сервер arztools недоступен или зависла авторизация. Повторяет неудачные запросы и добавляет команды /casamode и /offlinemode.',
  updateRedirect:
    'Меняет кнопку «Установить обновление» в игре: вместо оригинала откроет эту страницу и сразу скачает пропатченную версию.',
  developerMode:
    'Открывает функции разработчика: команды arzt.offline, arzt.editstyle (редактор стиля ImGui) и arzt.updatedelay, а также сброс задержки обновления по клику на логотип.',
  debugMode:
    'Включает отладочный режим (DEBUG_MODE): выводит служебные сообщения [Debug] в чат и консоль MoonLoader и показывает доп. данные в меню.',
  disableUpdateCheck:
    'Отключает проверку обновлений (update.check): скрипт не запрашивает version.json и не показывает окно обновления. На Arizona PC также отключает команду arzt.reupdate. Пока включён, Update Redirect не сработает.',
  commandsBeforeAuth:
    'Разрешает запускать чат-команды до завершения облачной авторизации. Команды, которым всё равно нужна проверка на сервере, могут не сработать.',
  ignoreServerOffline:
    'Не даёт offline.json принудительно переводить скрипт в оффлайн-режим. Ручные команды /casamode и /offlinemode продолжат работать.',
  apiMirrorTech:
    'Принудительно направляет API-запросы (net.domain и net.ping) на https://api.arztools.tech. Проверка обновлений pc.az-ins.com не меняется. Не включайте вместе с API Mirror (.ru).',
  apiMirrorRu:
    'Принудительно направляет API-запросы (net.domain и net.ping) на https://api.arztools.ru. Проверка обновлений pc.az-ins.com не меняется. На Arizona Mobile бета-канал обновлений всё равно использует api.arztools.tech. Не включайте вместе с API Mirror (.tech).',
  ignoreDisabledCommands:
    'Отключает клиентскую блокировку команд по списку disabled_commands с сервера. Актуально только для Arizona PC: на Rodina RP и Mobile этот список не проверяется. Сервер всё равно может отклонять команды.',
  removeAoDelay:
    'Снимает локальную проверку задержки 180 секунд для /ao (в команде и перед спавном транспорта). Ограничение на сервере остаётся.',
  ignoreLevelChecks:
    'Снимает локальные проверки уровня в командах /ao, /spcarall, /mafia, /goh, /gob и /got (набор зависит от региона). Сервер по-прежнему проверяет права доступа.',
  rakhmetMode:
    'Сохраняет список администраторов из чата в глобальную переменную AdminRedirector для других ваших скриптов. В чат и консоль ничего лишнего не пишет.',
  betaChannel:
    'Включает бета-режим: бета-логотип, подпись (beta), бета-канал обновлений и отладку. На Arizona PC и Rodina также снимает локальную проверку бейджа beta/owner. Внимание: код бета-сборки может отличаться, из-за чего патчи могут не совпасть.',
};

export type SourceRegion = 'arizonaPc' | 'rodinaPc' | 'arizonaMobile' | 'unknown';
export type KnownRegion = Exclude<SourceRegion, 'unknown'>;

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
  disableUpdateCheck: false,
  ignoreDisabledCommands: false,
  ignoreServerOffline: false,
  commandsBeforeAuth: false,
  apiMirrorTech: false,
  apiMirrorRu: false,
  removeAoDelay: false,
  ignoreLevelChecks: false,
  betaChannel: false,
};

export const PATCH_ORDER: PatchId[] = [
  // Основные (по популярности)
  'casamode',
  'updateRedirect',
  'developerMode',
  'debugMode',
  'disableUpdateCheck',
  // Дополнительные
  'commandsBeforeAuth',
  'ignoreServerOffline',
  'apiMirrorTech',
  'apiMirrorRu',
  'ignoreDisabledCommands',
  'removeAoDelay',
  'ignoreLevelChecks',
  'rakhmetMode',
  'betaChannel',
];

export function normalizePatchOptions(saved: Partial<PatchOptions> | null | undefined): PatchOptions {
  const options: PatchOptions = { ...DEFAULT_PATCH_OPTIONS };
  if (saved && typeof saved === 'object') {
    for (const id of Object.keys(DEFAULT_PATCH_OPTIONS) as PatchId[]) {
      if (typeof saved[id] === 'boolean') options[id] = saved[id] as boolean;
    }
  }
  if (options.apiMirrorTech && options.apiMirrorRu) options.apiMirrorRu = false;
  return options;
}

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

interface Replacement {
  label: string;
  anchor: string;
  replacement: string;
}

interface RegexReplacement {
  label: string;
  pattern: RegExp;
  replacement: string | ((match: RegExpMatchArray) => string);
}

type AnyReplacement = Replacement | RegexReplacement;

const VARIABLE_RE = /\b(?:var|arg)_\d+_\d+\b/g;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAutoReplacement(
  anchor: string,
  replacement: string,
): {
  pattern: RegExp;
  replace: (match: RegExpMatchArray) => string;
  unbound: string[];
  hasVariables: boolean;
} {
  const names: string[] = [];
  const groups = new Map<string, string>();
  let source = '';
  let lastIndex = 0;
  for (const match of anchor.matchAll(VARIABLE_RE)) {
    const name = match[0];
    const index = match.index ?? 0;
    source += escapeRegex(anchor.slice(lastIndex, index));
    let group = groups.get(name);
    if (!group) {
      group = `v${names.length}`;
      names.push(name);
      groups.set(name, group);
      const prefix = name.startsWith('var_') ? 'var' : 'arg';
      source += `(?<![A-Za-z0-9_])(?<${group}>${prefix}_\\d+_\\d+)(?![A-Za-z0-9_])`;
    } else {
      source += `\\k<${group}>`;
    }
    lastIndex = index + name.length;
  }
  source += escapeRegex(anchor.slice(lastIndex));
  const anchorNames = new Set(names);
  const replacementNames = [...new Set(replacement.match(VARIABLE_RE) ?? [])];
  const unbound = replacementNames.filter((name) => !anchorNames.has(name));
  const replace = (match: RegExpMatchArray) => {
    const captured = new Map<string, string>();
    names.forEach((name, index) => {
      const value = match.groups?.[`v${index}`];
      if (value) captured.set(name, value);
    });
    return replacement.replace(VARIABLE_RE, (name) => captured.get(name) ?? name);
  };
  return { pattern: new RegExp(source), replace, unbound, hasVariables: names.length > 0 };
}

const autoReplacementCache = new WeakMap<Replacement, ReturnType<typeof buildAutoReplacement>>();

function getAutoReplacement(item: Replacement): ReturnType<typeof buildAutoReplacement> {
  let cached = autoReplacementCache.get(item);
  if (!cached) {
    cached = buildAutoReplacement(item.anchor, item.replacement);
    autoReplacementCache.set(item, cached);
  }
  return cached;
}

function matchOnceRegex(
  text: string,
  pattern: RegExp,
): { match?: RegExpMatchArray; reason?: 'not-found' | 'multiple' } {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const matches = [...text.matchAll(new RegExp(pattern.source, flags))];
  if (matches.length === 0) return { reason: 'not-found' };
  if (matches.length > 1) return { reason: 'multiple' };
  return { match: matches[0] };
}

function replaceOnce(
  text: string,
  anchor: string,
  replacement: string,
): { text: string; ok: boolean; reason?: 'not-found' | 'multiple' } {
  const count = text.split(anchor).length - 1;
  if (count !== 1) return { text, ok: false, reason: count === 0 ? 'not-found' : 'multiple' };
  return { text: text.replace(anchor, replacement), ok: true };
}

function replaceOnceRegex(
  text: string,
  pattern: RegExp,
  replacement: string | ((match: RegExpMatchArray) => string),
): { text: string; ok: boolean; reason?: 'not-found' | 'multiple' } {
  const found = matchOnceRegex(text, pattern);
  if (!found.match) return { text, ok: false, reason: found.reason };
  const match = found.match;
  const value = typeof replacement === 'function' ? replacement(match) : replacement;
  const start = match.index ?? 0;
  return { text: text.slice(0, start) + value + text.slice(start + match[0].length), ok: true };
}

function applyReplacement(
  text: string,
  item: AnyReplacement,
): { text: string; ok: boolean; reason?: 'not-found' | 'multiple' | 'unbound'; unbound?: string[] } {
  if ('pattern' in item) {
    return replaceOnceRegex(text, item.pattern, item.replacement);
  }
  const auto = getAutoReplacement(item);
  if (!auto.hasVariables) {
    return replaceOnce(text, item.anchor, item.replacement);
  }
  if (auto.unbound.length > 0) {
    return { text, ok: false, reason: 'unbound', unbound: auto.unbound };
  }
  return replaceOnceRegex(text, auto.pattern, auto.replace);
}

function replacementWarning(label: string, result: { reason?: string; unbound?: string[] }): string {
  if (result.reason === 'multiple') return `${label}: anchor matched multiple times`;
  if (result.reason === 'unbound') {
    return `${label}: unbound variables in replacement (${(result.unbound ?? []).join(', ')})`;
  }
  return `${label}: anchor not found`;
}

function applyReplacements(
  text: string,
  replacements: AnyReplacement[],
  marker: string,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (text.includes(marker)) return { text, status: 'skipped', warnings: [] };
  let next = text;
  const warnings: string[] = [];
  for (const item of replacements) {
    const result = applyReplacement(next, item);
    if (!result.ok) {
      warnings.push(replacementWarning(item.label, result));
      return { text, status: 'failed', warnings };
    }
    next = result.text;
  }
  return { text: next, status: 'applied', warnings };
}

function applyDebugMode(
  text: string,
  region: SourceRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (region === 'rodinaPc') {
    const result = applyReplacement(text, {
      label: 'debugMode',
      anchor: 'var_0_24.debug = BETA',
      replacement: 'var_0_24.debug = true\nDEBUG_MODE = true',
    });
    if (result.ok) return { text: result.text, status: 'applied', warnings: [] };
    if (result.reason === 'multiple') {
      return { text, status: 'failed', warnings: [replacementWarning('debugMode', result)] };
    }
    if (/\bvar_\d+_\d+\.debug = true\nDEBUG_MODE = true\nvar_\d+_\d+\.pClick = nil/.test(text)) {
      return { text, status: 'skipped', warnings: [] };
    }
    return { text, status: 'failed', warnings: [replacementWarning('debugMode', result)] };
  }
  if (region === 'arizonaMobile') {
    const result = applyReplacement(text, {
      label: 'debugMode',
      anchor: 'var_0_77.debug = BETA',
      replacement: 'var_0_77.debug = true',
    });
    if (result.ok) return { text: result.text, status: 'applied', warnings: [] };
    if (result.reason === 'multiple') {
      return { text, status: 'failed', warnings: [replacementWarning('debugMode', result)] };
    }
    if (/\bvar_\d+_\d+\.debug = true\nvar_\d+_\d+\.pClick = nil/.test(text)) {
      return { text, status: 'skipped', warnings: [] };
    }
    return { text, status: 'failed', warnings: [replacementWarning('debugMode', result)] };
  }
  if (text.includes('DEBUG_MODE = IS_BETA == true')) {
    return { text: text.replace('DEBUG_MODE = IS_BETA == true', 'DEBUG_MODE = true'), status: 'applied', warnings: [] };
  }
  if (/\nDEBUG_MODE = true\nGLOBAL_DELAY = 1200/.test(text)) return { text, status: 'skipped', warnings: [] };
  return { text, status: 'failed', warnings: ['debugMode: anchor not found'] };
}

function applyDeveloperMode(
  text: string,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  const pattern =
    /setmetatable\(is_developer, \{\n\t__call = function\((?<args>[^)]*)\)\n\t\treturn (?<ret>[^\n]+)\n\tend\n\}\)/;
  const found = matchOnceRegex(text, pattern);
  if (!found.match) {
    return { text, status: 'failed', warnings: [replacementWarning('developerMode', { reason: found.reason })] };
  }
  const match = found.match;
  if (match.groups?.ret === 'true') return { text, status: 'skipped', warnings: [] };
  const replacement = `setmetatable(is_developer, {\n\t__call = function(${match.groups?.args})\n\t\treturn true\n\tend\n})`;
  const start = match.index ?? 0;
  return {
    text: text.slice(0, start) + replacement + text.slice(start + match[0].length),
    status: 'applied',
    warnings: [],
  };
}

function uniqueCapture(
  text: string,
  pattern: RegExp,
  label: string,
): { values?: string[]; warning?: string } {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const matches = [...text.matchAll(new RegExp(pattern.source, flags))];
  if (matches.length === 0) return { warning: `${label}: anchor not found` };
  const values = [...new Set(matches.map((match) => match.slice(1).join('\u0000')))];
  if (values.length !== 1) return { warning: `${label}: ambiguous (${values.length} variants)` };
  return { values: values[0].split('\u0000') };
}

function detectCasaConfig(
  text: string,
  region: KnownRegion,
): { config?: CasaConfig; warnings: string[] } {
  const warnings: string[] = [];
  const state = uniqueCapture(text, /(var_\d+_\d+)\.offline\.state/g, 'CasaMode: state');
  if (!state.values) warnings.push(state.warning!);
  const site = uniqueCapture(text, /(var_\d+_\d+|admins)\.site\.connected = false/g, 'CasaMode: site');
  if (!site.values) warnings.push(site.warning!);
  const checkOffline = matchOnceRegex(text, /function checkOffline\([^)]*\)/);
  if (!checkOffline.match) {
    warnings.push(replacementWarning('CasaMode: checkOffline', { reason: checkOffline.reason }));
  }

  let decodeExpr = '';
  if (region === 'arizonaMobile') {
    const decode = uniqueCapture(text, /(var_\d+_\d+):decode\((var_\d+_\d+)\(net\.auth\.token\)\)/g, 'CasaMode: decode');
    if (decode.values) decodeExpr = `${decode.values[0]}:decode(${decode.values[1]}(net.auth.token))`;
    else warnings.push(decode.warning!);
  } else {
    const decode = uniqueCapture(text, /(var_\d+_\d+):decode\(net\.auth\.token\.v\)/g, 'CasaMode: decode');
    if (decode.values) decodeExpr = `${decode.values[0]}:decode(net.auth.token.v)`;
    else warnings.push(decode.warning!);
  }

  let now = 'os.clock()';
  let authTimer = 'os.clock()';
  let cdef: string | undefined;
  if (region === 'arizonaPc') {
    const kernel32 = uniqueCapture(text, /local (var_\d+_\d+) = (var_\d+_\d+)\.load\("kernel32"\)/g, 'CasaMode: kernel32');
    if (kernel32.values) {
      now = `tonumber(${kernel32.values[0]}.GetTickCount64()) / 1000`;
      cdef = `${kernel32.values[1]}.cdef[[uint64_t __stdcall GetTickCount64(void);]]`;
    } else {
      warnings.push(kernel32.warning!);
    }
  } else if (region === 'arizonaMobile') {
    const time = uniqueCapture(text, /(var_\d+_\d+)\.GetTime\(\)/g, 'CasaMode: time');
    if (time.values) {
      now = `${time.values[0]}.GetTime()`;
      authTimer = `${time.values[0]}.GetTime()`;
    } else {
      warnings.push(time.warning!);
    }
  }

  if (warnings.length > 0) return { warnings };

  const stateVar = state.values![0];
  const siteVar = site.values![0];
  const keyBody =
    region === 'rodinaPc'
      ? `\tlocal ip, port = sampGetCurrentServerAddress()\n\treturn table.concat({tostring(net.domain.auth), tostring(getMyNick()),\n\t\ttostring(ip), tostring(port), tostring(${decodeExpr})}, "|")`
      : region === 'arizonaMobile'
        ? `\treturn table.concat({tostring(net.domain.auth), tostring(SELF_NICK),\n\t\ttostring(getApiServerAddress()), tostring(${decodeExpr})}, "|")`
        : `\tlocal ip, port = sampGetCurrentServerAddress()\n\treturn table.concat({tostring(net.domain.auth), tostring(sampGetLocalPlayerName()),\n\t\ttostring(ip), tostring(port), tostring(${decodeExpr})}, "|")`;
  const config: CasaConfig = {
    state: stateVar,
    site: siteVar,
    authWin: region === 'arizonaMobile' ? 'net.auth.win[0]' : 'net.auth.win.v',
    now,
    authTimer,
    authorized:
      region === 'rodinaPc'
        ? 'isPlayerAuthorised()'
        : region === 'arizonaMobile'
          ? 'sampIsLocalPlayerSpawned()'
          : 'isPlayerAuthorized()',
    checkToken: 'net.auth.check_token(true)',
    keyBody,
    tokenEmpty: `${decodeExpr}:isSpace()`,
    cdef,
  };
  return { config, warnings: [] };
}

function applyCasaMode(
  text: string,
  region: SourceRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (text.includes('-- CASA_MODE_BEGIN')) return { text, status: 'skipped', warnings: [] };
  if (region === 'unknown') return { text, status: 'failed', warnings: ['CasaMode: unknown region'] };

  const detected = detectCasaConfig(text, region);
  if (!detected.config) return { text, status: 'failed', warnings: detected.warnings };
  const config = detected.config;
  const base =
    region === 'rodinaPc' ? RODINA_CASA_REPLACEMENTS : region === 'arizonaMobile' ? MOBILE_CASA_REPLACEMENTS : ARIZONA_CASA_REPLACEMENTS;
  const replacements: AnyReplacement[] = base.map((item) => {
    if ('pattern' in item) return item;
    let replacement = item.replacement;
    if (item.label === 'casa block') replacement = replacement.replace('__CASA_BLOCK__', buildCasaBlock(config));
    return { ...item, replacement };
  });

  let next = text;
  const warnings: string[] = [];
  for (const item of replacements) {
    const result = applyReplacement(next, item);
    if (!result.ok) {
      warnings.push(replacementWarning(`CasaMode: ${item.label}`, result));
      return { text, status: 'failed', warnings };
    }
    next = result.text;
  }
  next = next.replaceAll('__STATE__', config.state);
  return { text: next, status: 'applied', warnings };
}

const ARIZONA_CASA_REPLACEMENTS: AnyReplacement[] = [
  {
    label: 'casa block',
    anchor: '\t\treturn false\n\tend\n}\nnet.aa = {\n',
    replacement: '\t\treturn false\n\tend\n}\n__CASA_BLOCK__\nnet.aa = {\n',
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
      '\t\t\tif arg_291_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_291_0.status_code)\n\n\t\t\t\tvar_0_25.netlog(2, var_290_0, "Запрос не выполнен!", arg_291_0.status_code)\n\n\t\t\t\treturn nil\n\t\t\tend\n',
    replacement:
      '\t\t\tif arg_291_0.status_code ~= 200 then\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = ("Ошибка от сайта (#%s). Попробуйте ещё раз.."):format(arg_291_0.status_code)\n\n\t\t\t\tvar_0_25.netlog(2, var_290_0, "Запрос не выполнен!", arg_291_0.status_code)\n\t\t\t\tlocal code = tonumber(arg_291_0.status_code) or 0\n\t\t\t\tvar_0_25.casa.fail("Ошибка авторизации HTTP " .. code,\n\t\t\t\t\tcode == 0 or code == 408 or code == 429 or (code >= 500 and code <= 599),\n\t\t\t\t\targ_291_0.headers and arg_291_0.headers["retry-after"])\n\n\t\t\t\treturn nil\n\t\t\tend\n',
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
    anchor:
      '\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_25.netlog(1, var_290_0, "Ключ авторизации валиден!", arg_291_0.text)\n',
    replacement:
      '\t\t\t\t\tvar_0_25.casa.authorized()\n\t\t\t\t\tcheck.auth_successfull = true\n\n\t\t\t\t\tvar_0_25.netlog(1, var_290_0, "Ключ авторизации валиден!", arg_291_0.text)\n',
  },
  {
    label: 'check_token invalid',
    anchor:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\tnet.auth.error = var_291_0.message\n\n\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Ключ авторизации невалиден!", arg_291_0.text)\n\t\t\t\tend\n',
    replacement:
      '\t\t\t\telse\n\t\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\t\tnet.auth.win.v = true\n\t\t\t\t\tnet.auth.error = var_291_0.message\n\n\t\t\t\t\tvar_0_25.netlog(2, var_290_0, "Ключ авторизации невалиден!", arg_291_0.text)\n\t\t\t\t\tvar_0_25.casa.fail(var_291_0.message or "Авторизация отклонена", false)\n\t\t\t\tend\n',
  },
  {
    label: 'check_token not json',
    anchor:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_25.netlog(2, var_290_0, "Невалидный ответ от сервера! (NOT JSON)", arg_291_0.text)\n\t\t\tend\n',
    replacement:
      '\t\t\telse\n\t\t\t\tnet.auth.status = net.auth_state.input\n\t\t\t\tnet.auth.win.v = true\n\t\t\t\tnet.auth.error = "Невалидный ответ от сайта. Попробуйте ещё раз.."\n\n\t\t\t\tvar_0_25.netlog(2, var_290_0, "Невалидный ответ от сервера! (NOT JSON)", arg_291_0.text)\n\t\t\t\tvar_0_25.casa.fail("Неверный ответ сервиса авторизации", true)\n\t\t\tend\n',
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
      '\t\t\t\t\tif type(var_389_0.data.ai_queries_left) == "number" then\n\t\t\t\t\t\tnet.arizona_ai.queries_left = var_389_0.data.ai_queries_left\n\t\t\t\t\tend\n\t\t\t\tend\n\t\t\telse\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Невалидный ответ от сервера! (NOT JSON)", arg_389_0.text)\n\t\t\tend\n\t\tend, function(arg_390_0)\n\t\t\tvar_0_25.netlog(2, var_388_0, "Ошибка выполнения запроса!", arg_390_0)\n\t\tend)\n',
    replacement:
      '\t\t\t\t\tif type(var_389_0.data.ai_queries_left) == "number" then\n\t\t\t\t\t\tnet.arizona_ai.queries_left = var_389_0.data.ai_queries_left\n\t\t\t\t\tend\n\t\t\t\tend\n\t\t\telse\n\t\t\t\tvar_0_25.netlog(2, var_388_0, "Невалидный ответ от сервера! (NOT JSON)", arg_389_0.text)\n\t\t\t\tvar_0_25.casa.fail("Invalid update session response", true)\n\t\t\tend\n\t\tend, function(arg_390_0)\n\t\t\tif not casa_current() then return end\n\t\t\tvar_0_25.casa.fail("Update session connection lost", true)\n\t\t\tvar_0_25.netlog(2, var_388_0, "Ошибка выполнения запроса!", arg_390_0)\n\t\tend)\n',
  },
  {
    label: 'main loop',
    anchor: '\t\t\tnet.updateinfo.send()\n\n\t\t\tif os.time() - var_0_25.promo.timer >= 0',
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\t__STATE__.casa.process()\n\n\t\t\tif os.time() - var_0_25.promo.timer >= 0',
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
    pattern: /\tsampRegisterChatCommand\("toolsoff",[^\n]*\)\n/,
    replacement: (match) =>
      `\tsampRegisterChatCommand("casamode", __STATE__.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", __STATE__.casa.command, true)\n${match[0]}`,
  },
];

const RODINA_CASA_REPLACEMENTS: AnyReplacement[] = [
  {
    label: 'casa block',
    anchor: '\nnet.auth = {\n\ttoken_hide = true,',
    replacement: '\n__CASA_BLOCK__\nnet.auth = {\n\ttoken_hide = true,',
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
      '\t\t\t\t\tif type(var_292_0.data.ai_queries_left) == "number" then\n\t\t\t\t\t\tnet.rodina_ai.queries_left = var_292_0.data.ai_queries_left\n\t\t\t\t\tend\n\t\t\t\tend\n\t\t\telse\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Невалидный ответ от сервера! (NOT JSON)", arg_292_0.text)\n\t\t\tend\n\t\tend, function(arg_293_0)\n\t\t\tvar_0_24.netlog(2, var_291_0, "Ошибка выполнения запроса!", arg_293_0)\n\t\tend)\n',
    replacement:
      '\t\t\t\t\tif type(var_292_0.data.ai_queries_left) == "number" then\n\t\t\t\t\t\tnet.rodina_ai.queries_left = var_292_0.data.ai_queries_left\n\t\t\t\t\tend\n\t\t\t\tend\n\t\t\telse\n\t\t\t\tvar_0_24.netlog(2, var_291_0, "Невалидный ответ от сервера! (NOT JSON)", arg_292_0.text)\n\t\t\t\tvar_0_24.casa.fail("Invalid update session response", true)\n\t\t\tend\n\t\tend, function(arg_293_0)\n\t\t\tif not casa_current() then return end\n\t\t\tvar_0_24.casa.fail("Update session connection lost", true)\n\t\t\tvar_0_24.netlog(2, var_291_0, "Ошибка выполнения запроса!", arg_293_0)\n\t\tend)\n',
  },
  {
    label: 'main loop',
    anchor: '\t\t\tnet.updateinfo.send()\n\t\t\tcon_log_render()\n',
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\t__STATE__.casa.process()\n\t\t\tcon_log_render()\n',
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
    pattern: /\tsampRegisterChatCommand\("toolsoff",[^\n]*\)\n/,
    replacement: (match) =>
      `\tsampRegisterChatCommand("casamode", __STATE__.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", __STATE__.casa.command, true)\n${match[0]}`,
  },
];

const MOBILE_CASA_REPLACEMENTS: AnyReplacement[] = [
  {
    label: 'casa block',
    anchor: '\nnet.auth = {\n\ttoken_hide = true,',
    replacement: '\n__CASA_BLOCK__\nnet.auth = {\n\ttoken_hide = true,',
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
    replacement: '\t\t\tnet.updateinfo.send()\n\t\t\t__STATE__.casa.process()\n\t\t\tdialogHandler()\n',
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
    pattern: /\tsampRegisterChatCommand\("reptools",[^\n]*\)\n/,
    replacement: (match) =>
      `\tsampRegisterChatCommand("casamode", __STATE__.casa.command, true)\n\tsampRegisterChatCommand("offlinemode", __STATE__.casa.command, true)\n${match[0]}`,
  },
];

function applyRakhmetMode(
  text: string,
  region: SourceRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  const legacy = applyReplacement(text, {
    label: 'rakhmetMode legacy print',
    anchor: 'print("[RakhmetMode.Admin] " .. arg_909_1)',
    replacement: 'AdminRedirector = arg_909_1',
  });
  if (legacy.ok) return { text: legacy.text, status: 'applied', warnings: [] };
  if (legacy.reason === 'multiple') {
    return { text, status: 'failed', warnings: [replacementWarning('rakhmetMode legacy print', legacy)] };
  }

  if (/\bAdminRedirector = arg_\d+_\d+/.test(text)) return { text, status: 'skipped', warnings: [] };

  let anchor: string;
  let replacement: string;
  if (region === 'rodinaPc') {
    anchor =
      'function var_0_22.onServerMessage(arg_663_0, arg_663_1)\n\tlocal var_663_0, var_663_1 = string.match(arg_663_1, "^ID: {%x+}(%d+){%x+} | Имя: {%x+}(%S+){%x+}")\n';
    replacement =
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
  } else if (region === 'arizonaMobile') {
    anchor =
      'function var_0_34.onServerMessage(arg_342_0, arg_342_1)\n\tif arg_342_0 ~= nil and arg_342_0 > 2147483647 then\n';
    replacement =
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
  } else {
    anchor =
      'function var_0_23.onServerMessage(arg_909_0, arg_909_1)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n';
    replacement =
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
  }
  const result = applyReplacement(text, { label: 'rakhmetMode', anchor, replacement });
  if (result.ok) return { text: result.text, status: 'applied', warnings: [] };
  return { text, status: 'failed', warnings: [replacementWarning('rakhmetMode', result)] };
}

function applyUpdateRedirect(text: string, region: SourceRegion): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (text.includes(`${PATCHER_URL}?download=`)) return { text, status: 'skipped', warnings: [] };

  const url =
    region === 'rodinaPc'
      ? `${PATCHER_URL}?download=rodinaPc`
      : region === 'arizonaMobile'
        ? `${PATCHER_URL}?download=arizonaMobile`
        : `${PATCHER_URL}?download=arizonaPc`;

  const replacements: AnyReplacement[] =
    region === 'rodinaPc'
      ? [
          {
            label: 'update button',
            pattern:
              /\t\tif (?<button>var_\d+_\d+)\.Button\((?<text>var_\d+_\d+)\("Установить обновление##update"\), \k<button>\.ImVec2\(250, 25\)\) then\n\t\t\tupdate\.download\([^)]*\)\n\n\t\t\tupdate\.process = true\n\t\tend\n/,
            replacement: (match) =>
              `\t\tif ${match.groups?.button}.Button(${match.groups?.text}("Установить обновление##update"), ${match.groups?.button}.ImVec2(250, 25)) then\n\t\t\tOpenURL("${url}")\n\t\tend\n`,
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
              pattern:
                /\telseif (?<button>var_\d+_\d+)\.Button\((?<text>var_\d+_\d+)\("Установить обновление##update"\), \k<button>\.ImVec2\(250, 25\)\) then\n\t\tupdate\.download\([^)]*\)\n\n\t\tupdate\._go = true\n\tend\n/,
              replacement: (match) =>
                `\telseif ${match.groups?.button}.Button(${match.groups?.text}("Установить обновление##update"), ${match.groups?.button}.ImVec2(250, 25)) then\n\t\tOpenURL("${url}")\n\tend\n`,
            },
          ]
        : [
            {
              label: 'update button',
              pattern:
                /\t\tif (?<button>var_\d+_\d+)\.Button\((?<text>var_\d+_\d+)\("Установить обновление##update"\), \k<button>\.ImVec2\(250, 25\)\) then\n\t\t\tupdate\.download\([^)]*\)\n\n\t\t\tupdate\.process = true\n\t\tend\n/,
              replacement: (match) =>
                `\t\tif ${match.groups?.button}.Button(${match.groups?.text}("Установить обновление##update"), ${match.groups?.button}.ImVec2(250, 25)) then\n\t\t\tOpenURL("${url}")\n\t\tend\n`,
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
      ? /function update\.download\((?<args>[^)]*)\)[\s\S]*?\nend\n\nnet\.my_ip = \{/
      : /function update\.download\((?<args>[^)]*)\)[\s\S]*?\nend\n\nfunction downloadLogo\(\)/;
  const functionResult = replaceOnceRegex(text, functionPattern, (match) =>
    region === 'arizonaMobile'
      ? `function update.download(${match.groups?.args})\n\tOpenURL("${url}")\nend\n\nnet.my_ip = {`
      : `function update.download(${match.groups?.args})\n\tOpenURL("${url}")\nend\n\nfunction downloadLogo()`,
  );
  if (!functionResult.ok) {
    warnings.push(replacementWarning('Update Redirect: update.download', functionResult));
    return { text, status: 'failed', warnings };
  }
  let next = functionResult.text;
  for (const item of replacements) {
    const result = applyReplacement(next, item);
    if (!result.ok) {
      warnings.push(replacementWarning(`Update Redirect: ${item.label}`, result));
      return { text, status: 'failed', warnings };
    }
    next = result.text;
  }
  return { text: next, status: 'applied', warnings };
}

const UPDATE_CHECK_PATTERN = /function update\.check\((?<args>[^)]*)\)\n/;
const updateCheckReplacement = (match: RegExpMatchArray) =>
  `function update.check(${match.groups?.args})\n\tdo return end -- PATCH: disableUpdateCheck\n`;

const DISABLE_UPDATE_CHECK_REPLACEMENTS: Record<KnownRegion, AnyReplacement[]> = {
  arizonaPc: [
    {
      label: 'update.check',
      pattern: UPDATE_CHECK_PATTERN,
      replacement: updateCheckReplacement,
    },
    {
      label: 'arzt.reupdate',
      anchor:
        '\tsampfuncsRegisterConsoleCommand("arzt.reupdate", function()\n\t\tupdate.win.v = true\n\tend)',
      replacement:
        '\tsampfuncsRegisterConsoleCommand("arzt.reupdate", function()\n\t\tupdate.win.v = false -- PATCH: disableUpdateCheck\n\tend)',
    },
  ],
  rodinaPc: [
    {
      label: 'update.check',
      pattern: UPDATE_CHECK_PATTERN,
      replacement: updateCheckReplacement,
    },
  ],
  arizonaMobile: [
    {
      label: 'update.check',
      pattern: UPDATE_CHECK_PATTERN,
      replacement: updateCheckReplacement,
    },
  ],
};

const IGNORE_DISABLED_COMMANDS_REPLACEMENTS: Record<KnownRegion, Replacement[]> = {
  arizonaPc: [
    {
      label: 'disabled_commands',
      anchor:
        '\t\t\t\telseif table.contain(var_0_25.disabled_commands, arg_1000_0) then\n\t\t\t\t\treturn chatError("Команда временно отключена разработчиками!")\n\t\t\t\tend\n',
      replacement:
        '\t\t\t\telseif false then -- PATCH: ignoreDisabledCommands\n\t\t\t\t\treturn chatError("Команда временно отключена разработчиками!")\n\t\t\t\tend\n',
    },
  ],
  rodinaPc: [],
  arizonaMobile: [],
};

function applyIgnoreDisabledCommands(
  text: string,
  region: KnownRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  if (region !== 'arizonaPc') return { text, status: 'skipped', warnings: [] };
  return applyReplacements(text, IGNORE_DISABLED_COMMANDS_REPLACEMENTS.arizonaPc, '-- PATCH: ignoreDisabledCommands');
}

interface OfflineConfig {
  forcedFlag: RegExp;
  casamode: Replacement;
  clean: Replacement;
}

const OFFLINE_CONFIGS: Record<KnownRegion, OfflineConfig> = {
  arizonaPc: {
    forcedFlag: /\.casa\.server_forced = true/,
    casamode: {
      label: 'casamode checkOffline',
      anchor:
        '\t\t\tif var_637_0.arizona_pc.status == true then\n\t\t\t\tvar_0_25.casa.server_forced = true\n\t\t\t\tvar_0_25.casa.fail(var_637_0.arizona_pc.info or "Server maintenance", false)\n\t\t\tend\n',
      replacement: '\t\t\t-- PATCH: ignoreServerOffline\n',
    },
    clean: {
      label: 'checkOffline',
      anchor: '\t\t\tvar_0_25.offline.state = var_637_0.arizona_pc.status == true\n',
      replacement: '\t\t\tvar_0_25.offline.state = false -- PATCH: ignoreServerOffline\n',
    },
  },
  rodinaPc: {
    forcedFlag: /\.casa\.server_forced = true/,
    casamode: {
      label: 'casamode checkOffline',
      anchor:
        '\t\t\tif var_474_0.rodina_pc.status == true then\n\t\t\t\tvar_0_24.casa.server_forced = true\n\t\t\t\tvar_0_24.casa.fail(var_474_0.rodina_pc.info or "Server maintenance", false)\n\t\t\tend\n',
      replacement: '\t\t\t-- PATCH: ignoreServerOffline\n',
    },
    clean: {
      label: 'checkOffline',
      anchor: '\t\t\tvar_0_24.offline.state = var_474_0.rodina_pc.status == true\n',
      replacement: '\t\t\tvar_0_24.offline.state = false -- PATCH: ignoreServerOffline\n',
    },
  },
  arizonaMobile: {
    forcedFlag: /\.casa\.server_forced = true/,
    casamode: {
      label: 'casamode checkOffline',
      anchor:
        '\t\t\tif var_1195_0.arizona_mobile.status == true then\n\t\t\t\tvar_0_77.casa.server_forced = true\n\t\t\t\tvar_0_77.casa.fail(var_1195_0.arizona_mobile.status_info or "Server maintenance", false)\n\t\t\tend\n',
      replacement: '\t\t\t-- PATCH: ignoreServerOffline\n',
    },
    clean: {
      label: 'checkOffline',
      anchor: '\t\t\tvar_0_77.offline.state = var_1195_0.arizona_mobile.status == true\n',
      replacement: '\t\t\tvar_0_77.offline.state = false -- PATCH: ignoreServerOffline\n',
    },
  },
};

function applyIgnoreServerOffline(
  text: string,
  region: KnownRegion,
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  const marker = '-- PATCH: ignoreServerOffline';
  if (text.includes(marker)) return { text, status: 'skipped', warnings: [] };
  const guard = matchOnceRegex(text, /function checkOffline\([^)]*\)/);
  if (!guard.match) {
    return {
      text,
      status: 'failed',
      warnings: [replacementWarning('ignoreServerOffline: checkOffline', { reason: guard.reason })],
    };
  }
  const config = OFFLINE_CONFIGS[region];
  const item = config.forcedFlag.test(text) ? config.casamode : config.clean;
  const result = applyReplacement(text, item);
  if (result.ok) return { text: result.text, status: 'applied', warnings: [] };
  return { text, status: 'failed', warnings: [replacementWarning(`ignoreServerOffline: ${item.label}`, result)] };
}

const COMMANDS_BEFORE_AUTH_REPLACEMENTS: Record<KnownRegion, Replacement[]> = {
  arizonaPc: [
    {
      label: 'auth wrapper',
      anchor:
        '\t\t\t\tif net.auth.status ~= net.auth_state.success then\n\t\t\t\t\tif net.auth.win.v then\n\t\t\t\t\t\treturn chatError("Для начала авторизуйтесь в Arizona Tools!")',
      replacement:
        '\t\t\t\tif false then -- PATCH: commandsBeforeAuth\n\t\t\t\t\tif net.auth.win.v then\n\t\t\t\t\t\treturn chatError("Для начала авторизуйтесь в Arizona Tools!")',
    },
  ],
  rodinaPc: [
    {
      label: 'auth wrapper',
      anchor: '\t\t\tif net.auth.status ~= net.auth_state.success and not arg_733_2 then\n',
      replacement: '\t\t\tif false then -- PATCH: commandsBeforeAuth\n',
    },
  ],
  arizonaMobile: [
    {
      label: 'auth wrapper',
      anchor: '\t\t\tif net.auth.status ~= net.auth_state.success and not arg_819_2 then\n',
      replacement: '\t\t\tif false then -- PATCH: commandsBeforeAuth\n',
    },
  ],
};

const API_MIRROR_PATTERNS = {
  domain:
    /\t\tlocal (?<local>var_\d+_\d+) = var_\d+_\d+\.region(?:\.v|\[0\]) == REGION_RUSSIA and "https:\/\/api\.arztools\.ru" or "https:\/\/api\.arztools\.tech"\n/,
  ping:
    /\tlocal (?<local>var_\d+_\d+) = arg_\d+_\d+ == REGION_RUSSIA and "https:\/\/api\.arztools\.ru\/generate_204" or "https:\/\/api\.arztools\.tech\/generate_204"\n/,
};

const API_MIRRORS = {
  apiMirrorTech: { domain: 'https://api.arztools.tech', ping: 'https://api.arztools.tech/generate_204' },
  apiMirrorRu: { domain: 'https://api.arztools.ru', ping: 'https://api.arztools.ru/generate_204' },
} as const;

function applyApiMirror(
  text: string,
  id: 'apiMirrorTech' | 'apiMirrorRu',
): { text: string; status: 'applied' | 'skipped' | 'failed'; warnings: string[] } {
  const selected = API_MIRRORS[id];
  const otherId = id === 'apiMirrorTech' ? 'apiMirrorRu' : 'apiMirrorTech';
  const other = API_MIRRORS[otherId];
  const selectedMarker = `-- PATCH: ${id}`;
  const otherMarker = `-- PATCH: ${otherId}`;
  if (text.includes(selectedMarker)) return { text, status: 'skipped', warnings: [] };

  const domainGuard = matchOnceRegex(text, /net\.domain\s*=/);
  if (!domainGuard.match) {
    return {
      text,
      status: 'failed',
      warnings: [replacementWarning('API Mirror: net.domain', { reason: domainGuard.reason })],
    };
  }
  const pingGuard = matchOnceRegex(text, /function net\.ping\([^)]*\)/);
  if (!pingGuard.match) {
    return {
      text,
      status: 'failed',
      warnings: [replacementWarning('API Mirror: net.ping', { reason: pingGuard.reason })],
    };
  }

  const switching = text.includes(otherMarker);
  const domainPattern = switching
    ? new RegExp(`\\t\\tlocal (?<local>var_\\d+_\\d+) = "${escapeRegex(other.domain)}" ${escapeRegex(otherMarker)}\\n`)
    : API_MIRROR_PATTERNS.domain;
  const pingPattern = switching
    ? new RegExp(`\\tlocal (?<local>var_\\d+_\\d+) = "${escapeRegex(other.ping)}" ${escapeRegex(otherMarker)}\\n`)
    : API_MIRROR_PATTERNS.ping;

  const domainResult = replaceOnceRegex(
    text,
    domainPattern,
    (match) => `\t\tlocal ${match.groups?.local} = "${selected.domain}" ${selectedMarker}\n`,
  );
  if (!domainResult.ok) {
    return { text, status: 'failed', warnings: [replacementWarning('API Mirror: net.domain', domainResult)] };
  }
  const pingResult = replaceOnceRegex(
    domainResult.text,
    pingPattern,
    (match) => `\tlocal ${match.groups?.local} = "${selected.ping}" ${selectedMarker}\n`,
  );
  if (!pingResult.ok) {
    return { text, status: 'failed', warnings: [replacementWarning('API Mirror: net.ping', pingResult)] };
  }
  return { text: pingResult.text, status: 'applied', warnings: [] };
}

const REMOVE_AO_DELAY_REPLACEMENTS: Record<KnownRegion, Replacement[]> = {
  arizonaPc: [
    {
      label: 'ao delay #1',
      anchor: '\t\tif os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n',
      replacement: '\t\tif false then -- PATCH: removeAoDelay\n',
    },
    {
      label: 'ao delay #2',
      anchor:
        '\tif var_936_0[1] == "/ao" and os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n',
      replacement: '\tif false then -- PATCH: removeAoDelay\n',
    },
  ],
  rodinaPc: [
    {
      label: 'ao delay #1',
      anchor:
        '\t\tif os.time() - var_0_24.ao.time < 180 and var_0_24.ao.sender ~= getMyNick(true, false) then\n',
      replacement: '\t\tif false then -- PATCH: removeAoDelay\n',
    },
    {
      label: 'ao delay #2',
      anchor:
        '\tif var_688_0[1] == "/ao" and os.time() - var_0_24.ao.time < 180 and var_0_24.ao.sender ~= getMyNick(true, false) then\n',
      replacement: '\tif false then -- PATCH: removeAoDelay\n',
    },
  ],
  arizonaMobile: [
    {
      label: 'ao delay #1',
      anchor: '\t\tif os.time() - var_0_77.ao.time < 180 and var_0_77.ao.sender ~= getMyNick() then\n',
      replacement: '\t\tif false then -- PATCH: removeAoDelay\n',
    },
    {
      label: 'ao delay #2',
      anchor:
        '\tif var_325_0[1] == "/ao" and os.time() - var_0_77.ao.time < 180 and var_0_77.ao.sender ~= getMyNick() then\n',
      replacement: '\tif false then -- PATCH: removeAoDelay\n',
    },
  ],
};

const IGNORE_LEVEL_CHECKS_REPLACEMENTS: Record<KnownRegion, Replacement[]> = {
  arizonaPc: [
    {
      label: 'level check spcarall',
      anchor:
        '\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n\n\t\tif not var_0_25.accept then\n',
      replacement:
        '\t\tif false then -- PATCH: ignoreLevelChecks\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n\n\t\tif not var_0_25.accept then\n',
    },
    {
      label: 'level check ambiz',
      anchor:
        'function var_0_131.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\n',
      replacement:
        'function var_0_131.cmd()\n\tif false then -- PATCH: ignoreLevelChecks\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\n',
    },
    {
      label: 'level check goh',
      anchor:
        '\telseif var_1059_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать дома с маппингом можно только с 5 уровня")\n\tend\n',
      replacement:
        '\telseif false then -- PATCH: ignoreLevelChecks\n\t\treturn chatError("Искать дома с маппингом можно только с 5 уровня")\n\tend\n',
    },
    {
      label: 'level check gob',
      anchor:
        '\telseif var_1060_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать бизнесы с маппингом можно только с 5 уровня")\n\tend\n',
      replacement:
        '\telseif false then -- PATCH: ignoreLevelChecks\n\t\treturn chatError("Искать бизнесы с маппингом можно только с 5 уровня")\n\tend\n',
    },
    {
      label: 'level check got',
      anchor:
        '\telseif var_1061_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать трейлеры с маппингом можно только с 5 уровня")\n\tend\n',
      replacement:
        '\telseif false then -- PATCH: ignoreLevelChecks\n\t\treturn chatError("Искать трейлеры с маппингом можно только с 5 уровня")\n\tend\n',
    },
  ],
  rodinaPc: [
    {
      label: 'level check spcarall',
      anchor:
        '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\n\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n',
      replacement:
        '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\t\t-- PATCH: ignoreLevelChecks\n',
    },
    {
      label: 'level check ambiz',
      anchor:
        'function ambiz.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\n',
      replacement: 'function ambiz.cmd()\n\t-- PATCH: ignoreLevelChecks\n',
    },
    {
      label: 'level check goh',
      anchor:
        '\t\tif quick.i.lvl < 3 then\n\t\t\treturn chatError("Команда доступна с 3-го уровня!")\n\t\tend\n\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_767_0) or 1\n\t\tcheck_hb.type = 1\n',
      replacement:
        '\t\t-- PATCH: ignoreLevelChecks\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_767_0) or 1\n\t\tcheck_hb.type = 1\n',
    },
    {
      label: 'level check gob',
      anchor:
        '\t\tif quick.i.lvl < 3 then\n\t\t\treturn chatError("Команда доступна с 3-го уровня!")\n\t\tend\n\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_768_0) or 1\n\t\tcheck_hb.type = 2\n',
      replacement:
        '\t\t-- PATCH: ignoreLevelChecks\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_768_0) or 1\n\t\tcheck_hb.type = 2\n',
    },
  ],
  arizonaMobile: [
    {
      label: 'level check spcarall',
      anchor:
        '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\n\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n',
      replacement:
        '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\t\t-- PATCH: ignoreLevelChecks\n',
    },
    {
      label: 'level check ambiz',
      anchor:
        'function var_0_96.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\n',
      replacement: 'function var_0_96.cmd()\n\t-- PATCH: ignoreLevelChecks\n',
    },
    {
      label: 'level check goh',
      anchor:
        '\telseif var_1231_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать дома с маппингом можно только с 5 уровня")\n\tend\n',
      replacement: '\t-- PATCH: ignoreLevelChecks\n\tend\n',
    },
    {
      label: 'level check gob',
      anchor:
        '\telseif var_1232_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать бизнесы с маппингом можно только с 5 уровня")\n\tend\n',
      replacement: '\t-- PATCH: ignoreLevelChecks\n\tend\n',
    },
    {
      label: 'level check got',
      anchor:
        '\telseif var_1233_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать трейлеры с маппингом можно только с 5 уровня")\n\tend\n',
      replacement: '\t-- PATCH: ignoreLevelChecks\n\tend\n',
    },
  ],
};

const BETA_CHANNEL_REPLACEMENTS: Record<KnownRegion, Replacement[]> = {
  arizonaPc: [
    {
      label: 'IS_BETA flag',
      anchor: '\nIS_BETA = false\n\nscript_name(',
      replacement: '\nIS_BETA = true -- PATCH: betaChannel\n\nscript_name(',
    },
    {
      label: 'beta auth gate',
      anchor: '\t\t\t\t\telseif IS_BETA then\n',
      replacement: '\t\t\t\t\telseif false then -- PATCH: betaChannel\n',
    },
  ],
  rodinaPc: [
    {
      label: 'BETA flag',
      anchor: '\nBETA = false\n\nscript_name(',
      replacement: '\nBETA = true -- PATCH: betaChannel\n\nscript_name(',
    },
    {
      label: 'beta auth gate',
      anchor: '\telseif BETA then\n',
      replacement: '\telseif false then -- PATCH: betaChannel\n',
    },
  ],
  arizonaMobile: [
    {
      label: 'BETA flag',
      anchor: '\nBETA = false\n\nscript_name(',
      replacement: '\nBETA = true -- PATCH: betaChannel\n\nscript_name(',
    },
  ],
};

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
    record('debugMode', result.status, result.warnings);
  }
  if (options.developerMode) {
    const result = applyDeveloperMode(text);
    text = result.text;
    record('developerMode', result.status, result.warnings);
  }
  if (options.casamode) {
    const result = applyCasaMode(text, region);
    text = result.text;
    record('casamode', result.status, result.warnings);
  }
  if (options.rakhmetMode) {
    const result = applyRakhmetMode(text, region);
    text = result.text;
    record('rakhmetMode', result.status, result.warnings);
  }
  if (options.updateRedirect) {
    const result = applyUpdateRedirect(text, region);
    text = result.text;
    record('updateRedirect', result.status, result.warnings);
  }
  if (options.disableUpdateCheck) {
    const result = applyReplacements(text, DISABLE_UPDATE_CHECK_REPLACEMENTS[region], '-- PATCH: disableUpdateCheck');
    text = result.text;
    record('disableUpdateCheck', result.status, result.warnings);
  }
  if (options.commandsBeforeAuth) {
    if (!/sampRegisterChatCommand/.test(text)) {
      record('commandsBeforeAuth', 'failed', ['commandsBeforeAuth: anchor not found (sampRegisterChatCommand)']);
    } else {
      const result = applyReplacements(text, COMMANDS_BEFORE_AUTH_REPLACEMENTS[region], '-- PATCH: commandsBeforeAuth');
      text = result.text;
      record('commandsBeforeAuth', result.status, result.warnings);
    }
  }
  if (options.ignoreDisabledCommands) {
    const result = applyIgnoreDisabledCommands(text, region);
    text = result.text;
    record('ignoreDisabledCommands', result.status, result.warnings);
  }
  if (options.ignoreServerOffline) {
    const result = applyIgnoreServerOffline(text, region);
    text = result.text;
    record('ignoreServerOffline', result.status, result.warnings);
  }
  if (options.apiMirrorTech && options.apiMirrorRu) {
    warnings.push('API Mirror: выберите только одно зеркало (.tech или .ru)');
  } else if (options.apiMirrorTech || options.apiMirrorRu) {
    const id = options.apiMirrorTech ? 'apiMirrorTech' : 'apiMirrorRu';
    const result = applyApiMirror(text, id);
    text = result.text;
    record(id, result.status, result.warnings);
  }
  if (options.removeAoDelay) {
    const result = applyReplacements(text, REMOVE_AO_DELAY_REPLACEMENTS[region], '-- PATCH: removeAoDelay');
    text = result.text;
    record('removeAoDelay', result.status, result.warnings);
  }
  if (options.ignoreLevelChecks) {
    const result = applyReplacements(text, IGNORE_LEVEL_CHECKS_REPLACEMENTS[region], '-- PATCH: ignoreLevelChecks');
    text = result.text;
    record('ignoreLevelChecks', result.status, result.warnings);
  }
  if (options.betaChannel) {
    const result = applyReplacements(text, BETA_CHANNEL_REPLACEMENTS[region], '-- PATCH: betaChannel');
    text = result.text;
    record('betaChannel', result.status, result.warnings);
  }

  return { source: text, applied, skipped, warnings };
}
