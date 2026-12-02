import { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { api, setSession } from '../services/api';
export default function Login({ onLogin }) {
  const [setup, setSetup] = useState(false); const [livre, setLivre] = useState(false); const [f, setF] = useState({ nome: '', email: '', senha: '' }); const [err, setErr] = useState('');
  useEffect(() => { api.get("/auth/setup").then(d => { setSetup(d.precisaCadastro); setLivre(d.acessoLivre); }).catch(() => setErr('Servidor indisponível. Execute "npm run dev".')); }, []);
  const submit = async e => { e.preventDefault(); try { const d = await api.post(setup ? '/auth/register-admin' : '/auth/login', f); setSession(d.token, d.user); onLogin(d.user); } catch (x) { setErr(x.message); } };
  const livreEntrar = async () => { try { const d = await api.post('/auth/acesso-livre'); setSession(d.token, d.user); onLogin(d.user); } catch (x) { setErr(x.message); } };
  const s = k => e => setF({ ...f, [k]: e.target.value });
  return <div className="login"><form onSubmit={submit}><div className="logo"><Dumbbell color="#c6ff3d" /> Fit<b>Manager</b></div><p className="muted">{setup ? 'Primeiro acesso: cadastre o administrador.' : 'Entre para continuar.'}</p>
    {setup && <input placeholder="Nome" required value={f.nome} onChange={s('nome')} />}<input type="email" placeholder="E-mail" required value={f.email} onChange={s('email')} /><input type="password" placeholder="Senha" required value={f.senha} onChange={s('senha')} />
    {err && <div className="error">{err}</div>}<button className="btn" style={{ justifyContent: 'center' }}>{setup ? 'Criar administrador' : 'Entrar'}</button>{livre && <button type="button" className="btn ghost" style={{ justifyContent: 'center' }} onClick={livreEntrar}>Entrar sem senha (modo local)</button>}</form></div>;
}
