import { useEffect } from 'react';
import { X } from 'lucide-react';
export const Modal = ({ title, onClose, children, wide }) => {
  useEffect(() => { const h = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, []);
  return <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className={'modal' + (wide ? ' wide' : '')}><div className="modal-h"><h3>{title}</h3><button className="icon" onClick={onClose}><X size={18} /></button></div>{children}</div></div>;
};
export const Card = ({ icon: I, label, value, tone }) => <div className={'kpi ' + (tone || '')}><div className="kpi-i">{I && <I size={20} />}</div><div><span>{label}</span><strong>{value}</strong></div></div>;
export const Badge = ({ s }) => <span className={'badge b-' + String(s).replace(/\s/g, '')}>{s}</span>;
export const Header = ({ title, children }) => <div className="page-h"><h1>{title}</h1><div className="row">{children}</div></div>;
export const Empty = ({ t = 'Nenhum registro encontrado.' }) => <div className="empty">{t}</div>;
