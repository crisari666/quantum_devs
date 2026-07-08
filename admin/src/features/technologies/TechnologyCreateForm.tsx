import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { ApiError, apiAssetUrl, apiFormData, apiJson } from '../../lib/api';
import {
  technologyWriteSchema,
  type TechnologyWriteValues,
} from '../../lib/schemas/technologyWrite';

type TechnologyCreateFormProps = {
  token: string | null;
  onCreated: () => Promise<void>;
  onMessage: (message: string) => void;
};

export function TechnologyCreateForm({ token, onCreated, onMessage }: TechnologyCreateFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TechnologyWriteValues>({
    resolver: zodResolver(technologyWriteSchema),
    defaultValues: { name: '', iconKey: '', category: '' },
  });

  const onPickImage = () => {
    fileInputRef.current?.click();
  };

  const onFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) {
      e.target.value = '';
      return;
    }
    setUploadError(null);
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { url } = await apiFormData<{ url: string }>('/admin/technologies/upload-image', {
        token,
        body: fd,
      });
      setImageUrl(url);
    } catch (err) {
      setUploadError(err instanceof ApiError ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const removeImage = () => {
    setImageUrl(null);
    setUploadError(null);
  };

  const onCreate = async (values: TechnologyWriteValues) => {
    if (!token) {
      return;
    }
    onMessage('');
    try {
      await apiJson('/admin/technologies', {
        method: 'POST',
        token,
        body: JSON.stringify({
          ...values,
          ...(imageUrl ? { image: imageUrl } : {}),
        }),
      });
      reset();
      setImageUrl(null);
      onMessage('Technology created');
      await onCreated();
    } catch (e) {
      onMessage(e instanceof ApiError ? e.message : 'Create failed');
    }
  };

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h2 className="text-lg font-medium text-slate-100">Add technology</h2>
      <form
        className="mt-4 grid gap-3 md:grid-cols-3"
        onSubmit={handleSubmit(onCreate)}
        noValidate
      >
        <TextField label="Name" error={errors.name?.message} {...register('name')} />
        <TextField label="Icon key" error={errors.iconKey?.message} {...register('iconKey')} />
        <TextField label="Category" error={errors.category?.message} {...register('category')} />

        <div className="flex flex-col gap-2 md:col-span-3">
          <span className="text-sm text-slate-300">Image (optional)</span>
          <p className="text-xs text-slate-500">
            JPEG, PNG, GIF, or WebP — up to 5MB. Shown in the catalog and on the portfolio.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            name="technologyImage"
            accept="image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
            className="sr-only"
            onChange={onFileInputChange}
            aria-label="Select technology image"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              disabled={uploadingImage || !token}
              onClick={onPickImage}
            >
              {uploadingImage ? 'Uploading…' : 'Choose image'}
            </Button>
            {imageUrl ? (
              <button
                type="button"
                className="text-sm text-slate-400 hover:text-white"
                onClick={removeImage}
              >
                Remove image
              </button>
            ) : null}
          </div>
          {uploadError ? <p className="text-sm text-rose-400">{uploadError}</p> : null}
          {imageUrl ? (
            <img
              src={apiAssetUrl(imageUrl)}
              alt=""
              className="h-16 w-16 rounded-md border border-slate-700 object-cover"
            />
          ) : null}
        </div>

        <div className="md:col-span-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Create'}
          </Button>
        </div>
      </form>
    </section>
  );
}
