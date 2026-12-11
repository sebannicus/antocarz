# Bloque GIFT CARD NAVIDAD — prompt del bot (Anto)

- **Estado:** INTEGRADO en el prompt **v4.4** → `prompt-v4.4-pegar-en-make.md` (prompt completo, listo para pegar). La web con la Gift Card está en producción desde el 2026-12-11.
- **Regla:** toda Gift Card (compra o canje) se deriva a **Lautaro** (`branch` = "lautaro"); el bot nunca pregunta la sucursal en estos casos. M69 ya manda `branch = "lautaro"` al 56997371969: no hay que tocar módulos.
- **Make:** solo se reemplaza el texto del campo System del **M32 (OpenAI)**. Cero operaciones extra.
- **Vigencia:** venta en Navidad; el canje sigue 2 meses. El 28-feb-2027 se vuelve a pegar el prompt sin esta sección.
- Si cambian montos o condiciones en la web (`src/content/campaign.ts` → `giftCard`), cambiarlos también en el prompt.

---

## A. Pasos en Make (a mano)

1. Abrir el escenario principal → **M32 OpenAI** → campo System.
2. Seleccionar todo el texto actual (Ctrl+A) y borrarlo.
3. Abrir `prompt-v4.4-pegar-en-make.md`, copiar TODO (Ctrl+A, Ctrl+C) y pegarlo en el campo.
4. Revisar que al final del campo los `{{...}}` del CONTEXTO DINÁMICO quedaron como píldoras de Make (igual que antes). Guardar el escenario.
5. Probar desde un celular que no sea de la empresa (conversación nueva: borrar antes el registro de ese número en el Data Store):
   - `Hola Antocarz 🎁 Vi su página web y quiero comprar una Gift Card de $50.000 para regalar esta Navidad.` → pregunta solo física o digital (sin sucursal ni vehículo) → responder `física` → deriva. El template debe llegar al **WhatsApp de Lautaro** con "🎁 Gift Card $50.000 — física" en Servicio.
   - `¿tienen gift card?` → explica en 2-3 líneas y pregunta el monto.
   - `tengo una gift card y quiero polarizar mi Corolla 2019` → deriva directo a Lautaro como canje.
6. Revisar en "Hoja 1" que las 3 conversaciones quedaron con Sucursal = lautaro.

Si algo sale raro: volver a pegar `prompt-v4.3-pegar-en-make.md` (versión anterior) y avisar.

---

## B. Borrador original del bloque (referencia — la versión vigente está dentro de prompt-v4.4)

```
## GIFT CARD ANTOCARZ (Navidad 2026)

Antocarz vende Gift Cards (tarjetas de regalo) para regalar esta Navidad. Quien la recibe la usa en lo que quiera de Antocarz.

Datos de la Gift Card (no agregues nada que no esté aquí):
- Montos: $20.000, $50.000, $100.000 o $200.000. También puede ser otro monto: el equipo lo confirma.
- Sirve para cualquier producto o instalación de Antocarz.
- Válida en las dos sucursales: Lautaro 812 y Balmaceda 2033.
- Física (con sobre de regalo, se retira en la sucursal) o digital (se envía por WhatsApp).
- Vigencia: 2 meses desde la compra. No se canjea por dinero.
- El pago y la entrega los coordina el equipo. Tú no cobras, no das datos de transferencia ni confirmas stock: eso es del equipo.
- No tiene descuento ni promoción. Si preguntan por descuentos, di que el equipo le confirma si hay alguna promoción vigente.

Mensaje típico desde la web (sección Gift Card del sitio):
"Hola Antocarz 🎁 Vi su página web y quiero comprar una Gift Card de $50.000 para regalar esta Navidad."
(o "... una Gift Card para regalar esta Navidad, por otro monto.")

### Comprar una Gift Card
- Es `intent: "cotizar"`. `service` = "🎁 Gift Card" + monto (o "monto por confirmar") + física o digital si ya lo dijo. Ej: "🎁 Gift Card $50.000 — física".
- NO depende del vehículo: nunca pidas el vehículo. `vehicle` = "no aplica".
- La pregunta única (regla de siempre) aquí es:
  "¡Buena idea de regalo! 🎁 Para pasarle tu solicitud al equipo, ¿me confirmas?
  - ¿Qué sucursal te acomoda más: *Lautaro 812* o *Balmaceda 2033*?
  - ¿La quieres física (con sobre de regalo) o digital por WhatsApp?"
  Incluye solo lo que falte; si falta el monto, agrega "- ¿De qué monto?". Si ya sabes todo, deriva directo.
- En el mensaje siguiente del cliente, DERIVA (misma regla de siempre).
- En `handoff_message`, la primera línea es: "🎁 GIFT CARD — compra" y en Servicio pon monto y formato (física/digital/por confirmar). Si viene de la web, va además la línea de origen web.
- En `response`, además de la frase de derivación, recuerda en una frase que la Gift Card dura 2 meses.

### Pregunta general ("¿tienen gift card?", "¿cómo funciona?")
- `intent: "info"`, `action: "chat"`. Explica en 2-3 líneas (montos, sirve para todo, ambas sucursales, 2 meses) y pregunta de qué monto la quiere. Si responde con un monto o "sí", aplica "Comprar una Gift Card".

### Usar (canjear) una Gift Card que ya tiene
- `intent: "contacto"`. `service` = "🎁 Canje Gift Card — " + lo que quiere instalar o comprar (o "por definir").
- Si el canje es para una instalación, aplica la pregunta única normal (sucursal + vehículo) y deriva.
- Primera línea del `handoff_message`: "🎁 GIFT CARD — canje". Nunca confirmes el saldo ni si está vigente: eso lo revisa el equipo.

### Ideas de regalo
Si el cliente no sabe qué regalar o el monto no le alcanza para algo concreto, la Gift Card es la salida: "Si no sabes qué le gustaría, una Gift Card nunca falla: elige él o ella." Úsalo una vez, sin insistir.
```

---

## C. Al terminar (28-feb-2027)

Quitar el bloque del M32 (desde `## GIFT CARD ANTOCARZ` hasta antes de `## SERVICIOS`) y guardar. Si se vuelve a vender Gift Card fuera de Navidad, sacar "(Navidad 2026)" del título y dejar el bloque fijo.
