from pathlib import Path
r=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src')
# Keep actual rows mounted during exit, inert so removed items cannot receive input.
for path,tag,marker in [('components/resources/ResourceRow.jsx','div','      data-resource-module'),('components/announcements/AnnouncementItem.jsx','article',' data-motion-item')]:
 p=r/path;s=p.read_text();s='import { motion, useIsPresent, useReducedMotion } from "motion/react";\n'+s
 anchor='  const isDraft ='
 s=s.replace(anchor,'  const present = useIsPresent();\n  const reduced = useReducedMotion();\n'+anchor,1)
 if tag=='div':s=s.replace('    <div\n      data-resource-module','    <motion.div initial={false} exit={{ opacity: 0, height: 0, transition: { duration: reduced ? 0 : .16 } }} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined}\n      data-resource-module',1)
 else:s=s.replace('    <article data-motion-item','    <motion.article initial={false} exit={{ opacity: 0, height: 0, transition: { duration: reduced ? 0 : .16 } }} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined} data-motion-item',1)
 idx=s.rfind(f'</{tag}>');s=s[:idx]+s[idx:].replace(f'</{tag}>',f'</motion.{tag}>',1);p.write_text(s)
p=r/'components/motion/MotionSystem.jsx';s=p.read_text().replace('return <div ref={ref} className={className}>{children}</div>;', 'return <div ref={ref} className={className}><AnimatePresence initial={false}>{children}</AnimatePresence></div>;');p.write_text(s)
# Course popup exit is visual-only immediately after logical close.
p=r/'components/layout/CourseSwitcher.jsx';s=p.read_text().replace('  const listboxId = useId();', '  const listboxId = useId();\n  useEffect(() => {\n    const popup = containerRef.current?.querySelector("[data-course-popup]");\n    if (popup) { popup.inert = !open; popup.setAttribute("aria-hidden", String(!open)); }\n  }, [open]);');s=s.replace('        <motion.div\n          initial', '        <motion.div data-course-popup=""\n          initial');p.write_text(s)
# Newly mounted message elements only: existing messages retain stable keys.
for name in ['StudentClarificationsView','ProfessorClarificationsView']:
 p=r/f'components/clarifications/{name}.jsx';s=p.read_text();s=s.replace('key={msg.id}', 'key={msg.id} data-motion-message=""');p.write_text(s)
