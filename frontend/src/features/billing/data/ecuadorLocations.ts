// SOLID: SRP — PROVEE EL CATÁLOGO DE PROVINCIAS Y CIUDADES DE ECUADOR PARA SELECTS ANIDADOS.

export const ECUADOR_PROVINCES_CITIES: Record<string, readonly string[]> = {
  Azuay: ['Cuenca', 'Gualaceo', 'Paute', 'Sigsig', 'Santa Isabel'],
  Bolívar: ['Guaranda', 'San Miguel', 'Chillanes', 'Echeandía'],
  Cañar: ['Azogues', 'Biblián', 'Cañar', 'La Troncal'],
  Carchi: ['Tulcán', 'Montúfar', 'Espejo', 'Mira'],
  Chimborazo: ['Riobamba', 'Alausí', 'Guano', 'Chambo', 'Cumandá'],
  Cotopaxi: ['Latacunga', 'Salcedo', 'Pujilí', 'La Maná', 'Saquisilí'],
  'El Oro': ['Machala', 'Pasaje', 'Santa Rosa', 'Huaquillas', 'Zaruma'],
  Esmeraldas: ['Esmeraldas', 'Atacames', 'Quinindé', 'San Lorenzo'],
  Galápagos: ['Puerto Baquerizo Moreno', 'Puerto Ayora', 'Puerto Villamil'],
  Guayas: ['Guayaquil', 'Samborondón', 'Daule', 'Durán', 'Milagro', 'Playas'],
  Imbabura: ['Ibarra', 'Otavalo', 'Cotacachi', 'Atuntaqui'],
  Loja: ['Loja', 'Catamayo', 'Macará', 'Cariamanga', 'Saraguro'],
  'Los Ríos': ['Babahoyo', 'Quevedo', 'Ventanas', 'Vinces', 'Buena Fe'],
  Manabí: ['Portoviejo', 'Manta', 'Chone', 'Montecristi', 'Jipijapa', 'Bahía de Caráquez'],
  'Morona Santiago': ['Macas', 'Sucúa', 'Gualaquiza', 'Méndez'],
  Napo: ['Tena', 'Archidona', 'El Chaco', 'Baeza'],
  Orellana: ['Puerto Francisco de Orellana (Coca)', 'La Joya de los Sachas', 'Loreto'],
  Pastaza: ['Puyo', 'Mera', 'Santa Clara', 'Arajuno'],
  Pichincha: ['Quito', 'Sangolquí (Rumiñahui)', 'Cayambe', 'Machachi', 'Pedro Vicente Maldonado'],
  'Santa Elena': ['Santa Elena', 'La Libertad', 'Salinas'],
  'Santo Domingo de los Tsáchilas': ['Santo Domingo', 'La Concordia'],
  Sucumbíos: ['Nueva Loja (Lago Agrio)', 'Shushufindi', 'Lumbaqui'],
  Tungurahua: ['Ambato', 'Baños de Agua Santa', 'Pelileo', 'Píllaro'],
  'Zamora Chinchipe': ['Zamora', 'Yantzaza', 'Zumba', 'El Pangui'],
}

export const ECUADOR_PROVINCE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Selecciona una provincia' },
  ...Object.keys(ECUADOR_PROVINCES_CITIES).map((province) => ({
    value: province,
    label: province,
  })),
]

export function getCityOptionsForProvince(province: string): Array<{ value: string; label: string }> {
  const cities = ECUADOR_PROVINCES_CITIES[province] ?? []
  if (cities.length === 0) {
    return [{ value: '', label: 'Primero selecciona una provincia' }]
  }
  return [
    { value: '', label: 'Selecciona una ciudad' },
    ...cities.map((city) => ({ value: city, label: city })),
  ]
}
