const actionColors = {
  exec: 'bg-blue-500/20 text-blue-400',
  read: 'bg-gray-400/20 text-gray-400',
  write: 'bg-green-500/20 text-green-400',
  search: 'bg-purple-500/20 text-purple-400',
  error: 'bg-red-500/20 text-red-400',
  info: 'bg-cyan-500/20 text-cyan-400',
};

const statusColors = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  running: 'bg-amber-500 animate-pulse',
};

export default function AgentLogEntry({ timestamp, actionType, status, details }) {
  return (
    <div className="flex flex-row items-start gap-2 p-2 hover:bg-white/5 transition">
      <span className="text-[11px] text-gray-500 shrink-0 pt-0.5">
        {new Date(timestamp).toLocaleTimeString()}
      </span>
      <span className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${actionColors[actionType] || actionColors.info}`}>
        {actionType}
      </span>
      <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${statusColors[status] || statusColors.success}`} />
      <p className="text-sm text-gray-300 line-clamp-2 truncate">{details}</p>
    </div>
  );
}
