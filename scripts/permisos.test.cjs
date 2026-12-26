// Permisos por rol y reglas de cobro, con una base falsa en memoria.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const NextResponse = { json: (body, { status = 200 } = {}) => ({ body, status }) };

function load(file, mocks, cache = {}) {
  if (cache[file]) return cache[file];
  const exports = cache[file] = {};
  const source = fs.readFileSync(file, 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, Response, Headers, URL, Intl, Date, console, require: name => {
    if (mocks[name]) return mocks[name];
    const target = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.join(path.dirname(file), name);
    return load(`${target}.ts`, mocks, cache);
  } });
  return exports;
}

// Imita lo que las rutas usan de Supabase: filtros eq/neq/in y escritura.
function fakeDb(tables) {
  const calls = [];
  const from = table => {
    const filters = [];
    let op = 'select', values, count = false;
    const run = () => {
      const rows = (tables[table] || []).filter(row => filters.every(f => f(row)));
      if (op !== 'select') calls.push({ op, table, values });
      if (op === 'update') rows.forEach(row => Object.assign(row, values));
      if (op === 'insert') (tables[table] ||= []).push(...[].concat(values));
      if (op === 'delete') tables[table] = tables[table].filter(row => !rows.includes(row));
      return { data: rows, error: null, count: count ? rows.length : null };
    };
    const q = {
      select: (_c, o) => { count = Boolean(o?.count); return q; },
      eq: (k, v) => { filters.push(r => r[k] === v); return q; }, neq: (k, v) => { filters.push(r => r[k] !== v); return q; },
      in: (k, v) => { filters.push(r => v.includes(r[k])); return q; },
      gte: () => q, lte: () => q, lt: () => q, order: () => q, limit: () => q, range: () => q,
      update: v => { op = 'update'; values = v; return q; }, insert: v => { op = 'insert'; values = v; return q; }, delete: () => { op = 'delete'; return q; },
      maybeSingle: async () => { const r = run(); return { ...r, data: r.data[0] || null }; },
      single: async () => { const r = run(); return { ...r, data: r.data[0] || null }; },
      then: (ok, bad) => Promise.resolve(run()).then(ok, bad),
    };
    return q;
  };
  return { from, calls, rpc: async (name, args) => { calls.push({ op: 'rpc', name, args }); return { data: {}, error: null }; } };
}

function setup(route, rol, extra = {}) {
  const tables = {
    empleados: [{ id: 'yo', auth_user_id: 'auth', rol, email: 'x@demo.test' }],
    citas: [
      { id: 'mia', id_empleado: 'yo', id_cliente: 'c1', id_servicio: 's1', fecha: '2026-12-26', hora_inicio: '09:00', hora_fin: '10:00', estado: 'pendiente', total: 40 },
      { id: 'ajena', id_empleado: 'otra', id_cliente: 'c1', id_servicio: 's1', fecha: '2026-12-26', hora_inicio: '11:00', hora_fin: '12:00', estado: 'pendiente', total: 40 },
      { id: 'pagada', id_empleado: 'yo', id_cliente: 'c1', id_servicio: 's1', fecha: '2026-12-26', hora_inicio: '13:00', hora_fin: '14:00', estado: 'pendiente', total: 40 },
    ],
    pagos: [{ id: 'p1', id_cita: 'pagada', estado: 'pagado' }],
    // La cita se agendó a 40; hoy el servicio cuesta 55.
    cita_detalles: ['mia', 'ajena', 'pagada'].map(id_cita => ({ id_cita, id_servicio: 's1', subtotal: 40 })),
    servicios: [{ id: 's1', precio: 55, duracion: 60, estado: 'activo' }, { id: 's2', precio: 30, duracion: 30, estado: 'activo' }],
    clientes: [{ id: 'c1', nombre: 'Rosa' }], movimientos_caja: [],
    ...extra,
  };
  const db = fakeDb(tables);
  const admin = { ...db, auth: { getUser: async () => ({ data: { user: { id: 'auth', email: 'x@demo.test' } }, error: null }), admin: { deleteUser: async () => ({ error: null }) } } };
  const handlers = load(path.join(root, 'app/api', route, 'route.ts'), {
    'next/server': { NextResponse }, '@/lib/supabase-admin': { createSupabaseAdminClient: () => admin },
  });
  const call = (method, body, id, query = '') => handlers[method](
    { headers: { get: () => 'Bearer demo' }, json: async () => body, nextUrl: new URL(`http://localhost/api${query}`) },
    { params: Promise.resolve({ id }) },
  );
  return { call, tables, calls: db.calls };
}

