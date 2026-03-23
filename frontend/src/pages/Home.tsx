import { Link } from 'react-router-dom';
import { ScanFace, QrCode, LayoutDashboard, ArrowRight } from 'lucide-react';

const Home = () => {
  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center animate-fade-in text-center px-4 py-20">
      {/* Badge */}
      <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-dark-600/50 backdrop-blur-xl mb-12 border border-brand-500/20 text-brand-200 text-xs font-bold tracking-widest uppercase">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-500"></span>
        </span>
        <span>AI Biometric System Active</span>
      </div>

      {/* Hero */}
      <h1 className="text-6xl md:text-8xl font-bold leading-tight mb-8 animate-slide-up tracking-tight">
        Your Event Photos,<br />
        <span className="text-gradient font-display">Instantly Found.</span>
      </h1>
      <p className="text-xl text-[#a3aac4] mb-16 max-w-2xl animate-slide-up leading-relaxed" style={{ animationDelay: '0.1s' }}>
        The Obsidian Lens uses high-precision AI to scan event galleries. Register once, scan a QR code, and see only <em className="text-white not-italic font-medium">your</em> moments — instantly.
      </p>

      {/* Two paths */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl animate-slide-up" style={{ animationDelay: '0.2s' }}>

        {/* Organizer card */}
        <Link to="/organizer" className="glass-card p-10 rounded-3xl text-left group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/5 rounded-full blur-3xl -mr-12 -mt-12 group-hover:bg-brand-500/10 transition-colors duration-500" />
          <div className="w-14 h-14 bg-brand-900/30 rounded-2xl flex items-center justify-center mb-6 border border-brand-500/20 shadow-inner">
            <LayoutDashboard className="w-7 h-7 text-brand-300" />
          </div>
          <h3 className="text-2xl font-bold mb-3 text-white">I'm an Organizer</h3>
          <p className="text-[#a3aac4] text-base mb-8 leading-relaxed">Create a high-precision event room, host your gallery, and provide instant access to your guests.</p>
          <span className="inline-flex items-center text-brand-300 text-sm font-bold uppercase tracking-wider group-hover:text-accent-400 transition-colors">
            Access Dashboard <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-2 transition-transform" />
          </span>
        </Link>

        {/* Attendee card */}
        <Link to="/register" className="glass-card p-10 rounded-3xl text-left group relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-accent-500/5 rounded-full blur-3xl -mr-12 -mt-12 group-hover:bg-accent-500/10 transition-colors duration-500" />
          <div className="w-14 h-14 bg-accent-500/10 rounded-2xl flex items-center justify-center mb-6 border border-accent-400/20 shadow-inner">
            <ScanFace className="w-7 h-7 text-accent-400" />
          </div>
          <h3 className="text-2xl font-bold mb-3 text-white">I'm an Attendee</h3>
          <p className="text-[#a3aac4] text-base mb-8 leading-relaxed">Register your biometric signature once. Our AI will automatically index your photos across all events.</p>
          <span className="inline-flex items-center text-accent-400 text-sm font-bold uppercase tracking-wider group-hover:text-white transition-colors">
            Register Signature <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-2 transition-transform" />
          </span>
        </Link>
      </div>

      {/* Footer link */}
      <div className="mt-12 animate-slide-up" style={{ animationDelay: '0.3s' }}>
        <Link to="/share"
          className="inline-flex items-center gap-2 text-[#a3aac4] hover:text-white text-sm font-medium transition-colors py-3 px-6 rounded-2xl hover:bg-white/5">
          <QrCode className="w-4 h-4" /> Already registered? <span className="underline decoration-brand-500/50 underline-offset-4 ml-1">Get your digital ID</span>
        </Link>
      </div>
    </div>
  );
};

export default Home;
