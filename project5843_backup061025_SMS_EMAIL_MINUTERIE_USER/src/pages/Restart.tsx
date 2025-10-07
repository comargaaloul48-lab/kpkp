import React, { useState, useEffect } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { serversAPI, restartAPI } from '../services/api';
import { RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

interface Server {
  id: number;
  name: string;
  hostname: string;
  ipAddress: string;
  port: number;
  status: string;
  group: string;
  restartOrder: number;
  restartDelay?: number;
  isActive?: boolean;
}

const Restart: React.FC = () => {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServers, setSelectedServers] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [restarting, setRestarting] = useState(false);
  const [restartStatus, setRestartStatus] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const { socket } = useSocket();
  const { user } = useAuth();

  // Récupère l'ID utilisateur depuis le contexte
  const userId = user?.id ?? null;

  useEffect(() => {
    loadServers();
    // eslint-disable-next-line
  }, [userId]);

  useEffect(() => {
    if (socket) {
      socket.on('restart-status', (data) => {
        setRestartStatus(data);

        if (data.status === 'completed' || data.status === 'failed') {
          setRestarting(false);
          toast.success(
            `Processus de redémarrage ${data.status === 'completed' ? 'terminé' : 'échoué'}`
          );
        }
      });

      return () => socket.off('restart-status');
    }
  }, [socket]);

  const loadServers = async () => {
    if (!userId) {
      toast.error('Veuillez vous reconnecter.');
      setLoading(false);
      return;
    }
    try {
      // NE RECUPERE QUE LES SERVEURS ASSOCIES A L'UTILISATEUR
      const data = await serversAPI.getByUser(userId);
      setServers(data.filter((s: Server) => s.isActive));
    } catch {
      toast.error('Échec du chargement des serveurs');
    } finally {
      setLoading(false);
    }
  };

  const handleServerToggle = (serverId: number) => {
    setSelectedServers((prev) =>
      prev.includes(serverId) ? prev.filter((id) => id !== serverId) : [...prev, serverId]
    );
  };

  const handleSelectAll = () => {
    setSelectedServers(
      selectedServers.length === servers.length ? [] : servers.map((s) => s.id)
    );
  };

  const handleDelayChange = (serverId: number, value: number) => {
    setServers((prev) =>
      prev.map((s) => (s.id === serverId ? { ...s, restartDelay: value } : s))
    );
  };

  const handleRestart = async () => {
    if (selectedServers.length === 0) {
      toast.error('Veuillez sélectionner au moins un serveur');
      return;
    }
    setShowModal(true);
  };

  const confirmRestart = async () => {
    setShowModal(false);
    try {
      setRestarting(true);
      setRestartStatus(null);

      const payload = selectedServers.map((id) => {
        const srv = servers.find((s) => s.id === id);
        return {
          id,
          restartDelay: srv?.restartDelay || 0
        };
      });

      await restartAPI.execute(payload);
      toast.success('Processus de redémarrage lancé');
    } catch {
      toast.error('Échec du lancement du processus de redémarrage');
      setRestarting(false);
    }
  };

  const getServersByGroup = () => {
    const groups: { [key: string]: Server[] } = {};
    servers.forEach((server) => {
      if (!groups[server.group]) groups[server.group] = [];
      groups[server.group].push(server);
    });
    Object.keys(groups).forEach((g) =>
      groups[g].sort((a, b) => a.restartOrder - b.restartOrder)
    );
    return groups;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const serverGroups = getServersByGroup();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white">Redémarrage des serveurs</h1>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleSelectAll}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            {selectedServers.length === servers.length ? 'Tout désélectionner' : 'Tout sélectionner'}
          </button>

          <button
            onClick={handleRestart}
            disabled={restarting || selectedServers.length === 0}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {restarting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Redémarrage...
              </>
            ) : (
              <>
                <RotateCcw size={20} className="mr-2" />
                Redémarrer ({selectedServers.length})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Modal confirmation */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-96">
            <h2 className="text-xl font-semibold text-white mb-4">Confirmer le redémarrage</h2>
            <p className="text-gray-300 mb-4">
              Vous êtes sur le point de redémarrer les serveurs :
            </p>
            <ul className="text-gray-200 mb-4 space-y-1 max-h-48 overflow-auto">
              {selectedServers.map((id) => {
                const srv = servers.find((s) => s.id === id);
                return (
                  <li key={id}>
                    {srv?.name} - délai :{' '}
                    <input
                      type="number"
                      min={0}
                      value={srv?.restartDelay || 0}
                      onChange={(e) => handleDelayChange(id, Number(e.target.value))}
                      className="w-16 text-black px-1 rounded"
                    />{' '}
                    sec
                  </li>
                );
              })}
            </ul>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Annuler
              </button>
              <button
                onClick={confirmRestart}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste des serveurs par groupe */}
      {Object.entries(serverGroups).map(([groupName, groupServers]) => (
        <div key={groupName} className="bg-gray-800 rounded-lg border border-gray-700">
          <div className="px-6 py-4 border-b border-gray-700">
            <h2 className="text-xl font-semibold text-white">
              Groupe {groupName.charAt(0).toUpperCase() + groupName.slice(1)} ({groupServers.length})
            </h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupServers.map((server) => (
              <div
                key={server.id}
                className={`p-4 rounded-lg border cursor-pointer transition-all ${
                  selectedServers.includes(server.id)
                    ? 'border-blue-500 bg-blue-900/20'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                onClick={() => handleServerToggle(server.id)}
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-white font-medium">{server.name}</h3>
                  <input
                    type="checkbox"
                    checked={selectedServers.includes(server.id)}
                    onChange={() => handleServerToggle(server.id)}
                    className="h-4 w-4 text-blue-600 rounded"
                  />
                </div>
                <p className="text-gray-400 text-sm">Hôte : {server.hostname}</p>
                <p className="text-gray-400 text-sm">
                  IP : {server.ipAddress}:{server.port}
                </p>
                <p className="text-gray-400 text-sm">Ordre : #{server.restartOrder}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default Restart;