test('la especialista no ve dinero, clientes ni equipo', async () => {
  for (const route of ['dashboard', 'reportes', 'caja', 'clientes', 'empleados', 'citas/opciones']) {
    assert.equal((await setup(route, 'manicurista').call('GET')).status, 403, route);
  }
});

test('recepción entra a caja y clientes, pero no al dinero del inicio ni al equipo', async () => {
  for (const route of ['caja', 'clientes', 'citas/opciones']) assert.equal((await setup(route, 'recepcionista').call('GET')).status, 200, route);
  for (const route of ['dashboard', 'empleados']) assert.equal((await setup(route, 'recepcionista').call('GET')).status, 403, route);
});

test('la especialista solo recibe sus citas', async () => {
  const propias = await setup('citas', 'manicurista').call('GET');
  assert.equal(propias.body.data.map(c => c.id).sort().join(), 'mia,pagada');
  assert.equal((await setup('citas', 'admin').call('GET')).body.data.length, 3);
});

test('la especialista solo puede empezar su propia atención', async () => {
  const { call, tables, calls } = setup('citas/[id]', 'manicurista');
  assert.equal((await call('PATCH', { estado: 'en_progreso' }, 'ajena')).status, 404);
  assert.equal((await call('PATCH', { hora_inicio: '10:00' }, 'mia')).status, 403);
  assert.equal((await call('PATCH', { estado: 'cancelada' }, 'mia')).status, 403);
  assert.equal((await call('PATCH', { estado: 'en_progreso', total: 1 }, 'mia')).status, 403);
  assert.equal((await call('DELETE', null, 'mia')).status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await call('PATCH', { estado: 'en_progreso' }, 'mia')).status, 200);
  assert.equal(tables.citas[0].estado, 'en_progreso');
});

test('una cita cobrada no se cambia ni se elimina, sea cual sea el rol', async () => {
  for (const rol of ['admin', 'recepcionista', 'manicurista']) {
    const { call, calls } = setup('citas/[id]', rol);
    assert.equal((await call('PATCH', { estado: 'en_progreso' }, 'pagada')).status, 409);
    if (rol !== 'manicurista') assert.equal((await call('DELETE', null, 'pagada')).status, 409);
    assert.equal(calls.length, 0);
  }
});

test('editar la nota conserva el precio acordado; un servicio nuevo suma su precio de hoy', async () => {
  const { call, tables } = setup('citas/[id]', 'recepcionista');
  await call('PATCH', { notas: 'Llega tarde', servicios: ['s1'] }, 'mia');
  assert.equal(tables.citas[0].total, 40);
  await call('PATCH', { servicios: ['s1', 's2'] }, 'mia');
  assert.equal(tables.citas[0].total, 70);
  await call('PATCH', { servicios: ['s2'] }, 'mia');
  assert.equal(tables.citas[0].total, 30);
  assert.equal(tables.cita_detalles.filter(d => d.id_cita === 'mia').map(d => d.id_servicio).join(), 's2');
});

test('cobrar usa cobrar_cita con los datos enviados y rechaza montos inválidos', async () => {
  const { call, calls } = setup('caja', 'recepcionista');
  assert.equal((await call('POST', { id_cita: 'mia', descuento_manual: -5 })).status, 400);
  assert.equal((await call('POST', { id_cita: 'mia', adicionales: [{ concepto: 'Gel', monto: 0 }] })).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await call('POST', { id_cita: 'mia', metodo_pago: 'yape', descuento_manual: 5, adicionales: [{ concepto: 'Gel', monto: 10 }] })).status, 200);
  assert.equal(calls[0].name, 'cobrar_cita');
  assert.equal(JSON.stringify([calls[0].args.p_metodo_pago, calls[0].args.p_descuento_manual, calls[0].args.p_tipo_descuento, calls[0].args.p_adicionales]), JSON.stringify(['yape', 5, 'monto_fijo', [{ concepto: 'Gel', monto: 10 }]]));
  assert.equal((await setup('caja', 'manicurista').call('POST', { id_cita: 'mia' })).status, 403);
});

