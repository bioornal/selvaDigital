import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarContacto } from './contacto-validacion.ts';

const ahora = 1_800_000_000_000;
const envio = {
  nombre: 'Juan Pérez',
  email: 'juan@example.com',
  mensaje: 'Necesito una tienda online.',
  tipoProyecto: 'ecommerce',
  presupuesto: '$400.000–$800.000',
  modalidad: 'unico',
  empresa_web: '',
  montadoEn: ahora - 3000,
};

test('acepta un envío válido a partir de los tres segundos', () => {
  const { nombre, email, mensaje, tipoProyecto, presupuesto, modalidad } = envio;
  assert.deepEqual(validarContacto(envio, ahora), {
    estado: 'valido',
    datos: { nombre, email, mensaje, tipoProyecto, presupuesto, modalidad },
  });
  assert.equal(validarContacto({ ...envio, presupuesto: '', modalidad: undefined }, ahora).estado, 'valido');
  assert.equal(validarContacto({ ...envio, mensaje: 'm'.repeat(5000) }, ahora).estado, 'valido');
});

test('descarta la trampa llena y los timestamps demasiado recientes o inválidos', () => {
  assert.equal(validarContacto({ ...envio, empresa_web: 'ejemplo.com' }, ahora).estado, 'descartar');
  for (const montadoEn of [undefined, String(envio.montadoEn), NaN, Infinity, 0, ahora - 2999, ahora + 1]) {
    assert.equal(validarContacto({ ...envio, montadoEn }, ahora).estado, 'descartar');
  }
});

test('rechaza tipos, largos, opciones y formatos inválidos en envíos válidos por tiempo', () => {
  for (const cambios of [
    { nombre: 12 }, { nombre: '   ' }, { nombre: 'a'.repeat(101) },
    { email: [] }, { email: 'juan@example' }, { email: 'a'.repeat(250) + '@b.ar' },
    { mensaje: {} }, { mensaje: 'm'.repeat(9) }, { mensaje: 'm'.repeat(5001) },
    { tipoProyecto: '' }, { tipoProyecto: 'constructor' },
    { presupuesto: 100 }, { presupuesto: 'libre' }, { modalidad: 'otro' }, { empresa_web: {} },
  ]) {
    assert.equal(validarContacto({ ...envio, ...cambios }, ahora).estado, 'invalido', JSON.stringify(cambios));
  }
  assert.equal(validarContacto(null, ahora).estado, 'invalido');
  assert.equal(validarContacto([], ahora).estado, 'invalido');
});
