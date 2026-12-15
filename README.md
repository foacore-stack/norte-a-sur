# Norte a Sur

Juego diario: cada día aparecen 6 comunas de Chile y hay que ordenarlas de norte a sur. Se juega arrastrando las tarjetas con el dedo o con el mouse, o con las flechas ↑ y ↓ del teclado.

Está hecho con la plantilla de juegos diarios (`plantilla-daily`): Vite + TypeScript estricto, DOM sin frameworks y Vitest. No usa servidor: el puzzle sale de una semilla con la fecha, así que es el mismo para todos cada día.

## Cómo se juega

- Hay **6 intentos**. Después de cada uno, cada tarjeta se marca así:
  - 🟩 verde: está en su lugar y queda fija;
  - 🟨 amarillo: está a un solo lugar de donde va, arriba o abajo;
  - 🟥 rojo: está más lejos.
- Si se mueve una tarjeta ya probada, una etiqueta de color recuerda en qué lugar estaba.
- Cada tarjeta trae **pistas**: la población y la superficie se ven siempre. La región aparece tras el intento 2 y la provincia, tras el 4. En el desafío regional la región ya se conoce, así que la provincia aparece tras el intento 2.
- Se ordena por la **latitud de la cabecera comunal**: la ciudad o el pueblo donde está la municipalidad.
- Al terminar se muestra el orden correcto. Cada comuna aparece con su región y la distancia en km hasta la siguiente, en línea recta (fórmula del haversine).
- Al compartir, cada fila es una posición de norte a sur y cada columna, un intento:

  ```
  Norte a Sur #12 · 3/6
  ⬆️ Norte
  🟨🟩🟩
  🟥🟨🟩
  🟨🟨🟩
  🟨🟩🟩
  🟩🟩🟩
  🟥🟩🟩
  ⬇️ Sur
  ```

  Si se pierde, el marcador es `X/6`.

## Dificultad por día de la semana

La dificultad depende de dos medidas, ambas en grados de latitud y sobre el orden correcto:

- la **separación mínima**: lo mínimo que puede haber entre dos comunas vecinas;
- el **rango**: la distancia entre la primera comuna y la última.

| Día | Separación mínima | Rango máximo | Comunas |
|---|---|---|---|
| Lunes | 2,5° (≈ 280 km) | — | de todo Chile |
| Martes | 1,2° (≈ 135 km) | — | de todo Chile |
| Miércoles | 0,6° (≈ 65 km) | 8° | de todo Chile |
| Jueves | 0,3° (≈ 35 km) | 4° | de todo Chile |
| Viernes | 0,1° (≈ 11 km) | 1,5° | de todo Chile |
| Sábado y domingo | 0,1° | — | **desafío regional**: las 6 de una misma región |

**Umbral:** en un mismo puzzle, dos comunas nunca están a menos de **0,1° de latitud** (≈ 11 km). Más cerca que eso, el orden depende del punto de la ciudad desde el que se mide.

El desafío regional solo usa regiones con al menos 6 comunas separadas entre sí por 0,1° o más. Así queda fuera, por ejemplo, Arica y Parinacota, que tiene solo 4 comunas.

`npm run dificultad` genera un año de puzzles y muestra los promedios de cada día de la semana. Estos son los de los puzzles #1 a #365:

| Día | Sep. mínima media | Sep. media | Rango medio |
|---|---|---|---|
| Lunes | 3,01° | 5,34° | 26,7° |
| Martes | 1,56° | 4,13° | 20,7° |
| Miércoles | 0,75° | 1,40° | 7,0° |
| Jueves | 0,40° | 0,73° | 3,7° |
| Viernes | 0,13° | 0,27° | 1,35° |
| Sábado | 0,15° | 0,35° | 1,8° |
| Domingo | 0,16° | 0,42° | 2,1° |

En ese año aparecen 339 de las 343 comunas, y hay desafíos regionales en 13 regiones.

## Datos: las comunas

`src/juego/comunas.json` tiene **343 comunas**: las 346 de Chile menos 3 excluidas.

| Excluida | Motivo |
|---|---|
| Isla de Pascua (5201) | insular; por ahora queda fuera |
| Juan Fernández (5104) | insular; por ahora queda fuera |
| Antártica (12202) | su cabecera no está en el continente |

Cada comuna tiene:

- código INE;
- nombre;
- región;
- latitud y longitud;
- nombre de la cabecera;
- de dónde salió la coordenada;
- provincia, población (Censo 2017) y superficie en km², que se usan como pistas.

### Fuente

**Instituto Nacional de Estadísticas (INE), Censo 2017.** Son capas geográficas del portal *SIG Corporativo INE*, en ArcGIS Online (`services5.arcgis.com/hUyD8u3TeZLKPe4T`):

| Capa | Qué aporta |
|---|---|
| `Comuna_Densid_Superficie` | La lista oficial de comunas, con código, región, provincia, población y superficie. Trae 345: todas menos Antártica. |
| `Ciudades_2017` y `Pueblos_2017` | Entidades urbanas. El campo `TIPO` marca si son capital comunal, provincial o regional. |
| `Aldeas_2017` y `Caserios_2017` | Entidades rurales. |

- Fecha de consulta: 14 de diciembre de 2026.
- Coordenadas: WGS84 (`outSR=4326`), redondeadas a 4 decimales (≈ 10 m).

### Cómo se eligió la coordenada de cada comuna

1. **305 comunas**: la entidad urbana que el INE marca como capital (comunal, provincial o regional). Se usa el centroide de su polígono.
2. **34 comunas**: el INE no marca su capital.
   - Se buscó la cabecera por nombre en las capas de ciudades, pueblos, aldeas y caseríos.
   - Ejemplos: General Lagos → Visviri; Alto Biobío → Ralco; Camarones → Cuya; Cabo de Hornos → Puerto Williams.
   - La lista completa está en `CABECERAS`, en `scripts/construir-comunas.ts`.
3. **4 comunas**: su cabecera no aparece en las capas del INE.
   - Se usa el centroide del polígono comunal.
   - Son Ollagüe, Río Hurtado, Río Verde y Calera de Tango.

El campo `origen` de cada comuna dice cuál de los tres casos le tocó.

### Comprobaciones

`tests/comunas.test.ts` verifica que:

- el número de comunas por región coincide con el oficial: 346 en total, 343 sin las excluidas;
- no se repiten códigos ni nombres;
- todas las coordenadas caen dentro de Chile continental;
- algunas cabeceras conocidas están donde deben: Arica, Visviri, Santiago, Punta Arenas, Puerto Natales y Puerto Williams.

Para regenerar el archivo se descarga menos de 1 MB desde el INE:

```bash
npm run comunas
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre el servidor de desarrollo, con modo DEV |
| `npm test` | Corre las pruebas |
| `npm run verificar` | Revisa la configuración y un año de puzzles |
| `npm run dificultad` | Muestra el informe de dificultad por día de la semana |
| `npm run comunas` | Regenera `src/juego/comunas.json` desde el INE |
| `npm run build` | Comprueba los tipos y compila en `dist/` |
| `npm run preview` | Sirve `dist/` como en producción |

El modo DEV, la analítica opcional y la publicación en GitHub Pages funcionan igual que en la plantilla. Sus instrucciones están en el README de la plantilla.

## Antes de lanzar

El lanzamiento es el **14 de diciembre de 2026**, un lunes, así que el puzzle #1 cae en lunes.

Después del lanzamiento no se pueden cambiar `id`, `lanzamiento`, `generatePuzzle` ni `comunas.json`: el puzzle de cada día depende de todos ellos.
