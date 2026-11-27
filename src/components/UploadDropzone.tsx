import React, { useRef } from 'react';
import { useCreateInvestigation } from '@/hooks/useInvestigation';
import { useRouter } from 'next/router';

/**
 * UploadDropzone
 *
 * Drag-and-drop / click-to-browse component for uploading .eml files.
 *
 * Fixes applied:
 *   FIX-12: calls mutate(file) passing a File object (not { title })
 *   FIX-13: navigates to /investigations/{id}/overview (correct first tab)
 */
export const UploadDropzone: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { mutate, loading, error, data: investigation } = useCreateInvestigation();

  // Navigate when investigation is created successfully
  React.useEffect(() => {
    if (investigation?.id && !loading) {
      // FIX-13: navigate to /investigations/{id}/overview, not bare /investigations/{id}
      router.push(`/investigations/${investigation.id}/overview`);
    }
  }, [investigation, loading, router]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const isEml =
      file.type === 'message/rfc822' || file.name.toLowerCase().endsWith('.eml');
    if (!isEml) {
      alert('Only .eml files are accepted.');
      return;
    }
    // FIX-12: pass File directly to mutate (not { title: file.name })
    await mutate(file);
  };

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => e.preventDefault();
  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <input
        ref={inputRef}
        type="file"
        accept=".eml,message/rfc822"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
        onClick={() => inputRef.current?.click()}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            <p className="text-gray-600">Uploading…</p>
          </div>
        ) : (
          <>
            <p className="text-gray-600 font-medium">
              Drop a suspicious .eml file here
            </p>
            <p className="text-gray-400 text-sm mt-1">or click to browse</p>
          </>
        )}
      </div>

      {error && (
        <p className="mt-3 text-red-600 text-sm text-center">{error.message}</p>
      )}
    </div>
  );
};

export default UploadDropzone;
