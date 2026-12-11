import { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { timetableApi } from '../services/api.js';

const acceptedTypes = '.pdf,.jpg,.jpeg,.png,.webp';

export default function TimetablePage({ canUpload = false }) {
  const [timetable, setTimetable] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const formRef = useRef(null);
  const previewUrlRef = useRef('');

  const replacePreviewUrl = useCallback((url) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  }, []);

  const loadTimetable = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await timetableApi.current();
      setTimetable(data.timetable);
      if (data.timetable) {
        const fileResponse = await timetableApi.file();
        replacePreviewUrl(URL.createObjectURL(fileResponse.data));
      } else {
        replacePreviewUrl('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [replacePreviewUrl]);

  useEffect(() => {
    loadTimetable();
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, [loadTimetable]);

  const handleUpload = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError('Choose a PDF or image file first.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const { data } = await timetableApi.upload(selectedFile);
      setTimetable(data.timetable);
      setSelectedFile(null);
      formRef.current?.reset();
      setSuccess(data.message);
      await loadTimetable();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    setError('');
    try {
      const { data } = await timetableApi.download();
      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = timetable?.fileName || 'timetable';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || 'Unable to download timetable.');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Class timetable</h2>
        <p className="mt-1 text-sm text-slate-500">
          {canUpload
            ? 'Upload the timetable for teachers and students to view.'
            : 'View the latest timetable shared by the administrator.'}
        </p>
      </div>

      <Alert type="success" message={success} onClose={() => setSuccess('')} />
      <Alert message={error} onClose={() => setError('')} />

      {canUpload && (
        <Card>
          <form ref={formRef} onSubmit={handleUpload} className="space-y-4">
            <label htmlFor="timetable-file" className="block text-sm font-medium text-slate-700">
              Timetable file (PDF, JPG, PNG, or WebP; up to 4 MB)
            </label>
            <input
              id="timetable-file"
              type="file"
              accept={acceptedTypes}
              onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
              className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />
            <Button type="submit" disabled={uploading || !selectedFile} holdToConfirm>
              {uploading ? 'Uploading...' : timetable ? 'Replace timetable' : 'Upload timetable'}
            </Button>
          </form>
        </Card>
      )}

      {!timetable ? (
        <Card>
          <p className="text-sm text-slate-500">No timetable has been uploaded yet.</p>
        </Card>
      ) : (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900">{timetable.fileName}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Updated {new Date(timetable.updatedAt).toLocaleString()}
              </p>
            </div>
            {!canUpload ? (
              <Button type="button" onClick={handleDownload} className="gap-2">
                <Download aria-hidden="true" className="h-4 w-4" />
                Download Timetable
              </Button>
            ) : null}
          </div>
          {previewUrl && timetable.contentType === 'application/pdf' ? (
            <iframe
              src={previewUrl}
              title="Class timetable PDF"
              className="h-[70dvh] min-h-[360px] w-full rounded-xl border border-slate-200 bg-white sm:min-h-[480px]"
            />
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt="Class timetable"
              className="max-h-[75vh] w-full rounded-xl bg-slate-50 object-contain"
            />
          ) : null}
        </Card>
      )}
    </div>
  );
}
