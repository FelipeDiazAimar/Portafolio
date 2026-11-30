

## Registro compartido de postulaciones y datos (obligatorio)

Todo lo que se envía y todo dato que falte se guarda en un registro central de Felipe. Hoy la herramienta de shell de opencode no funciona en esta PC (error `pwsh.exe: Acceso denegado`), así que NO intentes ejecutar scripts: dejá todo en tu reporte y Felipe/Claude lo importan. (Si por algún motivo tu shell sí funciona, también podés usar `node apps/web/scripts/datos.mjs pedir "<pregunta>"` y `node apps/web/scripts/postulaciones.mjs registrar ...` desde `C:\Users\Asus\Desktop\Trabajo\PORTAFOLIO`.)

1. **Datos que NO tenés** (fecha de nacimiento, DNI, CUIL, domicilio, código postal, salario actual, referencias, cualquier otro dato personal que no figure arriba): NO lo inventes ni lo adivines. Cerrá ese formulario sin enviar, anotalo en SALTEADAS como "falta dato: <la pregunta textual del formulario>" y agregá esa pregunta a `datos_pendientes` (abajo). Felipe la completa en `/datos` y los próximos agentes ya la tendrán.
2. **Al final de tu reporte** agregá UN bloque de código con este formato exacto (JSON válido, sin comentarios; usá `[]` si no hay nada):

````
```json
{
  "postulaciones": [
    {
      "empresa": "Acme S.A.",
      "cargo": "Senior Full Stack Engineer",
      "via": "externa",
      "plataforma": "Lever",
      "url_oferta": "https://…",
      "modalidad": "remoto",
      "ubicacion": "Argentina",
      "cv_idioma": "en",
      "fecha": "2026-11-29T21:15",
      "descripcion": "Resumen de 2 a 5 líneas de lo que hace el puesto y la empresa.",
      "requisitos": "Los requisitos que pide la oferta (tecnologías, años, inglés).",
      "confirmacion": "Texto de confirmación que viste (ej. Application submitted!)",
      "notas": "Respuestas dudosas o cosas a revisar (ej. declaré 3 años de Go)"
    }
  ],
  "datos_pendientes": [
    "Date of birth",
    "Número de CUIL"
  ]
}
```
````

   Reglas del bloque: una entrada por cada postulación que VISTE confirmada en pantalla (nunca las no confirmadas); `via` es `easy_apply` o `externa`; `modalidad` es `remoto`, `hibrido` o `presencial`; `cv_idioma` es `es` o `en`; `fecha` en hora de Argentina (`AAAA-MM-DDTHH:MM`, podés omitirla). La `descripcion` y los `requisitos` los sacás de la oferta que ya abriste: no abras páginas extra solo para eso.
3. Antes de abrir una oferta, salteá las empresas que ya figuran en la lista "Ya postuladas" de este prompt.
