# Hozelock Cloud Controller

Steuern Sie Ihre Hozelock Cloud Controller Bewässerungscomputer aus Gladys: Status lesen, sofort bewässern, stoppen, Zeitplan pausieren.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Hozelock Cloud Controller** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**:

- **Hub-ID**: die 6-stellige ID Ihres Hozelock-Hubs, auf dem Gerät aufgedruckt.
- **Nummer der Steuerung**: `0` für die erste Steuerung am Hub.
- **Bewässerungsdauer**: Minuten Bewässerung, gestartet über den Schalter oder das Widget.
- **Aktualisierungsintervall**: wie oft die Cloud gelesen wird (mindestens 60 s).

Klicken Sie auf **Verbindung testen**, öffnen Sie dann den Tab **Erkennung** und fügen Sie das Gerät hinzu.

> Die Integration nutzt die inoffizielle Cloud-API der Hozelock-App. Sie hat kein Passwort: Die Hub-ID ist das einzige Geheimnis, halten Sie sie privat. Hozelock hat das Ende des Cloud-Controller-Dienstes für April 2027 angekündigt.

## Verwendung

Das Gerät hat zwei Schalter: **Bewässerung** (an = für die konfigurierte Dauer bewässern, aus = stoppen) und **Zeitplan pausiert**. Der Status wird aus der Cloud gelesen: Eine Änderung in der Hozelock-App erscheint nach der nächsten Aktualisierung.

## Szenen und Dashboards

- Auslöser: **Bewässerung gestartet** und **Bewässerung beendet** (auch wenn Zeitplan oder Hozelock-App die Bewässerung starten oder stoppen). Variable: `controller` (Name).
- Aktionen: **Jetzt bewässern** (Dauer), **Bewässerung stoppen**, **Zeitplan pausieren** (Tage), **Zeitplan fortsetzen**.
- Widget **Bewässerungssteuerung**: Bewässerungsstatus, Pause, nächster Lauf sowie die Schaltflächen **Jetzt bewässern** / **Bewässerung stoppen**.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-hozelock-cloud-controller/issues).
