import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import { collection, onSnapshot, query, limit, doc, updateDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../lib/firebase";
import { useAuth } from "../lib/AuthContext";
import { geminiService } from "../services/geminiService";
import { motion, AnimatePresence } from "motion/react";
import { Activity, AlertCircle, TrendingDown, Truck, MoreHorizontal, ArrowRight, Plus, CheckCircle, Radio } from "lucide-react";
import { Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import CreateShipmentForm from "../components/CreateShipmentForm";
import AIAssistant from "../components/AIAssistant";

const stats = [
  { label: "Active Shipments", value: "1,284", change: "↑ 4.2%", icon: Truck, color: "text-blue-500", bg: "bg-blue-500/10" },
  { label: "Route Efficiency", value: "94.2%", change: "Optimized", icon: Activity, color: "text-blue-600", bg: "bg-blue-500/10" },
  { label: "Risk Alerts", value: "12", change: "3 Pending", icon: AlertCircle, color: "text-amber-600", bg: "bg-amber-500/10" },
  { label: "Avg Delivery Time", value: "4.2 Days", change: "↓ 0.5 Day", icon: TrendingDown, color: "text-emerald-500", bg: "bg-emerald-500/10" },
];

const chartData = [
  { name: "00:00", risk: 20 },
  { name: "04:00", risk: 25 },
  { name: "08:00", risk: 32 },
  { name: "12:00", risk: 45 },
  { name: "16:00", risk: 38 },
  { name: "20:00", risk: 30 },
  { name: "23:59", risk: 22 },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [shipments, setShipments] = useState<any[]>([]);
  const [disruptions, setDisruptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedShipment, setSelectedShipment] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [networkAnalysis, setNetworkAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLiveEnabled, setIsLiveEnabled] = useState(true);

  // Simulation logic to nudge shipments (Simulates tracking ping)
  useEffect(() => {
    if (!isLiveEnabled || user?.email !== "debjithazra3011@gmail.com") return;

    const interval = setInterval(async () => {
      const inTransit = shipments.filter(s => s.status === "In Transit").slice(0, 5);
      for (const shipment of inTransit) {
        const newLat = (shipment.currentLocation?.lat || 0) + (Math.random() - 0.5) * 0.02;
        const newLng = (shipment.currentLocation?.lng || 0) + (Math.random() - 0.5) * 0.02;
        
        try {
          await updateDoc(doc(db, "shipments", shipment.id), {
            "currentLocation.lat": newLat,
            "currentLocation.lng": newLng,
            lastTracked: new Date().toISOString()
          });
        } catch (e) {
          console.error("Tracking simulation error:", e);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isLiveEnabled, shipments, user]);

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const report = await geminiService.generateNetworkReport(shipments, disruptions);
      setNetworkAnalysis(report);
    } catch (err) {
      console.error("Analysis failed:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resolveDisruption = async (disruptionId: string) => {
    try {
      await updateDoc(doc(db, "disruptions", disruptionId), { resolved: true });
    } catch (error: any) {
      handleFirestoreError(error, 'update', `disruptions/${disruptionId}`);
    }
  };

  useEffect(() => {
    let isMounted = true;
    
    const initializeData = async () => {
      try {
        // Seed sample data for first-time use
        const { seedDatabase } = await import("../lib/sampleData");
        await seedDatabase();
      } catch (err) {
        console.error("Initialization failed:", err);
      }
    };

    initializeData();

    const q = query(collection(db, "shipments"), limit(50));
    const unsubscribe = onSnapshot(q, 
      (snapshot) => {
        if (!isMounted) return;
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setShipments(data);
        setLoading(false);
      },
      (error) => {
        if (!isMounted) return;
        console.error("Shipments fetch failed:", error);
        setError("Failed to sync shipment data. Verify your connectivity or permissions.");
        setLoading(false);
      }
    );

    const dQ = query(collection(db, "disruptions"), limit(10));
    const dUnsubscribe = onSnapshot(dQ, 
      (snapshot) => {
        if (!isMounted) return;
        setDisruptions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => {
        if (!isMounted) return;
        console.error("Disruptions fetch failed:", error);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
      dUnsubscribe();
    };
  }, []);

  const filteredShipments = shipments.filter(s => {
    const matchesSearch = 
      (s.origin?.toLowerCase() || "").includes(searchQuery.toLowerCase()) || 
      (s.destination?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (s.id?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center gap-4 text-slate-400">
        <div className="w-8 h-8 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-xs font-medium animate-pulse">Syncing logistics matrix...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-semibold text-gray-800 tracking-tight">Supply Chain Optimizer</h2>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold shadow-sm flex items-center gap-2 hover:bg-slate-800 transition-colors"
          >
            <Plus size={16} /> 
            Create Shipment
          </button>
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            System Optimal
          </div>
          <button 
            onClick={runAnalysis}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm shadow-blue-200 hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {isAnalyzing ? "Analyzing Matrix..." : "Run ML Re-Optimization"}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <AlertCircle size={18} />
              <p className="text-sm font-medium">{error}</p>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="text-xs font-bold underline px-2 py-1 hover:bg-red-100 rounded"
            >
              Retry Sync
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="md:col-span-2 relative">
          <input 
            type="text" 
            placeholder="Search by Origin, Destination, or ID..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <MoreHorizontal className="absolute left-3 top-2.5 text-gray-400 rotate-90" size={16} />
        </div>
        <select 
          className="py-2 px-3 bg-slate-50 border-none rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="In Transit">In Transit</option>
          <option value="Delayed">Delayed</option>
          <option value="Disrupted">Disrupted</option>
        </select>
        <div className="text-xs text-gray-400 flex items-center justify-center font-medium">
          Showing {filteredShipments.length} of {shipments.length} records
        </div>
      </div>

      <CreateShipmentForm isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="card-minimal"
          >
            <p className="stat-label">{stat.label}</p>
            <h3 className="text-2xl font-bold">{stat.value}</h3>
            <p className={`text-xs mt-2 font-medium ${
              stat.label.includes("Risk") || stat.change.includes("↑") ? "text-amber-600" : "text-blue-600 text-emerald-600"
            }`}>
              {stat.change}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Map Section */}
        <div className="xl:col-span-2 space-y-6">
          <div className="card-minimal h-[500px] flex flex-col p-0 overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-700">Global Transit Matrix</h3>
                {isLiveEnabled && (
                  <span className="flex items-center gap-1.5 px-2 py-0.5 bg-red-50 text-red-600 rounded text-[10px] font-bold animate-pulse">
                    <Radio size={12} />
                    LIVE TRACKING
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => setIsLiveEnabled(!isLiveEnabled)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                    isLiveEnabled ? "bg-red-600 text-white shadow-sm" : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {isLiveEnabled ? "Disable Simulation" : "Enable Tracking Sim"}
                </button>
                <div className="w-px h-6 bg-gray-100 mx-1" />
                <button className="px-3 py-1 bg-gray-100 rounded-md text-xs">Normal</button>
                <button className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-bold">Dijkstra Opt</button>
              </div>
            </div>
          <div className="flex-1 relative map-container">
              <MapContainer 
                center={[20, 0]} 
                zoom={2} 
                className="h-full w-full"
                scrollWheelZoom={false}
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; CARTO'
                />
                {filteredShipments.map((shipment) => {
                  const isTransit = shipment.status === "In Transit";
                  const customIcon = L.divIcon({
                    className: isTransit ? 'marker-live-ping' : 'marker-static-ping',
                    iconSize: [isTransit ? 12 : 8, isTransit ? 12 : 8],
                    iconAnchor: [6, 6]
                  });

                  return (
                    <Marker 
                      key={shipment.id} 
                      position={[shipment.currentLocation?.lat || 0, shipment.currentLocation?.lng || 0]}
                      icon={customIcon}
                      eventHandlers={{
                        click: () => setSelectedShipment(shipment),
                      }}
                    >
                      <Popup>
                        <div className="p-1 min-w-[150px]">
                          <p className="font-bold text-sm tracking-tight">{shipment.origin} → {shipment.destination}</p>
                          <p className="text-[10px] text-gray-500 mt-0.5">{shipment.status} • Risk: {shipment.riskScore}%</p>
                          {isTransit && <p className="text-[9px] text-blue-500 font-bold uppercase mt-1 animate-pulse">📡 Live Signal Received</p>}
                          <Link to={`/shipment/${shipment.id}`} className="inline-block bg-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded mt-2 hover:bg-blue-700 transition-colors">View Details</Link>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
              
              <div className='absolute top-4 left-4 bg-white/80 backdrop-blur p-2 rounded-md border border-gray-200 text-[10px] z-10'>
                <div className='flex items-center gap-2'><span className='w-2 h-2 bg-blue-500 rounded-full'></span> In Transit</div>
                <div className='flex items-center gap-2'><span className='w-2 h-2 bg-green-500 rounded-full'></span> Optimized Path</div>
                <div className='flex items-center gap-2'><span className='w-2 h-2 bg-red-500 rounded-full'></span> Disruption</div>
              </div>
            </div>
          </div>

          {/* Recent Shipments Table */}
          <div className="card-minimal overflow-hidden p-0">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-gray-700">Shipment Inventory</h3>
              <Link to="/shipments" className="text-xs text-blue-600 font-bold hover:underline">View All Records</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100">
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">ID</th>
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Route</th>
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tracking</th>
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">ETA</th>
                    <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredShipments.length > 0 ? (
                    filteredShipments.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="p-4 text-[10px] font-mono font-bold text-gray-400">{s.id.slice(0, 8)}...</td>
                        <td className="p-4">
                          <p className="text-xs font-bold text-gray-900">{s.origin}</p>
                          <p className="text-[10px] text-gray-400">to {s.destination}</p>
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tight ${
                            s.status === 'Delayed' ? 'bg-amber-100 text-amber-700' :
                            s.status === 'Disrupted' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="p-4">
                          {s.lastTracked ? (
                            <div className="flex items-center gap-1 text-[10px] text-blue-500 font-bold">
                              <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                              {new Date(s.lastTracked).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </div>
                          ) : (
                            <span className="text-[10px] text-gray-300">Offline</span>
                          )}
                        </td>
                        <td className="p-4 text-xs font-medium text-gray-600">
                          {s.eta ? new Date(s.eta).toLocaleDateString() : 'TBD'}
                        </td>
                        <td className="p-4 text-right">
                          <Link 
                            to={`/shipment/${s.id}`}
                            className="p-1.5 inline-flex bg-gray-100 text-gray-600 rounded hover:bg-slate-900 hover:text-white transition-all shadow-sm"
                          >
                            <ArrowRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-12 text-center text-gray-400 italic text-sm">
                        No shipment data detected in local index.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar Sections */}
        <div className="space-y-6">
          {/* AI Network Status */}
          <AnimatePresence>
            {networkAnalysis && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="card-minimal bg-indigo-900 text-white border-indigo-800 shadow-indigo-500/20 shadow-xl"
              >
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                    <h2 className="font-bold text-xs uppercase tracking-widest text-indigo-300">Network Intelligence</h2>
                  </div>
                  <div className="text-xl font-black text-indigo-400">{networkAnalysis.healthScore}%</div>
                </div>
                
                <p className="text-xs leading-relaxed text-indigo-100 mb-6 italic opacity-90 border-l-2 border-indigo-400 pl-3">
                  "{networkAnalysis.summary}"
                </p>

                <div className="space-y-6">
                  <div>
                    <h3 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-3">Critical Bottlenecks</h3>
                    <div className="space-y-2">
                      {networkAnalysis.bottlenecks.map((b: string, i: number) => (
                        <div key={i} className="text-[10px] bg-white/5 p-2 rounded border border-white/5 flex gap-2 items-center">
                          <AlertCircle size={12} className="text-indigo-400" />
                          {b}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest mb-3">Strategic Recommendations</h3>
                    <div className="space-y-3">
                      {networkAnalysis.recommendations.map((r: string, i: number) => (
                        <div key={i} className="flex gap-2">
                          <CheckCircle size={14} className="text-emerald-400 shrink-0" />
                          <p className="text-[10px] leading-snug text-indigo-100/80">{r}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => setNetworkAnalysis(null)}
                  className="w-full py-2 mt-6 bg-white/10 hover:bg-white/20 rounded text-[10px] font-bold transition-colors"
                >
                  Dismiss Report
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Anomaly Detection */}
          <div className="card-minimal flex flex-col h-full">
            <h2 className="font-bold text-gray-700 mb-4">Anomaly Detection</h2>
            <div className="space-y-4 overflow-y-auto">
              {disruptions.length > 0 ? (
                disruptions.map((d, i) => (
                  <div key={d.id} className={`p-4 rounded-xl border ${
                    d.severity === 'High' ? 'bg-red-50 border-red-100' : 'bg-amber-50 border-amber-100'
                  }`}>
                    <div className="flex justify-between items-start mb-1">
                      <span className={`text-[10px] font-bold uppercase ${
                        d.severity === 'High' ? 'text-red-700' : 'text-amber-700'
                      }`}>
                        {d.severity} Risk - {d.type}
                      </span>
                      <span className={`text-[10px] ${
                        d.severity === 'High' ? 'text-red-500' : 'text-amber-500'
                      }`}>New</span>
                    </div>
                    <p className="text-sm font-semibold text-gray-800">{d.location}</p>
                    <p className={`text-xs mt-1 ${
                      d.severity === 'High' ? 'text-red-600' : 'text-amber-600'
                    }`}>
                      {d.severity === 'High' ? '+18h Delay Predicted' : 'Route rerouting suggested'}
                    </p>
                    <button 
                      onClick={() => resolveDisruption(d.id)}
                      className={`mt-3 w-full py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                        d.severity === 'High' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-amber-600 text-white hover:bg-amber-700'
                      }`}
                    >
                      Acknowledge & Resolve
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-400 text-sm italic">
                  No active anomalies
                </div>
              )}
            </div>
            <button className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-bold mt-6 shadow-sm shadow-blue-200">
              Run ML Re-Optimization
            </button>
          </div>
        </div>
      </div>
      <AIAssistant shipments={shipments} disruptions={disruptions} />
    </div>
  );
}

function ShieldCheck({ className, size }: { className?: string, size?: number }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size || 24} 
      height={size || 24} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
