# Hozelock Cloud Controller

Control your Hozelock Cloud Controller watering timers from Gladys: read the state, water now, stop, pause the schedule.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Hozelock Cloud Controller** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab:

- **Hub id**: the 6-character id of your Hozelock hub, printed on it.
- **Controller number**: `0` for the first controller on the hub.
- **Watering duration**: minutes of watering started from the switch or the widget.
- **Refresh interval**: how often the cloud is read (60 s minimum).

Click **Test the connection**, then open the **Discovery** tab and add the device.

> The integration uses the unofficial cloud API of the Hozelock app. It has no password: the hub id is the only credential, keep it private. Hozelock has announced the end of the Cloud Controller service for April 2027.

## Usage

The device has two switches: **Watering** (on = water now for the configured duration, off = stop) and **Schedule paused**. The state is read from the cloud, so a change made in the Hozelock app shows up after the next refresh.

## Scenes and dashboards

- Triggers: **Watering started** and **Watering stopped** (also fired when the schedule or the Hozelock app starts or stops the watering). Variable: `controller` (name).
- Actions: **Water now** (duration), **Stop watering**, **Pause the schedule** (days), **Resume the schedule**.
- Widget **Watering controller**: watering state, pause, next run, and **Water now** / **Stop watering** buttons.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-hozelock-cloud-controller/issues).
