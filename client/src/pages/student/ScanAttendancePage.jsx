import { useCallback, useRef, useState } from 'react';
import Alert from '../../components/Alert.jsx';
import { useQrScanner } from '../../hooks/useQrScanner.js';
import { attendanceApi } from '../../services/api.js';

export default function ScanAttendancePage() {
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cameraRetryKey, setCameraRetryKey] = useState(0);
  const lastToken = useRef('');

  const handleScan = useCallback(async (text) => {
    const token = (text || '').trim();
    if (!token || busy || token === lastToken.current) return;

    lastToken.current = token;
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await attendanceApi.mark(token);
      setSuccess(data.message || 'Attendance marked!');
    } catch (err) {
      setError(err.message);
      lastToken.current = '';
    } finally {
      setBusy(false);
    }
  }, [busy]);

  const {
    error: cameraError,
    active,
    elementId,
    isSecureContext,
  } = useQrScanner(handleScan, true, cameraRetryKey);

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-white">Scan attendance QR</h2>
        <p className="text-sm text-white/70">
          Point your camera at the teacher&apos;s session QR code.
        </p>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert message={error} onClose={() => setError('')} />

      {!isSecureContext && (
        <p
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800"
        >
          Camera requires HTTPS or localhost.
        </p>
      )}

      {cameraError && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-[#EF4444] sm:flex-row sm:items-center"
        >
          <p className="break-words">{cameraError}</p>
          <button
            type="button"
            onClick={() => setCameraRetryKey((current) => current + 1)}
            className="shrink-0 rounded-lg bg-[#4F46E5] px-4 py-2 font-semibold text-white transition hover:bg-[#4338CA] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300"
          >
            Retry Camera
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-700 bg-slate-800 p-3 shadow-xl sm:p-5">
        <div className="mb-4 text-center">
          <h3 className="text-lg font-semibold tracking-[0.18em] text-cyan-300 uppercase">
            Scanning QR Code
          </h3>
          <p className="mt-1 text-xs text-white/50">
            Position the QR code inside the camera frame
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[320px]">
          <div
            id={elementId}
            className="w-full max-w-[320px] aspect-square mx-auto overflow-hidden rounded-2xl bg-slate-900 relative"
          />
          <div className="pointer-events-none absolute inset-0 z-10">
            <span className="absolute left-3 top-3 h-8 w-8 rounded-tl-xl border-l-2 border-t-2 border-[#4F46E5]" />
            <span className="absolute right-3 top-3 h-8 w-8 rounded-tr-xl border-r-2 border-t-2 border-[#4F46E5]" />
            <span className="absolute bottom-3 left-3 h-8 w-8 rounded-bl-xl border-b-2 border-l-2 border-[#4F46E5]" />
            <span className="absolute bottom-3 right-3 h-8 w-8 rounded-br-xl border-b-2 border-r-2 border-[#4F46E5]" />
            {active && <span aria-hidden="true" className="qr-scan-line" />}
          </div>
          {!active && !cameraError && isSecureContext && (
            <p className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-center text-sm text-white">
              Starting camera...
            </p>
          )}
        </div>

        <p
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-white/70"
        >
          {active ? (
            <>
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
              {busy
                ? 'QR detected — submitting attendance...'
                : "Scanner is live — point at the teacher's QR code"}
            </>
          ) : isSecureContext && !cameraError ? (
            'Starting camera...'
          ) : null}
        </p>
      </div>

      {busy && <p className="text-center text-sm text-cyan-300">Submitting attendance...</p>}
    </div>
  );
}