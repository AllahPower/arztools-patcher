const decoder = new TextDecoder('windows-1251');
const encodeTable = new Uint16Array(0x10000).fill(0x3f);

for (let byte = 0; byte < 256; byte++) {
  const char = decoder.decode(new Uint8Array([byte]));
  encodeTable[char.charCodeAt(0)] = byte;
}

export function decodeCp1251(bytes: Uint8Array): string {
  return decoder.decode(bytes);
}

export function encodeCp1251(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    out[i] = encodeTable[text.charCodeAt(i)] & 0xff;
  }
  return out;
}
