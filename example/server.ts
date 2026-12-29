// A small web service on a shopping list: other programs on this computer read and change it over HTTP, and people have
// the same list in their apps. See the README.
import { createServer } from 'node:http';
import { json } from 'node:stream/consumers';
import { Tenant, contains, field } from 'mindoodb-node';

interface Item {
  title: string;
  done: boolean;
}

const { TEAM_PASSWORD: password, TEAM_DIRECTORY: directory = 'data/team', TEAM_SERVER: server, PORT = '3000' } = process.env;
if (!password) throw new Error('TEAM_PASSWORD is missing');

const team = await openTeam(password);
const list = team.database<Item>('shopping');

/** The first time it makes a tenant of its own, or with `TEAM_SERVER` asks to join the one there. */
async function openTeam(password: string): Promise<Tenant> {
  if (!server) {
    if (await Tenant.exists(directory)) return Tenant.open(directory, { password });
    return Tenant.create(directory, { label: 'Our shopping', name: 'Shopping service/Acme', password });
  }
  if (!(await Tenant.exists(directory))) {
    const request = await Tenant.requestToJoin(directory, { name: 'Shopping service/Acme', password, device: 'Server' });
    console.log(`An administrator has to let this service in, with this request:\n\n${request}\n`);
  }
  for (;;) {
    const team = await Tenant.enter(directory, { password, server });
    if (team) return team;
    await new Promise((later) => setTimeout(later, 10_000));
  }
}

async function sync(): Promise<void> {
  try {
    await team.sync(['shopping']);
  } catch (e) {
    console.error('no sync:', (e as Error).message); // The next one takes along what is missing.
  }
}
if (server) {
  await sync();
  setInterval(sync, 30_000);
}

const service = createServer(async (request, response) => {
  const answer = (status: number, content?: unknown) =>
    response.writeHead(status, { 'content-type': 'application/json' }).end(content === undefined ? undefined : JSON.stringify(content));
  try {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const [, items, id] = url.pathname.split('/');
    if (items !== 'items') return answer(404);
    switch (request.method) {
      case 'GET': {
        const search = url.searchParams.get('search');
        const found = await list.query({ filter: search ? contains(field('title'), search) : undefined, sortBy: [{ field: 'title' }] });
        return answer(200, found);
      }
      case 'POST': {
        const { title } = (await json(request)) as Partial<Item>;
        if (typeof title !== 'string' || !title) return answer(400, { error: 'title is missing' });
        return answer(201, { id: await list.create({ title, done: false }) });
      }
      case 'PATCH': {
        const { done } = (await json(request)) as Partial<Item>;
        if (!id || typeof done !== 'boolean') return answer(400, { error: 'done is missing' });
        await list.update(id, { done });
        return answer(204);
      }
      default:
        return answer(405);
    }
  } catch (e) {
    return answer(500, { error: (e as Error).message });
  }
});
// Only for programs on this computer, for it has no accounts of its own.
service.listen(Number(PORT), '127.0.0.1', () => console.log(`http://localhost:${PORT}/items`));

process.on('SIGTERM', stop).on('SIGINT', stop);
function stop(): void {
  service.close();
  team.close();
  process.exit(0);
}
