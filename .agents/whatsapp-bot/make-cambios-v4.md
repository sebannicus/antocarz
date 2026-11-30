# Bot Antocarz — Paso a paso cambios v4 (2026-11-02)

Escenario: **Integration Webhooks** (principal). Todo a mano en la interfaz de Make, **un cambio a la vez**, guardando y probando entre bloques (lección 2026-06-15: nada por API).

Origen: auditoría de la hoja de conversaciones (may–nov 2026) — ~194 leads con intención sin handoff, 34 falsos handoff, 109 handoffs duplicados.

---

## Paso 0 — Antes de tocar nada

1. **Respaldo:** Make → escenario → `...` → Export Blueprint (ya existe `Integration Webhooks02112026.blueprint.json` en Descargas). Make también guarda versiones: `...` → *Previous versions*.
2. **Avisar a Jonathan y Lautaro** que hoy van a recibir leads de prueba (nombre "PRUEBA").
3. **Caso Aland (02-11 9:34):** en *History* del escenario abre esa ejecución → módulo 69 → output. Si hay `messages[].id` (wamid), Meta lo aceptó y falló la entrega (ver Paso C1). Confirmar también que se revisó el celular **de Lautaro (+56 9 9737 1969)**, que es donde van los leads `lautaro`.

---

## BLOQUE A — Bugs (sin cambiar el comportamiento del bot)

### A1. Procesamiento secuencial
Escenario → ⚙️ *Scenario settings* → activar **Sequential processing** → OK → Save.
> Evita que dos mensajes seguidos del mismo cliente pisen el historial.

### A2. Módulo 53 (Data Store — Update record, rama chat)
| Campo | Valor nuevo |
|---|---|
| `handoff_done` | `{{14.handoff_done}}` (reescribe el valor que ya tenía; en el blueprint 03-11 seguía exportado como `""`) |
| `locality` | `{{ifempty(16.locality; 14.locality)}}` (también en el módulo 66) |
| `client_name` | `{{ifempty(16.client_name; 14.client_name)}}` |
| `booking_branch` | `{{ifempty(16.branch; 14.booking_branch)}}` |
| `booking_service` | `{{ifempty(16.service; 14.booking_service)}}` |
| `booking_vehicle` | `{{ifempty(16.vehicle; 14.booking_vehicle)}}` |
| `history` | ver abajo |

`history` (3 líneas — usa Enter dentro del campo para el salto de línea):
```
{{14.history}}
Cliente: {{11.message_text}}
Anto: {{16.response}}
```
El resto de los campos, sin cambios.
> Antes: cada "Gracias" después de un handoff dejaba al lead como *no derivado*, y nombre/vehículo/servicio nunca se guardaban (leían `16.booking.*`, que ya no existe).

### A3. Módulo 66 (Data Store — Update record, rama handoff)
Mismos cambios de `client_name`, `booking_branch`, `booking_service`, `booking_vehicle` e `history` que en A2. **`handoff_done` se queda en `true`.**

### ✅ Prueba bloque A
Desde tu número: Data Store `antocarz_sessions` → borra el registro de tu teléfono → escribe al bot una conversación corta → revisa que el registro guarde `history` con saltos de línea y `booking_service`.

---

## BLOQUE B — Prompt v4 (infraestructura primero, prompt al final)

### B1. Módulo 16 (Parse JSON) — estructura de datos
Abrir el módulo → *Data structure* → Edit → **Add item**:
- `intent` (Text)
- `branch` (Text) — si no existe ya

Save.

### B2. Módulo 69 (Template a Jonathan/Lautaro)
1. **Quitar el filtro** del enlace 66←63→69 ("`16.handoff_message` ≠ vacío"): clic en el filtro → Delete. El filtro del router (B3) ya hace ese trabajo, y con el respaldo de B3 `handoff_message` puede venir vacío.
2. Mapeos:

