from pathlib import Path
import re
r=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src')
p=r/'components/layout/AppShell.jsx';s=p.read_text();s='import { AnimatePresence, motion, useReducedMotion } from "motion/react";\nimport { useDialogFocus } from "@/components/common/useDialogFocus";\n'+s
s=s.replace('ContentTransition, AnimatedNumber','ContentTransition, AnimatedNumber, NavigationSurface').replace('useMemo, useState','useMemo, useRef, useState')
s=s.replace('  const [mobileNavOpen, setMobileNavOpen] = useState(false);','  const [mobileNavOpen, setMobileNavOpen] = useState(false);\n  const mobilePanelRef = useRef(null);\n  const reduced = useReducedMotion();\n  useDialogFocus(mobileNavOpen, mobilePanelRef, () => setMobileNavOpen(false));')
s=s.replace('      {mobileNavOpen && (\n        <div', '      <AnimatePresence>\n      {mobileNavOpen && (\n        <NavigationSurface')
s=s.replace('<aside className="relative z-10 flex w-[272px]', '<aside ref={mobilePanelRef} tabIndex={-1} className="relative z-10 flex w-[272px]')
s=s.replace('          </aside>\n        </div>\n      )}', '          </aside>\n        </NavigationSurface>\n      )}\n      </AnimatePresence>')
s=re.sub(r'<span(\s+aria-hidden="true"\s+className="absolute left-0 top-1.5 bottom-1.5 w-\[3px\][^"]*"\s*/>)', r'<motion.span layoutId="sidebar-active" transition={{ duration: reduced ? 0 : .22, ease: [.2,0,0,1] }}\1',s)
p.write_text(s)
p=r/'components/progress/CourseOverview.jsx';s=p.read_text();s='import { AnimatedNumber } from "@/components/motion/MotionSystem";\n'+s;s=s.replace('{count} / {students.length}', '<AnimatedNumber value={count} duration={.8} /> / {students.length}');p.write_text(s)
p=r/'components/clarifications/ClarificationStatusBadge.jsx';s=p.read_text().replace('    <span\n      className=', '    <span data-motion-status={meta.key}\n      className=');p.write_text(s)
