import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Camera, Download, Loader2, AlertCircle, Search, ArrowLeft, ScanFace } from 'lucide-react';

const API = 'http://localhost:8000';

interface Photo {
  filename: string;
  url: string;
}

const RoomGallery = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const [searchParams] = useSearchParams();

  const [eventName, setEventName] = useState('Active Room');
  const [, setUserId] = useState(searchParams.get('userId') ?? '');
  const [inputId, setInputId] = useState(searchParams.get('userId') ?? '');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [allPhotos, setAllPhotos] = useState<Photo[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roomLoading, setRoomLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    axios.get(`${API}/rooms/${roomId}`)
      .then((r) => {
        setEventName(r.data.event_name);
        setAllPhotos(r.data.photos ?? []);
      })
      .catch(() => setEventName('Unknown Environment'))
      .finally(() => setRoomLoading(false));

    if (searchParams.get('userId')) {
      handleSearch(searchParams.get('userId')!);
    }
  }, [roomId, searchParams]);

  const handleSearch = async (uid?: string) => {
    const id = uid ?? inputId;
    if (!id.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    setUserId(id.trim());
    try {
      const url = `${API}/rooms/${roomId}/gallery/${id.trim()}`;
      const res = await axios.get(url);
      setPhotos(res.data.matched_photos ?? []);
    } catch (err: any) {
      console.error("Search error:", err);
      const detail = err.response?.data?.detail;
      setError(detail ?? 'Synchronization failed. Unable to retrieve biometric matches.');
      setPhotos([]);
    } finally {
      setLoading(false);
    }
  };
  const handleDownloadAll = () => {
    if (!roomId || !inputId.trim()) return;
    window.open(`${API}/rooms/${roomId}/gallery/${inputId.trim()}/download`, '_blank');
  };

  return (
    <div className="max-w-6xl mx-auto py-16 animate-fade-in px-6">
      {/* Back link */}
      <Link to="/" className="inline-flex items-center text-white/40 hover:text-white text-xs font-bold uppercase tracking-widest mb-12 transition-all hover:-translate-x-2">
        <ArrowLeft className="w-4 h-4 mr-3" /> System Root
      </Link>

      {/* Event Header */}
      <div className="mb-20">
        <div className="inline-flex items-center gap-3 bg-brand-500/10 border border-brand-500/20 text-brand-300 text-[10px] font-black uppercase tracking-[0.3em] px-4 py-2 rounded-xl mb-6 shadow-2xl">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-500"></span>
          </span>
          Live Environment
        </div>
        <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-white font-display mb-4">
          {roomLoading ? 'Awaiting Data...' : eventName}
        </h1>
        <p className="text-[#a3aac4] text-xl max-w-2xl leading-relaxed font-medium">
          Enter your <span className="text-white font-bold">Universal Digital ID</span> to initiate high-precision biometric matching for this event.
        </p>
      </div>

      {/* Search Box */}
      <div className="bg-dark-800/40 backdrop-blur-2xl rounded-[2.5rem] p-10 md:p-14 mb-16 border border-white/5 shadow-3xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500/30 to-transparent"></div>
        
        <label className="flex items-center text-xs font-bold text-white/50 mb-4 uppercase tracking-[0.2em] ml-1">
          <ScanFace className="w-4 h-4 mr-3 text-brand-400" />
          Neural Link Signature (User ID)
        </label>
        
        <div className="flex flex-col md:flex-row gap-5">
          <div className="relative flex-1 group">
            <input
              type="text"
              value={inputId}
              onChange={(e) => setInputId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Paste your Digital ID code..."
              className="w-full bg-dark-900/80 border border-white/10 rounded-2xl px-6 py-5 text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/50 transition-all font-mono text-lg shadow-inner"
            />
            <div className="absolute inset-0 rounded-2xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
          </div>
          
          <button
            onClick={() => handleSearch()}
            disabled={loading || !inputId.trim()}
            className="flex items-center justify-center gap-4 primary-gradient hover:brightness-110 disabled:opacity-30 text-white font-black px-12 py-5 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 whitespace-nowrap uppercase tracking-widest text-xs"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
            {loading ? 'Processing...' : 'Sync Gallery'}
          </button>
        </div>
        
        <p className="text-xs text-[#a3aac4] mt-8 font-medium">
          Unregistered attendee?{' '}
          <Link to="/register" className="text-brand-300 hover:text-brand-200 underline underline-offset-4 decoration-brand-500/30 hover:decoration-brand-500 transition-all">
            Secure your face signature here
          </Link>
        </p>

        {/* Global Explorer Toggle - Always available */}
        <div className="mt-10 pt-10 border-t border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="bg-brand-500/10 p-3 rounded-xl">
                 <Camera className="w-5 h-5 text-brand-400" />
               </div>
               <div>
                 <p className="text-xs font-black uppercase tracking-widest text-white">Public Event Gallery</p>
                 <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Browse all {allPhotos.length} moments from this event</p>
               </div>
            </div>
            <button
                onClick={() => setShowAll(!showAll)}
                className={`px-8 py-4 rounded-2xl border text-xs font-black uppercase tracking-widest transition-all ${
                showAll 
                    ? 'bg-accent-500/20 border-accent-500 text-accent-400 shadow-2xl shadow-accent-500/20' 
                    : 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:border-white/20'
                }`}
            >
                {showAll ? 'Back to Neural Sync' : 'Explore All Photos'}
            </button>
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="flex items-start gap-4 p-8 bg-red-500/5 backdrop-blur-xl border border-red-500/20 rounded-3xl text-red-400 mb-16 animate-pulse">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          <div>
            <p className="font-bold uppercase tracking-widest text-xs mb-1">Synchronization Fault</p>
            <p className="text-lg font-medium">{error}</p>
          </div>
        </div>
      )}

      {(searched || showAll) && !loading && !error && (
        <div className="animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
              <div className="flex items-center gap-6">
                <h2 className="text-3xl font-bold tracking-tight font-display">
                  {showAll 
                    ? <span className="text-white">All Event Moments: <span className="text-brand-300">{allPhotos.length} Total</span></span>
                    : (photos.length > 0
                        ? <span className="text-white">Recognition Results: <span className="text-brand-300">{photos.length} Total</span></span>
                        : <span className="text-white/40">No Matches Detected</span>)
                  }
                </h2>
              </div>
              
              <div className="flex items-center gap-4">
                {(showAll ? allPhotos.length : photos.length) > 0 && (
                  <>
                    {!showAll && (
                      <button
                        onClick={handleDownloadAll}
                        className="flex items-center gap-2 bg-brand-500/10 hover:bg-brand-500/20 text-brand-300 border border-brand-500/30 px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all"
                      >
                        <Download className="w-4 h-4" /> Download All (ZIP)
                      </button>
                    )}
                    <div className="bg-accent-500/10 px-4 py-3 rounded-2xl border border-accent-400/20 text-accent-400 text-[10px] font-black uppercase tracking-widest hidden sm:block text-center">
                      {showAll ? 'Public Metadata View' : 'Biometric Filter Active'}
                    </div>
                  </>
                )}
              </div>
            </div>

          {(showAll ? allPhotos : photos).length === 0 ? (
            <div className="bg-dark-800/40 border border-white/5 rounded-[3rem] p-24 text-center shadow-3xl relative overflow-hidden">
              <div className="absolute inset-x-0 h-1 top-0 bg-brand-500/10"></div>
              <Camera className="w-20 h-20 text-white/5 mx-auto mb-8" />
              <h3 className="text-2xl font-bold mb-4 text-white tracking-tight text-white/40">No Matches in Environment</h3>
              <p className="text-[#a3aac4] text-lg max-w-sm mx-auto">
                Either the indexing process for this event is still active, or your biometric signature was not detected in the current metadata layer.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10">
              {(showAll ? allPhotos : photos).map((photo, i) => (
                <div
                  key={i}
                  className="glass-card rounded-[2.5rem] overflow-hidden group relative animate-slide-up shadow-3xl border border-white/5"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="aspect-[4/5] bg-dark-900 overflow-hidden relative">
                    <img
                      src={photo.url}
                      alt={`Moment ${i + 1}`}
                      className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    />
                    {!showAll && <div className="absolute inset-x-0 h-0.5 bg-accent-400 animate-scan top-0 opacity-0 group-hover:opacity-100 transition-opacity"></div>}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-transparent to-transparent opacity-0 group-hover:opacity-60 transition-opacity duration-500"></div>
                  
                  <div className="absolute bottom-6 left-6 right-6 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 flex flex-col gap-4">
                    <div className="flex items-center justify-between px-2">
                         <span className="text-[10px] font-black uppercase tracking-widest text-brand-300">
                           {showAll ? 'Public Metadata' : 'Biometric Match'}
                         </span>
                         <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Index #{i+1}</span>
                    </div>
                    <a
                      href={photo.url}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="w-full flex items-center justify-center gap-3 bg-white/10 hover:bg-white text-white hover:text-dark-900 font-bold py-4 rounded-2xl transition-all backdrop-blur-xl border border-white/20 uppercase tracking-widest text-[10px] shadow-2xl"
                    >
                      <Download className="w-4 h-4" /> Download Original
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RoomGallery;
