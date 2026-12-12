import Icon from '../Icon';

/** Live counterpart of SpecimenPanel: the submitted image only. The model gives no heatmap, lesion regions or severity metrics. */
export default function LiveSpecimenPanel({ result, submission }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-space-md md:p-space-lg shadow-sm flex flex-col gap-space-md">
      <div className="flex items-center gap-space-xs">
        <Icon name="center_focus_strong" size={22} className="text-secondary" />
        <span className="font-headline-sm text-headline-sm text-primary-container">Submitted Image</span>
      </div>
      <div className="w-full aspect-[4/3] rounded-lg overflow-hidden bg-surface-container flex items-center justify-center shadow-inner">
        {submission?.previewUrl ? (
          <img src={submission.previewUrl} alt={`Submitted image: ${result.input.filename}`} className="w-full h-full object-contain" />
        ) : (
          <span className="font-body-sm text-body-sm text-on-surface-variant">Image preview is no longer available.</span>
        )}
      </div>
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        This model classifies the whole image. It does not locate lesions or measure affected area, so no overlay or severity figures are shown.
      </p>
    </div>
  );
}
