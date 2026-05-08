import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db, handleFirestoreError } from "../lib/firebase";
import { geminiService } from "../services/geminiService";
import { motion } from "motion/react";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import { ArrowLeft, Clock, MapPin, ShieldAlert, Cpu, CheckCircle } from "lucide-react";
import ShipmentDetailView from "../components/ShipmentDetailView";

export default function ShipmentDetail() {
  const { id } = useParams();
  const [shipment, setShipment] = useState<any>(null);
  const [disruptions, setDisruptions] = useState<any[]>([]);
  const [prediction, setPrediction] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const snap = await getDoc(doc(db, "shipments", id));
        if (snap.exists()) {
          const data = snap.data();
          setShipment({ id: snap.id, ...data });

          // Get recent disruptions
          const disSnap = await getDocs(query(collection(db, "disruptions"), where("resolved", "==", false)));
          const activeDisruptions = disSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          setDisruptions(activeDisruptions);

          // Call Gemini for risk prediction
          const result = await geminiService.predictRisk(data, activeDisruptions);
          setPrediction(result);
        }
      } catch (error: any) {
        handleFirestoreError(error, 'get', `shipments/${id}`);
      }
      setLoading(false);
    };
    fetchData();
  }, [id]);

  if (loading) return <div className="p-8 text-slate-500">Processing shipment data...</div>;
  if (!shipment) return <div className="p-8">Shipment not found.</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Back Button */}
      <Link to="/" className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors group text-sm font-medium">
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Dashboard
      </Link>

      <header className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-[10px] font-bold px-2 py-0.5 bg-gray-100 rounded text-gray-600 uppercase tracking-wider">
              ID: {shipment.id}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
               shipment.status === 'Delayed' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
            }`}>
              {shipment.status}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {shipment.origin} <span className="text-gray-300 mx-2">→</span> {shipment.destination}
          </h1>
        </div>
      </header>

      <ShipmentDetailView shipment={shipment} disruptions={disruptions} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {/* Bottom space or additional static details if needed */}
        </div>
        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-6 bg-slate-900 text-white rounded-xl shadow-lg border border-gray-800"
          >
            <div className="flex items-center gap-2 mb-6">
              <Cpu className="text-blue-400" size={20} />
              <h3 className="font-bold text-sm">Anomaly Detection Analysis</h3>
            </div>

            {prediction ? (
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Confidence</span>
                    <span className="text-blue-400 text-xs font-bold">84%</span>
                  </div>
                  <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: '84%' }} />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                    <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-1">Calculated Impact</p>
                    <p className="text-xl font-bold font-mono text-white">{prediction.calculatedDelay}</p>
                  </div>

                  <p className="text-gray-300 text-xs leading-relaxed italic border-l-2 border-blue-500 pl-3">
                    {prediction.strategicAdvice}
                  </p>
                  
                  <div className="space-y-2">
                    {prediction.reasons.map((reason: string, i: number) => (
                      <div key={i} className="flex gap-2 text-[10px] text-gray-400">
                        <span className="text-blue-500">•</span> {reason}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-800">
                   <h4 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-4">Strategic Route Opti</h4>
                   <div className="space-y-3">
                    {prediction.suggestions.map((suggestion: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 bg-white/5 p-3 rounded-lg border border-white/5">
                        <CheckCircle className="text-blue-400 shrink-0" size={14} />
                        <p className="text-[10px] text-gray-300 leading-tight">{suggestion}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <button className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-lg transition-all shadow-md active:scale-[0.98]">
                  Run Dijkstra Opti
                </button>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center gap-4 text-gray-500">
                <div className="animate-pulse flex flex-col items-center gap-4">
                  <div className="w-8 h-8 rounded-full border-2 border-blue-400/20 border-t-blue-400 animate-spin" />
                  <p className="text-xs font-medium">Analyzing Network...</p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
