import Icon from '../Icon';
import { LOW_CONFIDENCE_THRESHOLD } from '../../services/analysisConfig';
import { pct } from '../../utils/format';

/** Live counterpart of SampleBanner: states what this result is (and is not) and flags low confidence. */
export default function LiveResultBanner({ result, submission }) {
  const { prediction } = result;
  const name = submission?.name ?? result.input.filename;
  return (
    <div className="flex flex-col gap-space-sm">
      <div role="note" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md flex items-start gap-space-md">
        <Icon name="neurology" size={24} className="text-secondary shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="font-label-lg text-label-lg text-primary-container font-semibold">Model prediction</p>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            The PlantCare tomato classifier analyzed <strong className="break-all">{name}</strong>. This is the model&apos;s most likely class
            out of 10 tomato classes, not a confirmed diagnosis. It was evaluated on the PlantVillage test split and has not been validated on
            real-world field images. The model has no “not a tomato leaf” option, so an unrelated or poor-quality photo will still be given one
            of its classes.
          </p>
        </div>
        {submission?.previewUrl && (
          <figure className="shrink-0 text-center">
            <img src={submission.previewUrl} alt="The image you submitted" className="w-14 h-14 rounded-lg object-cover shadow-sm" />
            <figcaption className="font-label-sm text-label-sm text-on-surface-variant mt-1">You submitted</figcaption>
          </figure>
        )}
      </div>
      {prediction.low_confidence && (
        <div role="alert" className="rounded-xl bg-[#FEF3C7] text-[#B45309] p-space-md flex items-start gap-space-sm">
          <Icon name="warning" size={22} className="shrink-0 mt-0.5" />
          <p className="font-body-sm text-body-sm">
            <strong>Low model confidence ({pct(prediction.confidence)}).</strong> The score is below {Math.round(LOW_CONFIDENCE_THRESHOLD * 100)}%
            (a display threshold, not a calibrated one). Treat this prediction with extra caution; try a sharper, well-lit photo of a single
            leaf.
          </p>
        </div>
      )}
    </div>
  );
}