test('no se borra un cliente que tiene citas', async () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const con = setup('clientes/[id]', 'admin', { clientes: [{ id }], citas: [{ id: 'x', id_cliente: id }] });
  assert.equal((await con.call('DELETE', null, id)).status, 409);
  const sin = setup('clientes/[id]', 'admin', { clientes: [{ id }], citas: [] });
  assert.equal((await sin.call('DELETE', null, id)).status, 200);
  assert.equal((await setup('clientes/[id]', 'manicurista').call('GET', null, id)).status, 403);
});

test('la vista previa del cobro calcula igual que cobrar_cita', () => {
  const { calcularCobro, aMonto } = load(path.join(root, 'components/caja/tipos.ts'), {});
  const cobro = datos => { const { rebaja, total, excede } = calcularCobro({ precio: 110, adicionales: [], promo: 0, descuento: 0, tipo: 'monto_fijo', ...datos }); return [rebaja, total, excede].join(); };
  assert.equal(cobro({ adicionales: [15], descuento: 10 }), '10,115,false');
  assert.equal(cobro({ adicionales: [15], descuento: 10, tipo: 'porcentaje' }), '11,114,false'); // el % no toca los adicionales
  assert.equal(cobro({ precio: 55, promo: 15, descuento: 5 }), '13.25,41.75,false');
  assert.equal(cobro({ adicionales: [50], descuento: 120 }).endsWith('true'), true); // no puede superar el precio de la cita
  assert.equal(aMonto('10,50'), 10.5);
  for (const malo of ['', '-5', '1e3', '10.555', 'abc']) assert.ok(Number.isNaN(aMonto(malo)), malo);
});

test('agregar servicios no puede cruzarse con la cita siguiente; acortar sí se permite', async () => {
  const { call, tables } = setup('citas/[id]', 'recepcionista');
  tables.citas[2].hora_inicio = '10:15'; // la siguiente cita de la misma persona
  assert.equal((await call('PATCH', { servicios: ['s1', 's2'] }, 'mia')).status, 409);
  assert.equal(tables.citas[0].hora_fin, '10:00');
  assert.equal(tables.cita_detalles.filter(d => d.id_cita === 'mia').length, 1);
  tables.citas[2].hora_inicio = '09:15'; // ya estaban cruzadas desde antes
  assert.equal((await call('PATCH', { servicios: ['s2'] }, 'mia')).status, 200);
  assert.equal((await call('PATCH', { notas: 'x' }, 'mia')).status, 200);
});

test('quitar a alguien libera lo que falta atender y conserva su nombre en lo anterior', async () => {
  const cita = (id, estado) => ({ id, id_empleado: 'ella', fecha: '2026-12-26', estado });
  const extra = { empleados: [{ id: 'yo', auth_user_id: 'auth', rol: 'admin', email: 'x@demo.test' }, { id: 'ella', auth_user_id: 'auth2', rol: 'manicurista', nombre: 'Paola', email: 'p@demo.test' }], citas: [cita('a', 'pendiente'), cita('b', 'confirmada'), cita('c', 'completada')] };
  const { call, tables } = setup('empleados/[id]', 'admin', extra);
  assert.equal((await call('DELETE', null, 'yo')).status, 409);
  const quitada = await call('DELETE', null, 'ella');
  assert.equal(quitada.body.sinAsignar, 2);
  assert.equal(tables.citas.map(c => c.id_empleado).join(), ',,ella');
  const { rol, email, auth_user_id, nombre } = tables.empleados[1];
  assert.equal([rol, email, auth_user_id, nombre].join(), ',,,Paola');
});
