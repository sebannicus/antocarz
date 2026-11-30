# Bot Antocarz — Paso a paso cambios v4.2 (2026-11-18)

Base: blueprint `18.11.2026Integration Webhooks.blueprint.json` + hoja "Hoja 1" exportada el 18-11 (395 filas desde el 03-11).
Todo **a mano en Make, un paso a la vez, guardando y probando entre pasos** (lección 2026-06-15: nada por API).

## Diagnóstico (03-11 → 18-11)

| Problema | Dato | Causa |
|---|---|---|
| Leads casi todos a Jonathan | 149 handoffs: **13 Lautaro**, 9 Balmaceda, **127 sin sucursal** (68 vacío + 59 "null"). Antes de v4: 438 Lautaro / 265 Balmaceda | v4 dejó de preguntar la sucursal y le pidió al modelo poner `lautaro` por defecto; no lo hace. M69 manda a Jonathan todo lo que no sea exactamente `"lautaro"` |
| Texto "null" en la hoja | 89 filas con Sucursal = `null` | El esquema del prompt tenía `"…, o null"` entre comillas: el modelo copia la **palabra** "null". Para Make es un dato real: `ifempty()` no lo filtra, pisa el dato bueno del Data Store y puede llegar "Cliente: null" en el template |
| Avisos duplicados al equipo | 40 de 96 conversaciones con handoff tienen 2–4 handoffs | El cliente manda los datos en mensajes separados (mediana 1 min entre mensajes, p90 6 min; 2/3 de los clientes siguen escribiendo después del 1er handoff) y cada mensaje vuelve a derivar |
| Datos que se pierden | El modelo no ve lo guardado en el Data Store, solo el historial de texto | Cuando no lo re-extrae, devuelve null; y si devuelve "null", borra lo guardado |

## Diseño nuevo

1. **El bot va guardando** cada dato en el Data Store (M53 y M66), limpiando el "null" y sin pisar lo que ya había.
2. **El bot ve lo guardado:** el prompt recibe un bloque *DATOS YA REGISTRADOS* (nombre, vehículo, servicio, localidad, sucursal, ya derivado).
3. **La sucursal la decide Make:** Balmaceda solo si el cliente la nombró (en este mensaje o antes); todo lo demás va a **Lautaro**.
4. **Un solo aviso por cliente cada 24 h:** el template sale al instante en el primer handoff; los handoffs siguientes del mismo cliente dentro de 24 h no mandan otro. Los datos que lleguen después quedan en el Data Store y en "Hoja 1" (no en el WhatsApp del equipo).

> **Restricción (decisión 2026-11-18): cero operaciones extra. Nada de escenarios nuevos ni programados.** Se descartó el aviso consolidado con escenario cada 5–10 min por consumo (+1.600 a +8.600 operaciones/mes). Esta versión no agrega módulos y ahorra los templates duplicados.

---

## Paso 0 — Respaldo
Make → escenario principal → `…` → **Export Blueprint** (ya existe el del 18-11 en `Descargas\archivosantocarz`). Avisa a Jonathan y Lautaro que pueden recibir leads de prueba ("PRUEBA").

## Paso 1 — Data Store: campos nuevos
Data stores → `antocarz_sessions` → *Data structure* → Edit → **Add item**:
- `lead_pending` (Text)
- `lead_sent_at` (Number)

Save. No cambia el comportamiento.

## Paso 2 — Limpieza de datos en M53 (rama chat) y M66 (rama handoff)
Mismos valores en los dos módulos. El resto de los campos, **sin cambios**.

| Campo | Valor nuevo |
|---|---|
| `client_name` | `{{if(lower(16.client_name) = "null"; 14.client_name; ifempty(16.client_name; 14.client_name))}}` |
| `booking_vehicle` | `{{if(lower(16.vehicle) = "null"; 14.booking_vehicle; ifempty(16.vehicle; 14.booking_vehicle))}}` |
| `booking_service` | `{{if(lower(16.service) = "null"; 14.booking_service; ifempty(16.service; 14.booking_service))}}` |
| `locality` | `{{if(lower(16.locality) = "null"; 14.locality; ifempty(16.locality; 14.locality))}}` |
| `booking_branch` | `{{if(16.branch = "balmaceda"; "balmaceda"; if(16.branch = "lautaro"; "lautaro"; if(14.booking_branch = "balmaceda"; "balmaceda"; "lautaro")))}}` |

- Si el modelo manda el texto "null" o nada, se queda el dato guardado (`14.`); si manda un dato real, ese manda.
- `booking_branch`: si el cliente nombró Balmaceda alguna vez, se queda en Balmaceda; si no, Lautaro.

**Prueba:** borra tu registro del Data Store, escribe "Hola" → "quiero polarizar" → "Peugeot 208 2025" → "La Serena". Revisa el registro: vehículo y localidad guardados, `booking_branch` = `lautaro`, ningún campo con el texto "null".

## Paso 3 — Columna Sucursal en la hoja (M67 y M68)
Valor `6` (columna G) en los dos módulos:
```
{{if(16.branch = "balmaceda"; "balmaceda"; if(16.branch = "lautaro"; "lautaro"; if(14.booking_branch = "balmaceda"; "balmaceda"; "lautaro")))}}
```
Desde aquí la hoja muestra a quién le corresponde el lead, nunca "null" ni vacío.

## Paso 4 — Un solo aviso por cliente (sin escenario nuevo, 0 operaciones extra)

