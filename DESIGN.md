---
name: Mis CVs (ABM de CVs, ruta /fda)
description: Mesa de trabajo oscura donde la hoja A4 del CV es lo único que brilla.
colors:
  mesa: "#14181d"
  panel: "#1a1f26"
  panel-alto: "#222932"
  tinta: "#eef1f5"
  tenue: "#8d98a7"
  acento: "#4aa3d8"
  acento-cv: "#2978ab"
  sobre-acento: "#04141f"
  ok: "#3fbf86"
  alerta: "#e6b422"
  peligro: "#ef6a6a"
  mesa-clara: "#dfe4ea"
  panel-claro: "#f4f6f9"
  tinta-clara: "#141b24"
  acento-claro: "#1f6e9f"
typography:
  display:
    fontFamily: "SF Pro Display, Inter, Segoe UI, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "SF Pro Display, Inter, Segoe UI, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "SF Pro Text, Inter, Segoe UI, system-ui, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "SF Pro Text, Inter, Segoe UI, system-ui, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.3
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.72rem"
    fontWeight: 500
rounded:
  pill: "999px"
  circle: "50%"
  card: "1rem"
  panel: "1.1rem"
  input: "0.8rem"
  option: "0.7rem"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.9rem"
  lg: "1.4rem"
components:
  button-primary:
    backgroundColor: "{colors.acento}"
    textColor: "{colors.sobre-acento}"
    rounded: "{rounded.pill}"
    height: "2.2rem"
    padding: "0.3rem 0.8rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pill}"
    height: "2.2rem"
  button-circle:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    rounded: "{rounded.circle}"
    size: "2.3rem"
  chip-estado:
    backgroundColor: "transparent"
    textColor: "{colors.tenue}"
    rounded: "{rounded.pill}"
    height: "1.85rem"
  chip-estado-activo:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.mesa}"
  input-busqueda:
    backgroundColor: "{colors.mesa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pill}"
  tarjeta-cv:
    backgroundColor: "transparent"
    textColor: "{colors.tinta}"
    rounded: "{rounded.card}"
    padding: "0.7rem 0.75rem"
---

# Design System: Mis CVs (ABM de CVs, ruta /fda)

Alcance: la ruta privada `/fda` (modo Operate). El portafolio público (`/`) es otra superficie con su propio mundo visual y sus tokens en `packages/config/tokens/tokens.css`; este documento no lo describe. El lenguaje descriptivo se infirió de lo implementado en `apps/web/src/components/Fda/Fda.module.css`, no de una entrevista.

## Overview

**Creative North Star: "La mesa del impresor"**

La interfaz es el escritorio y el CV es el papel. Todo lo que rodea a la hoja A4 se mantiene quieto, compacto y de un solo tono azul grisáceo, para que lo único con sombra de papel, color propio y tamaño real sea el currículum que se está armando. Se trabaja sobre la hoja, no sobre un formulario: se hace clic en un texto y se escribe.

Es una herramienta de uso diario y de un solo usuario, así que la densidad es alta y los controles son los conocidos (botones, menús, fichas, buscador). La personalidad vive en la forma: píldoras y círculos, un acento celeste tomado del CV mismo y un día en grande por cada CV de la lista.

**Key Characteristics:**
- Un solo acento (celeste del CV), usado para la acción principal, el foco y la selección.
- Formas redondas: píldoras para acciones y fichas, círculos para controles de un ícono.
- Sin tarjetas anidadas: la lista es plana y agrupada por mes; los datos del trabajo viven en un único panel.
- Tema oscuro por defecto y tema claro completo, con el mismo acento recalculado para contraste.

## Colors

Paleta fría y contenida: grises azulados para la mesa y un celeste que repite el azul del CV impreso.

