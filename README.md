# MindooDB for Node.js

MindooDB is a database that people share: documents and files that are on the device, work without a connection, and sync with others
through a server that cannot read them. This package has all of it for Node.js, with its own small library inside. No other
program has to run on the device, and no account with anybody is needed.

> **Early version.** Version 0.0.9 is for trying it out. Names may still change.

MindooDB has the [Apache License 2.0](LICENSE): apps with it can be sold, and need not be open. `THIRD-PARTY.txt` has the licences of what is
built in, such as SQLCipher. Apps have to show these to people, usually on a page "Licences".

## Add it to a program

```sh
npm install "git+https://github.com/klehmann/mindoodb-sdk-node.git#0.0.9"
```

Node.js 22.12 or later on macOS (Apple silicon and Intel), Windows (x64), and Linux (x64 and arm64) with glibc 2.31 or later, such as the
official images `node:22` and `node:22-slim`; `node:22-alpine` has none. Nothing is compiled when you install it.

## First steps

```ts
import { Tenant } from 'mindoodb-node';

const directory = 'data/team';
const team = (await Tenant.exists(directory))
  ? await Tenant.open(directory, { password })
  : await Tenant.create(directory, { label: 'Our shopping', name: 'Anna Smith/Acme', password });

const list = team.database<{ title: string; done: boolean }>('shopping');
await list.create({ title: 'Milk', done: false });
const items = await list.query({ sortBy: [{ field: 'title' }] });
console.log(items.length, items[0]?.fields.title);
```

**[The guide](GUIDE.md)** goes on from here: a second person, sync, search, views, files, drafts, history, agents.

## The example

`example` is a small web service: other programs read and change a shopping list over HTTP, and people have the same list in their apps.

```sh
cd example && npm install && TEAM_PASSWORD=secret npm start
curl localhost:3000/items -d '{"title":"Milk"}' && curl localhost:3000/items
```

With `TEAM_SERVER` it asks to join the tenant of others at that server, and then syncs with it.

## When a program crashes

An error inside of the library names its place in the source and comes to the program as an error like any other. Something worse, such as too little memory,
ends the process, and a report has only addresses of this library. The files that turn them into functions, files and lines are at the
[release](https://github.com/klehmann/mindoodb-sdk-node/releases/tag/0.0.9), one for each system. They fit only this version.

Node.js writes nothing itself when that happens; the system does.

- **Linux:** `coredumpctl info` (systemd) lists lines such as `(libmindoodb_rn.so + 0x4a1b2c)`. Take
  `mindoodb-node-0.0.9-linux-debug-symbols.zip`, then `addr2line -Cfi -e linux-x64/libmindoodb_rn.so 0x4a1b2c`.
- **macOS:** the report is in `~/Library/Logs/DiagnosticReports`. Take `mindoodb-node-0.0.9-macos-debug-symbols.zip` and the `imageOffset` of
  the lines of this library, then
  `atos -i -o darwin-arm64/libmindoodb_rn.dylib.dSYM/Contents/Resources/DWARF/libmindoodb_rn -arch arm64 -offset $(printf '0x%x ' 4856620)`.
- **Windows:** `mindoodb-node-0.0.9-windows-debug-symbols.zip` has the `.pdb` for WinDbg and Visual Studio.

## Good to know

- The data is in the directory you name, as SQLite with SQLCipher. The password protects the private keys, from which the keys of
  the databases come. [Where it is, the format, another password, backups](GUIDE.md#your-data-on-the-device).
- **On a server** each person whose data it works with has a directory and a `Tenant` of their own. There can be many at the same time.
  The keys of all open ones are in the memory of your process.
- **One process** can use a directory at a time. With `cluster` or several containers, only one of them opens a tenant.
- Everything runs on other threads; calls return promises and do not block your program.
- The database runs inside of your process. Nothing else is started, and no port is opened unless you call `startDirect`.
- The package has the libraries of all platforms, 166 MB together. In a container, you can delete the folders of the others in
  `node_modules/mindoodb-node/native`.
- This is not the package `mindoodb`, which is written in TypeScript and has other classes. Both can sync with the same server. A directory
  of one cannot simply be opened by the other.
