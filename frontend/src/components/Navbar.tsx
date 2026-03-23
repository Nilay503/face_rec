import { Camera, QrCode, UserPlus, LayoutDashboard } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const Navbar = () => {
  const location = useLocation();
  const isLoggedIn = !!localStorage.getItem('organizer_token');

  const navLink = (to: string, label: string, Icon: React.ComponentType<{ className?: string }>) => {
    const isActive = location.pathname === to || location.pathname.startsWith(to + '/');
    return (
      <Link
        to={to}
        className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl transition-all duration-300 text-sm font-semibold tracking-wide ${
          isActive
            ? 'bg-brand-500/15 text-brand-200 shadow-inner border border-brand-500/20'
            : 'hover:bg-white/5 text-[#a3aac4] hover:text-white'
        }`}
      >
        <Icon className={`w-4 h-4 ${isActive ? 'text-brand-300' : 'text-current'}`} />
        <span className="hidden sm:inline">{label}</span>
      </Link>
    );
  };

  return (
    <nav className="sticky top-0 z-50 bg-dark-900/60 backdrop-blur-2xl border-b border-white/5">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="p-2.5 bg-gradient-to-br from-brand-300 to-brand-600 rounded-2xl shadow-xl shadow-brand-500/10 group-hover:scale-105 transition-transform duration-500">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tighter text-white font-display">
              Obsidian<span className="text-brand-400">Lens</span>
            </span>
          </Link>

          <div className="flex items-center space-x-2">
            {navLink('/register', 'Register', UserPlus)}
            {navLink('/share', 'ID Share', QrCode)}
            {isLoggedIn
              ? navLink('/organizer/dashboard', 'Dashboard', LayoutDashboard)
              : navLink('/organizer', 'Organizer', LayoutDashboard)
            }
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
