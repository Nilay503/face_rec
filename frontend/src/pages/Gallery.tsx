import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Camera, Download, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

interface Photo {
  high_res_url: string;
  thumbnail_url: string;
  uploaded_at: string;
}

const Gallery = () => {
  const { userId } = useParams<{ userId: string }>();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
     if (!userId) return;

     const fetchPhotos = async () => {
        try {
           const response = await axios.get(`http://localhost:8000/get-photos/${userId}`);
           setPhotos(response.data.photos);
           setError(null);
        } catch (err: any) {
           console.error("Failed to fetch gallery:", err);
           if (err.response?.status === 404) {
              setError("Signature recognition pending. Our AI is actively scanning the event database.");
           } else {
              setError("Biometric link interrupted. Please verify your connection.");
           }
        } finally {
           setLoading(false);
        }
     };

     fetchPhotos();
     
     // Optional: poll every 10 seconds to auto-update as new event photos come in
     const intervalId = setInterval(fetchPhotos, 10000);
     return () => clearInterval(intervalId);
  }, [userId]);

  const handleDownloadAll = () => {
    // For global gallery, we might not have a single room zip.
    // However, users usually want this room-specific.
    // If we're in the global gallery, we'll inform the user to download from the room gallery.
    // For now, let's implement a room-specific zip that we can adapt.
    // Since this component is for the /gallery/:userId (Global), 
    // we'll just download each photo individually for now or notify.
    // BUT the user asked to "add the download all button there".
    // I'll create a global zip endpoint in api.py for this.
    window.open(`http://localhost:8000/gallery/${userId}/download`, '_blank');
  };


  if (loading && photos.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center animate-fade-in relative overflow-hidden">
        <div className="absolute inset-0 bg-brand-500/5 blur-3xl rounded-full scale-50 opacity-20"></div>
        <div className="relative">
          <Loader2 className="w-16 h-16 text-brand-400 animate-spin mb-8" />
          <div className="absolute inset-x-0 h-1 bg-accent-400/30 animate-scan top-0"></div>
        </div>
        <h2 className="text-2xl font-bold mb-2 tracking-tight">Active Biometric Scan</h2>
        <p className="text-[#a3aac4] font-medium tracking-wide">Scanning database for matched visual signatures...</p>
      </div>
    );
  }

  if (error && photos.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center animate-fade-in text-center px-4">
        <div className="w-24 h-24 bg-red-500/10 rounded-3xl flex items-center justify-center mb-8 border border-red-500/20 shadow-2xl">
          <AlertCircle className="w-12 h-12 text-red-400" />
        </div>
        <h2 className="text-3xl font-bold mb-4 tracking-tight">Gallery Synchronization Idle</h2>
        <p className="text-[#a3aac4] max-w-md mb-12 text-lg leading-relaxed">{error}</p>
        <Link to="/share" className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white font-bold py-4 px-8 rounded-2xl transition-all border border-white/10 group">
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-2 transition-transform" /> 
          Return to Registry
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in py-12 px-4 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
        <div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4 tracking-tighter flex items-center text-white font-display">
             <div className="p-3 bg-brand-500/10 rounded-2xl border border-brand-500/20 mr-6 shadow-inner">
                <Camera className="w-8 h-8 md:w-10 md:h-10 text-brand-300" />
             </div>
             Your Event Gallery
          </h1>
          <p className="text-[#a3aac4] text-lg font-medium">Securely indexed via high-precision biometric matching</p>
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-4">
          {photos.length > 0 && (
            <button
              onClick={handleDownloadAll}
              className="bg-brand-500/10 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 px-8 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all flex items-center gap-3"
            >
              <Download className="w-4 h-4" /> Download All
            </button>
          )}
          <div className="bg-dark-800/60 backdrop-blur-xl px-6 py-3 rounded-2xl inline-flex items-center border border-brand-500/30 shadow-xl">
             <span className="relative flex h-3 w-3 mr-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
             </span>
             <span className="font-bold text-white tracking-widest uppercase text-sm">{photos.length} Matches Found</span>
          </div>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="bg-dark-800/40 border border-white/5 rounded-[3rem] p-20 text-center flex flex-col items-center shadow-3xl">
           <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mb-8 border border-white/5 relative overflow-hidden group">
              <Camera className="w-10 h-10 text-white/20 group-hover:scale-110 transition-transform" />
              <div className="absolute inset-x-0 h-0.5 bg-accent-400/50 animate-scan"></div>
           </div>
           <h3 className="text-2xl font-bold mb-4 text-white tracking-tight">Indexing Visual Database</h3>
           <p className="text-[#a3aac4] max-w-md text-lg leading-relaxed">Our AI is systematically scanning the event high-resolution database. As your biometric signature is matched, moments will appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {photos.map((photo, index) => {
            return (
              <div 
                key={index} 
                className="glass-card rounded-[2rem] overflow-hidden group relative animate-slide-up shadow-2xl border border-white/5" 
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                {/* Image Container */}
                <div className="aspect-[4/5] relative overflow-hidden bg-dark-900 flex items-center justify-center">
                  <img 
                      src={photo.thumbnail_url} 
                      alt={`Moment ${index + 1}`}
                      className="object-cover w-full h-full transition-transform duration-1000 group-hover:scale-110 group-hover:rotate-1"
                      loading="lazy"
                  />
                  {/* Subtle Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-transparent to-transparent opacity-60"></div>
                  
                  {/* Match Confidence Label */}
                  <div className="absolute top-4 left-4 bg-dark-900/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-accent-400/20 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-accent-400 uppercase tracking-widest">Matched</span>
                  </div>
                </div>
                
                {/* Hover Action Overlay */}
                <div className="absolute bottom-4 left-4 right-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 z-10">
                  <div className="flex justify-between items-center mb-4 px-2">
                     <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-300">
                        High-Res Available
                     </span>
                     <span className="text-[10px] text-white/40 font-bold">
                         {new Date(photo.uploaded_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                     </span>
                  </div>
                  
                  <a 
                     href={photo.high_res_url}
                     target="_blank"
                     rel="noreferrer"
                     download
                     className="block w-full text-center bg-white/10 hover:bg-white text-white hover:text-dark-900 font-bold py-4 rounded-2xl transition-all backdrop-blur-xl border border-white/20 flex items-center justify-center gap-3 shadow-2xl"
                  >
                     <Download className="w-4 h-4" /> 
                     <span className="tracking-widest uppercase text-xs">Download Original</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Gallery;
