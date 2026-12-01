import { useEffect, useState } from 'react';
import { Trash2, Plus, Eraser } from 'lucide-react';
import { api } from '../services/api';
import { Header, Modal, Badge } from '../components/UI';
import { Form } from '../components/CrudPage';
const P = { admin: 'Administrador', recep: 'Recepcionista', personal: 'Personal trainer' };
export default function Usuarios() {
  const [u, setU] = useState([]); const [n, setN] = useState(null); const [msg, setMsg] = useState(''); const [demo, setDemo] = useState(false);
  const load = () => { api.get('/auth/users').then(setU); api.get('/negocio/demo').then(d => setDemo(d.temDemo)); }; useEffect(load, []);
  return <div><Header title="Usuários e Acessos"><button className="btn" onClick={() => setN({ perfil: 'recep' })}><Plus size={16} /> Novo usuário</button></Header>
    {msg && <div className="ok">{msg}</div>}
    <div className="table-wrap"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th /></tr></thead><tbody>{u.map(x => <tr key={x.id}><td>{x.nome}</td><td>{x.email}</td><td><Badge s={P[x.perfil]} /></td><td className="actions"><button className="icon danger" onClick={async () => { if (confirm('Excluir usuário?')) { try { await api.del('/auth/users/' + x.id); load(); } catch (e) { alert(e.message); } } }}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div>
    <div className="panel" style={{ marginTop: 16 }}><h3>Dados de demonstração</h3><p className="muted">Remove alunos, personais, produtos, vendas, mensalidades e lançamentos fictícios. Seus usuários de acesso são mantidos.</p>
      <button className="btn ghost" disabled={!demo} onClick={async () => { if (confirm('Remover todos os dados de demonstração?')) { await api.del('/negocio/demo'); setMsg('Dados de demonstração removidos.'); load(); } }}><Eraser size={16} /> {demo ? 'Remover dados de demonstração' : 'Nenhum dado de demonstração'}</button></div>
    {n && <Modal title="Novo usuário" onClose={() => setN(null)}><Form refs={{}} initial={n} onCancel={() => setN(null)} onSave={async d => { await api.post('/auth/users', d); setN(null); load(); }} fields={[{ k: 'nome', label: 'Nome', req: 1 }, { k: 'email', label: 'E-mail', type: 'email', req: 1 }, { k: 'senha', label: 'Senha (mín. 6)', type: 'password', req: 1 }, { k: 'perfil', label: 'Perfil', type: 'select', options: Object.entries(P).map(([v, l]) => ({ v, l })), req: 1 }]} /></Modal>}</div>;
}
