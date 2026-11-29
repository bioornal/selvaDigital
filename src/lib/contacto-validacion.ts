export const tiposProyecto = {
  landing: 'Landing Page',
  sitio: 'Sitio Web',
  ecommerce: 'Tienda Online / E-commerce',
  amedida: 'Sitio a Medida',
  sistema: 'Sistema a Medida',
  chatbot: 'Asistente con IA para mi web',
  app: 'App a Medida',
  mantenimiento: 'Mantenimiento de sitio existente',
  otro: 'Otro / No estoy seguro',
};

export const presupuestos = ['< $400.000', '$400.000–$800.000', '$800.000–$1.500.000', '+$1.500.000'];

export const modalidades = {
  abono: 'Entrada baja + abono',
  unico: 'Pago único',
  nose: 'Todavía no sabe',
};

type TipoProyecto = keyof typeof tiposProyecto;
type Modalidad = keyof typeof modalidades;

type Contacto =
  | { estado: 'descartar' }
  | { estado: 'invalido' }
  | { estado: 'valido'; datos: {
    nombre: string;
    email: string;
    mensaje: string;
    tipoProyecto: TipoProyecto;
    presupuesto?: string;
    modalidad?: Modalidad | '';
  } };

function tieneOpcion<T extends object>(opciones: T, valor: unknown): valor is keyof T {
  return typeof valor === 'string' && Object.hasOwn(opciones, valor);
}

export function validarContacto(data: unknown, ahora: number): Contacto {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return { estado: 'invalido' };

  const { empresa_web, montadoEn, nombre, email, mensaje, tipoProyecto, presupuesto, modalidad } =
    data as Record<string, unknown>;
  if (
    (typeof empresa_web === 'string' && empresa_web.length > 0) ||
    typeof montadoEn !== 'number' || !Number.isSafeInteger(montadoEn) ||
    montadoEn <= 0 || ahora - montadoEn < 3000
  ) return { estado: 'descartar' };

  if (
    (empresa_web !== undefined && typeof empresa_web !== 'string') ||
    typeof nombre !== 'string' || !nombre.trim() || nombre.length > 100 ||
    typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof mensaje !== 'string' || mensaje.trim().length < 10 || mensaje.length > 5000 ||
    !tieneOpcion(tiposProyecto, tipoProyecto) ||
    (presupuesto !== undefined && presupuesto !== '' &&
      (typeof presupuesto !== 'string' || !presupuestos.includes(presupuesto))) ||
    (modalidad !== undefined && modalidad !== '' && !tieneOpcion(modalidades, modalidad))
  ) return { estado: 'invalido' };

  return { estado: 'valido', datos: { nombre, email, mensaje, tipoProyecto, presupuesto, modalidad } };
}
