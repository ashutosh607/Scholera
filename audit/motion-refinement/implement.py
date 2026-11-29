from pathlib import Path
r=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src')
def edit(p,fn):
 f=r/p;s=f.read_text(encoding='utf-8-sig');f.write_text(fn(s),encoding='utf-8')
def imp(s,n):return f'import {{ {n} }} from "@/components/motion/MotionSystem";\n'+s
# Accordion retains original business state and inner markup.
def modules(s):
 s=imp(s,'AnimatedAccordion')
 s=s.replace('{isExpanded &&\n                          (() => {','{(() => {')
 s=s.replace('<div\n                                id={panelId}', '<AnimatedAccordion open={isExpanded}\n                                id={panelId}')
 s=s.replace('className="module-body-enter rounded-b-', 'className="motion-module-content rounded-b-')
 s=s.replace('                              </div>\n                            );\n                          })()}', '                              </AnimatedAccordion>\n                            );\n                          })()}')
 return s
edit(Path('pages/ModulesPage.jsx'),modules)
edit(Path('components/modules/MaterialSection.jsx'),lambda s:imp(s,'AnimatedAccordion').replace('<div id={`${id}-files`}', '<AnimatedAccordion open={open} id={`${id}-files`}').replace(' hidden={!open}', '').replace('        {children}\n      </div>', '        {children}\n      </AnimatedAccordion>'))
# Stable page/role/course content transition; shell remains untouched.
edit(Path('components/layout/AppShell.jsx'),lambda s:imp(s,'ContentTransition, AnimatedNumber').replace('            {children}', '            <ContentTransition identity={`${location.pathname}:${state.role}:${activeCourse?.id}`}>{children}</ContentTransition>').replace('{savedCount}', '<AnimatedNumber value={savedCount} initialAnimation={false} />').replace('{unreadCount}', '<AnimatedNumber value={unreadCount} initialAnimation={false} />').replace('{clarificationBadgeCount}', '<AnimatedNumber value={clarificationBadgeCount} initialAnimation={false} />'))
# Shared overlays: run entrance/exit only on their actual live mount, use existing focus logic.
for name in ['Modal','Drawer']:
 p=Path(f'components/common/{name}.jsx')
 def overlay(s,name=name):
  # Extract mounted body from public open guard, so effect mounts only for real overlay.
  s=imp(s,'useOverlayMotion')
  s=s.replace(f'export function {name}({{', f'function {name}Body({{')
  s=s.replace('  const panelRef = useRef(null);','  const panelRef = useRef(null);\n  const overlayRef = useRef(null);\n  useOverlayMotion(overlayRef, "'+('drawer' if name=='Drawer' else 'dialog')+'");')
  s=s.replace('    <div\n      className="fixed', '    <div\n      ref={overlayRef}\n      className="fixed',1)
  s += f'\nexport function {name}(props) {{ return props.open ? <{name}Body {{...props}} /> : null; }}\n'
  return s
 edit(p,overlay)
# Real semantic values remain on progressbar while visual fill uses compositor scale.
edit(Path('components/common/HorizontalProgressBar.jsx'),lambda s:'import { motion, useReducedMotion } from "motion/react";\n'+imp(s,'timing, easing').replace('  const safeMax', '  const reduced = useReducedMotion();\n  const safeMax').replace('Math.max(0, Math.min(safeMax, value))','Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0))').replace('<div\n        className="h-full rounded-full transition-[width] duration-180 ease-out"\n        style={{ width: `${pct}%`, backgroundColor: color }}','<motion.div\n        initial={{ scaleX: reduced ? pct / 100 : 0 }}\n        animate={{ scaleX: pct / 100 }}\n        transition={{ duration: reduced ? 0 : timing.progress, ease: easing.entrance }}\n        className="h-full w-full rounded-full"\n        style={{ transformOrigin: "left", backgroundColor: color }}'))
# Existing meaningful statistic containers.
edit(Path('components/progress/OverviewCard.jsx'),lambda s:imp(s,'AnimatedNumber').replace('>{value}</dd>', '><AnimatedNumber value={value} /></dd>').replace('>{count}</span>','><AnimatedNumber value={count} /></span>'))
edit(Path('components/progress/LearningProgressCard.jsx'),lambda s:imp(s,'AnimatedNumber').replace('{summary.percentComplete}%', '<AnimatedNumber value={summary.percentComplete} suffix="%" duration={0.8} />').replace('{summary.completedCount}', '<AnimatedNumber value={summary.completedCount} duration={0.8} />').replace('{summary.openedIncompleteCount}', '<AnimatedNumber value={summary.openedIncompleteCount} />').replace('{summary.notOpenedCount}', '<AnimatedNumber value={summary.notOpenedCount} />').replace('{summary.totalRequired}', '<AnimatedNumber value={summary.totalRequired} />'))
edit(Path('components/announcements/AnnouncementsOverview.jsx'),lambda s:imp(s,'AnimatedNumber').replace('{row.count}', '<AnimatedNumber value={row.count} />'))
# Course dropdown actual presence and inert exit.
edit(Path('components/layout/CourseSwitcher.jsx'),lambda s:'import { AnimatePresence, motion, useReducedMotion } from "motion/react";\n'+imp(s,'timing, easing').replace('  const [open,', '  const reduced = useReducedMotion();\n  const [open,',1).replace('      {open && (\n        <div','      <AnimatePresence>\n      {open && (\n        <motion.div\n          initial={{ opacity: 0, y: reduced ? 0 : -4, scale: reduced ? 1 : .98 }}\n          animate={{ opacity: 1, y: 0, scale: 1 }}\n          exit={{ opacity: 0, transition: { duration: reduced ? 0 : .12 } }}\n          transition={{ duration: reduced ? 0 : timing.popover, ease: easing.entrance }}').replace('course-dropdown-enter absolute','absolute').replace('          </ul>\n        </div>\n      )}', '          </ul>\n        </motion.div>\n      )}\n      </AnimatePresence>'))
# Tabs shared indicator, no animation on every keyboard press of counts.
edit(Path('components/common/Tabs.jsx'),lambda s:'import { LayoutGroup, motion, useReducedMotion } from "motion/react";\n'+s.replace('import { useRef }', 'import { useId, useRef }').replace('  const tabRefs', '  const groupId = useId();\n  const reduced = useReducedMotion();\n  const tabRefs').replace('    <div\n      role="tablist"', '    <LayoutGroup id={groupId}><div\n      role="tablist"').replace('<span\n                aria-hidden="true"\n                className="absolute', '<motion.span\n                layoutId="active-tab"\n                transition={{ duration: reduced ? 0 : .2, ease: [.2,0,0,1] }}\n                aria-hidden="true"\n                className="absolute').replace('    </div>\n  );','    </div></LayoutGroup>\n  );'))
