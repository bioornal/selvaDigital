import { test } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerIpCliente } from './ip-cliente.ts';

test('prioriza la IP de Astro sobre las cabeceras de la solicitud', () => {
  const headers = new Headers({
    'x-forwarded-for': '198.51.100.10',
    'x-real-ip': '198.51.100.11',
  });

  assert.equal(obtenerIpCliente({ clientAddress: () => '203.0.113.10', headers }), '203.0.113.10');
});

test('usa el primer valor de x-forwarded-for sin espacios si Astro lanza', () => {
  const headers = new Headers({ 'x-forwarded-for': ' 2001:db8::1 , 198.51.100.20' });

  assert.equal(obtenerIpCliente({
    clientAddress: () => { throw new Error('IP no disponible'); },
    headers,
  }), '2001:db8::1');
});

test('usa x-forwarded-for si clientAddress falta o está vacío', () => {
  const headers = new Headers({ 'x-forwarded-for': '198.51.100.20' });

  assert.equal(obtenerIpCliente({ headers }), '198.51.100.20');
  assert.equal(obtenerIpCliente({ clientAddress: () => '', headers }), '198.51.100.20');
  assert.equal(obtenerIpCliente({ clientAddress: () => '  ', headers }), '198.51.100.20');
});

test('devuelve unknown si falta x-forwarded-for o su primer valor está vacío', () => {
  const headers = new Headers({ 'x-real-ip': '198.51.100.11' });

  assert.equal(obtenerIpCliente({ headers }), 'unknown');
  headers.set('x-forwarded-for', ' , 198.51.100.20');
  assert.equal(obtenerIpCliente({ headers }), 'unknown');
});
