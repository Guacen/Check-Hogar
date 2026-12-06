import { LogOut, Repeat2 } from 'lucide-react';
import { useHousehold } from '../store/HouseholdContext';
import { supabaseConfigured } from '../lib/supabase';
import { Avatar, Sheet } from './ui';
import { ProfileEditor } from './ProfileEditor';
import type { PersonId } from '../types';

export function SettingsSheet({
  open,
  onClose,
  onSwitchProfile,
  onLock,
}: {
  open: boolean;
  onClose: () => void;
  onSwitchProfile: (id: PersonId) => void;
  onLock: () => void;
}) {
  const { profiles, me, saveProfiles, status } = useHousehold();
  const other: PersonId = me === 'jorge' ? 'andrea' : 'jorge';

  return (
    <Sheet open={open} onClose={onClose} label="Perfil y ajustes">
      <div className="flex items-center gap-3 pb-4 pt-1">
        <Avatar profile={profiles[me]} size={48} />
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">Perfil activo</p>
          <p className="text-[22px] font-bold leading-tight">{profiles[me].name}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onSwitchProfile(other);
          onClose();
        }}
        className="pressable mb-5 flex h-[52px] w-full items-center justify-between rounded-2xl bg-card px-4 text-[16px] font-medium shadow-card"
      >
        <span className="flex items-center gap-3">
          <Repeat2 size={20} className="text-accent" />
          Cambiar a {profiles[other].name}
        </span>
        <Avatar profile={profiles[other]} size={26} />
      </button>

      <p className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">Nombres y colores</p>
      <ProfileEditor profiles={profiles} onSave={saveProfiles} />

      <div className="mt-5 rounded-2xl bg-card px-4 py-3 text-[13.5px] leading-snug text-mute shadow-card">
        {supabaseConfigured
          ? status === 'live'
            ? 'Sincronizado en tiempo real con Supabase.'
            : 'Supabase configurado; esperando conexión. Los cambios se guardan y se envían al reconectar.'
          : 'Modo local: los datos viven solo en este dispositivo. Configura Supabase para compartirlos en tiempo real.'}
      </div>

      <button
        type="button"
        onClick={onLock}
        className="pressable mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-danger/10 text-[16px] font-semibold text-danger"
      >
        <LogOut size={19} />
        Bloquear app
      </button>
    </Sheet>
  );
}
