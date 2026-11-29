import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urlExternaSegura, urlArchivoCliente, nombreArchivoSeguro, crearNombresUnicos } from './urls-seguras.ts';

test('urlExternaSegura acepta http y https', () => {
  assert.equal(urlExternaSegura('https://instagram.com/selva'), 'https://instagram.com/selva');
  assert.equal(urlExternaSegura('  http://ejemplo.com  '), 'http://ejemplo.com/');
});

test('urlExternaSegura rechaza esquemas peligrosos, relativas y vacíos', () => {
  const malos: unknown[] = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'data:text/html,<script>1</script>',
    'vbscript:msgbox(1)', 'file:///etc/passwd', '/admin', '//evil.com', 'instagram.com/selva', '', '   ', null, undefined, 42, {}];
  for (const malo of malos) {
    assert.equal(urlExternaSegura(malo), null, String(malo));
  }
});

const getPublicUrl = (p: string) => `https://x.supabase.co/storage/v1/object/public/client-assets/${p}`;

test('urlArchivoCliente deriva la URL pública de file_path', () => {
  assert.equal(
    urlArchivoCliente('abc-123/logo/1_a.png', 'abc-123', getPublicUrl),
    'https://x.supabase.co/storage/v1/object/public/client-assets/abc-123/logo/1_a.png',
  );
});

test('urlArchivoCliente rechaza rutas de otro cliente o con trucos', () => {
  const malos: unknown[] = ['otro/logo/a.png', 'abc-123', 'abc-1234/logo/a.png', '../abc-123/a.png', 'abc-123/../otro/a.png',
    'abc-123/logo/../../x', 'abc-123//a.png', 'abc-123/logo/', 'abc-123\\logo\\a.png', 'abc-123/./a.png', 'abc-123/a\nb.png', '', null, undefined, 5];
  for (const malo of malos) {
    assert.equal(urlArchivoCliente(malo, 'abc-123', getPublicUrl), null, String(malo));
  }
  assert.equal(urlArchivoCliente('abc-123/a.png', '', getPublicUrl), null);
  assert.equal(urlArchivoCliente('abc-123/a.png', undefined, getPublicUrl), null);
});

test('urlArchivoCliente descarta URLs públicas no http(s) o que fallan', () => {
  assert.equal(urlArchivoCliente('abc/a.png', 'abc', () => 'javascript:alert(1)'), null);
  assert.equal(urlArchivoCliente('abc/a.png', 'abc', () => ''), null);
  assert.equal(urlArchivoCliente('abc/a.png', 'abc', () => { throw new Error('x'); }), null);
});

test('nombreArchivoSeguro saca rutas, .. y caracteres de control', () => {
  assert.equal(nombreArchivoSeguro('../../x.png'), 'x.png');
  assert.equal(nombreArchivoSeguro('a\\b.png'), 'b.png');
  assert.equal(nombreArchivoSeguro('carpeta/sub/logo.svg'), 'logo.svg');
  assert.equal(nombreArchivoSeguro('..'), 'archivo');
  assert.equal(nombreArchivoSeguro('..foto.png'), 'foto.png');
  assert.equal(nombreArchivoSeguro('a\u0000b\u001f.png'), 'ab.png');
  assert.equal(nombreArchivoSeguro(''), 'archivo');
  assert.equal(nombreArchivoSeguro('   '), 'archivo');
  assert.equal(nombreArchivoSeguro('algo/'), 'archivo');
  assert.equal(nombreArchivoSeguro(undefined), 'archivo');
  assert.equal(nombreArchivoSeguro('logo final.png'), 'logo final.png');
});

test('nombreArchivoSeguro recorta a 150 conservando la extensión', () => {
  const largo = nombreArchivoSeguro('a'.repeat(400) + '.png');
  assert.equal(largo.length, 150);
  assert.ok(largo.endsWith('.png'));
  assert.equal(nombreArchivoSeguro('b'.repeat(400)).length, 150);
});

test('crearNombresUnicos agrega -2, -3 ante duplicados en la misma carpeta', () => {
  const unico = crearNombresUnicos();
  assert.equal(unico('logo.png'), 'logo.png');
  assert.equal(unico('logo.png'), 'logo-2.png');
  assert.equal(unico('LOGO.png'), 'LOGO-3.png');
  assert.equal(unico('../logo.png'), 'logo-4.png');
  assert.equal(unico('sin-extension'), 'sin-extension');
  assert.equal(unico('sin-extension'), 'sin-extension-2');
  assert.equal(unico('..'), 'archivo');
  assert.equal(unico('//'), 'archivo-2');
});
