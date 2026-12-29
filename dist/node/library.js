// Where the library for this computer is.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function library() {
  const { platform, arch } = process;
  const here = `${platform}-${arch}`;
  const file = { darwin: 'libmindoodb_rn.dylib', win32: 'mindoodb_rn.dll' }[platform] ?? 'libmindoodb_rn.so';
  const at = fileURLToPath(new URL(`../../native/${here}/${file}`, import.meta.url));
  if (!existsSync(at)) throw new Error(`mindoodb-node has no library for ${here}, only for macOS, Linux (x64, arm64) and Windows (x64)`);
  if (platform === 'linux' && !process.report.getReport().header.glibcVersionRuntime) {
    throw new Error('mindoodb-node needs a Linux with glibc, such as Debian or Ubuntu. Alpine Linux has none');
  }
  return at;
}
