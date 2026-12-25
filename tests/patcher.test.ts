import { describe, expect, it } from 'vitest';
import { parseBytecodeHeader } from '../src/core/decompiler';
import {
  applyPatches,
  DEFAULT_PATCH_OPTIONS,
  detectSourceRegion,
  PATCH_LABELS,
  parseScriptVersion,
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
