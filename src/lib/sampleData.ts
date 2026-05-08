import { collection, addDoc, getDocs, query, limit, serverTimestamp } from "firebase/firestore";
import { db, auth, handleFirestoreError } from "./firebase";

const SAMPLE_SHIPMENTS = [
  {
    origin: "Shanghai, China",
    destination: "Los Angeles, USA",
    status: "In Transit",
    eta: "2026-05-10T12:00:00Z",
    riskScore: 12,
    currentLocation: { lat: 31.2304, lng: 121.4737 },
    updatedAt: new Date().toISOString(),
  },
  {
    origin: "Hamburg, Germany",
    destination: "New York, USA",
    status: "Delayed",
    eta: "2026-05-02T10:00:00Z",
    riskScore: 65,
    currentLocation: { lat: 53.5511, lng: 9.9937 },
    updatedAt: new Date().toISOString(),
  },
  {
    origin: "Singapore",
    destination: "Rotterdam, Netherlands",
    status: "In Transit",
    eta: "2026-05-25T18:00:00Z",
    riskScore: 8,
    currentLocation: { lat: 1.3521, lng: 103.8198 },
    updatedAt: new Date().toISOString(),
  }
];

const SAMPLE_DISRUPTIONS = [
  {
    type: "Weather",
    location: "North Atlantic",
    severity: "High",
    timestamp: new Date().toISOString(),
    resolved: false,
    description: "Severe storm slowing down container ships in the region."
  },
  {
    type: "Port Congestion",
    location: "Long Beach, CA",
    severity: "Medium",
    timestamp: new Date().toISOString(),
    resolved: false,
    description: "Labor shortage causing 3-day turnaround delays."
  }
];

export const seedDatabase = async () => {
  try {
    const shipmentsSnap = await getDocs(query(collection(db, "shipments"), limit(1)));
    if (shipmentsSnap.empty) {
      console.log("Seeding shipments...");
      for (const s of SAMPLE_SHIPMENTS) {
        await addDoc(collection(db, "shipments"), { ...s, updatedAt: serverTimestamp() });
      }
    }

    const disruptionsSnap = await getDocs(query(collection(db, "disruptions"), limit(1)));
    if (disruptionsSnap.empty) {
      console.log("Seeding disruptions...");
      for (const d of SAMPLE_DISRUPTIONS) {
        await addDoc(collection(db, "disruptions"), { ...d, timestamp: serverTimestamp() });
      }
    }
  } catch (error: any) {
    handleFirestoreError(error, 'write', 'shipments/disruptions');
  }
};
