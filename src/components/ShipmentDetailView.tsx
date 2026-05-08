import { AlertTriangle, Clock, MapPin, ShieldAlert, Info } from "lucide-react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";

interface ShipmentDetailViewProps {
  shipment: any;
  disruptions: any[];
}

export default function ShipmentDetailView({ shipment, disruptions }: ShipmentDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-minimal flex flex-col justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
            <Clock size={10} className="text-blue-500" /> ETA
          </p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {new Date(shipment.eta).toLocaleDateString()}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Scheduled Arrival</p>
        </div>

        <div className="card-minimal flex flex-col justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
            <Activity size={10} className="text-blue-500" /> Status
          </p>
          <p className={`text-sm font-bold mt-1 ${
            shipment.status === 'Delayed' ? 'text-amber-600' : 'text-green-600'
          }`}>
            {shipment.status}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Current Phase</p>
        </div>

        <div className="card-minimal flex flex-col justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
            <ShieldAlert size={10} className="text-amber-500" /> Risk Score
          </p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {shipment.riskScore}%
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Security Threshold</p>
        </div>

        <div className="card-minimal flex flex-col justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
            <MapPin size={10} className="text-blue-500" /> Position
          </p>
          <p className="text-[10px] font-mono text-gray-900 mt-1">
            {shipment.currentLocation.lat.toFixed(4)}, {shipment.currentLocation.lng.toFixed(4)}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5">Real-time GPS</p>
        </div>
      </div>

      {/* Map & Disruptions Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card-minimal h-[400px] p-0 overflow-hidden">
          <MapContainer 
            center={[shipment.currentLocation.lat, shipment.currentLocation.lng]} 
            zoom={5} 
            className="h-full w-full"
          >
            <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
            <Marker position={[shipment.currentLocation.lat, shipment.currentLocation.lng]} />
          </MapContainer>
        </div>

        <div className="space-y-6">
          <div className="card-minimal flex flex-col h-full bg-slate-50/50">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <AlertTriangle size={12} className="text-amber-500" /> Associated Anomalies
            </h3>
            <div className="space-y-3 overflow-y-auto max-h-[300px] scrollbar-thin">
              {disruptions.length > 0 ? (
                disruptions.map((d, i) => (
                  <div key={i} className="p-3 bg-white border border-gray-100 rounded-lg shadow-sm">
                    <p className="text-[10px] font-bold text-blue-600 uppercase mb-1">{d.type}</p>
                    <p className="text-xs font-semibold text-gray-800">{d.location}</p>
                    <p className="text-[10px] text-gray-500 mt-1 leading-relaxed line-clamp-2">{d.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        d.severity === 'High' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                      }`}>
                        {d.severity}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <Info size={24} className="mb-2 opacity-20" />
                  <p className="text-xs italic">No relevant disruptions</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Activity({ className, size }: { className?: string, size?: number }) {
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
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}
