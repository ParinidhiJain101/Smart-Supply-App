import { useState, useEffect } from "react";
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db, handleFirestoreError } from "../lib/firebase";
import { Users, Shield, Trash2, Edit, ChevronRight } from "lucide-react";
import { motion } from "motion/react";

export default function AdminPanel() {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "users"), 
      (snapshot) => {
        setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      },
      (error) => handleFirestoreError(error, 'list', 'users')
    );
    return unsubscribe;
  }, []);

  const updateRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });
    } catch (error: any) {
      handleFirestoreError(error, 'update', `users/${userId}`);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-800 tracking-tight">Admin Panel</h1>
        <p className="text-xs text-gray-500">Identity & Access Privileges</p>
      </div>

      <div className="card-minimal p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">User Details</th>
                <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Identifier</th>
                <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Privilege</th>
                <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">Status</th>
                <th className="p-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((user, i) => (
                <motion.tr 
                  key={user.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="hover:bg-gray-50/50 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xs text-gray-500">
                        {user.username?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{user.username}</p>
                        <p className="text-[10px] text-gray-400">Since {new Date(user.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <p className="text-[10px] font-mono text-gray-400">{user.id.slice(0, 8)}...</p>
                  </td>
                  <td className="p-4">
                    <select 
                      value={user.role} 
                      onChange={(e) => updateRole(user.id, e.target.value)}
                      className="bg-white border border-gray-200 text-[10px] font-bold px-2 py-1 rounded transition-colors focus:border-blue-500 outline-none"
                    >
                      <option value="Admin">Admin</option>
                      <option value="Operator">Operator</option>
                      <option value="Viewer">Viewer</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded">
                       <span className="w-1 h-1 rounded-full bg-green-500" /> Active
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button className="p-1.5 text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Logs (Theme Aligned) */}
      <div className="p-6 bg-slate-900 rounded-xl border border-gray-800">
        <h3 className="text-white text-sm font-bold mb-6 flex items-center gap-2">
          <Shield className="text-blue-400" size={16} />
          Audit Trail
        </h3>
        <div className="space-y-2 font-mono text-[10px]">
          <div className="p-3 bg-white/5 rounded-lg text-gray-400 border border-white/5">
            <span className="text-blue-400">[15:10:04]</span> AUTH_SUCCESS: User [Alex_R] logged in
          </div>
          <div className="p-3 bg-white/5 rounded-lg text-gray-400 border border-white/5 opacity-80">
            <span className="text-blue-400">[15:12:12]</span> DATA_WRITE: Shipment [SH-7721] updated status [DELAYED]
          </div>
          <div className="p-3 bg-white/5 rounded-lg text-gray-400 border border-white/5 opacity-60">
            <span className="text-blue-400">[15:15:22]</span> AI_PREDICT: Gemini Engine triggered risk reassessment
          </div>
        </div>
      </div>
    </div>
  );
}
