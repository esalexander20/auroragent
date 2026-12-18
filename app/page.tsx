'use client';
import { useEffect } from 'react';
import { MARKUP } from '@/lib/markup';

export default function Page() {
  useEffect(() => {
    import('@/lib/engine').then((m) => m.boot());
  }, []);
  // `contents` keeps the prototype's body-level flex layout intact.
  return <div className="contents" dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
