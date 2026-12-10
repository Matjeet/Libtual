# Cambiar la contraseña desde el perfil

## Para qué

Que una persona con sesión pueda cambiar su contraseña sin salir de la app, confirmando con un código que le llega al
correo, igual que en la recuperación.

## Metas

- Botón "Cambiar contraseña" en el menú del perfil, junto a "Eliminar cuenta", solo si la cuenta tiene contraseña.
- Un modal en dos pasos:
  1. Código: se envía al abrir, al correo de la sesión (no se pide). Seis casillas, contador de 15 minutos,
     "Pide un código nuevo" con espera de 60 s. Errores concretos (la persona ya tiene sesión).
  2. Contraseña: el formulario de `/nueva-contrasena` (contraseña nueva con sus reglas y confirmación), con
     "Cancelar" y "Cambiar contraseña".
- Al guardar: se cambia la contraseña, se cierran todas las sesiones (también la actual), se ingresa de nuevo con la
  contraseña nueva y se va a `/inicio`.

## Fuera del alcance

- Pedir también la contraseña actual.
- Crear una contraseña para cuentas que solo usan Google (no ven el botón).

## Enfoques

- **Elegido: modal que reutiliza la recuperación.** Código de propósito `recovery`, el permiso en cookie
  (`libtual_recuperacion`) que se crea al validar el código y la acción `setNewPassword`. Una sola lógica de guardado
  para los dos flujos y sin migración.
- Una acción aparte que revise el código y la contraseña juntos al final: el código se revisaría dos veces (gasta
  intentos) y duplicaría la lógica de guardado.
- Llevar a `/nueva-contrasena`: lo descartó el usuario; prefiere no salir de la página.

## Decisiones

- Pedir el código usa `claim_recovery_request`: 60 s entre códigos y 10 por día, compartidos con la recuperación. Si
  no se puede, el modal dice cuánto esperar o que se llegó al límite del día.
- El servidor también revisa que la cuenta tenga contraseña (no solo el botón oculto).
- El correo tiene su propio texto: asunto "Código para cambiar tu contraseña - Libtual". El propósito en la base sigue
  siendo `recovery`.
- `/nueva-contrasena` sigue solo para personas sin sesión.
- Mi decisión: si se cierra el modal tras validar el código, la cookie sigue viva hasta que vence (máximo 15 minutos).
  Solo sirve para que esa misma persona cambie su contraseña.

## Para quien lo construye

- Textos exactos de los mensajes, y si el formulario se adapta con una prop o se envuelve.
