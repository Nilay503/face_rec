import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import QRCode from 'qrcode';
import {
  Plus, Upload, LogOut, Camera, Image, ChevronDown,
  ChevronUp, Loader2, CheckCircle, QrCode, Copy, Check, X
} from 'lucide-react';

const API = 'http://localhost:8000';

const QRCodeImage = ({ value, size = 160 }: { value: string; size?: number }) => {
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
  if (!src) return <div style={{ width: size, height: size }} className="bg-white/5 animate-pulse rounded-2xl" />;
  return <img src={src} alt="QR Code" width={size} height={size} className="rounded-2xl shadow-2xl" />;
};

interface Room {
  room_id: string;
  event_name: string;
  photos: { filename: string; path: string }[];
  created_at: string;
}

const OrganizerDashboard = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('organizer_token');
  const orgName = localStorage.getItem('organizer_name') ?? 'Organizer';

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [expandedRoom, setExpandedRoom] = useState<string | null>(null);

  // Create room state
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [eventName, setEventName] = useState('');
  const [creating, setCreating] = useState(false);

  // Photo upload state
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  // Copy link state
  const [copiedRoom, setCopiedRoom] = useState<string | null>(null);

  const authHeaders = useMemo(() => ({
    headers: { Authorization: `Bearer ${token}` }
  }), [token]);

  const fetchRooms = useCallback(async () => {
    if (!token) return;
    setLoadingRooms(true);
    try {
      const res = await axios.get(`${API}/rooms`, authHeaders);
      setRooms(res.data.rooms ?? []);
    } catch {
      navigate('/organizer');
    } finally {
      setLoadingRooms(false);
    }
  }, [token, authHeaders, navigate]);

  useEffect(() => {
    if (!token) {
      navigate('/organizer');
      return;
    }
    fetchRooms();
  }, [token, navigate, fetchRooms]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventName.trim()) return;
    setCreating(true);
    const fd = new FormData();
    fd.append('event_name', eventName.trim());
    try {
      await axios.post(`${API}/rooms`, fd, authHeaders);
      setEventName('');
      setShowCreateRoom(false);
      fetchRooms();
    } catch { /* ignore */ }
    finally { setCreating(false); }
  };

  const handleUpload = async (roomId: string) => {
    if (uploadFiles.length === 0) return;
    setUploading(true);
    const fd = new FormData();
    uploadFiles.forEach(file => fd.append('photos', file));
    try {
      const res = await axios.post(`${API}/rooms/${roomId}/photos`, fd, authHeaders);
      setUploadSuccess(`Success! ${res.data.count} photos integrated.`);
      setUploadFiles([]);
      setUploadingFor(null);
      fetchRooms();
      setTimeout(() => setUploadSuccess(null), 4000);
    } catch (err: any) {
      alert(`Upload failed: ${err.response?.data?.detail || err.message}`);
    } finally { setUploading(false); }
  };

  const copyRoomLink = (roomId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/room/${roomId}`);
    setCopiedRoom(roomId);
    setTimeout(() => setCopiedRoom(null), 2000);
  };

  const handleLogout = () => {
    localStorage.removeItem('organizer_token');
    localStorage.removeItem('organizer_name');
    navigate('/organizer');
    window.location.reload();
  };

  return (
    <div className="max-w-5xl mx-auto py-16 animate-fade-in px-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-16 gap-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tighter text-white font-display">Command Center</h1>
          <p className="text-[#a3aac4] mt-2 text-lg">Welcome back, <span className="text-brand-300 font-bold">{orgName}</span></p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowCreateRoom(true)}
            className="flex items-center gap-3 primary-gradient hover:brightness-110 text-white font-bold px-8 py-4 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 tracking-widest uppercase text-xs"
          >
            <Plus className="w-5 h-5" /> New Event Room
          </button>
          <button onClick={handleLogout} className="p-4 text-white/40 hover:text-red-400 bg-dark-800/50 hover:bg-red-500/10 border border-white/5 hover:border-red-500/20 rounded-2xl transition-all shadow-xl">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Upload success toast */}
      {uploadSuccess && (
        <div className="fixed bottom-10 right-10 z-50 flex items-center gap-4 p-6 bg-brand-500/10 backdrop-blur-2xl border border-brand-500/30 rounded-[2rem] text-brand-200 text-sm shadow-3xl animate-slide-up">
          <div className="bg-brand-500 rounded-full p-2">
            <CheckCircle className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold tracking-wide">{uploadSuccess}</span>
        </div>
      )}

      {/* Create room modal */}
      {showCreateRoom && (
        <div className="fixed inset-0 bg-dark-900/80 backdrop-blur-xl z-50 flex items-center justify-center p-6" onClick={() => setShowCreateRoom(false)}>
          <div className="bg-dark-800 rounded-[2.5rem] p-10 md:p-14 w-full max-w-xl border border-white/5 shadow-3xl relative overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-0 left-0 w-full h-1 bg-brand-500/30"></div>
            <div className="flex items-center justify-between mb-10">
              <h2 className="text-3xl font-bold tracking-tight text-white font-display">Initialize New Room</h2>
              <button onClick={() => setShowCreateRoom(false)} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleCreateRoom} className="space-y-8">
              <div className="space-y-3">
                <label className="block text-xs font-bold text-white/50 uppercase tracking-[0.2em] ml-1">Event Identification</label>
                <input
                  type="text" value={eventName} onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g. Obsidian Gala 2026"
                  className="w-full px-6 py-5 bg-dark-900/80 border border-white/10 rounded-2xl text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/30 text-lg shadow-inner"
                  autoFocus
                />
              </div>
              <button type="submit" disabled={creating || !eventName.trim()}
                className="w-full flex items-center justify-center gap-3 primary-gradient hover:brightness-110 disabled:opacity-30 text-white font-bold py-5 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 tracking-[0.2em] uppercase text-xs">
                {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                Create Environment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Rooms list */}
      {loadingRooms ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-6">
          <Loader2 className="w-12 h-12 text-brand-400 animate-spin" />
          <p className="text-white/30 font-bold tracking-widest uppercase text-xs">Accessing Encrypted Data...</p>
        </div>
      ) : rooms.length === 0 ? (
        <div className="bg-dark-800/40 border border-white/5 rounded-[3rem] p-24 text-center shadow-3xl relative overflow-hidden">
          <div className="absolute inset-x-0 h-1 top-0 bg-brand-500/10"></div>
          <Camera className="w-20 h-20 text-white/5 mx-auto mb-8" />
          <h3 className="text-3xl font-bold mb-4 text-white tracking-tight">Deployment Pending</h3>
          <p className="text-[#a3aac4] mb-12 text-lg max-w-sm mx-auto">Initialize your first event environment to begin indexing moments.</p>
          <button onClick={() => setShowCreateRoom(true)}
            className="inline-flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold px-10 py-5 rounded-2xl transition-all group tracking-widest uppercase text-xs">
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" /> Start New Project
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {rooms.map((room) => {
            const roomUrl = `${window.location.origin}/room/${room.room_id}`;
            const isExpanded = expandedRoom === room.room_id;
            return (
              <div key={room.room_id} className={`bg-dark-800/40 border border-white/5 rounded-[2.5rem] overflow-hidden transition-all duration-500 shadow-2xl ${isExpanded ? 'ring-1 ring-brand-500/30' : ''}`}>
                {/* Room header */}
                <div className="p-8 md:p-10 flex items-center justify-between cursor-pointer group" onClick = {() => setExpandedRoom(isExpanded ? null : room.room_id)}>
                  <div className="flex items-center gap-8 min-w-0">
                    <div className="w-16 h-16 bg-brand-900/30 border border-brand-500/20 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-500">
                      <Image className="w-8 h-8 text-brand-300" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-2xl tracking-tight text-white truncate">{room.event_name}</h3>
                      <p className="text-[#a3aac4] text-sm font-semibold tracking-wide uppercase mt-1">
                        <span className="text-brand-400">{room.photos?.length ?? 0}</span> indexed moments · {new Date(room.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 flex-shrink-0 ml-4">
                    <button onClick={(e) => { e.stopPropagation(); copyRoomLink(room.room_id); }}
                      className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest border px-5 py-3 rounded-xl transition-all ${
                        copiedRoom === room.room_id 
                          ? 'bg-accent-500/10 border-accent-400/40 text-accent-400' 
                          : 'bg-white/5 border-white/10 text-white/50 hover:text-white hover:border-white/20'
                      }`}>
                      {copiedRoom === room.room_id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedRoom === room.room_id ? 'Copied' : 'Share Link'}
                    </button>
                    <div className={`p-4 rounded-xl border border-white/5 transition-all ${isExpanded ? 'bg-brand-500/20 text-brand-300' : 'text-white/20'}`}>
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </div>
                </div>

                {/* Expanded view */}
                {isExpanded && (
                  <div className="border-t border-white/5 p-10 md:p-14 bg-dark-900/40 grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-12 animate-fade-in">
                    {/* QR Code */}
                    <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
                      <p className="text-xs font-bold text-white/50 mb-6 uppercase tracking-[0.2em]">Universal Access Code</p>
                      <div className="p-4 bg-white rounded-[2rem] shadow-3xl hover:scale-105 transition-transform duration-500">
                        <QRCodeImage value={roomUrl} size={180} />
                      </div>
                      <div className="mt-8 flex items-center gap-3 w-full bg-dark-900/80 rounded-2xl px-5 py-3 border border-white/10 shadow-inner group">
                        <QrCode className="w-4 h-4 text-white/20 flex-shrink-0" />
                        <span className="text-xs text-white/30 font-mono truncate tracking-tight">{roomUrl}</span>
                      </div>
                    </div>

                    {/* Upload photos */}
                    <div className="space-y-6">
                      <p className="text-xs font-bold text-white/50 mb-2 uppercase tracking-[0.2em]">Batch Photo Integration</p>
                      <div
                        onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                        className="border-2 border-dashed border-white/10 hover:border-brand-500/30 rounded-[2rem] p-12 text-center cursor-pointer transition-all hover:bg-brand-500/5 group relative overflow-hidden shadow-inner bg-dark-900/20"
                      >
                        <Upload className="w-12 h-12 text-white/10 mx-auto mb-4 group-hover:scale-110 group-hover:text-brand-500/30 transition-all duration-500" />
                        <p className="text-white font-bold text-lg mb-1">
                          {uploadFiles.length > 0 && uploadingFor === room.room_id
                            ? `${uploadFiles.length} moments selected`
                            : 'Click to stage photographs'}
                        </p>
                        <p className="text-[#a3aac4] text-xs">JPG, PNG — High resolution supported</p>
                        <div className="absolute inset-x-0 h-1 top-0 bg-brand-500/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      </div>
                      <input
                        ref={fileInputRef} type="file" multiple accept="image/*" className="hidden"
                        onChange={(e) => { 
                          const selected = Array.from(e.target.files || []);
                          if (selected.length > 0) {
                            setUploadFiles(selected); 
                            setUploadingFor(room.room_id); 
                          }
                          e.target.value = ''; // Reset so re-selecting same files works
                        }}
                      />
                      {uploadFiles.length > 0 && uploadingFor === room.room_id && (
                        <button
                          onClick={() => handleUpload(room.room_id)}
                          disabled={uploading}
                          className="w-full mt-2 flex items-center justify-center gap-4 primary-gradient hover:brightness-110 disabled:opacity-30 text-white font-black py-6 rounded-2xl transition-all shadow-2xl shadow-brand-500/20 tracking-[0.3em] uppercase text-xs"
                        >
                          {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                          {uploading ? 'Integrating...' : `Initialize Upload (${uploadFiles.length})`}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrganizerDashboard;
