import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

function App() {
  // --- AUTHENTICATION STATES ---
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [isLoginView, setIsLoginView] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // --- TASK MANAGEMENT STATES ---
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  
  // --- UI/FEATURE STATES ---
  const [filter, setFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // --- PROFILE STATES ---
  const [userProfile, setUserProfile] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [newName, setNewName] = useState('');

  // --- DOM REFERENCES ---
  const taskListRef = useRef(null);

  // --- AXIOS CONFIGURATION ---
  const axiosInstance = axios.create({
    baseURL: 'https://task-manager-api-ps.onrender.com/api', // Render API Link
    headers: { Authorization: `Bearer ${token}` }
  });

  // --- AUTHENTICATION HANDLERS ---
  const handleAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const url = isLoginView ? '/login' : '/register';
      const payload = isLoginView ? { email, password } : { name, email, password };
      const response = await axios.post(`http://localhost:5000/api${url}`, payload);

      if (isLoginView) {
        setToken(response.data.token);
        localStorage.setItem('token', response.data.token);
      } else {
        alert("Account created successfully! Please log in to continue.");
        setIsLoginView(true);
      }
    } catch (error) {
      alert(error.response?.data?.message || "Authentication failed. Please verify your credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    localStorage.removeItem('token');
    setTasks([]);
    setUserProfile(null);
  };

  // --- DATA FETCHING ---
  const fetchData = async () => {
    if (!token) return;
    setIsLoading(true);
    
    // Fetch Tasks independently to prevent application crash if profile fails
    try {
      const taskRes = await axiosInstance.get('/tasks');
      setTasks(taskRes.data);
    } catch (error) { 
      console.error("Task retrieval error:", error); 
    }

    // Fetch Profile independently
    try {
      const userRes = await axiosInstance.get('/user/profile');
      setUserProfile(userRes.data);
      setNewName(userRes.data?.name || '');
    } catch (error) { 
      console.error("Profile retrieval error:", error); 
    }
    
    setIsLoading(false);
  };

  useEffect(() => { fetchData(); }, [token]);

  // --- PROFILE HANDLERS ---
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const res = await axiosInstance.put('/user/profile', { name: newName });
      setUserProfile(res.data);
      setIsEditingProfile(false);
    } catch (error) { 
      alert("Failed to update profile name. Please try again."); 
    }
  };

  // --- TASK HANDLERS ---
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsLoading(true);
    try {
      const res = await axiosInstance.post('/tasks', { title, description, dueDate, priority });
      setTasks([res.data, ...tasks]); // Prepend new task
      setTitle(''); setDescription(''); setDueDate(''); setPriority('Medium');
      scrollToTasks();
    } catch (error) { 
      alert("Failed to create task. Please check your connection."); 
    } finally { 
      setIsLoading(false); 
    }
  };

  const handleToggleComplete = async (id, currentStatus) => {
    try {
      const res = await axiosInstance.put(`/tasks/${id}`, { completed: !currentStatus });
      setTasks(tasks.map(t => t._id === id ? res.data : t));
    } catch (error) { 
      console.error("Task status update failed."); 
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this task?")) return;
    try {
      await axiosInstance.delete(`/tasks/${id}`);
      setTasks(tasks.filter(t => t._id !== id));
    } catch (error) { 
      console.error("Task deletion failed."); 
    }
  };

  // --- UTILITY FUNCTIONS ---
  const scrollToTasks = () => {
    if (taskListRef.current) {
      taskListRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesFilter = filter === 'All' || task.priority === filter;
    const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  // ==========================================
  // RENDER: LOGIN VIEW
  // ==========================================
  if (!token) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-sans text-gray-800">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-200">
          <h2 className="text-3xl font-bold mb-6 text-center text-gray-800">
            {isLoginView ? 'Welcome Back' : 'Create an Account'}
          </h2>
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLoginView && (
              <input type="text" placeholder="Full Name" value={name} onChange={e => setName(e.target.value)} required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition" />
            )}
            <input type="email" placeholder="Email Address" value={email} onChange={e => setEmail(e.target.value)} required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition" />
            <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition" />
            <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 disabled:bg-gray-400 transition shadow-sm">
              {isLoading ? 'Processing Request...' : (isLoginView ? 'Sign In' : 'Sign Up')}
            </button>
          </form>
          <p className="mt-5 text-blue-600 cursor-pointer text-sm text-center font-medium hover:underline transition" onClick={() => setIsLoginView(!isLoginView)}>
            {isLoginView ? "New user? Register here" : "Already registered? Sign in"}
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: MAIN DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8 font-sans text-gray-800">
      
      {/* GLOBAL PROGRESS BAR */}
      {isLoading && <div className="fixed top-0 left-0 w-full h-1 bg-blue-500 animate-pulse z-50"></div>}
      
      <div className="max-w-3xl mx-auto">
        
        {/* HEADER & DEVELOPER BADGE */}
        <header className="mb-8 bg-white p-5 rounded-xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center border border-gray-200 gap-4">
          <div className="flex flex-col items-start">
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-linear-to-r from-blue-600 to-green-500">
              TASK MANAGER PRO
            </h1>
            <div className="mt-1 flex items-center gap-1.5 bg-gray-50 px-3 py-1 rounded-full border border-gray-100 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 cursor-default">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Developed by</span>
              <span className="text-[11px] font-black text-transparent bg-clip-text bg-linear-to-r from-purple-600 to-pink-500 tracking-wide">Parveen Sharma</span>
              <span className="text-[10px]">🚀</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mt-2 sm:mt-0">
            {userProfile && (
              isEditingProfile ? (
                <form onSubmit={handleUpdateProfile} className="flex items-center gap-2">
                  <input type="text" value={newName} onChange={e => setNewName(e.target.value)} className="p-1.5 px-2 border rounded-md focus:ring-2 focus:ring-blue-400 text-sm w-32 outline-none transition" autoFocus required />
                  <button type="submit" className="bg-green-500 text-white px-3 py-1.5 rounded-md text-sm font-bold hover:bg-green-600 transition shadow-sm">Save</button>
                  <button type="button" onClick={() => setIsEditingProfile(false)} className="text-gray-500 text-sm font-medium hover:text-gray-800 transition">Cancel</button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Hello, <b className="text-gray-800">{userProfile.name}</b></span>
                  <button onClick={() => setIsEditingProfile(true)} className="text-blue-500 hover:text-blue-700 text-xs font-semibold underline transition">Edit Profile</button>
                </div>
              )
            )}
            <button onClick={handleLogout} className="bg-red-500 text-white px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-red-600 w-full sm:w-auto shadow-sm transition">Log Out</button>
          </div>
        </header>

        {/* SEARCH BAR WIDGET */}
        <div className="mb-6 flex gap-2">
          <div className="relative flex-1">
            <input 
              type="text" 
              placeholder="Search tasks by keyword..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && scrollToTasks()}
              className="w-full p-4 pl-12 border border-gray-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition bg-white" 
            />
            <span className="absolute left-4 top-4 text-gray-400 text-xl">🔍</span>
          </div>
          <button 
            onClick={scrollToTasks}
            className="bg-gray-800 text-white px-6 rounded-2xl font-bold shadow-sm hover:bg-gray-900 transition whitespace-nowrap hidden sm:block">
            Search ↓
          </button>
        </div>

        {/* TASK CREATION FORM */}
        <form onSubmit={handleAddTask} className="bg-white p-6 rounded-xl shadow-md mb-8 space-y-4 border border-gray-200">
          <input type="text" placeholder="What needs to be done?" value={title} onChange={e => setTitle(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition" required />
          <textarea placeholder="Add details or description (Optional)" value={description} onChange={e => setDescription(e.target.value)} className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition" rows="2" />
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col">
              <label className="font-bold text-gray-600 mb-1">Set Deadline</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition text-gray-700" />
            </div>
            <div className="flex flex-col">
              <label className="font-bold text-gray-600 mb-1">Set Priority Level</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer transition text-gray-700">
                <option value="High">High Priority 🔥</option>
                <option value="Medium">Medium Priority ⚠️</option>
                <option value="Low">Low Priority 🟢</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={isLoading} className="w-full bg-green-500 text-white p-4 rounded-lg font-bold hover:bg-green-600 shadow-md disabled:bg-gray-400 mt-2 transition">
            + Create New Task
          </button>
        </form>

        {/* TASK LIST SECTION WITH AUTO-SCROLL REFERENCE */}
        <div ref={taskListRef} className="scroll-mt-6">
          
          {/* CATEGORY FILTERS */}
          <div className="flex items-center gap-3 mb-6 overflow-x-auto pb-2 no-scrollbar">
            <span className="font-bold text-gray-500 text-xs uppercase tracking-widest whitespace-nowrap">Filter By:</span>
            {['All', 'High', 'Medium', 'Low'].map(f => (
              <button key={f} onClick={() => { setFilter(f); scrollToTasks(); }} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${filter === f ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-gray-500 border border-gray-300 hover:bg-gray-50'}`}>
                {f} Priority
              </button>
            ))}
          </div>

          {/* RENDER TASKS */}
          <div className="space-y-4">
            {filteredTasks.length === 0 ? (
              <div className="text-center bg-white p-12 rounded-2xl border border-dashed border-gray-300 text-gray-400 italic font-medium">
                No tasks match your criteria. Create a new task above to get started.
              </div>
            ) : (
              filteredTasks.map(task => (
                <div key={task._id} className={`p-5 rounded-2xl border-l-8 bg-white shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all duration-300 ${task.completed ? 'opacity-50 grayscale bg-gray-50' : 'hover:shadow-md hover:-translate-y-0.5'}`} style={{ borderLeftColor: task.priority === 'High' ? '#ef4444' : task.priority === 'Medium' ? '#f97316' : '#22c55e' }}>
                  
                  <div className="flex-1 w-full overflow-hidden">
                    <div className="flex items-center gap-3 mb-1 flex-wrap">
                      <h3 className={`text-lg font-bold truncate ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                        {task.title}
                      </h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full text-white font-black uppercase tracking-widest shadow-sm ${task.priority === 'High' ? 'bg-red-500' : task.priority === 'Medium' ? 'bg-orange-500' : 'bg-green-500'}`}>
                        {task.priority || 'Medium'}
                      </span>
                    </div>
                    <p className="text-gray-500 text-sm mb-3 wrap-break-word">{task.description}</p>
                    
                    {task.dueDate && (
                      <div className="inline-flex items-center text-blue-700 text-xs font-bold bg-blue-50 px-2 py-1 rounded-md border border-blue-100 uppercase tracking-wide">
                        📅 Due: {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 w-full sm:w-auto justify-end mt-2 sm:mt-0">
                    <button onClick={() => handleToggleComplete(task._id, task.completed)} className={`px-4 py-2 rounded-xl text-white font-bold shadow-sm transition ${task.completed ? 'bg-gray-400 hover:bg-gray-500' : 'bg-blue-600 hover:bg-blue-700'}`}>
                      {task.completed ? 'Undo' : 'Complete'}
                    </button>
                    <button onClick={() => handleDelete(task._id)} className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl font-bold border border-red-100 transition shadow-sm">
                      Delete
                    </button>
                  </div>

                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;