### Primary
- **Celeste del CV** (#4aa3d8 en oscuro, #1f6e9f en claro): acción principal (Guardar, Nuevo CV), foco de teclado, selección en la lista, enlaces. Se usa en pocas superficies a la vez.

### Neutral
- **Mesa grafito** (#14181d / #dfe4ea): fondo de toda la pantalla.
- **Panel de tinta azul** (#1a1f26 / #f4f6f9): barra superior, panel lateral y panel de datos.
- **Panel elevado** (#222932 / #e8ecf1): hover y estados abiertos.
- **Tinta** (#eef1f5 / #141b24): texto principal.
- **Tenue** (#8d98a7 / #5d6978): metadatos, etiquetas de campo y textos de apoyo.

### Semantic
- **Verde** (#3fbf86): estado "rubro".
- **Dorado** (#e6b422): CV oficial.
- **Violeta** (#a78bfa): estado "otro".
- **Rojo** (#ef6a6a): borrar, errores, estado "descartado" y "Sin guardar".
- El estado "trabajo particular" usa el celeste y "borrador" el gris tenue.

### Named Rules
**The Paper-Only Rule.** El blanco puro y el azul #2978ab del CV aparecen solo dentro de la hoja. La interfaz nunca usa blanco puro de fondo.

**The One Accent Rule.** El celeste marca lo que se puede hacer ahora o lo que está seleccionado. Los estados del CV se distinguen con un punto de color, no con más acentos.

## Typography

**Display Font:** SF Pro Display (con Inter, Segoe UI, system-ui)
**Body Font:** SF Pro Text (con Inter, Segoe UI, system-ui)
**Label/Mono Font:** JetBrains Mono, solo para la tecla "/" del buscador

**Character:** La tipografía del sistema de Apple, nítida y neutra, en dos tamaños ópticos (Display para titulares y números, Text para lo operativo). SF Pro no se puede empaquetar en una web: se pide primero y donde no está (Windows, Android) entra Inter como equivalente libre.

### Hierarchy
- **Display** (700, 1.4rem, 1.15): título editable del CV.
- **Title** (700, 1rem): título del panel de datos y marca "FDA".
- **Day number** (700, 1.65rem, tabular): día en cada tarjeta de la lista.
- **Body** (400, 0.88rem, 1.5): campos y textos.
- **Label** (500, 0.78rem): etiquetas de campo, metadatos, horas (cifras tabulares).

### Named Rules
**The Tabular Rule.** Fechas, horas y conteos usan cifras tabulares para que la lista no tiemble al filtrar.

## Layout

Rejilla de tres zonas: barra superior fija, panel lateral de 300–360 px con buscador, fichas y lista, y área principal. El área principal tiene una fila de título y acciones y, debajo, dos columnas: la hoja (flexible, escalada al ancho, hasta 62 rem) y el panel de datos del trabajo (21 rem, 18,5 rem bajo 1180 px). Cada columna se desplaza por separado.

Bajo 900 px la lista y el editor son pantallas alternas y el editor apila hoja y datos. Los espacios son compactos (0,35–0,9 rem) y no se dejan márgenes vacíos alrededor de la hoja.

## Elevation & Depth

Casi plano: la separación se logra con capas tonales (mesa, panel, panel elevado) y un borde de 1 px. Solo dos cosas flotan: la hoja del CV, con sombra de papel, y los menús desplegables.

### Shadow Vocabulary
- **Papel** (`box-shadow: 0 1px 0 rgba(255,255,255,0.04) inset, 0 28px 60px -18px rgba(0,0,0,0.7), 0 6px 16px rgba(0,0,0,0.35)`): solo la hoja.
- **Menú** (`box-shadow: 0 16px 40px -8px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.2)`): menús desplegables.

### Named Rules
**The Flat-Until-Floating Rule.** Nada tiene sombra salvo lo que se separa de la superficie: la hoja y los menús abiertos.

## Shapes

Redondez generosa y con jerarquía: píldora (999 px) para botones, fichas, buscador y selector de estado; círculo para controles de un solo ícono; 1 rem para tarjetas de la lista; 1,1 rem para el panel de datos; 0,7–0,8 rem para opciones de menú y campos de texto. La hoja del CV tiene esquinas casi rectas (3 px) a propósito: es papel.

## Components

### Buttons
- **Shape:** píldora (999 px); altura 2,2 rem.
- **Primary:** fondo celeste, texto oscuro, peso 650.
- **Ghost (por defecto):** borde de 1 px, fondo transparente; hover sube al panel elevado.
- **Circle:** 2,3 rem, solo ícono, con `aria-label` y `title`.
- **Destructive:** texto rojo; la confirmación de borrar aparece en el mismo lugar ("¿Borrar? Sí, borrar / No").
- **Focus:** anillo de 2 px celeste con 2 px de separación.

### Chips (fichas de estado)
- **Style:** píldora con punto de color y conteo; la activa se invierte (fondo tinta, texto mesa).
- **State:** deshabilitada con opacidad 0,45 cuando el conteo es 0.

### Cards / Containers
- **Tarjeta de CV:** fila plana de día grande, título, puesto y empresa, estado y hora; activa con fondo celeste al 15 % y borde interior celeste. Sin sombra.
- **Panel de datos:** un solo contenedor redondeado de 1,1 rem; no se anidan tarjetas dentro.

### Inputs / Fields
- **Búsqueda:** píldora con lupa, botón circular para borrar y tecla "/" como atajo.
- **Campos:** fondo mesa, borde de 1 px, 0,8 rem de radio; el foco cambia el borde a celeste y suma un halo de 3 px al 22 %.
- **Estado del CV:** select propio con buscador (combobox): punto de color, lista filtrable y navegable con teclado. Estados: borrador, trabajo particular, rubro, descartado, otro.
- **Fecha:** calendario propio (semana de lunes a domingo) que se abre bajo el botón; el filtro por rango de fechas de la lista usa el mismo calendario con atajos de 7 días, 30 días y este mes.

### Menús desplegables
- Panel de 1 rem de radio con opciones de 2,25 rem; navegables con ↑ ↓, se cierran con Esc o clic afuera; la opción elegida lleva una marca.

### Qué sigue (inicio)
- Lista de tareas en columnas sin tarjetas: bloques separados por un filete, filas planas que abren el CV, y una barra segmentada por estado con su leyenda. Los avisos usan un fondo dorado suave, no un borde de color.

### Avisos con acción
- El aviso inferior puede llevar un botón en píldora ("Deshacer") y dura 10 s cuando lo lleva.

### La hoja editable (componente distintivo)
- El CV a tamaño A4 escalado al ancho; cada texto es editable con clic, con contorno punteado al pasar el cursor y contorno celeste al editar. Solo texto plano: no hay saltos de línea ni estructura nueva. El HTML guardado queda sin marcas de edición.

## Do's and Don'ts

### Do:
- **Do** dejar que la hoja sea el único elemento con color propio, sombra y tamaño real.
- **Do** usar píldora para acciones con texto y círculo para acciones de un solo ícono.
- **Do** comunicar el estado de un CV con el punto de color y el texto, nunca solo con color.
- **Do** mantener la edición sobre la hoja y los datos del trabajo siempre visibles al costado.
- **Do** dar a cada control un nombre de acción ("Guardar", "Descargar", "Hacer oficial").

### Don't:
- **Don't** mostrar código HTML al usuario: se edita el texto directo sobre el CV.
- **Don't** usar controles nativos del navegador (select, input de fecha) para filtros, orden, estado o fechas: existen los componentes propios.
- **Don't** anidar tarjetas ni agregar una barra de color lateral a las filas de la lista.
- **Don't** agregar márgenes o columnas vacías alrededor de la hoja: el espacio se reparte entre hoja y datos.
- **Don't** usar un segundo acento ni degradados de decoración.
