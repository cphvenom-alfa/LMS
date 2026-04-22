// src/app/(teacher)/courses/[id]/assignments/[assignmentId]/page.tsx
import { SubmissionsView } from "@/components/ui/submissions-view";

export default async function AssignmentSubmissionsPage({
  params,
}: {
  params: Promise<{ id: string; assignmentId: string }>;
}) {
  const { id: courseId, assignmentId } = await params;

  return <SubmissionsView courseId={courseId} assignmentId={assignmentId} />;
}