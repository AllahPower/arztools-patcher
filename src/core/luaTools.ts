export type OutlineKind = 'function' | 'local' | 'method' | 'marker';

export interface OutlineItem {
  id: string;
  label: string;
  params: string;
  kind: OutlineKind;
  line: number;
  from: number;
}

export interface MinimalChange {
  from: number;
  to: number;
  insert: string;
}

export interface LuaCompletionItem {
  label: string;
  type: 'keyword' | 'function' | 'variable' | 'namespace' | 'constant';
  detail?: string;
}

export function computeMinimalChange(oldText: string, newText: string): MinimalChange | null {
  if (oldText === newText) return null;
  const oldLen = oldText.length;
  const newLen = newText.length;
  const minLen = Math.min(oldLen, newLen);

  let start = 0;
  while (start < minLen && oldText.charCodeAt(start) === newText.charCodeAt(start)) {
    start++;
  }

  let oldEnd = oldLen;
  let newEnd = newLen;
  while (oldEnd > start && newEnd > start && oldText.charCodeAt(oldEnd - 1) === newText.charCodeAt(newEnd - 1)) {
    oldEnd--;
    newEnd--;
  }

  return {
    from: start,
    to: oldEnd,
    insert: newText.slice(start, newEnd),
  };
}

const FUNC_DECL_RE = /^(\s*)(local\s+)?function\s+([A-Za-z_][A-Za-z0-9_.:]*)\s*\(([^)]*)\)/;
const ASSIGN_FUNC_RE = /^(\s*)([A-Za-z_][A-Za-z0-9_.:]*)\s*=\s*function\s*\(([^)]*)\)/;
const MARKER_RE = /^--\s*(CASA_MODE_BEGIN|CASA_MODE_END|AdminRedirector|DEBUG_MODE)\b.*$/;

export function parseLuaOutline(text: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  if (!text) return items;

  let offset = 0;
  let lineNum = 1;
  const len = text.length;

  while (offset < len) {
    let nl = text.indexOf('\n', offset);
    if (nl === -1) nl = len;
    const rawLine = text.slice(offset, nl);
    const trimmed = rawLine.trimStart();

    if (trimmed.startsWith('function ') || trimmed.startsWith('local function ')) {
      const m = FUNC_DECL_RE.exec(rawLine);
      if (m) {
        const isLocal = Boolean(m[2]);
        const name = m[3];
        const params = m[4].trim();
        const kind: OutlineKind = isLocal ? 'local' : name.includes(':') || name.includes('.') ? 'method' : 'function';
        items.push({ id: `${lineNum}:${name}`, label: name, params, kind, line: lineNum, from: offset });
      }
    } else if (trimmed.startsWith('-- ')) {
      const m = MARKER_RE.exec(trimmed);
      if (m) {
        items.push({
          id: `${lineNum}:marker:${m[1]}`,
          label: m[0].replace(/^--\s*/, '').slice(0, 48),
          params: '',
          kind: 'marker',
          line: lineNum,
          from: offset,
        });
      }
    } else if (rawLine.includes('= function(') || rawLine.includes('= function (')) {
      const m = ASSIGN_FUNC_RE.exec(rawLine);
      if (m) {
        const name = m[2];
        const params = m[3].trim();
        items.push({
          id: `${lineNum}:${name}`,
          label: name,
          params,
          kind: name.includes(':') || name.includes('.') ? 'method' : 'function',
          line: lineNum,
          from: offset,
        });
      }
    }

    offset = nl + 1;
    lineNum++;
  }

  return items;
}

const IDENT_RE = /[A-Za-z_][A-Za-z0-9_]{2,}/g;

export function collectLocalIdentifiers(text: string, fromOffset: number, limit = 120): string[] {
  const windowRadius = 24000;
  const start = Math.max(0, fromOffset - windowRadius);
  const end = Math.min(text.length, fromOffset + windowRadius);
  const slice = text.slice(start, end);
  const seen = new Set<string>();
  const out: string[] = [];
  IDENT_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = IDENT_RE.exec(slice)) !== null) {
    const word = match[0];
    if (seen.has(word)) continue;
    seen.add(word);
    out.push(word);
    if (out.length >= limit) break;
  }
  return out;
}

