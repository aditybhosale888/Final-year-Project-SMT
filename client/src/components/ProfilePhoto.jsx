import { useEffect, useState } from 'react';
import { getProfilePhotoUrl } from '../services/api.js';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'U';
}

export default function ProfilePhoto({
  user,
  name,
  className = '',
  imageClassName = 'h-full w-full object-cover',
}) {
  const [failed, setFailed] = useState(false);
  const imageUrl = getProfilePhotoUrl(user);

  useEffect(() => {
    setFailed(false);
  }, [user?._id, user?.id, user?.updatedAt, user?.hasProfilePhoto, user?.profilePhotoUrl]);

  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 font-semibold text-indigo-700 ${className}`}>
      {imageUrl && !failed ? (
        <img
          src={imageUrl}
          alt={name || 'Profile'}
          onError={() => setFailed(true)}
          className={imageClassName}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}
