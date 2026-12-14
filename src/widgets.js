// -----------------------------------------------------------------------------
// Dashboard widget: state of the controller and watering shortcuts.
// The content is declarative (core-rendered); `params` of a button are declared
// here and sent back as-is, the handler never receives user input.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { fetchStatus } from './hozelock.js';
import { FEATURE, runCommand } from './devices/controller.js';

const logger = createLogger({ name: 'widgets' });

export const CONTROLLER_STATUS_WIDGET = 'controller_status';

const ACTIONS = { WATER_NOW: 'water_now', STOP: 'stop_watering' };

const text = (en, fr, de, es) => ({ en, fr, de, es });
const YES = text('Yes', 'Oui', 'Ja', 'Sí');
const NO = text('No', 'Non', 'Nein', 'No');

function formatTime(ms, language) {
  return new Date(ms).toLocaleString(language || 'en', { dateStyle: 'short', timeStyle: 'short' });
}

export const WIDGETS = {
  [CONTROLLER_STATUS_WIDGET]: {
    async get(gladys, { config, language }) {
      logger.debug(`onWidgetGet <- ${CONTROLLER_STATUS_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'Enter the hub id in the integration configuration.',
                "Renseignez l'identifiant du hub dans la configuration de l'intégration.",
                'Geben Sie die Hub-ID in der Konfiguration der Integration ein.',
                'Introduzca el identificador del hub en la configuración de la integración.',
              ),
            },
          ],
        };
      }
      const ids = gladys.externalIds('controller', `${config.hub_id}-${config.controller_id}`);
      let status = null;
      try {
        status = await fetchStatus(config);
      } catch (err) {
        logger.warn(`Widget status unavailable: ${err.message}`);
      }
      const items = status
        ? [
            {
              label: text('Watering', 'Arrosage', 'Bewässerung', 'Riego'),
              icon: 'droplet',
              value: status.isWatering ? YES : NO,
              color: status.isWatering ? WIDGET_COLORS.INFO : WIDGET_COLORS.NEUTRAL,
            },
            {
              label: text(
                'Schedule paused',
                'Programme en pause',
                'Zeitplan pausiert',
                'Programa en pausa',
              ),
              icon: 'pause',
              value: status.isPaused ? YES : NO,
              color: status.isPaused ? WIDGET_COLORS.WARNING : WIDGET_COLORS.NEUTRAL,
            },
            {
              label: text(
                'Next watering',
                'Prochain arrosage',
                'Nächste Bewässerung',
                'Próximo riego',
              ),
              icon: 'calendar',
              value: status.nextWateringStart
                ? formatTime(status.nextWateringStart, language)
                : '-',
              color: WIDGET_COLORS.NEUTRAL,
            },
          ]
        : [
            {
              label: text('Hozelock cloud', 'Cloud Hozelock', 'Hozelock-Cloud', 'Nube de Hozelock'),
              icon: 'wifi-off',
              value: text('Unreachable', 'Injoignable', 'Nicht erreichbar', 'Inaccesible'),
              color: WIDGET_COLORS.DANGER,
            },
          ];
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'value',
            label: text('Watering', 'Arrosage', 'Bewässerung', 'Riego'),
            icon: 'droplet',
            device_feature: ids.feature(FEATURE.WATERING),
          },
          { type: 'status', items },
          {
            type: 'button',
            label: text('Water now', 'Arroser maintenant', 'Jetzt bewässern', 'Regar ahora'),
            icon: 'play',
            style: 'primary',
            action: { key: ACTIONS.WATER_NOW },
          },
          {
            type: 'button',
            label: text(
              'Stop watering',
              "Arrêter l'arrosage",
              'Bewässerung stoppen',
              'Detener el riego',
            ),
            icon: 'square',
            style: 'secondary',
            action: { key: ACTIONS.STOP },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${CONTROLLER_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.WATER_NOW) {
        await runCommand(gladys, config, 'water_now');
        return text(
          `Watering for ${config.water_duration} min.`,
          `Arrosage pour ${config.water_duration} min.`,
          `Bewässerung für ${config.water_duration} Min.`,
          `Riego durante ${config.water_duration} min.`,
        );
      }
      if (actionKey === ACTIONS.STOP) {
        await runCommand(gladys, config, 'stop_watering');
        return text(
          'Watering stopped.',
          'Arrosage arrêté.',
          'Bewässerung gestoppt.',
          'Riego detenido.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config change, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
