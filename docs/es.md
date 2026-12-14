# Hozelock Cloud Controller

Controle sus programadores de riego Hozelock Cloud Controller desde Gladys: consultar el estado, regar ahora, detener, pausar el programa.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Hozelock Cloud Controller** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**:

- **Identificador del hub**: el identificador de 6 caracteres de su hub Hozelock, impreso en él.
- **Número del controlador**: `0` para el primer controlador del hub.
- **Duración del riego**: minutos de riego iniciados desde el interruptor o el widget.
- **Intervalo de actualización**: frecuencia de lectura de la nube (mínimo 60 s).

Haga clic en **Probar la conexión**, abra la pestaña **Descubrimiento** y añada el dispositivo.

> La integración usa la API de nube no oficial de la aplicación Hozelock. No tiene contraseña: el identificador del hub es el único secreto, manténgalo privado. Hozelock ha anunciado el fin del servicio Cloud Controller para abril de 2027.

## Uso

El dispositivo tiene dos interruptores: **Riego** (encendido = regar durante la duración configurada, apagado = detener) y **Programa en pausa**. El estado se lee desde la nube: un cambio hecho en la aplicación Hozelock aparece tras la siguiente actualización.

## Escenas y paneles

- Disparadores: **Riego iniciado** y **Riego terminado** (también cuando el programa o la aplicación Hozelock inician o detienen el riego). Variable: `controller` (nombre).
- Acciones: **Regar ahora** (duración), **Detener el riego**, **Pausar el programa** (días), **Reanudar el programa**.
- Widget **Programador de riego**: estado del riego, pausa, próximo riego y botones **Regar ahora** / **Detener el riego**.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-hozelock-cloud-controller/issues).
