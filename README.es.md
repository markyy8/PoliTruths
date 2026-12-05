# Dicho vs. Hecho

[English](README.md) · **Español**

**¿Cumple el Gobierno de España lo que promete?** Esta web recoge las promesas
públicas del Gobierno, las compara con lo que de verdad se publica en el Boletín
Oficial del Estado (BOE) y muestra el resultado, con la prueba a un clic.

**Web → https://dichovshecho.markyy.dev/**

[![Captura de la web](docs/screenshot.jpg)](https://dichovshecho.markyy.dev/)

## Qué hace

- **Recoge promesas automáticamente** de La Moncloa: notas de prensa, discursos y
  referencias del Consejo de Ministros, cada 3 horas.
- **Clasifica cada promesa** por tema (social, economía, medio ambiente,
  infraestructuras, instituciones, política exterior, legislativo) y guarda cuándo,
  dónde y quién la hizo.
- **Sigue su resultado**: *cumplida*, *parcial*, *en curso* o *no cumplida*, siempre
  con su prueba: una norma del BOE, una comunicación oficial o una noticia.
- **Muestra la economía al llegar y ahora** para cada Gobierno: PIB, paro, ocupados,
  inflación, salario mínimo, vivienda, deuda, déficit y prima de riesgo, con datos
  del INE, Eurostat y el BOE.
- **Sigue al próximo Gobierno antes de que empiece**: tras las elecciones del 29 de
  noviembre de 2026, recoge las promesas de los programas de PP y Vox, sin
  puntuarlas hasta que haya un Gobierno.

## Cómo funciona

1. Cada 3 horas, un Worker de Cloudflare (`scheduler/`) lanza GitHub Actions, que lee La Moncloa, el BOE, el INE y Eurostat.
2. Detecta dos tipos de promesa: **leyes** que el Gobierno aprueba como anteproyecto
   o proyecto, y **anuncios** de acciones futuras («aprobaremos…», «vamos a construir…»).
3. Busca en el BOE la ley o el decreto que la cumple. Si el Gobierno termina su
   mandato o vence el plazo anunciado sin pruebas, la promesa pasa a *no cumplida*.
4. Publica el resultado como una web estática en GitHub Pages. Coste: 0 €.

## Principios

- **Pruebas, no opiniones.** Cada estado enlaza a un documento oficial o a una
  fuente de prensa identificada.
- **Etiquetas honestas.** Cada promesa indica quién decidió su estado: *Estado
  automático*, *Con fuentes · sin revisar* o *Revisada* por una persona.
- **Solo pruebas estatales.** Las leyes autonómicas, que también salen en el BOE,
  se descartan.
- **Nada se puntúa antes de gobernar.** Las promesas de un Gobierno en formación se
  registran, pero se evalúan solo cuando toma posesión.
- **Economía sin colores.** Cada dato indica su periodo y su fuente, y se recuerda
  que la economía no depende solo del Gobierno.

## Limitaciones

- La detección y el cruce con el BOE se basan en palabras clave: pueden fallar. Por
  eso todo estado automático está marcado y se puede revisar.
- Las promesas de Gobiernos anteriores se añaden a mano en `data/curated/promises.json`.

## ¿Has visto un error?

[Abre una incidencia](https://github.com/markyy8/PoliTruths/issues/new/choose) con
el formulario «Error en una promesa» o «Nueva promesa». Siempre hace falta un enlace
a la fuente. Es un proyecto personal mantenido por [@markyy8](https://github.com/markyy8),
que revisa cada cambio antes de publicarlo.

## Licencia y cita

- **Código:** [MIT](LICENSE) © Marc Carrillos Estévez
- **Datos:** [CC BY 4.0](data/LICENSE.md). Puedes reutilizarlos citando:
  *Dicho vs. Hecho — Marc Carrillos Estévez, https://dichovshecho.markyy.dev/*

Hecho con ayuda de herramientas de IA (Claude Code para el código; Gemini para los grabados y
la guía de diseño); la idea, las
fuentes y los criterios editoriales son del autor. Proyecto independiente, sin
afiliación con el Gobierno de España ni con ningún partido.

La documentación técnica completa está en el [README en inglés](README.md).
