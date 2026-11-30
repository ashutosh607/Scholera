import { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Minus, Plus, Scan } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMotionReduced } from '@/components/motion/preferences';
import { timing, easing } from '@/components/motion/tokens';

const colors = { demonstrated: 'var(--success)', needs_review: 'var(--correction)', recheck_required: 'var(--error)', not_assessed: 'var(--muted)' };

// Layout comes exclusively from authored prerequisite edges. Unknown/cyclic links
// cannot recurse indefinitely, even when restoring older local data.
function layoutConcepts(items) {
  const byId = new Map(items.map(item => [item.concept.id, item]));
  const levels = new Map();
  function level(id, visited = new Set()) {
    if (levels.has(id)) return levels.get(id);
    if (visited.has(id) || !byId.has(id)) return 0;
    const next = new Set([...visited, id]);
    const prereqs = (byId.get(id).concept.prerequisiteIds || []).filter(p => byId.has(p));
    const result = prereqs.length ? 1 + Math.max(...prereqs.map(p => level(p, next))) : 0;
    levels.set(id, result); return result;
  }
  items.forEach(item => level(item.concept.id));
  const rows = new Map();
  const nodes = items.map(item => {
    const depth = levels.get(item.concept.id);
    const column = rows.get(depth) || 0; rows.set(depth, column + 1);
    return { ...item, depth, x: 24 + column * 254, y: 22 + depth * 106 };
  });
  return { nodes, width: Math.max(520, ...[...rows.values()].map(count => count * 254 + 24)), height: Math.max(180, (Math.max(0, ...levels.values()) + 1) * 106 + 12) };
}

export function ConceptMap({ items, selectedId, onSelect }) {
  const reduced = useMotionReduced();
  const graph = useMemo(() => layoutConcepts(items), [items]);
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const drag = useRef(null);
  const [panning, setPanning] = useState(false);
  const byId = new Map(graph.nodes.map(node => [node.concept.id, node]));
  const related = new Set([selectedId]);
  function trace(id) {
    for (const p of byId.get(id)?.concept.prerequisiteIds || []) {
      if (related.has(p)) continue;
      related.add(p); trace(p);
    }
  }
  trace(selectedId);
  const zoom = delta => setView(v => ({ ...v, zoom: Math.min(2, Math.max(.6, v.zoom + delta)) }));
  return <section aria-label="Interactive concept map" className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
      <p className="text-[12px] text-[var(--muted)]">Foundations → advanced concepts · drag to pan</p>
      <div className="flex gap-1">
        <Button size="icon" variant="ghost" aria-label="Zoom out concept map" onClick={() => zoom(-.2)}><Minus className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Zoom in concept map" onClick={() => zoom(.2)}><Plus className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" aria-label="Fit concept map" onClick={() => setView({zoom:1,x:0,y:0})}><Scan className="h-4 w-4" /></Button>
      </div>
    </div>
    <svg aria-label="Prerequisite relationships; use the concept list below to select with a keyboard" role="img" viewBox={`0 0 ${graph.width} ${graph.height}`} className="w-full max-h-[620px] touch-none bg-[var(--surface-muted)]/30" data-lenis-prevent
      onPointerDown={e => { if (e.target.closest('[data-concept-node]')) return; e.currentTarget.setPointerCapture(e.pointerId); setPanning(true); drag.current = {x:e.clientX,y:e.clientY,view,scale:graph.width/e.currentTarget.getBoundingClientRect().width}; }}
      onPointerMove={e => { if (!drag.current) return; const start=drag.current; setView({...start.view,x:start.view.x+(e.clientX-start.x)*start.scale,y:start.view.y+(e.clientY-start.y)*start.scale}); }}
      onPointerUp={() => { drag.current=null; setPanning(false); }} onPointerCancel={() => { drag.current=null; setPanning(false); }}>
      <motion.g initial={false} animate={{x:view.x,y:view.y,scale:view.zoom}} style={{transformOrigin:'0px 0px'}} transition={{duration:reduced || panning ? 0 : timing.content,ease:easing.standard}}>
        {graph.nodes.flatMap(node => (node.concept.prerequisiteIds || []).filter(id => byId.has(id)).map(id => {
          const parent=byId.get(id); const highlighted=related.has(id)&&related.has(node.concept.id);
          return <motion.path key={`${id}-${node.concept.id}`} d={`M ${parent.x+112} ${parent.y+68} C ${parent.x+112} ${parent.y+90}, ${node.x+112} ${node.y-22}, ${node.x+112} ${node.y}`}
            fill="none" stroke={highlighted?'var(--accent)':'var(--border-strong, #cbd5e1)'} strokeWidth={highlighted?2.5:1.5}
            initial={{pathLength:reduced?1:0}} animate={{pathLength:1,opacity:selectedId&&!highlighted ? .4 : 1}}
            transition={{duration:reduced?0:timing.chart,delay:reduced?0:Math.min(node.depth*.05,.25)}} />;
        }))}
        {graph.nodes.map(node => <motion.g key={node.concept.id} data-concept-node={node.concept.id} onClick={() => onSelect(node.concept.id)} style={{cursor:'pointer'}}
          initial={{opacity:reduced?1:0}} animate={{opacity:selectedId&&!related.has(node.concept.id)? .78:1}}
          transition={{duration:reduced?0:timing.content,delay:reduced?0:Math.min(node.depth*.05,.25),ease:easing.standard}}>
          <rect x={node.x} y={node.y} width="224" height="68" rx="12" fill={selectedId===node.concept.id?'var(--soft-blue)':'var(--surface)'} stroke={selectedId===node.concept.id?'var(--accent)':'var(--border)'} strokeWidth={selectedId===node.concept.id?2:1}/>
          <circle cx={node.x+16} cy={node.y+22} r="4" fill={colors[node.status]} />
          <text x={node.x+28} y={node.y+27} fontSize="12" fontWeight="600" fill="var(--ink)">{node.concept.shortLabel}</text>
          <text x={node.x+16} y={node.y+50} fontSize="11" fill="var(--muted)">{node.status.replaceAll('_',' ')} · {node.attemptCount} checks</text>
        </motion.g>)}
      </motion.g>
    </svg>
    <p className="border-t border-[var(--border)] px-4 py-3 text-[12px] text-[var(--muted)]">Blue paths show the selected concept’s prerequisites. Status reflects assessment evidence, not time elapsed.</p>
  </section>;
}
