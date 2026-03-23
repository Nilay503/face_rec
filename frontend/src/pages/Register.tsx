import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Camera, Upload, User, CheckCircle, Loader2, AlertCircle } from 'lucide-react';

const Register = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
    e.target.value = ''; // Reset so re-selecting same file works
  };

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !photo) {
      setError('Please enter your name and upload a selfie.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('photo', photo);

      const response = await axios.post('http://localhost:8000/register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const { user_id } = response.data;
      // Redirect to QR Share page with the new user ID in the URL
      navigate(`/share?userId=${user_id}`);
    } catch (err: any) {
      console.error('Registration failed:', err);
      setError('Registration failed. Please make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-20 animate-fade-in px-4">
      {/* Header */}
      <div className="text-center mb-16">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-brand-500/10 rounded-3xl mb-8 border border-brand-500/15 shadow-2xl">
          <Camera className="w-10 h-10 text-brand-300" />
        </div>
        <h1 className="text-5xl font-bold mb-4 tracking-tight text-white font-display">Register Your Signature</h1>
        <p className="text-[#a3aac4] text-lg max-w-lg mx-auto leading-relaxed">
          Provide a clear selfie for our AI to index. All event photos of you will be securely matched to this biometric signature.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-dark-800/40 backdrop-blur-2xl rounded-[2.5rem] p-10 md:p-14 space-y-10 border border-white/5 shadow-3xl overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500/30 to-transparent"></div>

        {/* Name Input */}
        <div className="space-y-4">
          <label className="flex items-center text-sm font-bold text-white/70 uppercase tracking-widest">
            <User className="w-4 h-4 mr-2.5 text-brand-400" />
            Legal Full Name
          </label>
          <div className="relative group">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Jonathan Obsidian"
              className="w-full bg-dark-900/80 border border-white/10 rounded-2xl px-6 py-5 text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/50 transition-all text-lg shadow-inner"
              disabled={loading}
            />
            <div className="absolute inset-0 rounded-2xl ring-1 ring-white/5 pointer-events-none group-hover:ring-white/10 transition-all"></div>
          </div>
        </div>

        {/* Photo Upload */}
        <div className="space-y-4">
          <label className="flex items-center text-sm font-bold text-white/70 uppercase tracking-widest">
            <Upload className="w-4 h-4 mr-2.5 text-brand-400" />
            Biometric Reference Photo
          </label>

          <div
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
            className={`relative flex flex-col items-center justify-center w-full rounded-[2rem] border-2 border-dashed cursor-pointer transition-all duration-500 overflow-hidden group
              ${preview ? 'border-brand-500/40 bg-dark-900 h-96' : 'border-white/10 bg-dark-900/50 h-64 hover:border-brand-500/30 hover:bg-dark-900/80 shadow-inner'}`}
          >
            {preview ? (
              <div className="relative w-full h-full group">
                <img
                  src={preview}
                  alt="Selfie preview"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-dark-900/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/20 text-white font-bold text-sm">
                      Change Photo
                   </div>
                </div>
                {/* AI Scan Effect */}
                <div className="absolute inset-x-0 h-1 bg-accent-400/50 shadow-[0_0_20px_rgba(0,227,253,0.5)] animate-scan pointer-events-none"></div>
              </div>
            ) : (
              <div className="text-center p-8">
                <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-white/5">
                  <Camera className="w-8 h-8 text-white/30" />
                </div>
                <p className="text-white font-bold text-lg mb-2">Capture or Upload</p>
                <p className="text-[#a3aac4] text-sm">Clear, well-lit face photo (JPG, PNG)</p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
            disabled={loading}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 p-5 bg-red-500/10 rounded-2xl border border-red-500/20 text-red-400 text-sm animate-pulse">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="font-medium">{error}</div>
          </div>
        )}

        {/* Tips */}
        <div className="p-6 bg-dark-900/60 rounded-3xl text-sm text-[#a3aac4] space-y-3 border border-white/5">
          <p className="font-bold text-white/80 uppercase tracking-widest text-xs mb-4">📸 Optimization Tips:</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <li className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
              Face the camera directly
            </li>
            <li className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
               Remove eyewear or headwear
            </li>
            <li className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
               Ensure neutral lighting
            </li>
            <li className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-brand-500"></div>
               Use a recent photograph
            </li>
          </ul>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || !name || !photo}
          className="w-full flex items-center justify-center gap-4 primary-gradient hover:brightness-110 disabled:opacity-30 disabled:grayscale disabled:cursor-not-allowed text-white font-bold text-lg py-6 rounded-2xl transition-all duration-500 shadow-2xl shadow-brand-500/20 relative group overflow-hidden"
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="tracking-widest uppercase">Processing Biometrics...</span>
            </>
          ) : (
            <>
              <CheckCircle className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="tracking-widest uppercase">Secure Registration</span>
            </>
          )}
          <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
        </button>
      </form>
    </div>
  );
};

export default Register;
