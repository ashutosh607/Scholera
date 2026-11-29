# CourseFlow interview demonstration

Prepared 29 November 2026 for baseline `ad5864db5af242b003a904c61e9e1746ba76087b`. This is a rehearsal script, not a claim that a human demonstration has taken place. Use an isolated demo profile. Rehearse against the final integrated commit before presenting. The independent audit found unresolved file-integrity and preparation-pack defects; discuss those honestly if asked. Do not demonstrate unfinished repair features as complete.

Evidence boundary: baseline 34/34 original tests; fresh UX browser 16/16 and progress browser 26/26. The scripts verified upload/grouping, generalized corrections, preparation/progress and acknowledgement flows. The demo below uses these and the tested Lab 7 correction flow. Exact presentation timings are allocations, not measured task-completion times.

## 60-second introduction

“CourseFlow is a working redesign of Modules and Announcements for students and professors. The student problem is finding the right reading and knowing whether its academic information is still current. The professor problem is publishing material, communicating the change and keeping linked information consistent.

“The main course has 15 modules, 120 published resources and a simulated cohort of 200. Search and resource details help students find a file without remembering its module. Preparation packs select the readings needed for a particular class.

“The central idea is the Freshness Layer. When a deadline changes, a structured fact updates linked notices while preserving the original PDF and the wording of earlier announcements. Students can see the correction in context, including a warning about a previously requested download.

“This is a browser-local prototype, not a production LMS. The audit checks actual behavior and documents failures, limitations and the work needed before submission.”

## Five-minute connected demonstration

| Time | Action | Explain and show |
|---|---|---|
| 0:00–0:35 | Open Student CS201 Modules; search `Lab 7` | 15 modules/120 resources; search reaches the reading without needing its location. Do not claim faster task time without comparative user testing. |
| 0:35–1:10 | Open Lab 7 resource details | Show filename/type/context and original deadline. Explain that the actual PDF stays distinct from current course information. Preview/download is tested in component coverage; rehearse actual browser file access before live presentation. |
| 1:10–1:40 | Close details; open a preparation checklist | A pack is the curated reading selection, a module the semester structure. Completion is voluntary and reversible, not proof of understanding. |
| 1:40–2:25 | Switch Professor; Upload materials; choose prepared .docx/.ipynb fixtures; select Week 8 and apply destination; publish | Fresh browser audit verified this exact upload/format/section/student visibility path. Describe connected announcement controls, but use them live only after rehearsing that combined path on the candidate. |
| 2:25–3:30 | Open Lab 7 correction; change 30 Nov to 3 Dec; inspect impact and publish correction with announcement | Show explicitly linked surfaces and 200 demo audience. This changes structured metadata, not the PDF contents. A normal correction transaction passed storage-failure/retry tests; other file operations still need fixes. |
| 3:30–4:15 | Switch Student; inspect current notice in Modules/Announcements and acknowledge | Older wording remains visible with a current-value notice. A download warning records a request, not knowledge of every external copy or confirmed download completion. |
| 4:15–4:40 | Switch Professor; inspect acknowledgement/progress; refresh | Fresh browser audit verified one acknowledgement and persisted correction/completion. No email was sent to real students. |
| 4:40–5:00 | Open Design Rationale/research package | Mention borrowed established patterns, deliberate two-page focus, local-storage limitations and unresolved audit work. |

If a step differs from the verified baseline, stop and explain instead of improvising a success claim. Keep an already captured baseline screenshot available as evidence of the tested state, clearly labelled with its commit and date; it is not evidence that a later build works.

## Ten-minute demonstration

| Time | Connected sequence |
|---|---|
| 0:00–1:00 | Introduction above, define the student/professor tasks and prototype scope. |
| 1:00–2:00 | Search by title then filename/topic, inspect grouped results and resource details; explain required/optional and honest unavailable-preview fallback. |
| 2:00–3:00 | Open preparation checklist, mark a required item complete, show progress explanation and that opening alone is not completion. |
| 3:00–4:20 | Switch Professor, inspect simulated cohort/individual demo record, upload the prepared real files, choose destination, explain format versus academic purpose, publish and verify Student visibility. |
| 4:20–5:00 | Open announcement composer and show searchable material linking, preparation-pack linking and demo audience. State that review/preview supports deliberate publication. |
| 5:00–6:30 | Demonstrate correction preview and cancel first, then repeat and publish. Explain stable fact IDs, impact links and unchanged source PDF. |
| 6:30–7:30 | Student notices correction through resource/announcement, compares historical wording, acknowledges; Professor sees the response. |
| 7:30–8:00 | Refresh and switch to empty CS305; explain local persistence and origin isolation. |
| 8:00–9:00 | Show official-source research and genuine annotated assets available; acknowledge screenshot acquisition blockers if still present. Explain one pattern borrowed from each platform. |
| 9:00–10:00 | Explain design cuts, accessibility evidence, synthetic 200/300 scope, AI assistance, known audit findings and production requirements. |

