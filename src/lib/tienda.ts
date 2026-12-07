/**
 * Tienda Antocarz: productos que Jonathan elige en AntoDev (pantalla «Tienda web»).
 * AntoDev publica la lista en `/api/publico/tienda` (solo lo publicado y no agotado, sin costos ni stock real).
 * No hay compra en línea: cada producto se consulta por WhatsApp al bot.
 */

export type PrecioTienda = { modo: 'precio' | 'desde'; monto: number } | { modo: 'consultar'; monto: null };

export interface ProductoTienda {
  id: number;
  slug: string;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  categoria: string | null;
  marca: string | null;
  precio: PrecioTienda;
  /** Oferta exclusiva de la tienda online vigente (el precio de arriba ya es el de oferta). Vence sola en AntoDev. */
  oferta?: { precioNormal: number; hasta: string } | null;
  disponibilidad: 'disponible' | 'ultimas_unidades' | 'a_pedido';
  disponibilidadTexto: string;
  destacado: boolean;
  imagenes: string[];
}

const URL_POR_DEFECTO = 'https://antodev-nine.vercel.app/api/publico/tienda';

function urlTienda(): string {
  return (import.meta.env.ANTODEV_TIENDA_URL ?? process.env.ANTODEV_TIENDA_URL ?? URL_POR_DEFECTO).trim();
}

/**
 * Lista de la tienda. Si AntoDev no responde, devuelve `null` (la página muestra un aviso y el botón de WhatsApp)
 * en vez de romper el sitio.
 */
export async function obtenerTienda(opciones: { esperaMs?: number } = {}): Promise<ProductoTienda[] | null> {
  try {
    const res = await fetch(urlTienda(), { signal: AbortSignal.timeout(opciones.esperaMs ?? 5000), headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    const cuerpo = (await res.json()) as { productos?: ProductoTienda[] };
    return Array.isArray(cuerpo.productos) ? cuerpo.productos : null;
  } catch {
    return null;
  }
}

/** El id del producto va al final de la dirección (`radio-android-9-42` → 42). */
export function idDesdeSlug(slug: string | undefined): number | null {
  const n = Number((slug ?? '').split('-').pop());
  return Number.isInteger(n) && n > 0 ? n : null;
}

const pesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

export function textoPrecio(p: PrecioTienda): string {
  if (p.modo === 'consultar') return 'Consultar precio';
  return `${p.modo === 'desde' ? 'Desde ' : ''}${pesos.format(p.monto)}`;
}

export const formatoPesos = (n: number) => pesos.format(n);

/** `2026-12-24` → `24-12-2026`. */
export const fechaCorta = (dia: string) => dia.split('-').reverse().join('-');

/** Lo que el cliente dice en el mesón para que le cobren el precio exclusivo online. */
export const FRASE_MESON = 'Vengo por la oferta de la tienda online';

/** Productos con precio exclusivo online vigente (en el orden de la tienda: destacados primero). */
export function enOferta(productos: ProductoTienda[]): ProductoTienda[] {
  return productos.filter((p) => p.oferta && p.precio.modo !== 'consultar');
}

/**
 * Enlace al bot de WhatsApp. El mensaje sigue el formato que el bot reconoce como lead web con código de producto
 * («me interesa el producto: X (Cód: N)»), así se salta la fase informativa y pide solo los datos que faltan.
 */
export function enlaceWhatsApp(numero: string, p: Pick<ProductoTienda, 'titulo' | 'codigo' | 'precio' | 'oferta'>): string {
  const oferta = p.oferta && p.precio.modo !== 'consultar' ? ` con el precio exclusivo de la tienda online (${pesos.format(p.precio.monto)})` : '';
  const texto = `Hola Antocarz 👋 Los vi en la tienda de su página web y me interesa el producto: ${p.titulo} (Cód: ${p.codigo})${oferta}. ¿Pueden darme más información?`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

/** Categorías presentes, en el orden en que aparecen (los destacados primero). */
export function categoriasDe(productos: ProductoTienda[]): string[] {
  return [...new Set(productos.map((p) => p.categoria).filter((c): c is string => !!c))];
}

/** Disponibilidad para schema.org. */
export function disponibilidadSchema(d: ProductoTienda['disponibilidad']): string {
  if (d === 'a_pedido') return 'https://schema.org/PreOrder';
  if (d === 'ultimas_unidades') return 'https://schema.org/LimitedAvailability';
  return 'https://schema.org/InStock';
}
