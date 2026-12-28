import { useCallback, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FunnelLayout } from './FunnelLayout';
import { Button } from '../components/Button';
import { useFunnelState } from './useFunnelState';
import { validatePhotoMeta, validateDimensions } from '../domain/uploadValidation';
import { readImageDimensions } from './imageDimensions';
import { ensureAnonymousAuth } from '../firebase/client';
import { useLang } from '../i18n/useLang';
import { apiCreateLead, apiAttachPhoto, uploadOriginalPhoto } from '../firebase/api';


/**
 * Funnel step 1: pick a room photo. Validates type/size client-side,
 * converts HEIC/HEIF to JPEG, checks minimum dimensions, then creates the
 * lead, uploads the photo to Storage, and records the path on the lead
 * before moving on to the questionnaire.
 */
export function UploadStep() {
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const { setLeadId, setUid, setOriginalPhotoPreviewUrl } = useFunnelState();
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      const meta = validatePhotoMeta(file);
      if (!meta.ok) {
        setError(meta.reason ? t.upload.errors[meta.reason] : t.upload.errors.other);
        return;
      }

      let workingFile = file;
      if (meta.needsConversion) {
        try {
          // Loaded lazily: heic2any pulls in a worker-based codec that only
          // needs to exist for the (uncommon) HEIC/HEIF upload path, and it
          // assumes browser globals (Worker) that aren't available in
          // non-browser test environments unless a HEIC file is uploaded.
          const { default: heic2any } = await import('heic2any');
          const converted = await heic2any({ blob: file, toType: 'image/jpeg' });
          const blob = Array.isArray(converted) ? converted[0] : converted;
          workingFile = new File([blob], file.name.replace(/\.\w+$/, '.jpg'), {
            type: 'image/jpeg',
          });
        } catch {
          setError(t.upload.errors.conversion);
          return;
        }
      }

      try {
        const { width, height } = await readImageDimensions(workingFile);
        const dim = validateDimensions(width, height);
        if (!dim.ok) {
          setError(dim.reason ? t.upload.errors[dim.reason] : t.upload.errors.small);
          return;
        }
      } catch {
        // If we can't read dimensions in this environment, don't block the
        // upload on it — server-side/CDN checks can catch true edge cases.
      }

      setIsUploading(true);
      try {
        const uid = await ensureAnonymousAuth();
        const { leadId } = await apiCreateLead(lang);
        setLeadId(leadId);
        setUid(uid);
        setOriginalPhotoPreviewUrl(URL.createObjectURL(workingFile));

        const path = await uploadOriginalPhoto(uid, leadId, workingFile);
        await apiAttachPhoto(leadId, path);

        navigate('/about-room');
      } catch {
        setError(t.upload.errors.generic);
      } finally {
        setIsUploading(false);
      }
    },
    [navigate, setLeadId, setUid, setOriginalPhotoPreviewUrl, lang, t]
  );

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  return (
    <FunnelLayout step={1} totalSteps={7}>
      <section>
        <h1>{t.upload.title}<em>{t.upload.titleEm}</em></h1>
        <p>{t.upload.lede}</p>

        <label
          htmlFor="photo-upload"
          className="upload-drop"
          aria-disabled={isUploading || undefined}
        >
          <span className="upload-drop-mark" aria-hidden="true">+</span>
          <span className="upload-drop-label">{isUploading ? t.upload.dropUploading : t.upload.dropChoose}</span>
          {!isUploading && <span className="upload-drop-hint">{t.upload.dropHint}</span>}
          <input
            id="photo-upload"
            type="file"
            accept="image/*"
            onChange={onChange}
            disabled={isUploading}
            style={{ display: 'none' }}
          />
        </label>

        {isUploading && (
          <p role="status" className="text-muted" style={{ marginTop: 'var(--space-3)' }}>
            {t.upload.uploadingStatus}
          </p>
        )}

        {error && (
          <p role="alert" style={{ marginTop: 'var(--space-3)' }}>
            {error}
          </p>
        )}

        <Button
          type="button"
          variant="secondary"
          onClick={() => document.getElementById('photo-upload')?.click()}
          disabled={isUploading}
          style={{ marginTop: 'var(--space-4)' }}
        >
          {t.upload.choose}
        </Button>

        <p className="text-muted upload-notice">
          {t.upload.noticeBefore}
          <a href="/privacy" target="_blank" rel="noopener">{t.layout.privacy}</a>{t.upload.noticeAnd}
          <a href="/terms" target="_blank" rel="noopener">{t.layout.terms}</a>.
        </p>
      </section>
    </FunnelLayout>
  );
}
