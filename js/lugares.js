/* ==========================================================================
   Lugares para las listas del formulario (país → estado → ciudad).
   Para agregar una ciudad basta con sumarla a su estado; el orden lo pone la app.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C;
  const L = t => Object.fromEntries(t.trim().split('\n').map(r => { const [e, c] = r.trim().split(':'); return [e, c.split(',').map(x => x.trim())]; }));
  C.LUGARES = {
    OTRA: '__otra',
    /* Salen primero en la lista */
    FIJAS: ['Maracaibo', 'San Francisco'],
    PAISES: ['Venezuela', 'Colombia', 'Argentina', 'Bolivia', 'Brasil', 'Chile', 'Costa Rica', 'Cuba', 'Ecuador', 'España', 'Estados Unidos', 'Italia', 'México', 'Panamá', 'Perú', 'Portugal', 'República Dominicana', 'Trinidad y Tobago', 'Uruguay', 'Otro país'],
    ESTADOS: {
      Venezuela: L(`
        Amazonas:Puerto Ayacucho, San Fernando de Atabapo, Maroa, San Carlos de Río Negro, La Esmeralda, Isla Ratón
        Anzoátegui:Barcelona, Puerto La Cruz, Lechería, El Tigre, Anaco, Cantaura, Guanta, San José de Guanipa, Pariaguán, Puerto Píritu, Píritu, Clarines, Aragua de Barcelona, Soledad
        Apure:San Fernando de Apure, Guasdualito, Biruaca, Achaguas, Elorza, Mantecal, Bruzual, San Juan de Payara, El Amparo
        Aragua:Maracay, Turmero, La Victoria, Cagua, El Limón, Villa de Cura, Palo Negro, Santa Rita, Santa Cruz de Aragua, San Mateo, Las Tejerías, El Consejo, San Sebastián de los Reyes, Camatagua, Barbacoas, Colonia Tovar, Ocumare de la Costa
        Barinas:Barinas, Socopó, Santa Bárbara de Barinas, Barinitas, Ciudad Bolivia, Sabaneta, Barrancas, Ciudad de Nutrias, Libertad, Obispos
        Bolívar:Ciudad Guayana, Ciudad Bolívar, Upata, Caicara del Orinoco, El Callao, Tumeremo, Guasipati, Ciudad Piar, Santa Elena de Uairén, El Palmar, Maripa
        Carabobo:Valencia, Puerto Cabello, Guacara, Mariara, San Diego, Naguanagua, Los Guayos, Tocuyito, San Joaquín, Güigüe, Morón, Bejuma, Montalbán, Miranda
        Cojedes:San Carlos, Tinaquillo, Tinaco, El Baúl, Las Vegas, Libertad, El Pao, Macapo, Cojedes
        Delta Amacuro:Tucupita, Pedernales, Curiapo, Sierra Imataca
        Distrito Capital:Caracas
        Falcón:Coro, Punto Fijo, La Vela de Coro, Dabajuro, Tucacas, Chichiriviche, Puerto Cumarebo, Churuguara, Mene de Mauroa, Capatárida, Judibana, Pueblo Nuevo, Yaracal, Mirimire
        Guárico:San Juan de los Morros, Calabozo, Valle de la Pascua, Zaraza, Altagracia de Orituco, Tucupido, El Sombrero, Las Mercedes, Camaguán, Santa María de Ipire, Ortiz, El Socorro
        La Guaira:La Guaira, Catia La Mar, Maiquetía, Macuto, Caraballeda, Naiguatá, Carayaca
        Lara:Barquisimeto, Cabudare, Carora, El Tocuyo, Quíbor, Duaca, Sanare, Sarare, Siquisique
        Mérida:Mérida, El Vigía, Ejido, Tovar, Nueva Bolivia, Lagunillas, Bailadores, Santa Cruz de Mora, Timotes, Mucuchíes, Caja Seca, Arapuey, Tucaní, Zea, Tabay
        Miranda:Los Teques, Guarenas, Guatire, Petare, Baruta, Chacao, El Hatillo, Charallave, Cúa, Ocumare del Tuy, Santa Teresa del Tuy, Santa Lucía, San Antonio de los Altos, Carrizal, Higuerote, Caucagua, Río Chico, San Francisco de Yare
        Monagas:Maturín, Punta de Mata, Temblador, Caripito, Caripe, Barrancas del Orinoco, Jusepín, Quiriquire, Aragua de Maturín, Caicara de Maturín, Santa Bárbara
        Nueva Esparta:Porlamar, Pampatar, La Asunción, Juan Griego, Villa Rosa, San Juan Bautista, El Valle del Espíritu Santo, Punta de Piedras, Santa Ana, Boca de Río, San Pedro de Coche
        Portuguesa:Acarigua, Araure, Guanare, Villa Bruzual, Turén, Biscucuy, Píritu, Ospino, Guanarito, Agua Blanca, Papelón, Chabasquén
        Sucre:Cumaná, Carúpano, Güiria, Cariaco, Cumanacoa, Araya, Irapa, Río Caribe, Casanay, El Pilar, Marigüitar, Yaguaraparo
        Táchira:San Cristóbal, Táriba, Rubio, San Antonio del Táchira, La Fría, Colón, Ureña, La Grita, Capacho Nuevo, Santa Ana del Táchira, Palmira, Coloradito, Abejales, El Piñal, Michelena, Pregonero, Seboruco
        Trujillo:Valera, Trujillo, Boconó, Sabana de Mendoza, Pampán, Pampanito, Betijoque, Escuque, Carache, Monay, La Quebrada, Santa Apolonia
        Yaracuy:San Felipe, Yaritagua, Chivacoa, Nirgua, Cocorote, Independencia, Urachiche, Aroa, Guama, Sabana de Parra, Yumare
        Zulia:Maracaibo, San Francisco, Cabimas, Ciudad Ojeda, Lagunillas, Machiques, La Villa del Rosario, San Carlos del Zulia, Santa Bárbara del Zulia, Los Puertos de Altagracia, Santa Rita, La Concepción, La Cañada de Urdaneta, San Rafael de El Moján, Santa Cruz de Mara, Sinamaica, Paraguaipoa, Bachaquero, Mene Grande, San Timoteo, Tía Juana, Encontrados, Casigua El Cubo, Caja Seca, Bobures, El Chivo, Isla de Toas, Isla de San Carlos, El Guayabo, El Carmelo, Potreritos, Carrasquero, Punta Gorda`),
      Colombia: L(`
        Amazonas:Leticia, Puerto Nariño
        Antioquia:Medellín, Bello, Itagüí, Envigado, Apartadó, Turbo, Rionegro, Caucasia, Sabaneta, La Estrella, Copacabana, Chigorodó
        Arauca:Arauca, Arauquita, Saravena, Tame, Fortul
        Atlántico:Barranquilla, Soledad, Malambo, Sabanalarga, Puerto Colombia, Galapa, Baranoa
        Bogotá D. C.:Bogotá
        Bolívar:Cartagena, Magangué, Turbaco, Arjona, El Carmen de Bolívar, Mompox, San Juan Nepomuceno
        Boyacá:Tunja, Duitama, Sogamoso, Chiquinquirá, Paipa, Puerto Boyacá
        Caldas:Manizales, La Dorada, Chinchiná, Villamaría, Riosucio
        Caquetá:Florencia, San Vicente del Caguán, Puerto Rico
        Casanare:Yopal, Aguazul, Villanueva, Paz de Ariporo, Tauramena
        Cauca:Popayán, Santander de Quilichao, Puerto Tejada, Patía
        Cesar:Valledupar, Aguachica, Codazzi, Bosconia, La Jagua de Ibirico, Curumaní, El Copey
        Chocó:Quibdó, Istmina, Tadó, Acandí
        Córdoba:Montería, Lorica, Cereté, Sahagún, Montelíbano, Planeta Rica, Tierralta
        Cundinamarca:Soacha, Facatativá, Zipaquirá, Chía, Fusagasugá, Girardot, Mosquera, Madrid, Funza, Cajicá
        Guainía:Inírida
        Guaviare:San José del Guaviare, Calamar
        Huila:Neiva, Pitalito, Garzón, La Plata
        La Guajira:Riohacha, Maicao, Uribia, Manaure, San Juan del Cesar, Fonseca, Villanueva, Barrancas, Albania, Dibulla
        Magdalena:Santa Marta, Ciénaga, Fundación, El Banco, Plato, Aracataca
        Meta:Villavicencio, Acacías, Granada, Puerto López
        Nariño:Pasto, Tumaco, Ipiales, Túquerres
        Norte de Santander:Cúcuta, Ocaña, Villa del Rosario, Los Patios, Pamplona, Tibú, El Zulia, Puerto Santander, Convención
        Putumayo:Mocoa, Puerto Asís, Orito
        Quindío:Armenia, Calarcá, La Tebaida, Montenegro, Quimbaya
        Risaralda:Pereira, Dosquebradas, Santa Rosa de Cabal, La Virginia
        San Andrés y Providencia:San Andrés, Providencia
        Santander:Bucaramanga, Floridablanca, Girón, Piedecuesta, Barrancabermeja, San Gil, Socorro
        Sucre:Sincelejo, Corozal, San Marcos, Tolú, Sampués
        Tolima:Ibagué, Espinal, Melgar, Líbano, Honda, Chaparral
        Valle del Cauca:Cali, Palmira, Buenaventura, Tuluá, Buga, Cartago, Jamundí, Yumbo
        Vaupés:Mitú
        Vichada:Puerto Carreño, La Primavera`)
    },
    PARROQUIAS: L(`
      Maracaibo:Antonio Borjas Romero, Bolívar, Cacique Mara, Caracciolo Parra Pérez, Cecilio Acosta, Chiquinquirá, Coquivacoa, Cristo de Aranza, Francisco Eugenio Bustamante, Idelfonso Vásquez, Juana de Ávila, Luis Hurtado Higuera, Manuel Dagnino, Olegario Villalobos, Raúl Leoni, San Isidro, Santa Lucía, Venancio Pulgar
      San Francisco:San Francisco, El Bajo, Domitila Flores, Francisco Ochoa, Los Cortijos, Marcial Hernández, José Domingo Rus
      Almirante Padilla:Isla de Toas, Monagas
      Baralt:San Timoteo, General Urdaneta, Libertador, Marcelino Briceño, Pueblo Nuevo, Manuel Guanipa Matos
      Cabimas:Ambrosio, Arístides Calvani, Carmen Herrera, Germán Ríos Linares, Jorge Hernández, La Rosa, Punta Gorda, Rómulo Betancourt, San Benito
      Catatumbo:Encontrados, Udón Pérez
      Colón:Moralito, San Carlos del Zulia, Santa Bárbara, Santa Cruz del Zulia, Urribarrí
      Francisco Javier Pulgar:Carlos Quevedo, Francisco Javier Pulgar, Simón Rodríguez
      Guajira:Alta Guajira, Elías Sánchez Rubio, Guajira, Sinamaica
      Jesús Enrique Lossada:José Ramón Yépez, La Concepción, Mariano Parra León, San José
      Jesús María Semprún:Barí, Jesús María Semprún
      La Cañada de Urdaneta:Andrés Bello, Chiquinquirá, Concepción, El Carmelo, Potreritos
      Lagunillas:Alonso de Ojeda, Campo Lara, Eleazar López Contreras, Libertad, Venezuela
      Machiques de Perijá:Bartolomé de las Casas, Libertad, Río Negro, San José de Perijá
      Mara:La Sierrita, Las Parcelas, Luis de Vicente, Monseñor Marcos Sergio Godoy, Ricaurte, San Rafael, Tamare
      Miranda:Altagracia, Ana María Campos, Faría, San Antonio, San José
      Rosario de Perijá:Donaldo García, El Rosario, Sixto Zambrano
      Santa Rita:El Mene, José Cenobio Urribarrí, Pedro Lucas Urribarrí, Santa Rita
      Simón Bolívar:Manuel Manrique, Rafael María Baralt, Rafael Urdaneta
      Sucre:Bobures, El Batey, Gibraltar, Heras, Monseñor Arturo Álvarez, Rómulo Gallegos
      Valmore Rodríguez:La Victoria, Rafael Urdaneta, Raúl Cuenca`)
  };
  C.LUGARES.orden = l => { const fx = C.LUGARES.FIJAS; return l.slice().sort((a, b) => ((fx.indexOf(b) >= 0) - (fx.indexOf(a) >= 0)) || a.localeCompare(b, 'es')); };
})();
