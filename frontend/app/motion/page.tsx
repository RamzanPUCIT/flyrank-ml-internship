import MotionDemo from "@/components/MotionDemo";

export const metadata = { title: "Buttons with a brain · Kiryana Store Dashboard" };

export default function MotionPage() {
  return (
    <section aria-labelledby="motion-title" className="space-y-6">
      <div>
        <h1 id="motion-title" className="text-2xl font-semibold">
          Buttons with a brain
        </h1>
        <p className="text-muted">
          One motion language for every async button in the dashboard: idle → hover/focus → press → loading →
          success or error → idle.
        </p>
      </div>
      <MotionDemo />
      <div className="max-w-2xl space-y-2 text-sm text-muted">
        <h2 className="text-base font-semibold text-ink">Why these durations and easings</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Hover 150ms ease-out:</strong> fast enough to feel instant, slow enough not to flicker when the pointer crosses the button.</li>
          <li><strong>Press 75ms scale 0.97:</strong> the shortest change the eye still reads as &ldquo;it went down&rdquo;; scale is a transform, so no layout work.</li>
          <li><strong>Label swap 200ms, cubic-bezier(0.2, 0, 0, 1):</strong> a decelerating curve, so the new label arrives quickly and settles. Old and new layers cross-fade and slide 8px; nothing snaps.</li>
          <li><strong>Check mark 300ms, 100ms delay:</strong> the stroke draws after the layer has arrived, so success reads as a result, not a flash.</li>
          <li><strong>Success holds 1.2s</strong> then returns to idle: long enough to read on a busy shop counter.</li>
          <li><strong>Error shake 400ms, once:</strong> a short transform-only shake; the red colour and &ldquo;Try again&rdquo; label stay until the next click.</li>
          <li><strong>Reduced motion:</strong> no slide, scale, shake or spinner rotation; colour, text and a 100ms fade remain, so feedback is never removed.</li>
          <li><strong>Interruptible:</strong> clicks during loading are ignored; a click during success cancels the pending reset and starts a new run. Width never changes (a hidden sizer holds the widest label).</li>
        </ul>
      </div>
    </section>
  );
}
