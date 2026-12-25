import { describe, expect, it } from 'vitest';
import { parseBytecodeHeader } from '../src/core/decompiler';
import {
  applyPatches,
  DEFAULT_PATCH_OPTIONS,
  detectSourceRegion,
  normalizePatchOptions,
  PATCH_DESCRIPTIONS,
  PATCH_LABELS,
  PATCH_ORDER,
  parseScriptVersion,
  type PatchId,
  type PatchOptions,
} from '../src/core/patcher';

describe('detectSourceRegion', () => {
  it('detects the region marker', () => {
    expect(detectSourceRegion('x arizona_pc y')).toBe('arizonaPc');
    expect(detectSourceRegion('x rodina_pc y')).toBe('rodinaPc');
    expect(detectSourceRegion('x arizona_mobile y')).toBe('arizonaMobile');
    expect(detectSourceRegion('x')).toBe('unknown');
  });
});

describe('parseScriptVersion', () => {
  it('reads script_version', () => {
    expect(parseScriptVersion('script_version("1.36.2")')).toBe('1.36.2');
    expect(parseScriptVersion('script_version("1.9.1")')).toBe('1.9.1');
  });

  it('cleans the mobile format string', () => {
    expect(parseScriptVersion('script_version(("1.7.11 %s"):format(BETA and "Beta" or "Release"))')).toBe('1.7.11');
  });

  it('falls back to script_version_number', () => {
    expect(parseScriptVersion('script_version_number(204)')).toBe('build 204');
    expect(parseScriptVersion('nothing')).toBeNull();
  });
});

