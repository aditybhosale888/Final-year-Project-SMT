import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

const scannerConfig = {
  fps: 10,
  qrbox: { width: 220, height: 220 },
};

function errorMessage(error) {
  if (typeof error === 'string') return error;
  if (error && typeof error.message === 'string') return error.message;
  return 'Unable to access the camera.';
}

async function stopAndClear(scanner) {
  try {
    if (scanner.isScanning) await scanner.stop();
  } catch {
    // Continue clearing the reader if the camera has already stopped.
  }

  try {
    scanner.clear();
  } catch {
    // The reader may already have been cleared during a failed startup.
  }
}

export function useQrScanner(onScan, enabled = false, retryKey = 0) {
  const scannerRef = useRef(null);
  const isStartingRef = useRef(false);
  const lifecycleRef = useRef(Promise.resolve());
  const onScanRef = useRef(onScan);
  const [error, setError] = useState('');
  const [active, setActive] = useState(false);
  const elementId = 'qr-reader';
  const isSecureContext = typeof window !== 'undefined' && window.isSecureContext;

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let isCancelled = false;
    let scanner = null;

    const startForCamera = async (camera) => {
      scanner = new Html5Qrcode(elementId, { verbose: false });
      scannerRef.current = scanner;
      const mediaPrototype = window.HTMLMediaElement.prototype;
      const originalPlay = mediaPrototype.play;
      const scannerPlay = function (...args) {
        const playPromise = originalPlay.apply(this, args);
        if (this.parentElement?.id === elementId && playPromise) {
          Promise.resolve(playPromise).catch((playError) => {
            if (!isCancelled) {
              setActive(false);
              setError(errorMessage(playError));
            }
          });
        }
        return playPromise;
      };

      mediaPrototype.play = scannerPlay;
      try {
        await scanner.start(
          camera,
          scannerConfig,
          (decodedText) => onScanRef.current?.(decodedText),
          () => {}
        );
      } finally {
        if (mediaPrototype.play === scannerPlay) mediaPrototype.play = originalPlay;
      }
    };

    const start = async () => {
      if (!enabled || !isSecureContext || isStartingRef.current) return;

      isStartingRef.current = true;
      setError('');
      setActive(false);

      try {
        try {
          await startForCamera({ facingMode: 'environment' });
        } catch (environmentError) {
          if (isCancelled) return;

          if (scanner) await stopAndClear(scanner);
          scanner = null;
          scannerRef.current = null;

          let cameras;
          try {
            cameras = await Html5Qrcode.getCameras();
          } catch {
            throw environmentError;
          }
          if (isCancelled) return;
          if (!cameras.length) throw new Error('No cameras found.');

          await startForCamera(cameras[0].id);
        }

        if (isCancelled) {
          if (scanner) await stopAndClear(scanner);
          return;
        }

        setActive(true);
      } catch (cameraError) {
        if (!isCancelled) setError(errorMessage(cameraError));
      } finally {
        isStartingRef.current = false;
      }
    };

    const startTask = lifecycleRef.current.then(start).catch((startError) => {
      if (!isCancelled) setError(errorMessage(startError));
    });
    lifecycleRef.current = startTask;

    return () => {
      isCancelled = true;
      const cleanupTask = startTask.then(async () => {
        if (scanner) await stopAndClear(scanner);
        if (scannerRef.current === scanner) scannerRef.current = null;
      });
      lifecycleRef.current = cleanupTask;
    };
  }, [enabled, isSecureContext, retryKey]);

  return { error, active, elementId, isSecureContext };
}
