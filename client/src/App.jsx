import { useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { LayoutDashboard, Users, CreditCard, Tags, UserCog, CalendarDays, ClipboardList, Apple, Ruler, ShoppingBag, Landmark, FileBarChart, ShieldCheck, LogOut, Menu, Dumbbell, HeartPulse } from 'lucide-react';
import { getUser, logout } from './services/api';
import Login from './pages/Login'; import Dashboard from './pages/Dashboard'; import AlunoDetalhe from './pages/AlunoDetalhe'; import Mensalidades from './pages/Mensalidades'; import Loja from './pages/Loja'; import Financeiro from './pages/Financeiro'; import Relatorios from './pages/Relatorios'; import Usuarios from './pages/Usuarios';
import { Alunos, Planos, Personais, Aulas, Nutricionistas, Treinos, Dietas, Avaliacoes } from './pages/Cadastros';
const A = 'admin', R = 'recep', P = 'personal';
const MENU = [
  ['/', 'Dashboard', LayoutDashboard, [A, R], Dashboard], ['/alunos', 'Alunos', Users, [A, R, P], Alunos], ['/mensalidades', 'Mensalidades', CreditCard, [A, R], Mensalidades], ['/planos', 'Planos', Tags, [A, R], Planos],
  ['/personais', 'Personal Trainers', UserCog, [A, R], Personais], ['/aulas', 'Agenda de Aulas', CalendarDays, [A, R, P], Aulas], ['/treinos', 'Treinos', Dumbbell, [A, R, P], Treinos],
  ['/nutricionistas', 'Nutricionistas', HeartPulse, [A, R], Nutricionistas], ['/dietas', 'Dietas', Apple, [A, R, P], Dietas], ['/avaliacoes', 'Avaliação Física', Ruler, [A, R, P], Avaliacoes],
  ['/loja', 'Loja', ShoppingBag, [A, R], Loja], ['/financeiro', 'Financeiro', Landmark, [A], Financeiro], ['/relatorios', 'Relatórios', FileBarChart, [A], Relatorios], ['/usuarios', 'Usuários', ShieldCheck, [A], Usuarios]
];
const NOMES = { admin: 'Administrador', recep: 'Recepcionista', personal: 'Personal trainer' };
export default function App() {
  const [user, setUser] = useState(getUser()); const [open, setOpen] = useState(false);
  if (!user) return <Login onLogin={setUser} />;
  const itens = MENU.filter(m => m[3].includes(user.perfil)), home = itens[0][0];
  return <div className="layout"><aside className={'side' + (open ? ' open' : '')} onClick={() => setOpen(false)}>
    <div className="logo"><Dumbbell color="#c6ff3d" /> Fit<b>Manager</b></div>
    {itens.map(([to, l, I]) => <NavLink key={to} to={to} end={to === '/'} className="nav"><I size={18} /> {l}</NavLink>)}
    <div className="me"><b>{user.nome}</b>{NOMES[user.perfil]}<button className="btn ghost sm" style={{ marginTop: 8 }} onClick={logout}><LogOut size={14} /> Sair</button></div></aside>
    <main className="main"><button className="btn ghost burger" style={{ marginBottom: 12 }} onClick={() => setOpen(!open)}><Menu size={18} /> Menu</button>
      <Routes>{itens.map(([to,, , , C]) => <Route key={to} path={to} element={<C />} />)}<Route path="/alunos/:id" element={<AlunoDetalhe />} /><Route path="*" element={<Navigate to={home} />} /></Routes></main></div>;
}