Conditional integrated appendix: after fresh verification, substitute part of the publishing segment with replace-file → professor-entered changed sections → student targeted review → resource-specific difficulty → shared professor clarification → student follow-up. Do not use the old “updated since completion” banner as proof of Revision Delta. Verify multiple revisions, historical completion preservation, report privacy, unique student counts, grouping/separation, follow-up persistence and distinct review/understanding/acknowledgement records first.

## Challenging questions and technically accurate answers

| Question | Suggested answer |
|---|---|
| Why is this better than Canvas for a particular task? | My hypothesis concerns finding a reading and seeing a correction where the reading is used. CourseFlow puts ranked resource discovery and linked current facts into one focused flow. Canvas has modules and other discovery/communication capabilities; I have not run a comparative user study or established that it cannot support this workflow. |
| What did you borrow from Moodle? | Contextual organization and adding material within a course section support a professor who already knows the teaching destination. CourseFlow exposes destination choice and file organization during publication. The exact source and screenshot limits are in the research package. |
| What did you borrow from Blackboard? | Clear announcement publication states and viewer information help a professor distinguish creating a notice from students interacting with it. I do not equate an open or acknowledgement with understanding. |
| What is distinctive? | The proposed connected workflow joins structured corrections to actual resource entry points, preserved historical information and a linked impact preview. Structured revision guidance and learning repair are extensions under integration. Search, discussion and progress charts are not individually novel. |
| Why these features? | They support distributing materials, discovering them and maintaining correct academic context within the assigned Modules/Announcements scope. The research supports some educational practices; their CourseFlow implementation remains a design hypothesis rather than a proven learning intervention. |
| Why not send another announcement? | A student can reopen a saved file or old linked notice without visiting the newest announcement. Linked current-value notices put the correction at those entry points. They complement communication; they cannot alter external downloaded copies. |
| Why preserve the original PDF? | It preserves the source record and avoids silently rewriting a professor's document. Structured notices state the current fact and history; replacing the file is a separate explicit operation. The baseline does not archive old binary versions for download. |
| Why separate completion from understanding? | Opening, self-marking complete, reviewing a revision and understanding a concept are different observations. One should not silently imply another. Current progress is voluntary completion; integrated understanding/report features require independent tests. |
| How would 300 students work? | The local audit exercises synthetic cohort calculations for 200/300 records, not 300 concurrent clients. A production service needs enrolled identities, authorization, durable transactional data, object storage and asynchronous notifications. Professor grouping and aggregate views may reduce effort, but their usability needs testing. |
| What happens if publication fails? | Correction and announcement paths preserve drafts/inputs and support retry; correction operation IDs prevent duplicate events in tested paths. The independent audit found deletion/replacement failure coordination gaps between metadata and blobs, so I would fix and retest those before calling the app ready. |
| What if a student downloaded a document? | A recorded earlier download request can trigger an outdated-copy notice. We cannot know where a copy went, prove a download completed, or update its contents remotely. Re-downloading records a new request; it is not certification that every old copy disappeared. |
| Why local browser storage? | It makes a self-contained prototype possible without accounts or external infrastructure. Metadata uses localStorage and actual selected file bytes use IndexedDB. It is device/origin-local with quotas and failure modes, and is unsuitable as a secure multi-user backend. |
| How would production permissions work? | Authenticate users, verify course enrollment and roles on the server for every operation, authorize object access and enforce student/professor access rules. The demo switch is not security. |
| How do you protect student privacy? | This demo uses simulated identities and should not receive real student data. Production requires least-privilege access, retention/deletion policies, clear consent and purpose, and restricted individual activity/difficulty visibility. Aggregation alone does not guarantee anonymity. |
| Why this palette? | Soft Academic uses white reading surfaces, powder blue navigation, slate text, mist emphasis and amber corrections with Manrope. These are the specified project design choices, not a claim about official Scholera brand rules. Contrast must be checked in rendered combinations. |
| What accessibility decisions did you make? | Labels, native controls, expanded states, dialog focus management, keyboard alternatives, visible focus, reduced motion and honest file fallbacks are implemented. I can show the tested checks and remaining issues; I cannot claim WCAG conformance from an automated run or screenshots alone. |
| What did you cut? | Additional main pages, generic analytics, predictive scores/rankings, another AI tutor, a full quiz platform, production authentication/email and full offline sync. They would dilute the assigned publishing/discovery workflow or imply infrastructure this prototype does not have. |
| How did you use AI? | AI assistance was used for this independent audit, source synthesis, test preparation and documentation. I would disclose any implementation/design assistance I actually used and personally confirm which decisions I made. I would not claim participant research or personal review I did not perform. |
| How would you measure improved outcomes? | First measure task success, errors, correction awareness and recovery with students/professors, including assistive-technology users. Then evaluate a defined educational intervention with appropriate consent and study design, controlling for context. Clicks/completion percentages are not evidence of improved marks. |

Before presenting, replace wording about personal choices only with statements the applicant can substantiate. Keep the distinction between documented competitor capability, expert inference, implemented behavior, verified behavior and unmeasured educational outcomes explicit.