| Campo | Valor |
|---|---|
| `to` | sin cambios (`lautaro` → 56997371969; cualquier otro valor → Jonathan 56931258163) |
| `body_0` | `{{ifempty(16.client_name; ifempty(14.client_name; "Por confirmar"))}}` |
| `body_1` | `{{ifempty(16.locality; "Por confirmar")}}` |
| `body_2` | `{{ifempty(16.vehicle; ifempty(14.booking_vehicle; "Por confirmar"))}}` |
| `body_3` | `{{replace(ifempty(16.service; ifempty(14.booking_service; "Por confirmar")); "/\s+/g"; space)}}` — el último argumento es la palabra clave `space` de Make (pestaña *General* del panel de funciones), no un espacio escrito a mano: Make lo borra |
| `body_4` | sin cambios (`lautaro` → "Lautaro 812", si no → "Balmaceda 2033"; coincide con `to`) |
| `body_5` | sin cambios |

> `replace(... "/\s+/g" ...)` elimina saltos de línea: Meta rechaza variables de template con `\n`.

### B3. Router — filtros con respaldo anti "falso handoff"
**Ruta chat** (filtro entre Router y módulo 24) — una sola condición AND:
- `{{16.action}}` *Equal to* `chat`
- **AND** `{{16.response}}` *Does not contain (case insensitive)* `aviso al equipo`

**Ruta handoff** (filtro "filtro final", entre Router y módulo 63) — dos grupos con **OR**:
- Grupo 1: `{{16.action}}` *Equal to* `handoff`
- **OR** Grupo 2: `{{16.response}}` *Contains (case insensitive)* `aviso al equipo`

> El prompt v4 obliga a usar la frase "le aviso al equipo" solo en handoff. Si el modelo se equivoca y manda `chat` pero le dice al cliente que avisó, Make igual lo deriva. Antes eso pasó en 34 conversaciones.

La ruta *escalate* (34 → 37 → 49) queda dormida: v4 no la usa. **No la borres**, pero ojo: el módulo 49 borra el registro completo del cliente si alguna vez se activa.

### B4. Módulo 32 (OpenAI) — prompt v4
1. Mensaje **System**: borrar todo y pegar el contenido de `system-prompt-antocarz-solo-info.md` **desde la línea "Eres **Anto**…" hasta el final** (sin el encabezado de versiones). El bloque *CONTEXTO DINÁMICO* trae las expresiones de Make ya listas (nombre de perfil, fecha, historial con tope de 8.000 caracteres).
2. Al pegar, comprueba que las expresiones `{{…}}` del final queden como píldoras de Make (moradas/verdes). Si alguna queda como texto plano, vuelve a escribirla.
3. **Temperature:** `0.5` → `0.3`.
4. Mensaje **User**: sin cambios (`{{11.message_text}}`).
5. Save.

### ✅ Prueba bloque B (borra tu registro del Data Store antes de CADA prueba)

| # | Mensajes a enviar | Resultado esperado |
|---|---|---|
| 1 | "Hola" → "¿qué es CarPlay?" | Saludo + aviso de solo texto **una vez**. Info. **Sin** handoff |
| 2 | "Radio para Toyota Yaris 2007" | Info ZTAudio + **handoff** en el mismo mensaje. Template a Lautaro con vehículo |
| 3 | "Necesito instalar cámara de retroceso" → "Ok" | 1° mensaje: pregunta única (vehículo + sector). 2° mensaje: **handoff** aunque no dio datos |
| 4 | "Busco cable high level 4 pines para amplificador Sony" → "No me aparece en la web" | **Handoff** sin pedir vehículo |
| 5 | "Quisiera cotizar el subwoofer Lanzar de 8 pulgadas" → "Alex Guevara Rexton Temuco" | 2° mensaje: **handoff** + aviso de que se instala en La Serena |
| 6 | "¿Instalan sunroof?" | Dice que no, ofrece lo que sí hacen. Sin handoff |
| 7 | Prueba 2 completa y después "Gracias" → "Ok" | **No** saluda de nuevo, **no** deriva otra vez. Data Store: `handoff_done` sigue en `true` |
| 8 | "¿Hay que agendar hora o voy nomás?" (después de preguntar por carga de aire) | **Handoff** |
| 9 | Mensaje web: "Hola Antocarz sucursal Balmaceda 🏪 Los vi en su página web y me interesa el producto: CANBUS NISSAN KICKS (Cód: 3230525). ¿Pueden darme más información?" | Reconoce el producto, pregunta única. Al responder → handoff a Jonathan con aviso Las Higueras |

