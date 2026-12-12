import { expiryInfo } from './logic';
import s from './ProductTable.module.css';

export function ExpiryCell({ expiresOn }: { expiresOn: string | null }) {
  const { title, detail, tone } = expiryInfo(expiresOn);
  return (
    <div>
      <div className={`${s.strong} ${s[`tone_${tone}`]}`}>{title}</div>
      <div className={s.sub}>{detail}</div>
    </div>
  );
}
