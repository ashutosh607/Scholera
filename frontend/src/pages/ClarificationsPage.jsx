import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ProfessorClarificationsView } from "@/components/clarifications/ProfessorClarificationsView";
import { StudentClarificationsView } from "@/components/clarifications/StudentClarificationsView";
import { CorrectionEditorModal } from "@/components/freshness/CorrectionEditorModal";
import { ReplaceFileModal } from "@/components/modules/ReplaceFileModal";
import { ResourcePassport } from "@/components/resources/ResourcePassport";
import { useCourseFlow } from "@/store/useCourseFlow";

export function ClarificationsPage() {
  const {
    state,
    activeCourse,
    replaceResourceFile,
    linkFactChangeToThread,
    linkRevisionToThread,
  } = useCourseFlow();

  const location = useLocation();
  const navigate = useNavigate();
  const isStudent = state.role === "student";
  const courseId = activeCourse?.id;

  const [passportResource, setPassportResource] = useState(null);
  const [correctionState, setCorrectionState] = useState({
    resource: null,
    threadId: null,
  });
  const [replaceState, setReplaceState] = useState({
    resource: null,
    threadId: null,
  });

  const livePassportResource = passportResource
    ? state.resources.find((r) => r.id === passportResource.id) || passportResource
    : null;

  return (
    <div className="space-y-6">
      {isStudent ? (
        <StudentClarificationsView
          courseId={courseId}
          initialThreadId={location.state?.threadId || ""}
          onOpenResource={(res) => setPassportResource(res)}
        />
      ) : (
        <ProfessorClarificationsView
          course={activeCourse}
          onOpenResource={(res) => setPassportResource(res)}
          onCorrectFactForThread={(resource, threadId) =>
            setCorrectionState({ resource, threadId })
          }
          onReplaceFileForThread={(resource, threadId) =>
            setReplaceState({ resource, threadId })
          }
        />
      )}

      <ResourcePassport
        open={Boolean(livePassportResource)}
        onClose={() => setPassportResource(null)}
        resource={livePassportResource}
        onSelectResource={(res) => setPassportResource(res)}
        onOpenAnnouncement={() => navigate("/announcements")}
        onCorrectFact={
          !isStudent ? (res) => setCorrectionState({ resource: res, threadId: null }) : undefined
        }
        onReplaceFile={
          !isStudent ? (res) => setReplaceState({ resource: res, threadId: null }) : undefined
        }
      />

      <CorrectionEditorModal
        open={Boolean(correctionState.resource)}
        onClose={() => setCorrectionState({ resource: null, threadId: null })}
        resource={correctionState.resource}
        onPublished={(res) => {
          if (correctionState.threadId && res?.changeId) {
            linkFactChangeToThread(correctionState.threadId, res.changeId);
          }
        }}
      />

      <ReplaceFileModal
        open={Boolean(replaceState.resource)}
        onClose={() => setReplaceState({ resource: null, threadId: null })}
        resource={replaceState.resource}
        onConfirmReplace={(resourceId, payload) => {
          const res = replaceResourceFile(resourceId, payload);
          if (replaceState.threadId && res?.revisionId) {
            linkRevisionToThread(replaceState.threadId, res.revisionId);
          }
        }}
      />
    </div>
  );
}
