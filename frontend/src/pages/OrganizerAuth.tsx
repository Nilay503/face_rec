import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Camera, Mail, Lock, User, LogIn, UserPlus, Loader2, AlertCircle } from 'lucide-react';

const API = 'http://localhost:8000';

const OrganizerAuth = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('username', email); // backend might expect username/email
      formData.append('email', email);
      formData.append('password', password);
      if (mode === 'signup') formData.append('name', name);

      const url = mode === 'signup' ? `${API}/organizer/signup` : `${API}/organizer/login`;
      const res = await axios.post(url, formData);

      localStorage.setItem('organizer_token', res.data.token);
      localStorage.setItem('organizer_name', res.data.name);
      navigate('/organizer/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail ?? 'Authentication failed. Please verify the backend environment or credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center animate-fade-in px-6 py-20">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-brand-500/10 rounded-[2rem] mb-8 border border-brand-500/15 shadow-2xl">
            <Camera className="w-12 h-12 text-brand-300" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tighter text-white font-display">Organizer Portal</h1>
          <p className="text-[#a3aac4] text-lg font-medium">Manage deployment environments and photo integration.</p>
        </div>

        {/* Form Container */}
        <div className="bg-dark-800/40 backdrop-blur-2xl rounded-[3rem] p-10 md:p-14 border border-white/5 shadow-3xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500/30 to-transparent"></div>

          {/* Tab Toggle */}
          <div className="flex bg-dark-900/80 rounded-2xl p-1.5 mb-12 border border-white/5 shadow-inner">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(null); }}
                className={`flex-1 py-4 rounded-xl text-xs font-black uppercase tracking-[0.2em] transition-all duration-500 ${
                  mode === m 
                    ? 'primary-gradient text-white shadow-2xl shadow-brand-500/20 px-8' 
                    : 'text-white/30 hover:text-white'
                }`}
              >
                {m === 'login' ? 'Authentication' : 'Registration'}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-8">
            {mode === 'signup' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-white/50 uppercase tracking-[0.2em] ml-1">Identity Name</label>
                <div className="relative group">
                  <User className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-brand-400 transition-colors" />
                  <input
                    type="text" value={name} onChange={(e) => setName(e.target.value)} required
                    placeholder="e.g. Jonathan Obsidian"
                    className="w-full pl-16 pr-6 py-5 bg-dark-900/80 border border-white/10 rounded-2xl text-white placeholder-white/10 focus:outline-none focus:ring-2 focus:ring-brand-500/30 text-lg shadow-inner transition-all"
                    disabled={loading}
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className="space-y-3">
              <label className="block text-xs font-bold text-white/50 uppercase tracking-[0.2em] ml-1">Comm Channel (Email)</label>
              <div className="relative group">
                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-brand-400 transition-colors" />
                <input
                  type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  placeholder="name@organization.com"
                  className="w-full pl-16 pr-6 py-5 bg-dark-900/80 border border-white/10 rounded-2xl text-white placeholder-white/10 focus:outline-none focus:ring-2 focus:ring-brand-500/30 text-lg shadow-inner transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-white/50 uppercase tracking-[0.2em] ml-1">Access Cipher (Password)</label>
              <div className="relative group">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-brand-400 transition-colors" />
                <input
                  type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                  placeholder="••••••••••••"
                  className="w-full pl-16 pr-6 py-5 bg-dark-900/80 border border-white/10 rounded-2xl text-white placeholder-white/10 focus:outline-none focus:ring-2 focus:ring-brand-500/30 text-lg shadow-inner transition-all"
                  disabled={loading}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-4 p-6 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm animate-pulse">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <div className="font-medium">{error}</div>
              </div>
            )}

            <button
              type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-4 primary-gradient hover:brightness-110 disabled:opacity-30 text-white font-black py-6 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 mt-4 uppercase tracking-[0.2em] text-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Requesting Access...
                </>
              ) : (
                mode === 'login' ? (
                  <><LogIn className="w-5 h-5" /> Initiate Session</>
                ) : (
                  <><UserPlus className="w-5 h-5" /> Deploy Identity</>
                )
              )}
            </button>
          </form>
        </div>
        
        {/* Footer info */}
        <p className="text-center mt-12 text-white/20 text-xs font-bold uppercase tracking-widest leading-relaxed">
           Authorized Personnel Only<br />
           Protected by Neural Recognition & 256-bit Encryption
        </p>
      </div>
    </div>
  );
};

export default OrganizerAuth;
