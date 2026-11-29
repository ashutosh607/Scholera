# Responsive visual audit

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; independent snapshot, 29 November 2026. These results do not certify the later integrated application.

Four interfaces ×11 widths =44 fresh rendered width checks, plus landscape844x390 for all four. Every checked document had scrollWidth<=clientWidth. Additional Passport320 and root-font200% probes passed that narrow invariant. The browser was Chrome158.0.8127.88; operating environment Windows, local isolated preview4187, separate QA profile.

All44 viewport screenshots are in evidence/advanced. Inspected captures: student-modules-320.jpg,professor-announcements-390.jpg,text-resize-200.jpg; prior workflow captures show grouped resources and dialogs. The320px student page preserves readable resource-search entry and stacked preparation actions; course header truncates. The390px announcement page preserves visible publication control and readable notice content. Text expansion on a short viewport leaves little reading area between sticky header/footer. Findings QR-U02/U03 document these limits.

Width tests do not prove absence of vertical overlap, clipping inside every scroll container, focus obstruction or comfortable on-screen keyboard behavior. Not all screenshots received pixel-by-pixel review. Native PDF viewer contents,very long filenames and browser-specific mobile keyboards remain pending. Preserve baseline Soft Academic colours and Manrope; a later unrelated redesign must be audited against its own snapshot.