Hoy la ruta handoff es **M63 → M69 → M66 → M68**. Un filtro antes del M69 cortaría también M66 y M68 (historial y hoja), así que primero se mueve el M69 al final.

### 4a. M66 — campo `lead_sent_at` (marca cuándo salió el último aviso)
```
{{if(ifempty(14.lead_sent_at; 0) < parseNumber(formatDate(addHours(now; -24); "X")); parseNumber(formatDate(now; "X")); 14.lead_sent_at)}}
```
Si no hubo aviso en las últimas 24 h, escribe la hora actual (en segundos); si lo hubo, conserva la anterior. `lead_pending` queda en blanco (no se usa). OK → Save.

### 4b. Mover el M69 al final de la ruta
1. Clic derecho en el enlace **M63 → M69** → *Unlink*.
2. Clic derecho en el enlace **M69 → M66** → *Unlink*.
3. Arrastra desde la media luna derecha de **M63** hasta **M66**.
4. Arrastra desde la media luna derecha de **M68** hasta **M69**.
Resultado: **M63 → M66 → M68 → M69**. Ningún mapeo cambia: el M69 sigue leyendo `16.` y `14.` (valores de antes de la actualización).

### 4c. Filtro en el enlace M68 → M69
Llave inglesa → *Set up a filter* → Label `primer aviso 24h`:
- Condición: `{{ifempty(14.lead_sent_at; 0)}}`
- Operador: *Numeric operators → Less than*
- Valor: `{{parseNumber(formatDate(addHours(now; -24); "X"))}}`

### 4d. M69 — destinatario y datos con lo guardado
| Campo | Valor nuevo |
|---|---|
| `to` | `{{if(16.branch = "balmaceda"; 56931258163; if(16.branch = "lautaro"; 56997371969; if(14.booking_branch = "balmaceda"; 56931258163; 56997371969)))}}` |
| `body_1` | `{{if(lower(16.locality) = "null"; ifempty(14.locality; "Por confirmar"); ifempty(16.locality; ifempty(14.locality; "Por confirmar")))}}` |
| `body_4` | `{{if(16.branch = "balmaceda"; "Balmaceda 2033"; if(16.branch = "lautaro"; "Lautaro 812"; if(14.booking_branch = "balmaceda"; "Balmaceda 2033"; "Lautaro 812")))}}` |

`body_0`, `body_2` y `body_3`: misma idea — envolver en `if(lower(16.X) = "null"; …)`:
- `body_0`: `{{if(lower(16.client_name) = "null"; ifempty(14.client_name; "Por confirmar"); ifempty(16.client_name; ifempty(14.client_name; "Por confirmar")))}}`
- `body_2`: `{{if(lower(16.vehicle) = "null"; ifempty(14.booking_vehicle; "Por confirmar"); ifempty(16.vehicle; ifempty(14.booking_vehicle; "Por confirmar")))}}`
- `body_3`: `{{replace(if(lower(16.service) = "null"; ifempty(14.booking_service; "Por confirmar"); ifempty(16.service; ifempty(14.booking_service; "Por confirmar"))); "/\s+/g"; space)}}`

Save.

### ✅ Prueba
1. Borra tu registro. Escribe "Quiero cotizar polarizado para mi Kia Rio 2015, soy de Coquimbo" → deriva → **llega 1 template a Lautaro**, sin "null". En Browse: `lead_sent_at` con un número (ej. 1763…).
2. Sin borrar el registro, escribe "y también quiero una alarma" (fuerza otro handoff) → **no llega template**; la hoja sí registra la fila `handoff` y `lead_sent_at` **no cambia**.
3. Borra el registro y repite con el mensaje web "Hola Antocarz sucursal Balmaceda… (Cód: …)" + un vehículo → template a **Jonathan**, "Balmaceda 2033".
4. Si en la prueba 2 llega un segundo template: en *History* abre la ejecución, mira el valor de `14.lead_sent_at` y el resultado del filtro, y revisa el campo de 4a.

**Volver atrás:** borrar el filtro de 4c (todo vuelve a como estaba, salvo el orden de módulos, que no afecta).


## Paso 5 — Prompt v4.2 en M32
Mensaje **System**: borrar todo y pegar `system-prompt-antocarz-solo-info.md` desde "Eres **Anto**…" hasta el final. Comprueba que las expresiones `{{…}}` del bloque *DATOS YA REGISTRADOS* queden como píldoras de Make. Save.

**Pruebas** (borra tu registro antes de cada una):

| # | Mensajes | Esperado |
|---|---|---|
| 1 | "quiero polarizar" → "Peugeot 208 2025" → "La Serena" | 1° mensaje: pregunta única (vehículo + sector). 2° o 3°: handoff con **1 template** a Lautaro. Si llega otro dato después: "Anotado ✅…" (chat), sin template |
| 2 | Mensaje web "sucursal Balmaceda … (Cód: …)" → "Chery Arrizo 3 2018" → "Coquimbo" | Template a **Jonathan**, sucursal Balmaceda 2033 |
| 3 | "¿qué es CarPlay?" | Chat, sin lead; en la hoja Sucursal = `lautaro`, nunca "null" |
| 4 | Prueba 1 completa → "gracias" → "ok" | No saluda de nuevo, sin template nuevo |

## Después
- Re-auditar en 1 semana con un export nuevo de "Hoja 1": proporción Lautaro/Balmaceda, filas con "null", conversaciones con más de 1 handoff.
- Actualizar `CLAUDE.md` y la nota *Bot WhatsApp Antocarz* del Cerebro: bot **v4.2**.
