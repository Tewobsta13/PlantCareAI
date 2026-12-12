import Icon from '../Icon';
import SampleBadge from '../SampleBadge';
import useBackendHealth from '../../hooks/useBackendHealth';
import { IS_LIVE } from '../../services/analysisConfig';

const LIVE_STATUS = {
  checking: { dot: 'bg-outline animate-pulse', text: 'STATUS: CHECKING…' },
  ok: { dot: 'bg-secondary', text: 'STATUS: CONNECTED' },
  down: { dot: 'bg-error', text: 'STATUS: UNREACHABLE' },
};

/** Demo: placeholder card (unchanged). Live: real status from GET /health. */
export default function ModelInfoCard() {
  const health = useBackendHealth();
  const live = IS_LIVE ? LIVE_STATUS[health.status] : null;
  return (
    <div className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
      <div className="flex items-center gap-space-md">
        <div className="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0">
          <Icon name="memory" size={26} />
        </div>
        <div>
          <div className="font-label-lg text-label-lg text-primary-container font-semibold flex flex-wrap items-center gap-space-sm">
            Classification model {!IS_LIVE && <SampleBadge label="Placeholder" />}
          </div>
          <div className="font-body-sm text-body-sm text-on-surface-variant">
            {IS_LIVE
              ? `PyTorch classifier behind a FastAPI service${health.classes ? ` · ${health.classes} tomato classes` : ''}. Evaluated on the PlantVillage test split; not validated on real-world field photos.`
              : 'Planned PyTorch classifier behind a FastAPI service. Not connected in this build.'}
          </div>
          {health.status === 'down' && (
            <div className="font-body-sm text-body-sm text-error mt-1">Start the backend (see README) and reload this page.</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 font-code-mono text-code-mono text-on-surface-variant bg-surface-container px-3 py-1.5 rounded-lg shrink-0">
        <span className={`w-2 h-2 rounded-full ${live ? live.dot : 'bg-outline'}`}></span> {live ? live.text : 'STATUS: NOT CONNECTED'}
      </div>
    </div>
  );
}
