from pathlib import Path
p=Path('D:/Scholera/audit/motion-refinement/verify-motion.mjs');s=p.read_text();needle="await snap('drawer-opening.jpg');await wait(250);"
s=s.replace(needle,needle+"await clickVisibleButton('^Mark complete$', '[role=\"dialog\"]');await wait(80);const changing=await nums();record('Completion retargets displayed count without zero reset',changing.some(n=>n.target===2&&n.display>0),changing);await wait(950);record('Completion updates real progress denominator',await evalJS(`document.querySelector('[role=\"progressbar\"][aria-label=\"Course required materials progress\"]')?.getAttribute('aria-valuenow')==='2'`));")
p.write_text(s)
