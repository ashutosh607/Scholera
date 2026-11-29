from pathlib import Path
r=Path('D:/Scholera/audit/motion-refinement/workspace/frontend/src')
p=r/'components/motion/hooks.js';s=p.read_text();s=s.replace("      document.body.appendChild(snapshot);", """      const host = document.createElement('div');
      host.dataset.motionExit = '';
      host.inert = true; host.setAttribute('aria-hidden', 'true');
      const shadow = host.attachShadow({ mode: 'closed' });
      const style = document.createElement('style');
      style.textContent = [...document.styleSheets].map(sheet => { try { return [...sheet.cssRules].map(rule => rule.cssText).join('\\n'); } catch { return ''; } }).join('\\n');
      shadow.append(style, snapshot);
      document.body.appendChild(host);""");s=s.replace('onComplete: () => snapshot.remove()', 'onComplete: () => host.remove()').replace('exit.stop(); snapshot.remove();','exit.stop(); host.remove();');p.write_text(s)
p=r/'components/motion/MotionSystem.jsx';s=p.read_text().replace('    const element = ref.current;\n    if (!element || reduced)', '    document.querySelectorAll("[data-motion-exit]").forEach(node => node.remove());\n    const element = ref.current;\n    if (!element || reduced)');p.write_text(s)
p=r/'components/progress/LearningProgressCard.jsx';s=p.read_text().replace('<AnimatedNumber value={summary.totalRequired} /> eligible required materials','{summary.totalRequired} eligible required materials');p.write_text(s)
