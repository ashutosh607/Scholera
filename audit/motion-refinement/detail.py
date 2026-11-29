from pathlib import Path
r=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src')
p=r/'components/motion/MotionSystem.jsx';s=p.read_text().replace('useEffect, useLayoutEffect','useLayoutEffect');s=s.replace('visual.current.textContent =', 'visual.current.dataset.display =');s=s.replace('className={`inline-grid tabular-nums ${className}`}', 'className={`inline-grid tabular-nums ${className}`}');s=s.replace('<span aria-hidden="true" className="invisible col-start-1 row-start-1">{formatted}</span>', '<span className="invisible col-start-1 row-start-1" aria-hidden="true">{formatted}</span>');s=s.replace('<span aria-hidden="true" ref={visual} className="col-start-1 row-start-1">{formatted}</span>', '<span aria-hidden="true" ref={visual} data-display={formatted} className="motion-number-visual col-start-1 row-start-1" />');p.write_text(s)
for name in ['StudentClarificationsView','ProfessorClarificationsView']:
 p=r/f'components/clarifications/{name}.jsx';s=p.read_text();s='import { AnimatedNumber } from "@/components/motion/MotionSystem";\n'+s
 import re
 s=re.sub(r'\{(counts\.(?:studentSummary|professorSummary)\.\w+)\}', r'<AnimatedNumber value={\1} />',s);p.write_text(s)
# Resource state attributes let purposeful animations target state changes, not renders.
p=r/'components/resources/ResourceRow.jsx';s=p.read_text().replace('      data-resource-module={resource.moduleId}', '      data-resource-module={resource.moduleId}\n      data-motion-item={resource.id}\n      data-bookmarked={isBookmarked}\n      data-completed={isCompleted}');p.write_text(s)
p=r/'components/announcements/AnnouncementItem.jsx';s=p.read_text().replace('    <article','    <article data-motion-item={announcement.id}',1);p.write_text(s)
