import { expiryInfo } from './logic';
import s from './ProductTable.module.css';

export function ExpiryCell({ expiresOn, expirationStatus }: { expiresOn: string | null; expirationStatus: 'vigente' | 'proximo_a_vencer' | 'vencido' | 'sin_fecha' }) {
  const { title, detail, tone } = expiryInfo(expiresOn, expirationStatus);
  return (
    <div>
      <div className={`${s.strong} ${s[`tone_${tone}`]}`}>{title}</div>
      <div className={s.sub}>{detail}</div>
    </div>
  );
}
