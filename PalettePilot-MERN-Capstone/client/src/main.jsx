import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, FolderKanban, CheckSquare, Palette, Search, Plus, ArrowUpRight, Clock3, MoreHorizontal, Sparkles, X, CircleCheck, CalendarDays, Trash2, Menu, LogOut, Trash, Pencil, Copy, LoaderCircle } from 'lucide-react';
import { api } from './api';
import './styles.css';

const starterPalettes = [
  { name: 'Earthy calm', description: 'Grounded, warm, organic', colors: ['#344e41','#588157','#a3b18a','#dad7cd','#fefae0'] },
  { name: 'Electric pop', description: 'Playful, bold, energetic', colors: ['#242038','#725ac1','#8d86c9','#cac4ce','#f0eff4'] },
  { name: 'Soft morning', description: 'Gentle, airy, optimistic', colors: ['#f7ede2','#f5cac3','#84a59d','#f28482','#f6bd60'] },
  { name: 'Ocean studio', description: 'Cool, focused, balanced', colors: ['#003049','#1d5d78','#669bbc','#a8dadc','#f1faee'] }
];

function App() {
  const [token, setToken] = useState(localStorage.getItem('pp-token'));
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [page, setPage] = useState('Overview');
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [palettes, setPalettes] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All projects');
  const [modal, setModal] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', type: 'Brand identity', description: '', status: 'In progress', progress: 0, dueDate: '' });
  const [taskForm, setTaskForm] = useState({ title: '', project: '', dueDate: '' });
  const [paletteForm, setPaletteForm] = useState({ name: '', description: '', colors: ['#344e41','#588157','#a3b18a','#dad7cd','#fefae0'] });
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadData() {
    const [p, t, c] = await Promise.all([api('/projects'), api('/tasks'), api('/palettes')]);
    setProjects(p); setTasks(t); setPalettes(c);
  }

  useEffect(() => {
    if (!token) return;
    let active = true;
    Promise.all([api('/auth/me'), api('/projects'), api('/tasks'), api('/palettes')])
      .then(([me, p, t, c]) => { if (active) { setUser(me.user); setProjects(p); setTasks(t); setPalettes(c); } })
      .catch(() => { localStorage.removeItem('pp-token'); setToken(null); setUser(null); });
    return () => { active = false; };
  }, [token]);

  async function handleAuth(e) {
    e.preventDefault(); setAuthError(''); setLoading(true);
    try {
      const result = await api(`/auth/${authMode}`, { method: 'POST', body: JSON.stringify(authForm) });
      localStorage.setItem('pp-token', result.token); setToken(result.token); setUser(result.user);
    } catch (err) { setAuthError(err.message); }
    finally { setLoading(false); }
  }
  function logout() {
    localStorage.removeItem('pp-token'); setToken(null); setUser(null);
    setProjects([]); setTasks([]); setPalettes([]); setPage('Overview');
  }
  const completedTasks = tasks.filter(t => t.done).length;
  const filteredProjects = useMemo(() => projects.filter(p =>
    (p.title + ' ' + p.type).toLowerCase().includes(query.toLowerCase()) &&
    (filter === 'All projects' || p.status === filter)
  ), [projects, query, filter]);

  function openProject(project = null) {
    setEditing(project);
    setForm(project ? {
      title: project.title, type: project.type, description: project.description || '',
      status: project.status, progress: project.progress, dueDate: project.dueDate ? project.dueDate.slice(0,10) : ''
    } : { title: '', type: 'Brand identity', description: '', status: 'In progress', progress: 0, dueDate: '' });
    setModal('project');
  }
  async function saveProject(e) {
    e.preventDefault(); setLoading(true);
    try {
      const payload = { ...form, dueDate: form.dueDate || null, progress: Number(form.progress) };
      if (editing) await api(`/projects/${editing._id}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/projects', { method: 'POST', body: JSON.stringify(payload) });
      await loadData(); setModal(''); setEditing(null); setPage('Projects'); setNotice(editing ? 'Project updated.' : 'Project created.');
    } catch (err) { setNotice(err.message); } finally { setLoading(false); }
  }
  async function deleteProject(id) {
    if (!window.confirm('Delete this project and its tasks?')) return;
    try { await api(`/projects/${id}`, { method: 'DELETE' }); await loadData(); setNotice('Project deleted.'); }
    catch (err) { setNotice(err.message); }
  }
  async function toggleTask(task) {
    try { await api(`/tasks/${task._id}`, { method: 'PUT', body: JSON.stringify({ done: !task.done }) }); await loadData(); }
    catch (err) { setNotice(err.message); }
  }
  async function addTask(e) {
    e.preventDefault(); setLoading(true);
    try { await api('/tasks', { method: 'POST', body: JSON.stringify({ ...taskForm, dueDate: taskForm.dueDate || null, project: taskForm.project || null }) }); await loadData(); setTaskForm({ title: '', project: '', dueDate: '' }); setModal(''); setNotice('Task added.'); }
    catch (err) { setNotice(err.message); } finally { setLoading(false); }
  }
  async function deleteTask(id) {
    try { await api(`/tasks/${id}`, { method: 'DELETE' }); await loadData(); }
    catch (err) { setNotice(err.message); }
  }
  async function savePalette(e) {
    e.preventDefault(); setLoading(true);
    try { await api('/palettes', { method: 'POST', body: JSON.stringify(paletteForm) }); await loadData(); setModal(''); setNotice('Palette saved.'); }
    catch (err) { setNotice(err.message); } finally { setLoading(false); }
  }
  async function deletePalette(id) {
    try { await api(`/palettes/${id}`, { method: 'DELETE' }); await loadData(); }
    catch (err) { setNotice(err.message); }
  }
  async function copyColors(colors) {
    try { await navigator.clipboard.writeText(colors.join(', ')); setNotice('Hex codes copied to clipboard.'); }
    catch { setNotice('Clipboard access is unavailable in this browser.'); }
  }

  if (!token || !user) return <div className="auth-page"><div className="auth-card"><div className="brand auth-brand"><div className="brand-mark"><Palette size={20}/></div><span>palette<span className="brand-light">pilot</span></span></div><div className="eyebrow"><Sparkles size={14}/> YOUR CREATIVE SPACE</div><h1>{authMode === 'login' ? 'Welcome back.' : 'Create your space.'}</h1><p className="subhead">{authMode === 'login' ? 'Sign in to pick up where your ideas left off.' : 'A clear space for every creative idea.'}</p><form onSubmit={handleAuth} className="auth-form">{authMode === 'register' && <label>Your name<input required maxLength="60" value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})} placeholder="Your name"/></label>}<label>Email address<input required type="email" value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required type="password" minLength="8" value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})} placeholder="At least 8 characters"/></label>{authError && <p className="error-text">{authError}</p>}<button className="primary-btn auth-submit" disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : null}{authMode === 'login' ? 'Sign in' : 'Create account'}</button></form><p className="auth-switch">{authMode === 'login' ? 'New to PalettePilot?' : 'Already have an account?'} <button onClick={()=>{setAuthMode(authMode==='login'?'register':'login');setAuthError('');}}>{authMode==='login'?'Create an account':'Sign in'}</button></p></div></div>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Palette size={20}/></div><span>palette<span className="brand-light">pilot</span></span></div>
      <div className="workspace-label">WORKSPACE <span>⌄</span></div>
      <nav>{[['Overview',LayoutDashboard],['Projects',FolderKanban],['My tasks',CheckSquare],['Moodboard',Sparkles]].map(([name,Icon])=><button key={name} className={`nav-item ${page===name?'active':''}`} onClick={()=>{setPage(name);setMobileNav(false);}}><Icon size={18}/><span>{name}</span>{name==='My tasks'&&<span className="nav-count">{tasks.filter(t=>!t.done).length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={16}/></div><strong>Ideas into impact.</strong><p>Your next great project starts with a clear plan.</p><button onClick={()=>openProject()}>Create a project <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">{user.name?.[0]?.toUpperCase()}</div><div><strong>{user.name}</strong><small>{user.email}</small></div><button className="logout-btn" onClick={logout} title="Sign out"><LogOut size={17}/></button></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMobileNav(!mobileNav)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div><div className="top-actions"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects..."/></div><div className="avatar top-avatar">{user.name?.[0]?.toUpperCase()}</div></div></header>

      {page==='Overview' && <section className="content">
        <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR CREATIVE SPACE</div><h1>Make room for <em>great ideas.</em></h1><p className="subhead">A little clarity goes a long way. Here’s your creative work at a glance.</p></div><button className="primary-btn" onClick={()=>openProject()}><Plus size={17}/> New project</button></div>
        <div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Active projects</span><div className="stat-icon lavender"><FolderKanban size={18}/></div></div><div className="stat-number">{projects.filter(p=>p.status!=='Completed').length.toString().padStart(2,'0')}<span className="stat-note"> projects in motion</span></div><div className="mini-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div><div className="stat-card"><div className="stat-top"><span>Tasks completed</span><div className="stat-icon green"><CircleCheck size={18}/></div></div><div className="stat-number">{completedTasks.toString().padStart(2,'0')}<span className="stat-note"> of {tasks.length} tasks</span></div><div className="progress-track"><span style={{width:`${tasks.length?completedTasks/tasks.length*100:0}%`}}/></div><small className="progress-caption">{tasks.length?Math.round(completedTasks/tasks.length*100):0}% of your task list complete</small></div><div className="stat-card"><div className="stat-top"><span>Coming up</span><div className="stat-icon peach"><CalendarDays size={18}/></div></div><div className="stat-number">{projects.filter(p=>p.dueDate&&new Date(p.dueDate)>=new Date()&&p.status!=='Completed').length.toString().padStart(2,'0')}<span className="stat-note"> upcoming deadlines</span></div><div className="deadline-note"><Clock3 size={14}/> Keep your momentum going</div></div></div>
        <div className="section-heading"><div><h2>Recent projects</h2><p>Your ideas, taking shape.</p></div><button className="text-btn" onClick={()=>setPage('Projects')}>View all projects <ArrowUpRight size={15}/></button></div>
        <ProjectGrid projects={projects.slice(0,3)} onEdit={openProject} onDelete={deleteProject}/>
        <div className="lower-grid"><div className="panel tasks-panel"><div className="panel-heading"><div><h2>Today’s focus</h2><p>Small steps, beautiful outcomes.</p></div><button className="dots-btn" onClick={()=>setPage('My tasks')}><ArrowUpRight size={17}/></button></div><TaskList tasks={tasks.slice(0,4)} onToggle={toggleTask} onDelete={deleteTask}/><button className="add-task" onClick={()=>setModal('task')}><Plus size={15}/> Add a task</button></div><div className="quote-panel"><div className="quote-mark">“</div><p>Creativity is intelligence having fun.</p><span>— ALBERT EINSTEIN</span><div className="quote-shapes"><i/><i/><i/></div></div></div>
      </section>}

      {page==='Projects' && <section className="content"><div className="page-title-row"><div><div className="eyebrow">YOUR PORTFOLIO IN PROGRESS</div><h1>All <em>projects.</em></h1><p className="subhead">Keep every creative brief, big or small, in one place.</p></div><button className="primary-btn" onClick={()=>openProject()}><Plus size={17}/> New project</button></div><div className="filter-row"><div className="filter-pills">{['All projects','In progress','Review','Completed'].map(f=><button key={f} className={filter===f?'selected':''} onClick={()=>setFilter(f)}>{f}</button>)}</div><span className="result-count">{filteredProjects.length} projects</span></div><ProjectGrid projects={filteredProjects} onEdit={openProject} onDelete={deleteProject}/>{filteredProjects.length===0&&<div className="empty-state">No projects match that search. Create your first project or try another keyword.</div>}</section>}

      {page==='My tasks' && <section className="content"><div className="page-title-row"><div><div className="eyebrow">ONE THING AT A TIME</div><h1>Task <em>list.</em></h1><p className="subhead">Progress isn’t always loud. Sometimes it’s one checkbox.</p></div><div className="task-summary">{completedTasks}/{tasks.length}<small>completed</small></div></div><div className="panel full-task-panel"><div className="panel-heading"><div><h2>Your tasks</h2><p>{tasks.filter(t=>!t.done).length} things left to do</p></div><button className="primary-btn small-btn" onClick={()=>setModal('task')}><Plus size={15}/> Add task</button></div><TaskList tasks={tasks} onToggle={toggleTask} onDelete={deleteTask}/><div className="task-footer">You’ve got this. Keep going at your own pace ✨</div></div></section>}

      {page==='Moodboard' && <section className="content"><div className="page-title-row"><div><div className="eyebrow">COLLECT YOUR INSPIRATION</div><h1>Color me <em>inspired.</em></h1><p className="subhead">Save palettes that spark your next idea.</p></div><button className="primary-btn" onClick={()=>{setPaletteForm({name:'',description:'',colors:['#344e41','#588157','#a3b18a','#dad7cd','#fefae0']});setModal('palette');}}><Plus size={16}/> Save palette</button></div><div className="mood-grid">{[...starterPalettes.map(p=>({...p,starter:true})),...palettes].map((p,i)=><div className="mood-card" key={p._id||p.name}><div className="swatches">{p.colors.map(c=><div key={c} style={{background:c}} title={c}><span>{c}</span></div>)}</div><div className="mood-info"><div><h3>{p.name}</h3><p>{p.description}</p></div><div className="palette-actions"><button className="copy-palette" onClick={()=>copyColors(p.colors)}><Copy size={13}/> Copy</button>{!p.starter&&<button className="copy-palette delete-palette" onClick={()=>deletePalette(p._id)} title="Delete palette"><Trash2 size={13}/></button>}</div></div></div>)}</div><div className="tip-box"><Sparkles size={18}/><div><strong>Designer tip</strong><p>Choose one dominant color, one supporting color, and one accent. Let neutral shades give your layout room to breathe.</p></div></div></section>}

      <footer className="footer"><span>© {new Date().getFullYear()} PalettePilot</span><span>Made for the beautifully curious <span className="heart">♥</span></span></footer>
    </main>
    {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
    {modal==='project'&&<Modal title={editing?'Edit project':'New project'} onClose={()=>setModal('')}><form onSubmit={saveProject}><label>Project name<input required maxLength="100" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Little Lemon Café"/></label><label>Project type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}>{['Brand identity','Social campaign','Web design','Packaging','Illustration','Print design','UI/UX design'].map(x=><option key={x}>{x}</option>)}</select></label><label>Description<textarea maxLength="500" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What are you creating?" rows="3"/></label><div className="form-two"><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>In progress</option><option>Review</option><option>Completed</option></select></label><label>Progress (%)<input type="number" min="0" max="100" value={form.progress} onChange={e=>setForm({...form,progress:e.target.value})}/></label></div><label>Due date<input type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal('')}>Cancel</button><button className="primary-btn" disabled={loading}>{loading?'Saving...':'Save project'}</button></div></form></Modal>}
    {modal==='task'&&<Modal title="Add a task" onClose={()=>setModal('')}><form onSubmit={addTask}><label>Task title<input required maxLength="140" value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})} placeholder="What needs to be done?"/></label><label>Related project<select value={taskForm.project} onChange={e=>setTaskForm({...taskForm,project:e.target.value})}><option value="">No project</option>{projects.map(p=><option value={p._id} key={p._id}>{p.title}</option>)}</select></label><label>Due date<input type="date" value={taskForm.dueDate} onChange={e=>setTaskForm({...taskForm,dueDate:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal('')}>Cancel</button><button className="primary-btn" disabled={loading}>Add task</button></div></form></Modal>}
    {modal==='palette'&&<Modal title="Save a color palette" onClose={()=>setModal('')}><form onSubmit={savePalette}><label>Palette name<input required maxLength="60" value={paletteForm.name} onChange={e=>setPaletteForm({...paletteForm,name:e.target.value})} placeholder="e.g. Sunset tones"/></label><label>Description<input maxLength="180" value={paletteForm.description} onChange={e=>setPaletteForm({...paletteForm,description:e.target.value})} placeholder="A short mood description"/></label><div className="color-editor"><strong>Colors</strong>{paletteForm.colors.map((c,i)=><div className="color-edit-row" key={i}><input type="color" value={c} onChange={e=>setPaletteForm({...paletteForm,colors:paletteForm.colors.map((v,j)=>j===i?e.target.value:v)})}/><code>{c}</code>{paletteForm.colors.length>2&&<button type="button" className="icon-button" onClick={()=>setPaletteForm({...paletteForm,colors:paletteForm.colors.filter((_,j)=>j!==i)})}><X size={14}/></button>}</div>)}{paletteForm.colors.length<8&&<button type="button" className="text-btn" onClick={()=>setPaletteForm({...paletteForm,colors:[...paletteForm.colors,'#ffffff']})}><Plus size={14}/> Add color</button>}</div><div className="modal-actions"><button type="button" className="secondary-btn" onClick={()=>setModal('')}>Cancel</button><button className="primary-btn" disabled={loading}>Save palette</button></div></form></Modal>}
  </div>;
}

function ProjectGrid({projects,onEdit,onDelete}) {
  if (!projects.length) return null;
  return <div className="project-grid">{projects.map(p=><article className="project-card" key={p._id}><div className="project-art" style={{background:p.color}}><div className="art-orbit" style={{borderColor:p.accent}}/><div className="art-circle" style={{background:p.accent}}/><div className="art-label" style={{color:p.accent}}>{p.type.toUpperCase()}</div><div className="project-card-actions"><button className="project-menu" title="Edit project" onClick={()=>onEdit(p)}><Pencil size={14}/></button><button className="project-menu" title="Delete project" onClick={()=>onDelete(p._id)}><Trash2 size={14}/></button></div></div><div className="project-body"><div className="project-title-row"><div><h3>{p.title}</h3><p>{p.type}</p></div><span className={`status status-${p.status.toLowerCase().replace(' ','-')}`}>{p.status}</span></div><p className="project-desc">{p.description||'A new creative project, ready to take shape.'}</p><div className="project-progress-label"><span>Progress</span><strong>{p.progress}%</strong></div><div className="progress-track"><span style={{width:`${p.progress}%`,background:p.accent}}/></div><div className="project-meta"><span><Clock3 size={14}/> {p.dueDate?`Due ${new Date(p.dueDate).toLocaleDateString()}`:'No due date'}</span><span className="project-link" onClick={()=>onEdit(p)}>Edit <ArrowUpRight size={14}/></span></div></div></article>)}</div>;
}
function TaskList({tasks,onToggle,onDelete}) {
  if (!tasks.length) return <div className="empty-state">No tasks yet. Add your first task to get started.</div>;
  return <div className="task-list">{tasks.map(t=><div className={`task-row ${t.done?'task-done':''}`} key={t._id}><label className="task-check-label"><input type="checkbox" checked={t.done} onChange={()=>onToggle(t)}/><span className="custom-check"><CircleCheck size={15}/></span></label><span className="task-copy"><strong>{t.title}</strong><small>{t.project?.title||'Personal task'}</small></span><span className="task-date">{t.dueDate?new Date(t.dueDate).toLocaleDateString():'No date'}</span><button className="task-delete" onClick={()=>onDelete(t._id)} aria-label="Delete task"><Trash size={14}/></button></div>)}</div>;
}
function Modal({title,onClose,children}) {
  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e=>e.stopPropagation()}><div className="modal-top"><div><div className="eyebrow">PALETTEPILOT WORKSPACE</div><h2>{title}</h2><p>Every great idea starts somewhere.</p></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={20}/></button></div>{children}</div></div>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
