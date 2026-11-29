from pathlib import Path
p=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src/components/common/SoftDonutChart.jsx')
s=p.read_text();s='import { useRef } from "react";\nimport { AnimatedNumber, useNumericTween } from "@/components/motion/MotionSystem";\n'+s
s=s.replace('  const computedSegments = [];', '  const arcRefs = useRef([]);\n  const centerRef = useRef(null);\n  const computedSegments = [];')
s=s.replace('Math.max(0, seg.value || 0)','Math.max(0, Number.isFinite(seg.value) ? seg.value : 0)')
pos=s.index('\n  return (')
s=s[:pos]+'''
  const parsedCenter = /^(-?\\d+(?:\\.\\d+)?)(.*)$/.exec(String(centerValue));
  const centerNumber = parsedCenter ? Number(parsedCenter[1]) : 0;
  const suffix = parsedCenter?.[2] || '';
  const decimals = parsedCenter?.[1].split('.')[1]?.length || 0;
  useNumericTween([...computedSegments.map(s => s.fraction), centerNumber], values => {
    let offset = 0;
    computedSegments.forEach((seg, index) => {
      const circle = arcRefs.current[index];
      const fraction = values[index] || 0;
      if (circle) { circle.setAttribute('stroke-dasharray', `${fraction * circumference} ${circumference}`); circle.setAttribute('stroke-dashoffset', `${-offset * circumference}`); }
      offset += fraction;
    });
    if (centerRef.current && parsedCenter) centerRef.current.textContent = values.at(-1).toFixed(decimals) + suffix;
  });
''' +s[pos:]
s=s.replace('computedSegments.map((seg) =>\n              seg.val > 0 ? (','computedSegments.map((seg, index) => (')
s=s.replace('                  key={seg.label}', '                  key={seg.label}\n                  ref={el => { arcRefs.current[index] = el; }}')
s=s.replace('                  className="transition-[stroke-dasharray,stroke-dashoffset] duration-180 ease-out"', '                  data-motion-arc={seg.label}')
s=s.replace('              ) : null\n            )}', '              )\n            )}')
s=s.replace('            {centerValue}', '            <span role="img" aria-label={String(centerValue)}><span aria-hidden="true" ref={centerRef}>{centerValue}</span></span>')
s=s.replace('                {seg.val}', '                <AnimatedNumber value={seg.val} duration={1} />')
p.write_text(s)