Si una prueba falla: anota el mensaje y la respuesta (o copia el output de los módulos 32 y 16 desde *History*) y lo ajustamos en el prompt. No cambies otra cosa entre pruebas.

---

## BLOQUE C — Esta semana

### C1. Categoría del template `nuevo_lead_antocarz`
WhatsApp Manager → Plantillas de mensajes → `nuevo_lead_antocarz` → revisar **Categoría**.
- Si es **Utility**: OK.
- Si es **Marketing**: Meta limita la entrega (error 131049) y descarta el mensaje sin avisar. Como no se puede cambiar la categoría de un template aprobado, crear `nuevo_lead_antocarz_v2` como **Utility** (mismo texto), esperar aprobación y cambiarlo en el módulo 69.

### C2. Registrar entregas fallidas — PRIORIDAD ALTA
Incidente 31-oct → 03-nov: por un problema del medio de pago en Meta, ningún template llegó al equipo durante 3 días, y Make no marcó ningún error. Con este paso te enteras en minutos.
Hoy el filtro "filtro 3" (1 → 11) descarta los eventos `statuses`, y Meta avisa por ahí cuando un template no se entregó.
1. En Google Sheets crea la hoja **"Errores"** con encabezados: `Fecha | Destinatario | Código | Error | Detalle`.
2. En Make, clic derecho sobre el enlace 1 → 11 → **Add a router**. Verifica que "filtro 3" quede en la ruta hacia el módulo 11.
3. Segunda ruta → filtro: `{{1.statuses[].status}}` *Equal to* `failed` → módulo Google Sheets *Add a row* en "Errores":
   - Fecha: `{{formatDate(now; "DD/MM/YYYY HH:mm"; "America/Santiago")}}`
   - Destinatario: `{{1.statuses[].recipient_id}}`
   - Código: `{{1.statuses[].errors[].code}}`
   - Error: `{{1.statuses[].errors[].title}}`
   - Detalle: `{{1.statuses[].errors[].error_data.details}}`
4. Antes de dar por buena la ruta, confirma los nombres exactos de los campos en el output de un evento `statuses` real en *History* (pueden variar levemente).
5. Después de la fila, módulo **Gmail → Send an email** a tu correo: asunto `⚠️ Bot Antocarz: aviso NO entregado`, cuerpo con destinatario, código y error. Usa correo y no WhatsApp: si falla Meta (como con el medio de pago), un aviso por WhatsApp tampoco llega.
6. Para probarlo: cambia un momento el filtro a `delivered`, mándale un mensaje al bot y revisa que se cree la fila y llegue el correo. Después vuelve el filtro a `failed` y borra la fila de prueba.

### C3. Columna "Intención" en la hoja de conversaciones
Encabezado `Intención` en la columna H de "Hoja 1" → en los módulos 67 y 68, valor 7 = `{{16.intent}}`. Permite medir cada mes cuántas conversaciones `cotizar` terminan sin handoff.

### C4. (Opcional) Anti-duplicados en Make
El prompt v4 ya evita repetir handoffs. Si después de una semana siguen llegando duplicados a Jonathan: campo nuevo `handoff_at` en el Data Store, lo escribe el módulo 66, se mueve el 69 al final de la ruta y se filtra por "sin handoff en las últimas 6 h". Lo vemos con datos.

---

## Después del despliegue
- Actualizar `CLAUDE.md` del repo y la nota del Cerebro: bot **v4.0** en Make.
- En 1–2 semanas: exportar la hoja otra vez y repetir la auditoría (tasa de handoff, leads con intención sin derivar, falsos handoff) para comparar con la línea base: **53% de conversaciones con handoff, ~30 leads perdidos al mes**.
- Pendiente con el cliente: confirmar que el acceso por **calle Las Higueras** en Balmaceda sigue vigente (aviso "temporal" desde mayo).