describe('patch defaults and labels', () => {
  it('keeps Admin Redirector off by default', () => {
    expect(DEFAULT_PATCH_OPTIONS.rakhmetMode).toBe(false);
    expect(DEFAULT_PATCH_OPTIONS.casamode).toBe(true);
    expect(DEFAULT_PATCH_OPTIONS.updateRedirect).toBe(true);
    expect(PATCH_LABELS.casamode).toBe('Offline Mode');
    expect(PATCH_LABELS.rakhmetMode).toBe('Admin Redirector');
    expect(PATCH_LABELS.updateRedirect).toBe('Update Redirect');
  });

  it('replaces the legacy RakhmetMode print with a silent global', () => {
    const legacy = 'arizona_pc\nprint("[RakhmetMode.Admin] " .. arg_909_1)';
    const result = applyPatches(legacy, {
      ...DEFAULT_PATCH_OPTIONS,
      rakhmetMode: true,
      casamode: false,
      debugMode: false,
      developerMode: false,
      updateRedirect: false,
    });
    expect(result.applied).toEqual(['rakhmetMode']);
    expect(result.source).toBe('arizona_pc\nAdminRedirector = arg_909_1');
  });

  it('adds the silent Admin Redirector block', () => {
    const anchor =
      'arizona_pc\nfunction var_0_23.onServerMessage(arg_909_0, arg_909_1)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n';
    const result = applyPatches(anchor, {
      ...DEFAULT_PATCH_OPTIONS,
      rakhmetMode: true,
      casamode: false,
      debugMode: false,
      developerMode: false,
      updateRedirect: false,
    });
    expect(result.applied).toEqual(['rakhmetMode']);
    expect(result.source).toContain('AdminRedirector = arg_909_1');
    expect(result.source).not.toContain('print(');
  });

  it('enables debug mode for Rodina and Mobile', () => {
    const rodina = applyPatches('rodina_pc\nvar_0_24.debug = BETA\n', {
      ...DEFAULT_PATCH_OPTIONS,
      casamode: false,
      developerMode: false,
      rakhmetMode: false,
      updateRedirect: false,
    });
    expect(rodina.applied).toEqual(['debugMode']);
    expect(rodina.source).toContain('var_0_24.debug = true\nDEBUG_MODE = true');

    const mobile = applyPatches('arizona_mobile\nvar_0_77.debug = BETA\n', {
      ...DEFAULT_PATCH_OPTIONS,
      casamode: false,
      developerMode: false,
      rakhmetMode: false,
      updateRedirect: false,
    });
    expect(mobile.applied).toEqual(['debugMode']);
    expect(mobile.source).toContain('var_0_77.debug = true');
  });

  it('makes is_developer return true for every region', () => {
    const source =
      'arizona_pc\nsetmetatable(is_developer, {\n\t__call = function(arg_96_0, arg_96_1)\n\t\treturn arg_96_0[arg_96_1 or getMyNick()] ~= nil\n\tend\n})';
    const result = applyPatches(source, {
      ...DEFAULT_PATCH_OPTIONS,
      casamode: false,
      debugMode: false,
      rakhmetMode: false,
      updateRedirect: false,
    });
    expect(result.applied).toEqual(['developerMode']);
    expect(result.source).toContain('\t\treturn true\n');
  });

  it('fails closed when the source region is unknown', () => {
    const result = applyPatches('print("x")', { ...DEFAULT_PATCH_OPTIONS, rakhmetMode: true });
    expect(result.applied).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('reads FR2 and BITOP flags from the bytecode header', () => {
    const header = parseBytecodeHeader(new Uint8Array([0x1b, 0x4c, 0x4a, 0x02, 0x1a]));
    expect(header.valid).toBe(true);
    expect(header.fr2).toBe(true);
    expect(header.bitop).toBe(true);
  });

  it('redirects the in-game update button for Rodina and Mobile', () => {
    const rodina = applyPatches(
      'rodina_pc\nfunction update.download()\n\tlocal var_479_0 = "UPDATE-DOWNLOAD"\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_8.Button(var_0_23("Установить обновление##update"), var_0_8.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n\n\t\t\tOpenURL(update.link)\n',
      {
        ...DEFAULT_PATCH_OPTIONS,
        casamode: false,
        debugMode: false,
        developerMode: false,
        rakhmetMode: false,
      },
    );
    expect(rodina.applied).toEqual(['updateRedirect']);
    expect(rodina.source).toContain('OpenURL("https://allahpower.github.io/arztools-patcher/?download=rodinaPc")');

    const mobile = applyPatches(
      'arizona_mobile\nfunction update.download()\n\twin.main[0] = false\nend\n\nnet.my_ip = {\n}\n\n\telseif var_0_3.Button(var_0_13("Установить обновление##update"), var_0_3.ImVec2(250, 25)) then\n\t\tupdate.download()\n\n\t\tupdate._go = true\n\tend\n',
      {
        ...DEFAULT_PATCH_OPTIONS,
        casamode: false,
        debugMode: false,
        developerMode: false,
        rakhmetMode: false,
      },
    );
    expect(mobile.applied).toEqual(['updateRedirect']);
    expect(mobile.source).toContain('OpenURL("https://allahpower.github.io/arztools-patcher/?download=arizonaMobile")');
  });
});

const OFF: PatchOptions = {
  debugMode: false,
  developerMode: false,
  casamode: false,
  rakhmetMode: false,
  updateRedirect: false,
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

function withPatch(id: PatchId, extra: Partial<PatchOptions> = {}): PatchOptions {
  return { ...OFF, [id]: true, ...extra };
}

const pcLevelSource =
  'arizona_pc\n' +
  '\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n\n\t\tif not var_0_25.accept then\n\t\tend\n' +
  'function var_0_131.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\nend\n' +
  '\telseif var_1059_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать дома с маппингом можно только с 5 уровня")\n\tend\n' +
  '\telseif var_1060_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать бизнесы с маппингом можно только с 5 уровня")\n\tend\n' +
  '\telseif var_1061_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать трейлеры с маппингом можно только с 5 уровня")\n\tend\n';

const rodinaLevelSource =
  'rodina_pc\n' +
  '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\n\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n' +
  'function ambiz.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\nend\n' +
  '\t\tif quick.i.lvl < 3 then\n\t\t\treturn chatError("Команда доступна с 3-го уровня!")\n\t\tend\n\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_767_0) or 1\n\t\tcheck_hb.type = 1\n' +
  '\t\tif quick.i.lvl < 3 then\n\t\t\treturn chatError("Команда доступна с 3-го уровня!")\n\t\tend\n\n\t\tcheck_hb.state = true\n\t\tcheck_hb.id = tonumber(arg_768_0) or 1\n\t\tcheck_hb.type = 2\n';

const mobileLevelSource =
  'arizona_mobile\n' +
  '\t\tif SPCARALL_PROC ~= nil and not SPCARALL_PROC.dead then\n\t\t\tchatInfo("Спавн транспорта отменён!")\n\t\t\tSPCARALL_PROC:terminate()\n\n\t\t\treturn nil\n\t\tend\n\n\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n' +
  'function var_0_96.cmd()\n\tif quick.i.lvl < 4 then\n\t\treturn chatError("Доступно только с 4 уровня!")\n\tend\nend\n' +
  '\telseif var_1231_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать дома с маппингом можно только с 5 уровня")\n\tend\n' +
  '\telseif var_1232_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать бизнесы с маппингом можно только с 5 уровня")\n\tend\n' +
  '\telseif var_1233_0 == 1 and quick.i.lvl < 5 then\n\t\treturn chatError("Искать трейлеры с маппингом можно только с 5 уровня")\n\tend\n';

describe('new patch defaults and normalization', () => {
  it('keeps all new patches off by default', () => {
    const newIds: PatchId[] = [
      'disableUpdateCheck',
      'ignoreDisabledCommands',
      'ignoreServerOffline',
      'commandsBeforeAuth',
      'apiMirrorTech',
      'apiMirrorRu',
      'removeAoDelay',
      'ignoreLevelChecks',
      'betaChannel',
    ];
    for (const id of newIds) expect(DEFAULT_PATCH_OPTIONS[id]).toBe(false);
  });

  it('keeps labels, descriptions, defaults, and order in sync', () => {
    const ids = Object.keys(DEFAULT_PATCH_OPTIONS).sort();
    expect(Object.keys(PATCH_LABELS).sort()).toEqual(ids);
    expect(Object.keys(PATCH_DESCRIPTIONS).sort()).toEqual(ids);
    expect([...PATCH_ORDER].sort()).toEqual(ids);
    expect(new Set(PATCH_ORDER).size).toBe(PATCH_ORDER.length);
  });

  it('normalizes old saved state and mirror conflicts', () => {
    expect(normalizePatchOptions(null)).toEqual(DEFAULT_PATCH_OPTIONS);
    const old = normalizePatchOptions({
      debugMode: true,
      developerMode: true,
      casamode: true,
      rakhmetMode: false,
      updateRedirect: true,
    });
    expect(old.disableUpdateCheck).toBe(false);
    expect(old.betaChannel).toBe(false);
    const both = normalizePatchOptions({ apiMirrorTech: true, apiMirrorRu: true });
    expect(both.apiMirrorTech).toBe(true);
    expect(both.apiMirrorRu).toBe(false);
    const invalid = normalizePatchOptions({ debugMode: 'yes' as unknown as boolean });
    expect(invalid.debugMode).toBe(DEFAULT_PATCH_OPTIONS.debugMode);
  });
});

describe('disableUpdateCheck', () => {
  it('disables update.check and arzt.reupdate on Arizona PC', () => {
    const source =
      'arizona_pc\nfunction update.check()\n\tlocal var_639_0 = "UPDATE-CHECK"\nend\n\n\tsampfuncsRegisterConsoleCommand("arzt.reupdate", function()\n\t\tupdate.win.v = true\n\tend)\n';
    const result = applyPatches(source, withPatch('disableUpdateCheck'));
    expect(result.applied).toEqual(['disableUpdateCheck']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('function update.check()\n\tdo return end -- PATCH: disableUpdateCheck');
    expect(result.source).toContain('update.win.v = false -- PATCH: disableUpdateCheck');
    const second = applyPatches(result.source, withPatch('disableUpdateCheck'));
    expect(second.applied).toEqual([]);
    expect(second.skipped).toEqual(['disableUpdateCheck']);
    expect(second.source).toBe(result.source);
  });

  it('disables update.check on Rodina and Mobile', () => {
    const rodina = applyPatches('rodina_pc\nfunction update.check()\nend\n', withPatch('disableUpdateCheck'));
    expect(rodina.applied).toEqual(['disableUpdateCheck']);
    expect(rodina.source).toContain('function update.check()\n\tdo return end -- PATCH: disableUpdateCheck');
    const mobile = applyPatches(
      'arizona_mobile\nfunction update.check(arg_247_0)\n\tupdate.exist = nil\nend\n',
      withPatch('disableUpdateCheck'),
    );
    expect(mobile.applied).toEqual(['disableUpdateCheck']);
    expect(mobile.source).toContain('function update.check(arg_247_0)\n\tdo return end -- PATCH: disableUpdateCheck');
  });
});

describe('ignoreDisabledCommands', () => {
  it('neutralizes the PC disabled_commands check', () => {
    const source =
      'arizona_pc\n\t\t\t\telseif table.contain(var_0_25.disabled_commands, arg_1000_0) then\n\t\t\t\t\treturn chatError("Команда временно отключена разработчиками!")\n\t\t\t\tend\n';
    const result = applyPatches(source, withPatch('ignoreDisabledCommands'));
    expect(result.applied).toEqual(['ignoreDisabledCommands']);
    expect(result.source).toContain('elseif false then -- PATCH: ignoreDisabledCommands');
  });

  it('skips Rodina and Mobile where the check does not exist', () => {
    const rodina = applyPatches('rodina_pc\nprint("x")\n', withPatch('ignoreDisabledCommands'));
    expect(rodina.skipped).toEqual(['ignoreDisabledCommands']);
    expect(rodina.warnings).toEqual([]);
    const mobile = applyPatches('arizona_mobile\nprint("x")\n', withPatch('ignoreDisabledCommands'));
    expect(mobile.skipped).toEqual(['ignoreDisabledCommands']);
    expect(mobile.warnings).toEqual([]);
  });
});

describe('ignoreServerOffline', () => {
  it('removes the casamode server_forced block', () => {
    const source =
      'arizona_pc\nfunction checkOffline()\n-- CASA_MODE_BEGIN\n\t\t\tif var_637_0.arizona_pc.status == true then\n\t\t\t\tvar_0_25.casa.server_forced = true\n\t\t\t\tvar_0_25.casa.fail(var_637_0.arizona_pc.info or "Server maintenance", false)\n\t\t\tend\n';
    const result = applyPatches(source, withPatch('ignoreServerOffline'));
    expect(result.applied).toEqual(['ignoreServerOffline']);
    expect(result.source).not.toContain('casa.server_forced = true');
    expect(result.source).toContain('-- PATCH: ignoreServerOffline');
  });

  it('sets offline.state to false when casamode is off', () => {
    const source =
      'arizona_pc\nfunction checkOffline()\n\t\t\tvar_0_25.offline.state = var_637_0.arizona_pc.status == true\n';
    const result = applyPatches(source, withPatch('ignoreServerOffline'));
    expect(result.applied).toEqual(['ignoreServerOffline']);
    expect(result.source).toContain('var_0_25.offline.state = false -- PATCH: ignoreServerOffline');
  });

  it('runs after casamode and keeps manual /casamode', () => {
    const source =
      'arizona_pc\nfunction checkOffline()\n-- CASA_MODE_BEGIN\n\t\t\tif var_637_0.arizona_pc.status == true then\n\t\t\t\tvar_0_25.casa.server_forced = true\n\t\t\t\tvar_0_25.casa.fail(var_637_0.arizona_pc.info or "Server maintenance", false)\n\t\t\tend\n';
    const result = applyPatches(source, withPatch('ignoreServerOffline', { casamode: true }));
    expect(result.warnings).toEqual([]);
    expect(result.applied).toContain('ignoreServerOffline');
    expect(result.skipped).toContain('casamode');
  });

  it('removes the casamode server_forced block on Rodina and Mobile', () => {
    const rodina = applyPatches(
      'rodina_pc\nfunction checkOffline()\n-- CASA_MODE_BEGIN\n\t\t\tif var_474_0.rodina_pc.status == true then\n\t\t\t\tvar_0_24.casa.server_forced = true\n\t\t\t\tvar_0_24.casa.fail(var_474_0.rodina_pc.info or "Server maintenance", false)\n\t\t\tend\n',
      withPatch('ignoreServerOffline'),
    );
    expect(rodina.applied).toEqual(['ignoreServerOffline']);
    const mobile = applyPatches(
      'arizona_mobile\nfunction checkOffline()\n-- CASA_MODE_BEGIN\n\t\t\tif var_1195_0.arizona_mobile.status == true then\n\t\t\t\tvar_0_77.casa.server_forced = true\n\t\t\t\tvar_0_77.casa.fail(var_1195_0.arizona_mobile.status_info or "Server maintenance", false)\n\t\t\tend\n',
      withPatch('ignoreServerOffline'),
    );
    expect(mobile.applied).toEqual(['ignoreServerOffline']);
  });
});

describe('commandsBeforeAuth', () => {
  it('bypasses the PC auth wrapper while preserving disabled_commands', () => {
    const source =
      'arizona_pc\nfunction sampRegisterChatCommand(arg_1, arg_2, arg_3)\n\t\t\t\tif net.auth.status ~= net.auth_state.success then\n\t\t\t\t\tif net.auth.win.v then\n\t\t\t\t\t\treturn chatError("Для начала авторизуйтесь в Arizona Tools!")\n\t\t\t\t\tend\n\t\t\t\telseif table.contain(var_0_25.disabled_commands, arg_1000_0) then\n\t\t\t\t\treturn chatError("Команда временно отключена разработчиками!")\n\t\t\t\tend\n';
    const result = applyPatches(source, withPatch('commandsBeforeAuth'));
    expect(result.applied).toEqual(['commandsBeforeAuth']);
    expect(result.source).toContain('if false then -- PATCH: commandsBeforeAuth');
    expect(result.source).toContain('elseif table.contain(var_0_25.disabled_commands, arg_1000_0) then');
  });

  it('bypasses the Rodina and Mobile auth wrappers', () => {
    const rodina = applyPatches(
      'rodina_pc\nfunction sampRegisterChatCommand(arg_1, arg_2, arg_3)\n\t\t\tif net.auth.status ~= net.auth_state.success and not arg_733_2 then\n',
      withPatch('commandsBeforeAuth'),
    );
    expect(rodina.applied).toEqual(['commandsBeforeAuth']);
    expect(rodina.source).toContain('if false then -- PATCH: commandsBeforeAuth');
    const mobile = applyPatches(
      'arizona_mobile\nfunction sampRegisterChatCommand(arg_1, arg_2, arg_3)\n\t\t\tif net.auth.status ~= net.auth_state.success and not arg_819_2 then\n',
      withPatch('commandsBeforeAuth'),
    );
    expect(mobile.applied).toEqual(['commandsBeforeAuth']);
    expect(mobile.source).toContain('if false then -- PATCH: commandsBeforeAuth');
  });
});

describe('apiMirror', () => {
  const pcSource =
    'arizona_pc\nnet.domain = {}\nfunction net.ping(arg_274_0, arg_274_1)\n\t\tlocal var_273_1 = var_0_25.region.v == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_274_0 = arg_274_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n';

  it('forces .tech on Arizona PC', () => {
    const result = applyPatches(pcSource, withPatch('apiMirrorTech'));
    expect(result.applied).toEqual(['apiMirrorTech']);
    expect(result.source).toContain('local var_273_1 = "https://api.arztools.tech" -- PATCH: apiMirrorTech');
    expect(result.source).toContain('local var_274_0 = "https://api.arztools.tech/generate_204" -- PATCH: apiMirrorTech');
  });

  it('forces .ru on Rodina and Mobile', () => {
    const rodina = applyPatches(
      'rodina_pc\nnet.domain = {}\nfunction net.ping(arg_213_0, arg_213_1)\n\t\tlocal var_212_1 = var_0_24.region.v == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_213_0 = arg_213_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n',
      withPatch('apiMirrorRu'),
    );
    expect(rodina.applied).toEqual(['apiMirrorRu']);
    expect(rodina.source).toContain('local var_212_1 = "https://api.arztools.ru" -- PATCH: apiMirrorRu');
    const mobile = applyPatches(
      'arizona_mobile\nnet.domain = {}\nfunction net.ping(arg_226_0, arg_226_1)\n\t\tlocal var_192_1 = var_0_77.region[0] == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_226_0 = arg_226_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n',
      withPatch('apiMirrorRu'),
    );
    expect(mobile.applied).toEqual(['apiMirrorRu']);
    expect(mobile.source).toContain('local var_192_1 = "https://api.arztools.ru" -- PATCH: apiMirrorRu');
  });

  it('switches mirrors and rejects both enabled', () => {
    const tech = applyPatches(pcSource, withPatch('apiMirrorTech'));
    const switched = applyPatches(tech.source, withPatch('apiMirrorRu'));
    expect(switched.applied).toEqual(['apiMirrorRu']);
    expect(switched.source).toContain('https://api.arztools.ru/generate_204');
    expect(switched.source).not.toContain('-- PATCH: apiMirrorTech');
    const conflict = applyPatches(pcSource, { ...OFF, apiMirrorTech: true, apiMirrorRu: true });
    expect(conflict.applied).toEqual([]);
    expect(conflict.warnings.length).toBeGreaterThan(0);
    expect(conflict.source).toBe(pcSource);
  });
});

describe('removeAoDelay', () => {
  it('removes both local checks on Arizona PC', () => {
    const source =
      'arizona_pc\n\t\tif os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n\t\t\treturn nil\n\t\tend\n\tif var_936_0[1] == "/ao" and os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n\t\treturn false\n\tend\n';
    const result = applyPatches(source, withPatch('removeAoDelay'));
    expect(result.applied).toEqual(['removeAoDelay']);
    expect(result.source).toContain('\t\tif false then -- PATCH: removeAoDelay');
    expect(result.source).toContain('\tif false then -- PATCH: removeAoDelay');
  });

  it('removes both local checks on Rodina and Mobile', () => {
    const rodina = applyPatches(
      'rodina_pc\n\t\tif os.time() - var_0_24.ao.time < 180 and var_0_24.ao.sender ~= getMyNick(true, false) then\n\t\t\treturn nil\n\t\tend\n\tif var_688_0[1] == "/ao" and os.time() - var_0_24.ao.time < 180 and var_0_24.ao.sender ~= getMyNick(true, false) then\n\t\treturn false\n\tend\n',
      withPatch('removeAoDelay'),
    );
    expect(rodina.applied).toEqual(['removeAoDelay']);
    const mobile = applyPatches(
      'arizona_mobile\n\t\tif os.time() - var_0_77.ao.time < 180 and var_0_77.ao.sender ~= getMyNick() then\n\t\t\treturn nil\n\t\tend\n\tif var_325_0[1] == "/ao" and os.time() - var_0_77.ao.time < 180 and var_0_77.ao.sender ~= getMyNick() then\n\t\treturn false\n\tend\n',
      withPatch('removeAoDelay'),
    );
    expect(mobile.applied).toEqual(['removeAoDelay']);
  });

  it('fails closed when one check is missing', () => {
    const source =
      'arizona_pc\n\t\tif os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n\t\t\treturn nil\n\t\tend\n';
    const result = applyPatches(source, withPatch('removeAoDelay'));
    expect(result.applied).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.source).toBe(source);
  });
});

describe('ignoreLevelChecks', () => {
  it('removes the five PC checks', () => {
    const result = applyPatches(pcLevelSource, withPatch('ignoreLevelChecks'));
    expect(result.applied).toEqual(['ignoreLevelChecks']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('if false then -- PATCH: ignoreLevelChecks');
    expect(result.source).toContain('elseif false then -- PATCH: ignoreLevelChecks');
  });

  it('removes the Rodina and Mobile checks', () => {
    const rodina = applyPatches(rodinaLevelSource, withPatch('ignoreLevelChecks'));
    expect(rodina.applied).toEqual(['ignoreLevelChecks']);
    expect(rodina.warnings).toEqual([]);
    const mobile = applyPatches(mobileLevelSource, withPatch('ignoreLevelChecks'));
    expect(mobile.applied).toEqual(['ignoreLevelChecks']);
    expect(mobile.warnings).toEqual([]);
  });

  it('fails closed when one anchor is missing', () => {
    const source =
      'arizona_pc\n\t\tif quick.i.lvl < 4 then\n\t\t\treturn chatError("Доступно только с 4 уровня!")\n\t\tend\n\n\t\tif not var_0_25.accept then\n';
    const result = applyPatches(source, withPatch('ignoreLevelChecks'));
    expect(result.applied).toEqual([]);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.source).toBe(source);
  });
});

describe('betaChannel', () => {
  it('enables beta and bypasses the PC auth gate', () => {
    const source =
      'arizona_pc\n\nIS_BETA = false\n\nscript_name("Arizona Tools")\n\t\t\t\t\telseif IS_BETA then\n';
    const result = applyPatches(source, withPatch('betaChannel'));
    expect(result.applied).toEqual(['betaChannel']);
    expect(result.source).toContain('IS_BETA = true -- PATCH: betaChannel');
    expect(result.source).toContain('elseif false then -- PATCH: betaChannel');
  });

  it('enables beta and bypasses the Rodina auth gate', () => {
    const source = 'rodina_pc\n\nBETA = false\n\nscript_name("Arizona Tools")\n\telseif BETA then\n';
    const result = applyPatches(source, withPatch('betaChannel'));
    expect(result.applied).toEqual(['betaChannel']);
    expect(result.source).toContain('BETA = true -- PATCH: betaChannel');
    expect(result.source).toContain('elseif false then -- PATCH: betaChannel');
  });

  it('enables beta on Mobile without touching the undefined IS_BETA gate', () => {
    const source = 'arizona_mobile\n\nBETA = false\n\nscript_name("Arizona Tools")\n';
    const result = applyPatches(source, withPatch('betaChannel'));
    expect(result.applied).toEqual(['betaChannel']);
    expect(result.source).toContain('BETA = true -- PATCH: betaChannel');
  });
});

describe('new patch interactions', () => {
  it('applies updateRedirect and disableUpdateCheck together', () => {
    const source =
      'arizona_pc\nfunction update.check()\nend\n\n\tsampfuncsRegisterConsoleCommand("arzt.reupdate", function()\n\t\tupdate.win.v = true\n\tend)\nfunction update.download()\n\tlocal var_1 = 1\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n\n\t\t\tOpenURL(update.link)\n';
    const result = applyPatches(source, withPatch('disableUpdateCheck', { updateRedirect: true }));
    expect(result.warnings).toEqual([]);
    expect(result.applied).toContain('disableUpdateCheck');
    expect(result.applied).toContain('updateRedirect');
  });

  it('applies debugMode and betaChannel together', () => {
    const source =
      'arizona_pc\nDEBUG_MODE = IS_BETA == true\n\nIS_BETA = false\n\nscript_name("Arizona Tools")\n\t\t\t\t\telseif IS_BETA then\n';
    const result = applyPatches(source, withPatch('betaChannel', { debugMode: true }));
    expect(result.warnings).toEqual([]);
    expect(result.applied).toContain('debugMode');
    expect(result.applied).toContain('betaChannel');
    expect(result.source).toContain('DEBUG_MODE = true');
    expect(result.source).toContain('IS_BETA = true -- PATCH: betaChannel');
  });

  it('applies commandsBeforeAuth and ignoreDisabledCommands together on PC', () => {
    const source =
      'arizona_pc\nfunction sampRegisterChatCommand(arg_1, arg_2, arg_3)\n\t\t\t\tif net.auth.status ~= net.auth_state.success then\n\t\t\t\t\tif net.auth.win.v then\n\t\t\t\t\t\treturn chatError("Для начала авторизуйтесь в Arizona Tools!")\n\t\t\t\t\tend\n\t\t\t\telseif table.contain(var_0_25.disabled_commands, arg_1000_0) then\n\t\t\t\t\treturn chatError("Команда временно отключена разработчиками!")\n\t\t\t\tend\n';
    const result = applyPatches(source, withPatch('commandsBeforeAuth', { ignoreDisabledCommands: true }));
    expect(result.warnings).toEqual([]);
    expect(result.applied).toContain('commandsBeforeAuth');
    expect(result.applied).toContain('ignoreDisabledCommands');
    expect(result.source).toContain('if false then -- PATCH: commandsBeforeAuth');
    expect(result.source).toContain('elseif false then -- PATCH: ignoreDisabledCommands');
  });

  it('applies removeAoDelay and ignoreLevelChecks together on PC', () => {
    const source =
      pcLevelSource +
      '\t\tif os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n\t\t\treturn nil\n\t\tend\n\tif var_936_0[1] == "/ao" and os.time() - var_0_25.ao.time < 180 and var_0_25.ao.sender ~= SELF_NICK then\n\t\treturn false\n\tend\n';
    const result = applyPatches(source, withPatch('removeAoDelay', { ignoreLevelChecks: true }));
    expect(result.warnings).toEqual([]);
    expect(result.applied).toContain('removeAoDelay');
    expect(result.applied).toContain('ignoreLevelChecks');
  });
});

describe('anchor robustness', () => {
  function renumber(source: string, offset = 1000): string {
    return source.replace(
      /\b(var|arg)_(\d+)_(\d+)\b/g,
      (_match: string, kind: string, a: string, b: string) =>
        `${kind}_${Number(a) + offset}_${Number(b) + offset}`,
    );
  }

  it('substitutes captured variable names for renumbered RakhmetMode anchors', () => {
    const source = renumber(
      'arizona_pc\nfunction var_0_23.onServerMessage(arg_909_0, arg_909_1)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n',
    );
    const result = applyPatches(source, withPatch('rakhmetMode'));
    expect(result.applied).toEqual(['rakhmetMode']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('function var_1000_1023.onServerMessage(arg_1909_1000, arg_1909_1001)');
    expect(result.source).toContain('AdminRedirector = arg_1909_1001');
    expect(result.source).not.toContain('var_0_23');
    expect(result.source).not.toContain('arg_909_1');
  });

  it('substitutes captured button variables for renumbered Update Redirect anchors', () => {
    const source = renumber(
      'arizona_pc\nfunction update.download()\n\tlocal var_1 = 1\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n\n\t\t\tOpenURL(update.link)\n',
    );
    const result = applyPatches(source, withPatch('updateRedirect'));
    expect(result.applied).toEqual(['updateRedirect']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain(
      'if var_1000_1007.Button(var_1000_1024("Установить обновление##update"), var_1000_1007.ImVec2(250, 25)) then',
    );
    expect(result.source).toContain('OpenURL("https://allahpower.github.io/arztools-patcher/?download=arizonaPc")');
    expect(result.source).not.toContain('var_0_7');
    expect(result.source).not.toContain('var_0_24');
  });

  it('substitutes the captured state variable for renumbered debugMode anchors', () => {
    const source = renumber('rodina_pc\nvar_0_24.debug = BETA\nvar_0_24.pClick = nil\n');
    const result = applyPatches(source, withPatch('debugMode'));
    expect(result.applied).toEqual(['debugMode']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('var_1000_1024.debug = true\nDEBUG_MODE = true');
    expect(result.source).not.toContain('var_0_24');
  });

  it('skips PC debug mode only at the top-level flag', () => {
    const patched = applyPatches('arizona_pc\nDEBUG_MODE = true\nGLOBAL_DELAY = 1200\n', withPatch('debugMode'));
    expect(patched.skipped).toEqual(['debugMode']);
    const unrelated = applyPatches('arizona_pc\nDEBUG_MODE = true\n', withPatch('debugMode'));
    expect(unrelated.applied).toEqual([]);
    expect(unrelated.warnings.length).toBeGreaterThan(0);
  });

  it('substitutes captured local variables for renumbered API Mirror anchors', () => {
    const source = renumber(
      'arizona_pc\nnet.domain = {}\nfunction net.ping(arg_274_0, arg_274_1)\n\t\tlocal var_273_1 = var_0_25.region.v == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_274_0 = arg_274_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n',
    );
    const result = applyPatches(source, withPatch('apiMirrorTech'));
    expect(result.applied).toEqual(['apiMirrorTech']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('local var_1273_1001 = "https://api.arztools.tech" -- PATCH: apiMirrorTech');
    expect(result.source).toContain(
      'local var_1274_1000 = "https://api.arztools.tech/generate_204" -- PATCH: apiMirrorTech',
    );
    expect(result.source).not.toContain('var_273_1');
    expect(result.source).not.toContain('var_274_0');
  });

  it('substitutes captured function and argument names for renumbered level checks', () => {
    const source = renumber(pcLevelSource);
    const result = applyPatches(source, withPatch('ignoreLevelChecks'));
    expect(result.applied).toEqual(['ignoreLevelChecks']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain('function var_1000_1131.cmd()');
    expect(result.source).toContain('if not var_1000_1025.accept then');
    expect(result.source).toContain('if false then -- PATCH: ignoreLevelChecks');
    expect(result.source).toContain('elseif false then -- PATCH: ignoreLevelChecks');
    expect(result.source).not.toContain('var_0_131');
    expect(result.source).not.toContain('var_1059_0');
  });

  it('preserves extra and missing arguments in update.check', () => {
    const extra = applyPatches(
      'arizona_pc\nfunction update.check(arg_extra)\nend\n\n\tsampfuncsRegisterConsoleCommand("arzt.reupdate", function()\n\t\tupdate.win.v = true\n\tend)\n',
      withPatch('disableUpdateCheck'),
    );
    expect(extra.applied).toEqual(['disableUpdateCheck']);
    expect(extra.source).toContain('function update.check(arg_extra)\n\tdo return end -- PATCH: disableUpdateCheck');

    const missing = applyPatches('arizona_mobile\nfunction update.check()\nend\n', withPatch('disableUpdateCheck'));
    expect(missing.applied).toEqual(['disableUpdateCheck']);
    expect(missing.source).toContain('function update.check()\n\tdo return end -- PATCH: disableUpdateCheck');
  });

  it('preserves extra arguments in update.download and its call', () => {
    const source =
      'arizona_pc\nfunction update.download(arg_extra)\n\tlocal var_1 = 1\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.download(arg_extra)\n\n\t\t\tupdate.process = true\n\t\tend\n\n\t\t\tOpenURL(update.link)\n';
    const result = applyPatches(source, withPatch('updateRedirect'));
    expect(result.applied).toEqual(['updateRedirect']);
    expect(result.warnings).toEqual([]);
    expect(result.source).toContain(
      'function update.download(arg_extra)\n\tOpenURL("https://allahpower.github.io/arztools-patcher/?download=arizonaPc")\nend',
    );
    expect(result.source).not.toContain('update.download(arg_extra)\n\n\t\t\tupdate.process = true');
  });

  it('preserves extra and missing arguments in developerMode', () => {
    const extra = applyPatches(
      'arizona_pc\nsetmetatable(is_developer, {\n\t__call = function(arg_96_0, arg_96_1, arg_extra)\n\t\treturn arg_96_0[arg_96_1 or getMyNick()] ~= nil\n\tend\n})',
      withPatch('developerMode'),
    );
    expect(extra.applied).toEqual(['developerMode']);
    expect(extra.source).toContain('__call = function(arg_96_0, arg_96_1, arg_extra)');
    expect(extra.source).toContain('\t\treturn true\n');

    const missing = applyPatches(
      'arizona_pc\nsetmetatable(is_developer, {\n\t__call = function()\n\t\treturn false\n\tend\n})',
      withPatch('developerMode'),
    );
    expect(missing.applied).toEqual(['developerMode']);
    expect(missing.source).toContain('__call = function()');
    expect(missing.source).toContain('\t\treturn true\n');
  });

  it('fails closed when onServerMessage changes signature', () => {
    const extra =
      'arizona_pc\nfunction var_0_23.onServerMessage(arg_909_0, arg_909_1, arg_extra)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n';
    const extraResult = applyPatches(extra, withPatch('rakhmetMode'));
    expect(extraResult.applied).toEqual([]);
    expect(extraResult.warnings.length).toBeGreaterThan(0);
    expect(extraResult.source).toBe(extra);

    const missing =
      'arizona_pc\nfunction var_0_23.onServerMessage(arg_909_0)\n\targ_909_0 = string.gsub(arg_909_0, "[\\n\\b]", "")\n';
    const missingResult = applyPatches(missing, withPatch('rakhmetMode'));
    expect(missingResult.applied).toEqual([]);
    expect(missingResult.warnings.length).toBeGreaterThan(0);
    expect(missingResult.source).toBe(missing);
  });

  it('fails closed when anchored methods are renamed', () => {
    const check = applyPatches('arizona_pc\nfunction update.check_v2()\nend\n', withPatch('disableUpdateCheck'));
    expect(check.applied).toEqual([]);
    expect(check.warnings.length).toBeGreaterThan(0);
    expect(check.source).toBe('arizona_pc\nfunction update.check_v2()\nend\n');

    const download = applyPatches(
      'arizona_pc\nfunction update.fetch()\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.fetch()\n\n\t\t\tupdate.process = true\n\t\tend\n',
      withPatch('updateRedirect'),
    );
    expect(download.applied).toEqual([]);
    expect(download.warnings.length).toBeGreaterThan(0);

    const domain = applyPatches(
      'arizona_pc\nnet.apiDomain = {}\nfunction net.ping(arg_274_0, arg_274_1)\n\t\tlocal var_273_1 = var_0_25.region.v == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_274_0 = arg_274_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n',
      withPatch('apiMirrorTech'),
    );
    expect(domain.applied).toEqual([]);
    expect(domain.warnings.length).toBeGreaterThan(0);

    const ping = applyPatches(
      'arizona_pc\nnet.domain = {}\nfunction net.probe(arg_274_0, arg_274_1)\n\t\tlocal var_273_1 = var_0_25.region.v == REGION_RUSSIA and "https://api.arztools.ru" or "https://api.arztools.tech"\n\tlocal var_274_0 = arg_274_0 == REGION_RUSSIA and "https://api.arztools.ru/generate_204" or "https://api.arztools.tech/generate_204"\nend\n',
      withPatch('apiMirrorTech'),
    );
    expect(ping.applied).toEqual([]);
    expect(ping.warnings.length).toBeGreaterThan(0);

    const offline = applyPatches(
      'arizona_pc\nfunction checkServerOffline()\n\t\t\tvar_0_25.offline.state = var_637_0.arizona_pc.status == true\n',
      withPatch('ignoreServerOffline'),
    );
    expect(offline.applied).toEqual([]);
    expect(offline.warnings.length).toBeGreaterThan(0);

    const commands = applyPatches(
      'arizona_pc\nfunction registerChatCommand(arg_1, arg_2, arg_3)\n\t\t\t\tif net.auth.status ~= net.auth_state.success then\n\t\t\t\t\tif net.auth.win.v then\n\t\t\t\t\t\treturn chatError("Для начала авторизуйтесь в Arizona Tools!")\n\t\t\t\t\tend\n\t\t\t\tend\n',
      withPatch('commandsBeforeAuth'),
    );
    expect(commands.applied).toEqual([]);
    expect(commands.warnings.length).toBeGreaterThan(0);

    const rakhmet = applyPatches(
      'arizona_pc\nfunction var_0_23.onServerMessage_v2(arg_909_0, arg_909_1)\n\targ_909_1 = string.gsub(arg_909_1, "[\\n\\b]", "")\n',
      withPatch('rakhmetMode'),
    );
    expect(rakhmet.applied).toEqual([]);
    expect(rakhmet.warnings.length).toBeGreaterThan(0);

    const developer = applyPatches(
      'arizona_pc\nsetmetatable(is_developer_v2, {\n\t__call = function(arg_96_0, arg_96_1)\n\t\treturn false\n\tend\n})',
      withPatch('developerMode'),
    );
    expect(developer.applied).toEqual([]);
    expect(developer.warnings.length).toBeGreaterThan(0);
  });

  it('fails closed when update.download matches multiple times', () => {
    const source =
      'arizona_pc\nfunction update.download()\n\tlocal var_1 = 1\nend\n\nfunction downloadLogo()\nend\n\nfunction update.download()\n\tlocal var_2 = 2\nend\n\nfunction downloadLogo()\nend\n\n\t\tif var_0_7.Button(var_0_24("Установить обновление##update"), var_0_7.ImVec2(250, 25)) then\n\t\t\tupdate.download()\n\n\t\t\tupdate.process = true\n\t\tend\n\n\t\t\tOpenURL(update.link)\n';
    const result = applyPatches(source, withPatch('updateRedirect'));
    expect(result.applied).toEqual([]);
    expect(result.warnings.some((warning) => warning.includes('multiple times'))).toBe(true);
    expect(result.source).toBe(source);
  });

  it('fails closed when update.check matches multiple times', () => {
    const source = 'arizona_pc\nfunction update.check()\nend\n\nfunction update.check()\nend\n';
    const result = applyPatches(source, withPatch('disableUpdateCheck'));
    expect(result.applied).toEqual([]);
    expect(result.warnings.some((warning) => warning.includes('multiple times'))).toBe(true);
    expect(result.source).toBe(source);
  });
});
