# Bot Antocarz — Cambios v4.3 (2026-11-30): preguntar la sucursal

**Problema:** casi todos los leads llegan a Lautaro. En v4.2 el prompt decía "nunca preguntes por la sucursal" y Make guardaba `lautaro` en `booking_branch` desde el **primer** mensaje (M53). Por eso el bot veía "Sucursal: lautaro" en DATOS YA REGISTRADOS y nunca preguntaba.

**Cambio:** el bot pregunta la sucursal en la pregunta única (primera línea). Make guarda la sucursal **solo si el cliente la eligió**; el respaldo a Lautaro queda únicamente al enviar el template (M69).

Todo a mano en Make, un paso a la vez, guardando y probando entre pasos. Cero módulos nuevos.

## Paso 0 — Respaldo
Export Blueprint del escenario principal.

## Paso 1 — M53 (rama chat) y M66 (rama handoff): campo `booking_branch`
Mismo valor en los dos:
```
{{if(lower(16.branch) = "balmaceda"; "balmaceda"; if(lower(16.branch) = "lautaro"; "lautaro"; 14.booking_branch))}}
```
Si el cliente no eligió, se queda lo que había (vacío) → el prompt ve "Sucursal: —" y pregunta.

## Paso 2 — M69: `to` y `body_4` con `lower()` (el respaldo Lautaro se queda aquí)
- `to`: `{{if(lower(16.branch) = "balmaceda"; 56931258163; if(lower(16.branch) = "lautaro"; 56997371969; if(14.booking_branch = "balmaceda"; 56931258163; 56997371969)))}}`
- `body_4`: `{{if(lower(16.branch) = "balmaceda"; "Balmaceda 2033"; if(lower(16.branch) = "lautaro"; "Lautaro 812"; if(14.booking_branch = "balmaceda"; "Balmaceda 2033"; "Lautaro 812")))}}`

## Paso 3 (opcional, recomendado) — M67 y M68: columna Sucursal (G) con el dato real
Para poder medir cuántos eligen y cuántos no:
```
{{if(lower(16.branch) = "balmaceda"; "balmaceda"; if(lower(16.branch) = "lautaro"; "lautaro"; ifempty(14.booking_branch; "sin elegir")))}}
```

## Paso 4 — Prompt v4.3 en M32
System: borrar todo y pegar `system-prompt-antocarz-solo-info.md` desde "Eres **Anto**…" hasta el final. Verificar que las `{{…}}` de DATOS YA REGISTRADOS queden como píldoras. Save.

## Pruebas (borrar tu registro del Data Store antes de cada una)
| # | Mensajes | Esperado |
|---|---|---|
| 1 | "quiero polarizar" | Chat: referencial + pregunta con **sucursal primero**, vehículo y sector. Data Store: `booking_branch` vacío |
| 2 | (sigue) "Balmaceda, Kia Rio 2015, Coquimbo" | Handoff → template a **Jonathan** (Balmaceda 2033) + aviso Las Higueras |
| 3 | "quiero polarizar" → "Lautaro, Yaris 2010" | Template al número de **Lautaro** |
| 4 | "quiero polarizar" → "me da lo mismo, Hilux 2020" | Deriva igual (no repite la pregunta), template a Lautaro (respaldo), hoja "sin elegir" |
| 5 | Mensaje web "sucursal Balmaceda … (Cód: …)" + vehículo | **No** pregunta sucursal; template a Jonathan |

**Volver atrás:** pegar el prompt v4.2 (git) en M32 y restaurar en M53/M66 la expresión de v4.2.
