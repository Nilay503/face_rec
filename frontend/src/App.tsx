import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home.tsx';
import Register from './pages/Register.tsx';
import QRShare from './pages/QRShare.tsx';
import Gallery from './pages/Gallery.tsx';
import OrganizerAuth from './pages/OrganizerAuth.tsx';
import OrganizerDashboard from './pages/OrganizerDashboard.tsx';
import RoomGallery from './pages/RoomGallery.tsx';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#060e20] text-white">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/register" element={<Register />} />
            <Route path="/share" element={<QRShare />} />
            <Route path="/gallery/:userId" element={<Gallery />} />
            <Route path="/organizer" element={<OrganizerAuth />} />
            <Route path="/organizer/dashboard" element={<OrganizerDashboard />} />
            <Route path="/room/:roomId" element={<RoomGallery />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
