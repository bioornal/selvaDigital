import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODIGO_PORTAL_REGEX, generarCodigoPortal, normalizarCodigoPortal } from './codigo-portal.ts';

test('generarCodigoPortal usa el prefijo SELVA y cuatro grupos de cuatro caracteres', () => {
  assert.match(generarCodigoPortal(), /^SELVA-(?:[A-Z0-9]{4}-){3}[A-Z0-9]{4}$/);
});

test('los códigos largos usan el alfabeto Crockford sin caracteres ambiguos', () => {
  const alfabeto = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (let i = 0; i < 100; i++) {
    const codigo = generarCodigoPortal();
    assert.match(codigo, CODIGO_PORTAL_REGEX);
    for (const caracter of codigo.slice(6).replaceAll('-', '')) {
      assert.ok(alfabeto.includes(caracter), `Carácter fuera del alfabeto: ${caracter}`);
    }
  }
  assert.match('SELVA-0123-4567-89AB-CDEF', CODIGO_PORTAL_REGEX);
  for (const ambiguo of 'ILOU') {
    assert.doesNotMatch(`SELVA-${ambiguo}123-4567-89AB-CDEF`, CODIGO_PORTAL_REGEX);
  }
});

test('generarCodigoPortal produce 1000 códigos sin repetidos', () => {
  const codigos = new Set(Array.from({ length: 1000 }, () => generarCodigoPortal()));
  assert.equal(codigos.size, 1000);
});

test('normalizarCodigoPortal admite códigos largos y antiguos con espacios y minúsculas', () => {
  assert.equal(normalizarCodigoPortal(' selva-0123-4567-89ab-cdef\n'), 'SELVA-0123-4567-89AB-CDEF');
  assert.equal(normalizarCodigoPortal(' selva-1234 '), 'SELVA-1234');
});
