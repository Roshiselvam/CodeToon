import React from "react";

const INK = "#1b1340";

export function ToonEyes({ x = 10, y = 21, scale = 1 }) {
  return (
    <g className="nav-toon-eyes" transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="0" cy="0" r="2.4" fill="#fff" stroke={INK} strokeWidth="1" />
      <circle cx="7" cy="0" r="2.4" fill="#fff" stroke={INK} strokeWidth="1" />
      <g className="nav-pupils" fill={INK}><circle cx="0.4" cy="0" r="0.9" /><circle cx="7.4" cy="0" r="0.9" /></g>
    </g>
  );
}

function IconFrame({ children }) {
  return <svg className="nav-icon" viewBox="0 0 32 32" role="img" focusable="false" aria-hidden="true">{children}</svg>;
}

export function DashboardIcon() { return <IconFrame><rect x="4" y="5" width="24" height="22" rx="5" fill="#ff5d8f" stroke={INK} strokeWidth="2" /><path d="M9 14h5v5H9zM18 14h5v5h-5z" fill="#fff" stroke={INK} strokeWidth="1.2" /><ToonEyes x={11} y={24} scale={0.7} /></IconFrame>; }
export function EditorIcon() { return <IconFrame><rect x="4" y="6" width="24" height="20" rx="4" fill="#ffb02e" stroke={INK} strokeWidth="2" /><path d="M7 11h18M11 16l-3 3 3 3M21 16l3 3-3 3M18 15l-4 8" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /><ToonEyes x={10} y={9} scale={0.65} /></IconFrame>; }
export function ExplainerIcon() { return <IconFrame><path d="M16 4c-6 0-10 4-10 9 0 4 2 6 5 8v4h10v-4c3-2 5-4 5-8 0-5-4-9-10-9z" fill="#3dd6a3" stroke={INK} strokeWidth="2" /><path d="M12 28h8" stroke={INK} strokeWidth="2" strokeLinecap="round" /><ToonEyes x={12.5} y={16} scale={0.65} /></IconFrame>; }
export function MovieIcon() { return <IconFrame><path d="M5 10h22v16H5z" fill="#4cc9f0" stroke={INK} strokeWidth="2" /><path d="M5 10l3-5 5 5 4-5 5 5 3-5 2 5" fill="#4cc9f0" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><path d="M8 14h16" stroke={INK} strokeWidth="1.5" /><ToonEyes x={12} y={21} scale={0.7} /></IconFrame>; }
export function LearnIcon() { return <IconFrame><path d="M4 8c4-2 8-1 12 2v17c-4-3-8-4-12-2zM28 8c-4-2-8-1-12 2v17c4-3 8-4 12-2z" fill="#c77dff" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><ToonEyes x={12} y={16} scale={0.65} /></IconFrame>; }
export function AlgoIcon() { return <IconFrame><path d="M6 25V14h5v11zM14 25V9h5v16zM22 25V5h5v20z" fill="#ffd23f" stroke={INK} strokeWidth="1.8" /><ToonEyes x={11} y={27} scale={0.6} /></IconFrame>; }
export function FlowchartIcon() { return <IconFrame><rect x="4" y="5" width="8" height="6" rx="2" fill="#ff8fb1" stroke={INK} strokeWidth="1.6" /><rect x="20" y="21" width="8" height="6" rx="2" fill="#ff8fb1" stroke={INK} strokeWidth="1.6" /><path d="M12 8h6a3 3 0 013 3v10M16 18l5 3 5-3" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /><ToonEyes x={6} y={8} scale={0.55} /></IconFrame>; }
export function DebugIcon() { return <IconFrame><path d="M11 9h10v14H11zM8 13H5m3 5H5m19-5h3m-3 5h3M13 6l-2-3m8 3 2-3" fill="#9be564" stroke={INK} strokeWidth="1.8" strokeLinecap="round" /><ToonEyes x={12} y={15} scale={0.65} /></IconFrame>; }
export function GenericIcon() { return <IconFrame><rect x="5" y="5" width="22" height="22" rx="6" fill="#b8c1d9" stroke={INK} strokeWidth="2" /><path d="M10 16h12M16 10v12" stroke={INK} strokeWidth="2" strokeLinecap="round" /><ToonEyes x={11} y={24} scale={0.65} /></IconFrame>; }

const ICONS = { dashboard: DashboardIcon, editor: EditorIcon, explainer: ExplainerIcon, movie: MovieIcon, learn: LearnIcon, algo: AlgoIcon, visualizer: AlgoIcon, flowchart: FlowchartIcon, debug: DebugIcon };

export function getNavIcon(id) {
  const Icon = ICONS[id] || GenericIcon;
  return <Icon />;
}

export default GenericIcon;
