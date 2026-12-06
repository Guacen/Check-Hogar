import {
  Sparkles,
  UtensilsCrossed,
  PawPrint,
  ShoppingBasket,
  Shirt,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ZoneId } from '../types';

export interface Zone {
  id: ZoneId;
  label: string;
  icon: LucideIcon;
  color: string;
  /** Palabras que sugieren esta zona al escribir el título */
  keywords: RegExp;
}

export const ZONES: Record<ZoneId, Zone> = {
  limpieza: {
    id: 'limpieza',
    label: 'Limpieza',
    icon: Sparkles,
    color: '#14B8C4',
    keywords: /\b(barrer|trapear|aspirar|limpi\w*|basura|polvo|ba[ñn]o|sacudir|ordenar|desinfectar|cristales|ventanas?)\b/i,
  },
  cocina: {
    id: 'cocina',
    label: 'Cocina',
    icon: UtensilsCrossed,
    color: '#FF9F0A',
    keywords: /\b(cocin\w*|cocinar|cena|comida|almuerzo|desayuno|platos?|lavavajillas|nevera|refri\w*|horno|microondas|vajilla)\b/i,
  },
  mascotas: {
    id: 'mascotas',
    label: 'Mascotas',
    icon: PawPrint,
    color: '#B08457',
    keywords: /\b(perro|perra|gato|gata|paseo|pasear|veterinari\w*|arena|croquetas|mascotas?|comida del)\b/i,
  },
  compras: {
    id: 'compras',
    label: 'Compras',
    icon: ShoppingBasket,
    color: '#34B27B',
    keywords: /\b(comprar|compras?|super\w*|mercado|pedido|leche|pan|huevos|frutas?|verduras?|amazon)\b/i,
  },
  lavanderia: {
    id: 'lavanderia',
    label: 'Lavandería',
    icon: Shirt,
    color: '#8E5CF0',
    keywords: /\b(ropa|lavar|lavadora|secadora|planchar|tender|doblar|s[áa]banas|toallas|lavander[ií]a)\b/i,
  },
  mantenimiento: {
    id: 'mantenimiento',
    label: 'Mantenimiento',
    icon: Wrench,
    color: '#5B7BE0',
    keywords: /\b(arreglar|reparar|focos?|bombill\w*|filtro|plomer\w*|pagar|factura|luz|internet|revisar|pintar|cambiar|llamar)\b/i,
  },
};

export function inferZone(text: string): ZoneId | null {
  for (const z of Object.values(ZONES)) if (z.keywords.test(text)) return z.id;
  return null;
}
