import { ActiveIcon, BannedIcon } from './icons';
import s from './ProductTable.module.css';

export function StatusLabel({ active }: { active: boolean }) {
  return (
    <span className={`${s.status} ${active ? s.on : s.off}`}>
      {active ? <ActiveIcon /> : <BannedIcon />}
      {active ? 'Activo' : 'Desactivado'}
    </span>
  );
}
