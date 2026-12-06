import { useState } from 'react';
import { motion } from 'framer-motion';
import { Pencil } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { haptic } from '../lib/haptics';
import { Avatar, SPRING } from './ui';
import { ProfileEditor } from './ProfileEditor';
import type { PersonId } from '../types';

export function ProfilePicker({ onPick }: { onPick: (id: PersonId) => void }) {
  const { profiles, saveProfiles } = useHousehold();
  const [editing, setEditing] = useState(false);

  return (
    <div className="fixed inset-0 overflow-y-auto bg-app px-6" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 56px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="mx-auto max-w-sm">
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-[32px] font-bold tracking-tight">
          ¿Quién eres?
        </motion.h1>
        <p className="mt-1 text-[15px] text-mute">Elige tu perfil en este iPhone. Podrás cambiarlo cuando quieras.</p>

        <div className="mt-8 grid grid-cols-2 gap-3">
          {(['jorge', 'andrea'] as PersonId[]).map((id, i) => (
            <motion.button
              key={id}
              type="button"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: 0.06 + i * 0.06 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                haptic('success');
                onPick(id);
              }}
              className="flex flex-col items-center gap-3 rounded-[26px] bg-card px-4 py-7 shadow-card"
            >
              <Avatar profile={profiles[id]} size={72} />
              <span className="max-w-full truncate text-[19px] font-semibold">{profiles[id].name}</span>
            </motion.button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="pressable mx-auto mt-6 flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-medium text-accent"
        >
          <Pencil size={16} /> {editing ? 'Listo' : 'Editar nombres y colores'}
        </button>

        {editing && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
            <ProfileEditor profiles={profiles} onSave={saveProfiles} />
          </motion.div>
        )}
      </div>
    </div>
  );
}
