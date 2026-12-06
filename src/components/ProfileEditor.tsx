import { useState } from 'react';
import { Check } from 'lucide-react';
import { PROFILE_COLORS } from '../lib/config';
import { Avatar } from './ui';
import type { PersonId, Profiles } from '../types';

/** Edita nombres y colores de Jorge y Andrea. Guarda al salir del campo / elegir color. */
export function ProfileEditor({ profiles, onSave }: { profiles: Profiles; onSave: (p: Profiles) => void }) {
  const [draft, setDraft] = useState(profiles);

  const commit = (next: Profiles) => {
    const clean: Profiles = {
      jorge: { ...next.jorge, name: next.jorge.name.trim() || profiles.jorge.name },
      andrea: { ...next.andrea, name: next.andrea.name.trim() || profiles.andrea.name },
    };
    setDraft(clean);
    onSave(clean);
  };

  return (
    <div className="space-y-3">
      {(['jorge', 'andrea'] as PersonId[]).map((id) => (
        <div key={id} className="rounded-2xl bg-card p-3.5 shadow-card">
          <div className="flex items-center gap-3">
            <Avatar profile={draft[id]} size={40} />
            <input
              value={draft[id].name}
              maxLength={16}
              onChange={(e) => setDraft({ ...draft, [id]: { ...draft[id], name: e.target.value } })}
              onBlur={() => commit(draft)}
              className="h-11 min-w-0 flex-1 rounded-xl bg-fill/[.12] px-3 text-[17px] font-medium outline-none"
              aria-label={`Nombre de ${id}`}
              enterKeyHint="done"
            />
          </div>
          <div className="mt-3 flex justify-between px-0.5">
            {PROFILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Color ${c}`}
                onClick={() => commit({ ...draft, [id]: { ...draft[id], color: c } })}
                className="pressable flex h-[30px] w-[30px] items-center justify-center rounded-full text-white"
                style={{ background: c }}
              >
                {draft[id].color === c && <Check size={15} strokeWidth={3.4} />}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
