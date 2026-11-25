import { useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { useSession } from '../../../auth/session';
import { NoteForm } from '../../../components/note-form';
import { createNote } from '../../../lib/notes';
import { supabase } from '../../../lib/supabase';

export default function NewNote() {
  const router = useRouter();
  const { session } = useSession();
  const [id] = useState(() => randomUUID());
  return <NoteForm
    onSave={(title, body) => createNote(supabase, session.user.id, id, title, body)}
    onSaved={saved => router.replace({ pathname: '/notes/[id]', params: { id: saved } })}
  />;
}
