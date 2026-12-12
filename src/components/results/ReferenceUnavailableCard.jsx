import Icon from '../Icon';

/** Shown in live mode when the predicted class has no reference notes in this build. Nothing is invented. */
export default function ReferenceUnavailableCard({ label }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-space-md md:p-space-lg shadow-sm flex items-start gap-space-sm">
      <Icon name="menu_book" size={22} className="text-secondary shrink-0 mt-0.5" />
      <div className="flex flex-col gap-1">
        <h2 className="font-headline-sm text-headline-sm font-semibold text-primary-container">No reference notes for this class</h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          The model predicted <strong>{label}</strong>, but this build has no reference description or management notes for it. For
          identification and any treatment decision, consult a qualified local agronomist or plant pathologist.
        </p>
      </div>
    </div>
  );
}
