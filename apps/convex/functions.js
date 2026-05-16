import { makeFunctionReference } from "convex/server";

export const healthGetStatus = makeFunctionReference("health:getStatus");
export const authIsAuthenticated = makeFunctionReference("auth:isAuthenticated");
export const studentsGetCurrentStudentProfile = makeFunctionReference(
  "students:getCurrentStudentProfile"
);
export const studentsGetCurrentAuthAccountSummary = makeFunctionReference(
  "students:getCurrentAuthAccountSummary"
);
export const studentsUpsertCurrentStudentProfile = makeFunctionReference(
  "students:upsertCurrentStudentProfile"
);
export const studentsBootstrapGuestDeviceProfile = makeFunctionReference(
  "students:bootstrapGuestDeviceProfile"
);
export const studentsSetLearnerSelectedPath = makeFunctionReference(
  "students:setLearnerSelectedPath"
);
export const studentsMergeGuestProgressIntoCurrentUser = makeFunctionReference(
  "students:mergeGuestProgressIntoCurrentUser"
);
export const mobileContentListSubjects = makeFunctionReference("mobileContent:listSubjects");
export const mobileContentListLearnerLearningPaths = makeFunctionReference(
  "mobileContent:listLearnerLearningPaths"
);
export const mobileContentListLearnerTopicsForLevel = makeFunctionReference(
  "mobileContent:listLearnerTopicsForLevel"
);
export const mobileContentListLearnerPuzzleSetsForTopicLevel = makeFunctionReference(
  "mobileContent:listLearnerPuzzleSetsForTopicLevel"
);
export const mobileContentListLearnerPuzzleSetsForLevel = makeFunctionReference(
  "mobileContent:listLearnerPuzzleSetsForLevel"
);
export const mobileContentGetLearnerPuzzleSetForPlay = makeFunctionReference(
  "mobileContent:getLearnerPuzzleSetForPlay"
);
export const mobileContentListLearningPathsForStudent = makeFunctionReference(
  "mobileContent:listLearningPathsForStudent"
);
export const mobileContentListTopicsForStudent = makeFunctionReference(
  "mobileContent:listTopicsForStudent"
);
export const mobileContentListPublishedPuzzleSetsForStudent = makeFunctionReference(
  "mobileContent:listPublishedPuzzleSetsForStudent"
);
export const mobileContentListPublishedPuzzleSetsForLevel = makeFunctionReference(
  "mobileContent:listPublishedPuzzleSetsForLevel"
);
export const mobileContentGetPublishedPuzzleSetForPlay = makeFunctionReference(
  "mobileContent:getPublishedPuzzleSetForPlay"
);
export const mobileContentListPublishedLessonsForStudent = makeFunctionReference(
  "mobileContent:listPublishedLessonsForStudent"
);
export const mobileContentGetPublishedLessonForStudent = makeFunctionReference(
  "mobileContent:getPublishedLessonForStudent"
);
export const mobileContentGetLessonReminderSummary = makeFunctionReference(
  "mobileContent:getLessonReminderSummary"
);
export const mobileContentGetInProgressContentForStudent = makeFunctionReference(
  "mobileContent:getInProgressContentForStudent"
);
export const mobileContentGetStudentProgressSummary = makeFunctionReference(
  "mobileContent:getStudentProgressSummary"
);
export const mobileContentGetOverallStatsByGradeForStudent = makeFunctionReference(
  "mobileContent:getOverallStatsByGradeForStudent"
);
export const attemptsSubmitImageMultiChoiceAttempt = makeFunctionReference(
  "attempts:submitImageMultiChoiceAttempt"
);
export const attemptsSubmitPuzzleSetAttempt = makeFunctionReference("attempts:submitPuzzleSetAttempt");
export const attemptsGetAttemptDetail = makeFunctionReference("attempts:getAttemptDetail");
export const lessonAttemptsSubmitLessonAttempt = makeFunctionReference(
  "lessonAttempts:submitLessonAttempt"
);
export const progressMarkLessonStartedForStudent = makeFunctionReference(
  "progress:markLessonStartedForStudent"
);
export const progressMarkPuzzleSetStartedForStudent = makeFunctionReference(
  "progress:markPuzzleSetStartedForStudent"
);
export const progressPathsGetPathProgressForCurrentUser = makeFunctionReference(
  "progressPaths:getPathProgressForCurrentUser"
);
export const progressPathsUpdateCurrentUserTopicProgress = makeFunctionReference(
  "progressPaths:updateCurrentUserTopicProgress"
);
export const guestProgressSubmitGuestProgressEvent = makeFunctionReference(
  "guestProgress:submitGuestProgressEvent"
);
