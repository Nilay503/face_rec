import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Share2, Copy, Check, QrCode, ArrowRight, ArrowLeft } from 'lucide-react';

const QRCodeImage = ({ value, size = 180 }: { value: string; size?: number }) => {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(value, { 
        margin: 1, 
        width: size, 
        color: { dark: '#060e20', light: '#ffffff' } 
    })
      .then(setSrc)
      .catch(console.error);
  }, [value, size]);
  if (!src) return <div style={{ width: size, height: size }} className="bg-white/5 animate-pulse rounded-[2rem]" />;
  return <img src={src} alt="QR Code" width={size} height={size} className="rounded-[2rem] shadow-2xl" />;
};

const QRShare = () => {
  const [searchParams] = useSearchParams();
  const [userId] = useState(searchParams.get('userId') ?? '');
  const [copied, setCopied] = useState(false);

  const baseUrl = window.location.origin;
  const galleryUrl = userId ? `${baseUrl}/gallery/${userId}` : '';

  const handleCopy = () => {
    if (!galleryUrl) return;
    navigator.clipboard.writeText(galleryUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!galleryUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Obsidian Lens Gallery',
          text: 'Check out my event photos indexed by AI!',
          url: galleryUrl,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-20 px-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
        
        <div className="space-y-10">
          <div>
            <div className="inline-flex items-center justify-center w-20 h-20 bg-brand-500/10 rounded-3xl mb-10 border border-brand-500/15 shadow-2xl">
              <Share2 className="w-10 h-10 text-brand-300" />
            </div>
            <h1 className="text-5xl font-bold mb-6 tracking-tight text-white font-display">Identity Secured.</h1>
            <p className="text-[#a3aac4] text-xl leading-relaxed max-w-lg">
              Your biometric signature is now active. Use this unique access code to view your personalized gallery across all events indexed by Obsidian Lens.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4 text-[#a3aac4] group">
               <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
               <span className="font-bold tracking-widest uppercase text-xs">Biometric Sync Active</span>
            </div>
            <div className="flex items-center gap-4 text-[#a3aac4]">
               <div className="w-1.5 h-1.5 rounded-full bg-accent-400"></div>
               <span className="font-bold tracking-widest uppercase text-xs">Real-time Indexing Enabled</span>
            </div>
          </div>
          
          <div className="pt-6">
             <Link to={`/gallery/${userId}`} className="inline-flex items-center gap-3 bg-brand-500 hover:bg-brand-400 text-white font-bold py-5 px-10 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 group uppercase tracking-widest text-xs">
                View My Photos Now <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
             </Link>
          </div>
        </div>

        <div className="bg-dark-800/40 backdrop-blur-2xl p-10 md:p-14 rounded-[3rem] border border-white/5 shadow-3xl relative overflow-hidden flex flex-col items-center">
           <div className="absolute top-0 right-0 w-64 h-64 bg-accent-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
           <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl -ml-32 -mb-32"></div>
           
           {userId ? (
             <div className="animate-slide-up flex flex-col items-center relative z-10 w-full text-center">
                <p className="text-[#a3aac4] text-xs font-bold uppercase tracking-[0.3em] mb-10">Universal Digital ID</p>
                <div className="p-5 bg-white rounded-[2.5rem] shadow-3xl mb-12 hover:scale-105 transition-transform duration-500 group relative">
                  <QRCodeImage value={galleryUrl} size={220} />
                  <div className="absolute inset-x-0 h-1 top-1/2 -translate-y-1/2 bg-accent-400/20 animate-scan pointer-events-none rounded-full blur-sm"></div>
                </div>
                
                <div className="w-full max-w-md bg-dark-900/80 rounded-2xl p-2 border border-white/10 shadow-inner flex items-center group mb-10">
                  <div className="flex-1 truncate px-4 py-3 text-sm text-white/40 font-mono tracking-tighter">
                     {galleryUrl}
                  </div>
                  <button 
                    onClick={handleCopy}
                    className={`p-3 rounded-xl transition-all flex-shrink-0 ml-2 ${
                        copied ? 'bg-accent-500/20 text-accent-400' : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
                
                <button 
                  onClick={handleShare}
                  className="w-full flex items-center justify-center gap-3 bg-white/5 hover:bg-white/10 text-white font-bold py-5 rounded-2xl transition-all border border-white/10 uppercase tracking-widest text-xs"
                >
                  <Share2 className="w-4 h-4" /> Broadcast Access
                </button>
             </div>
           ) : (
             <div className="text-center space-y-8 relative z-10 py-10">
                <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/5">
                  <QrCode className="w-10 h-10 text-white/20" />
                </div>
                <div>
                   <h3 className="text-2xl font-bold mb-2 text-white">Registry Required</h3>
                   <p className="text-[#a3aac4]">No active biometric signature detected in current session.</p>
                </div>
                <Link to="/register" className="inline-flex items-center gap-2 text-brand-300 hover:text-brand-200 font-bold uppercase tracking-widest text-xs transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Start Registration
                </Link>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default QRShare;