export const LUA_STATIC_COMPLETIONS: LuaCompletionItem[] = [
  // Lua keywords
  ...['local', 'function', 'end', 'if', 'then', 'elseif', 'else', 'for', 'in', 'while', 'repeat', 'until', 'do', 'return', 'break', 'and', 'or', 'not', 'goto'].map(
    (label): LuaCompletionItem => ({ label, type: 'keyword' }),
  ),
  ...['true', 'false', 'nil'].map((label): LuaCompletionItem => ({ label, type: 'constant' })),

  // Core Lua / LuaJIT globals
  ...['require', 'pcall', 'xpcall', 'pairs', 'ipairs', 'next', 'select', 'type', 'tonumber', 'tostring', 'print', 'error', 'assert', 'setmetatable', 'getmetatable', 'rawget', 'rawset', 'rawequal', 'load', 'loadstring', 'unpack', 'collectgarbage'].map(
    (label): LuaCompletionItem => ({ label, type: 'function', detail: 'Lua' }),
  ),
  ...['string', 'table', 'math', 'os', 'io', 'bit', 'coroutine', 'debug', 'package'].map(
    (label): LuaCompletionItem => ({ label, type: 'namespace', detail: 'stdlib' }),
  ),

  // Common stdlib methods
  ...['string.format', 'string.gsub', 'string.find', 'string.match', 'string.gmatch', 'string.sub', 'string.lower', 'string.upper', 'string.len', 'table.insert', 'table.remove', 'table.concat', 'table.sort', 'math.floor', 'math.ceil', 'math.min', 'math.max', 'math.abs', 'os.time', 'os.clock', 'os.date', 'os.remove'].map(
    (label): LuaCompletionItem => ({ label, type: 'function', detail: 'stdlib' }),
  ),

  // MoonLoader / SAMP / arztools API
  { label: 'sampAddChatMessage', type: 'function', detail: 'SAMP' },
  { label: 'sampSendChat', type: 'function', detail: 'SAMP' },
  { label: 'sampRegisterChatCommand', type: 'function', detail: 'SAMP' },
  { label: 'sampUnregisterChatCommand', type: 'function', detail: 'SAMP' },
  { label: 'sampGetCurrentDialogId', type: 'function', detail: 'SAMP' },
  { label: 'sampGetPlayerNickname', type: 'function', detail: 'SAMP' },
  { label: 'sampGetPlayerIdByCharHandle', type: 'function', detail: 'SAMP' },
  { label: 'isSampLoaded', type: 'function', detail: 'SAMP' },
  { label: 'isSampAvailable', type: 'function', detail: 'SAMP' },
  { label: 'sampfuncsRegisterConsoleCommand', type: 'function', detail: 'SAMPFUNCS' },
  { label: 'lua_thread', type: 'namespace', detail: 'MoonLoader' },
  { label: 'lua_thread.create', type: 'function', detail: 'MoonLoader' },
  { label: 'wait', type: 'function', detail: 'MoonLoader' },
  { label: 'thisScript', type: 'function', detail: 'MoonLoader' },
  { label: 'getMoonloaderVersion', type: 'function', detail: 'MoonLoader' },
  { label: 'doesFileExist', type: 'function', detail: 'MoonLoader' },
  { label: 'doesDirectoryExist', type: 'function', detail: 'MoonLoader' },
  { label: 'getWorkingDirectory', type: 'function', detail: 'MoonLoader' },
  { label: 'script_name', type: 'function', detail: 'MoonLoader' },
  { label: 'script_author', type: 'function', detail: 'MoonLoader' },
  { label: 'script_version', type: 'function', detail: 'MoonLoader' },
  { label: 'script_version_number', type: 'function', detail: 'MoonLoader' },
  { label: 'script_url', type: 'function', detail: 'MoonLoader' },
  { label: 'script_properties', type: 'function', detail: 'MoonLoader' },
  { label: 'imgui', type: 'namespace', detail: 'lib' },
  { label: 'encoding', type: 'namespace', detail: 'lib' },
  { label: 'inicfg', type: 'namespace', detail: 'lib' },
  { label: 'memory', type: 'namespace', detail: 'lib' },
  { label: 'ffi', type: 'namespace', detail: 'LuaJIT' },
  { label: 'effil', type: 'namespace', detail: 'lib' },
  { label: 'cjson', type: 'namespace', detail: 'lib' },
  { label: 'vkeys', type: 'namespace', detail: 'lib' },
  { label: 'asyncHttpRequest', type: 'function', detail: 'arztools' },
  { label: 'OpenURL', type: 'function', detail: 'arztools' },
  { label: 'encodeJson', type: 'function', detail: 'arztools' },
  { label: 'decodeJson', type: 'function', detail: 'arztools' },
  { label: 'chatError', type: 'function', detail: 'arztools' },
  { label: 'chatDebug', type: 'function', detail: 'arztools' },
  { label: 'is_developer', type: 'function', detail: 'arztools' },
  { label: 'DEBUG_MODE', type: 'variable', detail: 'patch' },
  { label: 'IS_BETA', type: 'variable', detail: 'arztools' },
  { label: 'AdminRedirector', type: 'variable', detail: 'patch' },
];
