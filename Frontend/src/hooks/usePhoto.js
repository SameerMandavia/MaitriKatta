import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { squarePhoto } from '../lib/squarePhoto.js';

/** A photo that was chosen but not saved yet. `url` previews it. */
export function usePhoto(firstError) {
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(firstError);
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo]);

  const choose = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    const small = await squarePhoto(file);
    setError(null);
    setPhoto({ file: small, url: URL.createObjectURL(small) });
  };

  /** Sends the photo, if there is one. Returns what went wrong, or null. */
  const upload = async (path, onSaved) => {
    setError(null);
    if (!photo) return null;
    const body = new FormData();
    body.append('file', photo.file, 'photo');
    try {
      const saved = await api.post(path, body);
      setPhoto(null);
      onSaved?.(saved);
      return null;
    } catch (failure) {
      const problem = `The photo was not saved. ${failure.fieldErrors?.file ?? failure.message}`;
      setError(problem);
      return problem;
    }
  };

  return { url: photo?.url, error, choose, upload };
}
