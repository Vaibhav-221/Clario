import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseFirestore } from "./firebase";
import type { NewProject, Project, ProjectStatus } from "@/components/clario/types";

interface ProjectRecord {
  name: string;
  client: string;
  description: string;
  category: string;
  deadline: string;
  status: ProjectStatus;
  progress: number;
  updatedAt?: Timestamp | null;
}

function updatedLabel(value: Timestamp | null | undefined): string {
  if (!value) return "Recently";
  const elapsed = Math.max(0, Date.now() - value.toMillis());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return value.toDate().toLocaleDateString();
}

export function subscribeToProjects(
  uid: string,
  onProjects: (projects: Project[]) => void,
  onError: (error: Error) => void,
): () => void {
  const projectsQuery = query(
    collection(getFirebaseFirestore(), "projects"),
    where("ownerUid", "==", uid),
  );

  return onSnapshot(
    projectsQuery,
    (snapshot) => {
      const projects = snapshot.docs.map((snapshotDoc) => {
        const record = snapshotDoc.data({ serverTimestamps: "estimate" }) as ProjectRecord;
        return {
          updatedAt: record.updatedAt?.toMillis() ?? 0,
          project: {
            id: snapshotDoc.id,
            name: record.name,
            client: record.client,
            description: record.description,
            category: record.category,
            deadline: record.deadline,
            status: record.status,
            progress: record.progress,
            updated: updatedLabel(record.updatedAt),
          } satisfies Project,
        };
      });
      projects.sort((left, right) => right.updatedAt - left.updatedAt);
      onProjects(projects.map(({ project }) => project));
    },
    (error) => onError(error),
  );
}

export async function createProject(uid: string, project: NewProject): Promise<void> {
  await addDoc(collection(getFirebaseFirestore(), "projects"), {
    ownerUid: uid,
    name: project.name,
    client: project.client,
    description: project.description,
    category: project.category,
    deadline: project.deadline,
    status: "Planning" satisfies ProjectStatus,
    progress: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
